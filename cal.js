// Calendar entries for Out & About. The page uses this to name the files; make-calendar.js uses it to write them.
(root=>{
const TZ='America/New_York',add=(d,n)=>new Date(Date.parse(d+'T12:00Z')+n*864e5).toISOString().slice(0,10);
const mapq=q=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(/^Riptide/.test(q.p)||/^riptide\|/.test(q.k)?'Riptide Cafe & Bar, 23 Plum Island Blvd, Newbury, MA':/^joppa\|/.test(q.k)&&/Joppa Flats/.test(q.p)?'Joppa Flats Education Center, 1 Plum Island Turnpike, Newburyport, MA':/^joppa\|/.test(q.k)?(/^Cape Ann/.test(q.p)?'Cape Ann':q.p.replace(/\. .*$/,''))+(/, NH$/.test(q.p)?'':', MA'):/^Sunset Club/.test(q.p)?'Sunset Club, 4 Old Point Rd, Newbury, MA':/^Porches/.test(q.p)?'Plum Island, Newbury, MA':/^Downtown Newburyport/.test(q.p)?'Market Square, Newburyport, MA':/^Hampton Beach/.test(q.p)?'Hampton Beach, 169 Ocean Blvd, Hampton, NH':/^The Grog/.test(q.p)?'The Grog, 13 Middle St, Newburyport, MA':/^The Goat/.test(q.p)?'The Goat, 54 Merrimac St, Newburyport, MA':/Portsmouth/.test(q.k+q.p)||/^portsmouth\|/.test(q.k)?(/Music Hall Lounge/.test(q.p)?'The Music Hall Lounge, 131 Congress St':/Historic Theater/.test(q.p)?'The Music Hall, 28 Chestnut St':q.p.replace(/, Portsmouth$/,''))+', Portsmouth, NH':/Cider Hill/.test(q.p)||!q.p?'Cider Hill Farm, 45 Fern Ave, Amesbury, MA':q.p+', MA');
// "1, 4 & 7 PM" gives three start times, "10 AM–2 PM" one with an end; no clock time gives an all-day entry
function times(t){
 t=String(t||'').replace(/noon/gi,'12 PM').replace(/midnight/gi,'12 AM');const M=[...t.matchAll(/(\d{1,2})(?::(\d\d))?\s*([ap])?m?/gi)].map(m=>({h:+m[1]%12,m:+m[2]||0,a:(m[3]||'').toLowerCase()}));if(!M.length||!M.some(x=>x.a))return[];
 const rng=M.length===2&&/\d\s*(?:[ap]m)?\s*[–-]\s*\d/i.test(t);
 for(let i=M.length-1;i>=0;i--)if(!M[i].a){const nx=M[i+1];M[i].a=nx?(nx.a==='p'&&nx.h<M[i].h&&rng?'a':nx.a):'p'}
 const v=M.map(x=>(x.h+(x.a==='p'?12:0))*60+x.m);if(rng)return[{s:v[0],e:v[1]<=v[0]?v[1]+1440:v[1]}];return v.map(s=>({s}))}
const clock=n=>{n%=1440;const h=Math.floor(n/60);return`${h%12||12}${n%60?':'+String(n%60).padStart(2,'0'):''} ${h<12?'AM':'PM'}`};
const F=new Intl.DateTimeFormat('en-CA',{timeZone:TZ,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
const utc=(d,n)=>{const g=Date.parse(d+'T00:00Z')+n*6e4,f=x=>F.format(x).replace(/\D/g,'');for(const o of[4,5])if(f(g+o*36e5)===new Date(g).toISOString().slice(0,16).replace(/\D/g,''))return g+o*36e5;return g+5*36e5};
const z=n=>new Date(n).toISOString().replace(/[-:]|\.\d+/g,'');
// q = {n: name, p: place, u: page, k: 'source|name'}, d = date, t = listed time, i = which showing
function entry(q,d,t,i=0){
 const x=times(t)[i],A=x?utc(d,x.s):0,B=x?(x.e?utc(d,x.e):A+2*36e5):0,d8=d.replace(/-/g,''),e8=add(d,1).replace(/-/g,''),place=decodeURIComponent(mapq(q).split('query=')[1]),u=q.u||'';
 const note=[t?'Listed time: '+t:'No start time listed',x&&!x.e?'End time is a guess':'','Check with the place before you go.',u].filter(Boolean).join('\n'),id=d8+'-'+(x?x.s:'day')+'-'+q.k.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 return{x,z,A,B,d8,e8,place,note,u,id,file:id+'.ics'}}
function ics(q,d,t,i,stamp){
 const{x,A,B,d8,e8,place,note,u,id}=entry(q,d,t,i),E=v=>String(v).replace(/([\\;,])/g,'\\$1').replace(/\n/g,'\\n'),fold=l=>{const o=[];let r='';for(const ch of l){if(new TextEncoder().encode(r+ch).length>72){o.push(r);r=' '}r+=ch}o.push(r);return o.join('\r\n')};
 return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Out and About//EN','METHOD:PUBLISH','BEGIN:VEVENT','UID:'+id+'@outandaboutpi.github.io','DTSTAMP:'+z(stamp),x?'DTSTART:'+z(A):'DTSTART;VALUE=DATE:'+d8,x?'DTEND:'+z(B):'DTEND;VALUE=DATE:'+e8,'SUMMARY:'+E(q.n),'LOCATION:'+E(place),'DESCRIPTION:'+E(note),...(u?['URL:'+u]:[]),'END:VEVENT','END:VCALENDAR'].map(fold).join('\r\n')+'\r\n'}
const api={times,clock,utc,mapq,entry,ics};if(typeof module!=='undefined')module.exports=api;else root.OutCal=api;
})(this);
