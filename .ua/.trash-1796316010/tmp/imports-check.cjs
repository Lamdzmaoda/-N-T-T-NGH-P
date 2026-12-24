const fs=require('fs');
const g=JSON.parse(fs.readFileSync('F:/DOANTOTNGHIEP/.ua/intermediate/assembled-graph.json','utf8'));
const scan=JSON.parse(fs.readFileSync('F:/DOANTOTNGHIEP/.ua/intermediate/scan-result.json','utf8'));
console.log('scan keys:',Object.keys(scan));
const im=scan.importMap||{};
const keys=Object.keys(im);
console.log('importMap entries:',keys.length);
console.log('sample:',keys[0],JSON.stringify(im[keys[0]]).slice(0,300));
// build lookups
const ids=new Set(g.nodes.map(n=>n.id));
const byPath=new Map();
for(const n of g.nodes){
  if(n.filePath){ const k=n.filePath.toLowerCase(); if(!byPath.has(k))byPath.set(k,[]); byPath.get(k).push(n.id); }
}
const importEdges=new Set(g.edges.filter(e=>e.type==='imports').map(e=>e.source+'||'+e.target));
let missing=[], unresolvedFile=[], unixRes={};
let checked=0;
for(const [src,arr] of Object.entries(im)){
  if(!Array.isArray(arr)) continue;
  const srcIds=byPath.get(src.toLowerCase());
  if(!srcIds){ unresolvedFile.push(src); continue; }
  for(const tgt of arr){
    checked++;
    const tgtIds=byPath.get(String(tgt).toLowerCase());
    if(!tgtIds){ unixRes[tgt]=(unixRes[tgt]||0)+1; continue; }
    let ok=false;
    for(const s of srcIds) for(const t of tgtIds) if(importEdges.has(s+'||'+t)) ok=true;
    if(!ok) missing.push({src,tgt,srcIds,tgtIds});
  }
}
console.log('total import pairs checked:',checked);
console.log('unresolved sources:',unresolvedFile.length, unresolvedFile.slice(0,10));
console.log('unresolved targets (no node):',Object.keys(unixRes).length, Object.entries(unixRes).slice(0,10));
console.log('MISSING import edges:',missing.length);
missing.slice(0,40).forEach(m=>console.log(m.srcIds[0],'->',m.tgtIds.join('|')));
