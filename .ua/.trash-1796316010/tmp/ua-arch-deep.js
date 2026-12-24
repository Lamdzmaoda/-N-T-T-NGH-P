#!/usr/bin/env node
'use strict';
// Supplemental deep-group analysis (package-level) for monorepo layer design.
const fs = require('fs');
const inp = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const outPath = process.argv[3];

const byId = new Map(inp.fileNodes.map(n => [n.id, n]));

function deepGroup(n) {
  const p = n.filePath || '';
  // Backend java package
  const m = p.match(/^Backend\/src\/main\/java\/org\/example\/backend\/([^/]+)\//);
  if (m) return 'be:' + m[1];
  const m2 = p.match(/^Backend\/src\/main\/java\/org\/example\/backend\/([^/]+)$/);
  if (m2) return 'be:' + m2[1];
  if (p === 'Backend/src/main/java/org/example/backend/BackendApplication.java' || /^Backend\/src\/main\/java\/org\/example\/backend\/[A-Za-z]+\.java$/.test(p)) return 'be:root';
  if (p.startsWith('Backend/src/test/')) return 'be:test';
  if (p.startsWith('Backend/src/main/resources/')) return 'be:resources';
  if (p.startsWith('Backend/')) return 'be:infra-root';
  // Frontend trees (case-insensitive logical area)
  const fm = p.match(/^[Ff]rontend\/src\/([^/]+)\//);
  if (fm) return 'fe:' + fm[1];
  if (/^[Ff]rontend\/src\/[^/]+$/.test(p)) return 'fe:root';
  if (p.startsWith('Frontend/')) return 'fe:root-config';
  if (p.startsWith('.github/')) return 'ci';
  return 'other';
}

const groups = {};
for (const n of inp.fileNodes) {
  const g = deepGroup(n);
  (groups[g] = groups[g] || []).push(n.id);
}

// frontend components second level
const feComp = {};
for (const n of inp.fileNodes) {
  const m = (n.filePath || '').match(/^[Ff]rontend\/src\/components\/([^/]+)(\/|$)/);
  if (m) { const k = (n.filePath.startsWith('Frontend') ? 'F' : 'f') + ':components/' + m[1]; feComp[k] = (feComp[k] || 0) + 1; }
}

const g1 = {};
for (const n of inp.fileNodes) {
  let g = deepGroup(n);
  if (g === 'fe:components') {
    const m = (n.filePath || '').match(/^[Ff]rontend\/src\/components\/([^/]+)(\/|$)/);
    if (m) g = 'fe:components/' + m[1];
  }
  (g1[g] = g1[g] || []).push(n.id);
}

const idToG = {};
for (const [g, ids] of Object.entries(g1)) for (const id of ids) idToG[id] = g;

const pair = {}, intra = {};
for (const e of inp.importEdges) {
  if (!byId.has(e.source) || !byId.has(e.target) || e.source === e.target) continue;
  const a = idToG[e.source], b = idToG[e.target];
  if (!a || !b) continue;
  if (a === b) { intra[a] = (intra[a] || 0) + 1; continue; }
  const k = a + ' -> ' + b;
  pair[k] = (pair[k] || 0) + 1;
}

const summary = {
  groups: Object.fromEntries(Object.entries(g1).map(([g, ids]) => [g, ids.length])),
  intra: intra,
  pairs: Object.entries(pair).sort((x, y) => y[1] - x[1]).map(([k, c]) => ({ edge: k, count: c })),
  feComp,
  groupMembers: Object.fromEntries(Object.entries(g1).map(([g, ids]) => [g, ids.sort()]))
};
fs.writeFileSync(outPath, JSON.stringify(summary, null, 1));
console.log('groups:', Object.keys(summary.groups).length);
