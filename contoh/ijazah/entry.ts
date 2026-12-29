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
scene.background=new THREE.Color("#f6d9b8"); // sore hangat
scene.fog=new THREE.Fog("#f2ddc4",80,220);
scene.add(new THREE.HemisphereLight("#fff0d8","#8d8172",2.0));
const sun=new THREE.DirectionalLight("#ffcf96",2.1);sun.position.set(-18,20,16);scene.add(sun);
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
const ground=new THREE.Mesh(new THREE.PlaneGeometry(220,220),mat("#93b06e",0.95));
ground.rotation.x=-Math.PI/2;ground.position.y=-0.05;scene.add(ground);
flatBox(140,0.04,5.5,"#4a4f57",4,0.0,11.5);                       // jalan kampung depan rumah-warung
for(let x=-56;x<64;x+=5)flatBox(1.6,0.02,0.2,"#ffd23a",x,0.03,11.5);
flatBox(140,0.05,1.7,"#c9b896",4,0.02,8.2);                        // trotoar
flatBox(5.5,0.04,70,"#4a4f57",-26,0.0,-4);flatBox(5.5,0.04,70,"#4a4f57",34,0.0,-4);
function hill(x:number,z:number,r:number,h:number,color:string,snow=false){
  const g=new THREE.Group();const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,7),mat(color,0.95));
  m.position.y=h/2;g.add(m);
  if(snow){const cap=new THREE.Mesh(new THREE.ConeGeometry(r*0.34,h*0.34,7),mat("#ffffff",0.9));cap.position.y=h*0.83;g.add(cap);}
  for(let i=0;i<4;i++){const a=i*1.4+x,rr=r*(0.45+(i%3)*0.16);
    put(g,box(3.4,2.6,3,i%2?"#f2e3c2":"#e8d8b8"),Math.cos(a)*rr,h*(1-rr/r)*0.82,Math.sin(a)*rr*0.55+r*0.28);}
  g.position.set(x,0,z);scene.add(g);
}
hill(-44,-78,28,28,"#5d8a52");hill(48,-82,30,32,"#527a4c");hill(2,-118,46,54,"#6b84a0",true);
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
neighborHouse(-19,-13,13,12,"#f2d8a8","#b3262e");
neighborHouse(31,-14,14,13,"#d8e4c8","#7a4a26");
neighborHouse(-20,22,13,11,"#e8c8c8","#5e3a1e");

// ---------- rumah utama: teras + ruang tamu, pintu lega ----------
const DOOR_W=2.4,DOOR_H=5.8;
let doorPivot:THREE.Group;
const WALL_H=11.5,WALL="#f6e8c8",TRIM="#c46a3a";
// lantai teras + ruang tamu
flatBox(23,0.14,6.5,"#d9b98a",0,0.07,-4.8);
flatBox(23,0.14,13,"#e3d3ae",0,0.07,-14.5);
// dinding depan dengan celah pintu x -1,2..1,2 di z=-8
put(scene,box(9.8,WALL_H,0.4,WALL),-6.1,WALL_H/2,-8);
put(scene,box(9.8,WALL_H,0.4,WALL),6.1,WALL_H/2,-8);
put(scene,box(DOOR_W,WALL_H-DOOR_H,0.4,WALL),0,DOOR_H+(WALL_H-DOOR_H)/2,-8);
put(scene,box(22,1.1,0.46,TRIM),0,0.55,-7.95);
// jendela depan besar berkaca + kusen
for(const wx of[-6.4,6.4]){
  const glass=new THREE.Mesh(new THREE.PlaneGeometry(3.6,4.4),
    new THREE.MeshStandardMaterial({color:"#ffe9c4",transparent:true,opacity:0.72,roughness:0.15,side:THREE.DoubleSide}));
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
}
// ruang tamu: dinding belakang/samping, sofa, TV, karpet, lampu, foto keluarga
put(scene,box(22,WALL_H,0.4,"#f2e2c0"),0,WALL_H/2,-21);
for(const sd of[-1,1])put(scene,box(0.4,WALL_H,13,"#ecd9b4"),sd*11,WALL_H/2,-14.5);
put(scene,box(22,0.35,13.5,"#efe2c8"),0,WALL_H+0.17,-14.5);
flatBox(11,0.06,6,"#b3262e",0,0.17,-15.5);
flatBox(10,0.05,5,"#d94f30",0,0.2,-15.5);
{ // sofa panjang + bantal
  put(scene,box(7.5,1.1,2.2,"#2a7a8a"),-3.5,0.85,-18.6);
  put(scene,box(7.5,2.2,0.7,"#2a7a8a"),-3.5,2.2,-19.5);
  for(const sd of[-1,1])put(scene,box(0.8,1.9,2.2,"#22606e"),-3.5+sd*3.9,1.5,-18.6);
  for(let i=0;i<3;i++)put(scene,box(1.3,1.3,0.4,["#f2c14e","#e86a9a","#5da443"][i]),-5.6+i*2.1,2.1,-19.0);
  // TV besar di dinding + meja TV
  put(scene,box(5.6,3.2,0.22,"#1a1a22"),4.6,5.6,-20.7);
  put(scene,box(5.1,2.7,0.1,"#7ac0e8"),4.6,5.6,-20.56);
  put(scene,box(5.8,1.0,1.0,"#8a5a2b"),4.6,0.65,-20.2);
  // foto keluarga (bentuk tanpa teks)
  for(let i=0;i<3;i++){put(scene,box(1.7,2.1,0.1,"#6b4a33"),-7.5+i*2.3,7.6,-20.75);
    put(scene,box(1.35,1.75,0.06,["#f2c14e","#6ab0e8","#e88ab0"][i]),-7.5+i*2.3,7.6,-20.68);}
  // jam + lampu gantung
  const clock=new THREE.Mesh(new THREE.CircleGeometry(0.8,28),mat("#ffffff",0.4));put(scene,clock,0.5,9.2,-20.75);
  put(scene,box(0.08,1.3,0.08,"#666666"),-3,WALL_H-0.65,-14.5);
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(0.5,14,10),new THREE.MeshBasicMaterial({color:"#fff3c8"}));
  put(scene,lamp,-3,WALL_H-1.6,-14.5);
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

// ---------- warung di x=18 ----------
{
  put(scene,box(13,10.5,7,"#f2e0b8"),18,5.25,-3.5);
  for(const sd of[-1,1]){const rf=put(scene,box(7.6,0.4,9,"#7a4a26"),18+sd*3.2,11.6,-3.5);rf.rotation.z=-sd*0.32;}
  put(scene,signBoard("WARUNG KOPI",8.5,"#2a6b4f"),18,8.7,0.15);
  // etalase kaca + rak dagangan warna-warni
  const glass=new THREE.Mesh(new THREE.PlaneGeometry(9,3.4),
    new THREE.MeshStandardMaterial({color:"#ffe9c4",transparent:true,opacity:0.4,roughness:0.15,side:THREE.DoubleSide}));
  put(scene,glass,18,4.6,0.12);
  for(let r=0;r<3;r++){put(scene,box(9,0.14,0.7,"#8a5a2b"),18,3.3+r*1.25,-0.35);
    for(let i=0;i<9;i++)put(scene,box(0.62,0.85,0.5,["#d94f30","#f2c14e","#3f9e4d","#2a7ac0","#e88ab0"][(r+i)%5]),
      14.2+i*0.95,3.85+r*1.25,-0.35);}
  // meja counter + stoples + timbangan
  put(scene,box(10,1.5,1.6,"#a87a42"),18,0.95,1.1);
  put(scene,box(10.4,0.18,1.9,"#c49a58"),18,1.8,1.1);
  for(let i=0;i<5;i++){const jar=new THREE.Mesh(new THREE.CylinderGeometry(0.42,0.42,0.95,14),
      new THREE.MeshStandardMaterial({color:["#f2c14e","#e86a9a","#5da443","#d94f30","#6ab0e8"][i],roughness:0.3,transparent:true,opacity:0.85}));
    put(scene,jar,14.6+i*1.25,2.4,1.0);}
  put(scene,box(1.1,0.9,0.9,"#c0c8d0"),21.8,2.35,1.1);
  // tenda awning + tiang
  const awn=put(scene,box(12,0.18,4.6,"#d94f30"),18,7.0,2.0);awn.rotation.x=0.28;
  for(const px of[12.6,23.4])put(scene,box(0.3,6.4,0.3,"#6b4a33"),px,3.2,3.9);
  // bangku + kardus + galon
  for(let i=0;i<3;i++)put(scene,box(1.6,0.9,0.9,"#8a5a2b"),15.2+i*2.6,0.45,3.2);
  put(scene,box(1.6,1.6,1.6,"#c49a58"),24.6,0.8,1.6);put(scene,box(1.3,1.3,1.3,"#d9b98a"),24.6,2.25,1.6);
  const galon=new THREE.Mesh(new THREE.CylinderGeometry(0.55,0.55,1.5,14),
    new THREE.MeshStandardMaterial({color:"#6ab0e8",transparent:true,opacity:0.75,roughness:0.3}));
  put(scene,galon,11.9,0.75,1.8);
}


// ---------- kantor di x=-18 ----------
{
  put(scene,box(13,12,7,"#d8e4f0"),-18,6,-3.5);
  put(scene,box(13.6,0.5,7.6,"#2a4a6b"),-18,12.25,-3.5);
  put(scene,signBoard("KANTOR",7,"#2a4a6b"),-18,9.6,0.15);
  for(let r=0;r<2;r++)for(let i=0;i<4;i++)
    put(scene,box(2.0,2.6,0.18,"#bfe3f2"),-22.4+i*2.95,4.2+r*3.4,0.12);
  put(scene,box(2.4,5.8,0.25,"#2a4a6b"),-18,2.9,0.12);
  put(scene,box(0.14,0.5,0.14,"#e8e8e8"),-17.1,2.2,0.3);
  for(const px of[-23.5,-12.5]){const pot=new THREE.Mesh(new THREE.CylinderGeometry(0.55,0.42,0.85,12),mat("#b3262e",0.8));put(scene,pot,px,0.43,1.6);}
}

// ---------- properti dipegang ----------
function phone(screen="#7ac0e8"){const g=new THREE.Group();
  put(g,box(0.42,0.82,0.07,"#1a1a22"),0,0,0);
  put(g,box(0.36,0.72,0.03,screen),0,0,0.045);
  put(g,box(0.1,0.1,0.03,"#333333"),0,0.3,-0.045);
  return g;}
function bag(color:string){const g=new THREE.Group();
  const b=new THREE.Mesh(new THREE.SphereGeometry(0.52,16,12),mat(color,0.8));
  b.scale.set(1,1.1,0.62);put(g,b,0,0,0);
  for(const sd of[-1,1]){const strap=new THREE.Mesh(new THREE.TorusGeometry(0.3,0.05,8,16,Math.PI),mat("#6b4a33",0.8));
    put(g,strap,sd*0.24,0.5,-0.05);}
  return g;}
function cupTea(){const g=new THREE.Group();
  const c=new THREE.Mesh(new THREE.CylinderGeometry(0.17,0.13,0.34,12),mat("#ffffff",0.4));g.add(c);
  const tea=new THREE.Mesh(new THREE.CircleGeometry(0.15,12),mat("#a85a28",0.4));
  tea.rotation.x=-Math.PI/2;put(g,tea,0,0.16,0);return g;}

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
function folder(color:string){const g=new THREE.Group();
  put(g,box(0.95,1.25,0.09,color),0,0,0);
  put(g,box(0.8,1.05,0.04,"#ffffff"),0,0.05,0.06);
  put(g,box(0.5,0.12,0.03,"#f2c14e"),0,0.42,0.09);
  return g;}
const dediMap=holdR(dedi,folder("#b3262e"),0,-0.35,0.25);
const rakaCert=holdL(raka,folder("#2a6b4f"),0,-1.15,0.2);
const lastriBag=holdL(lastri,bag("#b3262e"),0,-1.35,0.1);
const lastriCup=holdR(lastri,cupTea(),0,-0.05,0.2);

// ---------- API HIDUP: ijazah terbakar di nampan logam halaman ----------
const FIRE_POS=new THREE.Vector3(-1.35,0.55,-2.75);
const tray=new THREE.Mesh(new THREE.CylinderGeometry(1.05,0.8,0.32,20),mat("#5a5a62",0.4));
tray.position.set(FIRE_POS.x,0.32,FIRE_POS.z);scene.add(tray);
const trayLeg=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.3,0.35,10),mat("#3a3a42",0.5));
trayLeg.position.set(FIRE_POS.x,0.12,FIRE_POS.z);scene.add(trayLeg);
// kertas ijazah: bidang bersegmen, melengkung + menghitam bertahap
const paperGeo=new THREE.PlaneGeometry(1.35,1.7,10,12);
const paperBase=paperGeo.attributes.position.array.slice();
const paperMat=new THREE.MeshStandardMaterial({color:"#d9c9a3",roughness:0.9,side:THREE.DoubleSide,emissive:"#000000"});
const burnPaper=new THREE.Mesh(paperGeo,paperMat);
burnPaper.position.set(FIRE_POS.x,1.45,FIRE_POS.z);burnPaper.rotation.x=-0.22;scene.add(burnPaper);
const seal=new THREE.Mesh(new THREE.CircleGeometry(0.17,18),new THREE.MeshBasicMaterial({color:"#f2c14e",side:THREE.DoubleSide}));
seal.position.set(0.38,-0.55,0.02);burnPaper.add(seal);
// lidah api: kerucut aditif menjilat berubah bentuk (deterministik dari t)
interface Flame{m:THREE.Mesh;seed:number;r:number;a:number;h:number}
const flames:Flame[]=[];
const flameCols=["#e64a00","#ff6a00","#ff8a00","#ffa51f","#ffc23a"];
for(let i=0;i<24;i++){
  const h=0.55+((i*37)%10)/10*0.85;
  const m=new THREE.Mesh(new THREE.ConeGeometry(0.11+((i*13)%5)*0.03,h,7),
    new THREE.MeshBasicMaterial({color:flameCols[i%5],transparent:true,opacity:0.72,
      depthWrite:false}));
  const a=i*2.399,r=0.12+((i*29)%10)/10*0.52;
  m.position.set(FIRE_POS.x+Math.cos(a)*r,0.55+h/2,FIRE_POS.z+Math.sin(a)*r*0.8);
  scene.add(m);flames.push({m,seed:i*1.618,r,a,h});
}
// bara beterbangan naik
const EMBERS=45;
const emberGeo=new THREE.BufferGeometry();
emberGeo.setAttribute("position",new THREE.BufferAttribute(new Float32Array(EMBERS*3),3));
const embers=new THREE.Points(emberGeo,new THREE.PointsMaterial({color:"#ffb300",size:0.06,
  transparent:true,opacity:0.95,blending:THREE.AdditiveBlending,depthWrite:false}));
scene.add(embers);
// asap naik membesar memudar
interface Smoke{m:THREE.Mesh;seed:number}
const smokes:Smoke[]=[];
for(let i=0;i<22;i++){
  const m=new THREE.Mesh(new THREE.SphereGeometry(0.32,10,8),
    new THREE.MeshBasicMaterial({color:"#8a8a92",transparent:true,opacity:0.3,depthWrite:false}));
  scene.add(m);smokes.push({m,seed:i/22});
}
// cahaya pijar berkedip menerangi wajah sekitar
const fireLight=new THREE.PointLight("#ff8a2a",60,17,1.7);
fireLight.position.set(FIRE_POS.x,1.8,FIRE_POS.z+0.6);scene.add(fireLight);
function updateFire(t:number){
  const burn=clamp((t-0.5)/10);            // terbakar bertahap 0,5-17,5 dtk
  const alive=t<25?1:Math.max(0,1-(t-25)/2); // padam saat pindah ruang tamu
  const flick=0.82+0.18*Math.sin(t*23)+0.12*Math.sin(t*37+1.7)+0.08*Math.sin(t*53);
  for(const f of flames){
    const w=Math.sin(t*9+f.seed*7)+0.6*Math.sin(t*15+f.seed*13);
    const sway=Math.sin(t*5.2+f.seed*3)*0.16;
    f.m.visible=alive>0.02;
    f.m.scale.set((1+0.22*w)*alive,(0.75+0.38*Math.sin(t*11+f.seed*9)+0.2*w)*alive*(1-burn*0.35),1);
    f.m.position.x=FIRE_POS.x+Math.cos(f.a)*f.r+sway*(f.h*0.35);
    f.m.position.y=0.5+f.h*f.m.scale.y/2;
    f.m.rotation.z=sway*0.9;f.m.rotation.y=t*2+f.seed;
    (f.m.material as THREE.MeshBasicMaterial).opacity=0.72*alive;
  }
  const pos=emberGeo.attributes.position as THREE.BufferAttribute;
  for(let i=0;i<EMBERS;i++){
    const life=((t*(0.14+((i*17)%7)*0.02)+i*0.618)%1);
    const a=i*2.399+life*3.2;
    pos.setXYZ(i,FIRE_POS.x+Math.cos(a)*(0.25+life*0.7)+Math.sin(t*7+i)*0.08,
      0.8+life*3.6,FIRE_POS.z+Math.sin(a)*0.3);
  }
  pos.needsUpdate=true;
  (embers.material as THREE.PointsMaterial).opacity=0.95*alive;
  embers.visible=alive>0.02;
  for(const sm of smokes){
    const life=(t*0.09+sm.seed)%1;
    sm.m.visible=alive>0.02;
    sm.m.position.set(FIRE_POS.x+Math.sin(life*6+sm.seed*9)*0.5+life*1.6,
      2.2+life*4.6,FIRE_POS.z-0.2-life*0.6);
    const sc=0.6+life*2.4;sm.m.scale.set(sc,sc*0.8,sc);
    (sm.m.material as THREE.MeshBasicMaterial).opacity=0.3*(1-life)*alive;
  }
  fireLight.intensity=34*flick*alive*(1-burn*0.3);
  // kertas menghitam, melengkung, menyusut; tepi membara oranye
  const pp=paperGeo.attributes.position as THREE.BufferAttribute;
  for(let i=0;i<pp.count;i++){
    const bx=paperBase[i*3],by=paperBase[i*3+1];
    const edge=Math.max(Math.abs(bx)/0.675,Math.abs(by)/0.85);
    pp.setZ(i,burn*(0.55*Math.pow(edge,2)+0.25*Math.sin(bx*4+by*3)*burn));
    pp.setX(i,bx*(1-burn*0.28));pp.setY(i,by*(1-burn*0.34)-burn*0.22);
  }
  pp.needsUpdate=true;paperGeo.computeVertexNormals();
  paperMat.color.setRGB(0.74-burn*0.68,0.66-burn*0.62,0.5-burn*0.47);
  paperMat.emissive.setRGB(burn*0.55*flick,burn*0.16*flick,0);
  seal.visible=burn<0.75;
  burnPaper.rotation.z=Math.sin(t*3.1)*0.03*(1-burn);
}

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
    {kind:"box",minX:-7.5,maxX:0.5,minZ:-19.9,maxZ:-17.4,top:2.6},
    {kind:"box",minX:13,maxX:23,minZ:0.2,maxZ:2.0,top:2.0},
    {kind:"box",minX:11.5,maxX:24.5,minZ:-7,maxZ:0.05,top:11},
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
}
const shockPose=P({armL:[-0.7,0.2,-2.2],armR:[-0.7,0.2,-2.2],torso:[-0.12,0,0],head:[-0.15,0,0]});
const pointPose=P({armR:[-1.5,0.1,-0.08],armL:[0.25,0.35,-0.4],torso:[0.1,-0.15,0]});
const explainPose=P({armR:[-1.15,0.15,-0.5],armL:[-0.75,0.25,-0.65],torso:[0.12,0,0]});
const sternPose=P({armL:[0.15,0.85,-1.15],armR:[0.15,0.85,-1.15],torso:[0.05,0,0],head:[0.12,0,0]});
const phoneEarPose=P({armR:[-0.35,0.1,-2.5],armL:[0.2,0.3,-0.5],head:[0.1,0,0.22]});
const bowPose=P({torso:[0.42,0,0],head:[0.3,0,0],armL:[0.1,0.15,-0.1],armR:[0.1,0.15,-0.1]});
const slamPose=P({armR:[-2.7,0.1,-0.2],armL:[0.3,0.3,-0.6],torso:[-0.1,0,0],head:[-0.12,0,0]});
const raisedPose=P({armR:[-2.45,0.2,-0.3],armL:[0.35,0.3,-0.5]}); // tangan terangkat diam, tanpa gelombang

// ---------- overlay ----------
const out=document.createElement("canvas");out.width=W;out.height=H;document.body.appendChild(out);
const g=out.getContext("2d")!;
const LINES:[string,string][]=[
["Narator","Sore itu halaman rumah mendadak ribut. Seorang anak membakar ijazahnya di depan ayahnya!"],
["Raka","Biar terbakar, Yah! Ijazah ini tidak boleh dipakai!"],
["Pak Dedi","Raka, berhenti! Itu ijazahmu, masa depanmu!"],
["Bu Lastri","Dedi, dengarkan dulu anakmu, jangan langsung marah."],
["Raka","Ijazah ini palsu, Yah. Dibuat calo, namaku tapi bukan sekolahku."],
["Pak Dedi","Palsu? Siapa yang membuat ijazah palsu untukmu?"],
["Narator","Pak Dedi terdiam. Tangannya gemetar memegang map kosong."],
["Pak Dedi","Maaf, Raka. Ayah yang membayar calo itu, ayah takut kamu tidak dapat kerja."],
["Raka","Raka tahu, Yah. Karena itu Raka membakarnya di depan ayah."],
["Bu Lastri","Lalu ijazah aslimu bagaimana, Raka?"],
["Raka","Sudah Raka pakai melamar, Bu. Raka diterima kerja mulai Senin."],
["Pak Dedi","Diterima? Dengan ijazah aslimu sendiri?"],
["Raka","Iya, Yah. Raka lebih rela mulai dari bawah daripada hidup dari kebohongan."],
["Narator","Anak itu membakar ijazah palsu pemberian ayahnya, dan diterima kerja dengan ijazah aslinya. Kalau kalian suka animasi seperti ini, jangan lupa like, comment, dan share ya. Terima kasih."]];
const STARTS=[0.3,6.34,10.79,14.93,19.71,25.24,29.29,33.82,40.25,44.96,48.7,53.67,57.84,63.38];
const DURS=[5.12,3.52,3.22,3.86,4.62,3.13,3.61,5.51,3.79,2.82,4.05,3.24,4.63,10.31];
const SPEAKER=["raka","raka","dedi","lastri","raka","dedi","dedi","dedi","raka","lastri","raka","dedi","raka","raka"];
const BIG=["IJAZAH DIBAKAR!","TIDAK BOLEH DIPAKAI!","ITU MASA DEPANMU!","DENGARKAN DULU!","IJAZAH INI PALSU!","SIAPA YANG MEMBUAT?","MAP KOSONG...","AYAH YANG MEMBAYAR CALO","RAKA TAHU, YAH","IJAZAH ASLIMU?","DITERIMA KERJA!","IJAZAH ASLIMU SENDIRI?","MULAI DARI BAWAH","ANAK PALING JUJUR"];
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
// Latar berpindah: teras -> ruang tamu -> jalan kampung -> warung.
// Posisi 3 aktor per latar; Raka selalu dekat titik sorot kamera.
const SETS:{t:number;pos:{[k:string]:[number,number]}}[]=[
 {t:0,     pos:{raka:[-1.6,-4.6],dedi:[1.7,-5.0],lastri:[-4.4,-5.2]}},
 {t:25.24, pos:{raka:[-1.3,-17.2],dedi:[1.4,-17.6],lastri:[-4.2,-17.8]}},
 {t:44.96, pos:{raka:[-19.6,4.9],dedi:[-16.3,4.5],lastri:[-22.6,4.3]}},
 {t:57.84, pos:{raka:[16.3,4.9],dedi:[19.7,4.5],lastri:[13.0,4.3]}},
];
function setPos(t:number,k:string):[number,number]{
  let i=0;while(i<SETS.length-1&&t>=SETS[i+1].t)i++;
  if(i===0)return SETS[0].pos[k];
  const a=SETS[i-1].pos[k],b=SETS[i].pos[k];
  // jalan berpindah tempat selama 4,5 detik pertama latar baru, lewat pintu/jalan
  const kk=seg(t,SETS[i].t,SETS[i].t+4.5);
  if(kk>=1)return b;
  // titik singgah pintu rumah agar tidak tembus dinding
  const via:[number,number]=i===1?[0,-6.2]:i===2?[-7.5,5.4]:[0,5.6];
  if(kk<0.5){const u=seg(kk,0,0.5);return[lerp(a[0],via[0],u),lerp(a[1],via[1],u)];}
  const u=seg(kk,0.5,1);return[lerp(via[0],b[0],u),lerp(via[1],b[1],u)];
}
function moving(t:number):boolean{return SETS.some(s=>s.t>0&&t>=s.t&&t<s.t+4.5);}
function update(t:number){
  const idx=Math.max(0,STARTS.findIndex((s,i)=>t>=s&&(i===STARTS.length-1||t<STARTS[i+1])));
  const speaker=SPEAKER[idx];
  dediMap.visible=t>=19.71; rakaCert.visible=t>=44.96; // map kosong, lalu ijazah asli
  lastriCup.visible=t>=57.84;
  updateFire(t);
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
    const ry=walk?faceTo(x,z,x+(setPos(t+0.15,k)[0]-x),z+(setPos(t+0.15,k)[1]-z)+0.001)
      :ryFace*(k==="raka"?0.5:0.72);
    let pose=explainPose,f=face("flat",0.2);
    if(k===speaker){f=face(idx===0||idx===1||idx===2?"shout":"flat",idx<4?0.7:-0.3,0.85);pose=pointPose;}
    if(k==="raka"&&t<6.34){pose=pointPose;f=face("shout",0.8,0.9);}
    else if(k==="raka"){pose=explainPose;if(k!==speaker)f=face(t>48.7?"smile":"flat",0.2);}
    if(k==="dedi"){
      if(t<10.79){pose=shockPose;f=face("o",-0.7);}
      else if(t>=29.29&&t<40.25){pose=bowPose;f=face("wavy",-0.6);}
      else if(k!==speaker){pose=sternPose;f=face(t>53.67?"smile":"flat",0.4);}
    }
    if(k==="lastri"){
      if(t<10.79){pose=shockPose;f=face("o",-0.7);}
      else if(k===speaker)pose=explainPose;
      else{pose=P({armL:[-0.7,0.25,-0.6],armR:[0.2,0.3,-0.5]});f=face(t>48.7?"smile":"flat",0.2);}
    }
    if(t>=68){pose=raisedPose;f=face("grin",-0.4);}
    if(walk&&t<68)placeWalk(a,x,z,ry,face(k===speaker?"flat":"flat",0.1));
    else place(a,x,z,ry,pose,f);
  }
  // pintu membuka saat berpindah masuk/keluar rumah
  doorPivot.rotation.y=seg(t,26.5,27.9)*(1-seg(t,30.0,31.4))*1.7;
  applyPhysics(t);
  // Kamera dari depan dua aktor bicara, Raka selalu dalam sorotan, spline halus.
  const CIN:CamKey[]=[
    [0,[-0.55,3.7,-0.7],[-1.35,3.05,-4.6]],
    [1.6,[-0.35,3.4,-1.0],[-1.3,2.6,-3.4]],
    [3.0,[-0.1,2.2,0.9],[-1.35,1.3,-2.75]],
    [4.6,[-3.4,6.6,6.4],[-0.9,2.2,-4.8]],
    [6.34,[-0.2,3.5,6.9],[0.0,2.2,-4.8]],
    [10.79,[0.6,3.5,6.9],[0.7,2.2,-4.9]],
    [14.93,[-2.2,3.5,6.9],[-2.4,2.2,-5.0]],
    [19.71,[-0.7,3.5,6.9],[-0.8,2.2,-4.8]],
    [25.24,[0.0,6.4,5.6],[0.0,2.4,-7.8]],
    [27.6,[0.0,3.4,-8.7],[0.0,2.0,-15.8]],
    [29.29,[0.0,3.4,-8.7],[0.0,2.0,-15.8]],
    [33.82,[0.6,3.4,-8.7],[0.7,2.0,-15.9]],
    [40.25,[-0.7,3.4,-8.7],[-0.8,2.0,-17.3]],
    [43.6,[-0.7,3.4,-8.7],[-0.8,2.0,-17.3]],
    [44.96,[-9.0,6.4,15.8],[-18.0,2.5,4.6]],
    [48.7,[-19.4,3.5,15.9],[-19.5,2.2,4.9]],
    [53.67,[-16.4,3.5,15.9],[-16.4,2.2,4.6]],
    [57.84,[10.0,5.6,15.8],[15.5,2.5,4.8]],
    [59.2,[0.0,5.2,16.2],[1.0,2.3,5.0]],
    [60.6,[3.0,5.2,16.2],[4.0,2.3,5.0]],
    [62.0,[8.0,5.2,16.2],[10.0,2.3,5.0]],
    [63.38,[17.2,4.6,16.6],[17.8,2.5,4.7]],
    [68.0,[18.0,6.6,17.6],[18.0,2.6,4.6]],
    [75,[18.0,6.0,17.0],[18.0,2.6,4.6]],
  ];
  const[cp,cl]=camPath(t,CIN);
  camera.position.set(cp[0],cp[1],cp[2]);camera.lookAt(cl[0],cl[1],cl[2]);
  const[spx,spz]=setPos(t,speaker);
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
  text("ANAK INI MEMBAKAR IJAZAHNYA",W/2,44,40,"#ffd21f","#c1121f",10);
  text("DI DEPAN AYAHNYA!",W/2,94,42,"#ffd21f","#c1121f",10);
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
