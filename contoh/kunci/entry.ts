import * as THREE from "three";
import { Character, box, mat, type Face, type Pose } from "../../engine/app/src/anim/character";
import { buildHair, addAccessory } from "../../engine/app/src/studio/hair";
import { PhysicsWorld, type Body, type StaticCollider } from "../../modul/physics";
import { newWalkState, updateWalk, type WalkState } from "../../modul/walk";

const W=720,H=1280,DUR=75;
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:"high-performance"});
renderer.setSize(720,1280);renderer.setPixelRatio(1);
const MAX_ANISO=renderer.capabilities.getMaxAnisotropy();
const scene=new THREE.Scene();
scene.background=new THREE.Color("#f4f8fb"); // putih terang bersih, walau cerita tengah malam
scene.fog=new THREE.Fog("#f4f8fb",80,220);
scene.add(new THREE.HemisphereLight("#ffffff","#dfe8ee",2.0));
const sun=new THREE.DirectionalLight("#ffffff",2.1);sun.position.set(-18,20,16);scene.add(sun);
const camera=new THREE.PerspectiveCamera(64,9/16,0.1,300);
const fill=new THREE.DirectionalLight("#ffffff",0.9);fill.position.set(1,2,3);
camera.add(fill,fill.target);fill.target.position.set(0,0,-5);scene.add(camera);
const put=<T extends THREE.Object3D>(p:THREE.Object3D,o:T,x=0,y=0,z=0):T=>{o.position.set(x,y,z);p.add(o);return o;};
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const seg=(t:number,a:number,b:number)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x);};
const lerp=THREE.MathUtils.lerp;
const faceTo=(x:number,z:number,tx:number,tz:number)=>Math.atan2(tx-x,tz-z);
function flatBox(w:number,h:number,d:number,color:string,x:number,y:number,z:number){
  const m=new THREE.MeshStandardMaterial({color,roughness:0.95,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);scene.add(mesh);return mesh;
}
function signBoard(text:string,w:number,bg="#b3262e",fg="#ffffff"){
  const sc=document.createElement("canvas");sc.width=1024;sc.height=192;
  const c=sc.getContext("2d")!;c.fillStyle=bg;c.fillRect(0,0,1024,192);
  c.fillStyle=fg;c.font="900 104px Arial";c.textAlign="center";c.textBaseline="middle";
  c.fillText(text,512,100);
  const tex=new THREE.CanvasTexture(sc);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=MAX_ANISO;
  return new THREE.Mesh(new THREE.PlaneGeometry(w,w*0.1875),new THREE.MeshStandardMaterial({map:tex,roughness:0.8}));
}

// ---------- dunia: tanah, jalan terhubung, bukit, pohon ----------
const ground=new THREE.Mesh(new THREE.PlaneGeometry(220,220),mat("#b9d6ab",0.95));
ground.rotation.x=-Math.PI/2;ground.position.y=-0.05;scene.add(ground);
flatBox(140,0.04,5.5,"#6a7078",4,0.0,11.5);                       // jalan kampung depan rumah-pos ronda
for(let x=-56;x<64;x+=5)flatBox(1.6,0.02,0.2,"#ffd23a",x,0.03,11.5);
flatBox(140,0.05,1.7,"#e9e4d8",4,0.02,8.2);                        // trotoar
flatBox(5.5,0.04,70,"#6a7078",-26,0.0,-4);flatBox(5.5,0.04,70,"#6a7078",34,0.0,-4);
function hill(x:number,z:number,r:number,h:number,color:string,snow=false){
  const g=new THREE.Group();const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,7),mat(color,0.95));
  m.position.y=h/2;g.add(m);
  if(snow){const cap=new THREE.Mesh(new THREE.ConeGeometry(r*0.34,h*0.34,7),mat("#ffffff",0.9));cap.position.y=h*0.83;g.add(cap);}
  for(let i=0;i<4;i++){const a=i*1.4+x,rr=r*(0.45+(i%3)*0.16);
    put(g,box(3.4,2.6,3,i%2?"#f4f8fb":"#e6eef4"),Math.cos(a)*rr,h*(1-rr/r)*0.82,Math.sin(a)*rr*0.55+r*0.28);}
  g.position.set(x,0,z);scene.add(g);
}
hill(-44,-78,28,28,"#8fbc8a");hill(48,-82,30,32,"#84b184");hill(2,-118,46,54,"#a8bfd4",true);
function tree(s:number){const g=new THREE.Group();put(g,box(0.42,2.8,0.42,"#6b4a33"),0,1.4,0);
  const gr=["#4f8f3a","#5da443","#3f7c33"];
  for(let i=0;i<13;i++){const m=new THREE.Mesh(new THREE.IcosahedronGeometry(0.8,0),mat(gr[i%3],0.9));
    put(g,m,Math.sin(i*2.4)*1.1*((i%4)/3),3+(i%5)*0.36,Math.cos(i*2.4)*((i%3)/2));}
  g.scale.setScalar(s);return g;}
for(const[x,z,s]of[[-15,4,1.25],[-12.5,6.5,1.05],[-16,-12,1.2],[26,-10,1.25],[30,5,1.1]]as const)put(scene,tree(s),x,0,z);

// rumah tetangga berdempetan (kota tidak kosong), besar tinggi
function neighborHouse(x:number,z:number,w:number,h:number,color:string,roof:string){
  put(scene,box(w,h,9,color),x,h/2,z);
  for(const sd of[-1,1]){const rf=put(scene,box(w*0.62,0.4,10.5,roof),x+sd*w*0.26,h+1.6,z);rf.rotation.z=-sd*0.34;}
  put(scene,box(2.4,5.8,0.25,"#6b4a33"),x-1.8,2.9,z+4.55);
  for(const wx of[1.6,4.2])put(scene,box(2.0,2.6,0.18,"#bfe3f2"),x+wx-1,5.6,z+4.55);
}
neighborHouse(-19,-13,13,12,"#f7fafc","#b3262e");
neighborHouse(31,-14,14,13,"#eef6ee","#7a9ab0");
neighborHouse(-20,22,13,11,"#fdf3f3","#8a6a4a");

// ---------- rumah utama: teras + dapur, pintu lega ----------
const DOOR_W=2.4,DOOR_H=5.8;
let doorPivot:THREE.Group;
const WALL_H=11.5,WALL="#fbfcfd",TRIM="#7a9ab0";
// lantai teras + ruang tamu
flatBox(23,0.14,6.5,"#e8eef2",0,0.07,-4.8);
flatBox(23,0.14,13,"#eef2f4",0,0.07,-14.5);
// dinding depan dengan celah pintu x -1,2..1,2 di z=-8
put(scene,box(9.8,WALL_H,0.4,WALL),-6.1,WALL_H/2,-8);
put(scene,box(9.8,WALL_H,0.4,WALL),6.1,WALL_H/2,-8);
put(scene,box(DOOR_W,WALL_H-DOOR_H,0.4,WALL),0,DOOR_H+(WALL_H-DOOR_H)/2,-8);
put(scene,box(22,1.1,0.46,TRIM),0,0.55,-7.95);
// jendela depan besar berkaca + kusen
for(const wx of[-6.4,6.4]){
  const glass=new THREE.Mesh(new THREE.PlaneGeometry(3.6,4.4),
    new THREE.MeshStandardMaterial({color:"#dff2fb",transparent:true,opacity:0.6,roughness:0.15,side:THREE.DoubleSide}));
  put(scene,glass,wx,5.8,-7.78);
  put(scene,box(3.9,0.28,0.2,"#6b4a33"),wx,8.1,-7.76);put(scene,box(3.9,0.28,0.2,"#6b4a33"),wx,3.5,-7.76);
  put(scene,box(0.22,4.6,0.2,"#6b4a33"),wx,5.8,-7.76);
  put(scene,box(4.1,0.5,0.8,"#b3262e"),wx,2.9,-7.6);
  for(let i=0;i<5;i++){const fl=new THREE.Mesh(new THREE.SphereGeometry(0.22,10,8),mat(["#e86a9a","#f2c14e","#d94f30"][i%3],0.8));
    put(scene,fl,wx-1.5+i*0.75,3.35,-7.55);}
}
// atap rumah + atap teras + pilar
for(const sd of[-1,1]){const rf=put(scene,box(13.5,0.45,17,"#b3262e"),sd*5.4,WALL_H+2.3,-13);rf.rotation.z=-sd*0.33;}
const porchRoof=put(scene,box(23.5,0.35,7.5,"#a83a30"),0,8.6,-4.6);porchRoof.rotation.x=0.1;
for(const px of[-10.4,-5.2,5.2,10.4])put(scene,box(0.55,8.4,0.55,"#8a5a2b"),px,4.2,-1.6);
// pintu berengsel + gagang terjangkau
{
  for(const sd of[-1,1])put(scene,box(0.32,DOOR_H+0.25,0.5,"#5e3a1e"),sd*(DOOR_W/2+0.14),(DOOR_H+0.25)/2,-7.95);
  put(scene,box(DOOR_W+0.65,0.36,0.5,"#5e3a1e"),0,DOOR_H+0.16,-7.95);
  doorPivot=new THREE.Group();doorPivot.position.set(-DOOR_W/2,0,-7.9);scene.add(doorPivot);
  put(doorPivot,box(DOOR_W,DOOR_H,0.18,"#7a4a26"),DOOR_W/2,DOOR_H/2,0);
  put(doorPivot,box(DOOR_W-0.55,2.1,0.08,"#8a5a2b"),DOOR_W/2,4.35,0.12);
  put(doorPivot,box(DOOR_W-0.55,2.1,0.08,"#8a5a2b"),DOOR_W/2,1.45,0.12);
  put(doorPivot,box(0.16,0.5,0.16,"#c8c8c8"),DOOR_W-0.35,2.1,0.2);
  put(doorPivot,box(0.62,0.13,0.13,"#e8e8e8"),DOOR_W-0.62,2.28,0.24);
  // silinder kunci besar di bawah gagang, terlihat saat insert kunci berputar
  const lockCyl=new THREE.Mesh(new THREE.CylinderGeometry(0.24,0.24,0.16,20),mat("#d9b23a",0.3));
  lockCyl.rotation.x=Math.PI/2;put(doorPivot,lockCyl,DOOR_W-0.42,1.78,0.2);
  put(doorPivot,box(0.09,0.3,0.06,"#2a2a2a"),DOOR_W-0.42,1.78,0.3);
}
// lampu teras putih menyala terang di atas pintu (tengah malam, visual tetap putih)
put(scene,box(0.14,0.7,0.14,"#666666"),0,7.15,-7.8);
const porchLamp=new THREE.Mesh(new THREE.SphereGeometry(0.42,16,12),new THREE.MeshBasicMaterial({color:"#ffffff"}));
put(scene,porchLamp,0,6.65,-7.55);
const porchLight=new THREE.PointLight("#ffffff",55,22,1.6);
porchLight.position.set(0,6.4,-6.4);scene.add(porchLight);
// dapur: dinding putih bersih, kabinet, kompor+panci, kulkas, meja makan, lampu
put(scene,box(22,WALL_H,0.4,"#fbfcfd"),0,WALL_H/2,-21);
for(const sd of[-1,1])put(scene,box(0.4,WALL_H,13,"#f2f6f8"),sd*11,WALL_H/2,-14.5);
put(scene,box(22,0.35,13.5,"#ffffff"),0,WALL_H+0.17,-14.5);
flatBox(12,0.06,5.5,"#dfe9ee",0,0.17,-16.8);
{ // kabinet dapur sepanjang dinding belakang + wastafel
  put(scene,box(13,2.0,1.5,"#7ab0c8"),1.5,1.05,-20.1);
  put(scene,box(13.3,0.18,1.7,"#ffffff"),1.5,2.14,-20.1);
  for(let i=0;i<5;i++)put(scene,box(0.12,0.5,0.1,"#e8e8e8"),-3.6+i*2.6,1.5,-19.3);
  put(scene,box(2.2,0.25,1.1,"#c0c8d0"),-3.4,2.25,-20.1);
  const faucet=new THREE.Mesh(new THREE.TorusGeometry(0.34,0.06,8,16,Math.PI),mat("#c0c8d0",0.3));
  put(scene,faucet,-3.4,2.65,-20.45);
  // kabinet atas + piring warna-warni
  put(scene,box(9,2.2,1.0,"#a8cade"),0.5,7.6,-20.4);
  for(let i=0;i<6;i++){const plate=new THREE.Mesh(new THREE.CylinderGeometry(0.34,0.34,0.07,16),
      mat(["#ffffff","#f2c14e","#e88ab0","#6ab0e8","#5da443","#d94f30"][i],0.4));
    plate.rotation.x=Math.PI/2.3;put(scene,plate,-3.2+i*1.45,5.9,-20.55);}
  // kompor 4 tungku + panci besar bertutup + wajan
  put(scene,box(2.6,2.1,1.6,"#3a3f46"),5.6,1.1,-20.0);
  put(scene,box(2.7,0.16,1.7,"#22262c"),5.6,2.24,-20.0);
  for(const sx of[-0.62,0.62])for(const sz of[-0.4,0.4]){
    const burner=new THREE.Mesh(new THREE.CylinderGeometry(0.34,0.34,0.08,16),mat("#111418",0.5));
    put(scene,burner,5.6+sx,2.36,-20.0+sz);}
  const potBig=new THREE.Mesh(new THREE.CylinderGeometry(0.58,0.5,0.72,18),mat("#c0c8d0",0.3));
  put(scene,potBig,4.98,2.78,-20.4);
  const potLid=new THREE.Mesh(new THREE.SphereGeometry(0.56,18,10,0,Math.PI*2,0,Math.PI/2),mat("#d9dee4",0.3));
  put(scene,potLid,4.98,3.12,-20.4);
  put(scene,box(0.22,0.18,0.22,"#2a2a2a"),4.98,3.62,-20.4);
  const wok=new THREE.Mesh(new THREE.CylinderGeometry(0.62,0.34,0.34,18),mat("#2a2e34",0.45));
  put(scene,wok,6.22,2.56,-19.6);
  put(scene,box(0.9,0.09,0.12,"#6b4a33"),7.15,2.66,-19.6);
  // kulkas besar dua pintu di sudut kanan
  put(scene,box(2.3,6.4,1.8,"#eef4f8"),9.3,3.25,-19.9);
  put(scene,box(2.34,0.1,1.84,"#b8c8d4"),9.3,4.6,-19.9);
  put(scene,box(0.12,1.7,0.12,"#8a9aa8"),8.35,5.5,-18.95);
  put(scene,box(0.12,1.3,0.12,"#8a9aa8"),8.35,3.7,-18.95);
  for(let i=0;i<4;i++)put(scene,box(0.5,0.65,0.05,["#f2c14e","#e88ab0","#6ab0e8","#5da443"][i]),
    8.9+(i%2)*0.85,5.9-Math.floor(i/2)*1.0,-18.97);
  // meja makan + kursi + panci kecil dan gelas di meja (kiri, tidak menutupi aktor)
  put(scene,box(4.6,0.18,2.4,"#a87a42"),-7.2,1.85,-17.6);
  for(const sx of[-1,1])for(const sz of[-1,1])
    put(scene,box(0.16,1.8,0.16,"#6b4a33"),-7.2+sx*2.0,0.9,-17.6+sz*0.95);
  const potSmall=new THREE.Mesh(new THREE.CylinderGeometry(0.44,0.38,0.52,16),mat("#d94f30",0.4));
  put(scene,potSmall,-7.8,2.2,-17.6);
  for(let i=0;i<3;i++){const glass=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.12,0.4,12),
      new THREE.MeshStandardMaterial({color:"#bfe3f2",transparent:true,opacity:0.7,roughness:0.2}));
    put(scene,glass,-6.7+i*0.55,2.14,-17.2-(i%2)*0.7);}
  for(const[cx,cz]of[[-8.6,-15.9],[-5.9,-15.9],[-7.2,-19.3]]as const){
    put(scene,box(1.15,0.14,1.05,"#7ab0c8"),cx,0.95,cz);
    put(scene,box(1.15,1.35,0.12,"#5e94ae"),cx,1.8,cz+(cz<-18?0.5:-0.5));
    for(const sx of[-1,1])for(const sz of[-1,1])
      put(scene,box(0.12,0.95,0.12,"#6b4a33"),cx+sx*0.46,0.48,cz+sz*0.42);}
  // jam dinding + lampu gantung putih dapur
  const clock=new THREE.Mesh(new THREE.CircleGeometry(0.85,28),mat("#ffffff",0.4));put(scene,clock,-6.8,8.6,-20.75);
  put(scene,box(0.09,0.65,0.05,"#222222"),-6.8,8.85,-20.7);
  const clockHand=put(scene,box(0.09,0.55,0.05,"#222222"),-6.55,8.6,-20.7);clockHand.rotation.z=Math.PI/2;
  put(scene,box(0.08,1.3,0.08,"#888888"),0,WALL_H-0.65,-16.5);
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(0.55,14,10),new THREE.MeshBasicMaterial({color:"#ffffff"}));
  put(scene,lamp,0,WALL_H-1.7,-16.5);
  const kitchenLight=new THREE.PointLight("#ffffff",45,24,1.6);
  kitchenLight.position.set(0,8.6,-16.5);scene.add(kitchenLight);
}
// meja+teh teras, kursi, pot tanaman
function teaTable(x:number,z:number){
  put(scene,box(2.4,0.16,1.5,"#8a5a2b"),x,1.35,z);
  for(const sx of[-1,1])for(const sz of[-1,1])put(scene,box(0.14,1.3,0.14,"#6b4a33"),x+sx*1.0,0.65,z+sz*0.6);
  const pot=new THREE.Mesh(new THREE.SphereGeometry(0.34,14,10),mat("#c0c8d0",0.35));put(scene,pot,x-0.5,1.72,z);
  for(let i=0;i<3;i++){const cup=new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.12,0.3,12),mat("#ffffff",0.4));
    put(scene,cup,x+0.25+i*0.42,1.6,z-0.3+i*0.3);}
}
teaTable(-4.6,-3.4);
for(const[cx,cz]of[[-7.2,-3.4],[-4.6,-1.9]]as const){
  put(scene,box(1.2,0.14,1.1,"#a87a42"),cx,0.92,cz);
  put(scene,box(1.2,1.4,0.13,"#8a5a2b"),cx,1.8,cz-0.55);
  for(const sx of[-1,1])for(const sz of[-1,1])put(scene,box(0.13,0.92,0.13,"#6b4a33"),cx+sx*0.48,0.46,cz+sz*0.44);
}
for(const px of[-9.6,9.6]){const pot=new THREE.Mesh(new THREE.CylinderGeometry(0.6,0.45,0.9,14),mat("#b3262e",0.8));
  put(scene,pot,px,0.45,-2.2);
  for(let i=0;i<7;i++){const leaf=new THREE.Mesh(new THREE.ConeGeometry(0.22,1.7,7),mat("#4f8f3a",0.8));
    leaf.rotation.z=Math.sin(i*2.2)*0.5;put(scene,leaf,px+Math.cos(i*2.2)*0.28,1.6,-2.2+Math.sin(i*2.2)*0.28);}}

// ---------- pos ronda di x=18: pendopo terbuka, bangku, kentongan ----------
{
  flatBox(14,0.3,8,"#e8eef2",18,0.15,-1.5);                       // lantai pendopo terang
  put(scene,box(13,4.2,0.4,"#fbfcfd"),18,2.1,-5.2);                // dinding belakang rendah
  put(scene,box(13,1.0,0.45,"#7a9ab0"),18,4.6,-5.2);
  for(const px of[12.2,23.8])for(const pz of[-4.8,2.0])
    put(scene,box(0.55,8.2,0.55,"#8a5a2b"),px,4.1,pz);              // tiang
  for(const sd of[-1,1]){const rf=put(scene,box(8.2,0.4,10,"#b3262e"),18+sd*3.4,9.3,-1.4);rf.rotation.z=-sd*0.3;}
  put(scene,box(14.6,0.35,0.6,"#7a1f26"),18,8.05,2.35);
  put(scene,signBoard("POS RONDA",8.5,"#2a6b4f"),18,7.0,2.7);
  // bangku panjang warga + meja kecil + papan jadwal
  put(scene,box(8.5,0.22,1.3,"#a87a42"),18,1.25,-3.6);
  for(const sx of[-3.6,0,3.6])put(scene,box(0.35,1.15,1.1,"#6b4a33"),18+sx,0.6,-3.6);
  put(scene,box(2.6,0.16,1.5,"#8a5a2b"),21.6,1.5,-0.6);
  for(const sx of[-1,1])for(const sz of[-1,1])
    put(scene,box(0.14,1.45,0.14,"#6b4a33"),21.6+sx*1.1,0.75,-0.6+sz*0.6);
  put(scene,signBoard("JADWAL RONDA",4.6,"#2a4a6b"),14.6,3.4,-4.95);
  // kentongan bambu tergantung + pemukul
  put(scene,box(0.1,1.5,0.1,"#666666"),23.0,6.9,1.2);
  const kentongan=new THREE.Mesh(new THREE.CylinderGeometry(0.34,0.4,1.9,14),mat("#c49a58",0.8));
  put(scene,kentongan,23.0,5.2,1.2);
  const striker=put(scene,box(0.11,1.1,0.11,"#6b4a33"),22.35,5.3,1.35);striker.rotation.z=0.5;
  // lampu pos putih menyala + jam
  const posLamp=new THREE.Mesh(new THREE.SphereGeometry(0.4,14,10),new THREE.MeshBasicMaterial({color:"#ffffff"}));
  put(scene,posLamp,18,7.3,-1.4);
  const posLight=new THREE.PointLight("#ffffff",40,20,1.6);
  posLight.position.set(18,6.9,0.5);scene.add(posLight);
  const posClock=new THREE.Mesh(new THREE.CircleGeometry(0.7,24),mat("#ffffff",0.4));
  put(scene,posClock,20.8,3.5,-4.95);
  // pot tanaman di depan pos
  for(const px of[12.8,23.2]){const pot=new THREE.Mesh(new THREE.CylinderGeometry(0.55,0.42,0.85,12),mat("#b3262e",0.8));
    put(scene,pot,px,0.43,3.1);}
}

// ---------- rumah tetangga terang di x=-18 (latar jalan kampung) ----------
neighborHouse(-18,-5,13,11,"#f7fafc","#7a9ab0");

// ---------- properti dipegang ----------
function phone(screen="#7ac0e8"){const g=new THREE.Group();
  put(g,box(0.42,0.82,0.07,"#1a1a22"),0,0,0);
  put(g,box(0.36,0.72,0.03,screen),0,0,0.045);
  put(g,box(0.1,0.1,0.03,"#333333"),0,0.3,-0.045);
  return g;}
// ---------- tokoh: hanya 3 aktor main ----------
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
  blob.rotation.x=-Math.PI/2;blob.position.y=0.22;scene.add(blob);
  const a:Actor={c,seed:allActors.length*1.7+0.3,body,ry:0,pose:base(),face:face("flat"),placed:false,blob,scale,walking:false,walk:newWalkState(allActors.length)};
  allActors.push(a);return a;
}
// jarak wajah dijaga >= ~2,4 unit; Raka pemeran utama selalu disorot
const raka=actor("ours","#2a7ac0","#2a2a3a",3,0,0.96);
const dedi=actor("ours","#8a5a2b","#3a3a4a",0,16,1.0,"#e8b088");
addAccessory(dedi.c.head,6,16);
const lastri=actor("girl","#d98a3a","#7a4a26",11,4,0.97);
function holdR(a:Actor,obj:THREE.Object3D,x=0,y=-0.1,z=0.15){obj.position.set(x,y,z);a.c.hand.add(obj);return obj;}
function holdL(a:Actor,obj:THREE.Object3D,x=0,y=-0.78,z=0.15){obj.position.set(x,y,z);a.c.arms[0].e.add(obj);return obj;}
// kunci pintu BESAR dipegang Raka, terlihat jelas; berputar saat mengunci di pembuka
function bigKey(){const g=new THREE.Group();
  const ring=new THREE.Mesh(new THREE.TorusGeometry(0.3,0.075,10,22),mat("#d9b23a",0.3));
  put(g,ring,0,0.42,0);
  put(g,box(0.15,0.85,0.09,"#e8c44a"),0,-0.12,0);
  put(g,box(0.34,0.14,0.09,"#e8c44a"),0.16,-0.38,0);
  put(g,box(0.28,0.14,0.09,"#d9b23a"),0.13,-0.62,0);
  return g;}
const rakaKey=holdR(raka,bigKey(),0,-0.25,0.3);rakaKey.scale.setScalar(0.72);
const rakaPhone=holdR(raka,phone("#a8e0ff"),0,-0.1,0.32);
rakaPhone.visible=false;

function place(a:Actor,x:number,z:number,ry:number,pose:Pose,f:Face){
  const jump=Math.hypot(x-a.body.pos.x,z-a.body.pos.z);
  if(!a.placed||jump>3.2){a.body.pos.x=x;a.body.pos.z=z;a.body.vel.x=0;a.body.vel.z=0;a.body.y=0;a.body.vy=0;}
  a.body.target={x,z:z+(((a as any).boost as number)||0)};a.body.hopHeight=0;
  a.ry=ry;a.pose=pose;a.face=f;a.placed=true;a.walking=false;a.c.root.visible=true;
}
function placeWalk(a:Actor,x:number,z:number,ry:number,f:Face){
  place(a,x,z,ry,base(),f);a.walking=true;a.walk.arms="swing";
  // kinematik saat berpindah latar: tidak tersangkut collider pintu/dinding
  a.body.pos.x=x;a.body.pos.z=z;
}
function buildStatics():StaticCollider[]{
  const doorAng=doorPivot.rotation.y;
  return [
    {kind:"box",minX:-11,maxX:-1.2,minZ:-8.25,maxZ:-7.75,top:12},
    {kind:"box",minX:1.2,maxX:11,minZ:-8.25,maxZ:-7.75,top:12},
    {kind:"segment",ax:-1.2,az:-7.9,bx:-1.2+DOOR_W*Math.cos(doorAng),bz:-7.9-DOOR_W*Math.sin(doorAng),radius:0.18,top:DOOR_H},
    {kind:"box",minX:-11.2,maxX:-10.8,minZ:-21,maxZ:-8,top:12},
    {kind:"box",minX:10.8,maxX:11.2,minZ:-21,maxZ:-8,top:12},
    {kind:"box",minX:-11,maxX:11,minZ:-21.25,maxZ:-20.75,top:12},
    {kind:"box",minX:-5.8,maxX:-3.4,minZ:-4.15,maxZ:-2.65,top:1.5},
    {kind:"box",minX:-9.6,maxX:-4.8,minZ:-18.9,maxZ:-16.3,top:2.1}, // meja makan dapur
    {kind:"box",minX:-5.2,maxX:10.6,minZ:-21,maxZ:-19.2,top:2.4}, // kabinet+kompor+kulkas dapur
    {kind:"box",minX:13.6,maxX:22.4,minZ:-4.4,maxZ:-2.8,top:1.4}, // bangku pos ronda
    {kind:"box",minX:11.4,maxX:24.6,minZ:-5.5,maxZ:-4.9,top:5.2}, // dinding belakang pos ronda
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
    a.blob.position.set(a.body.pos.x,0.22,a.body.pos.z);
    if(a.walking){
      const prev=(a as any).prevPos as {x:number;z:number}|undefined;
      let dd=prev?Math.hypot(a.body.pos.x-prev.x,a.body.pos.z-prev.z):0;
      if(dd>0.6)dd=0;
      a.pose=updateWalk(a.walk,a.body.vel.x,a.body.vel.z,a.ry,frameDt,a.scale,dd);
    }else a.walk.amp*=0.8;
    (a as any).prevPos={x:a.body.pos.x,z:a.body.pos.z};
    const blink=Math.sin(t*0.9+a.seed*3)>0.985?0.08:1;
    const disp=(a as any).dispPose as Pose|undefined;
    if(!disp||a.walking){(a as any).dispPose=a.pose;(a as any).poseFrom=a.pose;(a as any).poseT=1;}
    else{
      if((a as any).poseTarget!==a.pose){(a as any).poseFrom=disp;(a as any).poseTarget=a.pose;(a as any).poseT=0;}
      (a as any).poseT=Math.min(1,((a as any).poseT as number)+frameDt/0.6);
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
}
const shockPose=P({armL:[-0.7,0.2,-2.2],armR:[-0.7,0.2,-2.2],torso:[-0.12,0,0],head:[-0.15,0,0]});
const pointPose=P({armR:[-1.5,0.1,-0.08],armL:[0.25,0.35,-0.4],torso:[0.1,-0.15,0]});
const explainPose=P({armR:[-1.15,0.15,-0.5],armL:[-0.75,0.25,-0.65],torso:[0.12,0,0]});
const sternPose=P({armL:[0.15,0.85,-1.15],armR:[0.15,0.85,-1.15],torso:[0.05,0,0],head:[0.12,0,0]});
const phoneEarPose=P({armR:[-0.35,0.1,-2.5],armL:[0.2,0.3,-0.5],head:[0.1,0,0.22]});
const bowPose=P({torso:[0.42,0,0],head:[0.3,0,0],armL:[0.1,0.15,-0.1],armR:[0.1,0.15,-0.1]});
const slamPose=P({armR:[-2.7,0.1,-0.2],armL:[0.3,0.3,-0.6],torso:[-0.1,0,0],head:[-0.12,0,0]});
const raisedPose=P({armR:[-2.45,0.2,-0.3],armL:[0.35,0.3,-0.5]}); // tangan terangkat diam, tanpa gelombang
const lockPose=P({armR:[-1.45,0.05,-0.35],armL:[0.3,0.3,-0.6],torso:[0.14,-0.2,0],head:[0.1,0,0]}); // tangan kunci ke gagang pintu
const poundUpPose=P({armR:[-2.5,0.1,-0.9],armL:[0.3,0.3,-0.6],torso:[-0.08,0,0],head:[-0.1,0,0]});
const poundDownPose=P({armR:[-1.7,0.1,-0.15],armL:[0.3,0.3,-0.6],torso:[0.16,0,0],head:[0.08,0,0]}); // menggedor pintu
const phoneShowPose=P({armR:[-1.55,0.05,-0.25],armL:[-0.7,0.25,-0.6],torso:[0.1,-0.12,0]}); // menunjukkan HP rekaman


// ---------- lapisan gerak hidup (anti kaku, ala dracin) ----------
const clonePose=(p:Pose):Pose=>({armL:[...p.armL] as Pose["armL"],armR:[...p.armR] as Pose["armR"],
  legL:[...p.legL] as Pose["legL"],legR:[...p.legR] as Pose["legR"],
  torso:[...p.torso] as Pose["torso"],head:[...p.head] as Pose["head"],hipY:p.hipY});
const mixPose=(a:Pose,b:Pose,k:number):Pose=>{const o=clonePose(a);
  const bl=(x:number[],y:number[])=>x.map((v,j)=>v+(y[j]-v)*k);
  o.armL=bl(a.armL,b.armL) as Pose["armL"];o.armR=bl(a.armR,b.armR) as Pose["armR"];
  o.torso=bl(a.torso,b.torso) as Pose["torso"];o.head=bl(a.head,b.head) as Pose["head"];
  o.hipY=a.hipY+(b.hipY-a.hipY)*k;return o;};
// Gestur bicara + napas + goyangan berat badan + reaksi pendengar, semua
// kontinu terhadap waktu (deterministik per frame, tanpa lompatan pose).
function lifePose(baseP:Pose,t:number,seed:number,speaking:boolean,lineAge:number,lookYaw:number,energy:number):Pose{
  const p=clonePose(baseP);
  const br=Math.sin(t*1.9+seed*2.1);              // napas
  const sway=Math.sin(t*0.9+seed*3.7);            // geser berat badan
  p.torso[0]+=br*0.018;p.torso[2]+=sway*0.03;p.hipY+=br*0.012;
  p.legL[0]+=sway*0.03;p.legR[0]-=sway*0.03;
  p.head[1]+=lookYaw*0.55+Math.sin(t*0.7+seed)*0.04;
  p.head[2]+=sway*0.025;
  if(speaking){
    // gestur tangan mengikuti irama bicara: ayunan dua frekuensi + penekanan
    const g1=Math.sin(t*4.6+seed*5),g2=Math.sin(t*7.3+seed*2),beat=Math.max(0,Math.sin(t*2.3+seed*4));
    const amp=(0.16+0.13*beat)*energy;
    p.armR[0]+=g1*amp;p.armR[2]+=g2*amp*0.8;p.armR[1]+=Math.sin(t*3.1+seed)*0.05*energy;
    p.armL[0]+=Math.sin(t*4.1+seed*3+1.4)*amp*0.75;p.armL[2]+=Math.cos(t*6.2+seed)*amp*0.6;
    p.head[0]+=Math.sin(t*3.4+seed*2)*0.045*energy;      // anggukan bicara
    p.torso[0]+=beat*0.035*energy;p.torso[1]+=Math.sin(t*2.2+seed)*0.05;
    p.hipY+=Math.abs(Math.sin(t*4.6+seed*5))*0.015*energy;
  }else{
    // pendengar tetap hidup: tangan berayun kecil, angguk reaksi berkala
    p.armL[0]+=Math.sin(t*1.6+seed*2)*0.05;p.armR[0]+=Math.cos(t*1.4+seed*3)*0.05;
    p.armL[2]+=Math.sin(t*1.1+seed)*0.04;p.armR[2]+=Math.cos(t*1.2+seed*2)*0.04;
    const nod=Math.pow(Math.max(0,Math.sin(t*1.35+seed*6)),6);
    p.head[0]+=nod*0.09;
    // reaksi kaget di awal baris lawan bicara: badan mundur halus lalu kembali
    const react=Math.exp(-lineAge*2.6)*Math.sin(Math.min(1,lineAge*3)*Math.PI);
    p.torso[0]-=react*0.07;p.head[0]-=react*0.05;p.hipY-=react*0.02;
  }
  return p;
}

// ---------- overlay ----------
const out=document.createElement("canvas");out.width=W;out.height=H;document.body.appendChild(out);
const g=out.getContext("2d")!;
const LINES:[string,string][]=[
["Narator","Tengah malam itu kampung mendadak ribut. Seorang anak mengunci ayahnya di luar rumah!"],
["Raka","Ayah, jangan masuk! Tunggu di luar, kunci pintunya Raka pegang!"],
["Pak Dedi","Raka, buka pintunya! Ini rumah ayah, kamu kenapa?"],
["Bu Lastri","Dedi, anakmu sampai mengunci pintu, dengarkan dulu dia."],
["Raka","Orang yang mengikuti ayah mau memaksa ayah tanda tangan jual rumah!"],
["Pak Dedi","Dia bilang cuma mau membicarakan utang ayah, Raka."],
["Narator","Raka menunjukkan HP-nya. Semua percakapan tadi terekam jelas."],
["Raka","Raka rekam semuanya, Yah. Dia mengancam ayah di jalan tadi."],
["Bu Lastri","Warga sudah Raka panggil, mereka menuju pos ronda sekarang."],
["Pak Dedi","Jadi kamu mengunci ayah supaya dia tidak bisa masuk?"],
["Raka","Iya, Yah. Di luar ayah terlihat warga, di dalam ayah sendirian dengan dia."],
["Bu Lastri","Orang itu sudah pergi begitu warga datang, Dedi."],
["Pak Dedi","Maaf, Raka. Ayah kira kamu mengusir ayah dari rumah sendiri."],
["Raka","Raka lebih rela ayah marah daripada rumah kita hilang, Yah."],
["Narator","Anak itu mengunci ayahnya di luar demi menyelamatkan rumah mereka. Kalau kalian suka animasi seperti ini, jangan lupa like, comment, dan share ya. Terima kasih."]];
// PLACEHOLDER timing 15 baris: WAJIB diganti timing final dari audio_final.wav sebelum render final.
const STARTS=[0.3,5.79,10.47,14.78,19.56,24.1,27.97,32.64,37.19,41.76,46.32,52.01,55.55,60.83,65.41];
const DURS=[4.79,4.13,3.71,4.13,3.94,3.17,4.12,3.9,3.97,4.01,4.99,2.94,4.63,3.78,8.46];
const SPEAKER=["raka","raka","dedi","lastri","raka","dedi","raka","raka","lastri","dedi","raka","lastri","dedi","raka","raka"];
const BIG=["PINTU DIKUNCI!","JANGAN MASUK, YAH!","BUKA PINTUNYA!","DENGARKAN DULU!","PAKSA JUAL RUMAH!","CUMA SOAL UTANG?","TEREKAM JELAS!","DIA MENGANCAM AYAH!","WARGA KE POS RONDA!","SUPAYA DIA TIDAK MASUK?","DI LUAR LEBIH AMAN!","ORANG ITU PERGI!","AYAH KIRA DIUSIR...","LEBIH RELA AYAH MARAH","RUMAH MEREKA SELAMAT"];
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
  // Spline Hermite Catmull-Rom C1: kecepatan kamera kontinu, tanpa gelombang
  // pixel / kamera kejut di sambungan segmen.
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
// Latar berpindah: teras rumah -> jalan kampung -> pos ronda -> dapur.
// Posisi 3 aktor per latar; Raka utama selalu dekat titik sorot kamera, jarak wajah >= ~2,4.
const SETS:{t:number;pos:{[k:string]:[number,number]}}[]=[
 {t:0,    pos:{raka:[1.7,-6.5],dedi:[-1.9,-5.4],lastri:[4.6,-5.6]}},
 {t:27.97, pos:{raka:[-1.6,8.0],dedi:[1.6,7.6],lastri:[-4.6,7.8]}},
 {t:41.76, pos:{raka:[16.2,4.9],dedi:[19.5,4.5],lastri:[13.0,4.3]}},
 {t:55.55, pos:{raka:[-1.4,-16.8],dedi:[1.5,-17.2],lastri:[-4.3,-17.4]}},
];
function setPos(t:number,k:string):[number,number]{
  let i=0;while(i<SETS.length-1&&t>=SETS[i+1].t)i++;
  if(i===0)return SETS[0].pos[k];
  const a=SETS[i-1].pos[k],b=SETS[i].pos[k];
  // jalan berpindah tempat selama 4,5 detik pertama latar baru, lewat pintu/jalan
  const kk=seg(t,SETS[i].t,SETS[i].t+4.5);
  if(kk>=1)return b;
  // titik singgah agar tidak tembus dinding: keluar teras, sepanjang jalan, pintu dapur
  const off=k==="raka"?0:k==="dedi"?2.6:-2.6;
  const via:[number,number]=i===1?[off,0.5]:i===2?[8+off,6.4+off*0.5]:[off*0.45,-6.2];
  if(kk<0.5){const u=seg(kk,0,0.5);return[lerp(a[0],via[0],u),lerp(a[1],via[1],u)];}
  const u=seg(kk,0.5,1);return[lerp(via[0],b[0],u),lerp(via[1],b[1],u)];
}
function moving(t:number):boolean{return SETS.some(s=>s.t>0&&t>=s.t&&t<s.t+4.5);}
function update(t:number){
  const idx=Math.max(0,STARTS.findIndex((s,i)=>t>=s&&(i===STARTS.length-1||t<STARTS[i+1])));
  const speaker=SPEAKER[idx];
  // kunci besar selalu terlihat di tangan Raka, kecuali saat ia menunjukkan HP rekaman
  rakaPhone.visible=t>=27.97&&t<41.76;
  rakaKey.visible=!rakaPhone.visible;
  // kunci berputar di gagang saat mengunci (detik 0,8-2,4), lalu diam tergantung
  rakaKey.rotation.z=t<2.4?seg(t,0.8,1.5)*1.9-seg(t,1.7,2.4)*0.7:1.2;
  porchLight.intensity=55;
  const acts:{[k:string]:Actor}={raka,dedi,lastri};
  const walk=moving(t);
  for(const k of Object.keys(acts)){
    const a=acts[k];(a as any).boost=k===speaker&&!walk?0.55:0;
    const[x,z]=setPos(t,k);
    const other=k==="raka"?"dedi":k==="dedi"?"raka":"dedi";
    const[ox,oz]=setPos(t,other);
    // wajah condong ke lawan bicara tapi tetap terlihat dari kamera depan;
    // Raka pemeran utama lebih menghadap kamera.
    const ryFace=faceTo(x,z,ox,oz);
    let ry=walk?faceTo(x,z,x+(setPos(t+0.15,k)[0]-x),z+(setPos(t+0.15,k)[1]-z)+0.001)
      :ryFace*(k==="raka"?0.5:0.72);
    if(k==="raka"&&t<4.6)ry=-0.85; // tiga perempat ke kamera sambil membanting+mengunci pintu
    if(k==="dedi"&&t<4.6)ry=0.55;  // menggedor ke arah pintu, wajah tetap terlihat
    let pose=explainPose,f=face("flat",0.2);
    if(k===speaker){f=face(idx<=2?"shout":"flat",idx<4?0.7:-0.3,0.85);pose=pointPose;}
    if(k==="raka"){
      if(t<0.8){pose=slamPose;f=face("shout",0.85,0.95);}              // membanting pintu
      else if(t<4.6){pose=lockPose;f=face("shout",0.8,0.9);}           // mengunci, kunci berputar
      else if(t>=27.97&&t<41.76){pose=phoneShowPose;if(k!==speaker)f=face("flat",0.3);}
      else{pose=explainPose;if(k!==speaker)f=face(t>52?"smile":"flat",0.2);}
    }
    if(k==="dedi"){
      if(t<4.6){pose=mixPose(poundDownPose,poundUpPose,0.5+0.5*Math.sin(t*7.2));f=face("shout",0.8,0.9);} // menggedor dari luar
      else if(t<14.78&&k!==speaker){pose=shockPose;f=face("o",-0.7);}
      else if(t>=60.83&&k!==speaker){pose=bowPose;f=face("wavy",-0.5);}  // menyesal di dapur
      else if(k!==speaker){pose=sternPose;f=face(t>52?"smile":"flat",0.4);}
    }
    if(k==="lastri"){
      if(t<5.79){pose=shockPose;f=face("o",-0.7);}
      else if(k===speaker)pose=explainPose;
      else{pose=P({armL:[-0.7,0.25,-0.6],armR:[0.2,0.3,-0.5]});f=face(t>52?"smile":"flat",0.2);}
    }
    if(t>=71){pose=raisedPose;f=face("grin",-0.4);}
    const speaking=k===speaker&&t<71;
    const lineAge=t-STARTS[idx];
    if(speaking){
      // mulut membuka-menutup mengikuti bicara, alis sesuai emosi baris
      const talk=0.3+0.55*Math.abs(Math.sin(t*8.6+a.seed*4))*Math.min(1,lineAge*4);
      f={...f,mouth:f.mouth==="shout"?"shout":"talk",open:talk,
         gx:Math.max(-1,Math.min(1,(ryFace-ry)*1.4))};
    }else if(t<71){
      f={...f,open:Math.min(f.open,0.18),gx:Math.max(-1,Math.min(1,(ryFace-ry)*1.4))};
    }
    const energy=idx<4?1.25:idx>=12?0.7:1.0;
    pose=lifePose(pose,t,a.seed,speaking,lineAge,Math.max(-0.7,Math.min(0.7,ryFace-ry)),energy);
    // pendengar mundur selangkah kecil saat baris baru mulai (reaksi natural)
    let px=x,pz=z;
    if(!speaking&&!walk&&t<71){const back=Math.exp(-lineAge*2.2)*0.22;
      const dx=x-ox,dz=z-oz,dl=Math.hypot(dx,dz)||1;px+=dx/dl*back;pz+=dz/dl*back;}
    if(walk&&t<71)placeWalk(a,px,pz,ry,f);
    else place(a,px,pz,ry,pose,f);
  }
  // pintu: terbuka di frame pertama, DIBANTING tertutup 0-0,7 dtk lalu terkunci;
  // dibuka lagi hanya saat masuk dapur (54-58,5) lalu ditutup di belakang mereka.
  doorPivot.rotation.y=(1-seg(t,0,0.7))*1.15
    +seg(t,57.4,58.2)*(1-seg(t,59.6,60.4))*1.55;
  applyPhysics(t);
  // Kamera dari depan dua aktor bicara, Raka selalu dalam sorotan, spline halus.
  const CIN:CamKey[]=[
    // pembuka dramatis: close-up Raka membanting+mengunci, insert kunci, ayah menggedor, pull-back wide
    [0,[3.1,3.9,-1.6],[1.2,3.1,-6.3]],
    [1.15,[2.3,2.85,-3.9],[0.75,2.2,-7.55]],
    [2.35,[-0.3,3.6,-0.7],[-1.7,3.0,-5.4]],
    [4.3,[-1.6,6.8,7.6],[0.7,2.2,-5.7]],
    // teras: full body bergantian pembicara, Raka selalu dalam frame, dari depan
    [5.79,[0.7,3.5,6.2],[0.4,2.2,-5.9]],
    [10.47,[-0.7,3.5,6.2],[-0.5,2.2,-5.7]],
    [14.78,[2.6,3.5,6.2],[2.7,2.2,-5.8]],
    [19.56,[0.7,3.5,6.2],[0.4,2.2,-5.9]],
    [24.1,[-0.7,3.5,6.2],[-0.5,2.2,-5.7]],
    // jalan kampung: HP rekaman ditunjukkan
    [27.97,[0.0,5.2,12.5],[0.0,2.4,-2.0]],
    [32.64,[-0.8,3.5,19.0],[-1.0,2.2,7.8]],
    [37.19,[-2.9,3.5,19.0],[-2.9,2.2,7.8]],
    // pos ronda
    [41.76,[2.0,5.4,18.5],[4.0,2.4,6.0]],
    [43.2,[4.5,5.2,18.5],[6.5,2.4,5.6]],
    [44.6,[8.5,5.2,18.2],[10.5,2.4,5.2]],
    [45.8,[13.5,4.6,17.5],[15.0,2.4,4.8]],
    [46.32,[17.0,3.5,16.5],[17.2,2.2,4.7]],
    [52.01,[14.6,3.5,16.5],[14.8,2.2,4.6]],
    // pulang masuk dapur lewat pintu yang dibuka kuncinya
    [55.55,[13.0,4.8,16.5],[15.0,2.4,4.7]],
    [56.8,[5.0,4.2,11.0],[7.0,2.3,3.5]],
    [58.2,[0.5,3.8,-1.5],[0.5,2.2,-6.5]],
    [59.4,[0.0,3.7,-12.0],[0.0,2.2,-6.8]],
    [60.2,[5.5,3.7,-13.5],[-0.5,2.1,-16.0]],
    [60.83,[-0.7,3.4,-8.5],[-0.8,2.0,-17.0]],
    [65.41,[0.0,4.2,-8.5],[0.0,2.3,-17.1]],
    [71.0,[0.0,4.8,-8.3],[0.0,2.5,-17.1]],
    [75,[0.0,4.4,-8.6],[0.0,2.5,-17.1]],
  ];
  const[cp,cl]=camPath(t,CIN);
  const[spx,spz]=setPos(t,speaker);
  // Zoom halus ke pembicara: satu karakter utuh full body memenuhi frame,
  // bergantian tiap ganti bicara, transisi 1,6 detik tanpa kamera kejut.
  const closeOf=(k:string,tt:number):[[number,number,number],[number,number,number]]=>{
    const[ax,az]=setPos(tt,k);
    return[[ax*0.94,3.25,az+5.7],[ax,2.05,az]];
  };
  if(t>=5.79&&t<71&&!moving(t)){
    const[curP,curL]=closeOf(speaker,t);
    let fromP=cp,fromL=cl;
    if(idx>1){const[pp,pl]=closeOf(SPEAKER[idx-1],STARTS[idx]-0.01);fromP=pp;fromL=pl;}
    const kk=seg(t-STARTS[idx],0,1.6);
    const mix3=(a:number[],b:number[]):[number,number,number]=>
      [lerp(a[0],b[0],kk),lerp(a[1],b[1],kk),lerp(a[2],b[2],kk)];
    const zp=mix3(fromP,curP),zl=mix3(fromL,curL);
    camera.position.set(zp[0],zp[1],zp[2]);
    camera.lookAt(zl[0],zl[1],zl[2]);
  }else{
    camera.position.set(cp[0],cp[1],cp[2]);
    if(moving(t))camera.lookAt(spx,2.2,spz);else camera.lookAt(cl[0],cl[1],cl[2]);
  }
  (window as any).focusPoint=[spx,2.2,spz];
  return BIG[idx];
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
    const rx=Math.max(260,Math.min(470,2200/dist)),ry=rx*1.45;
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
  text("ANAK INI MENGUNCI AYAHNYA",W/2,44,40,"#ffd21f","#c1121f",10);
  text("DI LUAR RUMAH TENGAH MALAM!",W/2,94,36,"#ffd21f","#c1121f",10);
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
