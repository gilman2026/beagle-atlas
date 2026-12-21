"use strict";

const $ = id => document.getElementById(id);
const make = (tag, text, cls) => {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (cls) el.className = cls;
  return el;
};
const button = (text, cls, action) => {
  const el = make("button", text, cls);
  el.onclick = action;
  return el;
};
const latLng = ([lng,lat]) => [lat,lng];
const dateFormat = new Intl.DateTimeFormat("en-GB", {day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
const format = d => dateFormat.format(d*86400000);
const range = $("range");
let chapter = null, entries = world, legs = [], index = 0, playing = null, currentArt;
const map = L.map("map", {
  zoomControl:false, minZoom:0, maxZoom:22, zoomSnap:0.1, wheelPxPerZoomLevel:90,
  maxBounds:[[-85,-180],[85,180]], maxBoundsViscosity:1, preferCanvas:true
});
map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
map.attributionControl.addAttribution("Natural Earth");
const base = L.layerGroup().addTo(map);
const paths = L.layerGroup().addTo(map);
const pins = L.layerGroup().addTo(map);
const labels = L.layerGroup().addTo(map);
const travel = L.layerGroup().addTo(map);
const service = "https://server.arcgisonline.com/ArcGIS/rest/services/";
const chartUrl=service+"World_Topo_Map/MapServer/tile/{z}/{y}/{x}";
const satelliteUrl=service+"World_Imagery/MapServer/tile/{z}/{y}/{x}";
const esriCredit='Powered by <a href="https://www.esri.com/">Esri</a> · <button type="button" aria-haspopup="dialog">Map credits</button>';
map.attributionControl.getContainer().addEventListener("click",event=>{
  if(event.target.closest("button"))openDialog("map-credits");
});
const topo = L.tileLayer(chartUrl, {
  maxNativeZoom:18,maxZoom:22,noWrap:true,updateWhenZooming:false,updateWhenIdle:true,className:"topography",
  attribution:esriCredit
});
const satellite = L.tileLayer(satelliteUrl, {
  maxNativeZoom:19,maxZoom:22,noWrap:true,updateWhenZooming:false,updateWhenIdle:true,
  attribution:esriCredit
});
let layer = "chart", activeTiles, baseDetail;
// A single low-resolution mosaic bridges the two detailed views. Loading
// every intermediate tile grid would compete with the arrival tiles.
const flightTiles=L.layerGroup().addTo(map);
map.createPane("overview").style.zIndex=175;
function prepareOverview(center,zoom){
  clearOverview();
  if(!activeTiles)return;
  const bounds=L.latLngBounds([map.getCenter(),center]);
  const z=Math.max(0,Math.floor(Math.min(map.getZoom(),zoom,map.getBoundsZoom(bounds))-1));
  const size=map.getSize().divideBy(2);
  const first=map.project(bounds.getNorthWest(),z).subtract(size).divideBy(256).floor();
  const last=map.project(bounds.getSouthEast(),z).add(size).divideBy(256).floor();
  for(let x=Math.max(0,first.x);x<=Math.min(last.x,2**z-1);x++){
    for(let y=Math.max(0,first.y);y<=Math.min(last.y,2**z-1);y++){
      const url=L.Util.template(activeTiles===topo?chartUrl:satelliteUrl,{x,y,z});
      const nw=map.unproject([256*x,256*y],z),se=map.unproject([256*(x+1),256*(y+1)],z);
      L.imageOverlay(url,[nw,se],{pane:"overview",className:activeTiles===topo?"topography":""}).addTo(flightTiles);
    }
  }
}
let clearTimer;
function afterFade(){
  clearTimeout(clearTimer);
  clearTimer=setTimeout(clearOverview,250);
}
map.on("moveend",()=>{
  if(!flightTiles.getLayers().length)return;
  if(activeTiles?.isLoading())activeTiles.once("load",afterFade);
  else afterFade();
});
function clearOverview(){
  clearTimeout(clearTimer);
  topo.off("load",afterFade);
  satellite.off("load",afterFade);
  flightTiles.clearLayers();
}
map.createPane("paper");
map.getPane("paper").style.zIndex = 150;
map.getPane("paper").style.pointerEvents = "none";
const paper = L.canvas({pane:"paper",padding:.5});
// Leaflet scales the old, viewport-sized canvas during a flight. Keep a whole
// world beneath it so newly exposed sea and land don't flash empty between tiles.
function worldBackdrop(){
  const canvas=make("canvas");
  canvas.width=canvas.height=2048;
  const ink=canvas.getContext("2d");
  ink.fillStyle="#ebe4c9";
  for(const ring of coastlines.coast){
    ink.beginPath();
    for(const p of ring){
      const {x,y}=map.project(latLng(p),3);
      ink.lineTo(x,y);
    }
    ink.fill();
  }
  return canvas.toDataURL();
}
L.imageOverlay(worldBackdrop(),[[-85.051129,-180],[85.051129,180]],{pane:"paper",interactive:false,zIndex:0}).addTo(map);
function renderBase() {
  const zoom = map.getZoom();
  const detail = zoom >= 4;
  if (detail !== baseDetail) {
    baseDetail = detail;
    base.clearLayers();
    const coast = detail ? coastlines.coast : coastlines.world;
    L.polygon(coast.map(ring => [ring.map(latLng)]), {
      fillColor:"#ebe4c9",fillOpacity:1,color:"#91a68f",weight:.9,interactive:false,renderer:paper
    }).addTo(base);
    if (detail) L.polygon(coastlines.fuego.map(ring => [ring.map(latLng)]),{
      fillColor:"#ebe4c9",fillOpacity:1,color:"#91a68f",weight:.7,interactive:false,renderer:paper
    }).addTo(base);
    const lines = [];
    for (let x=-180;x<=180;x+=30) lines.push([[-85,x],[85,x]]);
    for (let y=-80;y<=80;y+=20) lines.push([[y,-180],[y,180]]);
    L.polyline(lines,{renderer:paper,interactive:false,color:"#52766b",opacity:.22,weight:.8,dashArray:"2 4"}).addTo(base);
  }
  const wanted = layer === "satellite" ? satellite : zoom >= 4.5 ? topo : null;
  if (wanted !== activeTiles) {
    clearOverview();
    if (activeTiles) map.removeLayer(activeTiles);
    activeTiles = wanted;
    $("notice").hidden = true;
    if (wanted) wanted.addTo(map);
  }
  labels.clearLayers();
  if (zoom < 3.8 && layer === "chart") {
    for (const [name,lon,lat] of [["Pacific",-144,12],["Atlantic",-49,33],["Indian",77,-4]]) {
      L.marker([lat,lon],{interactive:false,keyboard:false,icon:L.divIcon({className:"ocean",html:name,iconSize:[65,15]})}).addTo(labels);
    }
    if (zoom>=1.6) for(const [name,lon,lat] of [["NORTH AMERICA",-106,50],["SOUTH AMERICA",-60,-10],["AFRICA",19,8],["ASIA",90,48],["AUSTRALIA",134,-24]]) {
      L.marker([lat,lon],{interactive:false,keyboard:false,icon:L.divIcon({className:"continent",html:name,iconSize:[110,14]})}).addTo(labels);
    }
  }
  $("zoom-out").disabled = zoom <= map.getMinZoom()+.01;
  $("zoom-in").disabled = zoom >= map.getMaxZoom()-.01;
  $("detail-note").hidden=zoom <= (layer==="satellite" ? 19 : 18);
}
for (const tiles of [topo,satellite]) {
  tiles.on("loading", () => { tiles.failed = false; });
  tiles.on("tileerror", () => { tiles.failed = true; });
  tiles.on("load", () => {
    if (tiles !== activeTiles) return;
    $("notice").hidden = !tiles.failed;
    $("notice").textContent = "Some tiles unavailable · showing the offline chart beneath.";
  });
}
for (const el of document.querySelectorAll("[data-layer]")) el.onclick = () => {
  layer = el.dataset.layer;
  for (const other of document.querySelectorAll("[data-layer]")) other.setAttribute("aria-pressed",String(other===el));
  $("map").classList.toggle("satellite",layer==="satellite");
  renderBase();
};
function fit() {
  if (!chapter || chapter.number === 0) {
    map.fitBounds([[-61,-180],[65,180]],{animate:false,padding:[18,48]});
  } else if ([1,16].includes(chapter.number)) {
    map.setView(latLng(entries[index].point),10,{animate:false});
  } else {
    const points = legs.flatMap(leg => leg.points).map(latLng);
    map.fitBounds(points,{paddingTopLeft:[45,88],paddingBottomRight:[62,65],maxZoom:12,animate:false});
  }
}
function sizeMap() {
  map.invalidateSize({pan:false});
  const {x,y}=map.getSize();
  map.setMinZoom(Math.max(0,Math.floor(Math.log2(Math.min(x,y)/256)*10)/10));
}
map.on("zoomend",renderBase);
$("zoom-in").onclick = () => map.zoomIn();
$("zoom-out").onclick = () => map.zoomOut();
$("fit").onclick = fit;
new ResizeObserver(sizeMap).observe($("map"));

const directions=L.layerGroup().addTo(map);
const endpoints=L.layerGroup().addTo(map);
let tracks=[],focus=-1,solo=false;
// Leaflet clips polylines to the old viewport during flyTo. Project the full
// routes once, then draw the visible parts at the current camera scale.
const routeCanvas=make("canvas");
routeCanvas.style.pointerEvents="none";
map.getPane("overlayPane").append(routeCanvas);
const pen=routeCanvas.getContext("2d");
function paintRoutes(){
  const {x:w,y:h}=map.getSize(),ratio=Math.min(devicePixelRatio,2);
  if(routeCanvas.width!==Math.round(w*ratio)||routeCanvas.height!==Math.round(h*ratio)){
    routeCanvas.width=Math.round(w*ratio);
    routeCanvas.height=Math.round(h*ratio);
    routeCanvas.style.width=`${w}px`;
    routeCanvas.style.height=`${h}px`;
  }
  const offset=map.containerPointToLayerPoint([0,0]);
  L.DomUtil.setPosition(routeCanvas,offset);
  const origin=map.getPixelOrigin().add(offset),scale=map.getZoomScale(map.getZoom(),0);
  pen.setTransform(ratio,0,0,ratio,0,0);
  pen.clearRect(0,0,w,h);
  pen.lineCap=pen.lineJoin="round";
  for(const active of [false,true]){
    const visible=tracks.filter(t=>t.active===active&&(!solo||active));
    for(const outline of [true,false]){
      pen.globalAlpha=active ? 1 : chapter ? .7 : .42;
      pen.lineWidth=outline?(active?7:3.5):(active?3.8:2);
      pen.setLineDash(outline?[]:[3,6]);
      for(const {projected,color} of visible){
        pen.strokeStyle=outline?"#fff8de":color;
        pen.beginPath();
        for(const {points,bounds} of projected){
          if(bounds.max.x*scale<origin.x-5||bounds.min.x*scale>origin.x+w+5||
             bounds.max.y*scale<origin.y-5||bounds.min.y*scale>origin.y+h+5)continue;
          let drawing=false;
          for(let i=1;i<points.length;i++){
            const a=points[i-1],b=points[i];
            const x=a.x*scale-origin.x,y=a.y*scale-origin.y,u=b.x*scale-origin.x,v=b.y*scale-origin.y;
            if(Math.max(x,u)<-5||Math.min(x,u)>w+5||Math.max(y,v)<-5||Math.min(y,v)>h+5){
              drawing=false;
              continue;
            }
            if(!drawing)pen.moveTo(x,y);
            pen.lineTo(u,v);
            drawing=true;
          }
        }
        pen.stroke();
      }
    }
  }
}
map.on("move resize",paintRoutes);
map.on("zoomstart",()=>directions.clearLayers());
function drawPath(points,land=false,order=-1,destination) {
  if (points.length<2) return;
  points=points.map(([x,y])=>[x < -180 ? x+360 : x,y]);
  const segments = [[latLng(points[0])]];
  for (let i=1;i<points.length;i++) {
    const [a,b] = points[i-1], [x,y] = points[i];
    if (Math.abs(x-a)>180) {
      const edge = a < 0 ? -180 : 180;
      const at = b + (y-b)*(edge-a)/(x+edge*2-a);
      segments.at(-1).push([at,edge]);
      segments.push([[at,-edge]]);
    }
    segments.at(-1).push([y,x]);
  }
  const projected=segments.map(segment=>{
    const points=segment.map(p=>map.project(p,0));
    return {points,bounds:L.bounds(points)};
  });
  const track={segments,projected,order,color:land?"#006e63":"#ac472a",land};
  tracks.push(track);
  if(destination){
    const hit=L.polyline(segments,{weight:18,opacity:0,smoothFactor:0,bubblingMouseEvents:false})
      .on("click",()=>{
        if(solo&&!track.active)return;
        const target=chapter?destination:stageFor.get(destination);
        stepTo(entries.indexOf(target));
        if(!chapter&&target!==destination)revealVisit(destination);
      }).addTo(paths);
    if(destination.id.endsWith("-rejoin")||destination.id==="river-home")hit.bringToBack();
    track.hit=hit;
  }
}
function highlight(order,refresh=false) {
  if(order===focus&&!refresh)return;
  focus=order;
  for(const track of tracks){
    track.active=track.order===focus;
    if(track.hit)track.hit.options.interactive=!solo||track.active;
  }
  paintRoutes();
  endpoints.clearLayers();
  if(!chapter&&focus>0){
    for(const [prefix,stop,direction] of [["From",world[focus-1],"top"],["To",world[focus],"bottom"]]){
      const name=(stop.label||stop.name).split(" · ")[0];
      L.tooltip({direction,offset:[0,direction==="top"?-16:19],className:"route-end",opacity:1})
        .setLatLng(latLng(stop.point)).setContent(`${prefix} ${name}`).addTo(endpoints);
    }
  }
  showDirections();
}
function activeBounds(){
  return L.latLngBounds(tracks.filter(t=>t.active).flatMap(t=>t.segments.flat()));
}
$("solo").onclick=()=>{
  solo=!solo;
  $("solo").setAttribute("aria-pressed",String(solo));
  highlight(focus,true);
  if(solo){
    pause();
    const bounds=activeBounds();
    if(bounds.isValid())flyToBounds(bounds,12);
  }
};
function showDirections(){
  directions.clearLayers();
  const size=map.getSize(), placed=[];
  const bounds=L.bounds([12,12],[size.x-12,size.y-12]);
  const ordered=[...tracks].sort((a,b)=>Number(b.active)-Number(a.active));
  for(const {segments,order,color,active} of ordered){
    if(solo&&!active)continue;
    if(chapter?.number===8 && (order===legs.length-1)!==(focus===legs.length-1))continue;
    for(const segment of segments){
      let remaining=active?40:75;
      let prev=map.latLngToContainerPoint(segment[0]);
      for(const coord of segment.slice(1)){
        const next=map.latLngToContainerPoint(coord);
        const clipped=L.LineUtil.clipSegment(prev,next,bounds);
        prev=next;
        if(!clipped)continue;
        const [a,b]=clipped,length=a.distanceTo(b);
        if(!length)continue;
        const dir=b.subtract(a).divideBy(length);
        for(;remaining<=length;remaining+=active?100:155){
          const p=a.add(dir.multiplyBy(remaining));
          if(placed.some(q=>p.distanceTo(q)<(active?70:105)))continue;
          placed.push(p);
          const angle=Math.atan2(dir.y,dir.x);
          const html=`<svg width="18" height="18" viewBox="0 0 18 18" style="transform:rotate(${angle}rad)"><path d="M2 2L17 9L2 16L6 9Z" fill="${color}" stroke="#fff9eb" stroke-width="1.5"/></svg>`;
          L.marker(map.containerPointToLatLng(p),{interactive:false,keyboard:false,pane:"overlayPane",icon:L.divIcon({className:"direction",html,iconSize:[18,18]})}).addTo(directions);
        }
        remaining-=length;
      }
    }
  }
}
map.on("moveend",showDirections);
function drawMap() {
  tracks=[];
  focus=-1;
  directions.clearLayers();
  endpoints.clearLayers();
  pins.clearLayers();
  paths.clearLayers();
  paintRoutes();
  if (!chapter) {
    worldRoutes.forEach(({points,arrival})=>drawPath(points,false,arrival));
    for (const c of chapters) for (const leg of legsFor(c)) if (leg.land && c.number !== 11) {
      const target=stageFor.has(leg.stop)?leg.stop:leg.from;
      const stage=world.indexOf(stageFor.get(target));
      const next=world[stage+1];
      const continues=next&&(ashore.has(next.id)||boatStops.has(next.id))&&c.entries.includes(next);
      const returning=world[stage].id==="wulaia"&&leg.stop!==world[stage];
      drawPath(leg.points,true,continues||returning?stage+1:stage,target);
    }
  } else {
    legs.forEach((leg,i)=>drawPath(leg.points,leg.land,i,leg.land?leg.stop:null));
  }
  const keyed = new Map();
  entries.forEach((stop,i) => {
    if (!stop.point) return;
    const key=stop.point.join(",");
    if (!keyed.has(key)) keyed.set(key,[]);
    keyed.get(key).push(i);
  });
  for (const group of keyed.values()) {
    const first = entries[group[0]];
    const name = first.name+(group.length>1 ? " · repeat visits" : "");
    const classes = ["route-pin",ashore.has(first.id)||boatStops.has(first.id)||chapter?.number===8?"land":"",first.accuracy==="approx"?"estimate":""];
    const marker = L.marker(latLng(first.point),{
      title:name,alt:name,icon:L.divIcon({className:classes.join(" "),html:"<i></i>",iconSize:[24,24]})
    }).addTo(pins);
    marker.getElement().setAttribute("aria-label",name);
    marker.on("click",() => {
      if(!group.includes(index)){stepTo(group[0]);return;}
      pause();
      const more=$("learn");
      more.open=true;
      more.scrollIntoView({block:"nearest"});
    });
    marker.on("dblclick",event=>map.setZoomAround(event.latlng,map.getZoom()+1));
    marker.getElement().onkeydown=e=>{
      if(e.key==="Enter"||e.key===" ") {e.preventDefault();marker.fire("click");}
    };
    const show = chapter && entries.length <= 9 && chapter.number!==1;
    marker.bindTooltip(first.label || first.name,show ? {permanent:true,direction:group[0]%2?"bottom":"top",className:"landmark",offset:[0,group[0]%2?6:-6]} : {});
  }
  document.querySelector(".key").hidden = !!chapter && !legs.length;
  const keys = document.querySelectorAll(".key span");
  keys[0].hidden = !!chapter && !legs.some(l=>!l.land);
  keys[1].hidden = !!chapter && !legs.some(l=>l.land);
  keys[1].textContent = chapter?.number===11 ? "Survivors’ route · approximate" : "Darwin ashore & in boats";
}

const boatStops=new Set(["cutfinger","murray","wulaia","glacier","stewart","wulaia-return","ponsonby","castro","keel","guanaco","swim","basalt","last-hill","western"]);
const brig = '<svg viewBox="0 0 48 48"><use href="#brig"/></svg>';
const rowboat = '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 16Q16 19 29 16L25 22H7Z" fill="currentColor"/><path d="M5 26Q9 24 13 26T21 26T29 26M9 9L22 21M20 9L8 21"/><circle cx="15" cy="9" r="2" fill="currentColor"/><path d="M15 11V17"/></svg>';
const walker = '<svg viewBox="0 0 30 30" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" fill="none"><circle cx="17" cy="5" r="2" fill="currentColor"/><path d="M9 16L12 11L17 9L15 17L20 21L21 27M15 17L12 23L7 26M17 10L20 15L25 14M25 12L23 27"/></svg>';
function traveler(point,person,base=false,boatTrip=false) {
  const boats = person && (boatTrip||boatStops.has(entries[index].id)||chapter?.number===8 || (chapter?.number===4 && index>=entries.indexOf(stops.get("goree"))));
  const title = base ? "Beagle at anchor" : boats ? "Small boats" : person ? "Excursion" : "HMS Beagle";
  return L.marker(latLng(point),{interactive:false,keyboard:false,zIndexOffset:900,
    icon:L.divIcon({className:"traveler"+(person?" person":"")+(base?" base":""),html:boats?rowboat:person?walker:brig,iconSize:base?[28,28]:[35,35]}),
    title
  }).addTo(travel);
}
function follow(point) {
  const loc = latLng(point), p = map.latLngToContainerPoint(loc), {x,y} = map.getSize();
  if (p.x<28 || p.x>x-38 || p.y<68 || p.y>y-50) map.panTo(loc,{animate:false});
}
const art = new Map(plates.map(p => [p[0],p]));
function riverChart(){
  const x=p=>100+(p[0]+71.84)*395;
  const y=p=>448-(p[1]+50.22)*1100;
  const line=river.map(p=>`${x(p)},${y(p)}`).join(" ");
  const sites=chapters[8].entries.slice(0,-1).map((stop,i)=>{
    const px=x(stop.point),py=y(stop.point);
    const ly=[415,555,165,500,230,570,300][i];
    const anchor=i<2?"end":i>4?"start":"middle";
    return `<path d="M${px} ${py}V${ly}" stroke="#ac472a" stroke-dasharray="4 4"/>
      <circle cx="${px}" cy="${py}" r="8" fill="#ac472a" stroke="#fff9eb" stroke-width="3"/>
      <text x="${px}" y="${ly+(ly<py?-45:30)}" text-anchor="${anchor}" font-size="25">${i+1} · ${i===0?"Beagle anchorage":stop.name}</text>
      <text x="${px}" y="${ly+(ly<py?-18:57)}" text-anchor="${anchor}" font-size="19" font-style="italic">${stop.date}</text>`;
  }).join("");
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="740" viewBox="0 0 1600 740" fill="#103e3e" font-family="Georgia,serif">
    <rect width="1600" height="740" fill="#f9f1dd"/><rect x="24" y="24" width="1552" height="692" fill="none" stroke="#af9062" stroke-width="2"/>
    <text x="72" y="92" font-size="48">Río Santa Cruz</text><text x="1520" y="86" text-anchor="end" font-size="24">← Upstream · 18 April – 4 May 1834</text>
    <polyline points="${line}" fill="none" stroke="#247d80" stroke-width="9" stroke-linejoin="round"/>${sites}
    <text x="72" y="677" font-size="20">Modern reconstruction · generalized bends, not surveyed camps</text>
    <text x="1520" y="677" text-anchor="end" font-size="24">Return to the ship · 8 May →</text></svg>`;
  return "data:image/svg+xml,"+encodeURIComponent(svg);
}
const readerChart=riverChart();
const imagePath = id => {
  if(id==="river-guide")return readerChart;
  if(id.endsWith("-chart"))return `assets/${id}.svg`;
  const extension={harbor:"png",plymouth:"jpeg"}[id] || "jpg";
  return `assets/${/^\d+$/.test(id)?"plate-":""}${id}.${extension}`;
};
// One-based PDF pages, including covers. The printed page numbers omit plates.
const surveyPages={"04":84,"05":91,"06":167,"09":245,10:287,11:357,12:366,16:390,17:401,18:406,19:409,20:418,22:468,23:563,24:576,25:586,26:639,28:4,29:5};
const fossilPages={"fossil-a":237,"fossil-b":241,"fossil-c":253};
const sourceUrls = {
  magellan:"https://archive.org/details/dr_the-strait-of-magalhaens-commonly-called-magellan--surveyed-by-the-officer-11940000",
  "river-guide":riverSource[1],
  beagle:"https://commons.wikimedia.org/wiki/File:HMS_Beagle_in_Straits_of_Magellan.jpg",
  martens:"https://commons.wikimedia.org/wiki/File:Fuegian_BeagleVoyage.jpg",
  finches:"https://commons.wikimedia.org/wiki/File:Darwin%27s_finches_by_Gould.jpg",
  wreck:"https://archive.org/details/diaryofwreckofh00roth/page/n7/mode/2up"
};
function artSource(id,commons){
  if(commons)return `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(commons)}`;
  if(id.endsWith("-chart"))return "https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-land/";
  if(surveyPages[id])return `https://archive.org/details/narrativeofsurve02fitz/page/n${surveyPages[id]-1}/mode/1up`;
  if(fossilPages[id])return `https://archive.org/details/NHM_UK_L_3967751001/page/n${fossilPages[id]-1}/mode/1up`;
  if(!sourceUrls[id])throw Error(`Missing source for ${id}`);
  return sourceUrls[id];
}
const albums=new Map();
for(const [ids,images] of [
  ["devonport","plymouthview devonport ply plymouth"],["tenerife","tfe canaries"],["praia cape-verde-return","praia"],
  ["st-pauls","rocks 04"],["bahia bahia-return","05"],["rio rio-rejoin sossego","rio"],
  ["montevideo plata-return plata-south plata-final uruguay","harbor montevideo"],
  ["bahia-blanca blanca-ride","white fossil-c bahia-blanca-chart"],["punta-alta","fossil-b fossil-c fossil-a white bahia-blanca-chart"],
  ["buenos buenos-port","buenos"],["rio-negro colorado","patagones rio-negro-chart"],
  ["wigwam wigwam-rejoin kater","kater hermite magellan 28"],["cape-horn false-horn wollaston","hermite magellan 28"],
  ["goree cutfinger burned-forest neutral-camp murray pebble-camp boulder-camp ponsonby goree-return","boats nav magellan 28"],
  ["wulaia wulaia-nearby wulaia-return wulaia-1834","09 12 nav boats magellan"],
  ["glacier stewart","boats now-glacier magellan 28"],["good-success good-success-return staten st-pauls-head north-orange christmas-sound cape-desolation","magellan 28"],
  ["channel-east","magellan nav"],["st-gregory gregory-east","06 magellan"],
  ["berkeley berkeley-1834 port-louis","10 sound"],["desire desire-return","11"],
  ["port-famine port-famine-feb port-famine-feb-rejoin tarn magdalena cockburn pacific","20 magellan beagle"],
  ["santa-cruz keel guanaco swim basalt last-hill western river-home","18 river-guide 16 17 19 boats"],
  ["ancud ancud-first ancud-return","29 castro"],["inchemo tres-montes","29"],["castro","castro 29"],
  ["valparaiso valpo-return","valpo valparaiso"],["valdivia","valdivia 22"],["concepcion quiriquina","22"],
  ["santiago-chile","santiago"],["challenger challenger-lebu","wreck"],["callao","callao"],
  ["san-cristobal black-beach floreana","23 islands finches"],["isabela tagus","islands finches"],["santiago buccaneer","finches islands"],
  ["tahiti matavai venus tiaauru","24 25"],["bay-of-islands paihia haruru waimate","bay-of-islands-chart 26"],
  ["sydney sydney-rejoin emu","sydney jackson"],["bathurst blackheath","bathurst"],["hobart","hobart wharf"],
  ["king-george","albany 26"],["mauritius","mauritius-chart"],["simons-town","simons-town-chart capetown"],
  ["ascension","ascension-chart"],["cocos","cocos-chart"],["st-helena","helena"],["azores","azores angra"],["falmouth","falmouth-chart"]
])for(const id of ids.split(" "))albums.set(id,images.split(" "));
for(const [id] of modernViews)albums.set(id,[...(albums.get(id)||[]),`now-${id}`]);
for(const [base,visits] of [
  ["montevideo","plata-return plata-south plata-final uruguay"],["rio","rio-rejoin sossego"],
  ["bahia","bahia-return"],["praia","cape-verde-return"],["buenos","buenos-port"],
  ["port-famine","port-famine-feb port-famine-feb-rejoin tarn magdalena"],["ancud","ancud-first ancud-return"],
  ["concepcion","quiriquina"],["santiago","buccaneer"],["isabela","tagus"],["matavai","venus tiaauru tahiti"],
  ["bay-of-islands","paihia waimate"],["sydney","sydney-rejoin"]
])for(const id of visits.split(" "))albums.get(id).push(`now-${base}`);
const chartsByStop=new Map();
for(const [ids,chart] of [
  ["devonport falmouth","chart-channel"],["tenerife","chart-canary"],["azores","chart-azores"],
  ["praia cape-verde-return","chart-capeverde"],["st-pauls noronha st-helena","chart-atlantic"],["ascension","chart-ascension"],
  ["rio rio-rejoin sossego","chart-rio"],
  ["montevideo plata-return buenos-port plata-south maldonado uruguay buenos plata-final","chart-plata"],
  ["bahia-blanca punta-alta rio-negro colorado blanca-ride","chart-arg"],
  ["berkeley berkeley-1834 port-louis","chart-falk"],
  ["valparaiso valpo-return","chart-chile"],["tahiti matavai venus tiaauru","chart-tahiti"],
  ["bay-of-islands paihia haruru waimate","chart-nz"],
  ["sydney sydney-rejoin emu","jackson"],["hobart","chart-tasmania"],
  ["king-george blackheath bathurst","chart-ocean"],["cocos","chart-keel"],["mauritius","chart-io"],["simons-town","chart-cape"],
  ["san-cristobal black-beach floreana isabela tagus santiago buccaneer","chart-gal"],
  ["quiriquina concepcion challenger challenger-lebu","chart-chiles"],["iquique callao","chart-peru"],
  ["bahia bahia-return recife santa-fe desire desire-return julian valdivia portillo uspallata inca santiago-chile coquimbo caldera","chart-sam"]
])for(const id of ids.split(" "))chartsByStop.set(id,chart);
for(const [id,images] of albums){
  const chart=chartsByStop.get(id)||images.find(item=>["magellan","16","29"].includes(item));
  if(!chart)throw Error(`Missing period chart for ${id}`);
  const views=images.filter(item=>!item.endsWith("-chart")&&item!==chart);
  views.splice(1,0,chart);
  if(id==="mauritius")views.push("chart-maur");
  if(id==="azores"||id==="tenerife")views.push("chart-atl");
  if(id==="valpo-return")views.push("chart-sam");
  albums.set(id,views);
}
const archive=plates.map(([id])=>id);
let album=archive;
function stopAlbum(stop){
  const images=albums.get(stop.id);
  const lead=images.includes(stop.art)&&stop.art!=="28"?stop.art:images[0];
  const visits=chapter?[]:stageStops.get(stop).slice(1);
  return [...new Set([lead,...images,...visits.flatMap(s=>albums.get(s.id))])];
}
function homeChapter(stop) {
  return chapters.find(c => c.number && c.entries.includes(stop));
}
const artWindow=$("art-window"),largeArt=$("large-art");
const fingers=new Map();
let scale=1,panX=0,panY=0;
function positionArt(){
  const {clientWidth:w,clientHeight:h}=artWindow;
  if(!largeArt.naturalWidth||!w||!h)return;
  const fit=Math.min(w/largeArt.naturalWidth,h/largeArt.naturalHeight);
  const width=largeArt.naturalWidth*fit*scale,height=largeArt.naturalHeight*fit*scale;
  const clamp=(value,limit)=>Math.sign(value)*Math.min(Math.abs(value),Math.max(limit,0));
  panX=clamp(panX,(width-w)/2);
  panY=clamp(panY,(height-h)/2);
  largeArt.style.width=`${width}px`;
  largeArt.style.height=`${height}px`;
  largeArt.style.transform=`translate3d(${(w-width)/2+panX}px,${(h-height)/2+panY}px,0)`;
  artWindow.style.cursor=scale===1?"zoom-in":"grab";
}
function zoomArt(value,x=0,y=0){
  const next=Math.max(1,Math.min(16,value));
  panX=x+(panX-x)*next/scale;
  panY=y+(panY-y)*next/scale;
  scale=next;
  $("art-fit").textContent=scale===1?"Fit":`${Math.round(scale*100)}% · Fit`;
  $("shrink").disabled=scale===1;
  $("enlarge").disabled=scale===16;
  positionArt();
}
function resetArt(){
  fingers.clear();
  panX=panY=0;
  zoomArt(1);
}
largeArt.onload=positionArt;
new ResizeObserver(positionArt).observe(artWindow);
$("shrink").onclick=()=>zoomArt(scale/1.5);
$("enlarge").onclick=()=>zoomArt(scale*1.5);
$("art-fit").onclick=resetArt;
function localPoint(e){
  const r=artWindow.getBoundingClientRect();
  return L.point(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
}
artWindow.onwheel=e=>{
  e.preventDefault();
  const p=localPoint(e);
  zoomArt(scale*Math.exp(-e.deltaY*.002),p.x,p.y);
};
artWindow.ondblclick=e=>{
  const p=localPoint(e);
  zoomArt(scale>=8?1:scale*2,p.x,p.y);
};
artWindow.onpointerdown=e=>{
  e.preventDefault();
  artWindow.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId,localPoint(e));
};
artWindow.onpointerup=artWindow.onpointercancel=artWindow.onlostpointercapture=e=>fingers.delete(e.pointerId);
artWindow.onpointermove=e=>{
  const old=fingers.get(e.pointerId);
  if(!old)return;
  const p=localPoint(e);
  fingers.set(e.pointerId,p);
  if(fingers.size===2){
    const other=[...fingers.values()].find(q=>q!==p);
    zoomArt(scale*p.distanceTo(other)/Math.max(1,old.distanceTo(other)),other.x,other.y);
  } else {
    panX+=p.x-old.x;
    panY+=p.y-old.y;
    positionArt();
  }
};
function showArt(id,sequence=archive) {
  const strip=$("filmstrip");
  if(album!==sequence||!strip.childElementCount){
    strip.replaceChildren(...sequence.map((item,i)=>{
      const thumb=button("","",()=>showArt(item,sequence));
      thumb.title=art.get(item)[1];
      thumb.setAttribute("aria-label",`${i+1} of ${sequence.length}: ${thumb.title}`);
      thumb.append(image(item));
      return thumb;
    }));
  }
  album=sequence;
  currentArt = id;
  $("license").hidden=true;
  if (!$("viewer").open) openDialog("viewer");
  $("viewer").scrollTop=0;
  const [,name,maker,detail,commons,license]=art.get(id);
  if(license){
    $("license").hidden=false;
    $("license").href=`https://creativecommons.org/licenses/${license}/`;
    $("license").textContent="CC "+license.replace("/"," ").toUpperCase();
  }
  resetArt();
  $("large-art").src=imagePath(id);
  $("large-art").alt=name;
  $("art-name").textContent=name;
  const scan=surveyPages[id]?"Fisher Library, University of Toronto":fossilPages[id]?"Natural History Museum Library, London":null;
  $("artist").textContent=scan?`${maker} · ${scan}`:maker;
  const rights=id==="hobart"?"No known copyright restrictions":
    ["chart-canary","callao"].includes(id)?"CC0":
    id.endsWith("-chart")||id==="river-guide"?"Atlas reconstruction":"Public domain";
  $("art-rights").textContent=license?"":rights;
  $("description").textContent=detail;
  $("original").href=artSource(id,commons);
  const at=album.indexOf(id);
  $("art-count").textContent=`${at+1} of ${album.length}`;
  $("art-prev").hidden=$("art-next").hidden=album.length<2;
  strip.querySelector("[aria-current]")?.removeAttribute("aria-current");
  const current=strip.children[at];
  current.setAttribute("aria-current","true");
  strip.scrollLeft+=current.getBoundingClientRect().left-strip.getBoundingClientRect().left+(current.offsetWidth-strip.clientWidth)/2;
}
for (const [id,step] of [["art-next",1],["art-prev",-1]]) $(id).onclick=()=>{
  const at=album.indexOf(currentArt);
  showArt(album[(at+step+album.length)%album.length],album);
};

const fieldNotes={
  montevideo:"Look for the isolated hill across the bay in both views. The Cerro and the old city stand on opposite sides of the entrance. A sailor could take a bearing on the hill long before the shallow water allowed a ship near the waterfront.",
  rio:"Across Guanabara Bay lay Praia Grande, now part of Niterói. Darwin crossed by water to begin the ride on 8 April. The two green paths trace the outward and return journeys, not the Beagle’s departure for Uruguay.",
  sossego:"On the return journey Darwin described the fear of an enslaved man who mistook a gesture for a threatened blow. His account of this ride is as much a record of violence on the plantations as of tropical natural history.",
  "bahia-blanca":"At low tide, wide mudflats leave only narrow channels navigable. The modern port photograph makes those channels easier to pick out. While the crew sounded them, Darwin could use the falling tide to inspect the exposed banks.",
  "punta-alta":"Darwin found bones in gravel together with marine shells. Some shells resembled species still living nearby. How could a familiar sea have bordered a land populated by such unfamiliar mammals? Compare the armor with that of a living armadillo.",
  "good-success":"The Spanish name Bahía Buen Suceso marks a refuge on the west side of the Strait of Le Maire. Across the strait lies Staten Island. Strong tidal streams here could carry a sailing ship backwards even with a fair wind.",
  wigwam:"“These islands would appear to be the termination of the chain of the Andes; the mountain tops only being raised above the ocean.” — Charles Darwin, 25 December 1832. Compare the later drawing of Mount Kater with the photograph of the drowned valleys.",
  cutfinger:"Twenty-eight people left Goeree Roads in three whaleboats and a yawl. At night, oars became tent poles. Look at the narrow ends of the whaleboat in the drawing and imagine finding room for food, bedding and instruments.",
  "port-famine":"Compare the two visits. In February the ships went east again. In June they turned south down Magdalena Channel, then west through Cockburn Channel. The two exits lead to different oceans.",
  desire:"The long, low profile of the inlet is a sailor’s view rather than a plan. Follow the skyline in the engraving to see how a navigator approaching from sea might recognize the entrance."
};
function passageSummary(stop){
  if(!stageFor.has(stop))return;
  const i=passageDays.indexOf(eventDay(stop));
  if(i<1||ashore.has(stop.id)||boatStops.has(stop.id))return;
  const route=chapter?[{points:passages[i][1],start:passageDays[i-1]}]:worldRoutes.filter(r=>r.arrival===index);
  const miles=route.reduce((total,{points})=>total+points.slice(1).reduce((sum,p,j)=>sum+map.distance(latLng(points[j]),latLng(p)),0),0)/1609.344;
  if(miles<300)return;
  const start=route[0].start;
  return `≈ ${(Math.round(miles/10)*10).toLocaleString("en-US")} miles by sea · ${passageDays[i]-start} days from ${format(start)}`;
}
function learnMore(stop,home){
  const box=make("details");
  box.id="learn";
  box.append(make("summary","Learn more"));
  const next=entries[index+1];
  const note=fieldNotes[stop.id]||stopAlbum(stop).map(id=>art.get(id)).find(plate=>plate&&!plate[5])?.[3];
  if(note)box.append(make("p",note,"evidence"));
  if(next)box.append(make("p",`Next in ${chapter?"this chapter":"the voyage"}: ${next.name} · ${next.date}`,"evidence"));
  const readings=[["Read Darwin’s diary",editions.diary],["Browse Martens’s sketchbook","https://cudl.lib.cam.ac.uk/view/MS-ADD-07984/2"]];
  if(stop.id==="wigwam")readings.unshift(["Christmas Day manuscript","https://darwin-online.org.uk/converted/manuscripts/Darwin_C_R_CUL-DAR39.122.html"]);
  if(["punta-alta","bahia-blanca","julian"].includes(stop.id))readings.unshift(["Owen’s Fossil Mammalia","https://darwin-online.org.uk/content/contentblock?basepage=1&itemID=F8.13&viewtype=text"]);
  if(home?.number===8)readings.unshift(["Read the river survey","https://whalesite.org/RV/TIERRA/MAPS/STACRUZ.htm"]);
  for(const [title,href] of readings){
    const a=make("a",title+" ↗");
    a.href=href;a.target="_blank";a.rel="noopener";box.append(a);
  }
  entries.forEach((other,i)=>{
    if(i!==index&&stop.point&&String(other.point)===String(stop.point))box.append(button(`Visit ${other.date} →`,"jump",()=>stepTo(i)));
  });
  return box;
}
function stopTitle(stop){
  return (!chapter&&headings.get(stop.id))||stop.name;
}
function revealVisit(stop){
  const notes=$("visits");
  if(!notes)return;
  notes.open=true;
  $(`visit-${stop.id}`).scrollIntoView({block:"nearest"});
}
function story() {
  const stop=entries[index];
  const home=homeChapter(stop);
  const sequence=stopAlbum(stop);
  const id=sequence[0];
  const name=art.get(id)[1];
  $("plate").src=imagePath(id);
  $("plate").alt=name;
  $("caption").textContent=name+"  ↗";
  $("picture").onclick=$("caption").onclick=()=>showArt(id,sequence);
  $("strip").replaceChildren(...sequence.map(item=>{
    const el=button("","",()=>showArt(item,sequence));
    el.title=art.get(item)[1];
    el.append(image(item,el.title));
    return el;
  }));
  $("strip").scrollLeft=0;
  $("counter").textContent=`${index+1} of ${entries.length} stops`;
  $("prev").disabled=index===0 && !chapter;
  $("next").textContent=index===entries.length-1 ? (chapter && chapter.number<16?"Next chapter →":"Start again ↻"):"Next stop →";
  const entry=$("entry");
  const visits=chapter?[]:stageStops.get(stop).slice(1);
  const period=visits.length&&eventDay(stop)!==eventDay(visits.at(-1))
    ?dateFormat.formatRange(new Date(eventDay(stop)*86400000),new Date(eventDay(visits.at(-1))*86400000)):stop.date;
  entry.replaceChildren(make("div",period,"meta"),make("h1",stopTitle(stop)));
  const passage=passageSummary(stop);
  if(passage)entry.append(make("div",passage,"passage"));
  if (!chapter && stop.id==="devonport") entry.append(make("h3","A 22-year-old naturalist sets sail"));
  if (stop.headline) entry.append(make("h3",stop.headline));
  entry.append(make("p",stop.detail));
  if(!chapter&&stop.id==="valpo-return")entry.append(make("p","Darwin crossed the Portillo Pass to Argentina and returned through Uspallata and Puente del Inca. In less than a month he saw sea shells high in the Andes, a forest buried in rock and a bridge built by mineral springs. By 10 April he was back in Santiago."));
  if(!chapter&&stop.id==="santa-cruz")entry.append(make("p","For sixteen days the party hauled three boats upriver, walking the banks in relays. With the Andes still ahead and food running low, they turned back. The current carried them home in just four days."));
  if(visits.length){
    const notes=make("details");
    notes.id="visits";
    notes.append(make("summary",`Along the way · ${visits.length} journal ${visits.length===1?"entry":"entries"}`));
    for(const visit of visits){
      const section=make("section");
      section.id=`visit-${visit.id}`;
      section.append(make("h3",visit.name),make("div",visit.date,"meta"),make("p",visit.detail));
      if(visit.night)section.append(make("p",visit.night,"evidence"));
      const c=homeChapter(visit);
      if(c)section.append(button(`Follow in chapter ${c.number} →`,"jump",()=>navigate(c,visit.id)));
      notes.append(section);
    }
    entry.append(notes);
  }
  if (stop.night) entry.append(make("h3","Where they spent the night"),make("p",stop.night,"evidence"));
  if (!chapter && home) entry.append(button(`Explore chapter ${home.number} · ${home.name} →`,"jump",()=>navigate(home,stop.id)));
  if (chapter?.number===8 && stop.id==="santa-cruz") entry.append(button("Follow the boats upriver →","jump",()=>stepTo(1)));
  if (stop.point) entry.append(button("Zoom to this place ⌖","jump",()=>{
    pause();
    fly(latLng(stop.point),Math.max(map.getZoom(),stop.accuracy==="approx"?10:12));
    $("map").scrollIntoView({block:"nearest"});
  }));
  if (chapter?.number===15 && index<=3) entry.append(button("Trace the ride to Bathurst →","jump",()=>{
    pause();
    map.fitBounds(entries.slice(0,4).map(s=>latLng(s.point)),{padding:[55,75],animate:false});
  }));
  const details=make("details");
  const level={feature:"Named place",approx:"Approximate area",unlocated:"Unlocated"};
  details.append(make("summary",`${level[stop.accuracy]} · Evidence & sources`));
  details.append(make("p",stop.location || "The marker identifies a geographic feature or vicinity, not a precise historical fix. Routes between stops are illustrative.","evidence"));
  for (const [label,url] of stop.sources) {
    const link=make("a",label+" ↗");
    link.href=url;link.target="_blank";link.rel="noopener";details.append(link);
  }
  entry.append(learnMore(stop,home),details);
  document.querySelector(".paper").scrollTop=0;
  history.replaceState(null,"",`#${chapter?"chapter-"+chapter.number:"world"}/${stop.id}`);
}

function pause() {
  if(playing){
    cancelAnimationFrame(playing.frame);
    if(playing.moving)$("time-note").textContent="Paused · resume the passage or explore the timeline";
    else{
      $("time-title").textContent=playing.title;
      $("time-note").textContent=playing.note;
    }
  }
  playing=null;
  $("play").style.removeProperty("--elapsed");
  $("play").textContent="▶";
  $("play").setAttribute("aria-label","Play journey");
  $("play").title="Play journey";
}
function setProgress(value) {
  range.value=value;
  range.style.setProperty("--progress",`${100*(value-Number(range.min))/(Number(range.max)-Number(range.min)||1)}%`);
}
function displayWorld(d, selected, moveCamera=true) {
  const fix=shipOn(d);
  const i=selected ?? dates.findLastIndex(n=>n<=d);
  if (index!==i) {index=i;story();}
  setProgress(d);
  travel.clearLayers();
  traveler(fix.point,false);
  const stop=entries[i];
  const visit=stageStops.get(stop).findLast(s=>eventDay(s)<=d);
  const away=eventDay(visit)===d&&(ashore.has(visit.id)||boatStops.has(visit.id));
  highlight(d===dates[i]||away ? Math.max(1,i) : Math.min(i+1,entries.length-1));
  if (away) traveler(visit.point,true);
  if(moveCamera&&away&&(!map.getBounds().pad(-.12).contains(latLng(visit.point))||!map.getBounds().pad(-.12).contains(latLng(fix.point)))){
    map.fitBounds([visit.point,fix.point].map(latLng),{padding:[55,75],maxZoom:map.getZoom(),animate:false});
  }else if(moveCamera)follow(away?visit.point:fix.point);
  $("date").textContent=format(d);
  $("time-title").textContent=eventDay(visit)===d?visit.name:fix.leg||"HMS Beagle · voyage clock";
  const status=fix.kind;
  $("time-note").textContent=`${status} · ${Math.abs(fix.point[1]).toFixed(1)}°${fix.point[1]<0?"S":"N"} ${Math.abs(fix.point[0]).toFixed(1)}°${fix.point[0]<0?"W":"E"}`;
  const context=$("context");
  context.hidden=dates[i]===d;
  context.textContent=visit!==stop?`${visit.name} · ${visit.detail}`:`${format(d)} · ${fix.leg || status} · Last story below`;
  range.setAttribute("aria-valuetext",`${format(d)} · ${status}`);
  $("counter").textContent=`Stop ${index+1} of ${entries.length}`;
}
function locateAlong(points,t) {
  const lengths=points.slice(1).map((p,i)=>map.distance(latLng(points[i]),latLng(p)));
  let left=t*lengths.reduce((sum,n)=>sum+n,0);
  for (const [i,length] of lengths.entries()) {
    if (left<=length && length>0) return {point:mix(points[i],points[i+1],left/length),segment:i};
    left-=length;
  }
  return {point:mix(points.at(-1),points.at(-1),0),segment:points.length-2};
}
function along(points,t){
  return locateAlong(points,t).point;
}
// Darwin could reach a journal stop ashore while the Beagle was still sailing.
// Split at that date so the two highlights meet at the same estimated position.
const worldRoutes=[];
passages.forEach(([,path],i)=>{
  if(path.length<2)return;
  let start=passageDays[i-1],points=path;
  const end=passageDays[i];
  let arrival=dates.findIndex(d=>d>start);
  while(dates[arrival]<end){
    const {point,segment}=locateAlong(points,(dates[arrival]-start)/(end-start));
    worldRoutes.push({arrival,start,end:dates[arrival],points:[...points.slice(0,segment+1),point]});
    points=[point,...points.slice(segment+1)];
    start=dates[arrival++];
  }
  worldRoutes.push({arrival,start,end,points});
});
function berth(stop){
  const id=stop.id.replace(/-rejoin$/,"");
  const baseStop=stops.get(id);
  return stageFor.has(baseStop)?shipOn(eventDay(baseStop)).point:null;
}
function displayChapter(value,selected,moveCamera=true) {
  const legIndex=Math.max(0,Math.ceil(value/100)-1);
  const leg=legs[legIndex];
  highlight(legIndex);
  const t=value/100-legIndex;
  const i=selected ?? entries.indexOf(t===1?leg.stop:leg.from);
  if (index!==i) {index=i;story();}
  const stop=entries[index];
  const riverTrip=chapter.number===8;
  const underway=selected==null && t>0 && t<1;
  const inland=underway?leg.land:ashore.has(stop.id)||boatStops.has(stop.id);
  const point=!stop.point?null:!underway&&!inland&&leg.land?berth(stop):along(leg.points,t);
  setProgress(value);
  travel.clearLayers();
  if (point) {
    traveler(point,inland);
    if (riverTrip && value>0 && value<legs.length*100) traveler(berth(entries[0]),false,true);
    if (chapter.number===4 && index>=entries.indexOf(stops.get("cutfinger")) && index<entries.indexOf(stops.get("goree-return"))) {
      traveler(berth(stops.get("goree")),false,true);
    }
    if(moveCamera)follow(point);
  }
  $("date").textContent=t===0 || t===1 || selected!=null ? stop.date : "Estimated route";
  $("time-title").textContent=selected!=null || t===1 || t===0 ? stop.name : `${leg.from.name} → ${leg.stop.name}`;
  $("time-note").textContent=!point ? "No reliable location · read the journal entry" :
    riverTrip ? "Small boats · Beagle remains at the estuary" :
    chapter.number===11 ? "Challenger survivors · approximate path" :
    "Follow the stops · paths between landmarks are approximate";
  range.setAttribute("aria-valuetext",$("time-title").textContent);
}
const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
let lastTurn=-Infinity;
function fly(center,zoom){
  const now=performance.now();
  const duration=now-lastTurn<500 ? .65 : 2;
  lastTurn=now;
  if(!reducedMotion.matches&&duration>1)prepareOverview(center,zoom);
  else clearOverview();
  map.flyTo(center,zoom,{duration,animate:!reducedMotion.matches});
  return duration;
}
function flyToBounds(bounds,max){
  const zoom=Math.min(max,map.getBoundsZoom(bounds,false,[108,160]));
  const center=map.unproject(map.project(bounds.getSouthWest(),zoom).add(map.project(bounds.getNorthEast(),zoom)).divideBy(2),zoom);
  return fly(center,zoom);
}
function frameStop(stop){
  if(!stop.point)return;
  const bounds=activeBounds();
  if(solo&&bounds.isValid())return flyToBounds(bounds,12);
  if(!chapter&&tracks.filter(t=>t.active&&!t.land).length>1){
    const direct=L.latLngBounds([world[focus-1],stop].map(s=>latLng(s.point)));
    if(!direct.pad(.5).contains(bounds))return flyToBounds(bounds,9);
  }
  const points=chapter?[stop.point]:stageStops.get(stop).map(s=>s.point);
  for(const marker of travel.getLayers()){
    if(!marker.getElement()?.classList.contains("base"))points.push([marker.getLatLng().lng,marker.getLatLng().lat]);
  }
  flyToBounds(L.latLngBounds(points.map(latLng)),chapter?11:9);
}
function scrub(n) {
  legProgress=null;
  scrubbedTo=null;
  map.stop();
  if (chapter) displayChapter(n);
  else displayWorld(n);
  const between=chapter?n%100!==0:n>dates[index];
  if(between&&index<entries.length-1){
    scrubbedTo=chapter?legs[Math.floor(n/100)].stop:entries[index+1];
    legProgress=chapter?(n%100)/100:(n-dates[index])/(dates[index+1]-dates[index]);
  }
}
range.oninput=()=>{ pause();scrub(+range.value); };
let legProgress=null,scrubbedTo=null;
function arrive(){
  select(scrubbedTo?entries.indexOf(scrubbedTo):index+1,false,true);
  frameStop(entries[index]);
  playing=null;
  tourStop();
}
function tourPassage(){
  const next=scrubbedTo||entries[index+1];
  if(reducedMotion.matches||!next.point){arrive();return;}
  const leg=chapter&&legs.find(l=>l.stop===next);
  const start=chapter?legs.indexOf(leg)*100:dates[index];
  const end=chapter?start+100:dates[index+1];
  const route=leg?leg.points:[];
  const sailing=[];
  let person=leg?.land,boats=boatStops.has(next.id);
  if(!chapter){
    for(const part of worldRoutes){
      if(part.arrival!==index+1)continue;
      route.push(...part.points);
      sailing.push([part.start,part.end]);
    }
    // The ship can stay at anchor while Darwin moves on to the next story.
    if(!route.length){
      const home=homeChapter(next);
      if(home){
        const walk=legsFor(home);
        const first=walk.findIndex(l=>l.from===entries[index]);
        const last=walk.findIndex(l=>l.stop===next);
        if(first>=0&&last>=first)route.push(...walk.slice(first,last+1).flatMap(l=>l.points));
      }
      person=true;
    }
  }
  if(!route.length){arrive();return;}
  const bounds=L.latLngBounds(route.map(p=>latLng(mix(p,p,0))));
  highlight(chapter?legs.indexOf(leg):index+1);
  const flight=flyToBounds(bounds,11);
  // Compress stays already covered by the journal rather than spending most
  // of a passage animating the date beside a motionless ship.
  const travelDays=sailing.reduce((total,[a,b])=>total+b-a,0);
  if(!chapter&&scrubbedTo&&sailing.length){
    const elapsed=sailing.reduce((total,[a,b])=>total+Math.max(0,Math.min(b,+range.value)-a),0);
    legProgress=elapsed/travelDays;
  }
  function travelTime(t){
    if(!sailing.length)return start+(end-start)*t;
    let remaining=travelDays*t;
    for(const [a,b] of sailing){
      if(remaining<b-a)return a+remaining;
      remaining-=b-a;
    }
    return end;
  }
  const movingPoint=t=>(leg||person)?along(route,t):shipOn(travelTime(t)).point;
  travel.clearLayers();
  if(person&&!chapter)traveler(shipOn(start).point,false,true);
  if(leg&&chapter.number===8)traveler(berth(entries[0]),false,true);
  if(leg&&chapter.number===4&&person&&next.id!=="kater"&&next.id!=="wigwam-rejoin"){
    boats=true;
    traveler(berth(stops.get("goree")),false,true);
  }
  const marker=traveler(movingPoint(legProgress||0),person,false,boats);
  $("time-title").textContent=`To ${stopTitle(next)}`;
  $("time-note").textContent=person?(boats?"Following the open boats":"Following the excursion"):"Under sail · reconstructed passage";
  playing={moving:true};
  const duration=chapter?4600:Math.min(9000,4500+(end-start)*65);
  const departure=performance.now()+flight*1000-duration*(legProgress||0);
  function move(now){
    const t=Math.max(legProgress||0,Math.min(1,(now-departure)/duration));
    legProgress=t;
    const value=travelTime(t);
    const point=movingPoint(t);
    marker.setLatLng(latLng(point));
    setProgress(value);
    if(!chapter){
      $("date").textContent=format(Math.floor(value));
    }
    range.setAttribute("aria-valuetext",`${$("time-title").textContent} · ${Math.round(t*100)}%`);
    $("play").style.setProperty("--elapsed",`${t*360}deg`);
    if(t<1)playing.frame=requestAnimationFrame(move);
    else arrive();
  }
  playing.frame=requestAnimationFrame(move);
}
function tourStop(){
  if(index===entries.length-1){pause();return;}
  const stop=entries[index],next=entries[index+1];
  const words=[...$("entry").querySelectorAll(":scope > p")].reduce((n,p)=>n+p.textContent.split(/\s+/).length,0);
  const dwell=Math.min(26000,Math.max(9500,words*320));
  playing={title:$("time-title").textContent,note:$("time-note").textContent};
  $("time-title").textContent=stopTitle(stop);
  $("time-note").textContent=`Next: ${stopTitle(next)}`;
  const start=performance.now();
  function read(now){
    const t=Math.min(1,(now-start)/dwell);
    $("play").style.setProperty("--elapsed",`${t*360}deg`);
    if(t<1){playing.frame=requestAnimationFrame(read);return;}
    tourPassage();
  }
  playing.frame=requestAnimationFrame(read);
}
$("play").onclick=()=>{
  if (playing) {pause();return;}
  $("play").textContent="Ⅱ";
  $("play").setAttribute("aria-label","Pause journey");
  $("play").title="Pause journey";
  if(legProgress!==null){tourPassage();return;}
  if(index===entries.length-1)select(0,false,true);
  frameStop(entries[index]);
  tourStop();
};
map.on("dragstart",pause);
$("map").addEventListener("wheel",pause,{passive:true});
$("map").addEventListener("touchstart",pause,{passive:true});
$("entry").addEventListener("click",pause);
document.querySelector(".paper").addEventListener("wheel",pause,{passive:true});
document.addEventListener("visibilitychange",()=>{if(document.hidden)pause();});
function configureTimeline() {
  $("timeline").hidden=!!chapter && !legs.length;
  range.min=chapter?0:dates[0];
  range.max=chapter?legs.length*100:dates.at(-1);
  $("ticks").replaceChildren();
  if ($("timeline").hidden) return;
  const ticks=chapter ? [[0,"Start"],[legs.length*100,"Finish"]] :
    [[dates[0],"Dec ’31"],...[1832,1833,1834,1835,1836].map(year=>[day(`${year}-06-01`),String(year)]),[dates.at(-1),"Oct ’36"]];
  if (chapter && legs.length>2) ticks.splice(1,0,[Math.floor(legs.length/2)*100,legs[Math.floor(legs.length/2)].from.name.split(" · ")[0]]);
  for (const [n,label] of ticks) {
    const tick=make("span",label);
    tick.style.left=`${100*(n-Number(range.min))/(Number(range.max)-Number(range.min))}%`;
    $("ticks").append(tick);
  }
}
function select(i,moveCamera=true,automatic=false) {
  if(!automatic)pause();
  legProgress=null;
  scrubbedTo=null;
  index=i;
  story();
  if (!chapter) displayWorld(dates[i],i,moveCamera);
  else if (legs.length) {
    const at=legs.filter(leg=>entries.indexOf(leg.stop)<=i).length;
    displayChapter(at*100,i,moveCamera);
  } else {
    travel.clearLayers();
    if (entries[i].point) {
      const point=berth(entries[i]);
      if(point)traveler(point,false);
      if(moveCamera){
        if (chapter.number===1) fit();
        else follow(entries[i].point);
      }
    }
  }
}
function navigate(next,id,continuing=false) {
  pause();
  document.querySelectorAll("dialog[open]").forEach(el=>el.close());
  chapter=next;
  solo=false;
  $("solo").setAttribute("aria-pressed","false");
  $("context").hidden=true;
  entries=chapter?.entries || world;
  const requested=stops.get(id);
  const target=chapter?requested:stageFor.get(requested);
  index=Math.max(0,entries.indexOf(target));
  legs=chapter ? legsFor(chapter) : [];
  $("world").classList.toggle("active",!chapter);
  document.querySelector("nav [data-open=contents]").classList.toggle("active",!!chapter);
  $("chapter-title").textContent=chapter ? `${chapter.number||"Intro"} · ${chapter.name}  /  p. ${chapter.page}` : "World voyage · Open chapter guide";
  configureTimeline();
  sizeMap();
  if(!continuing){
    fit();
    renderBase();
  }
  drawMap();
  select(index,!continuing);
  if(continuing)frameStop(entries[index]);
  else window.scrollTo(0,0);
  if(target&&target!==requested)revealVisit(requested);
}
$("world").onclick=()=>navigate(null);
document.querySelector(".brand").onclick=e=>{e.preventDefault();navigate(null);};
function stepTo(i){
  select(i,false);
  frameStop(entries[i]);
}
$("next").onclick=()=>{
  if (index<entries.length-1) stepTo(index+1);
  else navigate(chapter && chapter.number<16 ? chapters[chapter.number+1] : null,undefined,true);
};
$("prev").onclick=()=>{
  if (index>0) stepTo(index-1);
  else {
    const previous=chapter && chapters[chapter.number-1];
    navigate(previous||null,previous?.entries.at(-1).id,true);
  }
};
function image(id,alt="") {
  const img=make("img");
  img.alt=alt;img.loading="lazy";img.src=imagePath(id);
  return img;
}
function card(title,subtitle,id,action) {
  const el=button("","card",action);
  el.append(image(id),make("small",subtitle),title);
  return el;
}
for (const [n,title] of [[8,"Haul the boats up the Santa Cruz"],[4,"Camp in the Beagle Channel"],[13,"Walk into Tahiti’s river valley"]]) {
  const c=chapters[n];
  $("features").append(card(title,`Chapter ${n} · p. ${c.page}`,c.cover,()=>navigate(c)));
}
for (const c of chapters) {
  const el=button("","row",()=>navigate(c));
  const label=make("span");
  label.append(make("small",`${c.number?`Chapter ${c.number}`:"Introduction"} · p. ${c.page}`),c.name);
  label.append(make("small",c.start===c.end?format(day(c.start)):`${format(day(c.start))} – ${format(day(c.end))}`));
  el.append(image(c.cover),label);
  el.dataset.chapter=c.number;
  $("chapter-list").append(el);
}
for (const [id,title] of plates) $("collection").append(card(title,"",id,()=>showArt(id)));
const normalize=text=>text.normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase().trim();
const allStops=[...new Set([...itineraryStops,...chapters.flatMap(c=>c.entries)])];
function search() {
  const q=normalize($("search").value), type=$("filter").value;
  const list=(q ? allStops : entries).filter(s=>(!type||s.type===type) &&
    (!q||normalize([s.name,s.date,s.headline,s.keywords,s.location].join(" ")).includes(q)));
  $("results").textContent=list.length ? `${list.length} stops · ${q?"all chapters":chapter?.name||"world voyage"}` : "No matching places. Try another spelling or stop type.";
  $("place-list").replaceChildren(...list.map(stop=>{
    const el=button("","row",()=>{
      $("places").close();
      if(entries.includes(stop)) stepTo(entries.indexOf(stop));
      else navigate(homeChapter(stop)||null,stop.id);
    });
    const info=make("span");
    info.append(make("small",stop.date+(stop.point?"":" · no exact site")),stop.name);
    el.append(info);
    return el;
  }));
}
$("search").oninput=search;
$("filter").onchange=search;
function openDialog(id) {
  pause();
  if (id==="places") { $("search").value="";$("filter").value="";search(); }
  $(id).showModal();
  $(id).scrollTop=0;
}
document.querySelectorAll("[data-open]").forEach(el=>el.onclick=()=>openDialog(el.dataset.open));
document.querySelectorAll("[data-close]").forEach(el=>el.onclick=()=>el.closest("dialog").close());
document.addEventListener("keydown",event=>{
  const dialog=event.target.closest("dialog[open]");
  if (!dialog) return;
  if (event.key==="Escape") {
    event.preventDefault();
    dialog.close();
  } else if (dialog.id==="viewer" && ["ArrowLeft","ArrowRight"].includes(event.key)) {
    event.preventDefault();
    $(event.key==="ArrowLeft"?"art-prev":"art-next").click();
  }
});
document.querySelectorAll("dialog").forEach(el=>el.addEventListener("click",event=>{
  if (event.target!==el) return;
  const r=el.getBoundingClientRect();
  if (event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom) el.close();
}));
function openLink() {
  if (location.hash==="#entry") return;
  const [,number,id]=location.hash.match(/^#(?:world|chapter-(\d+))(?:\/([\w-]+))?$/)||[];
  navigate(chapters[number]||null,id);
}
window.addEventListener("hashchange",openLink);
openLink();
