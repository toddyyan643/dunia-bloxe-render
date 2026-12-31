import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { ball, box, canvasTex, cyl, mat, mesh, rng, sign, tube, V } from "./kit";

export type SetName = "street" | "paddy" | "home" | "platform" | "lobby" | "train" | "stall" | "gang" | "hospital" | "ward" | "wedding" | "clinic";

export type World = {
  group: THREE.Group;
  /** dist = jarak tempuh untuk menggulirkan latar */
  update?: (t: number, dist: number) => void;
};

/* ---------- elemen umum ---------- */
function wetGround(parent: THREE.Group, color = "#1c2740") {
  const mirror = new Reflector(new THREE.PlaneGeometry(200, 200), { textureWidth: 512, textureHeight: 896, color: new THREE.Color("#8890a0") });
  mirror.rotation.x = -Math.PI / 2;
  mirror.position.y = -0.03;
  parent.add(mirror);
  const sheen = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color, roughness: 0.35, transparent: true, opacity: 0.74 }));
  sheen.rotation.x = -Math.PI / 2;
  sheen.receiveShadow = true;
  parent.add(sheen);
  const R = rng(5);
  const rm = new THREE.MeshBasicMaterial({ color: "#cfe0ff", transparent: true, opacity: 0.35, depthWrite: false });
  const ripples = Array.from({ length: 70 }, () => {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 20), rm);
    r.rotation.x = -Math.PI / 2;
    r.position.set((R() - 0.5) * 9, 0.02, (R() - 0.3) * 18);
    parent.add(r);
    return r;
  });
  return (t: number) => ripples.forEach((r, i) => r.scale.setScalar(0.04 + ((t * 1.4 + i * 0.37) % 1) * 0.35));
}

function palm(x: number, z: number, h: number, parent: THREE.Object3D, seed = 1) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const R = rng(seed * 31 + 7);
  const lean = (R() - 0.5) * 1.6;
  tube([V(0, 0, 0), V(lean * 0.3, h * 0.5, 0), V(lean, h, 0)], 0.3, "#b4602a", g);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + R();
    const leaf = mesh(new THREE.ConeGeometry(0.7, 3.6, 4), mat(i % 2 ? "#2f9d2c" : "#46b53a"), lean + Math.cos(a) * 1.4, h - 0.15, Math.sin(a) * 1.4, g);
    leaf.scale.z = 0.18;
    leaf.rotation.order = "YXZ";
    leaf.rotation.y = -a + Math.PI / 2;
    leaf.rotation.x = Math.PI / 2 + 0.4;
  }
  ball(0.35, "#6b4a12", lean, h - 0.3, 0.2, g);
  parent.add(g);
  return g;
}

function roofTex() {
  return canvasTex(256, 128, (c) => {
    c.fillStyle = "#b9432a";
    c.fillRect(0, 0, 256, 128);
    for (let y = 0; y < 128; y += 22)
      for (let x = (y / 22) % 2 ? -10 : 0; x < 256; x += 20) {
        c.fillStyle = "#d35a35";
        c.beginPath(); c.ellipse(x + 10, y + 8, 9, 15, 0, 0, 7); c.fill();
      }
  });
}
let _roof: THREE.MeshStandardMaterial;
const roofMat = () => (_roof ??= new THREE.MeshStandardMaterial({ map: roofTex(), roughness: 0.6 }));

/** rumah menghadap +z */
function house(wall: string, trim: string, fence = true) {
  const g = new THREE.Group();
  box(8, 7, 4, wall, 0, 3.5, -2, g);
  box(8.05, 2.2, 4.05, trim, 0, 1.1, -2, g);
  const roof = box(9, 0.4, 3.4, roofMat(), 0, 7.7, 0.0, g);
  roof.rotation.x = 0.45;
  box(9, 0.4, 3.4, roofMat(), 0, 7.7, -3.0, g).rotation.x = -0.45;
  box(9.1, 0.25, 0.25, "#8f2f1d", 0, 7.0, 1.55, g);
  // jendela berjeruji
  box(2.6, 2.6, 0.15, "#0f7d70", 1.5, 4.3, 0.04, g);
  box(2.2, 2.2, 0.16, mat("#ffe3a0", 0.4, 0.45), 1.5, 4.3, 0.06, g);
  for (let i = -2; i <= 2; i++) box(0.09, 2.2, 0.1, "#0f7d70", 1.5 + i * 0.4, 4.3, 0.17, g);
  box(1.9, 4.2, 0.15, "#0f7d70", -2.1, 2.7, 0.05, g);
  box(1.5, 3.9, 0.16, "#8a4a26", -2.1, 2.6, 0.08, g);
  box(8.4, 0.6, 1.6, "#a5302a", 0, 0.3, 0.6, g);
  if (fence) {
    for (let x = -3.9; x <= 3.9; x += 0.42) if (x < -3.0 || x > -1.0) box(0.1, 2.0, 0.1, "#1463c9", x, 1.6, 1.35, g);
    box(3.9, 0.12, 0.12, "#1463c9", 1.95, 2.45, 1.35, g);
    box(0.3, 3, 0.3, "#f3ead6", 4.1, 1.5, 1.35, g);
  }
  return g;
}

function warung(name: string) {
  const g = new THREE.Group();
  box(7.5, 5.4, 2.5, "#1f7f74", 0, 2.7, -2, g);
  box(7.0, 2.6, 0.1, "#3a2a20", 0, 3.3, -0.7, g);
  const colors = ["#e8362f", "#ffd11f", "#2f8fe8", "#3fbf4a", "#f07f1f", "#d94ab0"];
  for (let i = 0; i < 24; i++) box(0.22, 1.4 + (i % 3) * 0.25, 0.15, colors[i % 6], -3.3 + i * 0.29, 3.5, -0.55, g);
  box(7.5, 0.3, 1.2, "#8a5a30", 0, 1.9, -0.4, g);
  box(7.5, 1.8, 0.4, "#2a6fb8", 0, 0.9, -0.5, g);
  sign(8, 1.6, [{ text: name, size: 52, color: "#c8131c", y: 0.42 }, { text: "SEMBAKO · GORENGAN · PULSA", size: 22, color: "#333", y: 0.8 }], "#fbf7ee", g, 0, 6.2, -0.5);
  return g;
}

function mountains(parent: THREE.Group, z: number) {
  const m = new THREE.MeshStandardMaterial({ color: "#6377a8", roughness: 1 });
  const R = rng(11);
  for (let i = -5; i <= 5; i++) {
    const h = 9 + R() * 11;
    mesh(new THREE.ConeGeometry(h * 1.1, h, 7), m, i * 13 + R() * 6, h / 2 - 1, z - R() * 8, parent).castShadow = false;
  }
}

/* ---------- set ---------- */
function street(): World {
  const group = new THREE.Group();
  const ripple = wetGround(group);
  const scroller = new THREE.Group();
  group.add(scroller);
  const L = 90;
  const items: { o: THREE.Object3D; z: number }[] = [];
  const add = (o: THREE.Object3D, x: number, z: number, ry = 0) => {
    o.position.set(x, o.position.y, z);
    o.rotation.y = ry;
    scroller.add(o);
    items.push({ o, z });
  };
  const walls = ["#f1d9a0", "#e9f0d0", "#f4c9b4", "#cfe3e8", "#f6e6c0"];
  const trims = ["#1e8a7c", "#c2503c", "#3a78b8", "#7a9a40", "#b86a2a"];
  for (let i = 0; i < 9; i++) {
    add(house(walls[i % 5], trims[i % 5]), -10, -55 + i * 10, Math.PI / 2);
    add(i === 4 ? warung("WARUNG BU TINI") : house(walls[(i + 2) % 5], trims[(i + 3) % 5]), 10.5, -55 + i * 10, -Math.PI / 2);
  }
  for (let i = 0; i < 45; i++) {
    for (const x of [-5.6, 5.6]) add(box(0.6, 0.45, 2, i % 2 ? "#e9ecf0" : "#16181d", 0, 0.22, 0), x, -55 + i * 2);
  }
  for (let i = 0; i < 9; i++) {
    const p = new THREE.Group();
    palm(0, 0, 9 + (i % 3) * 1.5, p, i);
    add(p, i % 2 ? -15 : 15, -52 + i * 10);
  }
  for (let i = 0; i < 4; i++) {
    const pole = new THREE.Group();
    cyl(0.14, 0.18, 14, "#3b3d44", 0, 7, 0, pole);
    box(1.8, 0.14, 0.14, "#3b3d44", 0, 13.4, 0, pole);
    add(pole, -6.3, -48 + i * 22.5);
  }
  for (const [x, y] of [[-6.9, 13.5], [-5.7, 13.5], [-6.3, 12.6]]) box(0.04, 0.04, 140, "#15161a", x, y, 0, group);
  return {
    group,
    update: (t, dist) => {
      ripple(t);
      for (const it of items) it.o.position.z = ((((it.z - dist + 55) % L) + L) % L) - 55;
    },
  };
}

function paddy(): World {
  const group = new THREE.Group();
  const ripple = wetGround(group);
  const R = rng(3);
  const blade = new THREE.ConeGeometry(0.09, 1.7, 3);
  const inst = new THREE.InstancedMesh(blade, mat("#4caf2a", 0.8), 5200);
  const d = new THREE.Object3D();
  for (let i = 0; i < 5200; i++) {
    const side = i % 2 ? 1 : -1;
    const back = i > 3200;
    d.position.set(back ? (R() - 0.5) * 36 : side * (5 + R() * 12), 0.7, back ? -9 - R() * 14 : (R() - 0.5) * 44);
    d.rotation.set((R() - 0.5) * 0.4, R() * 6, (R() - 0.5) * 0.4);
    d.scale.setScalar(0.7 + R() * 0.7);
    d.updateMatrix();
    inst.setMatrixAt(i, d.matrix);
  }
  group.add(inst);
  for (let i = 0; i < 10; i++) palm((i - 4.5) * 4.2 + R(), -22 - R() * 5, 10 + R() * 5, group, i + 2);
  // saung
  for (const x of [-1.6, 1.6]) box(0.2, 3, 0.2, "#6b4522", x - 7, 1.5, -15, group);
  mesh(new THREE.ConeGeometry(3, 1.6, 4), mat("#8a6428"), -7, 3.7, -15, group).rotation.y = Math.PI / 4;
  mountains(group, -55);
  return { group, update: (t) => ripple(t) };
}

function home(): World {
  const group = new THREE.Group();
  const ripple = wetGround(group, "#2a3248");
  const h = house("#f3dcae", "#1e8a7c");
  h.position.set(0, 0, -5);
  group.add(h);
  const a = house("#e9f0d0", "#c2503c");
  a.position.set(-9, 0, -5.5);
  group.add(a);
  const b = house("#f4c9b4", "#3a78b8");
  b.position.set(9, 0, -5.5);
  group.add(b);
  for (let i = 0; i < 6; i++) palm((i - 2.5) * 5.5, -13, 10 + (i % 3), group, i + 4);
  for (let i = -8; i < 8; i++) box(2, 0.45, 0.6, i % 2 ? "#e9ecf0" : "#16181d", i * 2 + 1, 0.22, -2.9, group);
  return { group, update: (t) => ripple(t) };
}

function tileFloor(parent: THREE.Group, color: string, line: string) {
  const t = canvasTex(128, 128, (c) => {
    c.fillStyle = color; c.fillRect(0, 0, 128, 128);
    c.strokeStyle = line; c.lineWidth = 3; c.strokeRect(0, 0, 128, 128);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(30, 30);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: t, roughness: 0.3 }));
  f.rotation.x = -Math.PI / 2;
  f.receiveShadow = true;
  parent.add(f);
}

function platform(): World {
  const group = new THREE.Group();
  tileFloor(group, "#d8dadd", "#a9adb3");
  box(5, 0.06, 80, "#3b3a3c", -6.5, 0.04, -10, group);
  for (const x of [-7.6, -5.4]) box(0.18, 0.2, 80, "#8d9099", x, 0.14, -10, group);
  for (let z = -50; z < 30; z += 1.3) box(3.4, 0.12, 0.45, "#5a463a", -6.5, 0.07, z, group);
  box(1, 0.08, 80, "#f2bf1d", -2.9, 0.06, -10, group);
  for (let z = -40; z < 20; z += 0.55) for (const x of [-3.15, -2.65]) cyl(0.11, 0.13, 0.08, "#e0a800", x, 0.11, z, group, 8);
  // kereta
  const train = new THREE.Group();
  box(3.4, 5.6, 34, "#eef0f4", 0, 3.6, 0, train, 0.4);
  box(3.46, 0.5, 34, "#e8501c", 0, 2.4, 0, train);
  for (let z = -15; z <= 15; z += 3.4) box(3.48, 1.7, 2.2, mat("#35506e", 0.15), 0, 4.5, z, train);
  train.position.set(-7.5, 0, -30);
  group.add(train);
  for (let z = -36; z <= 12; z += 8) {
    box(0.35, 9, 0.35, "#e9e4da", 4.2, 4.5, z, group);
    box(11, 0.2, 0.35, "#f08a1d", -0.5, 9, z, group);
  }
  box(10, 0.25, 70, "#e8e6e0", 1.5, 9.4, -14, group);
  for (let z = -30; z <= 6; z += 9) box(0.2, 0.12, 4, mat("#ffffff", 0.5, 1), 1, 9.2, z, group);
  box(1, 8, 70, "#d9d3c5", 8, 4, -14, group);
  for (let z = -34; z < 10; z += 6) box(0.1, 3, 2.4, z % 4 ? "#2c5f9e" : "#c2392e", 7.45, 3.2, z, group);
  const R = rng(9);
  for (let i = 0; i < 9; i++) {
    const h = 10 + R() * 16;
    box(5, h, 4, i % 2 ? "#cfd6e4" : "#e8ded0", -28 + i * 6, h / 2, -52 - R() * 6, group);
  }
  return { group };
}

function lobby(): World {
  const group = new THREE.Group();
  tileFloor(group, "#e4e5e2", "#b5b8bd");
  box(30, 14, 0.5, "#ece7da", 0, 7, -7, group);
  box(30, 2.2, 0.6, "#2c6f9c", 0, 1.1, -6.9, group);
  box(30, 0.3, 0.7, "#e8a020", 0, 2.35, -6.9, group);
  for (const x of [-5.5, 5.5]) {
    box(3, 4.4, 0.1, x < 0 ? "#e8a82a" : "#2a62a8", x, 5, -6.7, group);
    ball(0.8, "#fff", x, 5.6, -6.7, group).scale.z = 0.1;
  }
  sign(7.4, 2.2, [
    { text: "◀  PERON 1", size: 40, color: "#ffd21f", y: 0.3, x: 0.26 },
    { text: "KOTA LAIN", size: 44, color: "#fff", y: 0.7, x: 0.27 },
    { text: "PERON 2  ▶", size: 40, color: "#fff", y: 0.3, x: 0.75 },
    { text: "KOTA KITA", size: 44, color: "#fff", y: 0.7, x: 0.74 },
  ], "#12305e", group, 0, 8.1, -3.5);
  for (const x of [-3.5, 3.5]) box(0.1, 4, 0.1, "#333", x, 11, -3.5, group);
  box(30, 0.06, 0.9, "#f2bf1d", 0, 0.04, 3.2, group);
  for (const x of [-8, 8]) for (let i = 0; i < 3; i++) box(1.3, 0.3, 1.2, "#2a6fd0", x + i * 1.4 - 1.4, 1.5, -5.8, group, 0.1);
  return { group };
}

function train(): World {
  const group = new THREE.Group();
  tileFloor(group, "#8d8a94", "#77747e");
  box(30, 3.4, 0.5, "#e8d8d4", 0, 1.7, -4, group);
  box(30, 4, 0.5, "#e8d8d4", 0, 11, -4, group);
  const scenery = new THREE.Group();
  group.add(scenery);
  box(60, 14, 0.2, mat("#ffc7a0", 1, 0.5), 0, 6, -16, scenery);
  const R = rng(21);
  const blds: THREE.Object3D[] = [];
  for (let i = 0; i < 16; i++) {
    const h = 3 + R() * 6;
    blds.push(box(2.4, h, 0.5, i % 2 ? "#9a6a8a" : "#c08090", i * 3.2 - 25, h / 2, -12 - R() * 2, scenery));
  }
  for (const x of [-8, -2.6, 2.8, 8.2]) box(0.45, 6, 0.6, "#d8dade", x, 6, -3.8, group);
  for (const y of [3.45, 9]) box(30, 0.3, 0.7, "#c8cad0", 0, y, -3.8, group);
  box(13, 1.6, 1.8, "#178a72", 0, 1.6, -2.9, group, 0.4);
  box(13, 2.6, 0.5, "#1ba084", 0, 3.3, -3.6, group, 0.2);
  sign(7, 0.9, [{ text: "DILARANG BERSANDAR DI PINTU", size: 28, color: "#222", y: 0.55 }], "#f2a81d", group, 0, 9.7, -3.4);
  box(30, 0.12, 0.12, "#b8bcc4", 0, 8.6, -1.5, group);
  for (let x = -6; x <= 6; x += 2.4) {
    box(0.1, 1, 0.1, "#222", x, 8, -1.5, group);
    mesh(new THREE.TorusGeometry(0.3, 0.07, 8, 16), mat("#e8e8ee"), x, 7.3, -1.5, group);
  }
  return { group, update: (t) => blds.forEach((b, i) => (b.position.x = ((((i * 3.2 - t * 9) % 51) + 51) % 51) - 25)) };
}

function stall(): World {
  const group = new THREE.Group();
  const ripple = wetGround(group, "#3a4258");
  const cols = ["#ffd21f", "#f4f4f4", "#ff6fae", "#2fbf5a"];
  const chains: THREE.Object3D[] = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) chains.push(box(0.75, 1.0, 0.1, cols[(i + Math.floor(j / 3)) % 4], -4 + i * 1.6, 10.5 - j * 1.03, -2.6, group));
  for (let i = 0; i < 8; i++) palm(-18 + i * 5, -18, 10 + (i % 3) * 2, group, i);
  box(50, 3, 0.5, "#3f9e2c", 0, 1.2, -16, group);
  return { group, update: (t) => { ripple(t); chains.forEach((c, i) => (c.rotation.y = Math.sin(t * 2 + i) * 0.2)); } };
}

function gang(): World {
  const group = new THREE.Group();
  const ripple = wetGround(group);
  for (const s of [-1, 1]) {
    for (let y = 0; y < 10; y++) box(0.9, 1, 0.9, y % 2 ? "#f4f4f4" : "#d5202c", s * 5.2, 0.5 + y, -6, group);
    for (let i = 0; i < 4; i++) {
      const h = house(i % 2 ? "#f1d9a0" : "#cfe3e8", i % 2 ? "#1e8a7c" : "#c2503c");
      h.position.set(s * 10, 0, 3 - i * 9.5);
      h.rotation.y = (-s * Math.PI) / 2;
      group.add(h);
    }
    for (let i = 0; i < 14; i++) box(0.6, 0.4, 2, i % 2 ? "#e9ecf0" : "#16181d", s * 5.9, 0.2, 6 - i * 2, group);
  }
  sign(11.5, 2.1, [{ text: "GANG KENANGA", size: 52, color: "#c8131c", y: 0.4 }, { text: "RT 03 RW 07", size: 24, color: "#222", y: 0.78 }], "#fbf7ee", group, 0, 10.6, -6);
  cyl(0.14, 0.18, 14, "#3b3d44", -6.5, 7, -10, group);
  for (const y of [12.6, 13.4]) box(0.04, 0.04, 60, "#15161a", -6.5, y, -10, group);
  ball(0.3, mat("#fff0b0", 0.3, 2), -6.0, 9, -10, group);
  mountains(group, -55);
  return { group, update: (t) => ripple(t) };
}

function hospitalBase(group: THREE.Group) {
  tileFloor(group, "#e6e9e7", "#8fb8ad");
  box(30, 16, 0.5, "#f1ead8", 0, 8, -5, group);
  box(30, 3.2, 0.55, "#4fae98", 0, 1.6, -4.95, group);
  box(30, 0.2, 0.6, "#2e7f6e", 0, 3.25, -4.95, group);
}

function hospital(): World {
  const group = new THREE.Group();
  hospitalBase(group);
  // pintu ruang rawat
  box(3.4, 7.2, 0.2, "#f8f6ee", 5, 3.6, -4.65, group);
  box(2.9, 6.8, 0.25, "#d9b877", 5, 3.4, -4.6, group);
  box(1, 1.3, 0.3, "#f5f7fa", 5, 5.2, -4.55, group);
  box(0.8, 0.15, 0.2, "#9aa0a8", 4, 3.2, -4.4, group);
  sign(3.2, 0.8, [{ text: "RUANG RAWAT", size: 56, color: "#fff", y: 0.55 }], "#1f68b4", group, 5, 7.8, -4.5);
  // jendela & jam
  box(3.6, 4, 0.15, "#c7ccd2", -5, 7, -4.7, group);
  box(3.3, 3.7, 0.16, mat("#f4fbff", 0.4, 0.6), -5, 7, -4.68, group);
  box(0.12, 3.7, 0.2, "#c7ccd2", -5, 7, -4.65, group);
  box(3.3, 0.12, 0.2, "#c7ccd2", -5, 7, -4.65, group);
  const clock = new THREE.Group();
  clock.position.set(1.3, 8.6, -4.6);
  cyl(0.95, 0.95, 0.15, "#1c1c22", 0, 0, 0, clock, 32).rotation.x = Math.PI / 2;
  cyl(0.82, 0.82, 0.17, "#fff", 0, 0, 0.01, clock, 32).rotation.x = Math.PI / 2;
  const hand = (len: number) => {
    const p = new THREE.Group();
    box(0.07, len, 0.05, "#111", 0, len / 2 - 0.05, 0.12, p);
    clock.add(p);
    return p;
  };
  const h = hand(0.45), m = hand(0.68);
  group.add(clock);
  for (let i = -2; i <= 1; i++) {
    box(1.85, 0.3, 1.6, "#1f6fd4", i * 2 - 0.3, 1.55, -3.6, group, 0.12);
    box(1.85, 1.6, 0.25, "#1f6fd4", i * 2 - 0.3, 2.65, -4.4, group, 0.12);
    box(0.2, 1.4, 0.2, "#8d939c", i * 2 - 0.3, 0.7, -3.6, group);
  }
  box(4, 0.1, 1.5, mat("#ffffff", 0.5, 1), -1, 12.5, -2, group);
  return { group, update: (t) => { m.rotation.z = -t * 0.9; h.rotation.z = -t * 0.075 - 2; } };
}

function ward(): World {
  const group = new THREE.Group();
  hospitalBase(group);
  box(8.5, 1.1, 3.6, "#f4f6f8", -0.5, 2.0, -1, group, 0.3);
  box(8.8, 0.7, 3.8, "#aeb6c0", -0.5, 1.25, -1, group, 0.15);
  for (const x of [-4.6, 3.6]) for (const z of [-2.6, 0.6]) box(0.25, 1.2, 0.25, "#8d939c", x, 0.6, z, group);
  box(0.4, 3.2, 3.8, "#d4d9df", -5, 2.6, -1, group, 0.15);
  box(2.0, 0.7, 2.6, "#ffffff", -3.6, 2.85, -1, group, 0.3);
  cyl(0.08, 0.08, 8, "#aab0b8", -5.8, 4, -2.8, group);
  box(0.8, 1.2, 0.3, mat("#cfeaff", 0.2, 0.3), -5.8, 7.6, -2.8, group, 0.15);
  const blanket = box(3.6, 0.9, 3.5, "#8ccbe0", 1.6, 2.95, -0.6, group, 0.4);
  blanket.rotation.z = -0.04;
  box(1.0, 3.4, 3.0, "#ffffff", -2.5, 3.5, -1.3, group, 0.45).rotation.z = 0.75;
  return { group };
}

function clinic(): World {
  const group = new THREE.Group();
  const ripple = wetGround(group);
  box(14, 8, 3, "#dfece8", 0, 4, -9, group);
  box(14.2, 1.4, 3.2, "#2f9c84", 0, 7.6, -9, group);
  sign(8, 1.1, [{ text: "KLINIK 24 JAM", size: 50, color: "#fff", y: 0.55 }], "#1f7f6a", group, 0, 7.6, -7.3);
  box(5, 5.4, 0.2, mat("#eaffff", 0.3, 0.95), 0, 2.7, -7.4, group);
  box(0.15, 5.4, 0.3, "#8aa", 0, 2.7, -7.3, group);
  const lamp = new THREE.PointLight("#dffff8", 60, 25);
  lamp.position.set(0, 5, -5);
  group.add(lamp);
  for (const s of [-1, 1]) {
    const h = house("#1f7a62", "#8a2a20");
    h.position.set(s * 11.5, 0, -9);
    group.add(h);
    palm(s * 8, -13, 11, group, s + 3);
  }
  return { group, update: (t) => ripple(t) };
}

function wedding(): World {
  const group = new THREE.Group();
  const ripple = wetGround(group);
  box(12, 0.45, 9, "#c41230", 0, 0.23, -3, group);
  for (let i = -7; i < 7; i++) box(1, 0.45, 0.5, i % 2 ? "#eee" : "#17181d", i + 0.5, 0.22, 1.8, group);
  box(13, 10, 0.3, "#fbe9b4", 0, 5, -8, group);
  for (const s of [-1, 1]) {
    box(0.3, 9, 0.3, "#f4f0e4", s * 6, 4.5, 1, group);
    for (let i = 0; i < 4; i++) ball(0.35, i % 2 ? "#ff8fc0" : "#fff", s * 6, 8.6 - i * 0.7, 1.2, group);
  }
  // tenda
  for (let i = 0; i < 10; i++) {
    const c = mesh(new THREE.ConeGeometry(1.6, 2.2, 4, 1, true), new THREE.MeshStandardMaterial({ color: i % 2 ? "#fff7e0" : "#f4c020", side: THREE.DoubleSide }), -6 + i * 1.33, 9.8, 0.6, group);
    c.rotation.y = Math.PI / 4;
  }
  for (let i = -4; i <= 4; i++) ball(0.16, mat("#fff2b0", 0.3, 1.5), i * 1.3, 8.5 - Math.cos(i * 0.6) * 0.5, 1, group);
  sign(5, 4.6, [
    { text: "DIMAS & DINDA", size: 56, color: "#fff", y: 0.25 },
    { text: "Selamat dari", size: 42, color: "#fff", y: 0.52 },
    { text: "WARUNG BU TINI", size: 46, color: "#ffe9a0", y: 0.76 },
  ], "#e0267a", group, -8.2, 4.4, 0.5).rotation.y = 0.35;
  for (let i = 0; i < 18; i++) ball(0.3, ["#fff", "#ff9ccc", "#ffe04a"][i % 3], -10.7 + (i % 6) * 0.95, 6.9 - (i > 8 ? 5 : 0), 0.8 - (i % 6) * 0.3, group);
  tube([V(-4.8, 0, 1), V(-5, 6, 1), V(-4.2, 10, 1), V(-2.8, 8, 1.3)], 0.12, "#9ac43a", group);
  for (let i = 0; i < 18; i++) box(0.1, 1.2, 0.03, "#d7e65a", -4.6 + i * 0.1, 9 - Math.abs(i - 9) * 0.22, 1.1, group);
  for (let i = 0; i < 4; i++) palm(i < 2 ? -13 - i * 4 : 9 + (i - 2) * 5, -9, 11, group, i);
  return { group, update: (t) => ripple(t) };
}

export const builders: Record<SetName, () => World> = { street, paddy, home, platform, lobby, train, stall, gang, hospital, ward, wedding, clinic };
export { warung };
