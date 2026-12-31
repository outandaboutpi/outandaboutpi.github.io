// Run after lists.json changes: node make-calendar.js
// Checks lists.json, then writes one calendar file for every showing from today on into cal/.
const fs=require('fs'),path=require('path'),C=require('./cal.js'),html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const L=JSON.parse(fs.readFileSync(path.join(__dirname,'lists.json'),'utf8')),KEYS=['riptide','events','trustees','portsmouth','refuge','cinema','joppa','goat'];
// Joppa Flats and The Goat have files of their own; if one can't be read, its events are left out and the rest carries on
for(const k of ['joppa','goat'])try{L[k]=JSON.parse(fs.readFileSync(path.join(__dirname,k+'.json'),'utf8'))}catch{L[k]={items:[]}}
for(const k of ['weather',...KEYS])if(!L[k]||typeof L[k]!=='object'||!Array.isArray(L[k].items||L[k].days))throw new Error('lists.json has no usable "'+k+'" part');
// the page's own rules for place names and allowed links, so names of files always agree
const src=html.slice(html.indexOf('const SRC=['),html.indexOf('const OK=')),ok=html.slice(html.indexOf('const OK='),html.indexOf('const CATS=')),{SRC,OK}=new Function(src+ok+'return{SRC,OK}')();
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),dir=path.join(__dirname,'cal');
fs.mkdirSync(dir,{recursive:true});let n=0;const seen=new Set();
// a file is rewritten only when more than its time stamp has changed
const bare=v=>v.replace(/^DTSTAMP:.*$/m,''),save=(f,v)=>{if(!fs.existsSync(f)||bare(fs.readFileSync(f,'utf8'))!==bare(v))fs.writeFileSync(f,v)};
for(const k of KEYS){const s=SRC.find(x=>x.k===k);for(const q of L[k].items){if(!q||!q.n)continue;
 const name=String(q.n).slice(0,80),base={n:name,p:s.p(String(q.p||'')).slice(0,80),u:OK.test(q.u)?q.u:k==='riptide'?'https://www.riptidepi.com/':'',k:k+'|'+name};
 for(const x of Array.isArray(q.dates)?q.dates:[q]){if(!x||!/^\d{4}-\d\d-\d\d$/.test(x.d)||x.d<today)continue;const e=OK.test(x.u)?{...base,u:x.u}:base;
  for(let i=0;i<Math.max(1,C.times(x.t).length);i++){const f=C.entry(e,x.d,x.t,i).file;if(seen.has(f))continue;seen.add(f);save(path.join(dir,f),C.ics(e,x.d,x.t,i,L[k].at||Date.now()));n++}}}}
for(const f of fs.readdirSync(dir))if(!seen.has(f))fs.unlinkSync(path.join(dir,f));
console.log(n+' calendar files');
