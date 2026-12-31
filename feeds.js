// Reads the National Weather Service feeds. The page loads this in the browser; update.js uses it on GitHub.
(function(root){
const NWS='https://api.weather.gov/',GRID=NWS+'gridpoints/BOX/76,123/forecast',server=typeof window==='undefined';
const num=v=>typeof v==='number'&&isFinite(v);
async function get(url){
 const o={signal:AbortSignal.timeout?.(15000),cache:'no-store'};
 if(server)o.headers={'User-Agent':'Beach Plum weather page (github.com/outandaboutpi/beachplum)'};
 const r=await fetch(url,o);if(!r.ok)throw new Error(r.status+' '+url);return r;
}
const json=async url=>(await get(url)).json();
// "Chance Light Rain then Mostly Cloudy" becomes "Light rain": the first real condition, at most 16 letters
const WORDS=[[/thunder|t-?storm/i,'Thunderstorms'],[/blizzard/i,'Blizzard'],[/freezing rain|freezing drizzle/i,'Freezing rain'],[/rain.*snow|snow.*rain|wintry/i,'Rain and snow'],[/sleet/i,'Sleet'],[/snow shower/i,'Snow showers'],[/flurr/i,'Flurries'],[/heavy snow/i,'Heavy snow'],[/light snow/i,'Light snow'],[/snow/i,'Snow'],[/heavy rain/i,'Heavy rain'],[/light rain/i,'Light rain'],[/shower/i,'Showers'],[/drizzle/i,'Drizzle'],[/rain/i,'Rain'],[/fog/i,'Foggy'],[/haze/i,'Hazy'],[/mostly cloudy/i,'Mostly cloudy'],[/partly cloudy/i,'Partly cloudy'],[/partly sunny/i,'Partly sunny'],[/mostly sunny|mostly clear/i,'Mostly sunny','Mostly clear'],[/sunny|clear/i,'Sunny','Clear'],[/cloud|overcast/i,'Cloudy'],[/wind|breez|blust/i,'Windy']];
function label(s,night){
 const p=String(s||'').split(/ then /i),w=/^(slight chance|isolated)/i.test(p[0])&&p[1]?p[1]:p[0],hit=WORDS.find(([re])=>re.test(w));
 return hit?night&&hit[2]||hit[1]:w.trim().slice(0,16);
}
async function days(){
 const p=(await json(GRID)).properties,out=[];
 if(Date.now()-Date.parse(p.updateTime)>36*36e5)throw new Error('old forecast');
 p.periods.forEach((q,i,ps)=>{const n=ps[i+1];if(q.isDaytime&&n&&!n.isDaytime&&num(q.temperature)&&num(n.temperature))out.push({d:q.startTime.slice(0,10),hi:q.temperature,lo:n.temperature,w:label(q.shortForecast)})});
 return{days:out};
}
async function now(){
 const t=Date.now(),q=(await json(GRID+'/hourly')).properties.periods.find(q=>Date.parse(q.startTime)<=t&&t<Date.parse(q.endTime));
 if(!q||!num(q.temperature))throw new Error('no current hour');return{temp:q.temperature,text:label(q.shortForecast,!q.isDaytime),at:t};
}
// The "WHAT" line of an alert says what is expected
function what(p){
 const m=/WHAT\.{3}([\s\S]*?)(?:\n\s*\n|\n\s*\*|$)/.exec(p.description||''),s=(m?m[1]:'').replace(/\s+/g,' ').trim();
 return s.length>180?s.slice(0,180).replace(/\s+\S*$/,'')+'…':s;
}
async function alerts(){
 const f=(await json(NWS+'alerts/active?point=42.815,-70.819')).features,by=new Map();
 for(const{properties:p}of f){if(!p||p.status!=='Actual'||p.messageType==='Cancel')continue;
  const a={n:p.event,from:Date.parse(p.onset||p.effective)||0,to:Date.parse(p.ends||p.expires)||undefined,say:what(p)},b=by.get(a.n);if(!b||(a.to||0)>(b.to||0))by.set(a.n,a)}
 return{alerts:{at:Date.now(),items:[...by.values()]}};
}
// Surf: the Weather Service's surf zone forecast for the beaches from Beverly to Newburyport (zone MAZ007), a text bulletin issued early each morning and
// again in the afternoon. Returns {at: when it was issued, days: [{d: date, h: "3–5 ft", f: feet for the drawing, rip, w: "NW, 10 mph"}]}, or null.
const WD=['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'],MO='JanFebMarAprMayJunJulAugSepOctNovDec';
function surfText(t){
 const z=String(t||'').replace(/\r/g,'').split('$$').find(q=>/^MAZ007/m.test(q)||/^MAZ[\d>-]*007/m.test(q));if(!z)return null;
 const m=/(\d{1,2})(\d\d) ([AP])M E([SD])T \w{3} (\w{3}) +(\d{1,2}) (\d{4})/.exec(z);if(!m)return null;
 const d0=Date.UTC(+m[7],MO.indexOf(m[5])/3,+m[6]),at=d0+((+m[1]%12+(m[3]==='P'?12:0)+(m[4]==='S'?5:4))*60+ +m[2])*6e4,iso=n=>new Date(d0+n*864e5).toISOString().slice(0,10),dow=new Date(d0).getUTCDay(),days=[];
 let n=0;const P=[...z.split(/\n\s*&&/)[0].matchAll(/^\.([A-Z][A-Z' ]*?)\.{3}([\s\S]*?)(?=^\.[A-Z]|(?![\s\S]))/gm)];
 P.forEach(([,name,body],i)=>{
  if(/NIGHT|EVENING/.test(name))return;
  const now=/TODAY|THIS (MORNING|AFTERNOON)/.test(name),w=WD.findIndex(x=>name.startsWith(x));
  // a weekday gives its own date; a holiday name is the day after the one before it
  n=now?0:w>=0?(w-dow+7)%7||7:n+1;
  const s=body.replace(/\s+/g,' '),h=/surf heights?[ .]*(?:of |near |around |about |up to )*(\d+)(?: (?:to|or) (\d+))? (?:feet|foot|ft)( or less)?/i.exec(s);if(!h)return;
  const r=/Rip Current Risk\W*?\.+ *(Low|Moderate|High)/i.exec(s),v=/Winds?\.{2,} *([^.]*)/i.exec(s)||/((?:north|south|east|west|light)\w* (?:and variable )?winds?[^.]*)/i.exec(s),q=v&&/^(north|south|east|west)(east|west)?/i.exec(v[1]),k=v&&/(\d+)(?: to (\d+))? mph/i.exec(v[1]);
  const o={d:iso(n),h:h[3]?'0–'+h[1]+' ft':h[1]+(h[2]&&h[2]!==h[1]?'–'+h[2]:'')+' ft',f:h[3]?h[1]/2:h[2]?(+h[1]+ +h[2])/2:+h[1]};
  if(r)o.rip=r[1].toLowerCase();if(q&&k)o.w=(q[1][0]+(q[2]||'').slice(0,1)).toUpperCase()+', '+k[1]+(k[2]?'–'+k[2]:'')+' mph';else if(v&&/light|variable/i.test(v[1]))o.w='light';
  const j=/ (?:THROUGH|AND) (\w+DAY)$/.exec(name),e=j?(WD.indexOf(j[1])-dow+7)%7||7:n;
  for(;n<=e;n++)days.push({...o,d:iso(n)});n=e;
 });
 return days.length?{at,days}:null;
}
// keep today's entry from the older of two forecasts: the afternoon one starts with tomorrow
const surfJoin=(a,b)=>{if(!a||!b)return a||b;const[n,o]=a.at>=b.at?[a,b]:[b,a];return{at:n.at,days:[...o.days.filter(q=>q.d<n.days[0].d),...n.days]}};
async function surf(){
 const g=(await json(NWS+'products/types/SRF/locations/BOX'))['@graph'],d0=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York'}).format(new Date());let s=null;
 for(const q of g.slice(0,4)){s=surfJoin(s,surfText((await json(NWS+'products/'+q.id)).productText));if(s&&s.days.some(x=>x.d===d0))break}
 if(!s)throw new Error('no surf forecast');return{surf:s};
}
root.Feeds={days,now,alerts,surf,surfText,surfJoin,label,json,get,num};
})(typeof window==='undefined'?module.exports:window);
