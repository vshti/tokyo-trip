// Places around, from the same street map the page already draws (OpenFreeMap, with OpenStreetMap data).
// Each map tile carries a list of named places. This reads that list and nothing else, so no other service is asked
// and nobody's position is sent. The data has a name and a kind for each place: no ratings, hours or photos.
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
  feats.forEach(([s,e])=>{let tags=[],geo=[],kind=0;
   fields(b,s,e,(t,v,s,e)=>{if(t===2)tags=list(b,s,e);else if(t===3)kind=v;else if(t===4)geo=list(b,s,e)});
   if(kind!==1||geo.length<3)return;
   const x=zig(geo[1])/size,y=zig(geo[2])/size,p={};
   if(x<0||y<0||x>=1||y>=1)return; // the edges repeat what the next tile has
   for(let i=0;i<tags.length;i+=2)p[keys[tags[i]]]=val(tags[i+1]);
   out.push([x,y,p])})});
 return out};
// ---- from a tile to places
const N=2**Z,tx=l=>(l+180)/360*N,ty=l=>{const r=l*Math.PI/180;return (1-Math.asinh(Math.tan(r))/Math.PI)/2*N};
const lng=x=>x/N*360-180,lat=y=>Math.atan(Math.sinh(Math.PI*(1-2*y/N)))*180/Math.PI;
const latin=s=>!!s&&!/[^\u0000-\u024f\u2010-\u203a]/.test(s);
const toPlace=(X,Y,[x,y,p])=>{
 const k=KIND[p.subclass]||KIND[p.class];if(!k||!p.name)return null;
 // The English name if the map has one, otherwise the name on the sign. Machine-made spellings are left out, because they are often wrong for Japanese.
 const en=p['name:en']||(latin(p.name)?p.name:''),n=en||p.name,at=[+lng(X+x).toFixed(5),+lat(Y+y).toFixed(5)];
 return {key:`n-${at[1]},${at[0]}`,near:1,extra:1,at,n,sign:en&&en!==p.name?p.name:'',type:k[0],kind:k[1],minor:k[2]||0,rank:p.rank||99}};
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
