const fs=require('fs');
const dir='F:/DOANTOTNGHIEP/.ua/intermediate/';
const files=fs.readdirSync(dir).filter(f=>/^batch-.*\.json$/.test(f));
// find batch that analyzed AuthenticationService.java
for(const f of files){
  const b=JSON.parse(fs.readFileSync(dir+f,'utf8'));
  const nodes=b.nodes||[];
  const hit=nodes.filter(n=>String(n.id||n.filePath||'').includes('service/auth/AuthenticationService'));
  if(hit.length) console.log(f,'->',hit.map(n=>n.id+' ['+n.type+']').join(' ; '));
}
console.log('--- batches listing AuthenticationService.java in batchFiles ---');
for(const f of files){
  const b=JSON.parse(fs.readFileSync(dir+f,'utf8'));
  const bf=(b.batchFiles||[]).map(x=>x.path||x);
  if(bf.some(p=>String(p).includes('service/auth/AuthenticationService'))) console.log(f,'files:',bf.length);
}
