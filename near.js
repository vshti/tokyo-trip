// Places around, from the same street map the page already draws (OpenFreeMap, with OpenStreetMap data).
// Each map tile carries a list of named places. This reads that list and nothing else, so no other service is asked
// and nobody's position is sent. The data has a name and a kind for each place. nearMore, further down, looks up the rest for one place when it is tapped.
window.nearPlaces=(()=>{
const SOURCE='https://tiles.openfreemap.org/planet',Z=14; // every place is in the zoom 14 tiles
// kind in the map data: [type on this site, words shown]. A third value of 1 is shown only when its type is picked at the top.
const KIND={
 restaurant:['food','Restaurant'],fast_food:['food','Quick food'],food_court:['food','Food court'],bar:['food','Bar'],pub:['food','Pub or izakaya'],biergarten:['food','Beer garden'],
 cafe:['cafe','Cafe'],coffee:['cafe','Coffee shop'],tea:['cafe','Tea shop'],bakery:['cafe','Bakery'],pastry:['cafe','Pastry shop'],confectionery:['cafe','Sweets shop'],chocolate:['cafe','Chocolate shop'],ice_cream:['cafe','Ice cream'],
 attraction:['sight','Sight'],viewpoint:['sight','Viewpoint'],museum:['sight','Museum'],gallery:['sight','Gallery'],arts_centre:['sight','Arts centre'],castle:['sight','Castle'],ruins:['sight','Ruins'],monument:['sight','Monument'],theatre:['sight','Theatre'],cinema:['sight','Cinema'],zoo:['sight','Zoo'],aquarium:['sight','Aquarium'],theme_park:['sight','Theme park'],planetarium:['sight','Planetarium'],
 shinto:['sight','Shrine'],buddhist:['sight','Temple'],christian:['sight','Church',1],place_of_worship:['sight','Place of worship',1],artwork:['sight','Public art',1],memorial:['sight','Memorial',1],
 park:['park','Park'],garden:['park','Garden'],nature_reserve:['park','Nature reserve'],
 anime:['anime','Anime shop'],
 mall:['shop','Shopping mall'],department_store:['shop','Department store'],marketplace:['shop','Market'],books:['shop','Bookshop'],gift:['shop','Gift shop'],toys:['shop','Toy shop'],games:['shop','Game shop'],video_games:['shop','Video game shop'],hobby:['shop','Hobby shop'],music:['shop','Music shop'],musical_instrument:['shop','Instrument shop'],stationery:['shop','Stationery shop'],antiques:['shop','Antiques'],second_hand:['shop','Second-hand shop'],variety_store:['shop','Variety shop'],camera:['shop','Camera shop'],electronics:['shop','Electronics shop'],craft:['shop','Craft shop'],pottery:['shop','Pottery shop'],
 clothes:['shop','Clothes shop',1],boutique:['shop','Boutique',1],shoes:['shop','Shoe shop',1],bag:['shop','Bag shop',1],jewelry:['shop','Jewellery shop',1],watches:['shop','Watch shop',1],cosmetics:['shop','Cosmetics shop',1],optician:['shop','Glasses shop',1],interior_decoration:['shop','Home shop',1],furniture:['shop','Furniture shop',1],sports:['shop','Sports shop',1],outdoor:['shop','Outdoor shop',1],general:['shop','General shop',1],
 convenience:['shop','Convenience store',1],supermarket:['shop','Supermarket',1],deli:['shop','Deli',1],chemist:['shop','Drugstore',1],alcohol:['shop','Drinks shop',1],wine:['shop','Wine shop',1]
};
// ---- reading a tile (Mapbox Vector Tile format, a kind of protobuf)
const text=new TextDecoder();
const fields=(b,i,end,f)=>{
 const num=()=>{let v=0,m=1,c;do{c=b[i++];v+=(c&127)*m;m*=128}while(c>127);return v};
 while(i<end){const k=num(),w=k&7,t=(k-w)/8;
  if(w===0)f(t,num());
  else if(w===2){const n=num();f(t,0,i,i+n);i+=n}
  else if(w===1||w===5)i+=w===1?8:4;
  else throw Error('Not a map tile')}
};
const list=(b,i,end)=>{const o=[];let v=0,m=1;for(;i<end;i++){v+=(b[i]&127)*m;if(b[i]>127)m*=128;else{o.push(v);v=0;m=1}}return o};
const zig=n=>n%2?-(n+1)/2:n/2;
const points=b=>{const out=[];
 fields(b,0,b.length,(t,_,s,e)=>{if(t!==3)return;
  const keys=[],vals=[],feats=[];let name='',size=4096;
  fields(b,s,e,(t,v,s,e)=>{if(t===1)name=text.decode(b.subarray(s,e));else if(t===2)feats.push([s,e]);else if(t===3)keys.push(text.decode(b.subarray(s,e)));else if(t===4)vals.push([s,e]);else if(t===5)size=v});
  if(name!=='poi')return;
  const val=i=>{const q=vals[i];if(!Array.isArray(q))return q;let r=null;fields(b,q[0],q[1],(t,v,s,e)=>{r=t===1?text.decode(b.subarray(s,e)):t===6?zig(v):v});return vals[i]=r};
  feats.forEach(([s,e])=>{let tags=[],geo=[],kind=0,id=0;
   fields(b,s,e,(t,v,s,e)=>{if(t===1)id=v;else if(t===2)tags=list(b,s,e);else if(t===3)kind=v;else if(t===4)geo=list(b,s,e)});
   if(kind!==1||geo.length<3)return;
   const x=zig(geo[1])/size,y=zig(geo[2])/size,p={};
   if(x<0||y<0||x>=1||y>=1)return; // the edges repeat what the next tile has
   for(let i=0;i<tags.length;i+=2)p[keys[tags[i]]]=val(tags[i+1]);
   out.push([x,y,p,id])})});
 return out};
// ---- from a tile to places
const N=2**Z,tx=l=>(l+180)/360*N,ty=l=>{const r=l*Math.PI/180;return (1-Math.asinh(Math.tan(r))/Math.PI)/2*N};
const lng=x=>x/N*360-180,lat=y=>Math.atan(Math.sinh(Math.PI*(1-2*y/N)))*180/Math.PI;
const latin=s=>!!s&&!/[^\u0000-\u024f\u2010-\u203a]/.test(s);
const toPlace=(X,Y,[x,y,p,id])=>{
 const k=KIND[p.subclass]||KIND[p.class];if(!k||!p.name)return null;
 // The English name if the map has one, otherwise the name on the sign. Machine-made spellings are left out, because they are often wrong for Japanese.
 const en=p['name:en']||(latin(p.name)?p.name:''),n=en||p.name,at=[+lng(X+x).toFixed(5),+lat(Y+y).toFixed(5)];
 return {key:`n-${at[1]},${at[0]}`,near:1,extra:1,at,n,sign:en&&en!==p.name?p.name:'',type:k[0],kind:k[1],minor:k[2]||0,rank:p.rank||99,raw:p.name,osm:id}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
let url=null;const tiles=new Map();
const address=()=>url=url||fetch(SOURCE).then(r=>{if(!r.ok)throw r.status;return r.json()}).then(j=>j.tiles[0]).catch(e=>{url=null;throw e});
const tile=(X,Y)=>{const k=X+'/'+Y;
 if(!tiles.has(k))tiles.set(k,address().then(u=>fetch(u.replace('{z}',Z).replace('{x}',X).replace('{y}',Y))).then(r=>r.status===404||r.status===204?null:r.ok?r.arrayBuffer():Promise.reject(r.status))
  .then(b=>{const seen=new Set(),same={}; // several places can share one spot, such as floors of a building
   return b?points(new Uint8Array(b)).map(q=>toPlace(X,Y,q)).filter(o=>o&&!seen.has(o.key+o.n)&&seen.add(o.key+o.n)).map(o=>(same[o.key]=(same[o.key]||0)+1,o.key+=same[o.key]>1?'~'+same[o.key]:'',o.name=o.n,o.n=esc(o.n),o.sign=esc(o.sign),o)):[]}).catch(e=>{tiles.delete(k);throw e}));
 return tiles.get(k)};
// All the named places between two corners. Never more than 12 tiles, which is more than a phone shows at the zoom this is used.
return async([w,s,e,n])=>{const x0=Math.floor(tx(w)),x1=Math.floor(tx(e)),y0=Math.floor(ty(n)),y1=Math.floor(ty(s)),q=[];
 if((x1-x0+1)*(y1-y0+1)>12)return [];
 for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)q.push(tile(x,y));
 return (await Promise.all(q)).flat()};
})();

// Hours, kind of food and so on for one place, asked for only when it is tapped. All free and without a key:
// - OpenStreetMap, through two public Overpass servers that welcome any project (see the wiki page "Overpass API"). The question names the place, never where the visitor is.
// - Wikidata, Wikipedia and Wikimedia Commons, for the few places that link to them.
// Each answer is kept until the page closes. Whatever is missing or fails is left out.
window.nearMore=(()=>{
const SERVERS=['https://ovp.dresel.systems/api-as/interpreter','https://overpass.private.coffee/api/interpreter'];
const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const getJson=async(u,ms=7000)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw r.status;return await r.json()}finally{clearTimeout(t)}};
// ---- what OpenStreetMap knows about it
const tagsOf=async o=>{
 const kind=['','node','way','rel'][o.osm%10]||'',id=Math.floor(o.osm/10),name=o.raw.replace(/[\\"]/g,'\\$&').replace(/[\n\r]/g,' ');
 const q=`[out:json][timeout:6];(${kind&&id?`${kind}(${id});`:''}nwr(around:25,${o.at[1]},${o.at[0]})["name"="${name}"];);out tags 4;`;
 let bad;
 for(const s of SERVERS)try{
  const j=await getJson(s+'?data='+encodeURIComponent(q)),l=(j.elements||[]).filter(e=>e.tags&&e.tags.name===o.raw);
  if(j.remark&&!l.length)throw j.remark;
  return (l.find(e=>e.id===id&&e.type.startsWith(kind))||l[0]||{tags:null}).tags;
 }catch(e){bad=e}
 throw bad};
// ---- opening hours. Reads the usual ways of writing them. Anything it isn't sure of is shown as it was written.
const D=['Mo','Tu','We','Th','Fr','Sa','Su'],DAY=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],LONG=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const clock=m=>{m%=1440;if(!m)return 'midnight';if(m===720)return 'noon';const h=Math.floor(m/60);return `${h%12||12}:${String(m%60).padStart(2,'0')} ${h<12?'AM':'PM'}`};
const span=([a,b,more])=>more?`from ${clock(a)}`:b-a>=1440?'24 hours':`${clock(a)} to ${clock(b)}`;
const spans=l=>l.length?l.map(span).join(', '):'closed';
const readHours=text=>{
 text=text.trim().replace(/[\u2010-\u2015\uff5e~]/g,'-').replace(/\s*-\s*/g,'-').replace(/\s*,\s*/g,',');
 if(text.includes('"'))return null; // someone's own remark: show it all as written
 const week=D.map(()=>null),nth=[];let holiday=null;
 // "Mo-Fr 10:00-12:00,Sa 10:00-14:00" is two rules, like the ones with a semicolon
 for(const rule of text.replace(/(\d\d:\d\d\+?|off|closed),(?=[A-Z][a-z]|PH)/g,'$1;').split(/\s*(?:;|\|\|)\s*/)){
  if(!rule)continue;
  if(rule==='24/7'){for(let i=0;i<7;i++)week[i]=[[0,1440]];continue}
  const m=rule.match(/^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su|PH|SH)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su)|\[-?\d(?:,-?\d)*\])?,?)*):?\s*(.*)$/);
  if(!m)return null;
  const what=m[2].trim();let times;
  if(/^(off|closed)$/i.test(what))times=[];
  else if(what==='24/7')times=[[0,1440]];
  else{times=[];for(const t of what.split(',')){const x=t.match(/^(\d{1,2}):(\d\d)(?:-(\d{1,2}):(\d\d)(\+?)|(\+))$/);if(!x)return null;
   const a=+x[1]*60+ +x[2];if(x[6]){times.push([a,1440,1]);continue}
   let b=+x[3]*60+ +x[4];if(b<=a)b+=1440;if(a>1440||b>a+1440)return null;times.push([a,b])}
   if(!times.length)return null;times.sort((a,b)=>a[0]-b[0])}
  const days=m[1].match(/(?:Mo|Tu|We|Th|Fr|Sa|Su|PH|SH)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su)|\[[^\]]*\])?/g);
  if(!days){for(let i=0;i<7;i++)week[i]=times;continue}
  for(const d of days){
   if(d==='PH'){holiday=times;continue}if(d==='SH')continue;
   const i=D.indexOf(d.slice(0,2)),n=d.match(/\[(.*)\]/);
   if(n){n[1].split(',').forEach(k=>nth.push([i,+k,times]));continue}
   const e=d.length>2?D.indexOf(d.slice(3)):i;for(let k=i;;k=(k+1)%7){week[k]=times;if(k===e)break}}
 }
 if(week.every(w=>!w))return null;
 return {week,nth,holiday}};
const DAYMS=864e5;
const dayTimes=(h,t)=>{const d=new Date(t),w=(d.getUTCDay()+6)%7,n=d.getUTCDate(),last=n+7>new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
 const x=h.nth.find(([i,k])=>i===w&&(k===Math.ceil(n/7)||k===-1&&last));return (x?x[2]:h.week[w])||[]};
// Open or closed at this moment on a clock in Japan
const openNow=(h,now=Date.now())=>{
 const j=now+324e5,mid=Math.floor(j/DAYMS)*DAYMS,m=(j-mid)/6e4,all=[];
 for(let k=-1;k<8;k++)dayTimes(h,mid+k*DAYMS).forEach(([a,b,more])=>{a+=k*1440;b+=k*1440;const p=all[all.length-1];p&&a<=p[1]&&!p[2]?(p[1]=Math.max(p[1],b),p[2]=more):all.push([a,b,more])});
 const x=all.find(([a,b])=>m>=a&&m<b);
 if(x)return [1,x[2]?'Open now':x[1]-m>1440*2?'Open 24 hours':`Open now, until ${clock(x[1])}`];
 const y=all.find(([a])=>a>m);
 if(!y)return [0,'Closed now'];
 const k=Math.floor(y[0]/1440);
 return [0,`Closed now, opens ${k?k===1?'tomorrow ':LONG[(new Date(mid+k*DAYMS).getUTCDay()+6)%7]+' ':''}at ${clock(y[0])}`]};
const hoursList=h=>{
 const g=[];h.week.forEach((w,i)=>{const t=spans(w||[]),p=g[g.length-1];p&&p[1]===t?p[0].push(i):g.push([[i],t])});
 const o=g.map(([d,t])=>[d.length===7?'Every day':d.length>2?`${DAY[d[0]]} to ${DAY[d[d.length-1]]}`:d.map(i=>DAY[i]).join(' and '),t]);
 h.nth.forEach(([i,k,t])=>o.push([`${k<0?'Last':['','1st','2nd','3rd','4th','5th'][k]||k} ${DAY[i]} of the month`,spans(t)]));
 if(h.holiday)o.push(['Public holidays',spans(h.holiday)]);
 return o};
// ---- words
const FOOD={coffee_shop:'coffee',beef_bowl:'beef bowls',burger:'burgers',barbecue:'grilled meat',noodle:'noodles',yakiniku:'yakiniku, grilled beef',yakitori:'yakitori, chicken skewers',yoshoku:'Japanese-style Western food',tonkatsu:'tonkatsu, pork cutlets',gyoza:'gyoza dumplings',donut:'doughnuts',steak_house:'steak',fried_food:'fried food',friture:'fried food',onigiri:'rice balls',okonomiyaki:'okonomiyaki, savoury pancakes',takoyaki:'takoyaki, octopus balls',kushikatsu:'fried skewers',kushiage:'fried skewers',shabu_shabu:'shabu-shabu hot pot',sukiyaki:'sukiyaki hot pot',hotpot:'hot pot',unagi:'eel',eel:'eel',udon:'udon noodles',soba:'soba noodles',yakisoba:'fried noodles',tuna:'tuna',fish:'fish',izakaya:'izakaya dishes',motsunabe:'offal hot pot',oden:'oden stew',kaiseki:'kaiseki, many small courses',donburi:'rice bowls',tiwan:'Taiwanese',tacos:'tacos',pasta:'pasta',sandwich:'sandwiches',pancake:'pancakes',crepe:'crepes',cake:'cake',dessert:'desserts',wagashi:'Japanese sweets',shaved_ice:'shaved ice',ice_cream:'ice cream',bubble_tea:'bubble tea',kebab:'kebabs',fries:'fries',juice:'juice',breakfast:'breakfast',regional:'','お好み焼き':'okonomiyaki, savoury pancakes','焼肉':'yakiniku, grilled beef','焼き鳥':'yakitori, chicken skewers','居酒屋':'izakaya dishes','洋食':'Japanese-style Western food'};
const PEOPLE=/^(japanese|chinese|french|italian|indian|thai|korean|vietnamese|american|mexican|spanish|greek|german|austrian|alsatian|turkish|nepalese|asian|western|mediterranean|hawaiian|okinawan|taiwanese|indonesian|malaysian|singaporean|russian|brazilian|peruvian|british|irish|european|african|ethiopian|moroccan|lebanese|persian|pakistani|sri_lankan|burmese|cantonese|sichuan|belgian|portuguese|swiss|hungarian)$/;
const food=v=>[...new Set(v.split(/[;,]/).map(x=>x.trim().toLowerCase()).map(x=>x in FOOD?FOOD[x]:PEOPLE.test(x)?x.split('_').map(w=>w[0].toUpperCase()+w.slice(1)).join(' '):x.replace(/_/g,' ')))].filter(x=>x&&x.length<40).slice(0,4).join('; ');
const cap=s=>s&&s[0].toUpperCase()+s.slice(1);
const webUrl=v=>{try{const u=new URL(/^https?:\/\//i.test(v)?v:'https://'+v);return /^https?:$/.test(u.protocol)&&u.hostname.includes('.')?u:null}catch(e){return null}};
const first=(t,...k)=>{for(const x of k)if(t[x])return String(t[x]).split(';')[0].trim();return ''};
const month=v=>{const m=/^(20\d\d)-(\d\d)/.exec(v||'');return m&&+m[2]>0&&+m[2]<13?['January','February','March','April','May','June','July','August','September','October','November','December'][m[2]-1]+' '+m[1]:''};
const facts=(o,t)=>{
 const l=[],add=(k,v)=>v&&l.push([k,v]),good=[];
 if(t.cuisine&&/food|cafe/.test(o.type))add('Food',esc(cap(food(t.cuisine))));
 const lv=first(t,'level'),fl=first(t,'addr:floor').toUpperCase();
 add('Floor',/^B?\d{1,2}F?$/.test(fl)?fl.replace(/F?$/,'F'):/^-?\d{1,2}$/.test(lv)&&lv!=='0'?(+lv<0?'B'+-lv:+lv+1)+'F':'');
 if(t.charge)add('Entry',esc(String(t.charge).slice(0,60)));else if(t.fee==='no'&&o.type==='sight')add('Entry','Free');
 if(t['payment:credit_cards']==='no'||t['payment:cards']==='no')good.push('no credit cards');
 if(t.reservation==='required')good.push('booking needed');
 if(/^(yes|only)$/.test(t['diet:vegetarian']))good.push('vegetarian food');
 if(t.smoking==='yes')good.push('smoking allowed');else if(t.smoking==='no')good.push('no smoking');
 if(t.wheelchair==='yes')good.push('step-free for wheelchairs');else if(t.wheelchair==='no')good.push('not wheelchair accessible');
 add('Good to know',cap(good.join(', ')));
 const w=webUrl(first(t,'website:en','contact:website:en','website','contact:website','url')),ig=first(t,'contact:instagram','instagram'),iu=ig&&webUrl(/instagram\.com/.test(ig)?ig:/^@?[\w.]+$/.test(ig)?'https://www.instagram.com/'+ig.replace('@','')+'/':'');
 const a=(u,s)=>`<a href="${esc(u)}" target="_blank" rel="noopener nofollow">${esc(s)}</a>`;
 if(w)add('Website',a(w.href,w.hostname.replace(/^www\./,'')));
 if(iu&&/(^|\.)instagram\.com$/.test(iu.hostname))add('Instagram',a(iu.href,'@'+iu.pathname.split('/')[1]));
 const ph=first(t,'phone','contact:phone');if(/^\+?[\d\s()-]{8,20}$/.test(ph))add('Phone',`<a href="tel:${ph.replace(/[^\d+]/g,'')}">${esc(ph)}</a>`);
 return l};
// ---- a photo and a line about it, for places with a Wikidata or Wikimedia link of their own
const plainText=h=>new DOMParser().parseFromString(String(h||''),'text/html').body.textContent.replace(/\s+/g,' ').trim();
const fileName=t=>{const v=String(t.wikimedia_commons||'');if(/^File:/i.test(v))return v.slice(5);
 const m=/^https?:\/\/commons\.wikimedia\.org\/wiki\/File:([^?#]+)/.exec(t.image||'')||/^File:(.+)/.exec(t.image||'');try{return m?decodeURIComponent(m[1]):''}catch(e){return ''}};
const photo=async f=>{
 const j=await getJson('https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=url%7Csize%7Cmime%7Cextmetadata&iiextmetadatafilter=Artist%7CLicenseShortName%7CLicenseUrl&iiurlwidth=960&format=json&origin=*&titles='+encodeURIComponent('File:'+f));
 const i=Object.values(j.query.pages)[0].imageinfo?.[0],m=i&&i.extmetadata||{},lic=plainText(m.LicenseShortName?.value);
 if(!i||!lic||!/^image\/(jpeg|png|webp)$/.test(i.mime))return null; // no licence named, no picture
 return {src:i.thumburl||i.url,w:i.thumbwidth||i.width,h:i.thumbheight||i.height,page:i.descriptionurl,by:plainText(m.Artist?.value).slice(0,80)||'Wikimedia Commons',lic,licUrl:webUrl(m.LicenseUrl?.value||'x')?.href||''}};
const wiki=async t=>{
 const out={},q=/^Q\d+$/.test(first(t,'wikidata'))?first(t,'wikidata'):'';let f=fileName(t),en=/^en:/.test(t.wikipedia||'')?t.wikipedia.slice(3):'';
 if(q)try{const e=(await getJson(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${q}&props=claims%7Cdescriptions%7Csitelinks&languages=en&sitefilter=enwiki&format=json&origin=*`)).entities[q];
  f=f||e.claims?.P18?.[0]?.mainsnak?.datavalue?.value||'';en=en||e.sitelinks?.enwiki?.title||'';out.about=e.descriptions?.en?.value||''}catch(e){}
 await Promise.all([f&&photo(f).then(p=>out.photo=p,()=>0),
  en&&getJson('https://en.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(en.replace(/ /g,'_'))).then(j=>{
   let x=String(j.extract||'').replace(/\s+/g,' ').trim();if(x.length>260){const c=x.slice(0,260),k=c.lastIndexOf('. ');x=k>60?c.slice(0,k+1):c.replace(/\s\S*$/,'')+' ...'}
   if(x&&j.type==='standard')out.text=x,out.page=j.content_urls?.mobile?.page||''},()=>0)]);
 return out};
const kept=new Map();
// step gets the details twice: once from OpenStreetMap, and again when a photo or text has come
const get=async(o,step)=>{
 const k=kept.get(o.key);if(k){step(k);return}
 const t=await tagsOf(o)||{},d={facts:facts(o,t),rows:[],raw:'',checked:'',say:''};
 const oh=t.opening_hours||'';if(oh){d.hours=readHours(oh);if(d.hours)d.rows=hoursList(d.hours).map(r=>r.map(esc));else d.raw=esc(oh.slice(0,200));d.checked=month(t['check_date:opening_hours']||t.check_date||t['survey:date'])}
 const say=t['name:ja_rm']||t['name:ja-Latn']||t['name:ja_latin']||'';if(say&&say!==o.name&&say.length<80)d.say=esc(say);
 const more=t.wikidata||t.wikipedia||fileName(t);
 d.wait=!!more;if(!more)kept.set(o.key,d);step(d);
 if(more){const w=await wiki(t);d.wait=false;
  if(w.photo)d.photo=w.photo;if(w.text){d.about=esc(w.text);d.page=webUrl(w.page||'x')?.href||''}else if(w.about)d.about=esc(cap(w.about))+'.';
  kept.set(o.key,d);step(d)}};
return {get,readHours,openNow,hoursList,food,facts,esc};
})();
