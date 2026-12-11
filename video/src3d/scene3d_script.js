import * as THREE from './three.module.js';
const W0=1080,H0=1920, DUR=43.6;
// ---- world: orig screenshot px (~1 m). three: X = x-603, Z = y-1325
const OX=603, OZ=1325, TW=1206, TH=1690, TY0=480;
const P=(x,y)=>[x-OX,y-OZ];
const PIN=[600,1515], HEL=[694,1724], FAT=[982,1826];
// ---- helpers
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=x=>{x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};
const eOut=x=>1-Math.pow(1-clamp(x),3);
const eBack=x=>{x=clamp(x);const c1=1.5,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)};
const ramp=(t,a,b)=>clamp((t-a)/(b-a));
const env=(t,a,b,fi=.6,fo=.45)=>eOut(ramp(t,a,a+fi))*(1-ease(ramp(t,b-fo,b)));
function mono(ts,vs,t){const n=ts.length;if(t<=ts[0])return vs[0];if(t>=ts[n-1])return vs[n-1];
  const d=[],m=[];for(let i=0;i<n-1;i++)d.push((vs[i+1]-vs[i])/(ts[i+1]-ts[i]));
  m[0]=0;m[n-1]=0;for(let i=1;i<n-1;i++)m[i]=(d[i-1]*d[i]<=0)?0:(d[i-1]+d[i])/2;
  for(let i=0;i<n-1;i++){if(d[i]===0){m[i]=m[i+1]=0;continue;}const a=m[i]/d[i],b=m[i+1]/d[i],s=a*a+b*b;if(s>9){const k=3/Math.sqrt(s);m[i]=k*a*d[i];m[i+1]=k*b*d[i];}}
  let i=0;while(t>ts[i+1])i++;const h=ts[i+1]-ts[i],u=(t-ts[i])/h;
  return (2*u**3-3*u**2+1)*vs[i]+(u**3-2*u**2+u)*h*m[i]+(-2*u**3+3*u**2)*vs[i+1]+(u**3-u**2)*h*m[i+1];}
// camera keys: t, targetX, targetY(orig), dist, pitch(deg below horizon), azimuth(deg, 0 = looking north)
const CAM=[[0,600,1480,1250,64,-14],[4.3,605,1495,1120,60,-22],[8.6,650,1560,950,52,-40],
 [13.2,790,1735,560,30,-64],[16.2,805,1745,430,24,-58],[18.2,790,1735,520,29,-68],[21.0,640,1560,560,36,-54],[22.9,600,1515,330,30,-45],[27.95,600,1515,300,27,-75],
 [32.1,640,1565,760,44,-80],[43.6,640,1575,860,50,-110]];
const camAt=t=>{const ts=CAM.map(k=>k[0]);return [1,2,3,4,5].map(j=>mono(ts,CAM.map(k=>k[j]),t));};

// ---- three setup
const canvas=document.getElementById('gl');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1); renderer.setSize(W0,H0,false);
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
const scene=new THREE.Scene();
const SKY=new THREE.Color(0x2b3138); scene.background=SKY; scene.fog=new THREE.Fog(0x3a3f44,900,2300);
const cam=new THREE.PerspectiveCamera(56,W0/H0,5,6000);
scene.add(new THREE.HemisphereLight(0xdfe8ff,0x5a4a32,1.25));
const sun=new THREE.DirectionalLight(0xfff1d6,2.4); sun.position.set(-500,650,450); sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048); Object.assign(sun.shadow.camera,{left:-500,right:500,top:500,bottom:-500,near:10,far:2500});
sun.shadow.bias=-0.0008; scene.add(sun); scene.add(sun.target);
// ground
const tex=await new THREE.TextureLoader().loadAsync('map3d.jpg'); tex.colorSpace=THREE.SRGBColorSpace; tex.anisotropy=16;
const ground=new THREE.Mesh(new THREE.PlaneGeometry(TW,TH),new THREE.MeshStandardMaterial({map:tex,roughness:1,metalness:0}));
ground.rotation.x=-Math.PI/2; ground.position.set(TW/2-OX,0,TY0+TH/2-OZ); ground.receiveShadow=true; scene.add(ground);
const outer=new THREE.Mesh(new THREE.PlaneGeometry(9000,9000),new THREE.MeshStandardMaterial({color:0x26241e,roughness:1}));
outer.rotation.x=-Math.PI/2; outer.position.y=-0.5; scene.add(outer);

// ---- text texture helper
function textTex(txt,{w=1024,h=256,bg=null,fg='#fff',font='800 150px Inter',stroke=null}={}){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
  if(bg){g.fillStyle=bg;g.fillRect(0,0,w,h);} g.font=font;g.textAlign='center';g.textBaseline='middle';
  if(stroke){g.lineWidth=10;g.strokeStyle=stroke;g.strokeText(txt,w/2,h/2+6);} g.fillStyle=fg;g.fillText(txt,w/2,h/2+6);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
const M=(c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.7,metalness:.05},o));
const box=(w,h,d,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.castShadow=true;m.receiveShadow=true;return m;};
const S=2.0; // stylised scale for legibility

function car(col,truck=false){const g=new THREE.Group(); const s=new THREE.Group(); s.scale.setScalar(4.4); g.add(s);
  const paint=M(col,{roughness:.35,metalness:.35}), dark=M(0x1b1f24,{roughness:.3,metalness:.4}), tyre=M(0x111111,{roughness:.9});
  if(!truck){const b=box(1.9,0.75,4.4,paint); b.position.y=0.7; s.add(b); const c=box(1.65,0.62,2.3,dark); c.position.set(0,1.38,-0.25); s.add(c);
    const rf=box(1.5,0.08,2.0,paint); rf.position.set(0,1.72,-0.25); s.add(rf);}
  else{const cab=box(2.3,2.2,2.2,paint); cab.position.set(0,1.45,3.4); s.add(cab); const ws=box(2.0,0.8,0.1,dark); ws.position.set(0,1.9,4.52); s.add(ws);
    const tr=box(2.5,2.8,8.8,M(0xf2f2f0,{roughness:.6})); tr.position.set(0,1.8,-2.4); s.add(tr);}
  const L=truck?4.2:1.4; for(const sx of [-1,1])for(const sz of [-L,L]){const w=new THREE.Mesh(new THREE.CylinderGeometry(0.36,0.36,0.3,12),tyre); w.rotation.z=Math.PI/2; w.position.set(sx*(truck?1.1:0.92),0.36,sz); s.add(w);}
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;}); scene.add(g); return g;}

// ---- Helios gas station
const hel=new THREE.Group(); {
  const [x,z]=P(817.1,1747.4); hel.position.set(x,0,z); hel.rotation.y=0.5586;
  const s=new THREE.Group(); s.scale.setScalar(S); hel.add(s);
  // canopy
  const cw=40,cd=22,ch=7;
  const fasciaMat=M(0xF2C200,{roughness:.5});
  {const r=box(cw,1.6,cd,M(0xe9e9e9)); r.position.set(0,ch,0); s.add(r);}
  for(const [w,d,x,z] of [[cw+0.6,0.5,0,cd/2],[cw+0.6,0.5,0,-cd/2],[0.5,cd+0.6,cw/2,0],[0.5,cd+0.6,-cw/2,0]]){
    const f=box(w,1.6,d,fasciaMat); f.position.set(x,ch+1.5,z); s.add(f);
    const b=box(w+0.1,0.6,d+0.1,M(0x1f5fd6)); b.position.set(x,ch+0.45,z); s.add(b);}
  {const top=box(cw-0.2,0.3,cd-0.2,M(0xd9dcdf)); top.position.set(0,ch+1.0,0); s.add(top);}
  // logo on front fascia (south side = +z)
  const lg=new THREE.Mesh(new THREE.PlaneGeometry(16,2.2),new THREE.MeshBasicMaterial({map:textTex('helios',{bg:'#1f5fd6',font:'italic 800 170px Inter'})}));
  lg.position.set(0,ch+1.5,cd/2+0.6); s.add(lg); const lg2=lg.clone(); lg2.position.set(0,ch+1.5,-cd/2-0.6); lg2.rotation.y=Math.PI; s.add(lg2);
  {const ap=new THREE.Mesh(new THREE.PlaneGeometry(70,67),M(0x8e8f8c,{roughness:.95})); ap.rotation.x=-Math.PI/2; ap.position.set(0,0.12,0.5); ap.receiveShadow=true; s.add(ap);
   for(const ex of [-28,28]){const e=new THREE.Mesh(new THREE.PlaneGeometry(0.5,12),new THREE.MeshBasicMaterial({color:0xf2f2f2})); e.rotation.x=-Math.PI/2; e.position.set(ex,0.16,-27); s.add(e);}
   const kb=box(70,0.5,0.6,M(0xd8d8d0)); kb.position.set(0,0.25,34); s.add(kb);}
  // pump islands + columns
  for(const px of [-10,10]){const col=box(2.2,ch,2.2,M(0x1f5fd6)); col.position.set(px,ch/2,0); s.add(col);
    const isl=box(6,0.6,2.6,M(0xcfcfcf)); isl.position.set(px,0.3,0); s.add(isl);
    const pump=box(1.4,2.4,1,M(0xf4f4f4)); pump.position.set(px+2.2,1.5,0); s.add(pump);}
  // shop building (west, set back)
  const shop=box(30,5.5,12,M(0xa9adb3)); shop.position.set(0,2.75,24); s.add(shop);
  const glass=new THREE.Mesh(new THREE.PlaneGeometry(14,3),M(0x2b3d52,{roughness:.15,metalness:.6})); glass.position.set(-3,2.4,17.97); glass.rotation.y=Math.PI; s.add(glass);
  const strip=box(30.2,0.9,0.4,M(0x1f5fd6)); strip.position.set(0,5.0,17.9); s.add(strip);
  const pole=box(1,16,1,M(0x9aa0a6)); pole.position.set(-25,8,-13); s.add(pole);
  const sign=box(5,6,0.8,M(0x1f5fd6)); sign.position.set(-25,17,-13); sign.rotation.y=-0.6; s.add(sign);
  const st=new THREE.Mesh(new THREE.PlaneGeometry(4.4,1.4),new THREE.MeshBasicMaterial({map:textTex('helios',{bg:'#1f5fd6',font:'italic 800 170px Inter'})})); st.position.set(-25,18.6,-13); st.rotation.y=-0.6; st.translateZ(0.45); s.add(st);
}
scene.add(hel);
const parked=[[0xf4f4f4,-20,9],[0xb3261e,20,-9]].map(([c,x,z])=>{const m=car(c);scene.remove(m);m.position.set(x,0,z);m.rotation.y=Math.PI/2;hel.add(m);return m;});
// ---- Fatima cafe
const fat=new THREE.Group(); {
  const [x,z]=P(970,1842); fat.position.set(x,0,z); fat.rotation.y=1.15;
  const s=new THREE.Group(); s.scale.setScalar(S); fat.add(s);
  const w=30,d=16,h=5;
  const walls=box(w,h,d,M(0xEADBA6,{roughness:.9})); walls.position.y=h/2; s.add(walls);
  // pitched roof (prism) along x
  const sh=new THREE.Shape(); sh.moveTo(-d/2-1,0); sh.lineTo(d/2+1,0); sh.lineTo(0,5.2); sh.lineTo(-d/2-1,0);
  const rg=new THREE.ExtrudeGeometry(sh,{depth:w+2,bevelEnabled:false}); rg.translate(0,0,-(w+2)/2);
  const roof=new THREE.Mesh(rg,M(0x5b3a2e,{roughness:.6})); roof.rotation.y=Math.PI/2; roof.position.y=h; roof.castShadow=true; s.add(roof);
  // sign on south roof slope
  const ang=Math.atan2(5.2,d/2+1);
  const sg=new THREE.Mesh(new THREE.PlaneGeometry(18,4.2),new THREE.MeshBasicMaterial({map:textTex('Фатима',{font:'800 190px Inter',fg:'#e5262d',stroke:'#7a1015'}),transparent:true}));
  sg.position.set(-2,h+2.6,(d/2+1)/2+0.35); sg.rotation.x=-ang; s.add(sg);
  // windows + door (south face)
  const wm=M(0x3d2a20); const gm=M(0x9fb3c4,{roughness:.2,metalness:.3});
  for(const wx of [-9,-1]){const fr=box(5,3,0.3,wm); fr.position.set(wx,2.6,d/2+0.1); s.add(fr); const g=box(4.2,2.4,0.32,gm); g.position.set(wx,2.6,d/2+0.12); s.add(g);}
  const door=box(3.4,4,0.3,wm); door.position.set(9,2,d/2+0.1); s.add(door);
  const dg=box(2.6,3.4,0.32,gm); dg.position.set(9,2.1,d/2+0.12); s.add(dg);
}
fat.visible=false;
// ---- example development on the plot (scene 4)
function gable(w,d,h,mat){const sh=new THREE.Shape();sh.moveTo(-d/2,0);sh.lineTo(d/2,0);sh.lineTo(0,h);sh.lineTo(-d/2,0);
  const g=new THREE.ExtrudeGeometry(sh,{depth:w,bevelEnabled:false});g.translate(0,0,-w/2);const m=new THREE.Mesh(g,mat);m.rotation.y=Math.PI/2;m.castShadow=true;return m;}
function winTex(cols,rows,wall,glass){const c=document.createElement('canvas');c.width=256;c.height=256;const g=c.getContext('2d');
  g.fillStyle=wall;g.fillRect(0,0,256,256);g.fillStyle=glass;const cw=256/cols,rh=256/rows;
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)g.fillRect(i*cw+cw*.22,j*rh+rh*.25,cw*.56,rh*.5);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
const signP=(txt,w,h,bg,fg='#fff')=>new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:textTex(txt,{bg,fg,font:'800 120px Inter'})}));
function mkCafe(){const s=new THREE.Group();
  const b=box(24,5,14,M(0xf3e3c3,{roughness:.9}));b.position.y=2.5;s.add(b);
  const r=box(26,0.8,16,M(0x5a4636));r.position.y=5.4;s.add(r);
  const aw=box(22,0.4,3.4,M(0xF5A623,{roughness:.5}));aw.position.set(0,3.9,8.6);aw.rotation.x=0.25;s.add(aw);
  const gl=new THREE.Mesh(new THREE.PlaneGeometry(18,2.6),M(0x2b3d52,{roughness:.15,metalness:.5}));gl.position.set(0,2.2,7.02);s.add(gl);
  const sg=signP('КАФЕ',10,2.6,'#F5A623');sg.position.set(0,6.9,7.4);s.add(sg);
  for(const x of [-8,0,8]){const t=box(1.6,1,1.6,M(0xffffff));t.position.set(x,0.5,12.5);s.add(t);} return s;}
function mkWash(){const s=new THREE.Group();
  const b=box(30,6,14,M(0xe6e9ec));b.position.y=3;s.add(b);
  for(const x of [-10,0,10]){const d=box(7.4,4.6,0.3,M(0x26303a));d.position.set(x,2.3,7.02);s.add(d);}
  const st=box(30.4,1.1,14.4,M(0x1f6fd6));st.position.y=6.1;s.add(st);
  const sg=signP('АВТОМОЙКА',17,2.6,'#1f6fd6');sg.position.set(0,7.9,7.3);s.add(sg); return s;}
function mkHotel(){const s=new THREE.Group();const tx=winTex(6,5,'#d9d4cc','#33465a');
  const b=new THREE.Mesh(new THREE.BoxGeometry(22,16,14),new THREE.MeshStandardMaterial({map:tx,roughness:.8}));b.position.y=8;b.castShadow=b.receiveShadow=true;s.add(b);
  const r=box(23,0.8,15,M(0x6b6f74));r.position.y=16.4;s.add(r);
  const sg=signP('ГОСТИНИЦА',16,2.8,'#7a3fb0');sg.position.set(0,18.4,4);s.add(sg); return s;}
function mkSauna(){const s=new THREE.Group();
  const b=box(14,4.5,10,M(0x9c6b3f,{roughness:.95}));b.position.y=2.25;s.add(b);
  const rf=gable(15,11.5,4.2,M(0x4a3426,{roughness:.7}));rf.position.y=4.5;s.add(rf);
  const ch=box(1.4,4,1.4,M(0x777777));ch.position.set(4,7.2,-1.5);s.add(ch);
  const sg=signP('САУНА',7.5,2,'#4a3426');sg.position.set(0,3.3,5.05);s.add(sg); return s;}
function mkHouse(){const s=new THREE.Group(); // modern two-storey cottage
  const add=(m,x,y,z)=>{m.position.set(x,y,z);s.add(m);return m;};
  const wall=M(0xf3ece0,{roughness:.85}), wood=M(0xa8743f,{roughness:.8}), roofM=M(0x3a3f47,{roughness:.55}), stone=M(0x8d857b,{roughness:.95}),
    glass=M(0xffd99a,{emissive:0xffc469,emissiveIntensity:.55,roughness:.15,metalness:.2}), dark=M(0x2b2f35,{roughness:.4,metalness:.3}),
    lawn=M(0x5f9a48,{roughness:1}), hedge=M(0x3f7a3a,{roughness:1}), pave=M(0xd8d2c6,{roughness:.9});
  add(box(30,0.3,24,lawn),1,0.15,0);
  // main two-storey block
  add(box(14.4,1,11.4,stone),-3.5,0.8,-1);
  add(box(14,7,11,wall),-3.5,4.3,-1);
  add(box(5,7,0.4,wood),-8,4.3,4.6);                      // wood cladding panel
  const rf=gable(16,13,4.6,roofM);rf.position.set(-3.5,7.8,-1);s.add(rf);
  add(box(16.2,0.35,0.6,dark),-3.5,7.85,5.3);              // eave trim
  add(box(1.6,4,1.6,stone),-8.5,10.5,-2.5);                // chimney
  // ground floor: panoramic glazing + door
  add(box(6.2,3.4,0.3,glass),-1.6,2.9,4.6); add(box(6.6,0.3,0.4,dark),-1.6,4.7,4.65);
  for(const x of [-3.7,-1.6,0.5]) add(box(0.25,3.4,0.35,dark),x,2.9,4.66);
  add(box(2,3.4,0.3,M(0x6b4527,{roughness:.6})),-8,2.9,4.85); add(box(3.2,0.3,1.6,dark),-8,4.9,5.6); // door + canopy
  // first floor: balcony with glass rail + windows
  add(box(7,0.35,2.4,M(0xe4ddd0)),-1.6,5.4,5.9);
  add(box(7,1.3,0.12,M(0xbfe3f0,{transparent:true,opacity:.45,roughness:.05})),-1.6,6.2,7.05);
  add(box(5.2,2.6,0.3,glass),-1.6,6.6,4.6);
  add(box(2.4,2.2,0.3,glass),-8,6.6,4.85);
  add(box(0.3,2.2,2.4,glass),-10.6,6.4,0); add(box(0.3,2.2,2.4,glass),-10.6,3,0);
  // single-storey wing with flat roof (garage + living)
  add(box(9,4,10,wall),8,2,-1.5); add(box(9.6,0.45,10.6,dark),8,4.2,-1.5);
  add(box(5.4,3,0.3,M(0x7c8590,{roughness:.5,metalness:.4})),9,1.6,3.6);
  for(let i=0;i<5;i++) add(box(5.4,0.08,0.34,dark),9,0.5+i*0.6,3.62);
  add(box(2,2,0.3,glass),5,2.4,3.6);
  // driveway, path, hedges, trees, lamp
  add(box(6,0.12,8.5,pave),9,0.36,8); add(box(2.2,0.12,6.5,pave),-8,0.36,9);
  for(const x of [-14.5,-11,-5,-1,3]) add(box(3.4,1.1,1.1,hedge),x,0.85,11.4);
  add(box(1.1,1.1,20,hedge),-14.6,0.85,1); add(box(1.1,1.1,20,hedge),15.4,0.85,1);
  const tree=(x,z,k)=>{add(box(0.6,2.6*k,0.6,M(0x6b4a2e)),x,1.6*k,z);
    const c=new THREE.Mesh(new THREE.SphereGeometry(2.3*k,16,12),M(0x4c8a3c,{roughness:1}));c.castShadow=true;add(c,x,3.9*k,z);
    const c2=new THREE.Mesh(new THREE.SphereGeometry(1.6*k,14,10),M(0x5aa047,{roughness:1}));c2.castShadow=true;add(c2,x+0.9*k,5*k,z-0.4);};
  tree(-13,7,1.05); tree(14,-8,1.2); tree(-12.5,-9,0.9);
  for(const x of [-10,-6]){add(box(0.25,2,0.25,dark),x,1.3,10.5); add(new THREE.Mesh(new THREE.SphereGeometry(.35,10,8),M(0xfff0c0,{emissive:0xffd98a,emissiveIntensity:1})),x,2.4,10.5);}
  s.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  return s;}
// layout: around the pin, arranged across the scene-4 view direction (az ~ -50)
const DEV=(()=>{const az=-50*Math.PI/180,d=[Math.sin(az),-Math.cos(az)],r=[-d[1],d[0]];
  const items=[['cafe','☕','Кафе','#F08A24',mkCafe,0,0,22.9,24.6],['wash','🚗','Автомойка','#1f6fd6',mkWash,0,0,24.6,25.5],
   ['hotel','🏨','Гостиница','#7a3fb0',mkHotel,0,0,25.5,26.4],['sauna','🧖','Сауна','#8a5a33',mkSauna,0,0,26.4,27.05],['house','🏡','Жилой дом','#a63d2a',mkHouse,0,0,27.05,29.6]];
  return items.map(([id,ic,name,col,fn,a,b,t0,t1])=>{const g=new THREE.Group();const inner=fn();inner.scale.setScalar(3.3);g.add(inner);
    g.position.set(PIN[0]-OX+a*r[0]+b*d[0],0,PIN[1]-OZ+a*r[1]+b*d[1]);g.rotation.y=Math.atan2(-d[0],-d[1]);
    g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});g.userData.r0=g.rotation.y;scene.add(g);
    const el=document.createElement('div');el.className='mk';el.innerHTML=`<div class="lab"><i style="background:${col}">${ic}</i>${name}</div>`;
    document.getElementById('stage').insertBefore(el,document.getElementById('dim'));
    const rp=new THREE.Mesh(new THREE.RingGeometry(.9,1,64),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false}));rp.rotation.x=-Math.PI/2;rp.position.set(g.position.x,1,g.position.z);scene.add(rp);
    return {r0:g.rotation.y-0.3,g,el,t0,t1,rp,h:{cafe:8,wash:9,hotel:20,sauna:10,house:12.5}[id]};});})();

// ---- plot pin (3D)
const pin=new THREE.Group(); { const [x,z]=P(...PIN); pin.position.set(x,0,z); }
const green=0x34D27B;
const beam=new THREE.Mesh(new THREE.CylinderGeometry(3.5,3.5,1,24,1,true),new THREE.MeshBasicMaterial({color:green,transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false}));
pin.add(beam);
const head=new THREE.Group(); pin.add(head);
const sph=new THREE.Mesh(new THREE.SphereGeometry(16,32,24),new THREE.MeshStandardMaterial({color:green,emissive:green,emissiveIntensity:.55,roughness:.35}));
sph.position.y=26; sph.castShadow=true; head.add(sph);
const cone=new THREE.Mesh(new THREE.ConeGeometry(11,24,32),sph.material); cone.rotation.x=Math.PI; cone.position.y=10; cone.castShadow=true; head.add(cone);
const dot=new THREE.Mesh(new THREE.SphereGeometry(6.5,24,16),new THREE.MeshBasicMaterial({color:0xffffff})); dot.position.set(0,26,0); head.add(dot);
const rings=[0,1,2].map(i=>{const r=new THREE.Mesh(new THREE.RingGeometry(.86,1,64),new THREE.MeshBasicMaterial({color:green,transparent:true,depthWrite:false,side:THREE.DoubleSide}));
  r.rotation.x=-Math.PI/2; r.position.y=1.2; pin.add(r); return r;});
const disc=new THREE.Mesh(new THREE.CircleGeometry(1,64),new THREE.MeshBasicMaterial({color:green,transparent:true,opacity:.22,depthWrite:false}));
disc.rotation.x=-Math.PI/2; disc.position.y=0.8; pin.add(disc);
scene.add(pin);
// ---- plot outline (from the user's sketch): green fill + marching dashed border
const PLOT=[[448,1301],[491,1309],[583,1404],[739,1463],[809,1490],[834,1517],[831,1630],[788,1684],[723,1727],[680,1737],[615,1721],[486,1657],[400,1608],[319,1554],[319,1522],[346,1479],[378,1404],[411,1339]];
const plotG=new THREE.Group(); scene.add(plotG);
const plotFill=(()=>{const sh=new THREE.Shape(PLOT.map(q=>{const [x,z]=P(...q);return new THREE.Vector2(x,-z);}));
  const m=new THREE.Mesh(new THREE.ShapeGeometry(sh),new THREE.MeshBasicMaterial({color:green,transparent:true,opacity:.24,depthWrite:false}));
  m.rotation.x=-Math.PI/2; m.position.y=0.6; plotG.add(m); return m;})();
const plotLine=(()=>{const W=2.6, pts=PLOT.map(q=>P(...q)); pts.push(pts[0]); const pos=[],uv=[],idx=[]; let L=0;
  for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];let dx=b[0]-a[0],dz=b[1]-a[1];const l=Math.hypot(dx,dz);dx/=l;dz/=l;
    if(i>0)L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
    pos.push(pts[i][0]-dz*W,0.9,pts[i][1]+dx*W, pts[i][0]+dz*W,0.9,pts[i][1]-dx*W); uv.push(L/26,0,L/26,1);
    if(i>0){const k=2*i;idx.push(k-2,k-1,k, k-1,k+1,k);}}
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx);
  const c=document.createElement('canvas');c.width=64;c.height=4;const x=c.getContext('2d');x.fillStyle='#34D27B';x.fillRect(0,0,38,4);
  const tx=new THREE.CanvasTexture(c); tx.wrapS=THREE.RepeatWrapping; tx.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,side:THREE.DoubleSide})); plotG.add(m); return m;})();
// ground ripples for buildings
function ripple(){const r=new THREE.Mesh(new THREE.RingGeometry(.9,1,64),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false}));r.rotation.x=-Math.PI/2;r.position.y=1;scene.add(r);return r;}
const rpH=ripple(), rpF=ripple();

// ---- traffic
const ROADS=await (await fetch('roads.json')).json();
const curves={}; for(const k in ROADS){curves[k]=new THREE.CatmullRomCurve3(ROADS[k].map(([x,y])=>{const [X,Z]=P(x,y);return new THREE.Vector3(X,0,Z);}),false,'centripetal');}
const lens={}; for(const k in curves) lens[k]=curves[k].getLength();
const TRAFFIC=[ // road, dir(+1 along points / -1), speed u/s, phase, color, truck
 ['r1',1,20,0.05,0xf4f4f4],['r1',-1,18,0.35,0xc8102e],['r1',1,17,0.62,0x9aa3ad,true],['r1',-1,22,0.85,0x1d3557],
 ['r2',1,24,0.10,0x2b2b2b],['r2',-1,21,0.30,0xffffff,true],['r2',1,19,0.55,0x5c7c9a],['r2',-1,25,0.78,0xe0e0e0],
 ['r3',1,20,0.20,0xb0b8c0],['r3',-1,18,0.70,0x8b1e1e],
 ['r1',1,19,0.20,0x3a5a40],['r1',-1,20,0.50,0xf6f6f6],['r1',1,23,0.42,0x0b3d91],
 ['r4',1,19,0.15,0xf0f0f0],['r4',-1,18,0.38,0x9c2b2b],['r4',1,22,0.82,0xcfd4da],['r4',-1,21,0.60,0x264653,true],
 ['r6',1,16,0.25,0x444444],['r6',-1,17,0.75,0xd9d9d9]].map(([r,d,v,ph,c,tr])=>({r,d,v,ph,mesh:car(c,!!tr)}));
const _p=new THREE.Vector3(),_t=new THREE.Vector3();
function drawTraffic(t){for(const c of TRAFFIC){const L=lens[c.r];let u=((c.ph+c.d*c.v*t/L)%1+1)%1;
  curves[c.r].getPointAt(u,_p); curves[c.r].getTangentAt(u,_t); if(c.d<0)_t.negate();
  const off=8.6; c.mesh.position.set(_p.x-_t.z*off,0,_p.z+_t.x*off); c.mesh.lookAt(c.mesh.position.x+_t.x,0,c.mesh.position.z+_t.z);
  const edge=Math.min(u,1-u)*L; c.mesh.scale.setScalar(clamp(edge/25,0.001,1));}}

// ---- overlay helpers
const proj=(x,y,z)=>{const v=new THREE.Vector3(x,y,z).project(cam);return [(v.x+1)/2*W0,(1-v.y)/2*H0,v.z];};
const SUBS=[
 [0.0,4.3,"Продаётся земельный участок [*1,11* *гектара*]",[0.02,0.44,1.04,1.62,3.1]],
 [4.45,9.95,"Трассы [*Алматы* *–* *Хоргос*] и [*Алматы* *–* *Оскемен*]",[6.58,7.06,7.3,7.62,8.3,8.56,8.8,9.04]],
 [12.0,17.45,"Рядом *АЗС* *Helios* — каждый день [*поток* *машин*]",[12.14,12.4,13.32,14.26,14.5,14.92,15.66,16.02]],
 [20.95,27.95,"Назначение: *кафе,* *автомойка,* *гостиница,* *сауна,* [*жилой* *дом*]",[21.34,23.9,24.66,25.54,26.48,27.14,27.4]],
 [28.0,35.9,"Готовое место для *придорожного* *бизнеса*",[27.98,28.74,28.98,29.3,30.0]],
 [36.05,40.1,"*Частная* *собственность,* участок *делимый,* *без* *обременений*",[36.1,36.28,36.46,36.66,38.66,38.86]],
 [40.2,42.85,"*Звоните* — покажем участок лично",[40.24,40.84,41.06,41.5,42.0]]];
const subEl=document.getElementById('sub');let subIdx=-1,subWords=[];
function setSub(i){if(i===subIdx)return;subIdx=i;subEl.innerHTML='';subWords=[];if(i<0)return;let par=subEl;
  SUBS[i][2].split(' ').forEach(w=>{if(w.startsWith('[')){const g=document.createElement('span');g.className='g';subEl.appendChild(g);par=g;w=w.slice(1);}
    const close=w.endsWith(']');if(close)w=w.slice(0,-1);const k=w.startsWith('*');const s=document.createElement('span');
    s.className='w'+(k?' k':'');s.textContent=w.replace(/\*/g,'');par.appendChild(s);subWords.push(s);
    if(close)par=subEl;par.appendChild(document.createTextNode(close||par===subEl?' ':' '));});}
function drawSub(t){const i=SUBS.findIndex(s=>t>=s[0]&&t<s[1]);setSub(i);if(i<0)return;
  const [a,b,,wt]=SUBS[i],n=subWords.length,step=Math.min(0.26,(b-a)*0.5/n),out=1-ease(ramp(t,b-0.3,b));
  subWords.forEach((w,j)=>{const ws=wt?wt[j]:a+0.1+j*step;const p=eOut(ramp(t,ws,ws+0.38));
    w.style.opacity=(p*out).toFixed(3);w.style.transform=`translateY(${((1-p)*18-(1-out)*10).toFixed(2)}px)`;});}
function card(id,t,a,b,rows){const el=document.getElementById(id),pin=eOut(ramp(t,a,a+0.7)),pout=ease(ramp(t,b-0.45,b));
  el.style.opacity=(pin*(1-pout)).toFixed(3);
  el.style.transform=`translateY(${((1-pin)*90-pout*40).toFixed(2)}px) scale(${(0.97+0.03*pin-0.02*pout).toFixed(4)})`;
  if(rows)[...el.querySelectorAll('.row')].forEach((r,j)=>{const p=eOut(ramp(t,rows[j],rows[j]+0.5));
    r.style.opacity=p.toFixed(3);r.style.transform=`translateY(${((1-p)*30).toFixed(2)}px)`;});}

const HEL_T=12.2, FAT_T=99;
function render(t){
  // camera
  const [tx,ty,dist,pitch,az]=window.CAMOVR||camAt(t); const [X,Z]=P(tx,ty);
  const pr=pitch*Math.PI/180, ar=az*Math.PI/180;
  cam.position.set(X-Math.sin(ar)*dist*Math.cos(pr), dist*Math.sin(pr), Z+Math.cos(ar)*dist*Math.cos(pr));
  cam.lookAt(X,0,Z); cam.updateMatrixWorld();
  sun.target.position.set(X,0,Z); sun.position.set(X-500,650,Z+450);
  // pin
  const pe=eBack(ramp(t,0.25,1.15))*(1-ease(ramp(t,21.0,22.2))); head.scale.setScalar(Math.max(0.001,pe)); head.position.y=6*Math.sin(t*2.2)+4;
  beam.scale.set(1,Math.max(0.001,eOut(ramp(t,0.2,1.4))*260*(1-ease(ramp(t,21.0,22.2)))),1); beam.position.y=beam.scale.y/2;
  const zoneR=60+55*ease(ramp(t,21.4,23.0)), ringK=1-0.75*ease(ramp(t,21.4,23.0)); disc.scale.setScalar(zoneR*eOut(ramp(t,0.6,1.6)));
  rings.forEach((r,i)=>{const ph=((t*0.62+i/3)%1); r.scale.setScalar(zoneR*(0.25+ph*1.35)); r.material.opacity=0.85*ringK*(1-ph)*eOut(ramp(t,0.6,1.4));});
  // buildings rise
  for(const [g,t0,rp] of [[hel,HEL_T,rpH]]){const e=eBack(ramp(t,t0,t0+0.9));
    g.scale.set(1,Math.max(0.001,e),1); g.visible=t>t0;
    const ph=ramp(t,t0,t0+1.4); rp.position.set(g.position.x,1,g.position.z); rp.scale.setScalar(20+ph*110); rp.material.opacity=t>t0?0.8*(1-ph):0;}
  for(const D of DEV){const e=eBack(ramp(t,D.t0,D.t0+0.6))*(1-ease(ramp(t,D.t1-0.28,D.t1))); D.g.visible=t>D.t0&&t<D.t1; D.g.scale.set(1,Math.max(0.001,e),1);
    D.g.rotation.y=D.r0+(t-D.t0)*0.35;
    const ph=ramp(t,D.t0,D.t0+1.3); D.rp.scale.setScalar(15+ph*70); D.rp.material.opacity=t>D.t0?0.8*(1-ph):0;}
  { const pa=eOut(ramp(t,0.6,1.8)); plotFill.material.opacity=0.24*pa; plotLine.material.opacity=pa; plotLine.material.map.offset.x=-t*0.9; disc.visible=false; }
  drawTraffic(t);
  renderer.render(scene,cam);
  // blur for card scenes
  const bl=ease(ramp(t,27.95,29.1));
  document.getElementById('gl').style.filter=bl>0.001?`blur(${(bl*16).toFixed(2)}px) brightness(${(1-bl*0.22).toFixed(3)})`:'none';
  document.getElementById('dim').style.opacity=(bl*0.18).toFixed(3);
  // HTML labels
  const lab=(id,g,t0,yOff)=>{const [sx,sy]=proj(g.position.x,yOff,g.position.z);const e=eOut(ramp(t,t0+0.4,t0+1.0))*(1-bl);
    const el=document.getElementById(id);el.style.opacity=e.toFixed(3);el.style.transform=`translate(${Math.min(Math.max(sx,170),910).toFixed(1)}px,${(sy-(1-e)*24).toFixed(1)}px)`;};
  const sc3=1-ease(ramp(t,19.2,19.9));
  lab('mHel',hel,HEL_T,62); document.getElementById('mFat').style.display='none';
  for(const id of ['mHel']){const el=document.getElementById(id); el.style.opacity=(+el.style.opacity*sc3).toFixed(3);}
  for(const D of DEV){const [sx,sy]=proj(D.g.position.x,D.h*3.3+6,D.g.position.z);const e=eOut(ramp(t,D.t0+0.2,D.t0+0.55))*(1-ease(ramp(t,D.t1-0.3,D.t1-0.05)))*(1-bl);
    D.el.style.opacity=e.toFixed(3);D.el.style.transform=`translate(${Math.min(Math.max(sx,170),910).toFixed(1)}px,${(sy-(1-e)*24).toFixed(1)}px)`;}
  // big 1,11 GA above pin head
  const [px,py]=proj(pin.position.x,80,pin.position.z); const big=document.getElementById('big'),be=env(t,0.3,4.35,0.8,0.5);
  big.style.opacity=be.toFixed(3); big.style.top=(py-290+(1-eOut(ramp(t,0.3,1.1)))*50).toFixed(1)+'px';
  big.style.transform=`scale(${(0.94+0.06*eOut(ramp(t,0.3,1.1))).toFixed(4)})`;
  card('c2',t,4.45,9.4);
  card('c4',t,21.0,27.95,null);
  card('c5',t,28.05,35.95,[31.0,32.9,34.4]);
  card('c6',t,36.05,40.15,[36.2,36.4,36.6,36.75,38.5]);
  card('c7',t,40.2,48,null);
  document.getElementById('bar').style.transform=`scaleX(${eOut(ramp(t,40.9,42.0)).toFixed(4)})`;
  drawSub(t);
  document.getElementById('fade').style.opacity=ease(ramp(t,42.9,43.6)).toFixed(3);
}
window.render=render; window.DUR=DUR; render(0); window.READY=true;
