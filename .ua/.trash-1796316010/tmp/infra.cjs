const fs = require('fs');
const g = JSON.parse(fs.readFileSync('F:/DOANTOTNGHIEP/.ua/intermediate/assembled-graph.json', 'utf8'));
console.log('--- infra-ish nodes ---');
g.nodes.filter(n => ['service', 'pipeline', 'config'].includes(n.type)).forEach(n => {
  const deg = g.edges.filter(e => e.source === n.id || e.target === n.id).length;
  console.log(n.id, '| edges:', deg, '|', n.name);
});
console.log('--- edges touching deploy / docker / compose ---');
g.edges.filter(e => /deploy|Dockerfile|compose/i.test(e.source + e.target)).forEach(e => console.log(e.type, e.source, '->', e.target, e.weight));
