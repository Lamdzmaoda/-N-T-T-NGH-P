const fs=require('fs');
const g=JSON.parse(fs.readFileSync('F:/DOANTOTNGHIEP/.ua/intermediate/assembled-graph.json','utf8'));
const ids=new Set(g.nodes.map(n=>n.id));
// 1. AuthenticationService nodes
console.log('--- nodes containing AuthenticationService ---');
g.nodes.filter(n=>n.id.includes('AuthenticationService')).forEach(n=>console.log(n.id,'|',n.type));
console.log('--- nodes containing auth/ path ---');
g.nodes.filter(n=>n.id.includes('service/auth')).forEach(n=>console.log(n.id,'|',n.type));
// does getUserByContext exist anywhere
console.log('--- getUserByContext ---');
g.nodes.filter(n=>n.id.includes('getUserByContext')).forEach(n=>console.log(n.id));
// 2. path casing
const upper=g.nodes.filter(n=>n.id.startsWith('file:Frontend/')||n.id.startsWith('class:Frontend/')||n.id.startsWith('function:Frontend/'));
const lower=g.nodes.filter(n=>n.id.startsWith('file:frontend/')||n.id.startsWith('class:frontend/')||n.id.startsWith('function:frontend/'));
console.log('Frontend/ nodes:',upper.length,'frontend/ nodes:',lower.length);
console.log('sample upper:',upper.slice(0,5).map(n=>n.id));
console.log('sample lower:',lower.slice(0,5).map(n=>n.id));
// 3. application.yaml
console.log('--- application.yaml nodes ---');
g.nodes.filter(n=>n.id.includes('application.y')).forEach(n=>console.log(n.id,'|',n.type));
// 4. auth component files
console.log('--- auth component/style nodes ---');
g.nodes.filter(n=>/auth/i.test(n.id) && (n.type==='file'||n.type==='config')).forEach(n=>console.log(n.id));
