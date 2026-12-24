const fs=require('fs');
const g=JSON.parse(fs.readFileSync('F:/DOANTOTNGHIEP/.ua/intermediate/assembled-graph.json','utf8'));
const byLower=new Map();
g.nodes.forEach(n=>{const k=n.id.toLowerCase(); if(!byLower.has(k))byLower.set(k,[]); byLower.get(k).push(n.id);});
const dups=[...byLower.entries()].filter(([k,v])=>v.length>1);
console.log('case-colliding node id groups:',dups.length);
dups.slice(0,40).forEach(([k,v])=>console.log(v));
