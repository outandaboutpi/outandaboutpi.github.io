// Beach Plum's weather, daylight, tides, alerts and power, running inside Out & About
{
const $=i=>document.getElementById(i),R=Math.PI/180,D=864e5,LAT=42.815,LON=-70.819,TZ='America/New_York';
const sin=x=>Math.sin(x*R),cos=x=>Math.cos(x*R),mod=(a,b)=>((a%b)+b)%b;
// --- Sun (NOAA solar equations). A "day" is a whole number of days since 1970-01-01.
function sun(ms){
 const T=(ms/D+2440587.5-2451545)/36525,L=mod(280.46646+T*(36000.76983+T*.0003032),360),M=357.52911+T*(35999.05029-.0001537*T),e=.016708634-T*.000042037;
 const C=sin(M)*(1.914602-T*.004817)+sin(2*M)*(.019993-.000101*T)+sin(3*M)*.000289,O=125.04-1934.136*T;
 const lam=L+C-.00569-.00478*sin(O),ob=23.439291-.0130042*T+.00256*cos(O),dec=Math.asin(sin(ob)*sin(lam))/R,y=Math.tan(ob/2*R)**2;
 const eq=4/R*(y*sin(2*L)-2*e*sin(M)+4*e*y*sin(M)*cos(2*L)-.5*y*y*sin(4*L)-1.25*e*e*sin(2*M));
 return{dec,eq,lam:mod(lam,360)};
}
const memo={};
function day(n){
 if(memo[n])return memo[n];
 const at=s=>{let t=n*D+(720-4*LON)*6e4;for(let i=0;i<5;i++){const p=sun(t),H=Math.acos((sin(-.833)-sin(LAT)*sin(p.dec))/(cos(LAT)*cos(p.dec)))/R;t=n*D+(720-4*LON-p.eq+s*4*H)*6e4}return t};
 const rise=at(-1),set=at(1);
 return memo[n]={n,rise,set,len:Math.round((set-rise)/1e3)};
}
function place(ms){
 const p=sun(ms),H=mod(mod(ms,D)/6e4+p.eq+4*LON,1440)/4-180,alt=Math.asin(sin(LAT)*sin(p.dec)+cos(LAT)*cos(p.dec)*cos(H))/R;
 return{alt,az:180+Math.atan2(sin(H),cos(H)*sin(LAT)-Math.tan(p.dec*R)*cos(LAT))/R};
}
// --- Eastern-time dates
const pf=new Intl.DateTimeFormat('en-US',{timeZone:TZ,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'});
const parts=ms=>Object.fromEntries(pf.formatToParts(ms).map(p=>[p.type,+p.value]));
const dayOf=ms=>{const p=parts(ms);return Date.UTC(p.year,p.month-1,p.day)/D};
const mins=ms=>{const p=parts(ms);return p.hour*60+p.minute};
const clock=ms=>new Date(ms).toLocaleTimeString('en-US',{timeZone:TZ,hour:'numeric',minute:'2-digit'});
const fmt=(n,o)=>new Date(n*D).toLocaleDateString('en-US',{timeZone:'UTC',...o});
const yr=n=>new Date(n*D).getUTCFullYear();
function season(y,deg){let t=Date.UTC(y,0,1)+mod(deg-280.5,360)/360*365.2422*D;for(let i=0;i<8;i++)t+=(mod(deg-sun(t).lam+180,360)-180)/360*365.2422*D;return dayOf(t)}
const midnight=n=>n*D+(720-mins(n*D+D/2))*6e4,iso=n=>new Date(n*D).toISOString().slice(0,10); // Eastern midnight; 2026-12-29
const ok=v=>typeof v==='number'&&isFinite(v),f1=n=>n.toFixed(1),when=t=>new Date(t).toLocaleString('en-US',{timeZone:TZ,weekday:'short',hour:'numeric',minute:'2-digit'});
const isWet=w=>/rain|(?<!snow )shower|drizzle/i.test(w),isSnow=w=>/snow|flurr|blizzard|sleet|wintry/i.test(w);
const dice=k=>()=>(k=k*16807%2147483647)/2147483647; // same "random" numbers every time, so the drawings hold still
const svgUrl=(w,h,body)=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`)}")`;
const make=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e};
const hm=s=>`${Math.floor(Math.round(s/60)/60)}h ${String(Math.round(s/60)%60).padStart(2,'0')}m`;
const short=s=>{const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?`${h}h ${String(m).padStart(2,'0')}m`:m?`${m}m ${String(s%60).padStart(2,'0')}s`:`${s} sec`};
const delta=s=>(s<0?'−':'+')+short(Math.abs(s));
const hex=c=>[1,3,5].map(i=>parseInt(c.substr(i,2),16));
function mix(alt,ks){let i=1;while(i<ks.length-1&&alt>ks[i][0])i++;const[a,A]=ks[i-1],[b,B]=ks[i],t=Math.min(1,Math.max(0,(alt-a)/(b-a))),q=hex(B);return`rgb(${hex(A).map((v,j)=>Math.round(v+(q[j]-v)*t))})`}
let today,t0,t1; // today's day number, and when it starts and ends
function render(){
 const n=today=dayOf(Date.now()),d=day(n),df=d.len-day(n-1).len;t0=midnight(n);t1=midnight(n+1);
 $('date').textContent=fmt(n,{weekday:'long',month:'long',day:'numeric',year:'numeric'});
 $('len').textContent=hm(d.len);$('rs').textContent=`${Math.round(d.len/864)}% of the day`;
 $('mh').textContent=df<0?'Less Sun Today':'More Sun Today';$('diff').textContent=delta(df);$('diff').style.color=df<0?'#8f2c08':'var(--green)';
 const Y=yr(n),sp=season(Y,0),su=season(Y,90),toSummer=n>=sp&&n<su,goal=toSummer?su:n<sp?sp:season(Y+1,0),left=goal-n,name=toSummer?'Summer':'Spring';
 $('hand').textContent=n===sp?'Spring is here!':n===su?'Summer is here!':`Onward to ${name}!`;$('cd').textContent=`${left} ${left===1?'day':'days'}`;$('cw').textContent=`until ${name.toLowerCase()}, ${fmt(goal,{month:'short',day:'numeric'})}`;
 dial();moon();
}
// The picture in the middle: sun and moon in the flat style of 1930s park posters.
// The dividing line moves so that the sun side covers exactly today's share of daylight.
const splitAt=f=>{let a=-1,b=1;for(let i=0;i<40;i++){const t=(a+b)/2;.5+(t*Math.sqrt(1-t*t)+Math.asin(t))/Math.PI<f?a=t:b=t}return 100+76*a};
// The man in the moon: the sun's sunglasses, nose and smile line up across the dividing line
const MOONMAN=`<circle cx="100" cy="94" r="44" fill="#f4e6c4"/><path d="M116 53A44 44 0 0 1 100 138Q146 112 116 53Z" fill="#d6c9a3"/><circle cx="117" cy="62" r="4" fill="#d6c9a3"/><circle cx="103" cy="57" r="2.5" fill="#d6c9a3"/><circle cx="80" cy="63" r="3.5" fill="#d6c9a3"/>
<path d="M99 86 110 109Q103 114 93 110Z" fill="#b9ab82"/>
<path d="M53 81H91L88 95 80 102H65L57 95Z" fill="#17293b"/><path d="M109 81H147L143 95 135 102H120L112 95Z" fill="#17293b"/><path d="M88 83H112" stroke="#17293b" stroke-width="5"/><path d="M62 84H70L63 97 60 94ZM74 84H78L69 101H66Z" fill="#9cc3d6"/><path d="M118 84H126L119 97 116 94ZM130 84H134L125 101H122Z" fill="#9cc3d6"/>
<path d="M76 114Q100 134 124 114Q100 122 76 114Z" fill="#17293b"/>`;
function face(f){
 const X=splitAt(f),dx=Math.sqrt(76*76-(X-100)**2),P=(q,R)=>`${(100+R*Math.sin(q)).toFixed(1)} ${(94-R*Math.cos(q)).toFixed(1)}`;
 let beams='',st='';for(let i=0;i<16;i++){const z=i/16*2*Math.PI;beams+=`M100 94L${P(z-.1,95)}L${P(z+.1,95)}Z`}
 for(const[x,y,k]of[[111.9,34.2,3.000],[135.6,40.8,5.000],[150.7,60.1,3.5],[162.8,81.5,5.5],[160.8,106.1,3.5]])st+=`M${x} ${y-k}L${x+k*.3} ${y-k*.3} ${x+k} ${y} ${x+k*.3} ${y+k*.3} ${x} ${y+k} ${x-k*.3} ${y+k*.3} ${x-k} ${y} ${x-k*.3} ${y-k*.3}Z`;
 const sea=(c1,c2,c3)=>`<path d="M20 146H180V180H20Z" fill="${c1}"/><path d="M20 157Q40 151 60 157T100 157 140 157 180 157V180H20Z" fill="${c2}"/><path d="M62 151H88M96 153H132M80 164H112M120 163H140" stroke="${c3}" stroke-width="2"/>`;
 return `<defs><clipPath id="disc"><circle cx="100" cy="100" r="76"/></clipPath><clipPath id="cs"><rect x="0" y="0" width="${X}" height="200"/></clipPath><clipPath id="cm"><rect x="${X}" y="0" width="${200-X}" height="200"/></clipPath></defs><g clip-path="url(#disc)">
 <g clip-path="url(#cs)"><path d="M20 20H180V180H20Z" fill="#f1d493"/><path d="${beams}" fill="#e39a35"/><circle cx="100" cy="94" r="51" fill="#f7e6bd"/>${sea('#2f7a78','#1f5a5e','#f1d493')}
  <circle cx="100" cy="94" r="44" fill="#e8892b"/><path d="M100 50A44 44 0 0 0 72 128Q60 90 100 50Z" fill="#f4b244"/><path d="M118 54A44 44 0 0 1 100 138L104 122 124 112Z" fill="#c4502a"/><path d="M98 88 109 109 95 111Z" fill="#c4502a"/>
  <path d="M53 81H91L88 95 80 102H65L57 95Z" fill="#17293b"/><path d="M109 81H147L143 95 135 102H120L112 95Z" fill="#17293b"/><path d="M88 83H112" stroke="#17293b" stroke-width="5"/><path d="M62 84H70L63 97 60 94ZM74 84H78L69 101H66Z" fill="#5fa09a"/><path d="M118 84H126L119 97 116 94Z" fill="#5fa09a"/>
  <path d="M76 114Q100 134 124 114Q100 122 76 114Z" fill="#6d2417"/></g>
 <g clip-path="url(#cm)"><path d="M20 20H180V180H20Z" fill="#17293b"/><path d="${beams}" fill="#2f566b"/><circle cx="100" cy="94" r="51" fill="#8fa9b5"/><path d="${st}" fill="#f7e6bd"/>${sea('#1d4650','#122f3c','#d9cfa8')}
  ${MOONMAN}</g>
 <path d="M${X} ${100-dx}V${100+dx}" stroke="#f7e6bd" stroke-width="2"/></g><circle cx="100" cy="100" r="77" fill="none" stroke="#f7e6bd" stroke-width="2.5"/>`}
// 24-hour clock: noon at the top, midnight at the bottom, gold while the sun is up
function dial(){
 const d=day(today),now=Date.now(),g=t=>(mins(t)-720)/1440*2*Math.PI,xy=(q,R)=>`${(100+R*Math.sin(q)).toFixed(1)} ${(100-R*Math.cos(q)).toFixed(1)}`,a=g(d.rise),b=g(d.set),q=g(now),up=now>=d.rise&&now<d.set,pct=Math.round(d.len/864);
 $('dial').innerHTML=`<defs><path id="np" d="M16.3 100A83.7 83.7 0 0 1 183.7 100"/><path id="mp" d="M7.7 100A92.3 92.3 0 0 0 192.3 100"/></defs>
 <circle cx="100" cy="100" r="88" fill="none" stroke="#17293b" stroke-width="18"/><path d="M${xy(a,88)}A88 88 0 ${b-a>Math.PI?1:0} 1 ${xy(b,88)}" fill="none" stroke="#e39a35" stroke-width="18"/>
 <text><textPath href="#np" startOffset="50%">Noon</textPath></text><text style="fill:#fff"><textPath href="#mp" startOffset="50%">Midnight</textPath></text>
 ${face(d.len/86400)}<circle cx="${xy(q,88).replace(' ','" cy="')}" r="7.5" fill="#fffdf8" stroke="${up?'#c4502a':'#5fa09a'}" stroke-width="3.5"/>`;
 $('kr').textContent=clock(d.rise);$('ks').textContent=clock(d.set);
 $('dial').setAttribute('aria-label',`24-hour dial around a poster-style sun and man in the moon sharing one pair of sunglasses, divided to match: ${hm(d.len)} of sun, ${hm(86400-d.len)} of night. The marker shows the time now.`);
}
// --- Moon: angle from the sun (main terms of the lunar theory), good to a few minutes for the full moon
function moonAngle(ms){
 const T=(ms/D+2440587.5-2451545)/36525,L=218.3164477+481267.88123421*T,E=297.8501921+445267.1114034*T,M=357.5291092+35999.0502909*T,A=134.9633964+477198.8675055*T,F=93.272095+483202.0175233*T;
 const l=L+6.288774*sin(A)+1.274027*sin(2*E-A)+.658314*sin(2*E)+.213618*sin(2*A)-.185116*sin(M)-.114332*sin(2*F)+.058793*sin(2*E-2*A)+.057066*sin(2*E-M-A)+.053322*sin(2*E+A)+.045758*sin(2*E-M)-.040923*sin(M-A)-.03472*sin(E)-.030383*sin(M+A)+.015327*sin(2*E-2*F)-.012528*sin(A+2*F)+.01098*sin(A-2*F)+.010675*sin(4*E-A)+.010034*sin(3*A)+.008548*sin(4*E-2*A);
 return mod(l-sun(ms).lam,360);
}
function nextFull(ms){let t=ms+mod(180-moonAngle(ms),360)/360*29.530589*D;for(let i=0;i<8;i++)t+=(mod(180-moonAngle(t)+180,360)-180)/360*29.530589*D;return t}
function moonDisc(x,y,r,a){
 const k=Math.cos(a*R),wax=a<180,rx=Math.abs(k)*r;
 return`<circle cx="${x}" cy="${y}" r="${r}" fill="#31485c"/><path d="M${x} ${y-r}A${r} ${r} 0 0 ${wax?1:0} ${x} ${y+r}A${rx.toFixed(2)} ${r} 0 0 ${(k>0)===wax?0:1} ${x} ${y-r}Z" fill="#f4e6c4"/>`;
}
// The same moon man, whole, shown only on the day of the full moon
const moonFace=()=>`<g transform="translate(75 33) scale(${29/44}) translate(-100 -94)">${MOONMAN}</g>`;
function moon(){
 const now=Date.now(),a=moonAngle(now),full=nextFull(t0),fd=dayOf(full),left=fd-today;
 const near=(q,w)=>Math.abs(mod(a-q+180,360)-180)<w,name=left===0?'Full moon':near(0,6.1)?'New moon':near(90,6.1)?'First quarter':near(270,6.1)?'Last quarter':a<90?'Waxing crescent':a<180?'Waxing gibbous':a<270?'Waning gibbous':'Waning crescent';
 // today's moon large in the middle, with the moon a week ago and a week from now on either side
 const prev=mod(a-90,360),next=mod(a+90,360),c=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#cdbf98" opacity=".6"/>`;
 $('moon').innerHTML=`<path d="M4 33H146" stroke="#5fa09a" stroke-width="2" stroke-dasharray="1 6" stroke-linecap="round"/>${moonDisc(18,33,12,prev)}${moonDisc(132,33,12,next)}<circle cx="75" cy="33" r="33" fill="#17293b"/>${left===0?moonFace():`${moonDisc(75,33,29,a)}<g>${c(66,24,4.5)}${c(82,40,5.5)}${c(70,45,3)}${c(86,22,3)}</g>`}`;
 $('moon').setAttribute('aria-label',`${name}, ${Math.round((1-Math.cos(a*R))*50)}% lit. Smaller moons show about a week ago and a week from now.`);
 $('mname').textContent=name;
 $('md').textContent=left===0?'Tonight':`${left} ${left===1?'day':'days'}`;
 $('mw').textContent=left===0?'look up!':`to full moon, ${fmt(fd,{month:'short',day:'numeric'})}`;
}
function tick(){
 const now=Date.now();if(now>=t1||now<t0){render();temp()}
 const d=day(today),f=s=>{s=Math.max(0,Math.floor(s/1e3));return`${Math.floor(s/3600)}h ${String(Math.floor(s%3600/60)).padStart(2,'0')}m ${String(s%60).padStart(2,'0')}s`};
 $('left').textContent=now<d.rise?`Sunrise in ${f(d.rise-now)}`:now<d.set?`${f(d.set-now)} of daylight left today`:`Next sunrise in ${f(day(today+1).rise-now)}`;
}
// Temperature: the "weather/now" record holds the daily noon reading plus a few days of forecast highs and lows
// --- Second page: the week's forecast. Swipe left for it, right to come back, or tap the dots.
function wicon(w){
 const ray=(x,y,r)=>{let o='';for(let i=0;i<8;i++){const q=i*Math.PI/4,c=Math.cos(q),z=Math.sin(q);o+=`M${(x+c*(r+3)).toFixed(1)} ${(y+z*(r+3)).toFixed(1)}L${(x+c*(r+7)).toFixed(1)} ${(y+z*(r+7)).toFixed(1)}`}return`<circle cx="${x}" cy="${y}" r="${r}" fill="#e39a35"/><path d="${o}" stroke="#c4502a" stroke-width="2.5" stroke-linecap="round"/>`};
 const cloud=(x,y,k,a,b)=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M8 24A8 8 0 0 1 9 8 11 11 0 0 1 30 6 9 9 0 0 1 32 24Z" fill="${a}"/><path d="M8 24A8 8 0 0 1 4 9Q10 18 38 19A9 9 0 0 1 32 24Z" fill="${b}"/></g>`;
 const drops=xs=>xs.map(([x,y])=>`<path d="M${x} ${y}l-3 8" stroke="#2f7fa6" stroke-width="3" stroke-linecap="round"/>`).join(''),flakes=xs=>xs.map(([x,y])=>`<path d="M${x-3.5} ${y}h7M${x-1.8} ${y-3}l3.6 6M${x+1.8} ${y-3}l-3.6 6" stroke="#3f86a8" stroke-width="1.7" stroke-linecap="round"/>`).join('');
 const G=['#8aa2ae','#5c7484'],L=['#b9cad1','#8aa2ae'],top=c=>cloud(3,4,1.02,...c),sn=isSnow(w),ra=isWet(w),hv=/heavy|blizzard/i.test(w);let o;
 if(/thunder|storm/i.test(w)&&!sn)o=top(G)+'<path d="M26 26 17 38H23L20 47 32 34H25L29 26Z" fill="#e39a35"/>'+drops([[12,33],[38,33]]);
 else if(sn&&ra)o=top(G)+drops([[13,33],[35,33]])+flakes([[23,38],[42,41]]);
 else if(sn)o=top(L)+flakes(hv?[[10,35],[22,34],[34,35],[16,43],[28,43],[40,43]]:[[13,36],[24,42],[35,36]]);
 else if(ra)o=top(hv?G:L)+drops(hv?[[12,31],[20,36],[28,31],[36,36],[43,31]]:[[15,33],[26,36],[37,33]]);
 else if(/fog|haze|mist/i.test(w))o=top(L)+'<path d="M6 35H42M11 42H37" stroke="#8aa2ae" stroke-width="3.5" stroke-linecap="round"/>';
 else if(/wind|breez/i.test(w))o='<path d="M5 18H30A6 6 0 1 0 24 11M5 26H39A6 6 0 1 1 33 33M5 34H22A5 5 0 1 1 17 40" fill="none" stroke="#5c7484" stroke-width="3.5" stroke-linecap="round"/>';
 else if(/mostly cloudy/i.test(w))o=ray(32,16,8)+cloud(3,14,1.05,...L);
 else if(/part|mostly|few/i.test(w))o=ray(20,20,10)+cloud(18,22,.74,...L);
 else if(/cloud|overcast/i.test(w))o=cloud(14,6,.8,...G)+cloud(3,14,1,...L);
 else if(/sun|clear|fair/i.test(w))o=ray(24,24,12);
 else o=cloud(4,11,1,...L);
 return`<svg viewBox="0 0 48 48" aria-hidden="true">${o}</svg>`;
}
function week(){
 const d0=iso(today),ds=days().filter(q=>q.d>=d0&&ok(q.hi)&&ok(q.lo)).slice(0,7);
 $('wn').hidden=!!ds.length;const lo=Math.min(...ds.map(q=>q.lo)),hi=Math.max(...ds.map(q=>q.hi)),sp=hi-lo||1;
 const st=[[15,79,147,181],[42,95,160,154],[62,244,178,68],[85,196,80,42]],col=t=>{let i=1;while(i<3&&t>st[i][0])i++;const a=st[i-1],b=st[i],k=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])));return`rgb(${[1,2,3].map(n=>Math.round(a[n]+(b[n]-a[n])*k))})`};
 $('wl').replaceChildren(...ds.map(q=>{const li=document.createElement('li'),w=String(q.w||'').trim().slice(0,16);
  li.innerHTML=`${wicon(w)}<div><span class="dy"></span><span class="wd"></span></div><div class="rg" role="img"><b>${Math.round(q.lo)}°</b><span class="tr"><i style="left:${((q.lo-lo)/sp*100).toFixed(1)}%;right:${((hi-q.hi)/sp*100).toFixed(1)}%;background:linear-gradient(90deg,${col(q.lo)},${col(q.hi)})"></i></span><b>${Math.round(q.hi)}°</b></div>`;
  li.querySelector('.dy').textContent=q.d===d0?'Today':new Date(q.d+'T12:00Z').toLocaleDateString('en-US',{weekday:'long',timeZone:'UTC'});li.querySelector('.wd').textContent=w;
  li.querySelector('.rg').setAttribute('aria-label',`High ${Math.round(q.hi)}, low ${Math.round(q.lo)}`);return li}));
}
// --- Third page: weather alerts ("alerts" in the weather/now record) and parking at the Parker River refuge
function alerts(){
 const now=Date.now(),a=wx&&wx.alerts,r=wx&&wx.refuge;
 const list=q=>(q&&Array.isArray(q.items)?q.items:[]).filter(e=>e&&typeof e.n==='string'&&(!ok(e.to)||e.to>now)).slice(0,8);
 const row=q=>{const li=make('li','');li.append(make('b',q.n));for(const t of[ok(q.from)&&q.from>now?`Starts ${when(q.from)}`:'',ok(q.to)?`Until ${when(q.to)}`:'',typeof q.say==='string'?q.say:''])if(t)li.append(make('span',t));return li};
 const on=list(a),seen=a&&ok(a.at),fresh=seen&&now-a.at<3*36e5;
 $('al').replaceChildren(...on.map(row));$('rl').replaceChildren(...list(r).map(row));
 $('abig').textContent=on.length?`${on.length} ${on.length===1?'alert':'alerts'} for the island`:fresh?'No alerts':'No recent check';$('abig').classList.toggle('hot',!!on.length);
 $('aat').textContent=seen?`Last checked ${when(a.at)}`:'Use the link below for now';
 $('aflag').innerHTML='<path d="M12 4V58" stroke="#17293b" stroke-width="4" stroke-linecap="round"/>'+(on.length?'<path d="M14 7H54V41H14Z" fill="#c4502a"/><path d="M26 17H42V31H26Z" fill="#17293b"/>':'<path d="M14 7 54 21 14 35Z" fill="#5fa09a"/>');
 const cut=power(now);
 const bad=[...on.map(e=>e.n),...(cut?['Power outage reported']:[])];$('t0').classList.toggle('on',!!bad.length);
 $('glance').classList.toggle('bad',!!bad.length);$('ax').classList.toggle('pw',cut&&!on.length);$('ga').textContent=bad.length?bad.join(' · '):(fresh?'No weather alerts':'Weather alerts')+' · '+($('wbig').textContent==='Power is on'?'Power is on':'Power status');
 // the refuge's own advice: in summer go on a weekday, or before 10 or after 3 on weekends and holidays
 const y=yr(today),wd=n=>new Date(n*D).getUTCDay(),at=(m,d)=>Date.UTC(y,m-1,d)/D,mem=at(5,31)-(wd(at(5,31))+6)%7,lab=at(9,1)+(8-wd(at(9,1)))%7;
 const season=today>=mem-2&&today<=lab,busy=season&&(wd(today)%6===0||[mem,at(6,19),at(7,4),lab].includes(today)),h=parts(now).hour;
 const[t,s]=!season?['Not the busy season','The regular lot closures come in summer, though a busy winter weekend can fill the lots too.']:!busy?['Better odds today','In summer the refuge suggests weekdays.']:h<10?['Go before 10 AM','On summer weekends and holidays the lots often fill by mid-morning.']:h<15?['Often full at this hour','On summer weekends and holidays the refuge suggests before 10 AM or after 3 PM.']:['Better odds after 3 PM','The busiest hours are usually over by now.'];
 $('pbig').textContent=t;$('psay').textContent=s;$('pbig').classList.toggle('hot',busy&&h>=10&&h<15);
 $('pbeach').hidden=today<at(4,1)||today>at(8,15);
 parkTag=busy&&h>=10&&h<15?'lots often full now':list(r).length?'notice posted':'parking info';park();
 const d=day(today);$('phrs').textContent=`Open sunrise to sunset: ${clock(d.rise)} to ${clock(d.set)} today.`;
}
// Power: customers out in Newbury and Newburyport, from National Grid's town list. The light goes dark once the reading is 3 hours old.
function power(now){
 const w=wx&&wx.power,ts=(w&&Array.isArray(w.towns)?w.towns:[]).filter(t=>t&&typeof t.n==='string'&&ok(t.out)&&ok(t.of)&&t.of>0).slice(0,4),has=!!ts.length&&ok(w.at),live=has&&now-w.at<3*36e5,red=live&&ts.some(t=>t.out/t.of>=.01),green=live&&!red;
 const lamp=(y,on,c,g)=>(on?`<circle cx="30" cy="${y}" r="14.5" fill="${c}" opacity=".45"/>`:'')+`<circle cx="30" cy="${y}" r="10.5" fill="${on?c:g}"/>`+(on?`<circle cx="26.5" cy="${y-3.5}" r="3" fill="#fff" opacity=".75"/>`:'');
 $('plight').innerHTML='<rect x="13" y="1" width="34" height="58" rx="10" fill="#17293b"/>'+lamp(16.5,red,'#ff4326','#4a2a2b')+lamp(43.5,green,'#3ddc6b','#1f4636');
 $('plight').setAttribute('aria-label',red?'Red light':green?'Green light':'Light off');
 $('wbig').textContent=red?'Power outage':green?'Power is on':'No recent reading';$('wbig').classList.toggle('hot',red);
 $('wat').textContent=has?`National Grid, ${when(w.at)}`:'Use the map link below for now';
 $('wtl').replaceChildren(...(has?ts:[]).map(t=>{const li=make('li',''),q=t.out/t.of*100;li.className='tn';li.append(make('b',t.n),make('span',t.out?`${t.out.toLocaleString('en-US')} of ${t.of.toLocaleString('en-US')} out (${q<1?'under 1':Math.round(q)}%)`:'No one reported out'));
  if(t.out&&typeof t.etr==='string'&&t.etr){const e=make('span',`Back on: ${t.etr}`);e.style.flexBasis='100%';li.append(e)}return li}));
 return red;
}
// The three weather pages. The main tabs and swipes in index.html call show() and step().
let pg=0;
function go(n){
 const b=document.body,m=$('wx'),fw=n>pg;if(n<0||n>1||n===pg)return false;pg=n;
 b.classList.toggle('wk',n===1);m.classList.remove('inl','inr');fit();void m.offsetWidth;m.classList.add(fw?'inl':'inr');setTimeout(()=>m.classList.remove('inl','inr'),300);
 [...$('sub').children].forEach((e,i)=>e.setAttribute('aria-pressed',i===n));return true;
}
[...$('sub').children].forEach((e,i)=>e.addEventListener('click',()=>go(i)));
// The note beside Parker River Refuge on the Places page
let parkTag='parking info';
function park(){
 const s=document.querySelector('[data-k=refuge] summary small');if(!s)return;s.dataset.n??=s.textContent;s.replaceChildren(...[s.dataset.n,parkTag].filter(Boolean).map(t=>make('span',t)));s.classList.toggle('hot',parkTag!=='parking info');
}
window.Weather={park,show(n){document.body.classList.add('wxon');if(n!=null)go(n);refit()},hide(){document.body.classList.remove('wxon');refit()},step:d=>go(pg+d)};
// The strip on the Today page: now, high and low, the next tide, the next sunrise or sunset, and any alert
function glance(){
 const now=Date.now(),d=days().find(q=>q.d===iso(today)),fresh=!!wx&&ok(wx.temp)&&dayOf(wx.at)===today,v=fresh?wx.temp:d&&ok(d.hi)?d.hi:null;
 $('glance').hidden=v===null;if(v===null)return;
 const w=String(fresh&&wx.text||d&&d.w||'');$('gi').innerHTML=wicon(w);$('gt').textContent=Math.round(v)+'°';$('gx').firstElementChild.textContent=w;
 $('gx').lastElementChild.textContent=(d&&ok(d.hi)&&ok(d.lo)?`High ${Math.round(d.hi)}°, low ${Math.round(d.lo)}°`:'')+(fresh?'':' (forecast)');
 unpack();const nx=tl.find(e=>e.t>now),s=day(today),up=now<s.rise?['Sunrise',s.rise]:now<s.set?['Sunset',s.set]:['Sunrise',day(today+1).rise];
 $('gd').textContent=nx?`${nx.h?'High':'Low'} tide ${clock(nx.t)}`:'';$('gu').textContent=`${up[0]} ${clock(up[1])}`;
}
let wx=null;
const days=()=>(wx&&Array.isArray(wx.days)?wx.days:[]).filter(q=>q&&typeof q.d==='string');
function temp(){
 week();alerts();glance();
 const d=days().find(q=>q.d===iso(today)),w=d&&typeof d.w==='string'?d.w.trim():'',hl=!!d&&ok(d.hi)&&ok(d.lo);
 wet=/thunder/i.test(w)||isWet(w)?/heavy|thunder/i.test(w)?2:1:0;snowy=isSnow(w)?/heavy|blizzard/i.test(w)?2:1:0;
 $('sky').textContent=w.slice(0,16)||'Today';$('hilo').hidden=!hl;
 if(hl)for(const[id,name,v]of[['hi','High',d.hi],['lo','Low',d.lo]]){$(id).textContent=Math.round(v)+'°';$(id).setAttribute('aria-label',`${name} ${Math.round(v)} degrees`)}
 const sea=wx&&wx.water,seaOk=!!sea&&ok(sea.temp)&&Date.now()-sea.at<72*36e5;$('water').hidden=!seaOk;if(seaOk)$('wt').textContent=Math.round(sea.temp)+'°F';
 const fresh=!!wx&&ok(wx.temp)&&dayOf(wx.at)===today,v=fresh?wx.temp:d&&ok(d.hi)?d.hi:null,el=$('temp');
 el.hidden=v===null;icy=v!==null&&v<36;
 if(v!==null){
  const c=Math.max(0,Math.min(100,v));$('deg').textContent=Math.round(v)+'°F';
  $('feel').textContent=fresh?[String(wx.text||''),'at '+clock(wx.at)].filter(Boolean).join(' · '):'Forecast high today';
  $('pin').style.left=c+'%';
  el.style.background=mix(c,[[0,'#1f4a63'],[40,'#1f5a5e'],[80,'#a8431f']]).replace('rgb(','rgba(').replace(')',',.84)');
 }
 fit();
}
// Live data: each feed fills in its own part, so one that fails leaves the rest. The last good copy is kept for weak signals.
let got=0,soon=0;const KEEP='beachplum-data';
try{const q=JSON.parse(localStorage.getItem(KEEP));if(q&&typeof q==='object')wx=q}catch{}
function add(p){
 const old=wx||{},n={...old,...p},d0=iso(dayOf(Date.now()));
 if(p.days&&old.days)n.days=[...old.days.filter(q=>q&&q.d>=d0&&p.days.length&&q.d<p.days[0].d),...p.days];
 if(p.power&&old.power&&old.power.at>p.power.at)n.power=old.power;
 if(p.surf&&old.surf)n.surf=Feeds.surfJoin(p.surf,old.surf);
 wx=n;try{localStorage.setItem(KEEP,JSON.stringify(wx))}catch{}clearTimeout(soon);soon=setTimeout(temp,60); // feeds that arrive together are drawn once
}
async function load(){
 got=Date.now();let saved=null; // the hourly file's forecast, shown only if the live one can't be reached
 try{const f=await Feeds.json('beachplum/data.json'),p={};if(f.water)p.water=f.water;if(f.power)p.power=f.power;if(f.days&&f.days.length)saved=f.days;
  // a saved reading is used only until the live one arrives
  if(ok(f.at)&&!(wx&&wx.at>f.at)){p.temp=f.temp;p.text=f.text;p.at=f.at}if(f.alerts&&!(wx&&wx.alerts&&wx.alerts.at>f.alerts.at))p.alerts=f.alerts;add(p)}catch{}
 // closure notices from the Parker River refuge; a notice not confirmed for three days is dropped
 try{const f=await Feeds.json('refuge.json');add({refuge:ok(f.at)&&Date.now()-f.at<3*D?f:null})}catch{}
 // the surf forecast as last saved by the posting task, in case the live one can't be reached
 try{const f=await Feeds.json('surf.json');if(ok(f.at)&&Array.isArray(f.days)&&f.days.length)add({surf:f})}catch{}
 for(const k of['now','days','alerts','surf'])Feeds[k]().then(add).catch(()=>{if(k==='days'&&saved)add({days:saved})});
}
// Icicles on the page and the temperature bar whenever the temperature shown is below 36
let icy=false,wet=0,snowy=0,drawn=''; // wet and snowy: 1 when rain or snow is in today's forecast, 2 when it is heavy
let stage={m:$('wx'),cards:'#wx .card:not([hidden])'};
function ice(){
 const tdy=!$('p0').hidden;document.body.classList.toggle('tdy',tdy);
 stage=tdy?{m:document.querySelector('main'),cards:'#glance:not([hidden]),#town:not([hidden]),#p0 .card'}:$('wx').hidden?null:{m:$('wx'),cards:'#wx .card:not([hidden])'};
 if(!stage){drawn='';document.querySelectorAll('.ice').forEach(e=>e.remove());return}
 const key=[tdy,icy,wet,snowy,...[stage.m,$('wx').querySelector('.bar'),...document.querySelectorAll(stage.cards)].map(e=>e.clientWidth)].join();if(key===drawn)return;drawn=key;
 document.querySelectorAll('.ice').forEach(e=>e.remove());document.body.classList.toggle('icy',icy);document.body.classList.toggle('wet',!!wet);document.body.classList.toggle('snowy',!!snowy);snow();rain();if(!icy)return;
 const rnd=dice(11),f=f1;
 const hang=(el,at,lo,hi,inset)=>{const W=el.clientWidth;if(!W)return;let x=inset,a='',b='',g='';
  while(x<W-inset-6){const w=5+rnd()*8,h=lo+(hi-lo)*rnd()**1.6,m=x+w*(.4+rnd()*.2);
   a+=`M${f(x-1)} 0C${f(x+w*.25)} ${f(h*.3)} ${f(m-1)} ${f(h*.6)} ${f(m)} ${f(h)}C${f(m+1)} ${f(h*.6)} ${f(x+w*.75)} ${f(h*.3)} ${f(x+w+1)} 0Z`;
   b+=`M${f(m)} 0H${f(x+w+1)}C${f(x+w*.75)} ${f(h*.3)} ${f(m+1)} ${f(h*.6)} ${f(m)} ${f(h)}Z`;
   g+=`M${f(x+w*.3)} 1.5L${f(m-.8)} ${f(h*.55)}`;x+=w*(rnd()<.2?1.9:1)}
  el.insertAdjacentHTML('beforeend',`<svg class="ice" aria-hidden="true" height="${hi}" style="${at}"><path d="${a}" fill="#dff3fc" fill-opacity=".95"/><path d="${b}" fill="#8cc4e2" fill-opacity=".75"/><path d="${g}" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/><path d="M${inset} 0H${W-inset}" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`)};
 hang(stage.m,'top:0',9,27,0);
 for(const c of document.querySelectorAll(stage.cards))hang(c,'top:100%',5,16,14);
 hang(document.querySelector('.bar'),'top:calc(100% + 2px)',5,15,8);
}
// A bank of flat poster clouds along the top of the page
function clouds(m,W,rnd,...c){
 const puffs=(y,lo,hi,c)=>{let x=-10,b='';while(x<W+10){const r=lo+(hi-lo)*rnd();b+=`<circle cx="${(x+r*.8).toFixed(1)}" cy="${(y-r*.25).toFixed(1)}" r="${r.toFixed(1)}"/>`;x+=r*1.45}return`<g fill="${c}"><path d="M0 0H${W}V${y}H0Z"/>${b}</g>`};
 m.insertAdjacentHTML('beforeend',`<svg class="ice" aria-hidden="true" height="36" style="top:0;overflow:hidden">${puffs(16,14,21,c[0])}${puffs(9,11,17,c[1])}${puffs(3,8,13,c[2])}</svg>`);
}
// Snow: flakes drifting down behind the boxes, and a cap of snow piled on top of each one
function snow(){
 $('snow').hidden=!snowy;if(!snowy)return;
 const rnd=dice(23),f=f1;
 const flake=(x,y,r)=>[0,60,120].map(a=>`<path transform="translate(${x} ${y}) rotate(${a})" d="M0 ${-r}V${r}M${-r*.3} ${-r*.85}L0 ${-r*.5} ${r*.3} ${-r*.85}M${-r*.3} ${r*.85}L0 ${r*.5} ${r*.3} ${r*.85}" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none"/>`).join(''),dot=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".9"/>`;
 const all=[flake(24,34,8),dot(74,22,2.4),flake(96,84,6),dot(44,92,2),dot(12,128,2.8),flake(64,150,8.5),dot(104,166,2.2),flake(20,204,6),dot(84,212,2.8),dot(50,196,1.8),dot(100,40,1.8),dot(30,66,2.4),flake(104,206,5.5),dot(66,60,2.6),dot(40,164,2.2)];
 $('snow').firstChild.style.backgroundImage=svgUrl(120,240,all.slice(0,snowy>1?15:9).join(''));
 const m=stage.m,W=m.clientWidth;if(!W)return;
 if(!wet)clouds(m,W,rnd,'#7f929e','#a9b8c0','#d5dee2');
 const cap=(el,hi)=>{const w=el.clientWidth+(el.offsetWidth-el.clientWidth);if(!w)return;
  const pts=[];let x=0;while(x<w){pts.push([x,hi*(.45+rnd()*.55)]);x+=22+rnd()*30}pts.push([w,hi*.5]);
  const B=hi+3;let top=`M-2 ${B}Q-3 ${f(B-pts[0][1])} 6 ${f(B-pts[0][1])}`;
  for(let i=1;i<pts.length;i++){const[a,p]=pts[i-1],[b,q]=pts[i],c=(a+b)/2;top+=i===pts.length-1?`C${f(c)} ${f(B-p)} ${f(c)} ${f(B-q)} ${f(w-6)} ${f(B-q)}Q${f(w+3)} ${f(B-q)} ${f(w+2)} ${B}`:`C${f(c)} ${f(B-p)} ${f(c)} ${f(B-q)} ${f(b)} ${f(B-q)}`}
  let low='',y=w+2;while(y>-2){const g=Math.min(y+2,12+rnd()*18);low+=`q${f(-g/2)} ${f(3+rnd()*4)} ${f(-g)} 0`;y-=g}
  el.insertAdjacentHTML('beforeend',`<svg class="ice" aria-hidden="true" height="${B+8}" style="top:${-B-(el.clientTop||0)}px;left:${-(el.clientLeft||0)}px;width:${w}px"><path d="${top}${low}Z" fill="#bcd6e4"/><path d="${top}Z" fill="#fff"/></svg>`)};
 for(const c of document.querySelectorAll(stage.cards))cap(c,snowy>1?13:9);
 cap(document.querySelector('.bar'),6);
}
// Rain clouds, falling rain behind the boxes, and drops hanging where the icicles would be
function rain(){
 $('rain').hidden=!wet;if(!wet)return;
 const rnd=dice(5),f=f1;
 const ls=[[70,10,30],[34,48,42],[58,96,26],[20,130,36],[76,150,44],[44,196,28],[12,20,24],[66,214,20]].slice(0,wet>1?8:5);
 $('rain').firstChild.style.backgroundImage=svgUrl(80,240,ls.map(([x,y,h])=>[0,80].map(o=>`<path d="M${x+o} ${y}l${-h/3} ${h}M${x+o} ${y-240}l${-h/3} ${h}" stroke="#cfe6f0" stroke-width="2" stroke-linecap="round" opacity=".75"/>`).join('')).join(''));
 const m=stage.m,W=m.clientWidth;if(!W)return;
 clouds(m,W,rnd,'#5c7484','#8aa2ae','#b9cad1');
 if(icy)return;
 const drop=(x,y,r)=>`<path d="M${f(x)} ${f(y)}C${f(x+r*.5)} ${f(y+r*1.1)} ${f(x+r)} ${f(y+r*1.5)} ${f(x+r)} ${f(y+r*2.2)}A${f(r)} ${f(r)} 0 0 1 ${f(x-r)} ${f(y+r*2.2)}C${f(x-r)} ${f(y+r*1.5)} ${f(x-r*.5)} ${f(y+r*1.1)} ${f(x)} ${f(y)}Z" fill="#9fd0e6"/><path d="M${f(x)} ${f(y)}C${f(x+r*.5)} ${f(y+r*1.1)} ${f(x+r)} ${f(y+r*1.5)} ${f(x+r)} ${f(y+r*2.2)}A${f(r)} ${f(r)} 0 0 1 ${f(x)} ${f(y+r*3.2)}Z" fill="#4f93b5"/><circle cx="${f(x-r*.4)}" cy="${f(y+r*2)}" r="${f(r*.28)}" fill="#fff"/>`;
 const hang=(el,at,inset,gap,max)=>{const w=el.clientWidth;if(!w)return;let x=inset+4,o='';while(x<w-inset-4){const r=2+rnd()*(max-2);o+=drop(x,rnd()<.3?4+rnd()*3:-r*.4,r);x+=gap*(.55+rnd()*.9)}
  el.insertAdjacentHTML('beforeend',`<svg class="ice" aria-hidden="true" height="20" style="${at}">${o}<path d="M${inset} 0H${w-inset}" stroke="#cfe9f4" stroke-width="3" stroke-linecap="round"/></svg>`)};
 const gap=wet>1?17:27;
 for(const c of document.querySelectorAll(stage.cards))hang(c,'top:100%',10,gap,4.6);
 hang(document.querySelector('.bar'),'top:calc(100% + 2px)',10,gap,4);
}
// Today's cards are rebuilt when listings, towns or weekends change: dress the new ones
new MutationObserver(()=>{drawn='';refit()}).observe($('p0'),{childList:true});
// Keep everything inside the visible screen, whatever the phone's text size
const wide=e=>{const g=document.createRange();g.selectNodeContents(e);const b=g.getBoundingClientRect(),w=e.parentElement,c=getComputedStyle(w),o=w.getBoundingClientRect();return b.width>o.width-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight)-parseFloat(c.borderLeftWidth)-4};
function fit(){
 const ns=[...document.querySelectorAll('#wx p.n')],b=document.body;if($('wx').hidden)return ice();for(const e of ns)e.style.fontSize='';
 for(const e of ns)for(let z=.95;z>.4&&wide(e);z-=.05)e.style.fontSize=`calc(var(--fs)*${z})`;
 tides();surf();ice();
}
// --- Tides: NOAA station 8440452, Plum Island, worked out ahead through 2036
let tl=[];
// One day of tide as a wave, midnight to midnight: highs labelled over the crests, lows under the troughs
function wave(td,now){
 const el=$('wave'),W=el.clientWidth;if(!W)return;
 const X=t=>(t-t0)/D*W,ft=f=>f.toFixed(1).replace('-','−')+' ft';
 el.innerHTML='<text y="50">High</text>';const L=Math.max(16,el.firstChild.getBoundingClientRect().height),pad=L*2+16,H=pad*2+Math.max(64,Math.min(120,W*.17));
 const at=t=>{const i=tl.findIndex(e=>e.t>t),a=tl[i-1],b=tl[i];return a&&b?(a.f+b.f)/2+(a.f-b.f)/2*Math.cos(Math.PI*(t-a.t)/(b.t-a.t)):0};
 const hs=[];for(let i=0;i<=96;i++)hs.push(at(t0+i*9e5));const lo=Math.min(...hs,...td.map(e=>e.f)),hi=Math.max(...hs,...td.map(e=>e.f)),Y=f=>pad+(hi-f)/(hi-lo||1)*(H-2*pad);
 const line=d=>hs.map((f,i)=>`${i?'L':'M'}${(i/96*W).toFixed(1)} ${(Y(f)+d).toFixed(1)}`).join(''),body=d=>line(d)+`L${W} ${H}L0 ${H}Z`;
 el.setAttribute('height',H);el.setAttribute('viewBox',`0 0 ${W} ${H}`);
 el.innerHTML=`<path d="${body(-6)}" fill="#5fa09a"/><path d="${body(0)}" fill="#1f5a5e"/><path d="${line(-6)}" fill="none" stroke="#fffaf0" stroke-width="2.5"/>`
 +td.map(e=>{const y=e.h?Y(e.f)-14-L:Y(e.f)+8+L;return`<text x="${X(e.t).toFixed(1)}" y="${y.toFixed(1)}" fill="${e.h?'#0a1c47':'#fffaf0'}"><tspan>${e.h?'High':'Low'} ${ft(e.f)}</tspan><tspan x="${X(e.t).toFixed(1)}" dy="${(L*.92).toFixed(1)}">${clock(e.t)}</tspan></text>`}).join('')
 +`<circle cx="${X(now).toFixed(1)}" cy="${(Y(at(now))-3).toFixed(1)}" r="7.5" fill="#fffdf8" stroke="#c4502a" stroke-width="3.5"/>`;
 // slide labels near midnight in from the edges
 for(const t of el.querySelectorAll('text')){const b=t.getBBox(),d=b.x<10?10-b.x:b.x+b.width>W-10?W-10-b.x-b.width:0;if(d)t.setAttribute('transform',`translate(${d.toFixed(1)} 0)`)}
 el.setAttribute('aria-label','Tides today: '+td.map(e=>`${e.h?'high':'low'} ${ft(e.f)} at ${clock(e.t)}`).join(', '));
}
function tides(){
 unpack();const now=Date.now(),td=tl.filter(e=>e.t>=t0&&e.t<t1),nx=tl.find(e=>e.t>now);
 $('tide').hidden=!td.length;if(!td.length)return;
 wave(td,now);
 if(nx){const m=Math.round((nx.t-now)/6e4);$('tnow').textContent=`${nx.h?'Rising, high':'Falling, low'} in ${m>=60?Math.floor(m/60)+'h ':''}${m%60}m`}
}
// --- Surf: a poster scene, drawn to fit. Each coming day is a wave as high as its forecast.
const BOARD='M0-132C18-106 27-64 27-8C27 52 20 98 10 126Q0 133-10 126C-20 98-27 52-27-8C-27-64-18-106 0-132Z';
function surf(){
 const s=wx&&wx.surf,box=$('surf'),d0=iso(today),ds=(s&&Array.isArray(s.days)?s.days:[]).filter(q=>q&&q.d>=d0&&q.d<=iso(today+6)&&ok(q.f)&&typeof q.h==='string').slice(0,5),a=ds[0];
 // a forecast more than a day and a half old is not shown
 const on=!!a&&a.d<=iso(today+1)&&Date.now()-s.at<36*36e5;box.hidden=!on;if(!on)return;
 const W=box.clientWidth,el=$('sfs');if(!W)return;
 $('sfh').textContent=a.d===d0?'Surf Today':'Surf Tomorrow';$('sfb').textContent=a.h.slice(0,9);
 const rip=$('sfr'),risk=/^(low|moderate|high)$/.test(a.rip)?a.rip:'';rip.hidden=!risk;rip.classList.toggle('hi',risk==='high');
 $('sfw').hidden=!a.w;$('sfw').textContent='Wind '+String(a.w||'').slice(0,14);
 const inn=$('sfi'),room=W-78;for(const t of['Rip currents: ','Rip risk: ']){rip.textContent=t+risk;inn.classList.toggle('st',false);if(inn.offsetLeft+inn.offsetWidth<=room)break}
 inn.classList.toggle('st',inn.offsetLeft+inn.offsetWidth>room);
 const F=ds.slice(1),n=F.length||1,cw=(W-84)/n,X=i=>5+cw*(i+.5),top=inn.offsetTop+inn.offsetHeight,c0=top+64;
 el.innerHTML='<text class="d">Wed</text><text class="h">8 ft</text>';const[L,M]=[...el.children].map(e=>Math.max(14,e.getBoundingClientRect().height)),y1=c0+6+L*.8,y2=y1+M*.8+2,H=Math.ceil(y2+13);
 const Y=f=>c0-Math.max(0,Math.min(f,10))*5,P=[[X(-1),Y(a.f)],...F.map((q,i)=>[X(i),Y(q.f)]),[W-48,Y(5)],[W+40,Y(2)]],K=[];
 P.forEach((q,i)=>{K.push(q);const e=P[i+1];if(e)K.push([(q[0]+e[0])/2,Math.max(q[1],e[1])+6])});
 const line=(o,dx=0)=>K.reduce((r,[x,y],i)=>{x+=dx;y+=o;if(!i)return`M${f1(x)} ${f1(y)}`;const m=(K[i-1][0]+dx+x)/2;return r+`C${f1(m)} ${f1(K[i-1][1]+o)} ${f1(m)} ${f1(y)} ${f1(x)} ${f1(y)}`},''),sea=(o,dx)=>line(o,dx)+`V${H}H-60V${f1(K[0][1])}Z`;
 const cx=W-88,cy=c0-32,R=W+H;let rays='';for(let i=0;i<32;i++){const g=i/16*Math.PI,p=q=>`${f1(cx+R*Math.sin(q))} ${f1(cy-R*Math.cos(q))}`;rays+=`M${cx} ${f1(cy)}L${p(g-.049)}L${p(g+.049)}Z`}
 const k=(H-23)/264,B=W-40,sand=(x,y)=>`M${W-x} ${H}Q${W-x+16} ${H-y+2} ${W-42} ${H-y}T${W} ${H-y-8}`;
 el.setAttribute('height',H);el.setAttribute('viewBox',`0 0 ${W} ${H}`);
 el.innerHTML=`<defs><clipPath id="sfc"><path d="${BOARD}"/></clipPath><linearGradient id="sfg"><stop offset="${f1(1-215/W)}" stop-color="#f3dfae"/><stop offset="${(1-75/W).toFixed(2)}" stop-color="#f3dfae" stop-opacity="0"/></linearGradient></defs><path d="M0 0H${W}V${H}H0Z" fill="#f3dfae"/><path d="${rays}" fill="#eab45a"/><path d="M0 0H${W}V${H}H0Z" fill="url(#sfg)"/><circle cx="${cx}" cy="${f1(cy)}" r="45" fill="#f7e6bd"/><circle cx="${cx}" cy="${f1(cy)}" r="38" fill="#c4502a"/>
 <path d="${sea(-6,24)}" fill="#5fa09a"/><path d="${sea(0)}" fill="#1f5a5c"/><path d="${line(8)}" fill="none" stroke="#2f7a78" stroke-width="3"/><path d="${line(0)}" fill="none" stroke="#fffaf0" stroke-width="3.5"/>
 <path d="${sand(84,28)}V${H}Z" fill="#e3b566"/><path d="${sand(84,28)}" fill="none" stroke="#fffaf0" stroke-width="4"/><path d="M${B} ${H-15}L${W} ${H-23}V${H-11}Z" fill="#a86f22"/>
 <g transform="translate(${B} ${f1((H-6)/2)}) rotate(5) scale(${k.toFixed(3)})"><path d="${BOARD}" fill="#fffaf0"/><g clip-path="url(#sfc)"><path d="M-30-140H30V-82L-30-62Z" fill="#c4502a"/><path d="M-30-54 30-74V-61L-30-41ZM-30 64 30 44V57L-30 77Z" fill="#e39a35"/><path d="M-30 85 30 65V140H-30Z" fill="#17293b"/><path d="M11-140H30V140H11Q19 0 11-140Z" fill="#17293b" opacity=".2"/></g><path d="M0-130V128" stroke="#17293b" stroke-width="2"/><path d="${BOARD}" fill="none" stroke="#17293b" stroke-width="3"/></g><path d="${sand(68,20)}V${H}Z" fill="#d39a3f"/>`;
 F.forEach((q,i)=>[['d',new Date(q.d+'T12:00Z').toLocaleDateString('en-US',{weekday:'short',timeZone:'UTC'}),y1],['h',q.h.slice(0,9),y2]].forEach(([c,t,y])=>{
  const e=document.createElementNS('http://www.w3.org/2000/svg','text');e.setAttribute('class',c);e.setAttribute('x',f1(X(i)));e.setAttribute('y',f1(y));e.textContent=t;el.append(e);}));
 // one size for all the heights, small enough for the widest
 const hs=[...el.querySelectorAll('.h')],w=Math.max(0,...hs.map(e=>e.getBBox().width));if(w>cw-5){const z=f1(parseFloat(getComputedStyle(hs[0]).fontSize)*(cw-5)/w)+'px';for(const e of hs)e.style.fontSize=z}
 el.setAttribute('aria-label','Coming days: '+F.map(q=>new Date(q.d+'T12:00Z').toLocaleDateString('en-US',{weekday:'long',timeZone:'UTC'})+' '+q.h).join(', '));
}
let table=null,tlDay=0;
function unpack(){
 if(!table||tlDay===today)return;tlDay=today;tl=[];const a=t0-2*D,b=t1+2*D;let t=table.start*6e4;
 for(let i=0;i<table.gap.length;i++){t+=table.gap[i]*6e4;if(t>b)break;if(t>a)tl.push({t,h:i%2?!table.firstHigh:table.firstHigh,f:table.ft[i]})}
}
fetch('tides.json').then(q=>q.json()).then(j=>{table=j;fit();glance()}).catch(()=>{$('tide').hidden=true});
// Start, then keep up: the countdown every second, the rest every minute, and nothing while the app is out of sight
const refresh=()=>{tick();dial();moon();temp()};let queued=0;
const refit=()=>{if(!queued)queued=requestAnimationFrame(()=>{queued=0;fit()})};
render();tick();temp();load();
setInterval(()=>document.hidden||tick(),1000);
setInterval(()=>{if(document.hidden)return;refresh();if(Date.now()-got>9*6e4)load()},6e4);
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;refresh();if(Date.now()-got>3*6e4)load()});
for(const e of['resize','load','pageshow'])addEventListener(e,refit);
{let w=0;new ResizeObserver(()=>{const n=$('wx').clientWidth;if(n&&n!==w)refit();w=n}).observe($('wx'))}
document.fonts?.ready.then(refit);document.fonts?.addEventListener?.('loadingdone',refit);
}
