import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type Mouth = "flat" | "smile" | "smirk" | "talk" | "shout" | "wavy" | "o" | "grin";

export interface Face {
  mouth: Mouth;
  open: number; // bukaan mulut 0..1
  brow: number; // + marah, - cemas
  lid: number; // 1 = mata terbuka, 0 = tertutup
  gx: number; // arah pandang
  gy: number;
  sweat: boolean;
  veins: boolean; // mata merah
}

export interface Pose {
  // lengan: [maju/mundur, keluar, siku]
  armL: [number, number, number];
  armR: [number, number, number];
  // kaki: [paha, lutut]
  legL: [number, number];
  legR: [number, number];
  // abduksi kaki menyamping (opsional, untuk langkah strafe): rotasi z pangkal kaki
  legLz?: number;
  legRz?: number;
  // pitch pergelangan kaki (opsional, gaya jalan manusia v5):
  // negatif = ujung kaki terangkat (heel strike), positif = tumit terangkat (toe-off)
  footL?: number;
  footR?: number;
  torso: [number, number, number];
  head: [number, number, number];
  hipY: number;
}

export type Kind = "hero" | "kairo" | "ours" | "theirs" | "girl" | "blond";

const cache = new Map<string, THREE.MeshStandardMaterial>();
export function mat(color: string, rough = 0.65) {
  const k = color + rough;
  let m = cache.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: rough });
    cache.set(k, m);
  }
  return m;
}

export function box(w: number, h: number, d: number, color: string, r = 0.06) {
  const radius = Math.min(r, w / 2.1, h / 2.1, d / 2.1);
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, radius), mat(color));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function add<T extends THREE.Object3D>(parent: THREE.Object3D, child: T, x = 0, y = 0, z = 0): T {
  child.position.set(x, y, z);
  parent.add(child);
  return child;
}

function lock(color: string, r: number, len: number) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, len, 5), mat(color, 0.4));
  m.castShadow = true;
  return m;
}

const SKIN = "#f2b98c";

/** Opsi tambahan (aditif): karakter asli tidak memakainya sehingga modelnya tidak berubah. */
export interface CharOpts {
  hair?: (head: THREE.Group) => void; // pembangun rambut kustom (menggantikan rambut bawaan)
  shirt?: string;
  pants?: string;
  skin?: string;
  iris?: string;
  brow?: string;
}

export class Character {
  root = new THREE.Group();
  readonly hips = new THREE.Group();
  readonly torso = new THREE.Group();
  readonly head = new THREE.Group();
  readonly arms: { s: THREE.Group; e: THREE.Group }[] = [];
  readonly legs: { s: THREE.Group; e: THREE.Group; a: THREE.Group }[] = [];
  private cheeks: THREE.Mesh[] = [];
  private canvas = document.createElement("canvas");
  private tex: THREE.CanvasTexture;
  private faceKey = "";
  private iris: string;
  private browColor: string;
  hand = new THREE.Group(); // tangan kanan (untuk memegang benda)

  constructor(public kind: Kind, opts: CharOpts = {}) {
    const skin = opts.skin ?? SKIN;
    const isKairo = kind === "kairo";
    const enemy = isKairo || kind === "theirs" || kind === "girl";
    const shirt = opts.shirt ?? (isKairo ? "#1d1a1b" : enemy ? "#2a1c20" : "#f1eee6");
    const pants = opts.pants ?? (enemy ? "#1f1c24" : "#8b8886");
    this.iris = opts.iris ?? (isKairo ? "#9d86c9" : kind === "blond" ? "#4a86c8" : "#8a4524");
    this.browColor = opts.brow ?? (isKairo ? "#241338" : "#3a2015");

    add(this.root, this.hips, 0, 1.5, 0);
    add(this.hips, box(1.02, 0.34, 0.6, pants), 0, 0.05, 0);

    // kaki: -x = kanan karakter
    for (const side of [1, -1]) {
      const s = add(this.hips, new THREE.Group(), side * 0.27, 0, 0);
      add(s, box(0.46, 0.76, 0.52, pants), 0, -0.36, 0);
      const e = add(s, new THREE.Group(), 0, -0.72, 0);
      add(e, box(0.45, 0.68, 0.5, pants), 0, -0.34, 0);
      const a = add(e, new THREE.Group(), 0, -0.68, 0); // pergelangan kaki
      add(a, box(0.5, 0.2, 0.7, "#17161a"), 0, 0, 0.08);
      this.legs.push({ s, e, a });
    }

    add(this.hips, this.torso, 0, 0.18, 0);
    add(this.torso, box(1.22, 1.22, 0.66, shirt, 0.14), 0, 0.66, 0);
    add(this.torso, box(1.14, 0.14, 0.69, "#2b2420", 0.03), 0, 0.1, 0);
    add(this.torso, box(0.2, 0.13, 0.05, "#b9b5ae"), 0, 0.1, 0.35);

    if (enemy) {
      for (let i = 0; i < 3; i++) add(this.torso, box(0.09, 0.09, 0.05, "#8d8a90", 0.04), 0, 1.0 - i * 0.28, 0.34);
      for (const side of [1, -1]) {
        const c = add(this.torso, box(0.3, 0.44, 0.2, "#8e1d22"), side * 0.34, 1.34, 0.22);
        c.rotation.z = -side * 0.25;
      }
    } else {
      for (let i = 0; i < 3; i++) add(this.torso, box(0.07, 0.07, 0.04, "#cfccc4", 0.03), 0, 0.98 - i * 0.27, 0.34);
      for (const side of [1, -1]) {
        const c = add(this.torso, box(0.3, 0.17, 0.09, "#fbf9f3"), side * 0.2, 1.22, 0.34);
        c.rotation.z = side * 0.45;
      }
      add(this.torso, box(0.32, 0.3, 0.03, "#e6e2d8"), 0.33, 0.78, 0.335);
    }

    if (isKairo) {
      // ekor jubah panjang + motif awan merah bergaris putih
      for (const side of [1, -1]) {
        const tail = add(this.hips, box(0.5, 1.05, 0.12, "#1d1a1b"), side * 0.36, -0.42, -0.34);
        tail.rotation.z = side * 0.1;
        add(this.hips, box(0.2, 1.0, 0.64, "#1d1a1b"), side * 0.56, -0.4, -0.04).rotation.z = side * 0.14;
      }
      const cloud = (p: THREE.Object3D, x: number, y: number, z: number, s: number) => {
        const g = add(p, new THREE.Group(), x, y, z);
        for (const [dx, dy, r] of [[0, 0, 0.15], [0.15, -0.02, 0.11], [-0.14, -0.05, 0.1]]) {
          const w = add(g, new THREE.Mesh(new THREE.CircleGeometry(r + 0.035, 18), mat("#eee8e4")), dx, dy, 0);
          w.renderOrder = 1;
          add(g, new THREE.Mesh(new THREE.CircleGeometry(r, 18), mat("#b51f27")), dx, dy, 0.008);
        }
        g.scale.setScalar(s);
      };
      cloud(this.torso, -0.27, 0.72, 0.345, 0.85);
      cloud(this.torso, 0.3, 0.38, 0.345, 0.75);
      cloud(this.hips, 0.34, -0.45, 0.31, 0.65);
    }

    for (const side of [1, -1]) {
      const s = add(this.torso, new THREE.Group(), side * 0.79, 1.12, 0);
      add(s, box(0.38, 0.5, 0.46, shirt, 0.14), 0, -0.14, 0);
      add(s, box(0.29, 0.66, 0.34, enemy ? shirt : skin, 0.12), 0, -0.3, 0);
      const e = add(s, new THREE.Group(), 0, -0.62, 0);
      add(e, box(0.27, 0.6, 0.32, enemy ? shirt : skin, 0.12), 0, -0.26, 0);
      if (isKairo) add(e, box(0.31, 0.12, 0.36, "#a8222a"), 0, -0.46, 0);
      add(e, box(0.32, 0.32, 0.36, skin, 0.13), 0, -0.68, 0);
      if (side === -1) add(e, this.hand, 0, -0.68, 0);
      this.arms.push({ s, e });
    }

    // kepala
    add(this.torso, this.head, 0, 1.33, 0);
    add(this.head, box(0.46, 0.2, 0.4, skin), 0, 0.02, 0);
    add(this.head, box(1.3, 1.22, 1.08, skin, 0.24), 0, 0.68, 0);
    for (const side of [1, -1]) add(this.head, box(0.16, 0.3, 0.24, skin, 0.08), side * 0.68, 0.6, 0);

    this.canvas.width = this.canvas.height = 256;
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(1.14, 1.14),
      new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, toneMapped: false })
    );
    face.material.userData.outlineParameters = { visible: false };
    add(this.head, face, 0, 0.64, 0.548);

    if (opts.hair) opts.hair(this.head);
    else this.buildHair();

    for (const side of [1, -1]) {
      // pipi halus tipis natural, bukan bentol besar menonjol
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 18), mat("#f6b8a0", 0.35));
      add(this.head, c, side * 0.52, 0.4, 0.52);
      c.visible = false;
      this.cheeks.push(c);
    }
  }

  private buildHair() {
    const k = this.kind;
    const col = k === "kairo" ? "#2a1a45" : k === "girl" ? "#1c1518" : k === "blond" ? "#f0b928" : k === "theirs" ? "#2e1d18" : "#5a2e1a";
    const h = this.head;
    add(h, box(1.42, 0.38, 1.2, col, 0.18), 0, 1.3, -0.04);
    add(h, box(1.4, 0.9, 0.3, col, 0.14), 0, 0.82, -0.52);
    for (const s of [1, -1]) add(h, box(0.14, 0.55, 0.72, col), s * 0.68, 1.02, -0.2);

    if (k === "kairo" || k === "blond") {
      // rambut jabrik
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2 * 3.07;
        const r = 0.25 + (i % 4) * 0.13;
        const c = add(h, lock(col, 0.19, 0.62 + (i % 3) * 0.14), Math.cos(a) * r, 1.52 + (i % 2) * 0.05, Math.sin(a) * r * 0.8 - 0.1);
        c.rotation.set(Math.sin(a) * r * 1.3 - 0.2, 0, -Math.cos(a) * r * 1.5);
      }
      for (const [x, len, rz] of [[-0.55, 0.55, -0.35], [-0.3, 0.36, -0.2], [0.02, 0.3, 0.1], [0.34, 0.38, 0.25], [0.58, 0.55, 0.35]]) {
        const c = add(h, lock(col, 0.16, len), x, 1.3 - len / 3, 0.57);
        c.rotation.z = Math.PI + rz;
      }
    } else {
      // poni acak
      const n = k === "girl" ? 9 : 7;
      for (let i = 0; i < n; i++) {
        const x = -0.6 + (i / (n - 1)) * 1.2;
        const len = k === "girl" ? 0.34 : 0.36 + ((i * 7) % 3) * 0.08;
        const c = add(h, lock(col, 0.17, len), x, 1.25 - len * 0.25, 0.56);
        c.rotation.z = Math.PI + (k === "girl" ? 0 : -0.35 + (i % 2) * 0.12);
        c.scale.z = 0.5;
      }
      for (let i = 0; i < 9; i++) {
        const c = add(h, box(0.2, 0.16, 0.9, col, 0.08), -0.56 + i * 0.14, 1.49 - Math.abs(i - 4) * 0.02, -0.05);
        c.rotation.y = 0.2;
      }
      for (const s of [1, -1]) {
        const c = add(h, lock(col, 0.15, 0.6), s * 0.67, 0.82, 0.3);
        c.rotation.z = Math.PI;
      }
    }
    if (k === "girl") add(h, box(1.42, 1.5, 0.3, col, 0.12), 0, 0.42, -0.55);
  }

  drawFace(f: Face) {
    const q = (n: number) => Math.round(n * 14) / 14;
    const key = [f.mouth, q(f.open), q(f.brow), q(f.lid), q(f.gx), q(f.gy), f.sweat, f.veins].join();
    if (key === this.faceKey) return;
    this.faceKey = key;
    const c = this.canvas.getContext("2d")!;
    c.clearRect(0, 0, 256, 256);
    c.lineCap = "round";
    c.lineJoin = "round";

    // rona pipi
    c.fillStyle = "rgba(235,120,105,0.12)"; // blush tipis natural
    for (const x of [44, 212]) {
      c.beginPath();
      c.ellipse(x, 152, 17, 10, 0, 0, 7);
      c.fill();
    }

    for (const s of [-1, 1]) {
      const x = 128 + s * 52;
      const y = 108;
      const h = 22 * Math.max(0, f.lid);
      if (h > 3) {
        c.save();
        c.beginPath();
        c.ellipse(x, y, 29, h, 0, 0, 7);
        c.fillStyle = "#fff";
        c.fill();
        c.clip();
        if (f.veins) {
          c.strokeStyle = "#d9413c";
          c.lineWidth = 2;
          for (let i = 0; i < 6; i++) {
            const a = i * 1.1 + s;
            c.beginPath();
            c.moveTo(x + Math.cos(a) * 30, y + Math.sin(a) * 22);
            c.lineTo(x + Math.cos(a + 0.2) * 14, y + Math.sin(a - 0.1) * 11);
            c.stroke();
          }
        }
        const px = x + f.gx * 14;
        const py = y + f.gy * 9;
        const r = f.veins ? 10 : 16;
        c.beginPath();
        c.arc(px, py, r, 0, 7);
        c.fillStyle = this.iris;
        c.fill();
        c.beginPath();
        c.arc(px, py, r * 0.5, 0, 7);
        c.fillStyle = "#160b08";
        c.fill();
        c.beginPath();
        c.arc(px + 5, py - 6, 4, 0, 7);
        c.fillStyle = "#fff";
        c.fill();
        c.restore();
      }
      // kelopak atas
      c.strokeStyle = "#2a1510";
      c.lineWidth = 7;
      c.beginPath();
      c.ellipse(x, y, 29, Math.max(h, 2), 0, Math.PI * 1.05, Math.PI * 1.95);
      c.stroke();
      // alis
      c.strokeStyle = this.browColor;
      c.lineWidth = 9;
      c.beginPath();
      c.moveTo(x + s * 30, 70 - f.brow * 12);
      c.quadraticCurveTo(x, 62 - Math.abs(f.brow) * 2, x - s * 26, 72 + f.brow * 17);
      c.stroke();
    }

    const mx = 128;
    const my = 188;
    c.strokeStyle = "#3b120e";
    c.lineWidth = 7;
    c.beginPath();
    if (f.mouth === "flat") {
      c.moveTo(mx - 24, my);
      c.lineTo(mx + 24, my);
      c.stroke();
    } else if (f.mouth === "smile") {
      c.moveTo(mx - 34, my - 8);
      c.quadraticCurveTo(mx, my + 22, mx + 34, my - 8);
      c.stroke();
    } else if (f.mouth === "smirk") {
      c.moveTo(mx - 28, my + 4);
      c.quadraticCurveTo(mx + 10, my + 12, mx + 36, my - 14);
      c.stroke();
    } else if (f.mouth === "wavy") {
      for (let i = 0; i <= 40; i++) {
        const x = mx - 38 + i * 1.9;
        const y = my + Math.sin(i * 0.62) * 7;
        i ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.stroke();
    } else if (f.mouth === "grin") {
      c.moveTo(mx - 40, my - 14);
      c.quadraticCurveTo(mx, my - 6, mx + 40, my - 14);
      c.quadraticCurveTo(mx, my + 42, mx - 40, my - 14);
      c.fillStyle = "#fff";
      c.fill();
      c.stroke();
    } else {
      const w = f.mouth === "shout" ? 36 + f.open * 12 : f.mouth === "o" ? 17 : 27;
      const h = f.mouth === "shout" ? 20 + f.open * 28 : f.mouth === "o" ? 20 : 5 + f.open * 21;
      c.ellipse(mx, my + 3, w, h, 0, 0, 7);
      c.fillStyle = "#6d0f14";
      c.fill();
      c.save();
      c.clip();
      c.fillStyle = "#fff";
      c.fillRect(mx - 50, my + 3 - h, 100, Math.min(12, h * 0.45));
      c.fillStyle = "#ee6673";
      c.beginPath();
      c.ellipse(mx, my + 3 + h, w * 0.75, h * 0.55, 0, 0, 7);
      c.fill();
      c.restore();
      c.stroke();
    }

    if (f.sweat) {
      for (const [x, y] of [[20, 92], [234, 66]]) {
        c.fillStyle = "#bfe6ff";
        c.strokeStyle = "#3a78a8";
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(x, y - 24);
        c.bezierCurveTo(x + 20, y + 4, x + 12, y + 18, x, y + 18);
        c.bezierCurveTo(x - 12, y + 18, x - 20, y + 4, x, y - 24);
        c.fill();
        c.stroke();
      }
    }
    this.tex.needsUpdate = true;
  }

  setPose(p: Pose) {
    [p.armL, p.armR].forEach((a, i) => {
      const side = i === 0 ? 1 : -1;
      this.arms[i].s.rotation.set(a[0], 0, a[1] * side);
      this.arms[i].e.rotation.x = a[2];
    });
    [p.legL, p.legR].forEach((l, i) => {
      this.legs[i].s.rotation.x = l[0];
      this.legs[i].s.rotation.z = (i === 0 ? p.legLz : p.legRz) ?? 0;
      this.legs[i].e.rotation.x = l[1];
      this.legs[i].a.rotation.x = (i === 0 ? p.footL : p.footR) ?? 0;
    });
    this.torso.rotation.set(...p.torso);
    this.head.rotation.set(...p.head);
    this.hips.position.y = p.hipY;
  }

  setPuff(v: number) {
    this.cheeks.forEach((c) => {
      c.visible = v > 0.01;
      c.scale.set(v, v * 0.55, v * 0.16); // pipih menempel wajah, tidak menonjol
    });
  }
}
