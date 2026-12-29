import * as THREE from "three";
import { Character, box, mat, type Face, type Pose } from "../../engine/app/src/anim/character";
import { buildHair, addAccessory } from "../../engine/app/src/studio/hair";
import { PhysicsWorld, type Body, type StaticCollider } from "../../modul/physics";
import { newWalkState, updateWalk, type WalkArms, type WalkState } from "../../modul/walk";

const W=720,H=1280,DUR=75;
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:"high-performance"});
renderer.setSize(720,1280);renderer.setPixelRatio(1);
const MAX_ANISO=renderer.capabilities.getMaxAnisotropy();
const scene=new THREE.Scene();
scene.background=new THREE.Color("#bfe3f2");
scene.fog=new THREE.Fog("#cfe8ef",70,190);
scene.add(new THREE.HemisphereLight("#fff6e0","#8d8172",2.0));
const sun=new THREE.DirectionalLight("#ffe3ae",2.0);sun.position.set(-16,22,14);scene.add(sun);
const camera=new THREE.PerspectiveCamera(50,9/16,0.1,260);
const fill=new THREE.DirectionalLight("#ffffff",0.9);fill.position.set(1,2,3);
camera.add(fill,fill.target);fill.target.position.set(0,0,-5);scene.add(camera);
const put=<T extends THREE.Object3D>(p:THREE.Object3D,o:T,x=0,y=0,z=0):T=>{o.position.set(x,y,z);p.add(o);return o;};
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const seg=(t:number,a:number,b:number)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x);};
const lerp=THREE.MathUtils.lerp;
const faceTo=(x:number,z:number,tx:number,tz:number)=>Math.atan2(tx-x,tz-z);
function flatBox(w:number,h:number,d:number,color:string,x:number,y:number,z:number,parent:THREE.Object3D=scene){
  const m=new THREE.MeshStandardMaterial({color,roughness:0.95,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
}
function signBoard(text:string,w:number,bg="#b3262e",fg="#ffffff"){
  const sc=document.createElement("canvas");sc.width=1024;sc.height=192;
  const c=sc.getContext("2d")!;c.fillStyle=bg;c.fillRect(0,0,1024,192);
  c.fillStyle=fg;c.font="900 104px Arial";c.textAlign="center";c.textBaseline="middle";
  c.fillText(text,512,100);
  const tex=new THREE.CanvasTexture(sc);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=MAX_ANISO;
  return new THREE.Mesh(new THREE.PlaneGeometry(w,w*0.1875),new THREE.MeshStandardMaterial({map:tex,roughness:0.8}));
}

// ---------- latar luar: tanah, jalan terhubung, gedung besar, bukit ----------
const ground=new THREE.Mesh(new THREE.PlaneGeometry(180,180),mat("#9db87a",0.95));
ground.rotation.x=-Math.PI/2;ground.position.y=-0.05;scene.add(ground);
flatBox(120,0.04,5,"#4a4f57",0,0.0,26);
for(let x=-50;x<52;x+=5)flatBox(1.6,0.02,0.2,"#ffd23a",x,0.03,26);
flatBox(5,0.04,60,"#4a4f57",-24,0.0,0);flatBox(5,0.04,60,"#4a4f57",24,0.0,0);
function hill(x:number,z:number,r:number,h:number,color:string,snow=false){
  const g=new THREE.Group();const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,7),mat(color,0.95));
  m.position.y=h/2;g.add(m);
  if(snow){const cap=new THREE.Mesh(new THREE.ConeGeometry(r*0.34,h*0.34,7),mat("#ffffff",0.9));cap.position.y=h*0.83;g.add(cap);}
  for(let i=0;i<4;i++){const a=i*1.4+x,rr=r*(0.45+(i%3)*0.16);
    put(g,box(3.4,2.6,3,i%2?"#f2e3c2":"#e8d8b8"),Math.cos(a)*rr,h*(1-rr/r)*0.82,Math.sin(a)*rr*0.55+r*0.28);}
  g.position.set(x,0,z);scene.add(g);
}
hill(-38,-70,26,26,"#5d8a52");hill(40,-74,28,30,"#527a4c");hill(0,-110,44,52,"#6b84a0",true);
function tree(s:number){const g=new THREE.Group();put(g,box(0.42,2.8,0.42,"#6b4a33"),0,1.4,0);
  const gr=["#4f8f3a","#5da443","#3f7c33"];
  for(let i=0;i<13;i++){const m=new THREE.Mesh(new THREE.IcosahedronGeometry(0.8,0),mat(gr[i%3],0.9));
    put(g,m,Math.sin(i*2.4)*1.1*((i%4)/3),3+(i%5)*0.36,Math.cos(i*2.4)*((i%3)/2));}
  g.scale.setScalar(s);return g;}
for(const[x,z,s]of[[-19,14,1.2],[19,13,1.1],[-20,-6,1.15],[20,-8,1.2]]as const)put(scene,tree(s),x,0,z);

// ---------- gedung sekolah + ruang kelas besar ----------
const DOOR_W=2.4,DOOR_H=5.8,HANDLE_Y=2.1;
const DOOR={x:6.4,z:-8,hingeX:5.2};
let doorPivot:THREE.Group;
// lantai kelas keramik terang
flatBox(24,0.12,20,"#e8e0cc",0,0.06,1);
for(let x=-11;x<=11;x+=2.75)flatBox(0.07,0.02,19.6,"#d5c8a8",x,0.13,1);
for(let z=-8;z<=10;z+=2.75)flatBox(23.6,0.02,0.07,"#d5c8a8",0,0.13,z);
const WALL_H=11.5,WALL="#f4ead2",TRIM="#7a9e6b";
// dinding belakang dengan celah pintu di x 5,2..7,6
put(scene,box(16.2,WALL_H,0.4,WALL),-2.9,WALL_H/2,-8.2);
put(scene,box(3.4,WALL_H,0.4,WALL),9.3,WALL_H/2,-8.2);
put(scene,box(DOOR_W,WALL_H-DOOR_H,0.4,WALL),DOOR.x,DOOR_H+(WALL_H-DOOR_H)/2,-8.2);
put(scene,box(24,1.1,0.46,TRIM),0,0.55,-8.18);
// dinding samping dengan jendela besar (kaca tembus pandang ke luar)
for(const sd of[-1,1]){
  put(scene,box(0.4,2.6,20,WALL),sd*11.2,1.3,1);
  put(scene,box(0.4,2.2,20,WALL),sd*11.2,WALL_H-1.1,1);
  for(let i=0;i<4;i++){const z=-5.5+i*4.6;
    put(scene,box(0.4,WALL_H-4.8,0.7,WALL),sd*11.2,(WALL_H+2.6)/2-1.1,z-2.05);
    const glass=new THREE.Mesh(new THREE.PlaneGeometry(3.4,6.2),
      new THREE.MeshStandardMaterial({color:"#bfe3f2",transparent:true,opacity:0.35,roughness:0.15,side:THREE.DoubleSide}));
    glass.rotation.y=Math.PI/2;put(scene,glass,sd*11.2,5.7,z);
    put(scene,box(0.16,6.2,0.16,"#5e3a1e"),sd*11.15,5.7,z);
    put(scene,box(0.16,0.16,3.4,"#5e3a1e"),sd*11.15,5.7,z);
  }
  put(scene,box(0.46,1.1,20,TRIM),sd*11.18,0.55,1);
}
// plafon + balok + lampu gantung (di atas kepala lega)
put(scene,box(24,0.35,20,"#efe6d2"),0,WALL_H+0.17,1);
for(const bx of[-7.5,0,7.5])put(scene,box(0.5,0.6,20,"#d9c9a8"),bx,WALL_H-0.3,1);
for(const[lx,lz]of[[-5,-3],[3,-3],[-5,4],[3,4]]as const){
  put(scene,box(0.08,1.4,0.08,"#666666"),lx,WALL_H-0.7,lz);
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(0.45,14,10),new THREE.MeshBasicMaterial({color:"#fff3c8"}));
  put(scene,lamp,lx,WALL_H-1.6,lz);
}
// atap gedung sekolah terlihat dari luar jendela/pintu + papan nama
for(const sd of[-1,1]){const rf=put(scene,box(14.5,0.4,22,"#b3262e"),sd*5.6,WALL_H+2.2,1);rf.rotation.z=-sd*0.32;}
put(scene,signBoard("SEKOLAH",7,"#2a6b4f"),-2,WALL_H-1.15,-7.95);
// papan tulis besar + tulisan kapur samar (bukan teks terbaca selain UJIAN)
{
  put(scene,box(9.4,4.6,0.22,"#5e3a1e"),-2.2,5.6,-7.92);
  const cv=document.createElement("canvas");cv.width=1024;cv.height=512;
  const c=cv.getContext("2d")!;c.fillStyle="#2e5d4b";c.fillRect(0,0,1024,512);
  c.fillStyle="#ffffff";c.font="900 92px Arial";c.textAlign="center";
  c.fillText("UJIAN HARI INI",512,120);
  c.strokeStyle="rgba(255,255,255,0.75)";c.lineWidth=7;
  for(let r=0;r<4;r++){c.beginPath();c.moveTo(120,210+r*72);
    for(let x=120;x<880;x+=38)c.lineTo(x,210+r*72+Math.sin(x*0.09+r)*7);c.stroke();}
  const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=MAX_ANISO;
  const board=new THREE.Mesh(new THREE.PlaneGeometry(8.9,4.15),new THREE.MeshStandardMaterial({map:tex,roughness:0.85}));
  put(scene,board,-2.2,5.6,-7.79);
  put(scene,box(9.4,0.18,0.5,"#8a5a2b"),-2.2,3.2,-7.7);
  put(scene,box(0.5,0.12,0.14,"#ffffff"),-4.6,3.35,-7.7);
  put(scene,box(0.7,0.16,0.3,"#d94f30"),0.4,3.37,-7.7);
}
// jam dinding + bendera + poster bentuk (tanpa teks)
{
  const clock=new THREE.Mesh(new THREE.CircleGeometry(0.85,28),mat("#ffffff",0.4));
  put(scene,clock,3.6,8.6,-7.95);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(0.85,0.09,8,28),mat("#333333",0.6));
  put(scene,rim,3.6,8.6,-7.93);
  const h1=put(scene,box(0.09,0.55,0.04,"#111111"),3.6,8.82,-7.9);
  const h2=put(scene,box(0.07,0.75,0.04,"#111111"),3.82,8.6,-7.9);h2.rotation.z=1.35;
  put(scene,box(0.09,3.4,0.09,"#8a8a8a"),-8.6,7.2,-7.8);
  put(scene,box(1.7,0.55,0.05,"#d92323"),-7.7,8.6,-7.8);
  put(scene,box(1.7,0.55,0.05,"#ffffff"),-7.7,8.05,-7.8);
  for(let i=0;i<3;i++){put(scene,box(1.5,2.0,0.06,["#f2c14e","#6ab0e8","#e88ab0"][i]),-9.6+i*0.02,5.4,-6.4+i*2.2).rotation.y=Math.PI/2;}
}
// pintu kelas lega berengsel + interior koridor/UKS terlihat saat terbuka
{
  for(const sd of[-1,1])put(scene,box(0.32,DOOR_H+0.25,0.5,"#5e3a1e"),DOOR.x+sd*(DOOR_W/2+0.14),(DOOR_H+0.25)/2,-8.05);
  put(scene,box(DOOR_W+0.65,0.36,0.5,"#5e3a1e"),DOOR.x,DOOR_H+0.16,-8.05);
  put(scene,signBoard("UKS",2.6,"#2a7ac0"),DOOR.x,DOOR_H+1.15,-7.95);
  doorPivot=new THREE.Group();doorPivot.position.set(DOOR.hingeX,0,-7.98);scene.add(doorPivot);
  put(doorPivot,box(DOOR_W,DOOR_H,0.18,"#7a4a26"),DOOR_W/2,DOOR_H/2,0);
  put(doorPivot,box(DOOR_W-0.55,2.1,0.08,"#8a5a2b"),DOOR_W/2,4.35,0.12);
  put(doorPivot,box(DOOR_W-0.55,2.1,0.08,"#8a5a2b"),DOOR_W/2,1.45,0.12);
  const win=new THREE.Mesh(new THREE.PlaneGeometry(1.2,1.5),
    new THREE.MeshStandardMaterial({color:"#bfe3f2",transparent:true,opacity:0.5,side:THREE.DoubleSide}));
  put(doorPivot,win,DOOR_W/2,4.35,0.17);
  put(doorPivot,box(0.16,0.5,0.16,"#c8c8c8"),DOOR_W-0.35,HANDLE_Y,0.2);
  put(doorPivot,box(0.62,0.13,0.13,"#e8e8e8"),DOOR_W-0.62,HANDLE_Y+0.18,0.24);
  // ruang UKS di balik pintu: ranjang, lemari obat, lampu
  flatBox(8,0.12,7,"#dfe8dd",DOOR.x,0.06,-11.8);
  put(scene,box(8,9,0.35,"#eef4ea"),DOOR.x,4.5,-15.2);
  put(scene,box(0.35,9,7,"#e4ecdf"),DOOR.x-4,4.5,-11.8);
  put(scene,box(0.35,9,7,"#e4ecdf"),DOOR.x+4,4.5,-11.8);
  put(scene,box(3.4,0.35,1.7,"#ffffff"),DOOR.x-1.6,1.15,-12.6);
  put(scene,box(3.4,0.9,1.7,"#9fc6e8"),DOOR.x-1.6,0.62,-12.6);
  put(scene,box(0.9,0.3,1.3,"#ffffff"),DOOR.x-2.9,1.45,-12.6);
  put(scene,box(1.9,3.6,0.7,"#ffffff"),DOOR.x+2.6,1.8,-14.6);
  put(scene,box(0.55,0.16,0.1,"#d92323"),DOOR.x+2.6,2.9,-14.2);
  put(scene,box(0.16,0.55,0.1,"#d92323"),DOOR.x+2.6,2.9,-14.2);
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(0.4,14,10),new THREE.MeshBasicMaterial({color:"#fff3c8"}));
  put(scene,lamp,DOOR.x,7.6,-11.8);
}

// ---------- properti kelas dipegang seperti aktivitas manusia ----------
function paperSheet(){const g=new THREE.Group();
  const cv=document.createElement("canvas");cv.width=256;cv.height=340;
  const c=cv.getContext("2d")!;c.fillStyle="#ffffff";c.fillRect(0,0,256,340);
  c.strokeStyle="#9db8d2";c.lineWidth=4;
  for(let y=52;y<320;y+=34){c.beginPath();c.moveTo(24,y);c.lineTo(232,y);c.stroke();}
  c.strokeStyle="#555555";c.lineWidth=5;c.beginPath();
  for(let x=30;x<200;x+=16)c.lineTo(x,86+Math.sin(x*0.35)*7);c.stroke();
  const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=MAX_ANISO;
  const p=new THREE.Mesh(new THREE.PlaneGeometry(0.72,0.95),
    new THREE.MeshStandardMaterial({map:tex,roughness:0.9,side:THREE.DoubleSide}));
  g.add(p);return g;}
function pencil(){const g=new THREE.Group();
  const body=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.045,0.62,8),mat("#f2c14e",0.6));
  body.rotation.z=Math.PI/2;g.add(body);
  const tip=new THREE.Mesh(new THREE.ConeGeometry(0.045,0.14,8),mat("#e8d8b8",0.6));
  tip.rotation.z=-Math.PI/2;put(g,tip,0.38,0,0);
  put(g,box(0.09,0.09,0.09,"#e88ab0"),-0.35,0,0);return g;}
function book(color:string){const g=new THREE.Group();
  put(g,box(0.66,0.14,0.9,color),0,0,0);
  put(g,box(0.6,0.1,0.84,"#ffffff"),0.03,0.01,0);return g;}
function schoolBag(color="#d94f30"){const g=new THREE.Group();
  const b=new THREE.Mesh(new THREE.SphereGeometry(0.52,16,12),mat(color,0.8));
  b.scale.set(1,1.15,0.62);put(g,b,0,0,0);
  put(g,box(0.62,0.5,0.14,"#f2c14e"),0,-0.12,0.34);
  for(const sd of[-1,1]){const strap=new THREE.Mesh(new THREE.TorusGeometry(0.3,0.05,8,16,Math.PI),mat("#8a3a20",0.8));
    put(g,strap,sd*0.24,0.52,-0.1);}
  return g;}
function thermometer(){const g=new THREE.Group();
  const tube=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,0.72,10),
    new THREE.MeshStandardMaterial({color:"#ffffff",roughness:0.25}));
  tube.rotation.z=Math.PI/2;g.add(tube);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.09,12,10),mat("#d92323",0.4));
  put(g,bulb,0.4,0,0);
  put(g,box(0.3,0.035,0.035,"#d92323"),0.12,0.055,0);return g;}
function ruler(){const g=new THREE.Group();put(g,box(0.85,0.035,0.13,"#e8d8a8"),0,0,0);return g;}
function deskUnit(w=2.6){const g=new THREE.Group();
  put(g,box(w,0.18,1.5,"#c49a58"),0,1.62,0);
  put(g,box(w-0.3,0.75,1.25,"#a87a42"),0,1.15,0);
  for(const sx of[-1,1])for(const sz of[-1,1])
    put(g,box(0.16,0.85,0.16,"#6b4a33"),sx*(w/2-0.22),0.43,sz*0.58);
  return g;}
function chairUnit(){const g=new THREE.Group();
  put(g,box(1.15,0.14,1.05,"#8a5a2b"),0,0.92,0);
  put(g,box(1.15,1.35,0.13,"#a87a42"),0,1.75,0.52);
  for(const sx of[-1,1])for(const sz of[-1,1])
    put(g,box(0.13,0.92,0.13,"#6b4a33"),sx*0.46,0.46,sz*0.42);
  return g;}
const deskPos:[number,number][]=[[-6.4,-1.6],[-1.2,-2.6],[3.6,-1.6],[-6.4,2.2],[-1.2,1.6],[3.6,2.2],[-6.4,6.0],[-1.2,5.6],[3.6,6.0]];
for(const[dx,dz]of deskPos){
  put(scene,deskUnit(),dx,0,dz);
  put(scene,chairUnit(),dx,0,dz+1.35);
  const p=paperSheet();p.rotation.x=-Math.PI/2;p.rotation.z=0.12;put(scene,p,dx-0.35,1.74,dz);
  put(scene,pencil(),dx+0.45,1.76,dz+0.25).rotation.y=0.5;
  const b=book(["#2a7ac0","#d94f30","#3f9e4d"][Math.abs(dx+dz)%3|0]);
  put(scene,b,dx+0.8,1.79,dz-0.3).rotation.y=-0.25;
}
put(scene,schoolBag("#2a7ac0"),-2.9,0.62,-1.2);
put(scene,schoolBag("#d94f30"),5.3,0.62,0.2);
put(scene,schoolBag("#3f9e4d"),-8.2,0.62,3.4);
// meja guru + tumpukan kertas ujian, buku, penggaris, gelas
put(scene,deskUnit(4.2),-3.6,0,-5.9);
put(scene,chairUnit(),-3.6,0,-4.7);
for(let i=0;i<4;i++){const p=paperSheet();p.rotation.x=-Math.PI/2;p.rotation.z=i*0.07;
  put(scene,p,-4.8,1.74+i*0.035,-5.9);}
put(scene,book("#7a5aa0"),-2.4,1.79,-6.1);put(scene,book("#d94f30"),-2.4,1.94,-6.1);
put(scene,ruler(),-3.4,1.76,-5.45).rotation.y=0.4;
{const cup=new THREE.Mesh(new THREE.CylinderGeometry(0.17,0.13,0.42,14),mat("#6ab0e8",0.4));
 put(scene,cup,-2.9,1.93,-5.5);}
// lemari buku + globe + tanaman sudut (tidak menutupi tokoh)
{
  put(scene,box(3.6,5.6,0.9,"#8a5a2b"),-9.2,2.8,-7.4);
  for(let r=0;r<3;r++)for(let i=0;i<6;i++)
    put(scene,box(0.34,0.95,0.55,["#d94f30","#2a7ac0","#f2c14e","#3f9e4d","#e88ab0","#7a5aa0"][(r+i)%6]),
      -10.35+i*0.46,1.35+r*1.55,-6.9);
  const globe=new THREE.Mesh(new THREE.SphereGeometry(0.62,20,16),mat("#6ab0e8",0.5));
  put(scene,globe,8.9,2.5,-6.6);
  const land=new THREE.Mesh(new THREE.SphereGeometry(0.63,12,9,0.6,1.5,1.1,1.2),mat("#5da443",0.7));
  put(scene,land,8.9,2.5,-6.6);
  put(scene,box(0.16,1.7,0.16,"#6b4a33"),8.9,1.0,-6.6);
  const pot=new THREE.Mesh(new THREE.CylinderGeometry(0.55,0.42,0.8,14),mat("#b3262e",0.8));
  put(scene,pot,-9.8,0.4,7.8);
  for(let i=0;i<7;i++){const leaf=new THREE.Mesh(new THREE.ConeGeometry(0.2,1.5,7),mat("#4f8f3a",0.8));
    leaf.rotation.z=Math.sin(i*2.2)*0.5;put(scene,leaf,-9.8+Math.cos(i*2.2)*0.25,1.45,7.8+Math.sin(i*2.2)*0.25);}
}

// ---------- tokoh ----------
const base=():Pose=>({armL:[0,0.08,-0.05],armR:[0,0.08,-0.05],legL:[0,0],legR:[0,0],torso:[0,0,0],head:[0,0,0],hipY:1.5});
const P=(p:Partial<Pose>):Pose=>({...base(),...p});
const face=(m:Face["mouth"],brow=0,open=0.4):Face=>({mouth:m,open,brow,lid:1,gx:0,gy:0,sweat:false,veins:false});
interface Actor{c:Character;seed:number;body:Body;ry:number;pose:Pose;face:Face;placed:boolean;blob:THREE.Mesh;scale:number;walking:boolean;walk:WalkState}
const world=new PhysicsWorld({gravity:-9.8,restitution:0.35,friction:0.82});
let simTime=0,simInit=false;
const allActors:Actor[]=[];
function actor(kind:"ours"|"girl",shirt:string,pants:string,hairStyle:number,hairColor:number,scale:number,skin="#f2b98c"):Actor{
  const c=new Character(kind,{shirt,pants,skin,hair:(h)=>buildHair(h,hairStyle,hairColor)});
  c.root.scale.setScalar(scale);scene.add(c.root);
  const body=world.addBody({id:`a${allActors.length}`,pos:{x:0,z:99},radius:0.52*scale,height:3.6*scale,mass:scale});
  const blob=new THREE.Mesh(new THREE.CircleGeometry(0.6*scale,18),
    new THREE.MeshBasicMaterial({color:"#000000",transparent:true,opacity:0.2,depthWrite:false}));
  blob.rotation.x=-Math.PI/2;blob.position.y=0.16;scene.add(blob);
  const a:Actor={c,seed:allActors.length*1.7+0.3,body,ry:0,pose:base(),face:face("flat"),placed:false,blob,scale,walking:false,walk:newWalkState(allActors.length)};
  allActors.push(a);return a;
}
// jarak wajah antar tokoh selalu dijaga >= ~2,2 unit: tidak ada muka menempel
const nadia=actor("girl","#ffffff","#2a4a8a",13,0,0.92,"#f7e0c8");   // murid pintar, wajah pucat
const ratna=actor("girl","#2a6b4f","#3a3a4a",9,0,0.98);            // guru (hijau)
const raka=actor("ours","#ffffff","#2a4a8a",3,0,0.94);
const lastri=actor("girl","#d98a3a","#7a4a26",11,4,0.97);
const pakrt=actor("ours","#8a5a2b","#3a3a4a",0,16,1.0,"#e8b088");
addAccessory(pakrt.c.head,6,16);
const nenek=actor("girl","#7a5aa0","#4a3a5a",9,16,0.9,"#e8b088");
const extras=[
  actor("girl","#ffffff","#2a4a8a",13,0,0.92,"#f7d3b5"),
  actor("ours","#ffffff","#2a4a8a",1,0,0.95,"#d9a070"),
  actor("girl","#ffffff","#2a4a8a",11,0,0.91),
  actor("ours","#ffffff","#2a4a8a",2,0,0.94,"#d9a070"),
];
function holdR(a:Actor,obj:THREE.Object3D,x=0,y=-0.1,z=0.15){obj.position.set(x,y,z);a.c.hand.add(obj);return obj;}
function holdL(a:Actor,obj:THREE.Object3D,x=0,y=-0.78,z=0.15){obj.position.set(x,y,z);a.c.arms[0].e.add(obj);return obj;}
const nadiaPaper=holdL(nadia,paperSheet(),0,-1.15,0.35);nadiaPaper.rotation.x=-0.35;
const nadiaPencil=holdR(nadia,pencil(),0,-0.05,0.2);
const nadiaBag=holdL(nadia,schoolBag("#e86a9a"),0,-1.55,0.1);
const ratnaRuler=holdR(ratna,ruler(),0,-0.05,0.25);
const ratnaPapers=holdL(ratna,paperSheet(),0,-1.1,0.35);ratnaPapers.rotation.x=-0.3;
const rakaPaper=holdL(raka,paperSheet(),0,-1.15,0.35);rakaPaper.rotation.x=-0.35;
const rakaPencil=holdR(raka,pencil(),0,-0.05,0.2);
const lastriBook=holdL(lastri,book("#2a7ac0"),0,-0.95,0.3);
const pakrtThermo=holdR(pakrt,thermometer(),0,-0.05,0.3);pakrtThermo.scale.setScalar(1.7);
const nenekBag=holdR(nenek,schoolBag("#7a5aa0"),0,-1.15,0.1);
const exProps=extras.map((a,i)=>{
  const p=holdL(a,paperSheet(),0,-1.15,0.35);p.rotation.x=-0.35;
  const pen=holdR(a,pencil(),0,-0.05,0.2);
  return{p,pen};
});

function place(a:Actor,x:number,z:number,ry:number,pose:Pose,f:Face,bounce=0){
  const jump=Math.hypot(x-a.body.pos.x,z-a.body.pos.z);
  if(!a.placed||jump>2.6){a.body.pos.x=x;a.body.pos.z=z;a.body.vel.x=0;a.body.vel.z=0;a.body.y=0;a.body.vy=0;}
  a.body.target={x,z:z+(((a as any).boost as number)||0)};a.body.hopHeight=bounce;
  a.ry=ry;a.pose=pose;a.face=f;a.placed=true;a.walking=false;a.c.root.visible=true;
}
function placeWalk(a:Actor,x:number,z:number,ry:number,f:Face,arms:WalkArms="swing"){
  place(a,x,z,ry,base(),f);a.walking=true;a.walk.arms=arms;
}
function hide(a:Actor){a.c.root.visible=false;a.blob.visible=false;a.placed=false;}
function buildStatics():StaticCollider[]{
  const doorAng=doorPivot.rotation.y;
  const doorSeg:StaticCollider={kind:"segment",ax:DOOR.hingeX,az:-7.98,
    bx:DOOR.hingeX+DOOR_W*Math.cos(doorAng),bz:-7.98-DOOR_W*Math.sin(doorAng),radius:0.18,top:DOOR_H};
  return [
    {kind:"box",minX:-11,maxX:DOOR.hingeX,minZ:-8.45,maxZ:-7.95,top:12},
    {kind:"box",minX:DOOR.x+DOOR_W/2,maxX:11,minZ:-8.45,maxZ:-7.95,top:12},
    {kind:"box",minX:-11.45,maxX:-10.95,minZ:-8,maxZ:11,top:12},
    {kind:"box",minX:10.95,maxX:11.45,minZ:-8,maxZ:11,top:12},
    doorSeg,
    ...deskPos.map(([dx,dz])=>({kind:"box" as const,minX:dx-1.3,maxX:dx+1.3,minZ:dz-0.75,maxZ:dz+0.75,top:1.75})),
    {kind:"box",minX:-5.7,maxX:-1.5,minZ:-6.65,maxZ:-5.15,top:1.75},
    {kind:"box",minX:-11,maxX:-7.4,minZ:-7.9,maxZ:-6.9,top:5.6},
    {kind:"circle",x:8.9,z:-6.6,radius:0.55},
  ];
}
let prevT=-1;
function applyPhysics(t:number){
  const frameDt=prevT<0||t<=prevT||t-prevT>0.2?1/24:t-prevT;prevT=t;
  if(!simInit||t<simTime-0.001){simTime=Math.max(0,t-1/24);simInit=true;}
  world.bodies=allActors.filter(a=>a.placed&&a.c.root.visible).map(a=>a.body);
  world.setStatics(buildStatics());
  const dt=1/120;
  while(simTime<t-1e-9){const h=Math.min(dt,t-simTime);world.step(h);simTime+=h;}
  for(const a of allActors){
    if(!a.placed){a.blob.visible=false;continue;}
    a.c.root.position.set(a.body.pos.x,a.body.y,a.body.pos.z);
    a.blob.visible=a.c.root.visible;
    a.blob.position.set(a.body.pos.x,0.16,a.body.pos.z);
    const bs=Math.max(0.55,1-a.body.y*0.55);a.blob.scale.set(bs,bs,1);
    if(a.walking){
      const prev=(a as any).prevPos as {x:number;z:number}|undefined;
      let dd=prev?Math.hypot(a.body.pos.x-prev.x,a.body.pos.z-prev.z):0;
      if(dd>0.6)dd=0;
      a.pose=updateWalk(a.walk,a.body.vel.x,a.body.vel.z,a.ry,frameDt,a.scale,dd);
    }else a.walk.amp*=0.8;
    (a as any).prevPos={x:a.body.pos.x,z:a.body.pos.z};
    const blink=Math.sin(t*0.9+a.seed*3)>0.985?0.08:1;
    // blend pose 0,35 dtk agar pergantian pose antar adegan tidak menyentak;
    // rotasi badan dihaluskan agar tidak snap.
    const disp=(a as any).dispPose as Pose|undefined;
    if(!disp||a.walking){(a as any).dispPose=a.pose;(a as any).poseFrom=a.pose;(a as any).poseT=1;}
    else{
      if((a as any).poseTarget!==a.pose){(a as any).poseFrom=disp;(a as any).poseTarget=a.pose;(a as any).poseT=0;}
      (a as any).poseT=Math.min(1,((a as any).poseT as number)+frameDt/0.35);
      const k0=(a as any).poseT as number,kk=k0*k0*(3-2*k0);
      const from=(a as any).poseFrom as Pose,to=a.pose;
      const bl=(x:number[],y:number[])=>x.map((v,j)=>v+(y[j]-v)*kk);
      (a as any).dispPose={armL:bl(from.armL,to.armL),armR:bl(from.armR,to.armR),
        legL:bl(from.legL,to.legL),legR:bl(from.legR,to.legR),
        torso:bl(from.torso,to.torso),head:bl(from.head,to.head),
        hipY:from.hipY+(to.hipY-from.hipY)*kk};
    }
    const ryPrev=(a as any).ryDisp as number|undefined;
    if(ryPrev===undefined)(a as any).ryDisp=a.ry;
    else{let d=a.ry-ryPrev;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;
      (a as any).ryDisp=ryPrev+d*Math.min(1,frameDt*7);}
    a.c.root.rotation.y=(a as any).ryDisp;
    a.c.setPose((a as any).dispPose);a.c.drawFace({...a.face,lid:Math.min(a.face.lid,blink)});
    a.placed=false;
  }
  (window as any).physicsStats={collisions:world.collisions,maxPenetration:world.maxPenetration()};
}
const pointDoorPose=P({armR:[-1.5,0.15,-0.05],armL:[0.2,0.4,-0.7],torso:[0.08,0.35,0]});
const sternPose=P({armL:[0.15,0.85,-1.15],armR:[0.15,0.85,-1.15],torso:[0.05,0,0],head:[0.12,0,0]});
const bowPose=P({torso:[0.42,0,0],head:[0.3,0,0],armL:[0.1,0.15,-0.1],armR:[0.1,0.15,-0.1]});
const shockPose=P({armL:[-0.7,0.2,-2.2],armR:[-0.7,0.2,-2.2],torso:[-0.12,0,0],head:[-0.15,0,0]});
const wavePose=(t:number,s:number):Pose=>P({armR:[-2.45,0.2,-0.3],armL:[0.35,0.3,-0.5]}); // tangan terangkat diam, tanpa gelombang
const holdPaperPose=P({armL:[-0.85,0.25,-0.55],armR:[-0.7,0.15,-0.75],torso:[0.08,0,0]});
const tremblePose=(t:number):Pose=>P({armL:[-0.85+Math.sin(t*8.5)*0.04,0.25,-0.55+Math.sin(t*7.3)*0.05],
  armR:[-0.7+Math.sin(t*9.1)*0.04,0.15,-0.75],torso:[0.16,0,Math.sin(t*6.7)*0.015],head:[0.2,0,0.06]});
const checkPose=P({armR:[-1.35,0.05,-0.12],armL:[0.2,0.3,-0.5],torso:[0.14,0,0],head:[0.18,0,0]});
const stoopPose=P({torso:[0.28,0,0],head:[0.1,0,0],armL:[0.3,0.3,-0.5],armR:[-0.9,0.1,-0.4]});
const wipePose=(t:number,s:number):Pose=>P({armR:[-0.55,0.1,-2.35+Math.sin(t*3+s)*0.25],armL:[-0.6,0.25,-0.55],head:[0.18,0,0.08]});

// ---------- overlay ----------
const out=document.createElement("canvas");out.width=W;out.height=H;document.body.appendChild(out);
const g=out.getContext("2d")!;
const LINES:[string,string][]=[
["Narator","Pagi itu kelas mendadak ribut. Seorang guru mengusir murid paling pintar saat ujian!"],
["Bu Ratna","Keluar, Nadia! Kamu tidak boleh ikut ujian hari ini, titik!"],
["Nadia","Bu, saya sudah belajar semalaman. Kenapa saya diusir?"],
["Raka","Bu, Nadia selalu juara kelas. Ini tidak adil!"],
["Bu Lastri","Ratna, jangan mempermalukan muridmu di depan kelas."],
["Bu Ratna","Bu, tangannya gemetar dan wajahnya pucat sejak tadi!"],
["Nadia","Saya tidak apa-apa, Bu. Saya cuma kurang tidur."],
["Pak RT","Coba saya periksa. Badannya panas tinggi, ini demam berbahaya."],
["Nenek Warti","Untung gurumu cepat. Kalau dipaksakan, kamu bisa pingsan di kelas."],
["Narator","Nadia terdiam memegang kertas ujiannya."],
["Nadia","Maaf, Bu. Saya kira ibu cuma mau menghukum saya."],
["Bu Ratna","Ibu lebih rela kamu marah daripada kamu kenapa-kenapa, Nadia."],
["Bu Lastri","Sudah, kita antar ke UKS sama-sama. Ujiannya menyusul saja."],
["Narator","Guru itu memilih dimarahi muridnya daripada kehilangan muridnya. Kalau kalian suka animasi seperti ini, jangan lupa like, comment, dan share ya. Terima kasih."]];
const STARTS=[0.3,5.95,11.05,15.93,19.94,24.05,28.96,33.11,38.22,43.29,46.39,51.15,55.84,60.99];
const DURS=[4.90,4.35,4.13,3.26,3.36,4.16,3.40,4.36,4.32,2.35,4.01,3.94,4.40,8.46];
function text(str:string,x:number,y:number,size:number,fillC:string,strokeC="#111",lw=8){
  g.font=`900 ${size}px 'Arial Black', Arial, sans-serif`;g.textAlign="center";g.textBaseline="middle";g.lineJoin="round";
  g.strokeStyle=strokeC;g.lineWidth=lw;g.strokeText(str,x,y);g.fillStyle=fillC;g.fillText(str,x,y);
}
function wrap(str:string,maxW:number,size:number):string[]{
  g.font=`700 ${size}px Arial, sans-serif`;const lines:string[]=[];let cur="";
  for(const w of str.split(" ")){const test=cur?cur+" "+w:w;
    if(g.measureText(test).width>maxW&&cur){lines.push(cur);cur=w;}else cur=test;}
  if(cur)lines.push(cur);return lines;
}
type CamKey=[number,[number,number,number],[number,number,number]];
function camPath(t:number,keys:CamKey[]):[[number,number,number],[number,number,number]]{
  // Spline Hermite Catmull-Rom: kecepatan kamera kontinu (C1) antar keyframe,
  // tidak ada stop-start/getaran di sambungan segmen seperti smoothstep per segmen.
  if(t<=keys[0][0])return[keys[0][1],keys[0][2]];
  const last=keys[keys.length-1];
  if(t>=last[0])return[last[1],last[2]];
  let i=1;while(t>=keys[i][0])i++;
  const[t0,p0,l0]=keys[i-1],[t1,p1,l1]=keys[i];
  const pa=keys[Math.max(0,i-2)],pb=keys[Math.min(keys.length-1,i+1)];
  const dt=t1-t0,u=(t-t0)/dt;
  const herm=(a:number[],b:number[],aa:number[],bb:number[],ta:number,tb:number):[number,number,number]=>{
    const out:[number,number,number]=[0,0,0];
    for(let c=0;c<3;c++){
      const m0=0.45*(b[c]-aa[c])/(t1-ta)*dt, m1=0.72*(bb[c]-a[c])/(tb-t0)*dt;
      const u2=u*u,u3=u2*u;
      out[c]=(2*u3-3*u2+1)*a[c]+(u3-2*u2+u)*m0+(-2*u3+3*u2)*b[c]+(u3-u2)*m1;
    }
    return out;
  };
  return[herm(p0,p1,pa[1],pb[1],pa[0],pb[0]),herm(l0,l1,pa[2],pb[2],pa[0],pb[0])];
}
// sorot/fokus kamera berpindah sesekali ke lawan bicara/benda (rack focus ala dracin)
const FOCUS:CamKey[]=[
  [0,[0,0,0],[-0.4,3.0,-4.4]],[3.4,[0,0,0],[-0.4,3.0,-4.4]],[4.1,[0,0,0],[DOOR.x,3.2,-7.6]],
  [5.95,[0,0,0],[1.8,3.1,-5.2]],[8.6,[0,0,0],[1.8,3.1,-5.2]],[9.3,[0,0,0],[-1.2,3.0,-4.2]],
  [11.05,[0,0,0],[-1.2,3.0,-4.2]],[13.6,[0,0,0],[-1.2,2.3,-4.0]],[14.3,[0,0,0],[1.8,3.1,-5.2]],
  [15.93,[0,0,0],[3.6,3.0,-3.4]],[18.2,[0,0,0],[3.6,3.0,-3.4]],[18.9,[0,0,0],[-1.2,3.0,-4.2]],
  [19.94,[0,0,0],[-4.3,3.0,-3.7]],[22.4,[0,0,0],[-4.3,3.0,-3.7]],[23.1,[0,0,0],[1.8,3.1,-5.2]],
  [24.05,[0,0,0],[1.8,3.1,-5.2]],[26.2,[0,0,0],[1.8,3.1,-5.2]],[26.9,[0,0,0],[-1.2,2.5,-4.1]],
  [28.96,[0,0,0],[-1.2,3.0,-4.2]],[31.2,[0,0,0],[-1.2,3.0,-4.2]],[31.9,[0,0,0],[1.8,3.1,-5.2]],
  [33.11,[0,0,0],[1.2,3.0,-3.2]],[35.8,[0,0,0],[1.2,3.0,-3.2]],[36.5,[0,0,0],[1.2,3.1,-4.4]],
  [38.22,[0,0,0],[-4.2,2.8,-1.4]],[40.8,[0,0,0],[-4.2,2.8,-1.4]],[41.5,[0,0,0],[-1.2,3.0,-4.2]],
  [43.29,[0,0,0],[-1.2,2.4,-4.0]],[46.39,[0,0,0],[-1.2,3.0,-4.2]],[49.2,[0,0,0],[-1.2,3.0,-4.2]],
  [49.9,[0,0,0],[1.8,3.1,-5.2]],[51.15,[0,0,0],[1.8,3.1,-5.2]],[53.8,[0,0,0],[1.8,3.1,-5.2]],
  [54.5,[0,0,0],[-1.2,3.0,-4.2]],[55.84,[0,0,0],[-4.3,3.0,-3.7]],[58.4,[0,0,0],[-4.3,3.0,-3.7]],
  [59.1,[0,0,0],[DOOR.x,3.4,-7.6]],[60.99,[0,0,0],[0.6,3.0,-4.4]],[66,[0,0,0],[DOOR.x,3.0,-7.4]],
  [75,[0,0,0],[2.6,3.0,-4.2]],
];
const POS:{[k:string]:[number,number]}={
  nadia:[-1.2,-4.2],ratna:[1.8,-5.2],raka:[3.6,-3.4],lastri:[-4.3,-3.7],
  pakrt:[1.2,-3.2],nenek:[-4.2,-1.4]};
function update(t:number){
  let big="";
  nadiaBag.visible=t>=55.84;
  ratnaRuler.visible=t<55.84; ratnaPapers.visible=t>=55.84;
  pakrtThermo.visible=t>=33.11;
  nenekBag.visible=t>=55.84;
  // murid latar di belakang meja memegang kertas+pensil, menoleh ke pembicara
  const exPos:[number,number][]=[[-8.6,-5.2],[8.6,-5.2],[-8.8,-0.8],[8.8,-0.8]];
  extras.forEach((a,i)=>{
    const[x,z]=exPos[i];
    const shocked=t<24;
    place(a,x,z,faceTo(x,z,0,-4.6),shocked?shockPose:holdPaperPose,
      face(shocked?"o":t>55.84?"smile":"flat",shocked?-0.6:-0.2));
  });
  const acts:{[k:string]:Actor}={nadia,ratna,raka,lastri,pakrt,nenek};
  const crowd=(speaker:string,present:string[])=>{
    for(const k of Object.keys(POS)){
      const a=acts[k];(a as any).boost=k===speaker?0.55:0;
      if(!present.includes(k)){hide(a);continue;}
      let[x,z]=POS[k];const[sx,sz]=POS[speaker];
      if(k==="pakrt"&&t>=38.22){const kk=seg(t,38.22,39.4);x=lerp(1.2,3.1,kk);z=lerp(-3.2,-1.9,kk);}
      if(k==="nenek"&&t>=43.29){const kk=seg(t,43.29,44.5);x=lerp(-4.2,-6.8,kk);z=lerp(-1.4,-4.8,kk);}
      if(k==="raka"&&t>=19.94&&t<24.05){const kk=seg(t,19.94,21.2);x=lerp(6.2,3.6,kk);z=lerp(0.6,-3.4,kk);}
      const ry=k===speaker?faceTo(x,z,k==="ratna"?-1.2:1.8,k==="ratna"?-4.2:-5.2):faceTo(x,z,sx,sz);
      let pose=holdPaperPose,f=face("flat",0.15);
      if(k==="nadia"){pose=tremblePose(t);f=face("wavy",-0.6);}
      if(k==="ratna"){pose=sternPose;f=face("flat",0.8);}
      if(k==="raka"){pose=holdPaperPose;f=face("o",-0.5);}
      if(k==="lastri"){pose=P({armL:[-0.7,0.25,-0.6],armR:[0.2,0.3,-0.5]});f=face("flat",0.3);}
      if(k==="pakrt"){pose=checkPose;f=face("flat",0.5);}
      if(k==="nenek"){pose=stoopPose;f=face("flat",0.4);}
      place(a,x,z,ry,pose,f);
    }
  };
  const ALL=["nadia","ratna","raka","lastri","pakrt","nenek"];
  if(t<5.95){ // HOOK: guru menunjuk pintu mengusir Nadia yang gemetar memegang kertas
    big="KELUAR DARI KELAS!";
    crowd("ratna",["nadia","ratna","raka"]);
    place(ratna,...POS.ratna,faceTo(...POS.ratna,DOOR.x,-7.6),pointDoorPose,face("shout",0.9,0.9));
    place(nadia,...POS.nadia,faceTo(...POS.nadia,1.8,-5.2),tremblePose(t),face("shout",-0.7,0.85));
    place(raka,...POS.raka,faceTo(...POS.raka,1.8,-5.2),shockPose,face("o",-0.7));
  }else if(t<11.05){ // Bu Ratna mengusir, zoom muka guru
    big="TIDAK BOLEH UJIAN!";
    crowd("ratna",["nadia","ratna","raka"]);
    place(ratna,...POS.ratna,faceTo(...POS.ratna,-1.2,-4.2),
      P({armR:[-1.5,0.1,-0.08],armL:[0.25,0.35,-0.4],torso:[0.1,-0.15,0]}),face("shout",0.9,0.9));
    place(nadia,...POS.nadia,faceTo(...POS.nadia,1.8,-5.2),wipePose(t,1),face("wavy",-0.8));
  }else if(t<15.93){ // Nadia protes memegang kertas ujian
    big="SUDAH BELAJAR SEMALAMAN!";
    crowd("nadia",["nadia","ratna","raka"]);
    place(nadia,...POS.nadia,faceTo(...POS.nadia,1.8,-5.2),
      P({armL:[-1.15,0.2,-0.35],armR:[-0.9,0.1,-0.6],torso:[0.14,0,0]}),face("shout",-0.6,0.85));
    place(ratna,...POS.ratna,faceTo(...POS.ratna,-1.2,-4.2),sternPose,face("flat",0.9));
  }else if(t<19.94){ // Raka membela; Bu Lastri masuk berjalan dari kiri
    big="SELALU JUARA KELAS!";
    crowd("raka",["nadia","ratna","raka"]);
    {const kk=seg(t,15.93,17.0);const rx=lerp(3.6,6.2,kk),rz=lerp(-3.4,0.6,kk);
     if(kk<1)placeWalk(raka,rx,rz,faceTo(rx,rz,1.8,-5.2),face("shout",0.5,0.85));
     else place(raka,rx,rz,faceTo(rx,rz,1.8,-5.2),
      P({armR:[-1.45,0.1,-0.1],armL:[-0.8,0.25,-0.55],torso:[0.12,0,0]}),face("shout",0.5,0.85));}
    const k=seg(t,17.2,19.8);
    const lx=lerp(-9.6,-4.3,k),lz=lerp(1.8,-3.7,k);
    if(t>17.2)placeWalk(lastri,lx,lz,faceTo(lx,lz,1.8,-5.2),face("flat",0.4));
    else hide(lastri);
  }else if(t<24.05){ // Bu Lastri menegur memegang buku
    crowd("lastri",["nadia","ratna","raka","lastri"]);
    place(lastri,...POS.lastri,faceTo(...POS.lastri,1.8,-5.2),
      P({armR:[-1.4,0.1,-0.1],armL:[-0.7,0.25,-0.6]}),face("flat",0.7));
    place(ratna,...POS.ratna,faceTo(...POS.ratna,-4.3,-3.7),sternPose,face("flat",0.6));
  }else if(t<28.96){ // Guru: tangan gemetar wajah pucat; Pak RT masuk lewat pintu
    big="WAJAHNYA PUCAT!";
    crowd("ratna",["nadia","ratna","raka","lastri"]);
    place(ratna,...POS.ratna,faceTo(...POS.ratna,-1.2,-4.2),
      P({armR:[-1.25,0.05,-0.25],armL:[0.2,0.3,-0.5],torso:[0.16,-0.2,0],head:[0.12,0,0]}),face("shout",0.7,0.85));
    place(nadia,...POS.nadia,faceTo(...POS.nadia,1.8,-5.2),tremblePose(t),face("wavy",-0.8));
    const k=seg(t,26.2,28.8);
    if(t>26.2){const px=lerp(DOOR.x,1.2,k),pz=lerp(-7.2,-3.2,k);
      placeWalk(pakrt,px,pz,faceTo(px,pz,-1.2,-4.2),face("flat",0.3));}
    else hide(pakrt);
  }else if(t<33.11){ // Nadia menyangkal; Nenek masuk menyamping lewat pintu
    crowd("nadia",["nadia","ratna","raka","lastri","pakrt"]);
    place(nadia,...POS.nadia,faceTo(...POS.nadia,1.8,-5.2),sternPose,face("flat",0.4));
    place(pakrt,...POS.pakrt,faceTo(...POS.pakrt,-1.2,-4.2),base(),face("flat",0.3));
    const k=seg(t,30.2,32.9);
    if(t>30.2){const nx=lerp(DOOR.x,-4.2,k),nz=lerp(-7.0,-1.4,k);
      placeWalk(nenek,nx,nz,faceTo(nx,nz,-1.2,-4.2),face("flat",0.4));}
    else hide(nenek);
  }else if(t<38.22){ // Pak RT memeriksa termometer ke arah Nadia, jarak wajah aman
    big="DEMAM BERBAHAYA!";
    crowd("pakrt",ALL);
    place(pakrt,...POS.pakrt,faceTo(...POS.pakrt,-1.2,-4.2),checkPose,face("flat",0.6));
    place(nadia,...POS.nadia,faceTo(...POS.nadia,1.2,-3.2),tremblePose(t),face("o",-0.8));
    place(ratna,...POS.ratna,faceTo(...POS.ratna,1.2,-3.2),sternPose,face("flat",0.5));
  }else if(t<43.29){ // Nenek menasihati
    crowd("nenek",ALL);
    place(nenek,...POS.nenek,faceTo(...POS.nenek,-1.2,-4.2),
      P({armR:[-1.2,0.1,-0.3],armL:[0.3,0.3,-0.5],torso:[0.22,0,0]}),face("flat",0.5));
    place(pakrt,...POS.pakrt,faceTo(...POS.pakrt,-4.2,-1.4),checkPose,face("flat",0.3));
  }else if(t<46.39){ // Nadia terdiam memegang kertas ujian
    crowd("nadia",ALL);
    place(nadia,...POS.nadia,faceTo(...POS.nadia,1.8,-5.2),
      P({armL:[-1.0,0.2,-0.4],armR:[-0.6,0.15,-0.7],torso:[0.3,0,0],head:[0.42,0,0]}),face("wavy",-0.8));
    place(ratna,...POS.ratna,faceTo(...POS.ratna,-1.2,-4.2),base(),face("wavy",-0.4));
  }else if(t<51.15){ // Nadia minta maaf menunduk ke guru
    crowd("nadia",ALL);
    place(nadia,...POS.nadia,faceTo(...POS.nadia,1.8,-5.2),bowPose,face("wavy",-0.7));
    place(ratna,...POS.ratna,faceTo(...POS.ratna,-1.2,-4.2),base(),face("smile",-0.4));
  }else if(t<55.84){ // Guru menjawab lembut, jarak wajah tetap aman
    crowd("ratna",ALL);
    place(ratna,...POS.ratna,faceTo(...POS.ratna,-1.2,-4.2),
      P({armR:[-0.95,0.1,-0.35],armL:[0.2,0.3,-0.5],torso:[0.1,0,0]}),face("smile",-0.5));
    place(nadia,...POS.nadia,faceTo(...POS.nadia,1.8,-5.2),bowPose,face("wavy",-0.6));
  }else if(t<60.99){ // Bu Lastri: antar ke UKS, menunjuk pintu
    big="ANTAR KE UKS!";
    crowd("lastri",ALL);
    place(lastri,...POS.lastri,faceTo(...POS.lastri,DOOR.x,-7.6),pointDoorPose,face("smile",-0.4));
    place(nadia,...POS.nadia,faceTo(...POS.nadia,-4.3,-3.7),
      P({armL:[0.3,0.35,-0.55],armR:[-0.6,0.2,-0.6]}),face("smile",-0.5));
    place(ratna,...POS.ratna,faceTo(...POS.ratna,-4.3,-3.7),base(),face("smile",-0.5));
  }else{ // penutup: Nadia pegang gagang, buka pintu, masuk UKS lega, kelompok melambai
    big=t<67?"GURU PENYELAMAT":"CEPAT SEMBUH, NADIA";
    const wave=t>70.6;
    if(t<64.8){
      const k=seg(t,61.2,64.8);
      const nx=lerp(-1.2,DOOR.x,k),nz=lerp(-4.2,-6.35,k)+Math.sin(k*Math.PI)*0.7;
      placeWalk(nadia,nx,nz,faceTo(nx,nz,DOOR.x,-8),face("smile",-0.5),"hold");
    }else if(t<66.4){
      place(nadia,DOOR.x,-6.35,Math.PI,
        P({armR:[-1.05,0.05,-0.15],armL:[0.3,0.35,-0.55],torso:[0.1,0,0]}),face("smile",-0.5));
    }else if(t<68.6){
      const k=seg(t,66.4,68.6);
      placeWalk(nadia,DOOR.x,lerp(-6.35,-10.3,k),Math.PI,face("smile",-0.5),"hold");
    }else{
      place(nadia,DOOR.x,-7.85,0.12,wavePose(t,5),face("grin",-0.4));
    }
    const follow=(a:Actor,x0:number,z0:number,x1:number,z1:number,s:number)=>{
      if(!wave){const k=seg(t,61.2,68.8);
        const x=lerp(x0,x1,k),z=lerp(z0,z1,k);
        placeWalk(a,x,z,faceTo(x,z,DOOR.x,-8),face("smile",-0.4));}
      else place(a,x1,z1,0.1,wavePose(t,s),face("grin",-0.4));
    };
    follow(ratna,1.8,-5.2,2.6,-4.9,1);
    follow(lastri,-4.3,-3.7,-0.6,-4.6,7);
    follow(raka,3.6,-3.4,3.9,-2.5,3);
    follow(pakrt,1.2,-3.2,0.9,-3.1,9);
    follow(nenek,-4.2,-1.4,-3.0,-3.3,11);
    extras.forEach((a,i)=>{
      const[x,z]=[[-8.6,-5.2],[8.6,-5.2],[-8.8,-0.8],[8.8,-0.8]][i];
      if(wave)place(a,x,z,faceTo(x,z,DOOR.x,-8),wavePose(t,i*2+2),face("grin",-0.4));
    });
  }
  doorPivot.rotation.y=(t>26.2&&t<30.2?seg(t,26.2,27.4)*(1-seg(t,29.2,30.2))*1.5:0)
    +(t>=30.2&&t<33.11?seg(t,30.2,31.2)*(1-seg(t,32.2,33.11))*1.5:0)
    +seg(t,65.2,66.8)*1.85;
  applyPhysics(t);
  // ===== Kamera dracin: zoom muka pembicara, fokus berpindah, banyak sisi =====
  const CIN:CamKey[]=[
    // Shot dialog utama dari depan: 2 aktor bicara bersama dalam frame, wajah
    // keduanya terlihat profil/depan-samping, jarak wajah dijaga, tidak ada
    // kepala/punggung/bahu di foreground. Pembicara jadi utama lewat titik
    // tatap bergeser ke pembicara + push-in lambat + aktor maju 0,55 unit.
    // Wide banyak murid secukupnya, aktor pendukung berlapis di latar/samping.
    [0,[-8.5,5.5,20.6],[0.4,2.9,-4.8]],[3.2,[1.2,4.8,12.5],[0.8,2.8,-4.9]],
    [5.95,[0.6,4.1,7.6],[0.5,2.6,-4.8]],                                    // wide hook -> two-shot
    [7.0,[-0.1,3.8,5.9],[0.9,2.4,-4.8]],[9.2,[0.0,3.75,5.4],[1.0,2.4,-4.8]], // Ratna bicara, Nadia di frame
    [10.2,[0.7,3.8,5.9],[-0.3,2.4,-4.7]],[14.8,[0.6,3.75,5.3],[-0.4,2.4,-4.7]], // Nadia bicara lama
    [15.9,[1.2,4.4,7.5],[1.8,2.6,-3.6]],                                    // wide transisi Raka maju
    [16.9,[-3.6,3.8,3.9],[4.0,2.4,-2.3]],[18.9,[-3.2,3.75,3.6],[4.1,2.4,-2.3]], // two-shot Raka-Ratna
    [19.9,[0.4,6.4,14.5],[0.0,2.5,-4.2]],                                   // wide banyak murid
    [20.9,[-2.0,3.9,8.6],[-2.6,2.4,-4.4]],[23.4,[-1.95,3.85,8.1],[-2.65,2.4,-4.4]], // two-shot Lastri-Ratna
    [24.6,[-0.2,3.4,6.0],[0.8,2.5,-4.8]],[26.8,[-0.1,3.35,5.5],[0.9,2.5,-4.8]],   // Ratna pucat, Nadia frame
    [27.8,[0.9,3.6,5.2],[-0.5,2.4,-4.4]],[28.9,[0.85,3.55,4.95],[-0.55,2.4,-4.4]], // reaksi Nadia sebentar
    [30.0,[0.7,3.8,5.9],[-0.3,2.4,-4.7]],[32.6,[0.6,3.75,5.35],[-0.4,2.4,-4.7]],   // Nadia menyangkal
    [33.7,[0.5,3.8,6.6],[0.3,2.4,-3.7]],[36.6,[0.45,3.75,6.1],[0.35,2.4,-3.7]],    // two-shot PakRT-Nadia termometer
    [37.5,[0.8,3.7,5.6],[-0.4,2.4,-4.5]],[38.2,[0.75,3.7,5.45],[-0.45,2.4,-4.5]],  // reaksi Nadia
    [39.2,[-1.6,3.8,8.2],[-3.0,2.35,-2.8]],[42.4,[-1.55,3.75,7.7],[-3.05,2.35,-2.8]], // two-shot Nenek-Nadia lama
    [43.6,[0.7,3.8,5.9],[-0.3,2.4,-4.7]],[49.9,[0.55,3.75,5.15],[-0.45,2.4,-4.7]],   // Nadia terdiam->maaf
    [51.0,[-0.1,3.8,5.9],[0.9,2.4,-4.8]],[54.6,[0.0,3.75,5.3],[1.0,2.4,-4.8]],     // Ratna lembut
    [55.6,[0.3,4.6,9.5],[0.2,2.7,-4.6]],                                    // wide secukupnya
    [56.7,[-2.0,3.9,8.8],[-2.6,2.4,-4.2]],[58.9,[-1.95,3.85,8.3],[-2.65,2.4,-4.2]], // Lastri antar UKS, Nadia frame
    [60.0,[-6.5,5.2,14.5],[0.6,2.8,-4.8]],[60.99,[-5.8,5.0,13.8],[1.0,2.8,-4.9]],  // wide kelas+pintu
    [61.9,[-4.0,6.2,14.0],[2.5,2.8,-5.6]],[64.6,[-3.0,6.3,14.3],[2.8,2.8,-5.7]],      // tracking Nadia ke pintu
    [65.4,[-2.4,6.4,14.5],[3.0,2.8,-5.8]],[67.4,[-2.0,6.4,14.5],[3.0,2.8,-5.8]], // pintu UKS
    [69.6,[-0.8,6.6,14.2],[3.4,2.9,-5.4]],
    [75,[0.5,6.8,13.5],[3.6,2.9,-5.2]],                                     // penutup berdiri tersenyum, tanpa gelombang
  ];
  const[cp,cl]=camPath(t,CIN);
  camera.position.set(Math.max(-10.6,Math.min(10.6,cp[0])),cp[1],Math.max(-7.35,cp[2]));camera.lookAt(cl[0],cl[1],cl[2]);
  const[,fp]=camPath(t,FOCUS);
  (window as any).focusPoint=fp;
  return big;
}

const blurCanvas=document.createElement("canvas");blurCanvas.width=360;blurCanvas.height=640;
const blurCtx=blurCanvas.getContext("2d")!;
const sharpCanvas=document.createElement("canvas");sharpCanvas.width=720;sharpCanvas.height=1280;
const sharpCtx=sharpCanvas.getContext("2d")!;
const maskSprite=document.createElement("canvas");maskSprite.width=512;maskSprite.height=512;
{const mg=maskSprite.getContext("2d")!;
 const grad=mg.createRadialGradient(256,256,90,256,256,256);
 grad.addColorStop(0,"rgba(0,0,0,1)");grad.addColorStop(0.72,"rgba(0,0,0,1)");grad.addColorStop(1,"rgba(0,0,0,0)");
 mg.fillStyle=grad;mg.fillRect(0,0,512,512);}

(window as any).renderFrame=(t:number):string=>{
  const big=update(Math.min(t,DUR-0.001));
  renderer.render(scene,camera);
  const fp=(window as any).focusPoint as number[]|undefined;
  if(fp){
    const v=new THREE.Vector3(fp[0],fp[1],fp[2]).project(camera);
    const fx=(v.x*0.5+0.5)*W,fy=(-v.y*0.5+0.5)*H;
    const dist=camera.position.distanceTo(new THREE.Vector3(fp[0],fp[1],fp[2]));
    const rx=Math.max(250,Math.min(460,2100/dist)),ry=rx*1.45;
    blurCtx.imageSmoothingEnabled=true;blurCtx.imageSmoothingQuality="high";
    blurCtx.drawImage(renderer.domElement,0,0,360,640);
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";
    g.drawImage(blurCanvas,-6,-6,W+12,H+12);
    sharpCtx.globalCompositeOperation="source-over";
    sharpCtx.clearRect(0,0,W,H);
    sharpCtx.drawImage(renderer.domElement,0,0,W,H);
    sharpCtx.globalCompositeOperation="destination-in";
    sharpCtx.drawImage(maskSprite,fx-rx,fy-ry,rx*2,ry*2);
    g.drawImage(sharpCanvas,0,0);
  }else g.drawImage(renderer.domElement,0,0,W,H);
  g.save();const grad=g.createLinearGradient(0,0,0,196);grad.addColorStop(0,"rgba(0,0,0,0.46)");grad.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=grad;g.fillRect(0,0,W,196);g.restore();
  text("GURU INI MENGUSIR MURID",W/2,44,40,"#ffd21f","#c1121f",10);
  text("PALING PINTAR DARI KELAS!",W/2,94,40,"#ffd21f","#c1121f",10);
  text("DUNIA BLOXE",W/2,144,26,"#ffffff","#111",6);
  if(big)text(big,322,240,big.length>17?38:big.length>12?48:62,"#ffffff","#b3121b",12);
  const idx=STARTS.findIndex((s,i)=>t>=s&&t<s+DURS[i]+0.35);
  if(idx>=0){
    const str=LINES[idx][1],size=34,lines=wrap(str,620,size),lh=42,padY=14;
    const boxH=lines.length*lh+padY*2,boxW=660,boxX=(W-boxW)/2,boxY=1120-boxH;
    g.save();g.fillStyle="rgba(0,0,0,0.62)";g.beginPath();g.roundRect(boxX,boxY,boxW,boxH,16);g.fill();g.restore();
    lines.forEach((ln,i)=>{g.font=`700 ${size}px Arial, sans-serif`;g.textAlign="center";g.textBaseline="middle";
      g.fillStyle="#ffffff";g.fillText(ln,W/2,boxY+padY+lh/2+i*lh);});
  }
  return out.toDataURL("image/jpeg",0.98);
};
(window as any).ready=true;
