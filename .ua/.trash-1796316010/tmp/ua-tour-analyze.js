#!/usr/bin/env node
'use strict';
const fs = require('fs');

function main() {
  const inPath = process.argv[2];
  const outPath = process.argv[3];
  if (!inPath || !outPath) {
    console.error('Usage: node ua-tour-analyze.js <input.json> <output.json>');
    process.exit(1);
  }
  const data = JSON.parse(fs.readFileSync(inPath, 'utf8'));
  const nodes = data.nodes || [];
  const edges = data.edges || [];
  const layers = data.layers || [];

  const byId = new Map();
  for (const n of nodes) byId.set(n.id, n);

  const fanIn = new Map();
  const fanOut = new Map();
  const outAdj = new Map();
  const inAdj = new Map();
  for (const n of nodes) {
    fanIn.set(n.id, 0);
    fanOut.set(n.id, 0);
    outAdj.set(n.id, []);
    inAdj.set(n.id, []);
  }
  for (const e of edges) {
    if (!byId.has(e.source) || !byId.has(e.target)) continue;
    fanIn.set(e.target, (fanIn.get(e.target) || 0) + 1);
    fanOut.set(e.source, (fanOut.get(e.source) || 0) + 1);
    outAdj.get(e.source).push(e);
    inAdj.get(e.target).push(e);
  }

  const brief = (n) => ({
    id: n.id,
    name: n.name,
    type: n.type,
    filePath: n.filePath,
    summary: n.summary
  });

  // A. Fan-in ranking
  const fanInRanking = nodes
    .map((n) => ({ id: n.id, name: n.name, type: n.type, fanIn: fanIn.get(n.id) || 0 }))
    .sort((a, b) => b.fanIn - a.fanIn || a.name.localeCompare(b.name))
    .slice(0, 20);

  // B. Fan-out ranking
  const fanOutRanking = nodes
    .map((n) => ({ id: n.id, name: n.name, type: n.type, fanOut: fanOut.get(n.id) || 0 }))
    .sort((a, b) => b.fanOut - a.fanOut || a.name.localeCompare(b.name))
    .slice(0, 20);

  // C. Entry point candidates
  const entryNames = new Set([
    'index.ts', 'index.js', 'main.ts', 'main.js', 'app.ts', 'app.js', 'server.ts', 'server.js',
    'mod.rs', 'main.go', 'main.py', 'main.rs', 'manage.py', 'app.py', 'wsgi.py', 'asgi.py',
    'run.py', '__main__.py', 'Application.java', 'Main.java', 'Program.cs', 'config.ru',
    'index.php', 'App.swift', 'Application.kt', 'main.cpp', 'main.c', 'main.tsx', 'index.tsx'
  ]);

  const outVals = [...fanOut.values()].sort((a, b) => b - a);
  const inVals = [...fanIn.values()].sort((a, b) => a - b);
  const outTop10 = outVals.length ? outVals[Math.max(0, Math.floor(outVals.length * 0.1) - 1)] : 0;
  const inBottom25 = inVals.length ? inVals[Math.floor(inVals.length * 0.25)] : 0;

  function depthOf(fp) {
    if (!fp) return 99;
    return fp.split('/').length - 1;
  }

  const candidates = [];
  for (const n of nodes) {
    let score = 0;
    const fp = n.filePath || '';
    if (n.type === 'document') {
      if (n.name === 'README.md' && depthOf(fp) === 0) score += 5;
      else if (/\.md$/i.test(n.name) && depthOf(fp) === 0) score += 2;
      else if (/\.md$/i.test(n.name)) score += 1;
      if (score > 0) candidates.push({ id: n.id, score, name: n.name, type: n.type, summary: n.summary });
      continue;
    }
    if (n.type !== 'file') continue;
    if (entryNames.has(n.name)) score += 3;
    // root or one level deep (allow Frontend/src/main.tsx style => depth 2)
    if (depthOf(fp) <= 2) score += 1;
    if ((fanOut.get(n.id) || 0) >= outTop10 && (fanOut.get(n.id) || 0) > 0) score += 1;
    if ((fanIn.get(n.id) || 0) <= inBottom25) score += 1;
    candidates.push({ id: n.id, score, name: n.name, type: n.type, summary: n.summary });
  }
  candidates.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  const entryPointCandidates = candidates.slice(0, 5);

  // D. BFS from top code entry point
  const topCode = candidates.find((c) => c.type === 'file');
  const startNode = topCode ? topCode.id : (nodes[0] && nodes[0].id);
  const order = [];
  const depthMap = {};
  const byDepth = {};
  if (startNode) {
    const queue = [startNode];
    depthMap[startNode] = 0;
    while (queue.length) {
      const cur = queue.shift();
      order.push(cur);
      const d = depthMap[cur];
      (byDepth[d] = byDepth[d] || []).push(cur);
      for (const e of outAdj.get(cur) || []) {
        if (e.type !== 'imports' && e.type !== 'calls') continue;
        if (depthMap[e.target] !== undefined) continue;
        depthMap[e.target] = d + 1;
        queue.push(e.target);
      }
    }
  }
  const traversalWithSummary = order.map((id) => ({
    id,
    name: (byId.get(id) || {}).name,
    type: (byId.get(id) || {}).type,
    depth: depthMap[id],
    summary: (byId.get(id) || {}).summary
  }));

  // E. Non-code inventory
  const nonCodeFiles = { documentation: [], infrastructure: [], data: [], config: [] };
  for (const n of nodes) {
    const b = brief(n);
    if (n.type === 'document') nonCodeFiles.documentation.push(b);
    else if (['service', 'pipeline', 'resource'].includes(n.type)) nonCodeFiles.infrastructure.push(b);
    else if (['table', 'schema', 'endpoint'].includes(n.type)) nonCodeFiles.data.push(b);
    else if (n.type === 'config') nonCodeFiles.config.push(b);
  }

  // F. Tightly coupled clusters
  const pairKey = (a, b) => (a < b ? a + '||' + b : b + '||' + a);
  const pairCount = new Map();
  for (const e of edges) {
    if (e.source === e.target) continue;
    if (!byId.has(e.source) || !byId.has(e.target)) continue;
    const k = pairKey(e.source, e.target);
    pairCount.set(k, (pairCount.get(k) || 0) + 1);
  }
  const bidir = [];
  for (const [k, c] of pairCount) {
    const [a, b] = k.split('||');
    const rev = outAdj.get(a).some((e) => e.target === b) && outAdj.get(b).some((e) => e.target === a);
    if (rev) bidir.push({ a, b, count: c });
  }
  bidir.sort((x, y) => y.count - x.count);

  const seen = new Set();
  const clusters = [];
  for (const { a, b, count } of bidir) {
    if (seen.has(a) && seen.has(b)) continue;
    const members = new Set([a, b]);
    let grew = true;
    while (grew && members.size < 5) {
      grew = false;
      const score = new Map();
      for (const m of members) {
        for (const e of outAdj.get(m) || []) {
          if (members.has(e.target)) continue;
          score.set(e.target, (score.get(e.target) || 0) + 1);
        }
        for (const e of inAdj.get(m) || []) {
          if (members.has(e.source)) continue;
          score.set(e.source, (score.get(e.source) || 0) + 1);
        }
      }
      let best = null;
      let bestScore = 1;
      for (const [id, s] of score) if (s > bestScore) { best = id; bestScore = s; }
      if (best) { members.add(best); grew = true; }
    }
    for (const m of members) seen.add(m);
    let edgeCount = 0;
    const arr = [...members];
    const set = new Set(arr);
    for (const e of edges) if (set.has(e.source) && set.has(e.target)) edgeCount++;
    clusters.push({ nodes: arr, edgeCount });
    if (clusters.length >= 10) break;
  }
  clusters.sort((x, y) => y.edgeCount - x.edgeCount);

  // G. Layers
  const layerInfo = {
    count: layers.length,
    list: layers.map((l) => ({ id: l.id, name: l.name, description: l.description }))
  };

  // H. Node summary index
  const nodeSummaryIndex = {};
  for (const n of nodes) {
    nodeSummaryIndex[n.id] = { name: n.name, type: n.type, summary: n.summary, filePath: n.filePath };
  }

  const result = {
    scriptCompleted: true,
    entryPointCandidates,
    fanInRanking,
    fanOutRanking,
    bfsTraversal: {
      startNode,
      order,
      depthMap,
      byDepth,
      traversalWithSummary
    },
    nonCodeFiles,
    clusters,
    layers: layerInfo,
    nodeSummaryIndex,
    totalNodes: nodes.length,
    totalEdges: edges.length
  };

  fs.writeFileSync(outPath, JSON.stringify(result, null, 2));
  console.log('OK', outPath);
}

try {
  main();
} catch (err) {
  console.error(err && err.stack ? err.stack : String(err));
  process.exit(1);
}
