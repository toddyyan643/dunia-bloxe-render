// Katalog kendaraan prosedural DUNIA BLOXE (tanpa logo merek).
// Ciri bentuk diriset dari pengetahuan umum kendaraan populer di Indonesia:
// - vario: matik ramping tajam, dek rata, lampu depan menyipit, knalpot pendek
// - scoopy: matik retro bulat, lampu depan bundar, bodi membulat, jok cokelat
// - bebek: motor bebek ramping, sayap samping, jok panjang, knalpot chrome
// - yamaha: matik/sport agresif, fairing depan runcing, lampu LED sipit ganda
// - ninja: sport fairing penuh, tangki besar, buntut runcing, knalpot sport
// - klx: trail tinggi, spakbor depan menjulang, ban tahu kasar, jok datar panjang
// - ferrari: mobil sport rendah lebar, hidung panjang, intake samping besar
// - bmw: sedan premium, gril ginjal ganda (tanpa logo), lampu LED menyipit
// - lamborghini: supercar bersudut tajam, hidung wedge, sayap belakang
// - bugatti: hypercar rendah lebar, gril tapal kuda (tanpa logo), LED berderet, sayap belakang
import * as THREE from "three";
import { box, mat } from "../engine/app/src/anim/character";

export type MotorKind = "vario" | "scoopy" | "bebek" | "yamaha" | "ninja" | "klx";
export type SportKind = "ferrari" | "bmw" | "lamborghini" | "bugatti";
export interface Vehicle { group: THREE.Group; wheels: THREE.Group[]; steer: THREE.Group[] }

const paint = (c: string) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.8, roughness: 0.25 });
const chrome = new THREE.MeshStandardMaterial({ color: "#e8edf2", metalness: 0.95, roughness: 0.15 });
const glassM = new THREE.MeshStandardMaterial({ color: "#bfe6ff", metalness: 0.4, roughness: 0.08, transparent: true, opacity: 0.55 });
const black = mat("#16181d", 0.5);

function put<T extends THREE.Object3D>(p: THREE.Object3D, o: T, x = 0, y = 0, z = 0): T {
  o.position.set(x, y, z); p.add(o); return o;
}
function bx(p: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, rz = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z); mesh.rotation.z = rz; mesh.castShadow = true; p.add(mesh); return mesh;
}
function ball(p: THREE.Object3D, r: number, m: THREE.Material, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), m);
  mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); mesh.castShadow = true; p.add(mesh); return mesh;
}
function wheel(r: number, wdt: number, knobby = false): THREE.Group {
  const spin = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, wdt, 22), black);
  tire.rotation.x = Math.PI / 2; tire.castShadow = true; spin.add(tire);
  if (knobby) for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2;
    bx(spin, r * 0.34, r * 0.16, wdt + 0.02, black, Math.cos(a) * r, Math.sin(a) * r, 0, a); }
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.58, r * 0.58, wdt + 0.02, 16), chrome);
  rim.rotation.x = Math.PI / 2; spin.add(rim);
  for (let i = 0; i < 3; i++) bx(spin, r * 1.05, r * 0.16, wdt + 0.04, chrome, 0, 0, 0, (i / 3) * Math.PI);
  return spin;
}

// Motor menghadap +x. Pengendara ditambahkan pemanggil (duduk, berhelm).
export function buildMotor(kind: MotorKind, color: string): Vehicle {
  const g = new THREE.Group();
  const body = paint(color);
  const trail = kind === "klx", sport = kind === "ninja", retro = kind === "scoopy";
  const wheelR = trail ? 0.42 : sport ? 0.4 : 0.34;
  const wheels: THREE.Group[] = [], steer: THREE.Group[] = [];
  for (const fx of [0.78, -0.78]) {
    const st = new THREE.Group(); st.position.set(fx, wheelR, 0); g.add(st);
    const sp = wheel(wheelR, trail ? 0.16 : 0.13, trail); st.add(sp);
    wheels.push(sp); if (fx > 0) steer.push(st);
  }
  const seatY = trail ? 1.12 : sport ? 1.02 : 0.92;
  // rangka + bodi utama sesuai karakter tiap tipe
  if (retro) {
    ball(g, 0.52, body, 0.42, 0.72, 0, 1.15, 0.95, 0.62);          // perisai depan membulat
    ball(g, 0.5, body, -0.42, 0.74, 0, 1.25, 0.85, 0.66);          // bodi belakang bulat
    bx(g, 0.95, 0.16, 0.5, mat("#7a4a26", 0.7), -0.18, seatY, 0);  // jok cokelat retro
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 18),
      new THREE.MeshBasicMaterial({ color: "#fff6c8" }));
    lamp.rotation.z = Math.PI / 2; put(g, lamp, 0.86, 0.98, 0);    // lampu bundar
    bx(g, 0.55, 0.08, 0.46, black, 0.05, 0.42, 0);                 // dek kaki rata
  } else if (sport || trail) {
    bx(g, 1.05, 0.5, 0.42, body, 0.28, 0.88, 0, sport ? -0.18 : -0.05); // fairing/tangki
    bx(g, 0.85, 0.34, 0.36, body, -0.55, 0.98, 0, 0.22);           // buntut runcing naik
    bx(g, 0.8, 0.13, 0.4, black, -0.22, seatY, 0);                 // jok sport/trail datar
    bx(g, 0.5, 0.42, 0.34, black, -0.05, 0.52, 0);                 // mesin
    if (trail) bx(g, 0.85, 0.07, 0.3, body, 0.85, 1.02, 0, 0.38);  // spakbor depan menjulang
    else bx(g, 0.42, 0.3, 0.05, glassM, 0.82, 1.22, 0, -0.5);      // windscreen
    bx(g, 0.1, 0.14, 0.3, new THREE.MeshBasicMaterial({ color: "#fff6c8" }), 0.86, 0.92, 0); // LED sipit
  } else {
    // matik ramping (vario/yamaha) & bebek
    bx(g, 0.72, 0.62, 0.44, body, 0.5, 0.74, 0, -0.28);            // perisai depan tajam
    bx(g, 0.95, 0.42, 0.46, body, -0.42, 0.78, 0, 0.08);           // bodi belakang
    bx(g, kind === "bebek" ? 1.15 : 0.95, 0.15, 0.44, black, -0.2, seatY, 0); // jok
    bx(g, 0.6, 0.08, 0.48, black, 0.02, 0.4, 0);                   // dek rata matik
    bx(g, 0.12, 0.13, kind === "yamaha" ? 0.4 : 0.3,
      new THREE.MeshBasicMaterial({ color: "#fff6c8" }), 0.84, 0.94, 0); // lampu LED menyipit
    if (kind === "bebek") for (const sd of [-1, 1])
      bx(g, 0.7, 0.34, 0.06, body, 0.18, 0.62, sd * 0.27, -0.15);  // sayap samping bebek
  }
  // setang, spion, knalpot, lampu belakang
  bx(g, 0.08, 0.5, 0.08, chrome, 0.66, 1.12, 0, -0.35);
  bx(g, 0.07, 0.07, 0.72, black, 0.58, 1.34, 0);
  for (const sd of [-1, 1]) {
    bx(g, 0.04, 0.3, 0.04, chrome, 0.56, 1.5, sd * 0.34, 0);
    ball(g, 0.11, body, 0.56, 1.66, sd * 0.38, 1, 0.75, 1.25);     // spion
  }
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.85, 14),
    sport || trail ? chrome : black);
  exhaust.rotation.z = Math.PI / 2 - 0.12; exhaust.castShadow = true;
  put(g, exhaust, -0.55, sport || trail ? 0.72 : 0.42, 0.3);
  bx(g, 0.08, 0.13, 0.26, new THREE.MeshBasicMaterial({ color: "#ff2438" }), -0.95, 0.92, 0);
  return { group: g, wheels, steer };
}

// Mobil sport/premium menghadap +x, tanpa logo merek.
export function buildSportCar(kind: SportKind, color: string): Vehicle {
  const g = new THREE.Group();
  const body = paint(color);
  const low = kind !== "bmw";
  const bodyY = low ? 0.5 : 0.62, roofY = low ? 1.02 : 1.42;
  bx(g, 4.6, low ? 0.55 : 0.68, 1.95, body, 0, bodyY, 0);
  bx(g, 1.5, 0.3, 1.85, body, 1.85, bodyY + 0.3, 0, low ? -0.2 : -0.12); // kap/hidung
  bx(g, low ? 2.0 : 2.3, low ? 0.5 : 0.72, 1.7, body, -0.3, roofY, 0);   // kabin
  bx(g, 0.08, 0.62, 1.45, glassM, 0.72, roofY + 0.02, 0, -0.55);         // kaca depan
  for (const sd of [-1, 1]) {
    bx(g, 1.7, 0.42, 0.05, glassM, -0.3, roofY + 0.04, sd * 0.86);       // kaca samping
    bx(g, 0.4, 0.07, 0.06, chrome, 0.2, bodyY + 0.28, sd * 0.99);        // gagang pintu
    ball(g, 0.13, body, 0.85, roofY + 0.05, sd * 1.05, 1.3, 0.7, 0.8);   // spion
    if (kind === "ferrari") bx(g, 0.9, 0.34, 0.08, black, -0.75, bodyY + 0.12, sd * 0.98); // intake samping
    if (kind === "lamborghini") bx(g, 1.3, 0.1, 0.08, black, -0.5, bodyY + 0.32, sd * 0.99, 0.35); // garis sudut
  }
  if (kind === "bugatti") {
    const shoe = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.09, 10, 22), chrome);
    shoe.position.set(2.52, 0.62, 0); shoe.rotation.y = Math.PI / 2; g.add(shoe); // gril tapal kuda
    for (let i = 0; i < 4; i++) for (const sd of [-1, 1])
      bx(g, 0.08, 0.09, 0.13, new THREE.MeshBasicMaterial({ color: "#fff6c8" }), 2.5, 0.88, sd * (0.42 + i * 0.16)); // LED berderet
  } else if (kind === "bmw") {
    for (const sd of [-1, 1]) bx(g, 0.1, 0.42, 0.34, black, 2.5, 0.72, sd * 0.24); // gril ginjal ganda
    for (const sd of [-1, 1]) bx(g, 0.09, 0.14, 0.55, new THREE.MeshBasicMaterial({ color: "#fff6c8" }), 2.5, 0.92, sd * 0.66);
  } else {
    bx(g, 0.12, 0.3, 1.3, black, 2.48, 0.55, 0);
    for (const sd of [-1, 1]) bx(g, 0.09, 0.13, 0.6, new THREE.MeshBasicMaterial({ color: "#fff6c8" }), 2.5, 0.82, sd * 0.62);
  }
  for (const sd of [-1, 1])
    bx(g, 0.09, 0.15, 0.62, new THREE.MeshBasicMaterial({ color: "#ff2438" }), -2.48, bodyY + 0.32, sd * 0.6);
  if (kind === "lamborghini" || kind === "bugatti") {
    bx(g, 0.55, 0.08, 1.8, black, -2.35, roofY + 0.32, 0, 0.12);          // sayap belakang
    for (const sd of [-1, 1]) bx(g, 0.3, 0.34, 0.08, black, -2.3, roofY + 0.1, sd * 0.7);
  }
  const wheels: THREE.Group[] = [], steer: THREE.Group[] = [];
  for (const fx of [1.6, -1.6]) for (const sd of [-1, 1]) {
    const st = new THREE.Group(); st.position.set(fx, 0.46, sd * 0.95); g.add(st);
    const sp = wheel(0.46, 0.36); st.add(sp);
    wheels.push(sp); if (fx > 0) steer.push(st);
    const fender = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.12, 10, 20, Math.PI), body);
    fender.position.set(fx, 0.5, sd * 0.97); fender.castShadow = true; g.add(fender);
  }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.6),
    new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.2, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.04; g.add(shadow);
  return { group: g, wheels, steer };
}
