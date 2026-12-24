const fs=require('fs');
const scan=JSON.parse(fs.readFileSync('F:/DOANTOTNGHIEP/.ua/intermediate/scan-result.json','utf8'));
const paths=scan.files.map(f=>f.path||f);
const upper=paths.filter(p=>p.startsWith('Frontend/')).length;
const lower=paths.filter(p=>p.startsWith('frontend/')).length;
console.log('scan files Frontend/:',upper,'frontend/:',lower,'total:',paths.length);
const im=Object.keys(scan.importMap);
console.log('importMap keys Frontend/:',im.filter(k=>k.startsWith('Frontend/')).length,'frontend/:',im.filter(k=>k.startsWith('frontend/')).length);
// raw lowercase file paths on scan
console.log('scan lowercase sample:',paths.filter(p=>p.startsWith('frontend/')).slice(0,40));
