const fs=require('fs');
const g=JSON.parse(fs.readFileSync('F:/DOANTOTNGHIEP/.ua/intermediate/assembled-graph.json','utf8'));
console.log('keys:',Object.keys(g));
console.log('nodes:',g.nodes.length,'edges:',g.edges.length);
const ntypes={};g.nodes.forEach(n=>ntypes[n.type]=(ntypes[n.type]||0)+1);
console.log('nodeTypes:',JSON.stringify(ntypes,null,1));
const etypes={};g.edges.forEach(e=>etypes[e.type]=(etypes[e.type]||0)+1);
console.log('edgeTypes:',JSON.stringify(etypes));
// sample node
console.log('sample node:',JSON.stringify(g.nodes[0],null,1));
console.log('sample edge:',JSON.stringify(g.edges[0],null,1));
// missing fields / unknown types / complexity
const knownTypes=new Set(['file','function','class','module','concept','config','document','service','table','endpoint','pipeline','schema','resource']);
const bad=g.nodes.filter(n=>!knownTypes.has(n.type));
console.log('unknown types:',bad.length, bad.slice(0,10).map(n=>n.type+'|'+n.id));
const cx={};g.nodes.forEach(n=>cx[n.complexity]=(cx[n.complexity]||0)+1);
console.log('complexity distribution:',JSON.stringify(cx));
const noId=g.nodes.filter(n=>!n.id);console.log('no id:',noId.length);
const noSummary=g.nodes.filter(n=>!n.summary);console.log('no summary:',noSummary.length, noSummary.slice(0,5).map(n=>n.id));
const noName=g.nodes.filter(n=>!n.name);console.log('no name:',noName.length);
const noTags=g.nodes.filter(n=>!n.tags||!n.tags.length);console.log('no tags:',noTags.length, noTags.slice(0,5).map(n=>n.id));
const ids=new Set(g.nodes.map(n=>n.id));
const dangling=g.edges.filter(e=>!ids.has(e.source)||!ids.has(e.target));
console.log('dangling edges:',dangling.length);
const dupIds = g.nodes.length - ids.size; console.log('duplicate ids:',dupIds);
