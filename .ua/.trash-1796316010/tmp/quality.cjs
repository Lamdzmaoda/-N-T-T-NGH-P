const fs=require('fs');
const g=JSON.parse(fs.readFileSync('F:/DOANTOTNGHIEP/.ua/intermediate/assembled-graph.json','utf8'));
const scan=JSON.parse(fs.readFileSync('F:/DOANTOTNGHIEP/.ua/intermediate/scan-result.json','utf8'));
// id prefix vs type
const prefixFor={file:'file',function:'function',class:'class',module:'module',concept:'concept',config:'config',document:'document',service:'service',table:'table',endpoint:'endpoint',pipeline:'pipeline',schema:'schema',resource:'resource'};
let badPrefix=[];
g.nodes.forEach(n=>{const p=String(n.id).split(':')[0]; if(p!==prefixFor[n.type]) badPrefix.push(n.id+' type='+n.type+' prefix='+p);});
console.log('prefix/type mismatch:',badPrefix.length, badPrefix.slice(0,10));
// double prefix or project name prefix
console.log('ids with "MoniQ" or double prefix:', g.nodes.filter(n=>/^(MoniQ|doorbell|doantotnghiep)/i.test(n.id)||/^[a-z]+:(file|config|function|class):/.test(n.id)).length);
// tested_by edges
console.log('tested_by edges:',JSON.stringify(g.edges.filter(e=>e.type==='tested_by')));
console.log('tested tagged nodes:',g.nodes.filter(n=>(n.tags||[]).includes('tested')).map(n=>n.id));
// file coverage vs scan
const pathSet=new Set(scan.files.map(f=>f.path||f));
const lowerSet=new Map([...pathSet].map(p=>[p.toLowerCase(),p]));
const nodeFilePaths=new Set(g.nodes.filter(n=>['file','config','document','service','pipeline','schema','resource','table','endpoint'].includes(n.type)).map(n=>String(n.filePath||'').toLowerCase()));
const missing=scan.files.map(f=>f.path||f).filter(p=>!nodeFilePaths.has(p.toLowerCase()));
console.log('scan files without file-level node:',missing.length, missing.slice(0,30));
// nodes whose filePath not in scan inventory
const scanLower=new Set(scan.files.map(f=>(f.path||f).toLowerCase()));
const orphanNodes=[...new Set(g.nodes.filter(n=>n.filePath && !scanLower.has(String(n.filePath).toLowerCase())).map(n=>n.filePath))];
console.log('node filePaths not in scan inventory:',orphanNodes.length, orphanNodes.slice(0,20));
// edge direction/weight sanity
const validTypes=new Set(['imports','exports','contains','inherits','implements','calls','subscribes','publishes','middleware','reads_from','writes_to','transforms','validates','depends_on','tested_by','configures','related','similar_to','deploys','serves','provisions','triggers','migrates','documents','routes','defines_schema']);
const badE=g.edges.filter(e=>!validTypes.has(e.type)); console.log('invalid edge types:',badE.length);
const badW=g.edges.filter(e=>typeof e.weight!=='number'||e.weight<=0||e.weight>1); console.log('bad weights:',badW.length, badW.slice(0,5));
const badDir=g.edges.filter(e=>e.direction&&!['forward','backward','bidirectional'].includes(e.direction)); console.log('bad directions:',badDir.length);
// self loops
console.log('self-loop edges:',g.edges.filter(e=>e.source===e.target).length);
