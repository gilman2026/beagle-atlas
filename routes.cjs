// Inputs: Natural Earth land for printable insets, GSHHG full resolution for routing.
const fs=require("fs");
const land=JSON.parse(fs.readFileSync(process.argv[2]));
const rows=new Map();
const shores=[];
for(const f of land.features) for(const [ring] of f.geometry.type==="Polygon"?[f.geometry.coordinates]:f.geometry.coordinates){
  shores.push(ring);
}
const coast=fs.readFileSync(process.argv[3]);
const lon=i=>{const x=coast.readInt32BE(i)/1e6;return x>180?x-360:x};
const lat=i=>coast.readInt32BE(i+4)/1e6;
const margin=.002;
const cells=new Map();
function add(index,key,i){
  if(!index.has(key))index.set(key,[]);
  index.get(key).push(i);
}
for(let p=0;p<coast.length;){
  const end=p+44+8*coast.readInt32BE(p+4);
  if((coast.readInt32BE(p+8)&255)===1)for(let i=p+44;i<end-8;i+=8){
    const y=lat(i),b=lat(i+8);
    if(y>53||y< -59)continue;
    const x=lon(i),a=lon(i+8);
    if(Math.abs(a-x)>180)continue;
    for(let j=Math.floor(Math.min(y,b)*100);j<=Math.floor(Math.max(y,b)*100);j++)add(rows,j,i);
    for(let j=Math.floor(Math.min(y,b)*10);j<=Math.floor(Math.max(y,b)*10);j++)
      for(let k=Math.floor(Math.min(x,a)*10);k<=Math.floor(Math.max(x,a)*10);k++)add(cells,j*4000+k,i);
  }
  p=end;
}
function onLand([x,y]){
  x=((x+540)%360)-180;
  let inside=false;
  for(const i of rows.get(Math.floor(y*100))||[]){
    const a=lon(i),b=lat(i),c=lon(i+8),d=lat(i+8);
    // Cast from open Atlantic water, not the dateline that cuts through Fiji.
    if((b>y)!==(d>y)){
      const crossing=a+(c-a)*(y-b)/(d-b);
      if((x<crossing)!==(-32.75<crossing))inside=!inside;
    }
  }
  return inside;
}
const dist=([x,y],[a,b])=>Math.hypot(a-x,b-y);
const mix=([x,y],[a,b],t)=>[x+(a-x)*t,y+(b-y)*t];
function near(x,y,dx,dy,u,v){
  const t=Math.max(0,Math.min(1,((u-x)*dx+(v-y)*dy)/(dx*dx+dy*dy||1)));
  return (x+t*dx-u)**2+(y+t*dy-v)**2<margin**2;
}
function clear(a,b){
  if(a[0]<-180||b[0]<-180){
    if(a[0]>=-180){
      const edge=mix(a,b,(-180-a[0])/(b[0]-a[0]));
      return clear(a,edge)&&clear([180,edge[1]],[b[0]+360,b[1]]);
    }
    return clear([a[0]+360,a[1]],[b[0]+360,b[1]]);
  }
  const [x,y]=a,dx=b[0]-x,dy=b[1]-y;
  const min=Math.min(x,b[0])-margin,max=Math.max(x,b[0])+margin;
  const low=Math.min(y,b[1])-margin,high=Math.max(y,b[1])+margin;
  for(let j=Math.floor(low*10);j<=Math.floor(high*10);j++)for(let k=Math.floor(min*10);k<=Math.floor(max*10);k++){
    for(const i of cells.get(j*4000+k)||[]){
      const u=lon(i),v=lat(i),w=lon(i+8),z=lat(i+8);
      if((u<min&&w<min)||(u>max&&w>max)||(v<low&&z<low)||(v>high&&z>high))continue;
      if(near(x,y,dx,dy,u,v)||near(x,y,dx,dy,w,z)||near(u,v,w-u,z-v,x,y)||near(u,v,w-u,z-v,...b))return false;
      const cross=dx*(z-v)-dy*(w-u);
      if(!cross)continue;
      const t=((u-x)*(z-v)-(v-y)*(w-u))/cross;
      const s=((u-x)*dy-(v-y)*dx)/cross;
      if(t>=0&&t<=1&&s>=0&&s<=1)return false;
    }
  }
  return true;
}
function round(points){
  for(let pass=0;pass<4;pass++){
    const next=[points[0]];
    for(let i=1;i<points.length-1;i++){
      const a=mix(points[i],points[i-1],.25),b=mix(points[i],points[i+1],.25);
      if(clear(a,b))next.push(a,b);
      else next.push(points[i]);
    }
    next.push(points.at(-1));points=next;
  }
  return points;
}
const ports={
  devonport:[-4.16,50.34],tenerife:[-16.21,28.46],praia:[-23.5,14.89],bahia:[-38.54,-12.98],
  rio:[-43.15,-22.93],montevideo:[-56.22,-34.94],"bahia-blanca":[-62.12,-38.87],
  "good-success":[-65.21,-54.8],"cape-horn":[-67.27,-56],wigwam:[-67.526,-55.86],
  goree:[-66.973,-55.158],berkeley:[-58,-51.53],"st-gregory":[-70.13,-52.61],
  "port-famine":[-70.91,-53.64],"wulaia-1834":[-68.16,-55.05],"santa-cruz":[-68.33,-50.12],
  valparaiso:[-71.63,-33.01],ancud:[-73.84,-41.84],valdivia:[-73.43,-39.88],
  concepcion:[-73.09,-36.7],callao:[-77.18,-12.05],"san-cristobal":[-89.63,-.91],
  floreana:[-90.46,-1.25],isabela:[-91.09,-.84],santiago:[-90.86,-.24],
  tahiti:[-149.3,-17.6],matavai:[-149.49,-17.48],"bay-of-islands":[174.13,-35.25],
  sydney:[151.25,-33.84],hobart:[147.35,-42.9],"king-george":[118,-35.06],
  mauritius:[57.47,-20.15],"simons-town":[18.45,-34.2],"st-helena":[-5.73,-15.91],
  ascension:[-14.43,-7.93],azores:[-27.22,38.63],falmouth:[-5.05,50.14]
};
const plata=[[-56.15,-35.5],[-56.22,-36.6],[-56.98,-37.94],[-57.7,-38.42],[-59.2,-39.1],[-61,-39.3],[-61.85,-39.02]];
const narrows=[[-68.3,-52.43],[-69.2,-52.47],[-69.55,-52.5],[-69.8,-52.64]];
const strait=[[-70.44,-52.72],[-70.57,-52.99],[-70.86,-53.25]];
const south=[[-70.88,-53.95],[-70.93,-54.23],[-71.09,-54.39],[-71.56,-54.35],[-71.88,-54.37],[-72.25,-54.52]];
const horn=[[-67.65,-56.12],[-66.62,-55.9],[-66.52,-55.39]];
const track=[
  ["311227","devonport"],["320106","tenerife",[-5,49],[-12,44],[-16.6,34.6],[-15.9,29.3]],
  ["320116","praia",[-16.7,26.7],[-21.3,20.5]],["320208","praia"],
  ["320216","st-pauls",[-26.6,11.9],[-28.8,1.3]],["320220",[-32.4,-3.84]],
  ["320228","bahia",[-32,-5],[-34,-10],[-36.3,-12.7],[-38.55,-13.15]],["320318","bahia"],
  ["320404","rio",[-38.56,-13.28],[-36.7,-16.5],[-39,-22.2],[-42.3,-23.35],[-43.15,-23.14]],
  ["320705","rio"],["320726","montevideo",[-43.15,-23.2],[-45.7,-27.1],[-49.3,-31.6],[-53.5,-35.3],[-55,-35.25]],
  ["320821","montevideo"],["320907","bahia-blanca",...plata],["321018","bahia-blanca"],
  ["321026","montevideo",[-61.8,-39.05],[-59.6,-39.56],[-57.2,-39],[-56,-36.6]],
  ["321102",[-58.31,-34.61],[-57,-34.95]],["321110",[-58.31,-34.61]],["321113","montevideo",[-57.75,-34.68]],["321128","montevideo"],
  ["321217","good-success",[-56.1,-35.5],[-56.25,-37.7],[-59.7,-40],[-61.4,-43.6],[-64,-48.4],[-66.9,-52],[-65,-54.55]],
  ["321220","good-success"],["321222","cape-horn",[-65,-55.13],[-66.5,-55.85]],["321224","wigwam",[-67.42,-55.99],[-67.49,-55.866],[-67.505,-55.86]],
  ["321231","wigwam"],["330109",[-71.12,-57.3],[-67.505,-55.86],[-67.49,-55.866],[-67.42,-55.99],[-67.85,-56.25],[-69.3,-57.05],[-70.9,-56.85]],
  ["330111","christmas-sound",[-71.18,-56.65],[-69.94,-55.85]],
  ["330113","false-horn",[-69.94,-55.85],[-69.3,-56.1],[-68.15,-56]],
  ["330115","goree",...horn],["330209","goree"],
  ["330221","good-success",[-66.56,-55.22],[-65.08,-55]],["330225","good-success"],
  ["330301","berkeley",[-64.45,-54.25],[-63.3,-53.3],[-58.6,-53.3],[-57.25,-52.2],[-57.45,-51.58]],
  ["330406","berkeley"],["330425",[-55.55,-37],[-57.5,-51.57],[-57.5,-50.86],[-59.16,-50.46],[-62.8,-45.3],[-63,-41.3],[-60.6,-40.7],[-57.8,-39.65],[-55.95,-38]],
  ["330429",[-54.97,-34.95]],["330629",[-54.97,-34.95]],["330709","montevideo",[-55.6,-35.08]],
  ["330720",[-53.3,-35.2],[-55.5,-35.22]],["330803",[-62.67,-41.12],[-55,-37.9],[-58,-39.9],[-61,-41.4]],
  ["330828","bahia-blanca",[-61.5,-40.8],[-61.45,-39.32],[-61.85,-39.02]],
  ["330930","montevideo",...plata.slice().reverse()],["331206","montevideo"],["331223",[-65.88,-47.76],[-56,-37.3],[-57.2,-39],[-58.6,-42.2],[-60.8,-44.2],[-64.1,-46.5]],
  ["340103",[-65.88,-47.76]],["340106",[-66,-48.62]],["340109",[-67.68,-49.27]],["340118",[-67.68,-49.27]],["340120",[-65.88,-47.76],[-66,-48.62]],["340124",[-66,-49.62],[-66,-48.62]],["340129","st-gregory",[-67.3,-51.3],...narrows],
  ["340202","port-famine",...strait],["340209","port-famine"],
  ["340212","st-gregory",...strait.slice().reverse()],
  ["340222",[-64.72,-54.83],...narrows.slice().reverse(),[-67.6,-52.58],[-66.7,-53.55],[-65.2,-54.4]],
  ["340224",[-67.26,-55.7],[-64.92,-55.15],[-66.87,-55.62]],
  ["340228",[-66.72,-55.04],[-66.48,-55.42]],
  ["340305","wulaia-1834",[-67.2,-54.94],[-68.32,-54.88],[-68.34,-54.97]],
  ["340310","berkeley",[-68.2,-55.3],[-67.85,-55.45],[-66.42,-55.38],[-64,-54.1],[-59.3,-52.96],[-57.3,-52.3],[-57.46,-51.58]],
  ["340406","berkeley"],["340413","santa-cruz",[-57.46,-51.58],[-57.5,-50.75],[-59.9,-49.2],[-65,-49.9],[-68.1,-50.18]],
  ["340511","santa-cruz"],["340601","port-famine",[-68.1,-50.18],[-65,-51.8],[-66.6,-52.5],...narrows,ports["st-gregory"],...strait],
  ["340607","port-famine"],["340608",south[0]],["340610",[-72.7,-54.67],...south.slice(1)],["340612",[-74.43,-55.16]],["340628","ancud",[-77.2,-53.2],[-78.2,-50.8],[-78.9,-46],[-75.2,-42.9],[-74.4,-41.7]],
  ["340712","ancud"],["340723","valparaiso",[-74.4,-41.7],[-75.5,-41.8],[-76,-40],[-73.9,-36.4],[-73.1,-34.4]],
  ["341110","valparaiso"],["341121","ancud",[-73,-32.45],[-77,-33],[-77.4,-40.7],[-74.45,-41.72]],
  ["341221","tres-montes",[-74.5,-41.7],[-75.6,-44],[-75.65,-46.6]],
  ["341229","inchemo",[-75.6,-46.6]],["350210","ancud",[-75.5,-45.7],[-74.53,-41.7]],
  ["350220","valdivia",[-74.4,-41.72],[-74.1,-40.2]],["350304","quiriquina",[-73.95,-39.75],[-74.25,-37.65],[-73.32,-36.45],[-73,-36.5]],
  ["350305","concepcion"],["350311","valparaiso",[-73,-36.5],[-72.57,-33.9],[-71.91,-33]],
  ["350427","valparaiso"],["350515",[-71.4,-29.97],[-72.12,-32.65],[-71.96,-30.25]],
  ["350705",[-70.9,-27.07],[-71.85,-29.8],[-71.6,-27.5]],["350712",[-70.21,-20.22],[-71.38,-25.95],[-71.3,-24.7]],
  ["350719","callao",[-70.98,-19.7],[-73.9,-17.7],[-77,-14.5],[-77.48,-12.2]],["350907","callao"],
  ["350916","san-cristobal",[-78.2,-11.85],[-83.3,-6.9],[-89.75,-1.1]],["350923","floreana",[-90,-1.2]],
  ["350926","black-beach"],["350929","isabela",[-91.3,-1.22]],["350930","tagus",[-91.65,-.98],[-91.7,-.5]],
  ["351009","santiago",[-91.72,-.18],[-91.75,.27],[-91.1,.32]],["351020",[-92,.6],[-90.9,.35]],
  ["351115","tahiti",[-96.9,.4],[-107,-6.5],[-120.6,-10.2],[-132.8,-13.4],[-143.4,-15.4]],
  ["351117","tahiti"],["351121","matavai",[-149.34,-17.43]],["351126","matavai"],
  ["351221","bay-of-islands",[-150.5,-17.23],[-164.9,-21],[-177.8,-26],[-185.5,-32.9],[-185.55,-35.1]],
  ["351230","bay-of-islands"],["360112","sydney",[174.42,-35.04],[173.07,-34.25],[172.3,-34.1],[165.1,-34.4],[156.2,-33.8],[151.32,-33.83]],
  ["360130","sydney"],["360205","hobart",[151.32,-33.83],[151.28,-36.53],[149.9,-42.8],[148.2,-43.43],[147.53,-43.32]],
  ["360216","hobart"],["360306","king-george",[147.53,-43.32],[147.97,-43.97],[146.3,-44.1],[139.8,-42.5],[129,-40.6],[123,-37.6],[118.25,-35.2]],
  ["360313","king-george"],["360401","cocos",[118.2,-35.26],[115,-35.6],[111.2,-30.6],[103,-18.7],[97.5,-11.8]],
  ["360411","cocos"],["360429","mauritius",[87.7,-13.4],[73.6,-16.8],[64.2,-18.6],[57.45,-19.84]],
  ["360509","mauritius"],["360531","simons-town",[55,-20.1],[49,-24],[43,-27],[37.9,-27.8],[29,-34],[25,-35],[20,-35.4],[18.75,-34.7]],
  ["360618","simons-town"],["360708","st-helena",[18.59,-34.54],[18.3,-34.74],[17.13,-34.95],[13.7,-29.3],[4.8,-22],[-3.7,-17.9],[-5.55,-15.82]],
  ["360714","st-helena"],["360719","ascension",[-10.3,-12.3]],["360723","ascension"],
  ["360801","bahia",[-26.2,-11.8],[-37,-13.45],[-38.54,-13.2]],["360806","bahia"],
  ["360812",[-34.84,-8.06],[-38.53,-13.15],[-37.5,-13.28],[-34.7,-10]],["360817",[-34.84,-8.06]],
  ["360831","praia",[-34.5,-6.88],[-28.7,4.2],[-23.4,12.4]],["360903","praia"],
  ["360920","azores",[-25.35,14.4],[-30,18.2],[-35.3,28.7],[-29.5,36.8]],["360925","azores"],
  ["361002","falmouth",[-26.5,38.6],[-22.1,41.08],[-13.7,45.7],[-6,49.6]]
];
const {stops,branches}=eval('"use strict";\n'+["voyage.js","chapters.js","journeys.js"].map(file=>fs.readFileSync(file,"utf8")).join("\n").split("const dates =")[0]+"\n({stops,branches})");
const resolve=id=>typeof id==="string"?ports[id]||stops.get(id).point:id;
const extra=[
  ["tahiti","venus",[-149.34,-17.43]],
  ["castro","tres-montes",[-73.7,-42.62],[-73.52,-43.24],[-74.45,-44.1],[-75.5,-45.7],[-75.6,-46.6]]
];
function offshore(point){
  if(!onLand(point)&&clear(point,point))return point;
  for(let r=.002;r<.5;r+=.002)for(let i=0;i<36;i++){
    const p=[point[0]+r*Math.cos(i*Math.PI/18),point[1]+r*Math.sin(i*Math.PI/18)];
    if(!onLand(p)&&clear(p,p))return p;
  }
  throw Error("No water near "+point);
}
// A local eight-neighbour search fills gaps at headlands and in narrow channels.
function detour(a,b,step){
  const queue=[],seen=new Set(),cost=new Map();
  function push(node){
    let i=queue.length;
    while(i&&queue[(i-1)>>1].score>node.score){queue[i]=queue[(i-1)>>1];i=(i-1)>>1}
    queue[i]=node;
  }
  function pop(){
    const top=queue[0],last=queue.pop();
    if(queue.length){
      let i=0;
      while(2*i+1<queue.length){
        let j=2*i+1;
        if(queue[j+1]?.score<queue[j].score)j++;
        if(queue[j].score>=last.score)break;
        queue[i]=queue[j];i=j;
      }
      queue[i]=last;
    }
    return top;
  }
  push({i:0,j:0,p:a,g:0,score:0,key:0});
  while(queue.length&&seen.size<35000){
    const node=pop();
    if(seen.has(node.key))continue;
    seen.add(node.key);
    if(dist(node.p,b)<step*3&&clear(node.p,b)){
      const path=[b];
      for(let n=node;n.parent;n=n.parent)if(!clear(n.parent.p,path.at(-1)))path.push(n.p);
      return path.reverse();
    }
    for(let i=node.i-1;i<=node.i+1;i++)for(let j=node.j-1;j<=node.j+1;j++){
      const key=i*100000+j;
      if(seen.has(key))continue;
      const p=[a[0]+step*i,a[1]+step*j],g=node.g+dist(p,node.p);
      if(cost.get(key)<=g||!clear(node.p,p))continue;
      cost.set(key,g);
      push({i,j,p,key,g,parent:node,score:g+1.15*dist(p,b)});
    }
  }
}
const passages=[],marine={};
function build(from,to,via){
  const points=[resolve(from),...via,resolve(to)].map(p=>offshore([...p]));
  const route=[points[0]];
  for(let i=1;i<points.length;i++){
    if(points[i][0]-points[i-1][0]>180)points[i][0]-=360;
    const a=points[i-1],b=points[i];
    if(clear(a,b))route.push(b);
    else {
      const step=Math.min(.05,Math.max(.004,dist(a,b)/80));
      const reverse=()=>detour(b,a,step)?.reverse().slice(1).concat([b]);
      const path=detour(a,b,step)||reverse()||detour(a,b,.002);
      if(!path)throw Error(`Blocked ${from} ${to} ${a} ${b}`);
      route.push(...path);
    }
  }
  const path=round(route).map(([x,y])=>[+x.toFixed(9),+y.toFixed(9)]);
  for(let i=1;i<path.length;i++)if(!clear(path[i-1],path[i]))throw Error(`Land ${from} ${to} ${path[i]}`);
  return path;
}
for(const [i,[date,to,...via]] of track.entries()){
  const from=track[i-1]?.[1]||to;
  const path=dist(resolve(from),resolve(to))===0?[offshore(resolve(to))]:build(from,to,via);
  if(path.some(onLand))throw Error("Point on land: "+date);
  const previous=passages.at(-1)?.[1].at(-1);
  if(previous&&Math.abs(previous[1]-path[0][1])+Math.abs((previous[0]-path[0][0]+540)%360-180)>.00001)throw Error("Disconnected: "+date);
  const key=`18${date.slice(0,2)}-${date.slice(2,4)}-${date.slice(4)}`;
  if(typeof from==="string"&&typeof to==="string"&&from!==to)marine[from+":"+to]=passages.length;
  passages.push([key,path]);
}
for(const [from,to,...via] of extra)marine[from+":"+to]=build(from,to,via);
for(const trip of ["goree cutfinger murray wulaia glacier stewart wulaia-return ponsonby goree-return","ancud castro"]){
  const ids=trip.split(" ");
  for(let i=1;i<ids.length;i++){
    const key=ids[i-1]+":"+ids[i];
    marine[key]=build(ids[i-1],ids[i],branches[key]||[]);
  }
}
for(const [key,start,end] of [["st-pauls:bahia","320216","320228"],["bahia:praia","360806","360831"],["wigwam:christmas-sound","321231","330111"],["port-famine:wulaia-1834","340209","340305"]]){
  marine[key]=passages.slice(track.findIndex(t=>t[0]===start)+1,track.findIndex(t=>t[0]===end)+1).flatMap(t=>t[1]);
}
fs.writeFileSync("assets/sailing.js",`// Generalized tracks checked against GSHHG 2.3.7 full-resolution shores by routes.cjs.\nconst passages = ${JSON.stringify(passages)};\nconst marine = ${JSON.stringify(marine)};\n`);
console.log(passages.length,"passages and stays",Object.keys(marine).length,"chapter connections");

// Clip the original land polygons to small, printable local reference charts.
function inset(id,title,span,labels){
  const [lon,lat]=stops.get(id).point;
  const unit=1200/span,vertical=unit/Math.cos(lat*Math.PI/180);
  let path="";
  for(const ring of shores){
    if(!ring.some(([x,y])=>Math.abs(x-lon)<span&&Math.abs(y-lat)<span))continue;
    let points=ring.map(([x,y])=>[600+(x-lon)*unit,365+(lat-y)*vertical]);
    for(const [axis,limit,sign] of [[0,0,1],[0,1200,-1],[1,0,1],[1,730,-1]]){
      const result=[];
      let prev=points.at(-1);
      for(const p of points){
        const inside=sign*(p[axis]-limit)>=0;
        if(inside!==(sign*(prev[axis]-limit)>=0))result.push(mix(prev,p,(limit-prev[axis])/(p[axis]-prev[axis])));
        if(inside)result.push(p);
        prev=p;
      }
      points=result;
    }
    if(points.length>2)path+="M"+points.map(([x,y])=>`${x.toFixed(2)},${y.toFixed(2)}`).join("L")+"Z";
  }
  if(!path)throw Error("Empty inset "+id);
  const places=[[lon,lat,title],...labels].map(([x,y,name],i)=>{
    const a=600+(x-lon)*unit,b=365+(lat-y)*vertical;
    return `<circle cx="${a}" cy="${b}" r="${i?6:10}" fill="#a43c20" stroke="#fffbea" stroke-width="3"/>
    <text x="${a}" y="${b-20}" text-anchor="middle" font-size="${i?26:40}" paint-order="stroke" stroke="#fffbea" stroke-width="6">${name}</text>`;
  }).join("");
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="730" viewBox="0 0 1200 730" font-family="Georgia,serif" fill="#123e3e">
    <rect width="1200" height="730" fill="#9bc8c5"/><path d="${path}" stroke="#487778" fill="#efe3bf" stroke-width="2"/>
    <pattern id="grid" width="120" height="120" patternUnits="userSpaceOnUse"><path d="M0 120V0H120" fill="none" stroke="#234545" opacity=".28"/></pattern>
    <rect width="1200" height="730" fill="url(#grid)"/><rect x="22" y="22" width="1156" height="686" fill="none" stroke="#254445" stroke-width="2"/>
    <path d="M1110 72l-14 55 14-12 14 12z"/><text x="1110" y="65" text-anchor="middle" font-size="23">N</text>
    ${places}<text x="56" y="670" font-size="22">BEAGLE ATLAS   /   MODERN COASTLINE   ·   NATURAL EARTH</text>
    <path d="M874 656v10h240v-10" fill="none" stroke="#123e3e" stroke-width="3"/><text x="994" y="648" text-anchor="middle" font-size="22">≈ ${Math.round(240/vertical*111)} km</text></svg>`;
  fs.writeFileSync(`assets/${id}-chart.svg`,svg);
}
inset("bahia-blanca","Bahía Blanca",4,[[-61.8,-38.5,"Pampas"],[-61.35,-39.44,"South Atlantic"]]);
inset("rio-negro","Carmen de Patagones",3,[[-62.79,-41.03,"Río Negro mouth"]]);
inset("mauritius","Port Louis",1.6,[[57.7,-20.41,"Mahébourg"],[57.6,-20.01,"Grand Baie"]]);
inset("bay-of-islands","Bay of Islands",1.6,[[173.88,-35.315,"Te Waimate"],[174.32,-35.16,"Cape Brett"]]);
inset("falmouth","Falmouth",1.6,[[-5.2,49.96,"Lizard Point"],[-4.64,50.33,"Fowey"]]);
inset("simons-town","Simon’s Town",1.6,[[18.42,-33.92,"Cape Town"],[18.5,-34.36,"Cape Point"],[18.82,-34.2,"False Bay"]]);
inset("ascension","Ascension Island",.52,[[-14.35,-7.95,"Green Mountain"]]);
inset("cocos","South Keeling",1.28,[[96.82,-11.83,"North Keeling"]]);
