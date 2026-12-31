// The map view. index.html loads this file the first time the map opens.
// It reads the places from window.TRIP (set in index.html) and their positions from positions.json.
//
// Addresses:  #map            every place
//             #map-a          one day
//             #map-a-3        one stop of that day (#map-a-3x is its second choice)
//             #map-p-PLACEID  one place on the map of everything
//             -i at the end   the same, with its details open
//
// Your location is used in this browser only. This page never saves it or sends it anywhere.
{
const {days,food,quiet,sights,addedIds,anime,photos,videos,pic,vid,esc,place,dir,H,zones}=window.TRIP;
const STYLE={light:'https://tiles.openfreemap.org/styles/liberty',dark:'https://tiles.openfreemap.org/styles/dark'};
// Used only if the map above can't be reached
const PLAIN={version:8,sources:{osm:{type:'raster',tiles:['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],tileSize:256,maxzoom:19,attribution:'<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>'}},layers:[{id:'osm',type:'raster',source:'osm'}]};
const INK='#14161a',ME='#1769e0',FONT=['Noto Sans Bold'];
const $=i=>document.getElementById(i);
const css=getComputedStyle(document.documentElement);
const color=k=>css.getPropertyValue('--'+k).trim();
const dark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme:dark)').matches};
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const plain=s=>String(s||'').replace(/<[^>]*>/g,'').replace(/&#(\d+);/g,(m,c)=>String.fromCharCode(c));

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
 items.forEach(o=>{const p=POS[o.id];o.at=p?[p[1],p[0]]:null;const z=o.extra&&areaOf(o);o.zone=z?[z[0],z[1]]:null});
 for(let i=items.length;i--;)if(!items[i].at){console.warn('No position for',items[i].n);items.splice(i,1)}
};
const allPlaces=()=>[...byId.values()].filter(o=>o.at);
const inDay=d=>items.filter(o=>o.d===d);

// ---- distances
const meters=(a,b)=>{const r=Math.PI/360,s=Math.sin((b[1]-a[1])*r)**2+Math.cos(a[1]*2*r)*Math.cos(b[1]*2*r)*Math.sin((b[0]-a[0])*r)**2;return 12742000*Math.asin(Math.sqrt(s))};
const far=m=>m<950?`${Math.max(10,Math.round(m/10)*10)} m`:`${(m/1000).toFixed(m<9950?1:0)} km`;
// Streets are longer than a straight line (about 1.3 times), at an easy 70 metres a minute
const walk=m=>Math.max(1,Math.round(m*1.3/70));
const LONGWALK=2500,AWAY=300000;
let me=null,near=true;
const howFar=(o,long)=>{
 if(!me||!near)return '';
 const m=meters(me.at,o.at);
 if(m<Math.max(40,Math.min(me.acc,80)))return 'You are here';
 if(m>LONGWALK)return long?`${far(m)} from you in a straight line. Too far to walk, so tap Directions for the train and its time.`:`${far(m)} from you`;
 return long?`About ${walk(m)} min on foot from you, ${far(m)} in a straight line. This is an estimate, so tap Directions for the real way and time.`:`About ${walk(m)} min on foot, ${far(m)}`;
};
// No starting point in the link, so Google Maps starts from where the phone is
const goLink=o=>`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(o.p[0])}&destination_place_id=${o.id}${me&&near?`&travelmode=${meters(me.at,o.at)<1500?'walking':'transit'}`:''}`;

// ---- the parts of the screen
const icon={
 me:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6"><circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/></svg>',
 x:'<svg viewBox="0 0 20 20" aria-hidden="true" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M3 3l14 14M17 3L3 17"/></svg>',
 go:'<svg viewBox="0 0 20 20" style="width:20px;height:20px" aria-hidden="true"><path fill="currentColor" d="M18.6 1.4 12 19l-3-8-8-3Z"/></svg>'};
const box=$('map');
box.innerHTML=`<div id="mapbox"></div>
<div class="mlow"><div class="mside"><button class="mbtn" id="mfit" type="button" hidden>Whole day</button><button class="mbtn" id="mloc" type="button" aria-pressed="false">${icon.me}<span>Where am I?</span></button></div>
<p id="mmsg" role="status"></p><ul id="mcards" aria-label="Places on the map"></ul>
<ul class="mdays" id="mdays" aria-label="Show on the map">${[['','All','ink'],...days.map(d=>[d.k.toLowerCase(),d.l||d.nm||d.k,d.k])].map(([k,t,c])=>`<li><a href="#map${k&&'-'+k}" data-k="${k}" style="--c:var(--${c})"${t.length<2?` aria-label="Day ${t}"`:''}>${t}</a></li>`).join('')}</ul></div>`;
const veil=document.createElement('div');veil.id='mveil';veil.hidden=true;document.body.append(veil);

let msgT=0;
const say=(t,stay)=>{clearTimeout(msgT);$('mmsg').textContent=t;if(t&&!stay)msgT=setTimeout(()=>{$('mmsg').textContent=''},9000)};

// ---- what is shown now
let day=null,cards=[],sel=null,map=null,ready=false,shown=false,todo=null;
const base=()=>'#map'+(day?'-'+day.k.toLowerCase():'');
const addr=o=>o?'#map-'+(day||o.extra?o.key:'p-'+o.id):base();
const badge=o=>o.extra?'':`<i style="--c:${o.c}">${day?(o.alt?'or':o.i):o.d.k.length<2?o.d.k:dayName(o.d)}</i>`;
const when=o=>day?o.h:o.extra?o.h+(o.zone&&/idea$/.test(o.h)?', '+o.zone[1]:''):dayName(o.d)+(/\d/.test(o.h)&&!o.alt?', '+o.h:'');
const thumb=o=>{const f=photos[o.id],v=videos[o.id];return f?`img/t/${f[0]}.webp`:v?`img/t/yt-${v[5]||v[0]}.webp`:''};
const card=o=>{const t=thumb(o),f=howFar(o);
 return `<li class="mc${o===sel?' on':''}" data-key="${o.key}"><button type="button" aria-label="${esc(plain(o.n))}, details">${t?`<img src="${t}" width="76" height="76" loading="lazy" decoding="async" alt="">`:''}<small>${badge(o)}<span>${when(o)}</span></small><b>${o.n}</b><span class="w2">${o.w}</span>${f?`<span class="away">${f}</span>`:''}</button>
 <div class="mgo"><a class="btn" href="${goLink(o)}" target="_blank" rel="noopener" aria-label="Directions to ${esc(plain(o.n))} from where you are">${icon.go}Directions</a><button class="btn alt" type="button" aria-label="Details of ${esc(plain(o.n))}">Details</button></div></li>`};
let mute=0;
const cardOf=o=>[...$('mcards').children].find(l=>l.dataset.key===o.key);
const drawCards=()=>{mute=Date.now()+450;$('mcards').innerHTML=cards.map(card).join('');toCard()};
const toCard=smooth=>{const l=sel&&cardOf(sel);if(!l)return;
 mute=Date.now()+(smooth?700:250);
 $('mcards').scrollTo({left:l.offsetLeft-($('mcards').clientWidth-l.offsetWidth)/2,behavior:smooth&&!calm()?'smooth':'auto'})};
const markCards=()=>[...$('mcards').children].forEach(l=>l.classList.toggle('on',!!sel&&l.dataset.key===sel.key));

const around=(at,n)=>allPlaces().map(o=>[meters(at,o.at),o]).sort((a,b)=>a[0]-b[0]).slice(0,n).map(x=>x[1]);
// how: 'pin' a tap on the map, 'swipe' a swipe on the cards, 'link' an address
const pick=(o,how)=>{
 sel=o;
 if(!day&&how!=='swipe'&&!cards.includes(o)){cards=around(o.at,10);drawCards()}
 else if(!$('mcards').children.length){cards=day?inDay(day):cards;drawCards()}
 markCards();if(how!=='swipe')toCard(how==='pin');
 drawSel();
 if(veil.hidden)history.replaceState(null,'',addr(o));
 if(how!=='link'){follow=false;paintLoc()}
 if(ready)map.easeTo({center:o.at,zoom:how==='link'?Math.max(15.5,map.getZoom()):Math.max(map.getZoom(),13.5),padding:room(),duration:calm()?0:how==='link'?0:450});
};
const unpick=()=>{sel=null;cards=[];drawCards();drawSel();history.replaceState(null,'',base())};
// the part of the map that the cards don't cover
const room=()=>{const low=box.querySelector('.mlow').offsetHeight;return {top:56,left:36,right:36,bottom:Math.min(low+14,box.clientHeight*.62)}};

// ---- map
const label=['coalesce',['get','name:en'],['get','name:latin'],['get','name']];
const readStyle=async()=>{
 const stop=new AbortController(),t=setTimeout(()=>stop.abort(),12000);
 try{let r=await fetch(STYLE[dark()?'dark':'light'],{signal:stop.signal});if(!r.ok)r=await fetch(STYLE.light,{signal:stop.signal});if(!r.ok)throw r.status;const s=await r.json();
  // English names first, with the Japanese name under it, to match the signs
  s.layers.forEach(l=>{const f=l.layout&&l.layout['text-field'];if(f&&JSON.stringify(f).includes('name'))
   l.layout['text-field']=l.layout['symbol-placement']==='line'?label:['case',['all',['has','name:en'],['has','name'],['!=',['get','name:en'],['get','name']]],['concat',['get','name:en'],'\n',['get','name']],label]});
  return s}
 catch{return PLAIN}finally{clearTimeout(t)}
};
const none={type:'FeatureCollection',features:[]};
const pt=(at,properties)=>({type:'Feature',geometry:{type:'Point',coordinates:at},properties});
const pins=()=>({type:'FeatureCollection',features:(day?inDay(day):allPlaces()).map(o=>pt(o.at,{key:o.key,c:o.extra?'#ffffff':o.c,x:o.extra||(day&&o.alt)?1:0,
 t:day?(o.alt?'or':String(o.i)):o.extra?'':o.d.k.length<2?o.d.k:'',n:plain(o.n),lo:o.i||0,hi:o.i||0,one:o.alt?0:1,dm:day?1:0}))});
const line=()=>day?{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:inDay(day).filter(o=>!o.alt).map(o=>o.at)}}:none;
const drawSel=()=>{if(ready)map.getSource('sel').setData(sel?pt(sel.at,{c:sel.extra?'#ffffff':sel.c,t:day?(sel.alt?'or':String(sel.i)):sel.extra||sel.d.k.length>1?'':sel.d.k,n:plain(sel.n)}):none)};
const drawPins=()=>{if(!ready)return;map.getSource('pins').setData(pins());map.getSource('line').setData(line());map.setPaintProperty('line','line-color',day?color(day.k):INK);map.setPaintProperty('group','circle-color',day?color(day.k):INK);map.setPaintProperty('group-n','text-color',day?INK:'#ffffff');drawSel()};
const ring=(at,m)=>{const k=[];for(let i=0;i<=48;i++){const a=i/48*2*Math.PI;k.push([at[0]+m*Math.cos(a)/(111320*Math.cos(at[1]*Math.PI/180)),at[1]+m*Math.sin(a)/110540])}return {type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[k]}}};
const drawMe=()=>{if(!ready)return;map.getSource('me').setData(me?pt(me.at,{}):none);map.getSource('acc').setData(me&&me.acc>25&&me.acc<5000?ring(me.at,me.acc):none)};
const layers=()=>{
 const night=dark(),halo=night?'#0b0d10':'#ffffff',txt=night?'#ffffff':INK;
 const src=(id,o)=>map.addSource(id,Object.assign({type:'geojson',data:none},o));
 src('acc');src('line');
 src('pins',{cluster:true,clusterRadius:30,clusterMaxZoom:15,clusterProperties:{lo:['min',['get','lo']],hi:['max',['get','hi']],one:['+',['get','one']],dm:['max',['get','dm']]}});
 src('me');src('sel');
 map.addLayer({id:'acc',type:'fill',source:'acc',paint:{'fill-color':ME,'fill-opacity':.16}});
 map.addLayer({id:'line-edge',type:'line',source:'line',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':INK,'line-width':7,'line-opacity':.85}});
 map.addLayer({id:'line',type:'line',source:'line',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':INK,'line-width':4}});
 const solo=['!',['has','point_count']];
 map.addLayer({id:'extra',type:'circle',source:'pins',filter:['all',solo,['==',['get','x'],1],['==',['get','dm'],0]],paint:{'circle-radius':['interpolate',['linear'],['zoom'],9,5,14,8],'circle-color':'#ffffff','circle-stroke-color':INK,'circle-stroke-width':3}});
 map.addLayer({id:'pin',type:'circle',source:'pins',filter:['all',solo,['any',['==',['get','x'],0],['==',['get','dm'],1]]],paint:{'circle-radius':['case',['==',['get','x'],1],12,15],'circle-color':['get','c'],'circle-stroke-color':INK,'circle-stroke-width':3}});
 map.addLayer({id:'pin-n',type:'symbol',source:'pins',filter:['all',solo,['!=',['get','t'],'']],layout:{'text-field':['get','t'],'text-font':FONT,'text-size':['case',['==',['get','x'],1],12,16],'text-allow-overlap':true,'text-ignore-placement':true},paint:{'text-color':INK}});
 map.addLayer({id:'names',type:'symbol',source:'pins',minzoom:12.5,filter:solo,layout:{'text-field':['get','n'],'text-font':FONT,'text-size':14,'text-variable-anchor':['left','right','top','bottom'],'text-radial-offset':1.35,'text-justify':'auto','text-max-width':9,'text-optional':true},paint:{'text-color':txt,'text-halo-color':halo,'text-halo-width':2}});
 map.addLayer({id:'group',type:'circle',source:'pins',filter:['has','point_count'],paint:{'circle-radius':['step',['get','point_count'],18,10,21,30,25],'circle-color':INK,'circle-stroke-color':['case',['==',['get','dm'],1],INK,'#ffffff'],'circle-stroke-width':3}});
 map.addLayer({id:'group-n',type:'symbol',source:'pins',filter:['has','point_count'],layout:{'text-font':FONT,'text-size':15,'text-allow-overlap':true,'text-ignore-placement':true,
  'text-field':['case',['==',['get','dm'],0],['to-string',['get','point_count']],['==',['get','lo'],['get','hi']],['to-string',['get','lo']],['==',['get','one'],['+',1,['-',['get','hi'],['get','lo']]]],['concat',['to-string',['get','lo']],'–',['to-string',['get','hi']]],['concat',['to-string',['get','lo']],'+']]},paint:{'text-color':'#ffffff'}});
 map.addLayer({id:'me-edge',type:'circle',source:'me',paint:{'circle-radius':12,'circle-color':'#ffffff','circle-stroke-color':'rgba(0,0,0,.25)','circle-stroke-width':1}});
 map.addLayer({id:'me',type:'circle',source:'me',paint:{'circle-radius':8,'circle-color':ME}});
 map.addLayer({id:'sel-edge',type:'circle',source:'sel',paint:{'circle-radius':24,'circle-color':'#ffffff','circle-stroke-color':INK,'circle-stroke-width':2}});
 map.addLayer({id:'sel',type:'circle',source:'sel',paint:{'circle-radius':17,'circle-color':['get','c'],'circle-stroke-color':INK,'circle-stroke-width':4}});
 map.addLayer({id:'sel-n',type:'symbol',source:'sel',layout:{'text-field':['get','t'],'text-font':FONT,'text-size':17,'text-allow-overlap':true,'text-ignore-placement':true},paint:{'text-color':INK}});
 map.addLayer({id:'sel-name',type:'symbol',source:'sel',layout:{'text-field':['get','n'],'text-font':FONT,'text-size':16,'text-anchor':'top','text-offset':[0,1.8],'text-max-width':10,'text-allow-overlap':true},paint:{'text-color':txt,'text-halo-color':halo,'text-halo-width':2.5}});
};
const boundsOf=l=>[Math.min,Math.max].map(f=>[0,1].map(i=>f(...l.map(a=>a[i]))));
const mid=l=>[...l].sort((a,b)=>a-b)[l.length>>1];
// A far starting station (for Mount Fuji) stays on the map, but the view is framed on the rest
const frame=()=>{let l=day?inDay(day).map(o=>o.at):allPlaces().map(o=>o.at);
 const c=[mid(l.map(a=>a[0])),mid(l.map(a=>a[1]))];return l.filter(a=>meters(a,c)<(day?30000:16000))};
const fit=slow=>{if(ready)map.fitBounds(boundsOf(frame()),{padding:room(),maxZoom:15.5,duration:slow&&!calm()?600:0})};

const start=async()=>{
 const style=await readStyle();
 const o={container:'mapbox',style,center:[139.76,35.69],zoom:11,minZoom:5,maxZoom:19,attributionControl:false,dragRotate:false,pitchWithRotate:false,touchPitch:false,fadeDuration:150};
 try{map=new maplibregl.Map(o);map.addControl(new maplibregl.AttributionControl({compact:true}),'top-left')}
 catch(err){
  console.warn(err);
  // no WebGL here, or the map's code didn't arrive: draw plain map pictures instead
  try{await Promise.all([need('link',{rel:'stylesheet',href:'lib/leaflet.css'}),need('script',{src:'lib/leaflet.js'})]);await need('script',{src:'flat.js'});map=flatMap($('mapbox'),o)}
  catch(e){console.warn(e);map=null;say('This browser can\'t draw the map. The days and Directions still work.',1);return}
 }
 map.touchZoomRotate.disableRotation();map.keyboard.disableRotation();
 map.on('styleimagemissing',e=>{if(!map.hasImage(e.id))map.addImage(e.id,{width:1,height:1,data:new Uint8Array(4)})});
 let slow=setTimeout(()=>say('The street map is slow to load. Your places still work below.'),12000);
 map.once('idle',()=>clearTimeout(slow));
 map.on('load',()=>{layers();ready=true;window.tripMap.map=map;drawPins();drawMe();const t=todo;todo=null;t&&t()});
 const hit=['sel','pin','extra','group'];
 map.on('click',async e=>{
  const p=e.point,f=map.queryRenderedFeatures([[p.x-16,p.y-16],[p.x+16,p.y+16]],{layers:hit});
  if(!f.length){if(cards.length)unpick();return}
  const d=x=>{const q=map.project(x.geometry.coordinates);return Math.hypot(q.x-p.x,q.y-p.y)};
  const g=f.sort((a,b)=>d(a)-d(b))[0];
  if(g.layer.id==='sel'){sheet(sel);return}
  if(g.layer.id!=='group'){const o=byKey.get(g.properties.key);o&&pick(o,'pin');return}
  const s=map.getSource('pins'),z=await s.getClusterExpansionZoom(g.properties.cluster_id);
  const l=(await s.getClusterLeaves(g.properties.cluster_id,60,0)).map(x=>byKey.get(x.properties.key)).filter(Boolean);
  if(day){if(!cards.length)cards=inDay(day);drawCards();const first=l.sort((a,b)=>a.i-b.i||(a.alt||0)-(b.alt||0))[0];sel=first;markCards();toCard(1);drawSel()}
  map.easeTo({center:g.geometry.coordinates,zoom:Math.min(z+.6,17),padding:room(),duration:calm()?0:450});
 });
 map.on('dragstart',()=>{follow=false;paintLoc()});
};

// ---- where you are
// To try this away from Japan, open the page with ?at=35.7106,139.7967 before the #
const trial=/[?&]at=(-?[\d.]+),(-?[\d.]+)/.exec(location.search);
const gps=trial?{watchPosition(ok){setTimeout(()=>ok({coords:{latitude:+trial[1],longitude:+trial[2],accuracy:15}}),300);return 1},clearWatch(){}}:navigator.geolocation;
let watch=null,follow=false,asked=false;
const paintLoc=()=>{const b=$('mloc');b.setAttribute('aria-pressed',watch!==null);b.querySelector('span').textContent=watch===null?'Where am I?':me?(near?(follow?'Near me':'Back to me'):'Far away'):'Looking'};
const toMe=()=>{
 if(!me||!near)return;follow=true;paintLoc();
 if(!day){sel=null;cards=around(me.at,12);drawCards();$('mcards').scrollTo({left:0});drawSel();history.replaceState(null,'',base())}
 else drawCards();
 if(!ready)return;
 const to=sel||(day?inDay(day).slice().sort((a,b)=>meters(me.at,a.at)-meters(me.at,b.at))[0]:cards[0]);
 // you, with the place you're heading to if it's close enough to share the screen
 if(to&&meters(me.at,to.at)<12000)map.fitBounds(boundsOf([me.at,to.at]),{padding:room(),maxZoom:16,duration:calm()?0:600});
 else map.easeTo({center:me.at,zoom:14.5,padding:room(),duration:calm()?0:600});
};
const stopWatch=()=>{if(watch!==null)gps.clearWatch(watch);watch=null};
const startWatch=()=>{
 let first=!me;
 watch=gps.watchPosition(p=>{
  const was=me;me={at:[p.coords.longitude,p.coords.latitude],acc:p.coords.accuracy||50};
  const d=Math.min(...allPlaces().map(o=>meters(me.at,o.at)));near=d<AWAY;
  drawMe();
  if(first){first=false;say(near?trial?'This is a trial with a made-up position.':'':`You're about ${Math.round(d/1000).toLocaleString('en')} km from the nearest place, so walking times start once you're in Japan.`);near?toMe():drawCards();paintLoc();return}
  if(near&&(!was||meters(was.at,me.at)>25)){[...$('mcards').children].forEach(refresh);if(follow&&ready)map.easeTo({center:me.at,padding:room(),duration:calm()?0:500})}
  paintLoc();
 },e=>{
  if(e.code===1){stopWatch();asked=false;me=null;drawMe();say('Location is off for this site. Allow it in your browser\'s settings for this page, then tap Where am I? again. Directions still starts from where you are.',1)}
  else if(!me)say(e.code===3?'Still looking for you. It can take a while indoors or underground.':'Your phone can\'t find its location right now. Check that location is on.');
  paintLoc();
 },{enableHighAccuracy:true,maximumAge:10000,timeout:20000});
 paintLoc();
};
const refresh=l=>{const o=byKey.get(l.dataset.key);if(!o)return;const t=howFar(o);let a=l.querySelector('.away');
 if(t&&!a){a=document.createElement('span');a.className='away';l.querySelector('button').append(a)}
 if(a)a.textContent=t;l.querySelector('.mgo a').href=goLink(o)};
$('mloc').onclick=()=>{
 if(!gps||!isSecureContext){say('This browser can\'t share your location. Directions still starts from where you are.');return}
 if(watch===null){asked=true;follow=true;say('');startWatch();return}
 if(me&&near&&!follow){toMe();return}
 if(!me)return;
 // a tap while already on you turns it off
 asked=false;stopWatch();me=null;follow=false;drawMe();if(cards.length)drawCards();paintLoc();say('Your location is off.');
};

// ---- details
let opener=null,pushed=false;
const sheet=o=>{pushed=true;opener=document.activeElement;location.hash=addr(o)+'-i'};
const openSheet=o=>{
 const f=howFar(o,1),t=o.d&&'#day-'+o.d.k.toLowerCase()+'-'+o.i;
 veil.innerHTML=`<div id="msheet" role="dialog" aria-modal="true" aria-labelledby="mtitle"><div class="mtop"><small>${o.extra?when(o):dayName(o.d)+(o.alt?'':', '+o.h)}</small><button class="mx" type="button" aria-label="Close">${icon.x}</button></div>
 <div class="mbody" tabindex="-1">${o.alt?`<p>${o.h}</p>`:''}<h2 id="mtitle">${o.n}</h2><p>${o.w}</p>${f?`<p class="maway">${f}</p>`:''}${pic(o.id,o.n)}${o.know?`<p class="know">${o.know}</p>`:''}
 ${o.next?`<p class="note" style="margin-top:14px;padding-bottom:0"><b>Next, ${o.next.to.n}.</b> ${o.next.t}</p><a class="txt" href="${dir(o.p,o.next.to.p,o.next.m)}" target="_blank" rel="noopener">Directions to the next stop</a>`:''}
 <div class="acts">${o.scene?`<a class="btn sc" href="${o.scene}" target="_blank" rel="noopener">See the anime scene</a>`:''}${t?`<a class="maplink" href="${t}">See it in ${dayName(o.d)}</a>`:o.zone?`<a class="maplink" href="#area-${o.zone[0]}">More in ${o.zone[1]}</a>`:''}</div>${vid(o.id,o.n)}</div>
 <div class="mfoot"><a class="btn main" href="${goLink(o)}" target="_blank" rel="noopener">${icon.go}Directions from here</a><a class="btn alt" href="${place(o.p)}" target="_blank" rel="noopener">Google Maps</a></div></div>`;
 veil.hidden=false;veil.querySelector('.mx').focus({preventScroll:true});
};
const hideSheet=()=>{if(veil.hidden)return;veil.hidden=true;veil.innerHTML='';opener&&opener.isConnected&&opener.focus({preventScroll:true});opener=null};
// Back closes the details too, so it works like the phone's own Back
const closeSheet=()=>{if(pushed){pushed=false;history.back()}else{hideSheet();history.replaceState(null,'',addr(sel))}};
veil.addEventListener('click',e=>{if(e.target===veil||e.target.closest('.mx'))closeSheet()});
addEventListener('keydown',e=>{if(veil.hidden)return;if(e.key==='Escape')closeSheet();
 if(e.key==='Tab'){const l=[...veil.querySelectorAll('a[href],button')],a=document.activeElement;if(e.shiftKey?a===l[0]:a===l[l.length-1]){e.preventDefault();(e.shiftKey?l[l.length-1]:l[0]).focus()}}});
// pull the top of the sheet down to close it
let y0=null;
veil.addEventListener('pointerdown',e=>{if(e.target.closest('.mtop')&&!e.target.closest('button')){y0=e.clientY;e.target.setPointerCapture&&e.target.setPointerCapture(e.pointerId)}});
veil.addEventListener('pointermove',e=>{if(y0!==null)$('msheet').style.transform=`translateY(${Math.max(0,e.clientY-y0)}px)`});
const drop=e=>{if(y0===null)return;const d=e.clientY-y0;y0=null;if(d>90)closeSheet();else $('msheet')&&($('msheet').style.transform='')};
veil.addEventListener('pointerup',drop);veil.addEventListener('pointercancel',drop);

// ---- cards and day buttons
$('mcards').addEventListener('click',e=>{if(e.target.closest('a'))return;const l=e.target.closest('.mc');if(!l||!e.target.closest('button'))return;const o=byKey.get(l.dataset.key);if(o!==sel)pick(o,'swipe');sheet(o)});
let swipe=0;
$('mcards').addEventListener('scroll',()=>{clearTimeout(swipe);swipe=setTimeout(()=>{
 if(Date.now()<mute||!cards.length)return;const u=$('mcards'),c=u.scrollLeft+u.clientWidth/2;
 const l=[...u.children].sort((a,b)=>Math.abs(a.offsetLeft+a.offsetWidth/2-c)-Math.abs(b.offsetLeft+b.offsetWidth/2-c))[0];
 const o=l&&byKey.get(l.dataset.key);if(o&&o!==sel){follow=false;paintLoc();pick(o,'swipe')}},130)},{passive:true});
$('mdays').addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;e.preventDefault();history.replaceState(null,'',a.getAttribute('href'));setDay(a.dataset.k);follow=false;paintLoc();fit(1)});
$('mfit').onclick=()=>{follow=false;paintLoc();fit(1)};
const setDay=k=>{
 day=days.find(d=>d.k.toLowerCase()===k)||null;sel=null;cards=day?inDay(day):me&&near?around(me.at,12):[];
 [...$('mdays').querySelectorAll('a')].forEach(a=>{const on=a.dataset.k===(day?k:'');on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current');if(on){const u=$('mdays');u.scrollLeft=a.offsetLeft-u.clientWidth/2+a.offsetWidth/2}});
 $('mfit').hidden=!day;
 drawCards();$('mcards').scrollLeft=0;drawPins();
};

// ---- opened and closed by index.html
const route=h=>{
 let r=h.replace(/^map-?/,''),info=false,o=null,k='';
 if(r.endsWith('-i')){info=true;r=r.slice(0,-2)}
 if(r.startsWith('p-'))o=byKey.get(r)||byId.get(r.slice(2));
 else{o=byKey.get(r)||null;k=o?o.d.k.toLowerCase():r}
 return {k,o:o&&o.at?o:null,info}};
const open=h=>{
 const {k,o,info}=route(h),same=shown&&(day?day.k.toLowerCase():'')===k;
 shown=true;
 if(!same||!$('mdays').querySelector('[aria-current]'))setDay(k);
 const late=!ready,move=()=>{map&&map.resize();if(o&&(late||o!==sel))pick(o,'link');else if(!same&&!o)fit()};
 ready?move():(todo=move,o&&(sel=o,cards=day?inDay(day):around(o.at,10),drawCards()));
 if(info&&o){if(sel!==o){sel=o;markCards()}openSheet(o)}else{pushed=false;hideSheet()}
 if(asked&&watch===null)startWatch();
};
const close=()=>{shown=false;pushed=false;hideSheet();stopWatch();paintLoc()};
document.addEventListener('visibilitychange',()=>{if(!shown||!asked)return;document.hidden?stopWatch():watch===null&&startWatch()});

const need=(tag,o)=>new Promise((ok,no)=>{const e=Object.assign(document.createElement(tag),o);e.onload=ok;e.onerror=no;document.head.append(e)});
let going=null;
const boot=()=>going=going||(async()=>{
 say('Loading the map',1);
 try{const r=await fetch('positions.json');POS=await r.json();(self.ADDED||[]).forEach(a=>{if(a.lat&&a.lng)POS[a.id]=[a.lat,a.lng]})}catch(e){going=null;say('The map didn\'t load. Check your connection and tap Map again.',1);throw e}
 collect();
 await need('link',{rel:'stylesheet',href:'lib/maplibre-gl.css'}).catch(()=>0);
 say('Tap a pin to see the place. White pins are extra ideas.');
})();
window.tripMap={open:async h=>{await boot();if(!/^#map(-|$)/.test(location.hash))return;open(location.hash.slice(1));
 if(!map&&!start.done){start.done=1;await need('script',{src:'lib/maplibre-gl.js'}).catch(()=>0);start()}},
 close,items,byKey};
}
