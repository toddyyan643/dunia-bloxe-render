import * as THREE from "three";
import { ball, box, canvasTex, cyl, mat, mesh, sign, tube, V } from "./kit";
import { makeActor } from "./actors";

export function makeScooter() {
  const g = new THREE.Group();
  const teal = mat("#13a98f", 0.25);
  const chrome = new THREE.MeshStandardMaterial({ color: "#cfd4da", roughness: 0.2, metalness: 0.6 });
  const black = mat("#17181d", 0.5);
  const wheels: THREE.Group[] = [];
  for (const z of [2.25, -2.0]) {
    const w = new THREE.Group();
    w.position.set(0, 0.95, z);
    const tire = mesh(new THREE.TorusGeometry(0.76, 0.19, 12, 32), black, 0, 0, 0, w);
    tire.rotation.y = Math.PI / 2;
    const rim = mesh(new THREE.TorusGeometry(0.56, 0.05, 8, 28), chrome, 0, 0, 0, w);
    rim.rotation.y = Math.PI / 2;
    for (let i = 0; i < 6; i++) box(0.04, 1.12, 0.04, chrome, 0, 0, 0, w).rotation.x = (i * Math.PI) / 6;
    cyl(0.16, 0.16, 0.34, chrome, 0, 0, 0, w).rotation.z = Math.PI / 2;
    g.add(w);
    wheels.push(w);
    const fender = mesh(new THREE.TorusGeometry(1.05, 0.14, 8, 24, Math.PI * 0.72), teal, 0, 0.95, z, g);
    fender.rotation.y = Math.PI / 2;
    fender.rotation.z = Math.PI * 0.14;
    fender.scale.z = 2;
  }
  // bodi
  box(1.0, 0.95, 2.3, teal, 0, 1.55, -0.95, g, 0.35);
  box(0.9, 0.22, 2.5, black, 0, 2.12, -0.75, g, 0.1);
  box(0.75, 0.25, 1.4, black, 0, 0.95, 0.55, g, 0.08);
  const shield = box(1.05, 2.1, 0.35, teal, 0, 1.95, 1.45, g, 0.16);
  shield.rotation.x = -0.28;
  for (const x of [-0.26, 0.26]) tube([V(x, 0.95, 2.25), V(x, 2.3, 1.82), V(x, 3.1, 1.45)], 0.08, "#c9ced4", g);
  box(0.95, 0.5, 0.65, teal, 0, 3.02, 1.5, g, 0.2);
  const lamp = cyl(0.3, 0.34, 0.2, chrome, 0, 3.0, 1.9, g);
  lamp.rotation.x = Math.PI / 2;
  const glow = ball(0.25, mat("#fff6c8", 0.2, 1.2), 0, 3.0, 1.98, g);
  glow.scale.z = 0.4;
  for (const s of [-1, 1]) {
    tube([V(s * 0.3, 3.1, 1.42), V(s * 1.0, 3.22, 1.25), V(s * 1.55, 3.15, 1.1)], 0.07, "#c9ced4", g);
    cyl(0.11, 0.11, 0.5, black, s * 1.45, 3.16, 1.13, g).rotation.z = Math.PI / 2;
    tube([V(s * 0.95, 3.2, 1.3), V(s * 1.3, 3.75, 1.3), V(s * 1.6, 3.95, 1.3)], 0.035, "#2a2a30", g);
    box(0.48, 0.34, 0.1, black, s * 1.7, 4.02, 1.3, g, 0.06);
    ball(0.11, mat("#ff9a1f", 0.3, 0.7), s * 0.55, 2.85, 1.75, g);
    cyl(0.07, 0.07, 1.3, chrome, s * 0.62, 1.0, 0.4, g).rotation.z = Math.PI / 2;
  }
  const pipe = cyl(0.17, 0.2, 2.3, chrome, 0.62, 0.8, -1.5, g);
  pipe.rotation.x = Math.PI / 2 - 0.1;
  sign(1.15, 0.42, [{ text: "B 2812 USB", size: 80, color: "#111", y: 0.52 }], "#f4f4f4", g, 0, 2.25, 2.0).rotation.x = -0.28;
  box(0.55, 0.22, 0.12, mat("#ff2a2a", 0.3, 0.8), 0, 1.85, -2.18, g, 0.05);
  return { group: g, wheels };
}

/** Jas hujan: ponco depan + sayap belakang berkibar atau penutup penumpang */
export function makeRaincoat() {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: "#ffc400", roughness: 0.32, side: THREE.DoubleSide, emissive: "#ffb000", emissiveIntensity: 0.16 });
  const grid = (nu: number, nv: number) => {
    const geo = new THREE.PlaneGeometry(1, 1, nu, nv);
    const msh = mesh(geo, m, 0, 0, 0, g);
    msh.frustumCulled = false;
    return msh;
  };
  const front = grid(48, 16);
  const flap = grid(20, 24);
  const collar = mesh(new THREE.TorusGeometry(0.88, 0.16, 10, 32), m, 0, 4.0, 0.0, g);
  collar.rotation.x = Math.PI / 2;
  const set = (msh: THREE.Mesh, nu: number, nv: number, f: (u: number, v: number) => [number, number, number]) => {
    const pos = msh.geometry.attributes.position as THREE.BufferAttribute;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const p = f(i / nu, j / nv);
        pos.setXYZ(j * (nu + 1) + i, p[0], p[1], p[2]);
      }
    pos.needsUpdate = true;
    msh.geometry.computeVertexNormals();
  };
  const update = (t: number, mode: "sail" | "cover" | "solo") => {
    set(front, 48, 16, (u, v) => {
      const a = (u - 0.5) * Math.PI * 1.4;
      const e = Math.pow(v, 0.55);
      const fold = 1 + Math.sin(a * 9 + v * 3) * 0.05 * v + Math.sin(t * 7 + a * 4) * 0.035 * v * v;
      const rx = (0.85 + 1.6 * e) * fold;
      const rz = (0.82 + 1.3 * e + 0.5 * v * v + 0.4 * Math.sin(Math.PI * v)) * fold;
      return [Math.sin(a) * rx, 4.05 - 2.05 * v - (v > 0.95 ? Math.abs(Math.sin(a * 6)) * 0.12 : 0), Math.cos(a) * rz];
    });
    set(flap, 20, 24, (u, v) => {
      const x = u - 0.5;
      const w = Math.sin(t * 9 - v * 6 + x * 3) * 0.22 * v;
      if (mode === "cover") {
        const width = 2.6 + 1.6 * Math.sin(v * Math.PI * 0.8);
        const arch = Math.cos(x * Math.PI * 0.95);
        const y = 4.3 + Math.sin(Math.min(v * 1.5, 1) * Math.PI * 0.62) * 2.3 - v * v * 3.7;
        return [x * width + w * 0.3, y - (1 - arch) * 2.4 + w, -0.35 - v * 3.4];
      }
      if (mode === "solo") {
        const width = 2.4 + v * 1.2;
        return [x * width, 4.2 - v * 2.3 + w * 0.6 - Math.abs(x) * 1.0, -0.6 - Math.sin(v * 2.4) * 1.9];
      }
      const width = 2.2 + Math.sin(v * Math.PI * 0.7) * 3.2;
      return [x * width + w * 0.4, 4.0 + v * 3.1 - x * x * 3 + w, -0.6 - v * 2.6 - Math.cos(x * 3) * v * 0.5];
    });
  };
  update(0, "sail");
  return { group: g, update };
}

export function makeSateCart() {
  const g = new THREE.Group();
  const red = "#d8202a";
  box(5.2, 1.5, 2.2, red, 0, 2.0, 0, g, 0.12);
  box(4.6, 0.8, 0.1, "#1668c4", 0, 1.95, 1.14, g);
  for (let i = 0; i < 7; i++) ball(0.11, i % 2 ? "#ffd21f" : "#fff", -1.8 + i * 0.6, 1.95, 1.22, g);
  for (const y of [1.45, 2.6]) box(5.35, 0.18, 2.35, "#ffc61a", 0, y, 0, g);
  for (const x of [-1.7, 1.7]) {
    const w = new THREE.Group();
    w.position.set(x, 1.05, 1.3);
    mesh(new THREE.TorusGeometry(0.95, 0.09, 8, 32), mat("#2a1c14"), 0, 0, 0, w);
    for (let i = 0; i < 6; i++) box(0.07, 1.9, 0.07, "#e8b32a", 0, 0, 0, w).rotation.z = (i * Math.PI) / 6;
    ball(0.18, "#e8b32a", 0, 0, 0.05, w);
    g.add(w);
  }
  for (const x of [-2.45, 2.45]) for (const z of [-0.95, 0.95]) box(0.18, 3.4, 0.18, "#d8202a", x, 4.3, z, g);
  box(5.0, 3.2, 0.1, "#d96b35", 0, 4.3, -1.0, g);
  box(5.5, 0.25, 2.6, red, 0, 6.05, 0, g);
  for (let i = 0; i < 10; i++) {
    const tri = mesh(new THREE.ConeGeometry(0.33, 0.7, 3), mat(i % 2 ? "#ffd21f" : "#e8262f"), -2.5 + i * 0.55, 5.6, 1.25, g);
    tri.rotation.x = Math.PI;
    tri.scale.z = 0.2;
  }
  sign(5.2, 1.15, [{ text: "SATE CAK MAT", size: 58, color: "#d0141e", y: 0.55 }], "#fdf6ea", g, 0, 6.9, 1.0);
  // panggangan
  box(1.9, 0.3, 0.9, "#232327", -1.1, 2.95, 0.55, g);
  for (let i = 0; i < 9; i++) {
    box(0.05, 0.05, 1.1, "#c9a05a", -1.85 + i * 0.19, 3.14, 0.6, g);
    box(0.12, 0.14, 0.55, "#8a3b12", -1.85 + i * 0.19, 3.16, 0.5, g, 0.03);
  }
  box(1.1, 0.35, 0.8, "#eef3e6", 1.0, 2.95, 0.55, g);
  box(0.9, 0.12, 0.6, "#4fa83a", 1.0, 3.18, 0.55, g);
  for (const [x, c] of [[1.85, "#c4121c"], [2.15, "#2b1a10"]] as const) cyl(0.11, 0.15, 0.8, c, x, 3.1, 0.6, g);
  const lamp = ball(0.3, mat("#fff3c0", 0.3, 1.4), 1.5, 5.0, 0.3, g);
  const vendor = makeActor({ outfit: "vendor", hair: "peci", skin: "#c98a55", mustache: true, pants: "#333" });
  vendor.group.position.set(-0.15, 0.55, -0.45);
  vendor.group.scale.setScalar(0.92);
  vendor.arms[0].rotation.x = -1.1;
  vendor.arms[1].rotation.x = -0.9;
  g.add(vendor.group);
  const smokeTex = canvasTex(64, 64, (c) => {
    const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,0.7)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = gr;
    c.fillRect(0, 0, 64, 64);
  });
  const smoke = Array.from({ length: 10 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false }));
    g.add(s);
    return s;
  });
  const update = (t: number) => {
    smoke.forEach((s, i) => {
      const k = (t * 0.5 + i / 10) % 1;
      s.position.set(-1.2 + Math.sin(i * 7 + t) * 0.3 - k * 0.5, 3.2 + k * 2.6, 0.8);
      s.scale.setScalar(0.5 + k * 1.6);
      (s.material as THREE.SpriteMaterial).opacity = (1 - k) * 0.8;
    });
    lamp.scale.setScalar(1 + Math.sin(t * 9) * 0.04);
  };
  return { group: g, update, vendor };
}

export function makeRingBox() {
  const g = new THREE.Group();
  const red = mat("#c20d1f", 0.4);
  box(0.85, 0.35, 0.65, red, 0, 0, 0, g, 0.08);
  const lid = new THREE.Group();
  lid.position.set(0, 0.18, -0.32);
  box(0.85, 0.22, 0.65, red, 0, 0.11, 0.32, lid, 0.07);
  box(0.7, 0.02, 0.5, "#fff3e0", 0, -0.01, 0.32, lid);
  g.add(lid);
  const ring = mesh(new THREE.TorusGeometry(0.2, 0.05, 10, 24), new THREE.MeshStandardMaterial({ color: "#ffd04a", metalness: 0.5, roughness: 0.2, emissive: "#a87000", emissiveIntensity: 0.5 }), 0, 0.32, 0, g);
  ball(0.07, mat("#ffffff", 0.1, 1), 0, 0.55, 0, g);
  return { group: g, open: (o: boolean) => { lid.rotation.x = o ? -1.75 : 0; ring.visible = o; g.children[g.children.length - 1].visible = o; } };
}

export function makeChicken() {
  const g = new THREE.Group();
  ball(0.6, "#a84d14", 0, 0.95, 0, g).scale.set(0.85, 0.85, 1.15);
  ball(0.3, "#c46a20", 0, 1.6, 0.55, g);
  cyl(0.16, 0.25, 0.6, "#c46a20", 0, 1.3, 0.48, g);
  box(0.08, 0.2, 0.3, "#d81e28", 0, 1.95, 0.55, g);
  mesh(new THREE.ConeGeometry(0.1, 0.28, 8), mat("#f2b01e"), 0, 1.58, 0.92, g).rotation.x = Math.PI / 2;
  for (const x of [-0.2, 0.2]) cyl(0.04, 0.04, 0.55, "#e8a020", x, 0.28, 0, g);
  const tail = mesh(new THREE.ConeGeometry(0.3, 0.8, 8), mat("#5c2a0c"), 0, 1.3, -0.7, g);
  tail.rotation.x = -0.8;
  return g;
}

/** Lembaran jas hujan yang dipegang / dipangku */
export function makeYellowSheet(w: number, h: number, buttons = true) {
  const tex = canvasTex(256, 256, (c) => {
    c.fillStyle = "#ffc60a";
    c.fillRect(0, 0, 256, 256);
    c.strokeStyle = "#e0a200";
    c.lineWidth = 4;
    for (let x = 30; x < 256; x += 48) {
      c.beginPath(); c.moveTo(x, 40); c.quadraticCurveTo(x + 18, 150, x - 5, 256); c.stroke();
    }
    if (buttons) {
      c.fillStyle = "#a87800";
      for (let y = 60; y < 240; y += 45) { c.beginPath(); c.arc(128, y, 7, 0, 7); c.fill(); }
    }
  });
  const geo = new THREE.PlaneGeometry(w, h, 14, 10);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setZ(i, Math.sin((x / w) * 17) * 0.1 * (0.6 - y / h));
    if (y < -h / 2 + 0.01) p.setY(i, y - Math.abs(Math.sin((x / w) * 11)) * 0.3);
  }
  geo.computeVertexNormals();
  return mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, side: THREE.DoubleSide }));
}
