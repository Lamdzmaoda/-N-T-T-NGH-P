const fs = require('fs');
const g = JSON.parse(fs.readFileSync('F:/DOANTOTNGHIEP/.ua/intermediate/assembled-graph.json', 'utf8'));
const keys = {};
g.nodes.forEach(n => Object.keys(n).forEach(k => keys[k] = (keys[k] || 0) + 1));
console.log('node field frequency:', JSON.stringify(keys, null, 1));
const ekeys = {};
g.edges.forEach(e => Object.keys(e).forEach(k => ekeys[k] = (ekeys[k] || 0) + 1));
console.log('edge field frequency:', JSON.stringify(ekeys));
// sample function nodes from the same file
g.nodes.filter(n => n.type === 'function' && String(n.filePath).includes('service/auth/AuthenticationService.java')).slice(0, 3).forEach(n => console.log(JSON.stringify(n, null, 1)));
// function nodes from same batch-5-part-4 services
g.nodes.filter(n => n.type === 'function' && String(n.filePath).includes('service/wallet')).slice(0, 2).forEach(n => console.log(JSON.stringify(n, null, 1)));
// check duplicate edge key risk: does file->getUserByContext-ish edge exist?
console.log('total calls edges', g.edges.filter(e => e.type === 'calls').length);
