// The map view. index.html loads this file the first time the map opens.
// It reads the places from window.TRIP (set in index.html), and their positions and types from positions.json.
//
// Addresses:  #map            every place
//             #map-a          one day
//             #map-a-3        one stop of that day (#map-a-3x is its second choice)
//             #map-p-PLACEID  one place on the map of everything
//             #map-near       what else is around, from the street map's own list (near.js)
//             #map-n-LAT,LNG  one of those
//             #map-v-PLACEID  a place that went viral (viral.js), shown in Nearby
//
// Your location is used in this browser only. This page never saves it or sends it anywhere.
// The TikTok and YouTube links in Nearby are plain links with an area's or a place's name in them, opened only when tapped.
{
const {days,food,quiet,sights,addedIds,anime,photos,videos,pic,vid,esc,place,dir,H,zones}=window.TRIP;
// The version in this file's own address, passed on so phones fetch the matching files
const V=((document.currentScript||{}).src||'').split('?')[1]||'';
const STYLE='https://tiles.openfreemap.org/styles/liberty'; // bright in dark mode too, so it reads like a map and outdoors
// Used only if the map above can't be reached
const PLAIN={version:8,sources:{osm:{type:'raster',tiles:['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],tileSize:256,maxzoom:19,attribution:'<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>'}},layers:[{id:'osm',type:'raster',source:'osm'}]};
const INK='#14161a',ME='#1769e0',MANY='#d6363c',FONT=['Noto Sans Bold'];
const $=i=>document.getElementById(i);
const css=getComputedStyle(document.documentElement);
const color=k=>css.getPropertyValue('--'+k).trim();
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const plain=s=>String(s||'').replace(/<[^>]*>/g,'').replace(/&#(\d+);/g,(m,c)=>String.fromCharCode(c));

// ---- the types of place: name, color, and an icon drawn as lines on a 24 by 24 grid
const TYPES={
 viral:['Viral','#14161a','M12.500 2.800c.4 3.700 5.700 6 5.700 11.200a6.200 6.200 0 0 1-12.400 0c0-2.300 1.100-4 2.500-5.300.2 1.600.8 2.600 1.700 3 .1-3.300.6-6.300 2.500-8.900z','#ffd21f'],
 food:['Food','#c2410c','M7 3v6a2.5 2.5 0 0 0 5 0V3M9.5 3v18M17 21V3c-2.200 1.500-3 4-3 7.500V13h3'],
 cafe:['Cafes and sweets','#8d5524','M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10.500h1.500a2.300 2.300 0 0 1 0 4.600H16M8.500 3v2.500M12.500 3v2.500'],
 sight:['Sights','#7a3fd1','M3.500 5c5 1.600 12 1.600 17 0M6 10.500h12M8 6.500V20M16 6.500V20'],
 park:['Gardens and walks','#23783a','M12 21v-6M12 3l4.500 6H14l4 6H6l4-6H7.500z'],
 shop:['Shops','#a15c00','M5.500 8.500h13l-1 11.500h-11zM9 8.500V7a3 3 0 0 1 6 0v1.500'],
 anime:['Anime','#c81e64','M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900-4.300-4.100 5.900-.8z'],
 station:['Stations','#46546a','M7.500 4h9A2.500 2.500 0 0 1 19 6.500V14a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6.500A2.500 2.500 0 0 1 7.500 4zM5 11h14M9 17l-2 4M15 17l2 4']
};
const glyph=t=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round"><path d="${TYPES[t][2]}"/></svg>`;
const dot=(t,n,quiet)=>`<i class="td" style="${quiet?'color':'background'}:${TYPES[t][1]}${!quiet&&TYPES[t][3]?';color:'+TYPES[t][3]:''}">${glyph(t)}${n?`<em>${n}</em>`:''}</i>`;

// ---- every place, once, with where it is used
let POS={};
const items=[],byKey=new Map(),byId=new Map();
const add=o=>{items.push(o);byKey.set(o.key,o);if(!byId.has(o.id))byId.set(o.id,o)};
const dayName=d=>d.l||d.nm||'Day '+d.k;
const collect=()=>{
 days.forEach(d=>d.s.forEach((x,i)=>{
  const k=d.k.toLowerCase()+'-'+(i+1);
  add({key:k,id:x.p[1],p:x.p,n:x.n,w:x.w,know:[x.k,x.d].filter(Boolean).join(' '),h:x.h,d,i:i+1,c:color(d.k),scene:x.v,next:x.l&&d.s[i+1]?{t:x.l[0],m:x.l[1],to:d.s[i+1]}:0});
  if(x.x)add({key:k+'x',id:x.x.p[1],p:x.x.p,n:x.x.n,w:x.x.w,know:[x.x.k,x.x.d].filter(Boolean).join(' '),h:x.x.t,d,i:i+1,alt:1,c:color(d.k)});
 }));
 const ex=(p,g)=>{if(!byId.has(p[1]))add({key:'p-'+p[1],id:p[1],p:[p[0],p[1]],n:p[0],w:p[2],know:p[3],h:addedIds.has(p[1])?'New idea':'Extra idea',extra:1,g})};
 food.forEach(g=>g[1].forEach(p=>ex(p,g[0])));
 quiet.forEach(g=>g[4].forEach(p=>ex(p,g[0])));
 Object.entries(sights).forEach(([z,l])=>l.forEach(p=>ex(p,z)));
 anime.forEach(g=>g[1].forEach(x=>{const o=byId.get(x.p[1]);
  if(o){o.scene=o.scene||x.v[0];return}
  add({key:'p-'+x.p[1],id:x.p[1],p:x.p,n:x.n,w:x.s,know:x.t,h:x.a,extra:1,scene:x.v[0],g:x.r})}));
 if(!byId.has(H[1]))add({key:'p-'+H[1],id:H[1],p:H,n:H[0],w:'Where the Tokyo days start and end, on the JR Sobu line and the Toei Asakusa line.',h:'Start of the Tokyo days',extra:1});
 const areaOf=o=>zones.find(z=>z[0]===o.g||z[4].includes(o.g));
 items.forEach(o=>{const p=POS[o.id];o.at=p?[p[1],p[0]]:null;o.type=p&&TYPES[p[3]]?p[3]:food.some(g=>g[1].some(x=>x[1]===o.id))?'food':'sight';const z=o.extra&&areaOf(o);o.zone=z?[z[0],z[1]]:null});
 for(let i=items.length;i--;)if(!items[i].at){console.warn('No position for',items[i].n);items.splice(i,1)}
};
const allPlaces=()=>[...byId.values()].filter(o=>o.at);
const inDay=d=>items.filter(o=>o.d===d);

const inType=o=>!type||o.type===type||(type==='anime'&&!!o.scene);

// ---- distances
const meters=(a,b)=>{const r=Math.PI/360,s=Math.sin((b[1]-a[1])*r)**2+Math.cos(a[1]*2*r)*Math.cos(b[1]*2*r)*Math.sin((b[0]-a[0])*r)**2;return 12742000*Math.asin(Math.sqrt(s))};
const far=m=>m<950?`${Math.max(10,Math.round(m/10)*10)} m`:`${(m/1000).toFixed(m<9950?1:0)} km`;
// Streets are longer than a straight line (about 1.3 times), at an easy 70 metres a minute
const walk=m=>Math.max(1,Math.round(m*1.3/70));
const LONGWALK=2500,AWAY=300000;
let me=null,near=true,from=null; // from: 'me', 'base' (the station where the Tokyo days start) or nothing
const base=()=>byId.get(H[1]);
const origin=()=>from==='me'?(me&&near?me.at:null):from==='base'?base().at:null;
const howFar=(o,long)=>{
 const p=origin();if(!p)return '';
 const m=meters(p,o.at),who=from==='me'?'you':H[0];
 if(from==='me'&&!o.near&&m<Math.max(40,Math.min(me.acc,80)))return 'You are here';
 if(from==='base'&&m<40)return '';
 if(m>LONGWALK)return long?`${far(m)} from ${who} in a straight line. Too far to walk, so tap Directions for the train and its time.`:far(m);
 return long?`About ${walk(m)} min on foot from ${who}, ${far(m)} in a straight line. This is an estimate, so tap Directions for the real way and time.`:`${far(m)}, about ${walk(m)} min on foot`;
};
// No starting point in the link, so Google Maps starts from where the phone is
const goLink=o=>`https://www.google.com/maps/dir/?api=1&destination=${o.near?o.at[1]+','+o.at[0]:encodeURIComponent(o.p[0])+'&destination_place_id='+o.id}${me&&near?`&travelmode=${meters(me.at,o.at)<1500?'walking':'transit'}`:''}`;


// A place from the street map has no Google id, so this looks for its name (as on the sign) right where it stands
const lookUp=o=>`https://www.google.com/maps/search/${encodeURIComponent(plain(o.sign||o.n))}/@${o.at[1]},${o.at[0]},18z`;

// ---- the parts of the screen
const icon={
 me:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M20.500 3.500 13.500 20.500l-2.800-7.200-7.200-2.800z"/></svg>',
 fit:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>',
 x:'<svg viewBox="0 0 20 20" aria-hidden="true" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"><path d="M4 4l12 12M16 4L4 16"/></svg>',
 go:'<svg viewBox="0 0 20 20" style="width:20px;height:20px" aria-hidden="true"><path fill="currentColor" d="M18.6 1.4 12 19l-3-8-8-3Z"/></svg>',
 walk:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="4" r="1.500"/><path d="M12.500 8.500 11 14l3.500 3L16 21.500M11 14l-1.500 4L7 21.500M12.500 8.500 9 10.500 8 14M12.500 8.500 15 12l3 1"/></svg>'};
const box=$('map');
box.innerHTML=`<div id="mapbox"></div>
<div class="mtopbar"><ul id="mtypes" aria-label="Kind of place">${Object.entries(TYPES).map(([k,[n]])=>`<li><button type="button" data-t="${k}" aria-pressed="false">${dot(k)}${n}</button></li>`).join('')}</ul>
<div class="mtools"><button id="mloc" type="button" aria-pressed="false" aria-label="Where am I?">${icon.me}</button><button id="mfit" type="button" aria-label="Show everything">${icon.fit}</button></div>
<p id="mmsg" role="status"></p></div>
<section id="mpanel" data-at="half" aria-labelledby="mtitle"><div id="mhead"><button id="mgrip" type="button" aria-label="Make the list bigger"></button><div class="mname"><div><h2 id="mtitle" tabindex="-1"></h2><p id="msub"></p></div><button class="mx" type="button" aria-label="Close" hidden>${icon.x}</button></div></div>
<ul class="mdays" id="mdays" aria-label="Show on the map">${[['','All','ink'],['near','Nearby','ink'],...days.map(d=>[d.k.toLowerCase(),d.l||d.nm||d.k,d.k])].map(([k,t,c])=>`<li><a href="#map${k&&'-'+k}" data-k="${k}" style="--c:var(--${c})"${t.length<2?` aria-label="Day ${t}"`:''}>${t}</a></li>`).join('')}</ul>
<div id="mbody"></div></section>`;
const panel=$('mpanel'),body=$('mbody'),closer=panel.querySelector('.mx');
let msgT=0;
const say=(t,stay)=>{clearTimeout(msgT);$('mmsg').textContent=t;if(t&&!stay)msgT=setTimeout(()=>{$('mmsg').textContent=''},7000)};

// ---- what is shown now
let day=null,around=false,type='',sel=null,map=null,ready=false,shown=false,todo=null,pushed=false,listTop=0,zoomedIn=false;
const mode=()=>day?day.k.toLowerCase():around?'near':'';
const here=()=>'#map'+(mode()&&'-'+mode());
const addr=o=>o?'#map-'+(day||o.extra?o.key:'p-'+o.id):here();
const num=o=>o.extra?'':day?(o.alt?'or':String(o.i)):o.d.k.length<2?o.d.k:'';
const about=d=>plain(d.t).replace(/^(Nikko|Izu|Narita): (.)/,(m,a,b)=>b.toUpperCase());
const visible=()=>(day?inDay(day):allPlaces()).filter(inType);

// ---- the panel: low, half or full
const SIZES=['low','half','full'];
const heights=()=>{const h=box.clientHeight,low=$('mhead').offsetHeight+(sel?0:$('mdays').offsetHeight);return {low:low+4,half:Math.max(Math.round(h*(sel?.46:.4)),Math.min(low+128,h*.6)),full:h-64}};
const size=(at,slow=true)=>{panel.dataset.at=at;panel.classList.toggle('still',!slow);const h=heights()[at];box.style.setProperty('--ph',h+'px');
 $('mgrip').setAttribute('aria-label',at==='full'?'Make the list smaller':'Make the list bigger')};
const step=n=>size(SIZES[Math.max(0,Math.min(2,SIZES.indexOf(panel.dataset.at)+n))]);
$('mgrip').onclick=()=>{if(!slid)step(panel.dataset.at==='full'?-1:1)};
let y0=null,h0=0,slid=false,t0=0;
$('mhead').addEventListener('pointerdown',e=>{if(e.target.closest('.mx'))return;y0=e.clientY;h0=panel.offsetHeight;slid=false;t0=Date.now();$('mhead').setPointerCapture&&$('mhead').setPointerCapture(e.pointerId)});
$('mhead').addEventListener('pointermove',e=>{if(y0===null)return;const d=y0-e.clientY;if(Math.abs(d)>6)slid=true;if(!slid)return;panel.classList.add('still');box.style.setProperty('--ph',Math.max(heights().low,Math.min(heights().full,h0+d))+'px')});
const drop=e=>{if(y0===null)return;const d=y0-e.clientY,fast=Date.now()-t0<300;y0=null;if(!slid){if(e.type==='pointerup')step(panel.dataset.at==='full'?-1:1);slid=true;setTimeout(()=>{slid=false});return}
 if(fast&&Math.abs(d)>30){step(d>0?1:-1)}else{const h=heights(),now=h0+d;size(SIZES.reduce((a,b)=>Math.abs(h[b]-now)<Math.abs(h[a]-now)?b:a))}setTimeout(()=>{slid=false})};
$('mhead').addEventListener('pointerup',drop);$('mhead').addEventListener('pointercancel',drop);
addEventListener('resize',()=>shown&&size(panel.dataset.at,false));

// ---- the list
const row=(o,time)=>{const f=howFar(o);
 return `<li class="mr${o.alt?' alt':''}"><button type="button" data-key="${o.key}">${dot(o.type,num(o))}<span class="mt"><b>${o.n}</b><span>${f?`<strong>${f}</strong><br>`:''}${o.alt&&day?o.h+'. ':''}${o.w}</span></span>${time?`<time>${time}</time>`:''}</button></li>`};
const leg=o=>o.next?`<li class="ml">${o.next.m==='walking'?icon.walk:glyph('station')}<span>${o.next.t}</span></li>`:'';
const head2=t=>`<li class="mh"><h3>${t}</h3></li>`;
const list=()=>{
 if(around){aroundList();return}
 const l=visible(),p=origin();
 $('mtitle').textContent=day?dayName(day):type?TYPES[type][0]:'All places';
 $('msub').textContent=day?about(day)+(type?` (${TYPES[type][0].toLowerCase()} only)`:''):`${l.length} places${p?', nearest first':''}`;
 const canBase=!day||meters(base().at,inDay(day)[0].at)<30000;
 const by=[['me','Me'],...(canBase?[['base','Asakusabashi']]:[])];
 let h=`<div class="mfrom"><span id="mfl">Distance from</span>${by.map(([k,t])=>`<button type="button" data-from="${k}" aria-describedby="mfl" aria-pressed="${from===k}">${t}</button>`).join('')}</div><ul class="mlist">`;
 if(day)h+=l.map(o=>row(o,o.alt?'':o.h)+(type?'':(()=>{const n=l[l.indexOf(o)+1];return o.alt||!(n&&n.alt)?leg(o.alt?byKey.get(o.key.slice(0,-1)):o):''})())).join('');
 else if(p)h+=l.map(o=>[meters(p,o.at),o]).sort((a,b)=>a[0]-b[0]).map(x=>row(x[1])).join('');
 else{
  days.forEach(d=>{const s=l.filter(o=>o.d===d);if(s.length)h+=head2(dayName(d)+', '+about(d))+s.map(o=>row(o)).join('')});
  const g=new Map();l.filter(o=>o.extra).forEach(o=>{const k=o.zone?o.zone[1]:'More';g.has(k)?g.get(k).push(o):g.set(k,[o])});
  g.forEach((s,k)=>h+=head2('More in '+k)+s.map(o=>row(o)).join(''));
 }
 body.innerHTML=h+'</ul>'+(l.length?'':`<p class="mnone">Nothing of this kind here. Tap the button at the top again to see everything.</p>`);
};
// ---- what else is around: places from the street map that are not in the days or the ideas
const nearBy=new Map(); // every one seen so far, by key
let shownNear=[],nearState='wait',nearTurn=0,listedAt=null,nearMax=40;
const NEARLIST=14,NEARDOTS=16; // how close the map has to be, in Nearby and everywhere else
const eye=()=>{const p=room(),c=map.unproject([(box.clientWidth+p.left-p.right)/2,(box.clientHeight+p.top-p.bottom)/2]);return [c.lng,c.lat]};
const inView=a=>{const q=map.project(a),h=box.clientHeight-heights().half;return q.x>0&&q.y>0&&q.x<box.clientWidth&&q.y<h};
const nearSpot=()=>me&&near&&inView(me.at)?me.at:eye();
// ---- places that went viral (viral.js). They are in no day, so they show in Nearby only
let virals=[];
const VIRALTOP=3,VIRALNEAR=3000; // how far the short list in Nearby looks. The Viral filter has no limit
const readViral=()=>{virals=(window.VIRAL||[]).filter(v=>!byId.has(v.id)).map(v=>{
  const o={key:'v-'+v.id,id:v.id,viral:1,extra:1,type:'viral',like:v.type,at:[v.lng,v.lat],p:[v.j||v.n,v.id],name:v.n,n:esc(v.n),sign:v.j?esc(v.j):'',w:esc(v.what),v};
  nearBy.set(o.key,o);return o})};
const viralNow=()=>virals.filter(o=>!type||type==='viral'||o.like===type);
const byFar=(p,l)=>l.map(o=>[meters(p,o.at),o]).sort((a,b)=>a[0]-b[0]);
const drawViral=()=>{if(ready)put('viral',around?some(viralNow().map(o=>pt(o.at,{key:o.key,img:'pin|viral|',n:o.name}))):none)};
// The map's own dot for a place that is a viral pin already
const bare=t=>String(t||'').toLowerCase().replace(/[\s・\-&'.]/g,'');
const twin=o=>virals.some(v=>{if(meters(v.at,o.at)>120)return false;const a=[bare(v.v.n),bare(v.v.j)].filter(Boolean),b=[bare(o.name),bare(o.raw)].filter(x=>x.length>1);return a.some(x=>b.some(y=>x.includes(y)||y.includes(x)))});
// Show at least the five closest
const fitViral=slow=>{if(!ready||!virals.length)return;const p=me&&near?me.at:eye(),l=byFar(p,viralNow()).slice(0,5).map(x=>x[1].at);
 map.fitBounds(boundsOf(me&&near?[me.at,...l]:l),{padding:room(),maxZoom:15.5,duration:slow&&!calm()?600:0})};
// ---- what people post about this part of town: links to TikTok's own tag pages and to a YouTube search
const out=(u,t)=>`<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`;
const tag=t=>'https://www.tiktok.com/tag/'+encodeURIComponent(t),tube=t=>'https://www.youtube.com/results?search_query='+encodeURIComponent(t);
const areaAt=p=>{const l=(window.VIRALAREAS||[]).map(a=>[meters(p,[a[3],a[2]]),a]).sort((a,b)=>a[0]-b[0])[0];return l&&l[0]<12000?l[1]:null};
const liveRow=p=>{const a=p&&areaAt(p);if(!a)return '';const [en,ja]=a;
 return `<div class="mlive"><h3>On TikTok now: ${esc(en)}</h3><p>${out(tag(ja+'グルメ'),'Food')}${out(tag(ja+'カフェ'),'Cafes')}${out(tag(en.toLowerCase().replace(/[^a-z]/g,'')),'In English')}${out(tube(ja+' グルメ'),'YouTube')}</p></div>`};
const videosOf=t=>`<p class="mvids">Videos of it: ${out('https://www.tiktok.com/search?q='+encodeURIComponent(t),'TikTok')} ${out(tube(t),'YouTube')}</p>`;
// Skip one that is already a pin here
const known=o=>allPlaces().some(x=>{const m=meters(x.at,o.at);if(m>150)return false;if(m<12&&x.type===o.type)return true;
 const a=plain(x.n).toLowerCase(),b=o.name.toLowerCase();return a.includes(b)||b.includes(a)});
const loadNear=async()=>{
 if(!ready||!shown)return;
 if(around&&type==='viral'){nearTurn++;if(!sel){const t=body.scrollTop;list();body.scrollTop=t}return} // only our own list, so no tiles to read
 const turn=++nearTurn,close=map.getZoom()>=(around?NEARLIST:NEARDOTS)-.01;
 if(!close){shownNear=[];nearState='far';put('near',none);if(around&&!sel)list();return}
 if(around&&!shownNear.length&&!sel){nearState='wait';list()}
 try{
  if(!window.nearPlaces)await need('script',{src:'near.js?'+V});
  const b=map.getBounds(),l=await nearPlaces([b.getWest(),b.getSouth(),b.getEast(),b.getNorth()]);
  if(turn!==nearTurn)return;
  const [w,s,e,n]=[b.getWest(),b.getSouth(),b.getEast(),b.getNorth()];
  shownNear=l.filter(o=>o.at[0]>w&&o.at[0]<e&&o.at[1]>s&&o.at[1]<n).filter(o=>{if(!('known'in o)){o.known=known(o);o.twin=twin(o)}return !o.known});
  shownNear.forEach(o=>nearBy.has(o.key)||nearBy.set(o.key,o));nearState='ok';
 }catch(err){if(turn!==nearTurn)return;console.warn(err);nearState='bad'}
 drawNear();
 if(around&&!sel){const at=nearSpot(),t=listedAt&&meters(listedAt,at)<120?body.scrollTop:0;listedAt=at;if(!t)nearMax=40;list();body.scrollTop=t}
};
const nearNow=()=>shownNear.filter(o=>!(around&&o.twin)&&(type?o.type===type:!o.minor));
const drawNear=()=>{if(ready)put('near',nearState==='ok'?some(nearNow().map(o=>pt(o.at,{key:o.key,img:'near|'+o.type,n:o.name,rank:o.rank}))):none)};
const nearRow=(o,m,mine)=>`<li class="mr${o.near?' nr':''}"><button type="button" data-key="${o.key}">${dot(o.type,o.near?'':num(o),o.near)}<span class="mt"><b>${o.n}</b><span><strong>${mine?howFar(o):far(m)}</strong><br>${o.viral?esc(o.v.area)+'. '+o.w:o.near?o.kind+(o.sign?', '+o.sign:''):(o.d?'In '+(o.d.k.length<2?dayName(o.d):'the '+dayName(o.d)+' day')+'. ':o.id===H[1]?'':'One of your extra ideas. ')+o.w}</span></span></button></li>`;
const aroundList=()=>{
 const mine=ready&&me&&near&&inView(me.at),p=ready?nearSpot():null;
 const only=type==='viral',vl=p?byFar(p,viralNow()):[],vs=only?vl:vl.filter(x=>x[0]<VIRALNEAR).slice(0,VIRALTOP);
 $('mtitle').textContent=only?'Viral places':type?TYPES[type][0]+' nearby':'Nearby';
 $('msub').textContent=only?`${vl.length} places, none in your days, nearest first`:mine?'Around you, nearest first':'Around the middle of the map, nearest first';
 const all=nearState==='ok'&&p?[...nearNow(),...allPlaces().filter(inType)].map(o=>[meters(p,o.at),o]).filter(x=>x[0]<1500).sort((a,b)=>a[0]-b[0]):[],l=all.slice(0,nearMax);
 const why={far:'Zoom in on the map to see what is there.',wait:'Looking for places.',bad:'The places didn\'t load. Check your connection, then move the map a little to try again.'}[nearState]||(type==='station'?'Stations are on the map itself. Pick another kind to see places.':'Nothing of this kind on this part of the map. Move the map to look further.');
 const vrows=l=>`<ul class="mlist">${l.map(([m,o])=>nearRow(o,m,mine&&from==='me')).join('')}</ul>`;
 if(only){body.innerHTML=(mine?'':'<div class="mfrom"><button type="button" data-from="me">Near me</button><span>Or move the map to look somewhere else.</span></div>')+liveRow(p)
   +(vl.length?vrows(vl):'<p class="mnone">The viral places didn\'t load. Check your connection and open the map again.</p>');return}
 const top=liveRow(p)+(vl.length?`<h3 class="mvh">Went viral${vs.length?'':': none within 3 km'}</h3>${vs.length?vrows(vs):''}<div class="mfrom"><button type="button" data-viral="1">See all ${virals.length} viral places</button></div>`:'');
 body.innerHTML=`<div class="mfrom">${mine?'':'<button type="button" data-from="me">Near me</button>'}${nearState==='far'?'<button type="button" data-in="1">Zoom in</button>':''}<span>Move the map to look somewhere else.</span></div>`+top+(top?'<h3 class="mvh">Everything around</h3>':'')
  +(l.length?`<ul class="mlist">${l.map(([m,o])=>nearRow(o,m,mine&&from==='me')).join('')}</ul>${all.length>l.length?'<div class="mfrom"><button type="button" data-more="1">Show more</button></div>':''}`:`<p class="mnone">${why}</p>`);
};
const nearDetail=o=>{
 const f=howFar(o,1);
 $('mtitle').textContent=plain(o.n);$('msub').textContent=o.kind+', not in your days';
 body.innerHTML=`<div class="mdet"><div class="macts"><a class="btn main" href="${goLink(o)}" target="_blank" rel="noopener">${icon.go}Directions</a><a class="btn alt" href="${lookUp(o)}" target="_blank" rel="noopener">Photos and reviews</a></div>
 ${f?`<p class="maway">${f}</p>`:''}${o.sign?`<p>On the sign: <b lang="ja">${o.sign}</b></p>`:''}<div id="nmore" aria-live="polite"><p class="nwait">Looking for its hours</p></div>${videosOf(o.raw)}</div>`;
 const slot=$('nmore'),put=h=>{if(slot.isConnected)slot.innerHTML=h};
 nearMore.get(o,d=>put(moreAbout(o,d))).catch(e=>{console.warn(e);put(moreAbout(o,null))});
};
// What the open sources know about a place: see nearMore in near.js. Its words come escaped.
const JAPAN=()=>new Date().getTimezoneOffset()===-540?'':' (Japan time)';
const moreAbout=(o,d)=>{
 if(!d)return '<p class="know">Its details didn\'t load just now. Its hours, photos and rating are in Google Maps: tap Photos and reviews.</p>';
 if(!d.rows.length&&!d.raw&&!d.facts.length&&!d.photo&&!d.about&&!d.wait)return '<p class="know">The free map has only its name and kind. Its hours, photos and rating are in Google Maps: tap Photos and reviews.</p>';
 const [open,say]=d.hours?nearMore.openNow(d.hours):[0,''],p=d.photo,x=nearMore.esc;
 return (d.say?`<p>Read as: <b>${d.say}</b></p>`:'')
  +(say?`<p class="nopen${open?' on':''}">${say}${JAPAN()}</p>`:'')
  +(d.rows.length?`<ul class="nhours">${d.rows.map(([a,b])=>`<li><b>${a}</b><span>${b}</span></li>`).join('')}</ul>`:d.raw?`<ul class="nhours"><li><b>Hours, as listed</b><span>${d.raw}</span></li></ul>`:'')
  +(d.facts.length?`<ul class="nhours">${d.facts.map(([a,b])=>`<li><b>${a}</b><span>${b}</span></li>`).join('')}</ul>`:'')
  +(p?`<figure class="ph${p.h>p.w?' tall':''}"><img src="${x(p.src)}" width="${+p.w}" height="${+p.h}" decoding="async" alt="${o.n}" onerror="this.closest('figure').remove()"><figcaption><span>Photo: <a href="${x(p.page)}" target="_blank" rel="noopener">${x(p.by)}</a>, ${p.licUrl?`<a href="${x(p.licUrl)}" target="_blank" rel="noopener">${x(p.lic)}</a>`:x(p.lic)}</span></figcaption></figure>`:'')
  +(d.about?`<p class="nabout">${d.about}${d.page?` <a href="${x(d.page)}" target="_blank" rel="noopener">Wikipedia</a>`:''}</p>`:'')
  +(d.wait?'<p class="nwait">Looking for a photo</p>':'')
  +`<p class="know">From OpenStreetMap, which volunteers keep up${d.checked?`. Last checked ${d.checked}`:''}. ${d.rows.length||d.raw?'Hours can be out of date, so look':'It has no hours for this one, so look'} in Google Maps before you go. Its rating and reviews are there too.</p>`};
// A place that went viral. Its words come from viral.js
const viralDetail=o=>{
 const f=howFar(o,1),v=o.v,post=/^(TikTok|YouTube|Instagram)$/.test(v.by),host=u=>/buzz-spot/.test(u)?'buzzspot':'HAMONI';
 const facts=[['Line',v.line],['Hours',v.hours],['Cost',v.cost],['Booking',v.book],['Good to know',v.tip]].filter(x=>x[1]);
 $('mtitle').textContent=v.n;$('msub').textContent=`Viral place in ${v.area}, not in your days`;
 body.innerHTML=`<div class="mdet"><div class="macts"><a class="btn main" href="${goLink(o)}" target="_blank" rel="noopener">${icon.go}Directions</a><a class="btn alt" href="${place(o.p)}" target="_blank" rel="noopener">Google Maps</a></div>
 ${f?`<p class="maway">${f}</p>`:''}<p>${o.w}</p>${o.sign?`<p>On the sign: <b lang="ja">${o.sign}</b></p>`:''}
 <p class="note mwhy"><b>Went viral, ${esc(v.when)}.</b> ${esc(v.went)}</p><a class="btn mwatch" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">${post?'Watch the post on '+v.by:'Read the article, '+esc(v.by)}</a>
 <ul class="nhours">${facts.map(([a,b])=>`<li><b>${a}</b><span>${esc(b)}</span></li>`).join('')}</ul>${videosOf(v.j||v.n)}
 <p class="know">Checked December 31, 2026. Look at its hours in Google Maps before you go.${v.count?` View counts were read on ${out(esc(v.count),host(v.count))}, not on the post.`:''}</p></div>`;
};
// Nearby opens on you, or where the map already is, or at the station where the days start
const toNear=slow=>{if(!ready)return;
 if(type==='viral'){fitViral(slow);return}
 const z=map.getZoom(),at=me&&near?me.at:z>=12.5?eye():base().at;
 go(at,Math.max(z>=12.5||me?z:0,15.3),slow)};
const detail=o=>{
 if(o.near){nearDetail(o);return}
 if(o.viral){viralDetail(o);return}
 const f=howFar(o,1),t=o.d&&'#day-'+o.d.k.toLowerCase()+'-'+o.i,s=day?inDay(day):[],i=s.indexOf(o);
 $('mtitle').textContent=plain(o.n);
 $('msub').textContent=o.extra?plain(o.h)+(o.zone?', '+o.zone[1]:''):o.alt?`${dayName(o.d)}. ${plain(o.h)}`:`${dayName(o.d)}, ${plain(o.h)}`;
 body.innerHTML=`<div class="mdet"><div class="macts"><a class="btn main" href="${goLink(o)}" target="_blank" rel="noopener">${icon.go}Directions</a><a class="btn alt" href="${place(o.p)}" target="_blank" rel="noopener">Google Maps</a></div>
 ${f?`<p class="maway">${f}</p>`:''}<p>${o.w}</p>${pic(o.id,o.n)}${o.know?`<p class="know">${o.know}</p>`:''}
 ${o.next?`<p class="note mnext"><b>Next, ${o.next.to.n}.</b> ${o.next.t}</p><a class="maplink" href="${dir(o.p,o.next.to.p,o.next.m)}" target="_blank" rel="noopener">Directions to the next stop</a>`:''}
 <div class="acts">${o.scene?`<a class="btn sc" href="${o.scene}" target="_blank" rel="noopener">See the anime scene</a>`:''}${t?`<a class="maplink" href="${t}">See it in ${dayName(o.d)}</a>`:o.zone?`<a class="maplink" href="#area-${o.zone[0]}">More in ${o.zone[1]}</a>`:''}</div>${vid(o.id,o.n)}
 ${s.length>1&&i>=0?`<div class="mstep"><button type="button" class="btn alt" data-key="${i?s[i-1].key:''}"${i?'':' disabled'}>Previous stop</button><button type="button" class="btn alt" data-key="${i<s.length-1?s[i+1].key:''}"${i<s.length-1?'':' disabled'}>Next stop</button></div>`:''}</div>`;
};
const paint=()=>{panel.classList.toggle('one',!!sel);closer.hidden=!sel;sel?detail(sel):list()};

// ---- choosing a place, and going back to the list
const select=(o,zoom)=>{
 zoomedIn=!!zoom;
 if(!sel)listTop=body.scrollTop;
 sel=o;follow=false;paint();body.scrollTop=0;size('half');drawSel();paintLoc();
 if(ready)go(o.at,zoom?Math.max(15.5,map.getZoom()):Math.max(map.getZoom(),14.5),!zoom,450);
};
const unselect=()=>{if(!sel)return;sel=null;paint();body.scrollTop=listTop;size(panel.dataset.at==='full'?'full':'half');drawSel();if(zoomedIn){zoomedIn=false;fit(1)}};
const tap=o=>{if(!o)return;
 if(sel){history.replaceState(null,'',addr(o));select(o)}
 else{pushed=true;location.hash=addr(o)}}; // Back then returns to the list
const shut=()=>{if(!sel)return;if(pushed){pushed=false;history.back()}else{history.replaceState(null,'',here());unselect()}};
closer.onclick=shut;
addEventListener('keydown',e=>{if(shown&&sel&&e.key==='Escape')shut()});
body.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.from&&around){me&&near?(from='me',toMe(),drawRings()):locate();return}
 if(b.dataset.from){choose(from===b.dataset.from?null:b.dataset.from);return}
 if(b.dataset.in){toNear(1);return}
 if(b.dataset.viral){pick('viral');return}
 if(b.dataset.more){nearMax+=60;redo();return}
 if(b.dataset.key)tap(byKey.get(b.dataset.key)||nearBy.get(b.dataset.key))});
const showType=t=>{type=t;[...$('mtypes').querySelectorAll('button')].forEach(x=>x.setAttribute('aria-pressed',x.dataset.t===type))};
const pick=t=>{const was=type;showType(type===t?'':t);
 if(sel){pushed=false;history.replaceState(null,'',here());sel=null}
 if(type==='viral'&&!around){history.replaceState(null,'','#map-near');setDay('near');fitViral(1);return} // they are in no day
 paint();body.scrollTop=0;if(panel.dataset.at==='low')size('low',false);drawPins();drawNear();drawViral();
 if(!around)fit(1);else if(type==='viral')fitViral(1);else if(was==='viral')toNear(1),loadNear()};
$('mtypes').addEventListener('click',e=>{const b=e.target.closest('button');if(b)pick(b.dataset.t)});

// the part of the map that the panel doesn't cover
const room=()=>{const h=box.clientHeight,p=heights()[panel.dataset.at==='full'?'half':panel.dataset.at];return {top:92,left:34,right:76,bottom:Math.min(p+26,h*.72)}};

// Move so that a point sits in the middle of the part you can see. Passed as an offset on purpose:
// the map keeps a padding for good and adds the next one to it, until nothing fits any more.
const go=(at,zoom,slow,ms=600)=>{const p=room();map.easeTo({center:at,zoom,offset:[(p.left-p.right)/2,(p.top-p.bottom)/2],duration:slow&&!calm()?ms:0})};

// ---- map
const label=['coalesce',['get','name:en'],['get','name']]; // not name:latin, which can be a machine's spelling
const readStyle=async()=>{
 const stop=new AbortController(),t=setTimeout(()=>stop.abort(),12000);
 try{const r=await fetch(STYLE,{signal:stop.signal});if(!r.ok)throw r.status;const s=await r.json();
  // the colors people know from map apps: blue water, green parks, pale ground
  s.layers.forEach(l=>{const k=l['source-layer'],p=l.paint=l.paint||{};
   if(l.type==='background')p['background-color']='#f5f3ee';
   else if(l.type==='fill'&&k==='water')p['fill-color']='#9ad3f5';
   else if(l.type==='fill'&&k==='park'){p['fill-color']='#bfe6b0';p['fill-opacity']=.85}
   else if(l.id==='landcover_grass'||l.id==='landcover_wood'){p['fill-color']=l.id==='landcover_wood'?'#a9dc9a':'#bfe6b0';p['fill-opacity']=.75}
   else if(l.id==='landuse_residential')p['fill-color']='#ebe8e1';
   else if(/_(major|transit)_rail$/.test(l.id)){p['line-color']='#7d8391';p['line-width']=['interpolate',['linear'],['zoom'],10,.7,14,1.6,18,3]} // trains are how you get around
   else if(l.id==='poi_transit'){l.filter=['match',['get','class'],['airport','rail'],true,false];l.layout['text-font']=FONT;l.layout['text-size']=13;p['text-color']='#1f4e79'}});
  s.layers=s.layers.filter(l=>l['source-layer']!=='poi'||l.id==='poi_transit'); // near.js draws these, so that they can be tapped
  // English names first, with the Japanese name under it, to match the signs
  s.layers.forEach(l=>{const f=l.layout&&l.layout['text-field'];if(f&&JSON.stringify(f).includes('name'))
   l.layout['text-field']=l.layout['symbol-placement']==='line'?label:['case',['all',['has','name:en'],['has','name'],['!=',['get','name:en'],['get','name']]],['concat',['get','name:en'],'\n',['get','name']],label]});
  return s}
 catch{return PLAIN}finally{clearTimeout(t)}
};
const none={type:'FeatureCollection',features:[]};
const pt=(at,properties)=>({type:'Feature',geometry:{type:'Point',coordinates:at},properties});
const some=l=>({type:'FeatureCollection',features:l});
const pins=()=>some(visible().map(o=>pt(o.at,{key:o.key,img:`pin|${o.type}|${num(o)}`,n:plain(o.n),lo:o.i||0,hi:o.i||0,one:o.alt?0:1,dm:day&&!type?1:0,rank:o.extra?1:0})));
const line=()=>day&&!type?{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:inDay(day).filter(o=>!o.alt).map(o=>o.at)}}:none;
const put=(id,d)=>map.getSource(id).setData(d);
const drawSel=()=>{if(ready)put('sel',sel?pt(sel.at,{key:sel.key,img:`pin|${sel.type}|${num(sel)}`,n:plain(sel.n)}):none)};
const drawPins=()=>{if(!ready)return;put('pins',pins());put('line',line());map.setPaintProperty('line','line-color',day?color(day.k):INK);drawSel()};
const circle=(at,m)=>{const k=[];for(let i=0;i<=72;i++){const a=i/72*2*Math.PI;k.push([at[0]+m*Math.cos(a)/(111320*Math.cos(at[1]*Math.PI/180)),at[1]+m*Math.sin(a)/110540])}return k};
// 1, 2 and 3 km around where distances are counted from
const drawRings=()=>{if(!ready)return;const p=origin();
 put('rings',p?some([1,2,3].map(k=>({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:circle(p,k*1000)}}))):none);
 put('ringn',p?some([1,2,3].map(k=>pt([p[0],p[1]+k*1000/110540],{n:k+' km'}))):none)};
const drawMe=()=>{if(!ready)return;put('me',me?pt(me.at,{}):none);put('acc',me&&me.acc>25&&me.acc<5000?{type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[circle(me.at,me.acc)]}}:none);drawRings()};
// Pins are drawn here, one picture for each type and number
const pinPic=(t,n)=>{const S=3,W=46,c=Object.assign(document.createElement('canvas'),{width:W*S,height:W*S}),x=c.getContext('2d');x.scale(S,S);
 x.beginPath();x.arc(22,24,16.5,0,7);x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=4*S;x.shadowOffsetY=S;x.fillStyle='#fff';x.fill();x.shadowColor='transparent';
 x.beginPath();x.arc(22,24,14.2,0,7);x.fillStyle=TYPES[t][1];x.fill();
 x.save();x.translate(13,15);x.scale(.75,.75);x.strokeStyle=TYPES[t][3]||'#fff';x.lineWidth=2.5;x.lineCap=x.lineJoin='round';x.stroke(new Path2D(TYPES[t][2]));x.restore();
 if(n){x.beginPath();x.arc(35,11,9.2,0,7);x.fillStyle='#fff';x.fill();x.lineWidth=1.8;x.strokeStyle=INK;x.stroke();x.fillStyle=INK;x.font=`800 ${n.length>1?10:12}px system-ui,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(n,35,11.6)}
 return c};
// The small quiet dot of a place that is not in the days
const nearPic=t=>{const S=3,W=24,c=Object.assign(document.createElement('canvas'),{width:W*S,height:W*S}),x=c.getContext('2d');x.scale(S,S);
 x.beginPath();x.arc(12,12,10.5,0,7);x.fillStyle='#fff';x.shadowColor='rgba(0,0,0,.4)';x.shadowBlur=2*S;x.fill();x.shadowColor='transparent';
 x.lineWidth=1.5;x.strokeStyle=TYPES[t][1];x.stroke();
 x.translate(5.400,5.400);x.scale(.55,.55);x.lineWidth=2.700;x.lineCap=x.lineJoin='round';x.stroke(new Path2D(TYPES[t][2]));return c};
const drawPin=(t,n,small)=>{const c=small?nearPic(t):pinPic(t,n);return c.getContext('2d').getImageData(0,0,c.width,c.height)};
const layers=()=>{
 const halo='#ffffff',txt=INK;
 const src=(id,o)=>map.addSource(id,Object.assign({type:'geojson',data:none,tolerance:.1},o));
 ['rings','ringn','acc','near','line','viral','me','sel'].forEach(k=>src(k));
 src('pins',{cluster:true,clusterRadius:34,clusterMaxZoom:14,clusterProperties:{lo:['min',['get','lo']],hi:['max',['get','hi']],one:['+',['get','one']],dm:['max',['get','dm']]}});
 map.addLayer({id:'acc',type:'fill',source:'acc',paint:{'fill-color':ME,'fill-opacity':.16}});
 map.addLayer({id:'rings',type:'line',source:'rings',paint:{'line-color':txt,'line-width':1.8,'line-opacity':.6}});
 map.addLayer({id:'near',type:'symbol',source:'near',layout:{'icon-image':['get','img'],'icon-padding':1,'symbol-sort-key':['get','rank'],'text-field':['step',['zoom'],'',16,['get','n']],'text-font':['Noto Sans Regular'],'text-size':12.5,'text-variable-anchor':['top','bottom','left','right'],'text-radial-offset':1.1,'text-justify':'auto','text-max-width':8,'text-optional':true},paint:{'text-color':'#3a3f47','text-halo-color':halo,'text-halo-width':1.6}});
 map.addLayer({id:'line-edge',type:'line',source:'line',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':INK,'line-width':6.5,'line-opacity':.7}});
 map.addLayer({id:'line',type:'line',source:'line',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':INK,'line-width':4}});
 map.addLayer({id:'ring-n',type:'symbol',source:'ringn',layout:{'text-field':['get','n'],'text-font':FONT,'text-size':14,'text-allow-overlap':true},paint:{'text-color':txt,'text-halo-color':halo,'text-halo-width':2.5}});
 const solo=['!',['has','point_count']];
 map.addLayer({id:'names',type:'symbol',source:'pins',minzoom:12.5,filter:solo,layout:{'text-field':['get','n'],'text-font':FONT,'text-size':14,'text-variable-anchor':['top','bottom','left','right'],'text-radial-offset':1.5,'text-justify':'auto','text-max-width':9,'text-optional':true},paint:{'text-color':txt,'text-halo-color':halo,'text-halo-width':2}});
 map.addLayer({id:'pin',type:'symbol',source:'pins',filter:solo,layout:{'icon-image':['get','img'],'icon-allow-overlap':true,'icon-ignore-placement':true,'symbol-sort-key':['-',0,['get','rank']]}});
 map.addLayer({id:'group',type:'circle',source:'pins',filter:['has','point_count'],paint:{'circle-radius':['step',['get','point_count'],17,10,20,30,24],'circle-color':MANY,'circle-stroke-color':'#ffffff','circle-stroke-width':2.5}});
 map.addLayer({id:'group-n',type:'symbol',source:'pins',filter:['has','point_count'],layout:{'text-font':FONT,'text-size':15,'text-allow-overlap':true,'text-ignore-placement':true,
  'text-field':['case',['==',['get','dm'],0],['to-string',['get','point_count']],['==',['get','lo'],['get','hi']],['to-string',['get','lo']],['==',['get','one'],['+',1,['-',['get','hi'],['get','lo']]]],['concat',['to-string',['get','lo']],'–',['to-string',['get','hi']]],['concat',['to-string',['get','lo']],'+']]},paint:{'text-color':'#ffffff'}});
 map.addLayer({id:'viral',type:'symbol',source:'viral',layout:{'icon-image':['get','img'],'icon-size':['interpolate',['linear'],['zoom'],10,.6,14,1],'icon-allow-overlap':true,'icon-ignore-placement':true,'text-field':['step',['zoom'],'',13.5,['get','n']],'text-font':FONT,'text-size':14,'text-variable-anchor':['top','bottom','left','right'],'text-radial-offset':1.5,'text-justify':'auto','text-max-width':9,'text-optional':true},paint:{'text-color':txt,'text-halo-color':halo,'text-halo-width':2}});
 map.addLayer({id:'me-edge',type:'circle',source:'me',paint:{'circle-radius':12,'circle-color':'#ffffff','circle-stroke-color':'rgba(0,0,0,.25)','circle-stroke-width':1}});
 map.addLayer({id:'me',type:'circle',source:'me',paint:{'circle-radius':8,'circle-color':ME}});
 map.addLayer({id:'sel',type:'symbol',source:'sel',layout:{'icon-image':['get','img'],'icon-size':1.45,'icon-allow-overlap':true,'icon-ignore-placement':true,'text-field':['get','n'],'text-font':FONT,'text-size':16,'text-anchor':'top','text-offset':[0,1.7],'text-max-width':10,'text-allow-overlap':true,'text-ignore-placement':true},paint:{'text-color':txt,'text-halo-color':halo,'text-halo-width':2.5}});
};
const boundsOf=l=>[Math.min,Math.max].map(f=>[0,1].map(i=>f(...l.map(a=>a[i]))));
const mid=l=>[...l].sort((a,b)=>a-b)[l.length>>1];
// A far starting station (for Mount Fuji) stays on the map, but the view is framed on the rest
const frame=()=>{let l=visible().map(o=>o.at);if(!l.length)l=(day?inDay(day):allPlaces()).map(o=>o.at);
 const c=[mid(l.map(a=>a[0])),mid(l.map(a=>a[1]))];return l.filter(a=>meters(a,c)<(day?30000:16000))};
const fit=slow=>{if(ready)map.fitBounds(boundsOf(frame()),{padding:room(),maxZoom:15.5,duration:slow&&!calm()?600:0})};

const start=async()=>{
 const style=await readStyle();
 const o={container:'mapbox',style,center:[139.76,35.69],zoom:11,minZoom:5,maxZoom:19,attributionControl:false,dragRotate:false,pitchWithRotate:false,touchPitch:false,fadeDuration:150};
 try{map=new maplibregl.Map(o);map.addControl(new maplibregl.AttributionControl({compact:true}),'bottom-left')}
 catch(err){
  console.warn(err);
  // no WebGL here, or the map's code didn't arrive: draw plain map pictures instead
  try{await Promise.all([need('link',{rel:'stylesheet',href:'lib/leaflet.css'}),need('script',{src:'lib/leaflet.js'})]);await need('script',{src:'flat.js?'+V});map=flatMap($('mapbox'),o)}
  catch(e){console.warn(e);map=null;say('This browser can\'t draw the map. The days and Directions still work.',1);return}
 }
 map.touchZoomRotate.disableRotation();map.keyboard.disableRotation();
 map.on('styleimagemissing',e=>{if(map.hasImage(e.id))return;const [k,t,n]=e.id.split('|');if((k==='pin'||k==='near')&&TYPES[t])map.addImage(e.id,drawPin(t,n,k==='near'),{pixelRatio:3});else map.addImage(e.id,{width:1,height:1,data:new Uint8Array(4)})});
 let slow=setTimeout(()=>say('The street map is slow to load. Your places still work below.'),12000);
 map.once('idle',()=>clearTimeout(slow));
 map.on('load',()=>{layers();ready=true;window.tripMap.map=map;drawPins();drawViral();drawMe();const t=todo;todo=null;t&&t();loadNear()});
 map.on('click',async e=>{
  const p=e.point,f=map.queryRenderedFeatures([[p.x-14,p.y-14],[p.x+14,p.y+14]],{layers:['sel','viral','pin','group','near']});
  if(!f.length){if(sel)shut();return}
  const d=x=>{const q=map.project(x.geometry.coordinates);return Math.hypot(q.x-p.x,q.y-p.y)+(x.layer.id==='near'?6:0)};
  const g=f.sort((a,b)=>d(a)-d(b))[0];
  if(g.layer.id==='sel'){size('half');return}
  if(g.layer.id==='pin'){tap(byKey.get(g.properties.key));return}
  if(g.layer.id==='near'||g.layer.id==='viral'){tap(nearBy.get(g.properties.key));return}
  const z=await map.getSource('pins').getClusterExpansionZoom(g.properties.cluster_id);
  follow=false;paintLoc();go(g.geometry.coordinates,Math.min(z+.6,17),1,450);
 });
 let settle=0;map.on('moveend',()=>{clearTimeout(settle);settle=setTimeout(loadNear,120)});
 map.on('dragstart',()=>{follow=false;paintLoc();if(panel.dataset.at==='full')size('half')});
};

// ---- where you are
// To try this away from Japan, open the page with ?at=35.7106,139.7967 before the #
const trial=/[?&]at=(-?[\d.]+),(-?[\d.]+)/.exec(location.search);
const gps=trial?{watchPosition(ok){setTimeout(()=>ok({coords:{latitude:+trial[1],longitude:+trial[2],accuracy:15}}),300);return 1},clearWatch(){}}:navigator.geolocation;
let watch=null,follow=false,asked=false;
const paintLoc=()=>{const b=$('mloc'),w=watch!==null;b.setAttribute('aria-pressed',w);b.classList.toggle('busy',w&&!me);b.classList.toggle('on',w&&follow&&!!me);b.setAttribute('aria-label',w?'Back to where I am':'Where am I?')};
const redo=()=>{if(sel){detail(sel);return}const t=body.scrollTop;list();body.scrollTop=t};
const choose=k=>{ // where distances are counted from
 if(k==='me'&&!(me&&near)){locate();return}
 if(k!=='me'&&from==='me'&&!k)turnOff();
 from=k;redo();if(!sel)body.scrollTop=0;drawRings();
 if(k==='me')toMe();else if(k==='base'&&ready&&!day)go(base().at,12.3,1);
};
const toMe=()=>{
 if(!me||!near)return;follow=true;paintLoc();if(!ready)return;
 if(around&&!sel&&type==='viral'){fitViral(1);return}
 if(around&&!sel){go(me.at,Math.max(map.getZoom(),15.3),1);return}
 const l=visible().slice().sort((a,b)=>meters(me.at,a.at)-meters(me.at,b.at)),to=sel||l[0];
 // you, with the place you're heading to if it's close enough to share the screen
 if(to&&meters(me.at,to.at)<12000)map.fitBounds(boundsOf([me.at,to.at]),{padding:room(),maxZoom:16,duration:calm()?0:600});
 else go(me.at,14.5,1);
};
const stopWatch=()=>{if(watch!==null)gps.clearWatch(watch);watch=null};
const turnOff=()=>{asked=false;stopWatch();me=null;follow=false;if(from==='me')from=null;drawMe();paintLoc()};
const startWatch=()=>{
 let first=!me;
 watch=gps.watchPosition(p=>{
  const was=me;me={at:[p.coords.longitude,p.coords.latitude],acc:p.coords.accuracy||50};
  const d=Math.min(...allPlaces().map(o=>meters(me.at,o.at)));near=d<AWAY;
  if(first){
   first=false;
   if(!near){say(`You're about ${Math.round(d/1000).toLocaleString('en')} km from the nearest place, so this starts working once you're in Japan.`);turnOff();return}
   say(trial?'This is a trial with a made-up position.':'');from='me';drawMe();redo();if(!sel)body.scrollTop=0;toMe();return}
  drawMe();
  if(from==='me'&&(!was||meters(was.at,me.at)>25))redo();
  if(follow&&ready&&was&&meters(was.at,me.at)>8)go(me.at,map.getZoom(),1,500);
  paintLoc();
 },e=>{
  if(e.code===1){turnOff();say('Location is off for this site. Allow it in your browser\'s settings for this page, then tap the arrow again. Directions still starts from where you are.',1)}
  else if(!me)say(e.code===3?'Still looking for you. It can take a while indoors or underground.':'Your phone can\'t find its location right now. Check that location is on.');
  paintLoc();
 },{enableHighAccuracy:true,maximumAge:10000,timeout:20000});
 paintLoc();
};
const locate=()=>{
 if(!gps||!isSecureContext){say('This browser can\'t share your location. Directions still starts from where you are.');return}
 if(watch===null){asked=true;follow=true;say('');startWatch();return}
 if(me&&near){if(from!=='me'){from='me';redo();drawRings()}toMe()}
};
$('mloc').onclick=locate;

// ---- days
$('mdays').addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;e.preventDefault();history.replaceState(null,'',a.getAttribute('href'));setDay(a.dataset.k);follow=around&&!!me;paintLoc();around?toNear(1):fit(1)});
$('mfit').onclick=()=>{if(around){history.replaceState(null,'','#map');setDay('')}follow=false;paintLoc();if(panel.dataset.at==='full')size('half');fit(1)};
const setDay=k=>{
 day=days.find(d=>d.k.toLowerCase()===k)||null;around=k==='near';sel=null;listTop=0;if(type==='viral'&&!around)showType('');
 if(from==='base'&&day&&meters(base().at,inDay(day)[0].at)>30000)from=null;
 [...$('mdays').querySelectorAll('a')].forEach(a=>{const on=a.dataset.k===mode();on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current');if(on){const u=$('mdays');u.scrollLeft=a.offsetLeft-u.clientWidth/2+a.offsetWidth/2}});
 paint();body.scrollTop=0;size(panel.dataset.at==='low'?'low':'half');drawPins();drawViral();drawRings();loadNear();
};

// ---- opened and closed by index.html
const route=h=>{
 let r=h.replace(/^map-?/,''),o=null,k='';
 if(r.startsWith('n-'))return {k:mode()||'near',o:nearBy.get(r)||null,find:nearBy.has(r)?'':r};
 if(r==='near')return {k:r,o:null};
 if(r.startsWith('v-'))return {k:'near',o:nearBy.get(r)||null};
 if(r.endsWith('-i'))r=r.slice(0,-2)
 if(r.startsWith('p-'))o=byKey.get(r)||byId.get(r.slice(2));
 else{o=byKey.get(r)||null;k=o?o.d.k.toLowerCase():r}
 return {k,o:o&&o.at?o:null}};
const open=h=>{
 const {k,o,find}=route(h),was=mode(),same=shown&&was===k&&!!$('mdays').querySelector('[aria-current]');
 shown=true;
 if(!same)setDay(k);else if(!o&&sel){pushed=false;unselect()}
 if(o&&o!==sel){if(ready)select(o,!same);else{sel=o;paint();size('half',false)}}
 const move=()=>{map&&map.resize();if(sel)select(sel,1);else if(find)seek(find);else if(around)toNear();else fit()};
 if(!ready)todo=move;else{map.resize();if(find)seek(find);else if(!same&&!o)around?toNear():fit()}
 size(panel.dataset.at,same);
 if(asked&&watch===null)startWatch();
};
// A link to one of the places around, opened fresh: go there, then find it in the map's list
const seek=async r=>{const [y,x]=r.slice(2).split('~')[0].split(',').map(Number);if(!isFinite(x)||!isFinite(y))return;
 go([x,y],16);await loadNear();const o=nearBy.get(r);if(o&&location.hash==='#map-'+r)select(o,1)};
const close=()=>{shown=false;pushed=false;stopWatch();paintLoc()};
document.addEventListener('visibilitychange',()=>{if(!shown||!asked)return;document.hidden?stopWatch():watch===null&&startWatch()});

const need=(tag,o)=>new Promise((ok,no)=>{const e=Object.assign(document.createElement(tag),o);e.onload=ok;e.onerror=no;document.head.append(e)});
let going=null;
const boot=()=>going=going||(async()=>{
 say('Loading the map',1);
 try{const r=await fetch('positions.json?'+V);POS=await r.json();(self.ADDED||[]).forEach(a=>{if(a.lat&&a.lng)POS[a.id]=[a.lat,a.lng]})}catch(e){going=null;say('The map didn\'t load. Check your connection and tap Map again.',1);throw e}
 await need('script',{src:'viral.js?'+V}).catch(()=>console.warn('viral.js did not load'));
 collect();readViral();
 await need('link',{rel:'stylesheet',href:'lib/maplibre-gl.css'}).catch(()=>0);
 say('Tap a pin or a place in the list for details.');
})();
window.tripMap={pinPic,nearPic,open:async h=>{await boot();if(!/^#map(-|$)/.test(location.hash))return;open(location.hash.slice(1));
 if(!map&&!start.done){start.done=1;await need('script',{src:'lib/maplibre-gl.js'}).catch(()=>0);start()}},
 close,items,byKey};
}
