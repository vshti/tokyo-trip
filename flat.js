// A plain picture map for browsers without WebGL (an iPhone in Lockdown Mode, some old phones).
// map.js loads this only when the usual map can't start. It answers the same calls as that map, drawn with Leaflet.
window.flatMap=(el,{center,zoom,minZoom,maxZoom})=>{
 el.innerHTML='';el.className='flat';
 // The usual map counts zoom from bigger tiles, so its numbers are one lower
 const Z=1,ll=a=>[a[1],a[0]],xy=p=>[p.lng,p.lat];
 const m=L.map(el,{center:ll(center),zoom:zoom+Z,minZoom:minZoom+Z,maxZoom:19,zoomControl:false,attributionControl:false});
 L.control.attribution({position:'topleft',prefix:false}).addTo(m);
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>'}).addTo(m);
 const src={},paint={},on={},g=L.layerGroup().addTo(m);let seen=[],groups=[];
 const feats=id=>{const d=src[id];return !d?[]:d.type==='FeatureCollection'?d.features:[d]};
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const dot=(at,size,bg,t,name,cls='')=>L.marker(ll(at),{interactive:false,keyboard:false,zIndexOffset:cls==='sel'?1000:0,icon:L.divIcon({className:'fp '+cls,iconSize:[size,size],html:`<i style="background:${bg}">${esc(t)}</i>${name?`<b>${esc(name)}</b>`:''}`})}).addTo(g);
 // pins closer than this many pixels share one circle
 const cluster=(l,z)=>{const out=[];l.forEach(f=>{const p=m.project(ll(f.geometry.coordinates),z+Z),near=z<16&&out.find(c=>Math.hypot(c.p.x-p.x,c.p.y-p.y)<34);near?near.l.push(f):out.push({p,l:[f]})});return out};
 const label=l=>{const q=l.map(f=>f.properties);if(!q[0].dm)return l.length;const n=q.map(p=>p.lo),lo=Math.min(...n),hi=Math.max(...n),one=q.reduce((a,p)=>a+p.one,0);return lo===hi?lo:one===hi-lo+1?lo+'–'+hi:lo+'+'};
 const draw=()=>{
  g.clearLayers();seen=[];groups=[];
  feats('acc').forEach(f=>L.polygon(f.geometry.coordinates[0].map(ll),{stroke:false,fillColor:'#1769e0',fillOpacity:.16,interactive:false}).addTo(g));
  feats('line').forEach(f=>{const c=f.geometry.coordinates.map(ll);[['#14161a',7],[paint['line/line-color'],4]].forEach(([color,weight])=>L.polyline(c,{color,weight,interactive:false}).addTo(g))});
  const z=api.getZoom(),names=z>=14,chosen=feats('sel')[0];
  cluster(feats('pins'),z).forEach(c=>{
   if(c.l.length<2){const f=c.l[0],p=f.properties,at=f.geometry.coordinates;dot(at,p.dm?(p.x?28:34):p.x?18:34,p.c,p.t,names&&p.dm&&!(chosen&&chosen.properties.n===p.n)?p.n:'');seen.push({layer:{id:p.x&&!p.dm?'extra':'pin'},geometry:f.geometry,properties:p});return}
   const at=[0,1].map(i=>c.l.reduce((a,f)=>a+f.geometry.coordinates[i],0)/c.l.length),geometry={type:'Point',coordinates:at};
   dot(at,c.l.length<10?40:c.l.length<30?46:54,c.l[0].properties.dm?paint['group/circle-color']:'#14161a',label(c.l),'',c.l[0].properties.dm?'':'many');
   seen.push({layer:{id:'group'},geometry,properties:{cluster_id:groups.push(c.l)-1}})});
  feats('me').forEach(f=>dot(f.geometry.coordinates,22,'#1769e0','','','me'));
  if(chosen){dot(chosen.geometry.coordinates,48,chosen.properties.c,chosen.properties.t,chosen.properties.n,'sel');seen.push({layer:{id:'sel'},geometry:chosen.geometry,properties:chosen.properties})}
 };
 let due=0;const soon=()=>{if(!due)due=requestAnimationFrame(()=>{due=0;draw()})};
 const fire=(k,e)=>(on[k]||[]).slice().forEach(f=>f(e));
 const nothing={disableRotation(){}};
 const api={
  touchZoomRotate:nothing,keyboard:nothing,addControl(){},hasImage:()=>true,addImage(){},addLayer(){},
  on(k,f){(on[k]=on[k]||[]).push(f)},once(k,f){const h=e=>{on[k]=on[k].filter(x=>x!==h);f(e)};api.on(k,h)},
  addSource(id,o){src[id]=o.data},setPaintProperty(id,k,v){paint[id+'/'+k]=v;soon()},
  getSource:id=>({setData(d){src[id]=d;soon()},getClusterLeaves:async i=>groups[i]||[],getClusterExpansionZoom:async i=>{const l=groups[i]||[];let z=api.getZoom();while(z<16&&cluster(l,z).length<2)z++;return z}}),
  getZoom:()=>m.getZoom()-Z,resize(){m.invalidateSize({pan:false})},
  project:a=>m.latLngToContainerPoint(ll(a)),
  easeTo({center,zoom,padding:p,duration}){const z=Math.min(19,Math.round((zoom===undefined?api.getZoom():zoom)+Z)),o=p?[(p.left-p.right)/2,(p.top-p.bottom)/2]:[0,0];m.setView(m.unproject(m.project(ll(center),z).subtract(o),z),z,{animate:!!duration})},
  fitBounds([a,b],{padding:p,maxZoom,duration}){m.fitBounds([ll(a),ll(b)],{paddingTopLeft:[p.left,p.top],paddingBottomRight:[p.right,p.bottom],maxZoom:Math.round(maxZoom+Z),animate:!!duration})},
  queryRenderedFeatures([a,b]){const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;return seen.filter(f=>{const q=api.project(f.geometry.coordinates);return Math.hypot(q.x-x,q.y-y)<30})}
 };
 m.on('zoomend',soon);m.on('dragstart',()=>fire('dragstart'));m.on('click',e=>fire('click',{point:e.containerPoint}));
 setTimeout(()=>{fire('load');fire('idle')});
 return api};
