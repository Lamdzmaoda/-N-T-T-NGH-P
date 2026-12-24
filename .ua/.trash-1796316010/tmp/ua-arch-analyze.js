#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');

function main() {
  const inPath = process.argv[2];
  const outPath = process.argv[3];
  if (!inPath || !outPath) {
    console.error('Usage: node ua-arch-analyze.js <input.json> <output.json>');
    process.exit(1);
  }
  const input = JSON.parse(fs.readFileSync(inPath, 'utf8'));
  const fileNodes = input.fileNodes || [];
  const importEdges = input.importEdges || [];
  const allEdges = input.allEdges || [];

  const byId = new Map();
  for (const n of fileNodes) byId.set(n.id, n);

  // ---------- common path prefix ----------
  function segments(p) { return p.split('/').filter(Boolean); }
  const allSegs = fileNodes.map(n => segments(n.filePath || n.name || ''));
  let commonLen = 0;
  if (allSegs.length > 0) {
    let minLen = Math.min(...allSegs.map(s => s.length));
    // exclude filename segment
    minLen = Math.min(minLen, Math.max(0, Math.min(...allSegs.map(s => s.length - 1))));
    for (let i = 0; i < minLen; i++) {
      const seg = allSegs[0][i];
      if (allSegs.every(s => s.length > i && s[i] === seg)) commonLen = i + 1;
      else break;
    }
  }
  const prefixSegs = allSegs.length ? allSegs[0].slice(0, commonLen) : [];
  const commonPrefix = prefixSegs.length ? prefixSegs.join('/') + '/' : '';

  // ---------- A. directory grouping ----------
  function groupOf(node) {
    const segs = segments(node.filePath || node.name || '');
    const rel = segs.slice(commonLen);
    if (rel.length > 1) return rel[0];
    return 'root';
  }
  const directoryGroups = {};
  for (const n of fileNodes) {
    const g = groupOf(n);
    (directoryGroups[g] = directoryGroups[g] || []).push(n.id);
  }

  // ---------- B. node type grouping ----------
  const nodeTypeGroups = {};
  for (const n of fileNodes) {
    (nodeTypeGroups[n.type] = nodeTypeGroups[n.type] || []).push(n.id);
  }

  // ---------- C. import adjacency ----------
  const fanOut = {}, fanIn = {};
  for (const n of fileNodes) { fanOut[n.id] = 0; fanIn[n.id] = 0; }
  const groupFan = {}; // group -> {out:Set, in:Set}
  const idToGroup = {};
  for (const n of fileNodes) idToGroup[n.id] = groupOf(n);

  const importAdj = {};
  for (const e of importEdges) {
    if (!byId.has(e.source) || !byId.has(e.target)) continue;
    if (e.source === e.target) continue;
    fanOut[e.source] = (fanOut[e.source] || 0) + 1;
    fanIn[e.target] = (fanIn[e.target] || 0) + 1;
    (importAdj[e.source] = importAdj[e.source] || []).push(e.target);
    const gs = idToGroup[e.source], gt = idToGroup[e.target];
    groupFan[gs] = groupFan[gs] || { out: new Set(), in: new Set() };
    groupFan[gt] = groupFan[gt] || { out: new Set(), in: new Set() };
    if (gs !== gt) { groupFan[gs].out.add(gt); groupFan[gt].in.add(gs); }
  }

  // ---------- D. cross-category edges ----------
  const crossMap = {};
  for (const e of allEdges) {
    const s = byId.get(e.source), t = byId.get(e.target);
    if (!s || !t) continue;
    const key = `${s.type}|${e.type}|${t.type}`;
    crossMap[key] = (crossMap[key] || 0) + 1;
  }
  const crossCategoryEdges = Object.entries(crossMap)
    .map(([k, count]) => { const [fromType, edgeType, toType] = k.split('|'); return { fromType, toType, edgeType, count }; })
    .sort((a, b) => b.count - a.count);

  // ---------- E. inter-group import frequency ----------
  const pairCount = {};
  let intraCount = {};
  for (const e of importEdges) {
    if (!byId.has(e.source) || !byId.has(e.target)) continue;
    if (e.source === e.target) continue;
    const gs = idToGroup[e.source], gt = idToGroup[e.target];
    if (gs === gt) { intraCount[gs] = (intraCount[gs] || 0) + 1; continue; }
    const k = `${gs}|${gt}`;
    pairCount[k] = (pairCount[k] || 0) + 1;
  }
  const interGroupImports = Object.entries(pairCount)
    .map(([k, count]) => { const [from, to] = k.split('|'); return { from, to, count }; })
    .sort((a, b) => b.count - a.count);

  // ---------- F. intra-group density ----------
  const intraGroupDensity = {};
  for (const g of Object.keys(directoryGroups)) {
    const internal = intraCount[g] || 0;
    const involving = allEdges.filter(e => {
      const gs = idToGroup[e.source], gt = idToGroup[e.target];
      return gs === g || gt === g;
    }).length;
    const impInvolving = importEdges.filter(e => idToGroup[e.source] === g || idToGroup[e.target] === g).length;
    intraGroupDensity[g] = {
      internalEdges: internal,
      totalEdges: impInvolving,
      density: impInvolving ? +(internal / impInvolving).toFixed(3) : 0,
      allEdgeInvolving: involving
    };
  }

  // ---------- G. pattern matching ----------
  const dirPatterns = [
    [['routes', 'api', 'controllers', 'endpoints', 'handlers'], 'api'],
    [['services', 'core', 'lib', 'domain', 'logic'], 'service'],
    [['models', 'db', 'data', 'persistence', 'repository', 'entities', 'entity'], 'data'],
    [['components', 'views', 'pages', 'ui', 'layouts', 'screens'], 'ui'],
    [['middleware', 'plugins', 'interceptors', 'guards'], 'middleware'],
    [['utils', 'helpers', 'common', 'shared', 'tools'], 'utility'],
    [['config', 'constants', 'env', 'settings'], 'config'],
    [['__tests__', 'test', 'tests', 'spec', 'specs'], 'test'],
    [['types', 'interfaces', 'schemas', 'contracts', 'dtos', 'dto', 'request', 'response'], 'types'],
    [['hooks'], 'hooks'],
    [['store', 'state', 'reducers', 'actions', 'slices', 'stores'], 'state'],
    [['assets', 'static', 'public'], 'assets'],
    [['migrations'], 'data'],
    [['management', 'commands'], 'config'],
    [['templatetags', 'pkg'], 'utility'],
    [['signals', 'internal'], 'service'],
    [['serializers', 'controller', 'routers', 'blueprints'], 'api'],
    [['cmd', 'bin'], 'entry'],
    [['docs', 'documentation', 'wiki'], 'documentation'],
    [['deploy', 'deployment', 'infra', 'infrastructure', 'docker', 'k8s', 'kubernetes', 'helm', 'charts', 'terraform', 'tf'], 'infrastructure'],
    [['.github', '.gitlab', '.circleci'], 'ci-cd'],
    [['sql', 'database', 'schema'], 'data'],
    [['styles', 'css', 'scss'], 'assets'],
    [['client', 'ai'], 'service'],
    [['security', 'config'], 'config'],
    [['exception', 'exceptions'], 'utility'],
    [['auth'], 'api']
  ];
  function dirPattern(name) {
    const low = name.toLowerCase();
    for (const [pats, label] of dirPatterns) {
      if (pats.includes(low)) return label;
    }
    return null;
  }
  function filePattern(p) {
    const name = p.split('/').pop();
    if (/\.(test|spec)\./.test(name) || /^test_.*\.py$/.test(name) || /_test\.go$/.test(name) || /Test\.java$/.test(name)) return 'test';
    if (name.endsWith('.d.ts')) return 'types';
    if (/^(index\.ts|index\.js|__init__\.py)$/.test(name)) return 'entry';
    if (/^(Application|.*Application)\.java$/.test(name)) return 'entry';
    if (/^(pom\.xml|build\.gradle|Cargo\.toml|go\.mod|Gemfile|package\.json|components\.json|tsconfig.*\.json)$/.test(name)) return 'config';
    if (/^Dockerfile/.test(name) || /^docker-compose.*/.test(name)) return 'infrastructure';
    if (/\.sql$/.test(name)) return 'data';
    if (/\.(graphql|gql|proto)$/.test(name)) return 'types';
    if (/\.(md|rst)$/.test(name)) return 'documentation';
    if (/^(Makefile|compose\.ya?ml)$/.test(name)) return 'infrastructure';
    return null;
  }
  const patternMatches = {};
  for (const g of Object.keys(directoryGroups)) {
    let label = dirPattern(g);
    if (!label) {
      const counts = {};
      for (const id of directoryGroups[g]) {
        const fp = filePattern(byId.get(id).filePath || '');
        if (fp) counts[fp] = (counts[fp] || 0) + 1;
      }
      const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
      if (best) label = best[0];
    }
    patternMatches[g] = label || 'unknown';
  }

  // ---------- H. deployment topology ----------
  const paths = fileNodes.map(n => n.filePath || '');
  const deploymentTopology = {
    hasDockerfile: paths.some(p => /(^|\/)Dockerfile/.test(p)),
    hasCompose: paths.some(p => /compose\.ya?ml$/.test(p)),
    hasK8s: paths.some(p => /(k8s|kubernetes|helm|charts)/i.test(p)),
    hasTerraform: paths.some(p => /\.tf(vars)?$/.test(p)),
    hasCI: paths.some(p => /\.github\/workflows/.test(p) || /\.gitlab-ci\.yml$/.test(p) || /Jenkinsfile$/.test(p)),
    infraFiles: fileNodes.filter(n => n.type === 'service' || n.type === 'pipeline' || /Dockerfile|compose\.ya?ml/.test(n.filePath || '')).map(n => n.id)
  };

  // ---------- I. data pipeline ----------
  const dataPipeline = {
    schemaFiles: paths.filter(p => /\.(sql|graphql|gql|proto|prisma)$/.test(p)),
    migrationFiles: paths.filter(p => /migration/i.test(p)),
    dataModelFiles: fileNodes.filter(n => n.type === 'file' && /(entity|model|dto|Enum|enum)\b/i.test(p => p) ).map(n => n.id),
    apiHandlerFiles: []
  };
  dataPipeline.dataModelFiles = fileNodes.filter(n => n.type === 'file' && (/(Entity|entities)\.java$/i.test(n.filePath) || /Entity\.java$/i.test(n.filePath) || /entity/i.test(n.filePath) || /\/(dto|request|response)\//i.test(n.filePath) || /enum/i.test(n.filePath))).map(n => n.id);
  dataPipeline.apiHandlerFiles = fileNodes.filter(n => n.type === 'file' && /Controller\.java$/i.test(n.filePath) || /controller/i.test(n.filePath) || /\/api\//i.test(n.filePath)).map(n => n.id);

  // ---------- J. documentation coverage ----------
  const docFiles = fileNodes.filter(n => n.type === 'document' || /\.(md|rst)$/.test(n.filePath || ''));
  const docIds = new Set(docFiles.map(n => n.id));
  const docEdgeTargets = new Set(allEdges.filter(e => docIds.has(e.source)).map(e => e.target));
  const groupsWithDoc = new Set();
  for (const d of docFiles) {
    const rel = segments(d.filePath || '').slice(commonLen);
    if (rel.length > 1) groupsWithDoc.add(rel[0]);
    else groupsWithDoc.add('root');
  }
  for (const t of docEdgeTargets) if (idToGroup[t]) groupsWithDoc.add(idToGroup[t]);
  const allGroups = Object.keys(directoryGroups);
  const docCoverage = {
    groupsWithDocs: groupsWithDoc.size,
    totalGroups: allGroups.length,
    coverageRatio: allGroups.length ? +(groupsWithDoc.size / allGroups.length).toFixed(2) : 0,
    undocumentedGroups: allGroups.filter(g => !groupsWithDoc.has(g))
  };

  // ---------- K. dependency direction ----------
  const dependencyDirection = [];
  const seen = new Set();
  for (const { from, to, count } of interGroupImports) {
    const key = [from, to].sort().join('|');
    const rev = pairCount[`${to}|${from}`] || 0;
    if (from === to) continue;
    // dominant direction: dependent = the one importing more
    let dep, on;
    if (count >= rev) { dep = from; on = to; } else { dep = to; on = from; }
    const k2 = `${dep}|${on}`;
    if (seen.has(k2)) continue;
    seen.add(k2);
    dependencyDirection.push({ dependent: dep, dependsOn: on, forward: count, reverse: rev });
  }
  dependencyDirection.sort((a, b) => Math.max(b.forward, b.reverse) - Math.max(a.forward, a.reverse));

  // ---------- file stats ----------
  const filesPerGroup = {};
  for (const [g, ids] of Object.entries(directoryGroups)) filesPerGroup[g] = ids.length;
  const nodeTypeCounts = {};
  for (const [t, ids] of Object.entries(nodeTypeGroups)) nodeTypeCounts[t] = ids.length;

  // secondary depth-2 grouping for the two big trees (helpful hints)
  function subGroup(prefixFilter, depth) {
    const out = {};
    for (const n of fileNodes) {
      const segs = segments(n.filePath || '');
      if (!n.filePath || !n.filePath.startsWith(prefixFilter)) continue;
      const rel = segs.slice(prefixFilter.split('/').filter(Boolean).length);
      const key = rel.slice(0, Math.min(depth, Math.max(0, rel.length - 1))).join('/') || 'root';
      out[key] = (out[key] || 0) + 1;
    }
    return out;
  }
  const deepGroups = {
    backendJava: subGroup('Backend/src/main/java/org/example/backend/', 1),
    frontendSrc: subGroup('Frontend/src/', 1),
    frontendSrcLower: subGroup('frontend/src/', 2)
  };

  const out = {
    scriptCompleted: true,
    commonPrefix,
    directoryGroups,
    nodeTypeGroups,
    crossCategoryEdges,
    interGroupImports,
    intraGroupDensity,
    patternMatches,
    deploymentTopology,
    dataPipeline: { schemaFiles: dataPipeline.schemaFiles, migrationFiles: dataPipeline.migrationFiles, dataModelFiles: dataPipeline.dataModelFiles.slice(0, 200), apiHandlerFiles: dataPipeline.apiHandlerFiles },
    docCoverage,
    dependencyDirection,
    fileStats: { totalFileNodes: fileNodes.length, filesPerGroup, nodeTypeCounts },
    fileFanIn: Object.fromEntries(Object.entries(fanIn).sort((a, b) => b[1] - a[1]).slice(0, 40)),
    fileFanOut: Object.fromEntries(Object.entries(fanOut).sort((a, b) => b[1] - a[1]).slice(0, 40)),
    deepGroups
  };
  fs.writeFileSync(outPath, JSON.stringify(out, null, 1));
  process.exit(0);
}

try { main(); } catch (e) { console.error(e && e.stack || e); process.exit(1); }
