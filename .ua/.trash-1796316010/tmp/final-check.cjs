const fs = require('fs');
const g = JSON.parse(fs.readFileSync('F:/DOANTOTNGHIEP/.ua/intermediate/assembled-graph.json', 'utf8'));

const ntypes = {}; g.nodes.forEach(n => ntypes[n.type] = (ntypes[n.type] || 0) + 1);
const etypes = {}; g.edges.forEach(e => etypes[e.type] = (etypes[e.type] || 0) + 1);
console.log('nodes', g.nodes.length, JSON.stringify(ntypes));
console.log('edges', g.edges.length, JSON.stringify(etypes));

// functions without a containing edge
const contained = new Set(g.edges.filter(e => e.type === 'contains').map(e => e.target));
const fnNodes = g.nodes.filter(n => n.type === 'function');
const fnNoContains = fnNodes.filter(n => !contained.has(n.id));
console.log('function nodes without contains edge:', fnNoContains.length, 'of', fnNodes.length);
const clsNodes = g.nodes.filter(n => n.type === 'class');
console.log('class nodes without contains edge:', clsNodes.filter(n => !contained.has(n.id)).length, 'of', clsNodes.length);

// casing split
const up = g.nodes.filter(n => /^(file|class|function|config|document|service|pipeline|schema|resource|table|endpoint):Frontend\//.test(n.id)).length;
const lo = g.nodes.filter(n => /^(file|class|function|config|document|service|pipeline|schema|resource|table|endpoint):frontend\//.test(n.id)).length;
console.log('Frontend/ nodes:', up, 'frontend/ nodes:', lo);

// orphans after fix
const withEdges = new Set(); g.edges.forEach(e => { withEdges.add(e.source); withEdges.add(e.target); });
console.log('orphans:', g.nodes.filter(n => !withEdges.has(n.id)).map(n => n.id));

// dangling / dup
const ids = new Set(g.nodes.map(n => n.id));
console.log('dangling:', g.edges.filter(e => !ids.has(e.source) || !ids.has(e.target)).length);
const seen = new Set(); let dup = 0;
g.edges.forEach(e => { const k = e.source + '|' + e.target + '|' + e.type; if (seen.has(k)) dup++; seen.add(k); });
console.log('dup edges:', dup);
// schema completeness
console.log('nodes missing required field:', g.nodes.filter(n => !n.id || !n.type || !n.name || !n.summary || !n.tags || !n.tags.length || !['simple','moderate','complex'].includes(n.complexity)).length);
// json parses (already) - report size
console.log('file bytes:', fs.statSync('F:/DOANTOTNGHIEP/.ua/intermediate/assembled-graph.json').size);
