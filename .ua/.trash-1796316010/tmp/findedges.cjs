const fs=require('fs');
const dir='F:/DOANTOTNGHIEP/.ua/intermediate/';
const files=fs.readdirSync(dir).filter(f=>/^batch-.*\.json$/.test(f));
const needles=['getUserByContext','application.yaml','signin-form.tsx','signup-form.tsx','auth-fields.css','signup-form.css'];
for(const f of files){
  const b=JSON.parse(fs.readFileSync(dir+f,'utf8'));
  for(const e of (b.edges||[])){
    const s=String(e.source||''), t=String(e.target||'');
    if(needles.some(n=>t.includes(n)&&(s.includes('styles')||s.includes('compose')||t.includes('getUserByContext'))))
      console.log(f, JSON.stringify(e));
  }
}
