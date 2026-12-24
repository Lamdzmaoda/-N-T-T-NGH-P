const fs=require('fs');
const g=JSON.parse(fs.readFileSync('F:/DOANTOTNGHIEP/.ua/intermediate/assembled-graph.json','utf8'));
console.log('--- calls edges targeting AuthenticationService* ---');
g.edges.filter(e=>e.type==='calls'&&e.target.includes('AuthenticationService')).forEach(e=>console.log(e.source,'->',e.target,e.weight));
console.log('--- contains edges from AuthenticationService class ---');
g.edges.filter(e=>e.type==='contains'&&e.source.includes('AuthenticationService.java:AuthenticationService')).forEach(e=>console.log(e.target));
console.log('--- edges whose source is file:...AuthenticationService.java ---');
g.edges.filter(e=>e.source.endsWith('AuthenticationService.java')).forEach(e=>console.log(e.type,'->',e.target));
