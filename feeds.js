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
root.Feeds={days,now,alerts,label,json,get,num};
})(typeof window==='undefined'?module.exports:window);
