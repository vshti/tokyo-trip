// The map view. index.html loads this file the first time the map opens.
// It reads the places from window.TRIP (set in index.html), and their positions and types from positions.json.
//
// Addresses:  #map            every place
//             #map-a          one day
//             #map-a-3        one stop of that day (#map-a-3x is its second choice)
//             #map-p-PLACEID  one place on the map of everything
//             #map-viral      every place, with the viral ones (viral.js) turned on. #map-near is its old address
//             #map-v-PLACEID  one of those
// Viral is a layer: it stays on or off while you change days, and lies under the trip's own places.
// Near me turns it on and lists only the viral places, nearest to you first.
//
// Your location is used in this browser only. This page never saves it or sends it anywhere.
// The TikTok and YouTube links under Viral are plain links with an area's or a place's name in them, opened only when tapped.
// Clip pictures come from YouTube's picture address, only while Viral is on. A player (YouTube, TikTok, Instagram) loads only when its clip is tapped.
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
 viral:['Viral','#ffd21f','M12.500 2.800c.4 3.700 5.700 6 5.700 11.200a6.200 6.200 0 0 1-12.400 0c0-2.300 1.100-4 2.500-5.300.2 1.600.8 2.600 1.700 3 .1-3.300.6-6.300 2.500-8.900z','#14161a'],
 food:['Food','#c2410c','M7 3v6a2.5 2.5 0 0 0 5 0V3M9.5 3v18M17 21V3c-2.200 1.500-3 4-3 7.500V13h3'],
 cafe:['Cafes and sweets','#8d5524','M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10.500h1.500a2.300 2.300 0 0 1 0 4.600H16M8.500 3v2.500M12.500 3v2.500'],
 sight:['Sights','#7a3fd1','M3.500 5c5 1.600 12 1.600 17 0M6 10.500h12M8 6.500V20M16 6.500V20'],
 park:['Gardens and walks','#23783a','M12 21v-6M12 3l4.500 6H14l4 6H6l4-6H7.500z'],
 shop:['Shops','#a15c00','M5.500 8.500h13l-1 11.500h-11zM9 8.500V7a3 3 0 0 1 6 0v1.500'],
 anime:['Anime','#c81e64','M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900-4.300-4.100 5.900-.8z'],
 station:['Stations','#46546a','M7.500 4h9A2.500 2.500 0 0 1 19 6.500V14a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6.500A2.500 2.500 0 0 1 7.500 4zM5 11h14M9 17l-2 4M15 17l2 4']
};
const glyph=t=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round"><path d="${TYPES[t][2]}"/></svg>`;
const dot=(t,n)=>`<i class="td" style="background:${TYPES[t][1]}${TYPES[t][3]?';color:'+TYPES[t][3]:''}">${glyph(t)}${n?`<em>${n}</em>`:''}</i>`;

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
 if(from==='me'&&m<Math.max(40,Math.min(me.acc,80)))return 'You are here';
 if(from==='base'&&m<40)return '';
 if(m>LONGWALK)return long?`${far(m)} from ${who} in a straight line. Too far to walk, so tap Directions for the train and its time.`:far(m);
 return long?`About ${walk(m)} min on foot from ${who}, ${far(m)} in a straight line. This is an estimate, so tap Directions for the real way and time.`:`${far(m)}, about ${walk(m)} min on foot`;
};
// No starting point in the link, so Google Maps starts from where the phone is
const goLink=o=>`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(o.p[0])}&destination_place_id=${o.id}${me&&near?`&travelmode=${meters(me.at,o.at)<1500?'walking':'transit'}`:''}`;


// ---- the parts of the screen
const icon={
 me:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M20.500 3.500 13.500 20.500l-2.800-7.200-7.200-2.800z"/></svg>',
 fit:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>',
 x:'<svg viewBox="0 0 20 20" aria-hidden="true" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"><path d="M4 4l12 12M16 4L4 16"/></svg>',
 go:'<svg viewBox="0 0 20 20" style="width:20px;height:20px" aria-hidden="true"><path fill="currentColor" d="M18.6 1.4 12 19l-3-8-8-3Z"/></svg>',
 walk:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="4" r="1.500"/><path d="M12.500 8.500 11 14l3.500 3L16 21.500M11 14l-1.500 4L7 21.500M12.500 8.500 9 10.500 8 14M12.500 8.500 15 12l3 1"/></svg>'};
const box=$('map');
box.innerHTML=`<div id="mapbox"></div>
<div class="mtopbar"><ul id="mtypes" aria-label="Kind of place">${Object.entries(TYPES).map(([k,[n]])=>`<li${k==='viral'?' class="mvl"':''}><button type="button" data-t="${k}" aria-pressed="false">${dot(k)}${n}</button>${k==='viral'?`<button type="button" id="mnear" aria-pressed="false" aria-label="Viral places near me"><i class="td" style="background:${ME};color:#fff">${icon.me}</i>Near me</button>`:''}</li>`).join('')}</ul>
<div class="mtools"><button id="mloc" type="button" aria-pressed="false" aria-label="Where am I?">${icon.me}</button><button id="mfit" type="button" aria-label="Show everything">${icon.fit}</button></div>
<p id="mmsg" role="status"></p></div>
<section id="mpanel" data-at="half" aria-labelledby="mtitle"><div id="mhead"><button id="mgrip" type="button" aria-label="Make the list bigger"></button><div class="mname"><div><h2 id="mtitle" tabindex="-1"></h2><p id="msub"></p></div><button class="mx" type="button" aria-label="Close" hidden>${icon.x}</button></div></div>
<ul class="mdays" id="mdays" aria-label="Show on the map">${[['','All','ink'],...days.map(d=>[d.k.toLowerCase(),d.l||d.nm||d.k,d.k])].map(([k,t,c])=>`<li><a href="#map${k&&'-'+k}" data-k="${k}" style="--c:var(--${c})"${t.length<2?` aria-label="Day ${t}"`:''}>${t}</a></li>`).join('')}</ul>
<div id="mbody"></div></section>`;
const panel=$('mpanel'),body=$('mbody'),closer=panel.querySelector('.mx');
let msgT=0;
const say=(t,stay)=>{clearTimeout(msgT);$('mmsg').textContent=t;if(t&&!stay)msgT=setTimeout(()=>{$('mmsg').textContent=''},7000)};

// ---- what is shown now
let day=null,viralOn=false,everyViral=false,nearMe=false,noMe='',type='',sel=null,map=null,ready=false,shown=false,todo=null,pushed=false,listTop=0,zoomedIn=false;
const mode=()=>day?day.k.toLowerCase():'';
const here=()=>'#map'+(day?'-'+mode():viralOn?'-viral':'');
const addr=o=>o?'#map-'+(o.viral||day||o.extra?o.key:'p-'+o.id):here();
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
 if(nearMe){nearList();return}
 const l=visible(),p=origin();
 $('mtitle').textContent=day?dayName(day):type?TYPES[type][0]:'All places';
 $('msub').textContent=day?about(day)+(type?` (${TYPES[type][0].toLowerCase()} only)`:''):`${l.length} places${viralOn?` and ${viralNow().length} viral`:''}${p?', nearest first':''}`;
 const canBase=!day||meters(base().at,inDay(day)[0].at)<30000;
 const by=[['me','Me'],...(canBase?[['base','Asakusabashi']]:[])];
 let h=(viralOn?liveBox():'')+`<div class="mfrom"><span id="mfl">Distance from</span>${by.map(([k,t])=>`<button type="button" data-from="${k}" aria-describedby="mfl" aria-pressed="${from===k}">${t}</button>`).join('')}</div>${viralOn&&!day&&!p?viralPart():''}<ul class="mlist">`;
 if(day)h+=l.map(o=>row(o,o.alt?'':o.h)+(type?'':(()=>{const n=l[l.indexOf(o)+1];return o.alt||!(n&&n.alt)?leg(o.alt?byKey.get(o.key.slice(0,-1)):o):''})())).join('');
 else if(p)h+=byFar(p,viralOn?l.concat(viralNow()):l).map(([m,o])=>o.viral?viralRow(o,howFar(o)||far(m)):row(o)).join('');
 else{
  days.forEach(d=>{const s=l.filter(o=>o.d===d);if(s.length)h+=head2(dayName(d)+', '+about(d))+s.map(o=>row(o)).join('')});
  const g=new Map();l.filter(o=>o.extra).forEach(o=>{const k=o.zone?o.zone[1]:'More';g.has(k)?g.get(k).push(o):g.set(k,[o])});
  g.forEach((s,k)=>h+=head2('More in '+k)+s.map(o=>row(o)).join(''));
 }
 body.innerHTML=h+'</ul>'+(l.length?'':`<p class="mnone">None of your places here are of this kind. Tap the button at the top again to see everything.</p>`)+(viralOn&&day?viralPart():'');
};
// ---- places that went viral (viral.js). They are in no day. Viral puts them on the map around whatever is shown
let virals=[];
const viralBy=new Map(); // by key
const eye=()=>{const p=room(),c=map.unproject([(box.clientWidth+p.left-p.right)/2,(box.clientHeight+p.top-p.bottom)/2]);return [c.lng,c.lat]};
const readViral=()=>{virals=(window.VIRAL||[]).filter(v=>!byId.has(v.id)).map(v=>{
  const o={key:'v-'+v.id,id:v.id,viral:1,extra:1,type:'viral',like:v.type,at:[v.lng,v.lat],p:[v.j||v.n,v.id],name:v.n,n:esc(v.n),sign:v.j?esc(v.j):'',w:esc(v.what),v};
  if(v.photo)photos[v.id]=v.photo;viralBy.set(o.key,o);return o})};
const viralNow=()=>virals.filter(o=>!type||o.like===type); // the kinds at the top count for these too
const byFar=(p,l)=>l.map(o=>[meters(p,o.at),o]).sort((a,b)=>a[0]-b[0]);
const drawViral=()=>{if(ready)put('viral',viralOn?some(viralNow().map(o=>pt(o.at,{key:o.key,img:'pin|viral|',n:o.name}))):none)};
// ---- what people post about this part of town: links to TikTok's own tag pages and to a YouTube search
const out=(u,t)=>`<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`;
const tag=t=>'https://www.tiktok.com/tag/'+encodeURIComponent(t),tube=t=>'https://www.youtube.com/results?search_query='+encodeURIComponent(t);
const areaAt=p=>{const l=(window.VIRALAREAS||[]).map(a=>[meters(p,[a[3],a[2]]),a]).sort((a,b)=>a[0]-b[0])[0];return l&&l[0]<12000?l[1]:null};
const liveRow=p=>{const a=p&&areaAt(p);if(!a)return '';const [en,ja]=a;
 return `<div class="mlive"><h3>On TikTok now: ${esc(en)}</h3><p>${out(tag(ja+'グルメ'),'Food')}${out(tag(ja+'カフェ'),'Cafes')}${out(tag(en.toLowerCase().replace(/[^a-z]/g,'')),'In English')}${out(tube(ja+' グルメ'),'YouTube')}</p></div>`};
// These follow the map: the area around you under Near me, else the area in the middle of the map
const liveBox=()=>`<div class="mlb">${liveRow(nearMe&&fromMe()?me.at:ready?eye():day?inDay(day)[0].at:base().at)}</div>`;
const videosOf=t=>`<p class="mvids">Videos of it: ${out('https://www.tiktok.com/search?q='+encodeURIComponent(t),'TikTok')} ${out(tube(t),'YouTube')}</p>`;
// ---- clips. Pictures of YouTube clips come from YouTube's own address. TikTok's and Instagram's stop working after a while, so those get a plain card
const BY={yt:['YouTube','#c4302b'],tt:['TikTok','#111111'],ig:['Instagram','#a02c7d']};
const still=(c,big)=>`https://i.ytimg.com/vi/${c.id}/${big?'hq':'mq'}default.jpg`;
const watch2=c=>c.p==='yt'?`https://www.youtube.com/${c.s?'shorts/':'watch?v='}${c.id}`:c.p==='tt'?`https://www.tiktok.com/${c.by}/video/${c.id}`:`https://www.instagram.com/p/${c.id}/`;
const player=c=>c.p==='yt'?`https://www.youtube-nocookie.com/embed/${c.id}?autoplay=1&playsinline=1&rel=0`:c.p==='tt'?`https://www.tiktok.com/player/v1/${c.id}?autoplay=1&rel=0`:`https://www.instagram.com/p/${c.id}/embed/`;
const viewsOf=c=>[c.v&&c.v.replace('M',' million').replace('K',',000')+' views',c.d].filter(Boolean).join(', ');
const PLAY='<i class="mpl"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5v14l11-7z"/></svg></i>';
const snap=(c,big)=>`<span class="msn${c.s?' up':''}"><img src="${still(c,big)}" width="${big?480:320}" height="${big?360:180}" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt=""></span>`;
const pictured=o=>(o.v.clips||[]).find(c=>c.p==='yt');
const clipRow=o=>{const l=o.v.clips||[];if(!l.length)return '';
 return `<div class="mplay" hidden></div><ul class="mclips" aria-label="Clips of ${o.n}">${l.map((c,i)=>[c,i]).sort((a,b)=>(b[0].p==='yt')-(a[0].p==='yt')).map(([c,i])=>`<li><button type="button" data-clip="${i}" aria-label="Play: ${esc(c.t)}, on ${BY[c.p][0]}${c.v?', '+viewsOf(c):''}"><span class="mth" style="--b:${BY[c.p][1]}">${c.p==='yt'?snap(c,1):`<b>${BY[c.p][0]}</b>`}${PLAY}</span><b>${esc(c.t)}</b><span>${viewsOf(c)}${viewsOf(c)?'<br>':''}${c.p==='yt'?`${esc(c.by)} on YouTube`:c.by?`${esc(c.by)} on TikTok`:'Instagram. It may open there to play'}${c.ad?'. Marked as a promotion':''}</span></button></li>`).join('')}</ul>`};
// Only now does anything of the player's own site load
const playClip=(o,i)=>{const c=o.v.clips[i],x=body.querySelector('.mplay');if(!c||!x)return;
 x.hidden=false;x.className='mplay '+(c.p==='yt'?c.s?'':'wide':c.p==='ig'?'insta':'');
 x.innerHTML=`<iframe src="${player(c)}" title="${esc(c.t)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><p>${out(watch2(c),'Open in '+BY[c.p][0])}<button type="button" data-stop="1">Close the clip</button></p>`;
 [...body.querySelectorAll('[data-clip]')].forEach(b=>b.setAttribute('aria-current',+b.dataset.clip===i));
 size('full');x.scrollIntoView({block:'start',behavior:calm()?'auto':'smooth'})};
const stopClip=()=>{const x=body.querySelector('.mplay');if(!x)return;x.innerHTML='';x.hidden=true;[...body.querySelectorAll('[data-clip]')].forEach(b=>b.removeAttribute('aria-current'))};

const viralRow=(o,f,go)=>{const c=pictured(o),top=(o.v.clips||[])[0];
 return `<li class="mr vr"><button type="button" data-key="${o.key}">${c?`<span class="mpic">${snap(c)}${dot('viral')}</span>`:dot('viral')}<span class="mt"><b>${o.n}</b><span><strong>${f}</strong>${top&&top.v?` · ${top.v} views`:''}<br>${o.w}</span></span></button>${go?`<a class="mgo" href="${goLink(o)}" target="_blank" rel="noopener" aria-label="Directions to ${o.n}">${icon.go}</a>`:''}</li>`};
// Near me: from where you are, or from the middle of the map while your place isn't known
const fromMe=()=>from==='me'&&me&&near;
const nearList=()=>{const mine=fromMe(),p=mine?me.at:ready?eye():base().at,l=byFar(p,viralNow());
 $('mtitle').textContent=mine?'Viral near you':'Viral near the middle of the map';
 $('msub').textContent=`${l.length} places${type?` (${TYPES[type][0].toLowerCase()} only)`:''}, nearest first`;
 body.innerHTML=liveBox()+(mine?'':`<p class="note mfall">${noMe||'Looking for you. Until then, distances are from the middle of the map.'}</p>`)
  +(l.length?`<ul class="mlist">${l.map(([m,o])=>viralRow(o,mine?howFar(o):far(m),1)).join('')}</ul>`:`<p class="mnone">${virals.length?'No viral places of this kind.':'The viral places didn\'t load. Check your connection and open the map again.'}</p>`)};
const fitNear=()=>{const l=byFar(me.at,viralNow()).slice(0,4).map(x=>x[1].at);map.fitBounds(boundsOf([me.at,...l]),{padding:room(),maxZoom:15.5,duration:calm()?0:600})};
const paintNear=()=>$('mnear').setAttribute('aria-pressed',nearMe);
const lost=t=>{noMe=t+' So distances here are from the middle of the map. Move the map to look around.';if(nearMe&&!sel)redo()};
const goNear=on=>{
 nearMe=on;noMe='';if(on&&!viralOn)setViral(true);if(!on)from=null;paintNear();
 if(sel){pushed=false;sel=null;drawSel()}history.replaceState(null,'',here());
 if(on&&me&&near)from='me';
 paint();body.scrollTop=0;size('half');drawRings();
 if(on)me&&near?toMe():locate()};
const NEARDAY=2000,FIRST=8;
// The stop of a day that a viral place is closest to
const byStop=(o,s)=>s.map(x=>[meters(x.at,o.at),x]).sort((a,b)=>a[0]-b[0])[0];
const fromStop=([m,x])=>`${x.alt?'':`Stop ${x.i}, `}${plain(x.n)}: ${m<LONGWALK?walk(m)+' min walk':far(m)}`;
const viralPart=()=>{
 let l,t;
 if(day){const s=inDay(day);l=viralNow().map(o=>[byStop(o,s),o]).filter(x=>x[0][0]<=NEARDAY).sort((a,b)=>a[0][0]-b[0][0]).map(([a,o])=>[fromStop(a),o]);t='Viral near this day'}
 else{l=byFar(ready?eye():base().at,viralNow()).map(([m,o])=>[esc(o.v.area),o]);t=ready?'Viral, nearest to the middle of the map':'Viral places'}
 const few=everyViral?l:l.slice(0,FIRST);
 return `<h3 class="mvh">${t}</h3>${l.length?`<ul class="mlist">${few.map(([f,o])=>viralRow(o,f)).join('')}</ul>${few.length<l.length?`<button type="button" class="btn alt mall" data-all="1">Show all ${l.length} viral places</button>`:''}`
  :`<p class="mnone">${!virals.length?'The viral places didn\'t load. Check your connection and open the map again.':day?`No viral ${type?TYPES[type][0].toLowerCase():'places'} within ${NEARDAY/1000} km of this day's stops.`:'No viral places of this kind.'}</p>`}${day?'':'<h3 class="mvh">Your places</h3>'}`;
};
// A place that went viral. Its words come from viral.js
const viralDetail=o=>{
 const f=howFar(o,1),v=o.v,c=v.clips||[],post=/^(TikTok|YouTube|Instagram)$/.test(v.by),host=u=>/buzz-spot/.test(u)?'buzzspot':'HAMONI';
 const facts=[['Order',v.order],['Cost',v.cost],['Line',v.line],['Hours',v.hours],['Booking',v.book],['Good to know',v.tip]].filter(x=>x[1]);
 const near=day&&byStop(o,inDay(day)),weak=!v.top||v.top<5e5;
 $('mtitle').textContent=v.n;$('msub').textContent=`Viral place in ${v.area}, not in your days`;
 body.innerHTML=`<div class="mdet"><div class="macts"><a class="btn main" href="${goLink(o)}" target="_blank" rel="noopener">${icon.go}Directions</a><a class="btn alt" href="${place(o.p)}" target="_blank" rel="noopener">Google Maps</a></div>
 ${f?`<p class="maway">${f}</p>`:''}${near?`<p class="maway">From this day's ${near[1].alt?'':'stop '+near[1].i+', '}${near[1].n}: ${near[0]<LONGWALK?`about ${walk(near[0])} min on foot`:far(near[0])+', so by train'}.</p>`:''}
 <p>${o.w}</p>${o.sign?`<p>On the sign: <b lang="ja">${o.sign}</b></p>`:''}${clipRow(o)}${pic(o.id,o.n)}
 <ul class="nhours">${facts.map(([a,b])=>`<li><b>${a}</b><span>${esc(b)}</span></li>`).join('')}</ul>
 <p class="note mwhy"><b>Why it's here, ${esc(v.when)}.</b> ${esc(v.went)}${weak?c.length?` The biggest clip found has ${viewsOf({v:c[0].v})}, so call it popular more than viral.`:' No clip of it was found yet.':''}</p>
 ${post?'':`<a class="mart" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer"><i>${esc(v.by[0])}</i><span><b>Read about it on ${esc(v.by)}</b><span>${esc(v.url.split('/')[2].replace(/^www\./,''))}, ${esc(v.when)}</span></span></a>`}
 ${videosOf(v.j||v.n)}
 <p class="know">Checked December 31, 2026. Look at its hours in Google Maps before you go.${v.count?` TikTok and Instagram view counts were read on ${out(esc(v.count),host(v.count))}, not on the post.`:''}</p></div>`;
};
const detail=o=>{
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
 if(b.dataset.clip&&sel){playClip(sel,+b.dataset.clip);return}
 if(b.dataset.stop){stopClip();return}
 if(b.dataset.all){everyViral=true;redo();return}
 if(b.dataset.from){choose(from===b.dataset.from?null:b.dataset.from);return}
 if(b.dataset.key)tap(byKey.get(b.dataset.key)||viralBy.get(b.dataset.key))});
const showType=t=>{type=t;[...$('mtypes').querySelectorAll('button')].forEach(x=>x.setAttribute('aria-pressed',x.dataset.t==='viral'?viralOn:x.dataset.t===type))};
// Viral on or off, remembered until the browser tab closes
const setViral=on=>{viralOn=on;if(!on&&nearMe){nearMe=false;from=null;paintNear();drawRings()}try{on?sessionStorage.setItem('viral',1):sessionStorage.removeItem('viral')}catch{}showType(type);drawViral()};
$('mtypes').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.id==='mnear'){goNear(!nearMe);return}
 const v=b.dataset.t==='viral';v?setViral(!viralOn):showType(type===b.dataset.t?'':b.dataset.t);
 if(sel){pushed=false;sel=null}history.replaceState(null,'',here());
 paint();body.scrollTop=0;if(panel.dataset.at==='low')size('low',false);drawPins();
 if(!v){drawViral();nearMe&&fromMe()&&viralNow().length?fitNear():nearMe||fit(1);return} // Viral leaves the map where it is
 const h=viralOn&&day&&body.querySelector('.mvh');if(h)say(body.querySelector('.vr')?'Viral places are on the map, and in the list under the stops.':'No viral places near this day. They\'re on the map elsewhere.')});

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
  s.layers=s.layers.filter(l=>l['source-layer']!=='poi'||l.id==='poi_transit'); // shops and restaurants stay off, so that only the places on this site stand out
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
const drawPin=(t,n)=>{const c=pinPic(t,n);return c.getContext('2d').getImageData(0,0,c.width,c.height)};
const layers=()=>{
 const halo='#ffffff',txt=INK;
 const src=(id,o)=>map.addSource(id,Object.assign({type:'geojson',data:none,tolerance:.1},o));
 ['rings','ringn','acc','line','viral','me','sel'].forEach(k=>src(k));
 src('pins',{cluster:true,clusterRadius:34,clusterMaxZoom:14,clusterProperties:{lo:['min',['get','lo']],hi:['max',['get','hi']],one:['+',['get','one']],dm:['max',['get','dm']]}});
 map.addLayer({id:'acc',type:'fill',source:'acc',paint:{'fill-color':ME,'fill-opacity':.16}});
 map.addLayer({id:'rings',type:'line',source:'rings',paint:{'line-color':txt,'line-width':1.8,'line-opacity':.6}});
 map.addLayer({id:'line-edge',type:'line',source:'line',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':INK,'line-width':6.5,'line-opacity':.7}});
 map.addLayer({id:'line',type:'line',source:'line',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':INK,'line-width':4}});
 map.addLayer({id:'ring-n',type:'symbol',source:'ringn',layout:{'text-field':['get','n'],'text-font':FONT,'text-size':14,'text-allow-overlap':true},paint:{'text-color':txt,'text-halo-color':halo,'text-halo-width':2.5}});
 const solo=['!',['has','point_count']];
 map.addLayer({id:'viral',type:'symbol',source:'viral',layout:{'icon-image':['get','img'],'icon-size':['interpolate',['linear'],['zoom'],10,.42,13,.55,16,.8],'icon-allow-overlap':true,'icon-ignore-placement':true,'text-field':['step',['zoom'],'',14.5,['get','n']],'text-font':FONT,'text-size':12.5,'text-variable-anchor':['top','bottom','left','right'],'text-radial-offset':1.5,'text-justify':'auto','text-max-width':9,'text-optional':true},paint:{'text-color':txt,'text-halo-color':halo,'text-halo-width':2}});
 map.addLayer({id:'names',type:'symbol',source:'pins',minzoom:12.5,filter:solo,layout:{'text-field':['get','n'],'text-font':FONT,'text-size':14,'text-variable-anchor':['top','bottom','left','right'],'text-radial-offset':1.5,'text-justify':'auto','text-max-width':9,'text-optional':true},paint:{'text-color':txt,'text-halo-color':halo,'text-halo-width':2}});
 map.addLayer({id:'pin',type:'symbol',source:'pins',filter:solo,layout:{'icon-image':['get','img'],'icon-allow-overlap':true,'icon-ignore-placement':true,'symbol-sort-key':['-',0,['get','rank']]}});
 map.addLayer({id:'group',type:'circle',source:'pins',filter:['has','point_count'],paint:{'circle-radius':['step',['get','point_count'],17,10,20,30,24],'circle-color':MANY,'circle-stroke-color':'#ffffff','circle-stroke-width':2.5}});
 map.addLayer({id:'group-n',type:'symbol',source:'pins',filter:['has','point_count'],layout:{'text-font':FONT,'text-size':15,'text-allow-overlap':true,'text-ignore-placement':true,
  'text-field':['case',['==',['get','dm'],0],['to-string',['get','point_count']],['==',['get','lo'],['get','hi']],['to-string',['get','lo']],['==',['get','one'],['+',1,['-',['get','hi'],['get','lo']]]],['concat',['to-string',['get','lo']],'–',['to-string',['get','hi']]],['concat',['to-string',['get','lo']],'+']]},paint:{'text-color':'#ffffff'}});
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
 map.on('styleimagemissing',e=>{if(map.hasImage(e.id))return;const [k,t,n]=e.id.split('|');if(k==='pin'&&TYPES[t])map.addImage(e.id,drawPin(t,n),{pixelRatio:3});else map.addImage(e.id,{width:1,height:1,data:new Uint8Array(4)})});
 let slow=setTimeout(()=>say('The street map is slow to load. Your places still work below.'),12000);
 map.once('idle',()=>clearTimeout(slow));
 map.on('load',()=>{layers();ready=true;window.tripMap.map=map;drawPins();drawViral();drawMe();const t=todo;todo=null;t&&t();if(nearMe&&fromMe())toMe();if(viralOn&&(nearMe||!day)&&!sel)redo()});
 map.on('click',async e=>{
  const p=e.point,f=map.queryRenderedFeatures([[p.x-14,p.y-14],[p.x+14,p.y+14]],{layers:['sel','viral','pin','group']});
  if(!f.length){if(sel)shut();return}
  const d=x=>{const q=map.project(x.geometry.coordinates);return Math.hypot(q.x-p.x,q.y-p.y)};
  const g=f.sort((a,b)=>d(a)-d(b)+(a.layer.id==='viral')*8-(b.layer.id==='viral')*8)[0]; // where two overlap, the trip's own place wins
  if(g.layer.id==='sel'){size('half');return}
  if(g.layer.id==='pin'){tap(byKey.get(g.properties.key));return}
  if(g.layer.id==='viral'){tap(viralBy.get(g.properties.key));return}
  const z=await map.getSource('pins').getClusterExpansionZoom(g.properties.cluster_id);
  follow=false;paintLoc();go(g.geometry.coordinates,Math.min(z+.6,17),1,450);
 });
 let settle=0,dragged=false;map.on('moveend',()=>{clearTimeout(settle);settle=setTimeout(()=>{if(shown&&viralOn&&!sel&&(nearMe?!fromMe():!day&&!origin())){redo();if(dragged)body.scrollTop=0}else if(shown&&viralOn&&!sel){const x=body.querySelector('.mlb');if(x)x.outerHTML=liveBox()}dragged=false},120)}); // viral ones nearest first, from where the map is now
 map.on('dragstart',()=>{dragged=true;follow=false;paintLoc();if(panel.dataset.at==='full')size('half')});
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
 if(nearMe&&!sel&&viralNow().length){fitNear();return}
 const l=byFar(me.at,viralOn&&!day?visible().concat(viralNow()):visible()).map(x=>x[1]),to=sel||l[0];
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
   if(!near){say(`You're about ${Math.round(d/1000).toLocaleString('en')} km from the nearest place, so this starts working once you're in Japan.`);turnOff();lost(`You're about ${Math.round(d/1000).toLocaleString('en')} km away. Once you're in Japan, this starts from where you are.`);return}
   say(trial?'This is a trial with a made-up position.':'');from='me';drawMe();redo();if(!sel)body.scrollTop=0;toMe();return}
  drawMe();
  if(from==='me'&&(!was||meters(was.at,me.at)>25))redo();
  if(follow&&ready&&was&&meters(was.at,me.at)>8)go(me.at,map.getZoom(),1,500);
  paintLoc();
 },e=>{
  if(e.code===1){turnOff();say('Location is off for this site. Allow it in your browser\'s settings for this page, then tap the arrow again. Directions still starts from where you are.',1);lost('Location is off for this page.')}
  else if(!me){lost('Your phone hasn\'t found you yet.');say(e.code===3?'Still looking for you. It can take a while indoors or underground.':'Your phone can\'t find its location right now. Check that location is on.')}
  paintLoc();
 },{enableHighAccuracy:true,maximumAge:10000,timeout:20000});
 paintLoc();
};
const locate=()=>{
 if(!gps||!isSecureContext){say('This browser can\'t share your location. Directions still starts from where you are.');lost('This browser can\'t share your location.');return}
 if(watch===null){asked=true;follow=true;say('');startWatch();return}
 if(me&&near){if(from!=='me'){from='me';redo();drawRings()}toMe()}
};
$('mloc').onclick=locate;

// ---- days
$('mdays').addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;e.preventDefault();history.replaceState(null,'',a.getAttribute('href'));setDay(a.dataset.k);history.replaceState(null,'',here());follow=false;paintLoc();fit(1)});
$('mfit').onclick=()=>{follow=false;paintLoc();if(panel.dataset.at==='full')size('half');fit(1)};
const setDay=k=>{
 day=days.find(d=>d.k.toLowerCase()===k)||null;sel=null;listTop=0;everyViral=false;if(nearMe){nearMe=false;paintNear()}
 if(from==='base'&&day&&meters(base().at,inDay(day)[0].at)>30000)from=null;
 [...$('mdays').querySelectorAll('a')].forEach(a=>{const on=a.dataset.k===mode();on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current');if(on){const u=$('mdays');u.scrollLeft=a.offsetLeft-u.clientWidth/2+a.offsetWidth/2}});
 paint();body.scrollTop=0;size(panel.dataset.at==='low'?'low':'half');drawPins();drawViral();drawRings();
};

// ---- opened and closed by index.html
const route=h=>{
 let r=h.replace(/^map-?/,''),o=null,k='';
 if(r==='viral'||r==='near'||r.startsWith('n-'))return {k:'',o:null,on:1}; // the last two are old addresses
 if(r.startsWith('v-'))return {k:shown?mode():'',o:viralBy.get(r)||null,on:!shown}; // over the day that is open
 if(r.endsWith('-i'))r=r.slice(0,-2)
 if(r.startsWith('p-'))o=byKey.get(r)||byId.get(r.slice(2));
 else{o=byKey.get(r)||null;k=o?o.d.k.toLowerCase():r}
 return {k,o:o&&o.at?o:null}};
const open=h=>{
 const {k,o,on}=route(h),was=mode(),same=shown&&was===k&&!!$('mdays').querySelector('[aria-current]');
 if(on&&!viralOn)setViral(true);
 shown=true;
 if(!same)setDay(k);else if(!o&&sel){pushed=false;unselect()}
 if(o&&o!==sel){if(ready)select(o,!same);else{sel=o;paint();size('half',false)}}
 const move=()=>{map&&map.resize();if(sel)select(sel,1);else fit()};
 if(!ready)todo=move;else{map.resize();if(!same&&!o)fit()}
 size(panel.dataset.at,same);
 if(asked&&watch===null)startWatch();
};
const close=()=>{shown=false;pushed=false;stopWatch();paintLoc()};
document.addEventListener('visibilitychange',()=>{if(!shown||!asked)return;document.hidden?stopWatch():watch===null&&startWatch()});

const need=(tag,o)=>new Promise((ok,no)=>{const e=Object.assign(document.createElement(tag),o);e.onload=ok;e.onerror=no;document.head.append(e)});
let going=null;
const boot=()=>going=going||(async()=>{
 say('Loading the map',1);
 try{const r=await fetch('positions.json?'+V);POS=await r.json();(self.ADDED||[]).forEach(a=>{if(a.lat&&a.lng)POS[a.id]=[a.lat,a.lng]})}catch(e){going=null;say('The map didn\'t load. Check your connection and tap Map again.',1);throw e}
 await need('script',{src:'viral.js?'+V}).catch(()=>console.warn('viral.js did not load'));
 collect();readViral();
 try{viralOn=!!sessionStorage.getItem('viral')}catch{}showType('');
 await need('link',{rel:'stylesheet',href:'lib/maplibre-gl.css'}).catch(()=>0);
 say('Tap a pin or a place in the list for details.');
})();
window.tripMap={pinPic,open:async h=>{await boot();if(!/^#map(-|$)/.test(location.hash))return;open(location.hash.slice(1));
 if(!map&&!start.done){start.done=1;await need('script',{src:'lib/maplibre-gl.js'}).catch(()=>0);start()}},
 close,items,byKey};
}
