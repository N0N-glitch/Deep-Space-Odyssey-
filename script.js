(()=>{'use strict';
const T=THREE,$=i=>document.getElementById(i);
/* ---------- RNG e ruído ---------- */
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const h2=(a,b,s)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(s|0,1274126177);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const vn=(x,z,s)=>{const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf),a=h2(xi,zi,s),b=h2(xi+1,zi,s),c=h2(xi,zi+1,s),d=h2(xi+1,zi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
const fbm=(x,z,s)=>vn(x,z,s)*.55+vn(x*2.1,z*2.1,s+7)*.3+vn(x*4.3,z*4.3,s+13)*.15;

/* ---------- Dados ---------- */
const FAC={dir:{spd:1.3,sh:80,dmg:1,tr:1},mal:{spd:1,sh:170,dmg:1,tr:1,mind:1},kre:{spd:1,sh:80,dmg:1.8,tr:1},sem:{spd:1,sh:80,dmg:1,tr:1.35}};
const R={c:{n:'Carbono',col:0x55dd55,v:4},fe:{n:'Ferrita',col:0xcc8855,v:6},na:{n:'Sódio',col:0xffdd33,v:10},h2:{n:'Di-hidrogênio',col:0x44aaff,v:8}};
const RK=Object.keys(R);
const SH=[{n:'Caça Inicial',c:0x88aacc},{n:'Explorador',c:0xdd9944},{n:'Cruzador',c:0xcc4466}];
const S={fac:'sem',cr:150,inv:{c:0,fe:0,na:0,h2:20},up:{suit:0,tool:0,ship:0},ship:0,id:1,mode:'menu'};
const P={life:100,prot:100,fuel:100,sh:100,hull:100};
const F=()=>FAC[S.fac],mxSh=()=>F().sh+30*S.up.ship+30*S.ship,mxProt=()=>100+25*S.up.suit;
let third=false,thr=0,spd=0,landed=false,planet=null,sys,stationG,ast=[],foes=[],others=[],hitT=0,fy=0,fp=0,lx=0,ly=0,paused=true,dirv=null,spT=10,tick=0,fr=0,last=0;
const foot=new T.Vector3(),K={},J={x:0,y:0},gone=new Set(),cells=new Map();

/* ---------- Cena ---------- */
const ren=new T.WebGLRenderer({canvas:$('gl'),antialias:false});
ren.setPixelRatio(Math.min(devicePixelRatio,1.5));
const scene=new T.Scene(),cam=new T.PerspectiveCamera(70,1,.5,90000),rig=new T.Object3D(),bgc=new T.Color(0x000005);
rig.rotation.order='YXZ';rig.add(cam);scene.add(rig);scene.background=bgc;
const rs=()=>{ren.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};
addEventListener('resize',rs);rs();
const amb=new T.AmbientLight(0x778099,.9),starL=new T.PointLight(0xffffff,1.8,0,0),sun=new T.DirectionalLight(0xffffff,1);
sun.position.set(300,500,200);sun.visible=false;scene.add(amb,starL,sun);
const sp=new Float32Array(3600);
for(let i=0;i<1200;i++){const u=Math.random()*2-1,a=Math.random()*6.283,s=Math.sqrt(1-u*u);sp[i*3]=s*Math.cos(a)*40000;sp[i*3+1]=u*40000;sp[i*3+2]=s*Math.sin(a)*40000}
const sgeo=new T.BufferGeometry();sgeo.setAttribute('position',new T.BufferAttribute(sp,3));
const stars=new T.Points(sgeo,new T.PointsMaterial({size:1.6,sizeAttenuation:false,fog:false}));scene.add(stars);
const sysG=new T.Group(),surfG=new T.Group();surfG.visible=false;scene.add(sysG,surfG);
const ship=new T.Group(),shipMat=new T.MeshLambertMaterial({color:SH[0].c});
const hullM=new T.Mesh(new T.ConeGeometry(2,8,6).rotateX(-Math.PI/2),shipMat),wing=new T.Mesh(new T.BoxGeometry(10,.3,3),shipMat);
wing.position.z=1;ship.add(hullM,wing);scene.add(ship);

/* ---------- Sistema estelar ---------- */
const astMat=new T.MeshLambertMaterial({color:0x777066,flatShading:true});
const foeGeo=new T.ConeGeometry(6,22,5).rotateX(Math.PI/2),foeMat=new T.MeshLambertMaterial({color:0xcc2222});
function buildSys(id){
  sysG.traverse(o=>o.geometry&&o.geometry.dispose());
  while(sysG.children.length)sysG.remove(sysG.children[0]);
  ast=[];foes=[];others=[];
  const r=rng(id*7919+13);
  sys={id,name:'SIS-'+id.toString(36).toUpperCase(),col:new T.Color().setHSL(r()*.12+(r()<.5?0:.55),.8,.65),pl:[]};
  starL.color.copy(sys.col);
  sysG.add(new T.Mesh(new T.SphereGeometry(450,20,14),new T.MeshBasicMaterial({color:sys.col,fog:false})));
  sys.st=new T.Vector3((r()-.5)*5000,(r()-.5)*800,-3500-r()*2500);
  stationG=new T.Group();stationG.position.copy(sys.st);
  stationG.add(new T.Mesh(new T.TorusGeometry(220,26,8,28),new T.MeshLambertMaterial({color:0x8899aa})),
    new T.Mesh(new T.SphereGeometry(50,12,10),new T.MeshBasicMaterial({color:0x66ffff,transparent:true,opacity:.55})),
    new T.Mesh(new T.BoxGeometry(14,14,300),new T.MeshLambertMaterial({color:0x667788})));
  sysG.add(stationG);
  const n=2+Math.floor(r()*3);
  for(let i=0;i<n;i++){
    const rad=700+r()*900,a=r()*6.283,d=7000+i*5500+r()*2000,hu=r(),temp=Math.round(-70+r()*190),tox=r()<.4?Math.round(20+r()*80):0;
    const col=new T.Color().setHSL(hu,.5,.45),atm=new T.Color().setHSL((hu+.08)%1,.6,.6);
    const p={name:sys.name+'-'+String.fromCharCode(65+i),rad,pos:new T.Vector3(Math.cos(a)*d,(r()-.5)*600,Math.sin(a)*d),col,atm,temp,tox,seed:Math.floor(r()*1e6)};
    p.haz=tox/100*1.2+Math.max(0,Math.abs(temp-20)-35)/80;
    p.dng=p.haz<.3?'Baixo':p.haz<.8?'Moderado':p.haz<1.4?'Alto':'Extremo';
    const m=new T.Mesh(new T.SphereGeometry(rad,28,18),new T.MeshLambertMaterial({color:col}));
    m.add(new T.Mesh(new T.SphereGeometry(rad*1.07,20,14),new T.MeshBasicMaterial({color:atm,transparent:true,opacity:.22,side:T.BackSide,depthWrite:false})));
    m.position.copy(p.pos);sysG.add(m);p.mesh=m;sys.pl.push(p);
  }
  for(let i=0;i<40;i++){
    const m=new T.Mesh(new T.IcosahedronGeometry(10+r()*30,0),astMat),d=new T.Vector3(r()-.5,r()-.5,r()-.5).normalize().multiplyScalar(600+r()*1800);
    m.position.copy(sys.st).add(d);m.rotation.set(r()*6,r()*6,0);m.userData.hp=3;ast.push(m);sysG.add(m);
  }
  const cg=new T.Mesh(new T.BoxGeometry(50,26,150),new T.MeshLambertMaterial({color:0x66aa66})),pt=new T.Mesh(foeGeo,new T.MeshLambertMaterial({color:0x3377dd}));
  cg.userData={v:new T.Vector3(8,0,-10),nm:'Cargueiro',cr:40};pt.userData={v:new T.Vector3(-12,0,6),nm:'Patrulha',cr:30};
  cg.position.copy(sys.st).add(new T.Vector3(500,100,700));pt.position.copy(sys.st).add(new T.Vector3(-600,50,900));
  others.push(cg,pt);sysG.add(cg,pt);
}

/* ---------- Superfície procedural ---------- */
const TS=64,TW=1000;
const terr=new T.Mesh(new T.PlaneGeometry(TW,TW,TS,TS).rotateX(-Math.PI/2),new T.MeshLambertMaterial({vertexColors:true}));
terr.geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(terr.geometry.attributes.position.count*3),3));surfG.add(terr);
const Hf=(x,z)=>(fbm(x*.0035,z*.0035,planet.seed)-.42)*180+(fbm(x*.03,z*.03,planet.seed+3)-.5)*8;
let tcx=1e9,tcz=1e9;
function terrain(x,z){
  const cx=Math.round(x/100)*100,cz=Math.round(z/100)*100;if(cx===tcx&&cz===tcz)return;tcx=cx;tcz=cz;terr.position.set(cx,0,cz);
  const pa=terr.geometry.attributes.position,co=terr.geometry.attributes.color,c=planet.col;
  for(let i=0;i<pa.count;i++){const h=Hf(cx+pa.getX(i),cz+pa.getZ(i)),k=Math.min(1.2,Math.max(.4,.55+(h+60)/200));pa.setY(i,h);co.setXYZ(i,c.r*k,c.g*k,c.b*k)}
  pa.needsUpdate=co.needsUpdate=true;terr.geometry.computeVertexNormals();
}
const geos={c:new T.ConeGeometry(1.2,5,5),fe:new T.DodecahedronGeometry(2.2),na:new T.OctahedronGeometry(2.2),h2:new T.IcosahedronGeometry(2)},mats={},hls={};
RK.forEach(k=>{mats[k]=new T.MeshLambertMaterial({color:R[k].col,emissive:R[k].col,emissiveIntensity:.15});hls[k]=new T.MeshBasicMaterial({color:R[k].col,depthTest:false,transparent:true,opacity:.9})});
function fillCells(x,z){
  const ci=Math.floor(x/50),cj=Math.floor(z/50);
  for(const[k,a]of cells)if(Math.abs(a.i-ci)>5||Math.abs(a.j-cj)>5){a.m.forEach(m=>surfG.remove(m));cells.delete(k)}
  for(let i=ci-4;i<=ci+4;i++)for(let j=cj-4;j<=cj+4;j++){
    const k=i+','+j;if(cells.has(k))continue;const ms=[],n=Math.floor(h2(i,j,planet.seed)*3.2);
    for(let q=0;q<n;q++){
      const id=planet.seed+':'+k+':'+q;if(gone.has(id))continue;
      const t=RK[Math.floor(h2(i*7+q,j,planet.seed+1)*4)],px=(i+h2(i,j+q,planet.seed+2))*50,pz=(j+h2(i+q,j,planet.seed+4))*50;
      const m=new T.Mesh(geos[t],mats[t]);m.position.set(px,Hf(px,pz)+1.5,pz);m.rotation.y=q*2;m.userData={t,hp:1.2+(t==='h2'?.8:0),id};surfG.add(m);ms.push(m);
    }
    cells.set(k,{i,j,m:ms});
  }
}
let lastCell='';
function enterSurface(p){
  planet=p;S.mode='atmo';landed=false;sysG.visible=false;stars.visible=false;surfG.visible=true;sun.visible=true;starL.visible=false;
  cells.forEach(a=>a.m.forEach(m=>surfG.remove(m)));cells.clear();tcx=tcz=1e9;lastCell='';
  ship.position.set(0,600,0);spd=Math.min(spd,200);
  scene.fog=new T.Fog(p.atm,60,Math.max(250,700-p.tox*3));bgc.copy(p.atm).multiplyScalar(.85);
  terrain(0,0);fillCells(0,0);toast('Entrando na atmosfera de '+p.name);
}
function leaveSurface(){
  surfG.visible=false;sysG.visible=true;stars.visible=true;sun.visible=false;starL.visible=true;scene.fog=null;bgc.set(0x000005);
  if(planet)ship.position.copy(planet.pos).add(new T.Vector3(0,planet.rad*1.3,0));
  S.mode='space';landed=false;
}

/* ---------- Utilidades ---------- */
const toast=m=>{const d=document.createElement('div');d.textContent=m;$('notes').prepend(d);setTimeout(()=>d.remove(),4000)};
const beam=new T.Mesh(new T.CylinderGeometry(.07,.07,1,5).translate(0,.5,0).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:0x66ffee}));
beam.visible=false;beam.frustumCulled=false;scene.add(beam);
const ray=new T.Raycaster(),_v=new T.Vector3(),_q=new T.Quaternion();
function zap(list,range,off){
  rig.updateMatrixWorld(true);ray.setFromCamera({x:0,y:0},cam);ray.far=range;
  const h=ray.intersectObjects(list,false)[0];cam.getWorldPosition(_v);cam.getWorldQuaternion(_q);
  const s=_v.clone().add(off.clone().applyQuaternion(_q)),e=h?h.point:ray.ray.at(Math.min(range,60),new T.Vector3());
  beam.position.copy(s);beam.lookAt(e);beam.scale.z=Math.max(.1,s.distanceTo(e));beam.visible=true;return h&&h.object;
}
function collect(t,a){S.inv[t]=Math.min(500,S.inv[t]+a);toast('+'+a+' '+R[t].n)}
function hit(n,msg){
  hitT=performance.now()/1000;
  if(P.sh>0)P.sh=Math.max(0,P.sh-n);else P.hull-=n*.5;
  document.body.classList.add('hit');setTimeout(()=>document.body.classList.remove('hit'),150);
  if(msg)toast(msg);if(P.hull<=0)die('Nave destruída.');
}
function die(m){
  toast(m+' Resgate cobrou 20% dos créditos.');S.cr=Math.floor(S.cr*.8);
  P.life=P.prot=100;P.sh=mxSh();P.hull=100;P.fuel=Math.max(P.fuel,40);
  if(surfG.visible)leaveSurface();
  foes.forEach(f=>sysG.remove(f));foes=[];
  ship.position.copy(sys.st).add(new T.Vector3(0,0,900));ship.quaternion.identity();spd=thr=0;S.mode='space';
}
function spawnFoe(){
  const m=new T.Mesh(foeGeo,foeMat),d=new T.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize().multiplyScalar(1800);
  m.position.copy(ship.position).add(d);m.userData={hp:6,cd:2};foes.push(m);sysG.add(m);toast('⚠ Piratas detectados!');
}

/* ---------- Ações ---------- */
function scan(){
  if(S.mode==='foot'){
    let c=0;cells.forEach(a=>a.m.forEach(m=>{if(m.position.distanceTo(foot)<160&&!m.userData.sc){m.userData.sc=1;c++;S.cr+=8;
      m.material=hls[m.userData.t];m.renderOrder=9;setTimeout(()=>{m.material=mats[m.userData.t];m.renderOrder=0},8000)}}));
    if(!planet.cat){planet.cat=1;S.cr+=60;toast('Planeta '+planet.name+' catalogado +60 cr')}
    toast(c?c+' descobertas catalogadas (+'+c*8+' cr)':'Nada novo por perto');
  }else if(S.mode==='space'){
    let c=0;others.forEach(o=>{if(!o.userData.sc&&o.position.distanceTo(ship.position)<3500){o.userData.sc=1;S.cr+=o.userData.cr;c++;toast(o.userData.nm+': comunicação +'+o.userData.cr+' cr')}});
    if(!c)toast('Sistema '+sys.name+': '+sys.pl.length+' planetas');
  }else toast('Desembarque para usar o visor');
}
function toggleEnter(){
  if(S.mode==='atmo'){
    if(!landed)return toast('Pouse a nave primeiro');
    const e=new T.Euler().setFromQuaternion(ship.quaternion,'YXZ');fy=e.y;fp=0;foot.set(ship.position.x+7,0,ship.position.z);S.mode='foot';
  }else if(S.mode==='foot'){
    if(foot.distanceTo(ship.position)>40)return toast('Muito longe da nave');S.mode='atmo';landed=true;
  }
}
function use(i){
  const k=RK[i],o={c:[2,()=>P.life=Math.min(100,P.life+25),'Suporte de vida +25'],na:[2,()=>P.prot=Math.min(mxProt(),P.prot+25),'Proteção +25'],h2:[3,()=>P.fuel=Math.min(100,P.fuel+20),'Combustível +20'],fe:[3,()=>P.hull=Math.min(100,P.hull+15),'Casco +15']}[k];
  if(S.inv[k]<o[0])return toast('Faltam '+R[k].n);S.inv[k]-=o[0];o[1]();toast(o[2]);
}
function dock(){S.mode='dock';paused=true;spd=thr=0;term()}
function term(){
  let h='<h2>TERMINAL GALÁCTICO</h2><p>Créditos: '+S.cr+' · Nave: '+SH[S.ship].n+'</p>';
  RK.forEach(k=>{h+='<button data-sell="'+k+'">Vender '+R[k].n+' ('+S.inv[k]+') → '+Math.floor(S.inv[k]*R[k].v*F().tr)+' cr</button>'});
  [['suit','Exotraje (proteção +25)'],['tool','Multi-Ferramenta (mineração +50%)'],['ship','Nave (velocidade/escudo)']].forEach(([k,n])=>{
    const l=S.up[k];h+=l>=5?'<button disabled>'+n+' — MÁX</button>':'<button data-up="'+k+'">'+n+' nv'+l+' → '+(l+1)+' · '+250*(l+1)+' cr</button>'});
  h+='<button data-fix="1">Reparos, escudo e combustível · 30 cr</button>';
  h+=S.ship<SH.length-1?'<button data-ship="1">Trocar para '+SH[S.ship+1].n+' · 1200 cr</button>':'';
  h+='<button data-undock="1">DESATRACAR</button>';$('term').innerHTML=h;$('term').classList.remove('hide');
}
function sell(k){
  const n=S.inv[k];if(!n)return;S.cr+=Math.floor(n*R[k].v*F().tr);S.inv[k]=0;
  if(dirv&&dirv.r===k&&n>=dirv.n){S.cr+=200;toast('Diretriz cumprida: +200 cr');newDir()}
  term();
}
function buy(c,fn){if(S.cr<c)return toast('Créditos insuficientes');S.cr-=c;fn();term()}
function newDir(){if(!F().mind)return dirv=null;dirv={r:RK[Math.floor(Math.random()*4)],n:15+Math.floor(Math.random()*20)}}
function openMap(){
  if(S.mode!=='space')return toast('Hyperdrive só no espaço profundo');
  let h='<h2>MAPA GALÁCTICO</h2><p>Salto custa 25 de combustível · atual: '+Math.floor(P.fuel)+'</p>';
  for(let k=1;k<=8;k++){const id=Math.floor(h2(S.id,k,99)*1e6)+1,c=new T.Color().setHSL(h2(id,1,5)*.12+(h2(id,2,5)<.5?0:.55),.8,.65);
    h+='<button data-jump="'+id+'"><span style="color:#'+c.getHexString()+'">●</span> SIS-'+id.toString(36).toUpperCase()+'<small>Seed '+id+'</small></button>'}
  h+='<div class="row"><input id="seed" type="number" placeholder="Seed manual"><button data-jump="manual" style="width:80px">IR</button></div><button data-close="1">FECHAR</button>';
  $('map').innerHTML=h;$('map').classList.remove('hide');paused=true;
}
function jump(id){
  if(P.fuel<25)return toast('Combustível insuficiente (use Di-hidrogênio)');
  P.fuel-=25;S.id=id;buildSys(id);ship.position.copy(sys.st).add(new T.Vector3(0,0,900));ship.quaternion.identity();spd=thr=0;
  $('map').classList.add('hide');paused=false;toast('Salto concluído: '+sys.name);
}
function start(f){
  S.fac=f;S.id=Math.floor(Math.random()*9e5)+1;buildSys(S.id);S.mode='space';paused=false;
  P.sh=mxSh();ship.position.copy(sys.st).add(new T.Vector3(0,0,900));newDir();
  $('menu').classList.add('hide');$('hud').classList.remove('hide');toast('Bem-vindo, comandante');
}

/* ---------- Entrada ---------- */
function press(k){
  K[k]=true;
  if(paused)return;
  if(k==='e')toggleEnter();else if(k==='m')openMap();else if(k==='v')third=!third;else if(k==='q')scan();else if('1234'.includes(k)&&k.length===1)use(k-1);
}
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(!e.repeat)press(k);if(k.startsWith('arrow')||k===' ')e.preventDefault()});
addEventListener('keyup',e=>K[e.key.toLowerCase()]=false);
document.querySelectorAll('#btns button').forEach(b=>{
  const k=b.dataset.k;b.addEventListener('pointerdown',e=>{e.preventDefault();press(k)});
  ['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>K[k]=false));
});
let drag=null;const cv=$('gl');
cv.addEventListener('pointerdown',e=>{drag=e.pointerId;cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(drag===e.pointerId){lx+=e.movementX||0;ly+=e.movementY||0}});
['pointerup','pointercancel'].forEach(ev=>cv.addEventListener(ev,()=>drag=null));
const joy=$('joy'),knob=$('knob');let jp=null;
const jmove=e=>{const r=joy.getBoundingClientRect();let x=(e.clientX-r.left-55)/45,y=(e.clientY-r.top-55)/45;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}J.x=x;J.y=y;knob.style.transform='translate('+x*35+'px,'+y*35+'px)'};
joy.addEventListener('pointerdown',e=>{jp=e.pointerId;joy.setPointerCapture(jp);jmove(e)});
joy.addEventListener('pointermove',e=>{if(jp===e.pointerId)jmove(e)});
['pointerup','pointercancel'].forEach(ev=>joy.addEventListener(ev,()=>{jp=null;J.x=J.y=0;knob.style.transform=''}));
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-f],[data-sell],[data-up],[data-fix],[data-ship],[data-undock],[data-jump],[data-close],[data-u]');if(!b)return;const d=b.dataset;
  if(d.f)start(d.f);
  else if(d.sell)sell(d.sell);
  else if(d.up)buy(250*(S.up[d.up]+1),()=>{S.up[d.up]++;if(d.up==='ship')P.sh=mxSh()});
  else if(d.fix)buy(30,()=>{P.sh=mxSh();P.hull=100;P.fuel=100;P.life=100;P.prot=mxProt()});
  else if(d.ship)buy(1200,()=>{S.ship++;shipMat.color.setHex(SH[S.ship].c);P.sh=mxSh()});
  else if(d.undock){$('term').classList.add('hide');ship.position.copy(sys.st).add(new T.Vector3(0,0,300));ship.quaternion.identity();S.mode='space';paused=false}
  else if(d.jump){const id=d.jump==='manual'?Math.abs(parseInt($('seed').value))||1:+d.jump;jump(id)}
  else if(d.close){$('map').classList.add('hide');paused=false}
  else if(d.u!==undefined)use(+d.u);
});

/* ---------- Voo ---------- */
const FW=new T.Vector3(),_n=new T.Vector3();
function fly(dt){
  const f=F(),space=S.mode==='space';
  const yaw=(K.a?1:0)-(K.d?1:0)-J.x,pitch=(K.arrowup?1:0)-(K.arrowdown?1:0)-J.y;
  ship.rotateY(yaw*dt*1.3-lx*.004);ship.rotateX(pitch*dt*1.1-ly*.004);
  if(K.w)thr=Math.min(1,thr+dt*.8);if(K.s)thr=Math.max(0,thr-dt*1.2);
  let maxV=140*f.spd*(1+.2*S.up.ship)*(1+.15*S.ship),tg=thr*maxV,near=null,nd=1e9;
  if(space){
    sys.pl.forEach(p=>{const d=ship.position.distanceTo(p.pos);if(d<nd){nd=d;near=p}});
    if(K.shift&&P.fuel>1){tg=2200;P.fuel-=dt*4}
    if(near&&nd<near.rad*2.5)tg=Math.min(tg,Math.max(120,(nd-near.rad)*.4));
    const t=near?Math.max(0,1-(nd-near.rad)/(near.rad*1.5)):0;bgc.set(0x000005).lerp(near?near.atm:bgc,t*.6);
    if(near&&nd<near.rad*1.15)return enterSurface(near);
    if(ship.position.distanceTo(sys.st)<70)return dock();
  }else tg=Math.min(tg,260);
  if(landed){spd=0;if(K.w){landed=false;thr=.3}}else{spd+=(tg-spd)*Math.min(1,dt*1.5);FW.set(0,0,-1).applyQuaternion(ship.quaternion);ship.position.addScaledVector(FW,spd*dt)}
  if(!space){
    const g=Hf(ship.position.x,ship.position.z)+4;
    if(ship.position.y<g){
      ship.position.y=g;if(spd>170)hit(25,'Colisão com o terreno!');
      spd=thr=0;if(!landed){landed=true;toast('Pouso concluído — E para sair')}
      const e=new T.Euler().setFromQuaternion(ship.quaternion,'YXZ');ship.quaternion.setFromEuler(new T.Euler(0,e.y,0,'YXZ'));
    }
    if(ship.position.y>1000)return leaveSurface();
    terrain(ship.position.x,ship.position.z);const c=Math.floor(ship.position.x/50)+','+Math.floor(ship.position.z/50);if(c!==lastCell){lastCell=c;fillCells(ship.position.x,ship.position.z)}
    P.prot=Math.min(mxProt(),P.prot+8*dt);P.life=Math.min(100,P.life+4*dt);
  }
  rig.position.copy(ship.position);rig.quaternion.copy(ship.quaternion);
  cam.position.set(0,third?5:.7,third?18:-1);ship.visible=third;
  $('cross').classList.toggle('fire',!!K.f);
  if(K.f&&space){
    const o=zap(ast.concat(foes),2000,new T.Vector3(0,-.6,-3));
    if(o){
      if(o.userData.hp!==undefined){o.userData.hp-=dt*2*f.dmg*(1+.1*S.ship);
        if(o.userData.hp<=0){
          if(ast.includes(o)){ast.splice(ast.indexOf(o),1);collect('fe',6+Math.floor(Math.random()*6));if(Math.random()<.3)collect('h2',3)}
          else{foes.splice(foes.indexOf(o),1);S.cr+=80;toast('Pirata destruído +80 cr')}
          sysG.remove(o);
        }}
    }
  }
}
function walk(dt){
  fy-=lx*.004+((K.arrowright?1:0)-(K.arrowleft?1:0))*dt*1.6;fp=Math.max(-1.4,Math.min(1.4,fp-ly*.004+((K.arrowup?1:0)-(K.arrowdown?1:0))*dt*1.2));
  const fw=(K.w?1:0)-(K.s?1:0)-J.y,sd=(K.d?1:0)-(K.a?1:0)+J.x,s=(K.shift?22:11)*dt;
  foot.x+=(-Math.sin(fy)*fw+Math.cos(fy)*sd)*s;foot.z+=(-Math.cos(fy)*fw-Math.sin(fy)*sd)*s;
  terrain(foot.x,foot.z);foot.y=Hf(foot.x,foot.z)+1.8;
  const c=Math.floor(foot.x/50)+','+Math.floor(foot.z/50);if(c!==lastCell){lastCell=c;fillCells(foot.x,foot.z)}
  rig.position.copy(foot);rig.rotation.set(fp,fy,0);cam.position.set(0,0,0);ship.visible=true;
  const hz=planet.haz/(1+.3*S.up.suit);P.prot=Math.max(0,P.prot-hz*1.2*dt);P.life-=.15*dt;
  if(P.prot<=0&&hz>0)P.life-=3*dt;if(P.life<=0)die('Você sucumbiu ao ambiente.');
  $('cross').classList.toggle('fire',!!K.f);
  if(K.f){
    const l=[];cells.forEach(a=>l.push(...a.m));const o=zap(l,45,new T.Vector3(.3,-.3,-.5));
    if(o){o.userData.hp-=dt*(1+.5*S.up.tool);
      if(o.userData.hp<=0){const t=o.userData.t;surfG.remove(o);gone.add(o.userData.id);cells.forEach(a=>{const i=a.m.indexOf(o);if(i>=0)a.m.splice(i,1)});collect(t,3+Math.floor(Math.random()*3)+S.up.tool)}}
  }
}
function world(dt){
  stationG.children[0].rotation.z+=dt*.2;
  if(S.mode==='space'){
    spT-=dt;if(spT<=0&&foes.length<3){spT=25+Math.random()*20;spawnFoe()}
    foes.forEach(m=>{const d=ship.position.distanceTo(m.position);m.lookAt(ship.position);if(d>350)m.translateZ(110*dt);
      m.userData.cd-=dt;if(d<900&&m.userData.cd<=0){m.userData.cd=1.3;hit(6,'Sob ataque!')}});
    others.forEach(m=>m.position.addScaledVector(m.userData.v,dt));
  }
  if(performance.now()/1000-hitT>5)P.sh=Math.min(mxSh(),P.sh+6*dt);
  stars.position.copy(rig.position);
}

/* ---------- HUD ---------- */
const rc=$('radar').getContext('2d'),UY=new T.Vector3(0,1,0);
function radar(){
  rc.clearRect(0,0,120,120);rc.strokeStyle='#0ff6';rc.beginPath();rc.arc(60,60,58,0,6.3);rc.moveTo(60,2);rc.lineTo(60,118);rc.moveTo(2,60);rc.lineTo(118,60);rc.stroke();
  const ft=S.mode==='foot',rg=ft?150:4500,q=ft?new T.Quaternion().setFromAxisAngle(UY,fy).invert():ship.quaternion.clone().invert(),o=ft?foot:ship.position;
  const dot=(p,c,s)=>{const v=p.clone().sub(o).applyQuaternion(q);let x=v.x/rg,z=v.z/rg;const l=Math.hypot(x,z);if(l>1){x/=l;z/=l}rc.fillStyle=c;rc.fillRect(60+x*56-s/2,60+z*56-s/2,s,s)};
  if(ft){cells.forEach(a=>a.m.forEach(m=>dot(m.position,'#'+R[m.userData.t].col.toString(16).padStart(6,'0'),3)));dot(ship.position,'#fff',5)}
  else if(S.mode==='space'){dot(sys.st,'#fff',5);sys.pl.forEach(p=>dot(p.pos,'#4af',6));foes.forEach(m=>dot(m.position,'#f44',4));ast.forEach(m=>dot(m.position,'#888',2));others.forEach(m=>dot(m.position,'#4f4',4))}
}
function hud(dt){
  $('b-prot').style.width=P.prot/mxProt()*100+'%';$('b-life').style.width=Math.max(0,P.life)+'%';$('b-fuel').style.width=P.fuel+'%';
  $('b-sh').style.width=P.sh/mxSh()*100+'%';$('b-hull').style.width=Math.max(0,P.hull)+'%';
  if((fr++%3)===0&&S.mode!=='menu')radar();
  if((tick+=dt)<.3)return;tick=0;
  let i=sys?'<b>'+sys.name+'</b> · '+SH[S.ship].n+' · '+Math.round(spd)+' u/s<br>':'';
  if(planet&&(S.mode==='atmo'||S.mode==='foot'))i+=planet.name+' · '+planet.temp+'°C · Toxicidade '+planet.tox+'% · Perigo '+planet.dng;
  else if(S.mode==='space')i+='Espaço profundo · Estação: '+Math.round(ship.position.distanceTo(sys.st))+' m';
  $('info').innerHTML=i;
  $('inv').innerHTML=RK.map((k,j)=>'<span data-u="'+j+'">'+(j+1)+'· '+R[k].n.slice(0,4)+' '+S.inv[k]+'</span>').join('')+'<span class="cr">'+S.cr+' cr</span>';
  $('dir').textContent=dirv?'DIRETRIZ DA MENTE COLETIVA: entregar '+dirv.n+' '+R[dirv.r].n+' no terminal':'';
  $('btn-e').textContent=S.mode==='foot'?'ENTRAR':'SAIR';
}

/* ---------- Loop ---------- */
function loop(t){
  requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000||.016);last=t;beam.visible=false;
  if(S.mode!=='menu'){
    if(!paused){if(S.mode==='foot')walk(dt);else fly(dt);if(!paused)world(dt)}
    hud(dt);
  }
  lx=ly=0;ren.render(scene,cam);
}
requestAnimationFrame(loop);
})();
