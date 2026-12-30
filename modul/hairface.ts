import * as THREE from "three";
import { box, mat, type Face, type Mouth } from "../engine/app/src/anim/character";

/* ============================================================
 * KATALOG 200 GAYA RAMBUT + FACE RIG EKSPRESI HIDUP
 * DUNIA BLOXE — terinspirasi sistem gaya episode animasi blocky
 * populer (kepala blocky peach, rambut bervolume messy poni
 * jagged segitiga + side locks, mata oval besar pupil hitam
 * highlight, alis tebal, mulut ekspresif, pipi pink).
 * Bukan salinan persis tokoh mana pun.
 *
 * 200 style = 20 bentuk dasar x 5 warna x 2 aksesori.
 * Pilih per karakter:
 *   const s = hairStyleAt(0);            // H001 Messy Jagged Hitam
 *   new Character("ours", { skin: SKIN_PEACH,
 *     hair: (h) => buildHairStyle(h, s), brow: s.brow });
 *   const rig = new FaceRig(7);
 *   rig.setEmotion("surprise", 180);
 *   char.drawFace(rig.update(t, { gx: 0.4, gy: 0 }, talking));
 * ============================================================ */

export const SKIN_PEACH = "#f6c39a";

export interface HairColorDef { id: string; name: string; hex: string; brow: string }
export const HAIRFACE_COLORS: HairColorDef[] = [
  { id: "hitam",   name: "Hitam Pekat",  hex: "#17131c", brow: "#241a16" },
  { id: "cokelat", name: "Cokelat Tua",  hex: "#3d2317", brow: "#2e1a10" },
  { id: "tembaga", name: "Merah Tembaga",hex: "#a8441f", brow: "#5a2a16" },
  { id: "madu",    name: "Pirang Madu",  hex: "#d6a74a", brow: "#6e4a22" },
  { id: "navy",    name: "Biru Navy",    hex: "#22336e", brow: "#1a2440" },
];

export type FringeKind = "jagged" | "lurus" | "belah-tengah" | "belah-samping" | "sapu" | "tanpa";
export interface HairShapeDef {
  id: string; name: string;
  volume: number;      // tinggi tempurung atas
  fringe: FringeKind;
  fringeLen: number;
  sideLock: number;    // panjang side locks 0..1.6
  backLen: number;     // panjang belakang 0..2.1
  spikes: number;      // jumlah spike atas
  curl: number;        // 0 lurus .. 1 ikal (bola-bola)
  extra: "none" | "quiff" | "ponytail" | "twintail" | "bun" | "mohawk" | "afro" | "buzz";
}
export const HAIRFACE_SHAPES: HairShapeDef[] = [
  { id:"messy-jagged",  name:"Messy Jagged",   volume:.46, fringe:"jagged",       fringeLen:.52, sideLock:.85, backLen:.95, spikes:7,  curl:0,  extra:"none" },
  { id:"poni-lurus",    name:"Poni Lurus",     volume:.38, fringe:"lurus",        fringeLen:.34, sideLock:.6,  backLen:.9,  spikes:0,  curl:0,  extra:"none" },
  { id:"belah-tengah",  name:"Belah Tengah",   volume:.4,  fringe:"belah-tengah", fringeLen:.55, sideLock:.9,  backLen:1.1, spikes:0,  curl:0,  extra:"none" },
  { id:"belah-samping", name:"Belah Samping",  volume:.38, fringe:"belah-samping",fringeLen:.45, sideLock:.55, backLen:.85, spikes:0,  curl:0,  extra:"none" },
  { id:"quiff",         name:"Quiff Dewasa",   volume:.34, fringe:"sapu",         fringeLen:.3,  sideLock:.35, backLen:.7,  spikes:0,  curl:0,  extra:"quiff" },
  { id:"bob",           name:"Bob Sebahu",     volume:.42, fringe:"lurus",        fringeLen:.34, sideLock:1.0, backLen:1.05,spikes:0,  curl:0,  extra:"none" },
  { id:"panjang-lurus", name:"Panjang Lurus",  volume:.4,  fringe:"lurus",        fringeLen:.34, sideLock:1.25,backLen:1.95,spikes:0,  curl:0,  extra:"none" },
  { id:"panjang-ikal",  name:"Panjang Ikal",   volume:.44, fringe:"jagged",       fringeLen:.36, sideLock:1.3, backLen:1.85,spikes:0,  curl:1,  extra:"none" },
  { id:"spiky",         name:"Spiky Jabrik",   volume:.36, fringe:"jagged",       fringeLen:.5,  sideLock:.5,  backLen:.8,  spikes:20, curl:0,  extra:"none" },
  { id:"buzz",          name:"Buzz Cepak",     volume:.16, fringe:"tanpa",        fringeLen:0,   sideLock:.15, backLen:.45, spikes:0,  curl:0,  extra:"buzz" },
  { id:"ponytail",      name:"Ponytail",       volume:.4,  fringe:"jagged",       fringeLen:.38, sideLock:.7,  backLen:.8,  spikes:0,  curl:0,  extra:"ponytail" },
  { id:"twintail",      name:"Kuncir Dua",     volume:.42, fringe:"lurus",        fringeLen:.34, sideLock:.5,  backLen:.85, spikes:0,  curl:0,  extra:"twintail" },
  { id:"bun",           name:"Cepol Atas",     volume:.34, fringe:"belah-samping",fringeLen:.4,  sideLock:.35, backLen:.7,  spikes:0,  curl:0,  extra:"bun" },
  { id:"pixie",         name:"Pixie",          volume:.34, fringe:"sapu",         fringeLen:.36, sideLock:.45, backLen:.55, spikes:4,  curl:0,  extra:"none" },
  { id:"wolf",          name:"Wolf Cut",       volume:.46, fringe:"jagged",       fringeLen:.44, sideLock:1.05,backLen:1.3, spikes:6,  curl:.3, extra:"none" },
  { id:"hime",          name:"Hime Poni Rata", volume:.4,  fringe:"lurus",        fringeLen:.3,  sideLock:1.45,backLen:2.05,spikes:0,  curl:0,  extra:"none" },
  { id:"afro-kecil",    name:"Afro Kecil",     volume:.5,  fringe:"tanpa",        fringeLen:0,   sideLock:.7,  backLen:.9,  spikes:0,  curl:1,  extra:"afro" },
  { id:"mohawk-mini",   name:"Mohawk Mini",    volume:.2,  fringe:"tanpa",        fringeLen:0,   sideLock:.2,  backLen:.5,  spikes:0,  curl:0,  extra:"mohawk" },
  { id:"curtain",       name:"Curtain Tirai",  volume:.44, fringe:"belah-tengah", fringeLen:.62, sideLock:.95, backLen:1.0, spikes:0,  curl:.2, extra:"none" },
  { id:"mullet",        name:"Mullet",         volume:.42, fringe:"jagged",       fringeLen:.4,  sideLock:.45, backLen:1.45,spikes:5,  curl:0,  extra:"none" },
];

export const HAIRFACE_ACCESSORIES = ["Tanpa Aksesori", "Aksen Warna"] as const;

export interface HairStyle {
  index: number;        // 0..199
  code: string;         // "H001".."H200"
  name: string;         // "Messy Jagged · Hitam Pekat · Tanpa Aksesori"
  shape: HairShapeDef;
  color: HairColorDef;
  accessory: number;    // 0 | 1
  brow: string;
}
export const HAIRFACE_COUNT = HAIRFACE_SHAPES.length * HAIRFACE_COLORS.length * HAIRFACE_ACCESSORIES.length; // 200

export function hairStyleAt(index: number): HairStyle {
  const i = ((index % HAIRFACE_COUNT) + HAIRFACE_COUNT) % HAIRFACE_COUNT;
  const shape = HAIRFACE_SHAPES[i % HAIRFACE_SHAPES.length];
  const color = HAIRFACE_COLORS[Math.floor(i / HAIRFACE_SHAPES.length) % HAIRFACE_COLORS.length];
  const accessory = Math.floor(i / (HAIRFACE_SHAPES.length * HAIRFACE_COLORS.length));
  return {
    index: i,
    code: "H" + String(i + 1).padStart(3, "0"),
    name: `${shape.name} · ${color.name} · ${HAIRFACE_ACCESSORIES[accessory]}`,
    shape, color, accessory, brow: color.brow,
  };
}
export const HAIRFACE_CATALOG: HairStyle[] = Array.from({ length: HAIRFACE_COUNT }, (_, i) => hairStyleAt(i));
export function hairStyleByCode(code: string): HairStyle {
  const n = parseInt(code.replace(/^H/i, ""), 10);
  return hairStyleAt(Number.isFinite(n) ? n - 1 : 0);
}

/* ---------------- pembangun rambut terprogram ---------------- */
function put<T extends THREE.Object3D>(p: THREE.Object3D, o: T, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): T {
  o.position.set(x, y, z); o.rotation.set(rx, ry, rz); p.add(o); return o;
}
const B = (h: THREE.Group, w: number, hh: number, d: number, c: string, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, r = 0.08) =>
  put(h, box(w, hh, d, c, r), x, y, z, rx, ry, rz);
function cone(h: THREE.Group, rad: number, len: number, c: string, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 5), mat(c, 0.42));
  m.castShadow = true; return put(h, m, x, y, z, rx, ry, rz);
}
function ball(h: THREE.Group, r: number, c: string, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat(c, 0.5));
  m.castShadow = true; m.scale.set(sx, sy, sz); return put(h, m, x, y, z);
}
const shade = (c: string, k: number) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();
const lighten = (c: string, k: number) => "#" + new THREE.Color(c).lerp(new THREE.Color("#ffffff"), k).getHexString();
const accentOf = (c: string) => {
  const hsl = { h: 0, s: 0, l: 0 }; new THREE.Color(c).getHSL(hsl);
  return "#" + new THREE.Color().setHSL((hsl.h + 0.55) % 1, 0.8, 0.58).getHexString();
};

/** Bangun rambut satu style katalog ke grup kepala Character (origin leher, wajah +z). */
export function buildHairStyle(head: THREE.Group, style: HairStyle) {
  const s = style.shape, c = style.color.hex, c2 = lighten(c, 0.28), ac = accentOf(c), h = head;

  if (s.extra === "afro") {
    ball(h, 1, c, 0, 1.42, -0.18, 1.12, 0.78, 0.98);
    ball(h, 0.55, c, 0, 0.85, -0.52, 1.3, 1.05, 0.5);
    for (const sd of [1, -1]) ball(h, 0.34, c, sd * 0.76, 1.0, -0.08, 0.6, 1.15, 1.15);
  } else {
    // tempurung bervolume + belakang + sisi
    B(h, 1.44, s.volume, 1.22, c, 0, 1.3, -0.04, 0, 0, 0, 0.18);
    B(h, 1.42, Math.max(0.3, s.backLen), 0.3, c, 0, 1.28 - s.backLen / 2, -0.54, 0, 0, 0, 0.14);
    for (const sd of [1, -1]) B(h, 0.15, 0.55, 0.74, c, sd * 0.69, 1.02, -0.2);
    // tekstur atas: balok miring acak deterministik (messy)
    // sanggul: atas licin rapi, tanpa tekstur messy berdiri
    if (s.extra !== "buzz" && s.extra !== "bun") for (let i = 0; i < 8; i++) {
      const x = -0.52 + i * 0.15;
      B(h, 0.2, 0.15, 0.92, i % 3 === 0 ? c2 : c, x, 1.3 + s.volume / 2 + 0.04 - Math.abs(i - 3.5) * 0.018, -0.06, 0, (i % 2 ? 0.22 : -0.14), (i % 3 - 1) * 0.1, 0.07);
    }
  }

  // poni
  const fl = s.fringeLen;
  if (s.fringe === "jagged") {
    const n = 7;
    for (let i = 0; i < n; i++) {
      const x = -0.6 + (i / (n - 1)) * 1.2;
      const len = fl * (0.72 + ((i * 37) % 4) * 0.16); // segitiga tak rata
      const m = cone(h, 0.185, len, i % 4 === 2 ? c2 : c, x, 1.28 - len * 0.28, 0.57, 0, 0, Math.PI + (i % 2 ? 0.16 : -0.14));
      m.scale.z = 0.48;
    }
  } else if (s.fringe === "lurus") {
    B(h, 1.34, fl * 0.72, 0.2, c, 0, 1.3 - fl * 0.3, 0.57, 0, 0, 0, 0.06);
    for (let i = 0; i < 6; i++) { const m = cone(h, 0.13, fl * 0.5, c, -0.55 + i * 0.22, 1.3 - fl * 0.72, 0.58, 0, 0, Math.PI); m.scale.z = 0.45; }
  } else if (s.fringe === "belah-tengah") {
    for (const sd of [1, -1]) {
      B(h, 0.66, 0.24, 0.24, c, sd * 0.36, 1.24, 0.56, 0, 0, sd * -0.38, 0.08);
      const m = cone(h, 0.17, fl, c, sd * 0.62, 1.28 - fl * 0.3, 0.54, 0, 0, Math.PI + sd * 0.3); m.scale.z = 0.5;
    }
  } else if (s.fringe === "belah-samping") {
    B(h, 1.15, 0.26, 0.26, c, -0.12, 1.22, 0.57, 0, 0, 0.16, 0.08);
    B(h, 0.04, 0.03, 0.8, shade(c, 0.45), 0.38, 1.3 + s.volume / 2 + 0.1, 0, 0, 0, 0, 0.01);
    for (let i = 0; i < 5; i++) { const m = cone(h, 0.14, fl * 0.7, c, -0.55 + i * 0.24, 1.24 - fl * 0.35, 0.58, 0, 0, Math.PI - 0.25); m.scale.z = 0.48; }
  } else if (s.fringe === "sapu") {
    B(h, 1.24, 0.26, 0.26, c, 0.08, 1.2, 0.58, 0, 0, -0.3, 0.08);
    for (let i = 0; i < 6; i++) { const m = cone(h, 0.14, fl * 0.8, i % 3 === 1 ? c2 : c, -0.5 + i * 0.22, 1.26 - fl * 0.4, 0.58, 0, 0, Math.PI - 0.45); m.scale.z = 0.48; }
  }

  // side locks (juntai samping wajah)
  if (s.sideLock > 0.2) for (const sd of [1, -1]) {
    if (s.curl > 0.6) {
      const n = Math.round(s.sideLock * 4);
      for (let i = 0; i < n; i++) ball(h, 0.2, i % 3 === 1 ? c2 : c, sd * (0.72 + Math.sin(i * 1.8) * 0.04), 1.02 - i * 0.27, 0.3, 0.85, 1, 0.85);
    } else {
      B(h, 0.2, s.sideLock, 0.34, c, sd * 0.72, 1.12 - s.sideLock / 2, 0.28, 0, 0, sd * 0.04, 0.09);
      const m = cone(h, 0.14, 0.34, c, sd * 0.74, 1.1 - s.sideLock, 0.28, 0, 0, Math.PI); m.scale.z = 0.7;
    }
  }
  // ikal belakang
  if (s.curl > 0.6 && s.extra !== "afro") {
    const rows = Math.round(s.backLen * 3.4);
    for (let i = 0; i < rows; i++) for (let j = 0; j < 4; j++)
      ball(h, 0.23, (i + j) % 4 === 1 ? c2 : c, -0.5 + j * 0.34 + Math.sin(i * 1.6 + j) * 0.05, 1.05 - i * 0.28, -0.6, 1, 1, 0.7);
  }
  // spikes atas
  for (let i = 0; i < s.spikes; i++) {
    const a = (i / Math.max(1, s.spikes)) * Math.PI * 2 * 2.7;
    const r = 0.22 + (i % 4) * 0.13;
    const m = cone(h, 0.17, 0.5 + (i % 3) * 0.15, i % 5 === 0 ? c2 : c,
      Math.cos(a) * r, 1.5 + s.volume * 0.3, Math.sin(a) * r * 0.8 - 0.1);
    m.rotation.set(Math.sin(a) * r * 1.25 - 0.18, 0, -Math.cos(a) * r * 1.45);
  }
  // ekstra bentuk
  if (s.extra === "quiff") {
    B(h, 1.14, 0.55, 0.66, c, 0, 1.62, 0.3, -0.3, 0, 0, 0.2);
    B(h, 1.26, 0.28, 0.9, c, 0, 1.52, -0.22, 0, 0, 0, 0.14);
  } else if (s.extra === "ponytail") {
    ball(h, 0.15, ac, 0, 1.22, -0.7, 1, 0.8, 1);
    B(h, 0.34, 1.05, 0.3, c, 0, 0.64, -0.86, -0.16, 0, 0, 0.14);
    cone(h, 0.2, 0.55, c, 0, -0.08, -0.96, 0, 0, Math.PI);
  } else if (s.extra === "twintail") {
    for (const sd of [1, -1]) {
      ball(h, 0.15, ac, sd * 0.88, 1.04, -0.05, 1, 0.8, 1);
      B(h, 0.27, 1.0, 0.27, c, sd * 0.92, 0.44, -0.08, 0, 0, sd * 0.13, 0.12);
      cone(h, 0.17, 0.42, c, sd * 1.0, -0.2, -0.08, 0, 0, Math.PI - sd * 0.13);
    }
  } else if (s.extra === "bun") {
    ball(h, 0.37, c, 0, 1.72, -0.14, 1, 0.92, 1);
    B(h, 0.52, 0.09, 0.52, ac, 0, 1.55, -0.14, 0, 0, 0, 0.04);
  } else if (s.extra === "mohawk") {
    for (let i = 0; i < 8; i++) {
      const hh = 0.42 + Math.sin((i / 7) * Math.PI) * 0.42;
      B(h, 0.2, hh, 0.17, i % 3 === 0 ? c2 : c, 0, 1.3 + hh / 2, 0.46 - i * 0.13, 0, 0, 0, 0.05);
    }
  }

  // aksesori aksen: pita / bando / jepit, bergantian deterministik per bentuk
  if (style.accessory === 1) {
    const kind = style.index % 3;
    if (kind === 0) { // pita samping
      B(h, 0.24, 0.2, 0.12, ac, 0.52, 1.52, 0.32, 0, 0, 0.6, 0.05);
      B(h, 0.24, 0.2, 0.12, ac, 0.88, 1.54, 0.32, 0, 0, -0.6, 0.05);
      ball(h, 0.1, ac, 0.7, 1.52, 0.34);
    } else if (kind === 1) { // bando
      B(h, 1.5, 0.11, 1.28, ac, 0, 1.46, -0.04, 0, 0, 0, 0.05);
    } else { // jepit bintang/bunga
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ball(h, 0.075, ac, -0.64 + Math.cos(a) * 0.11, 1.4 + Math.sin(a) * 0.11, 0.42);
      }
      ball(h, 0.065, "#fff3c4", -0.64, 1.4, 0.46);
    }
  }
}

/* ---------------- face rig ekspresi hidup ---------------- */
export type Emotion = "neutral" | "happy" | "talk" | "surprise" | "angry" | "nervous" | "sad";
interface Preset { mouth: Mouth; open: number; brow: number; lid: number; cheek: number; sweat: boolean; veins: boolean }
export const EMOTION_PRESETS: Record<Emotion, Preset> = {
  neutral:  { mouth: "flat",  open: 0,    brow: 0,    lid: 1,    cheek: 0.25, sweat: false, veins: false },
  happy:    { mouth: "grin",  open: 0.55, brow: -0.25,lid: 0.82, cheek: 1,    sweat: false, veins: false },
  talk:     { mouth: "talk",  open: 0.5,  brow: -0.1, lid: 1,    cheek: 0.45, sweat: false, veins: false },
  surprise: { mouth: "o",     open: 0.8,  brow: -0.85,lid: 1.18, cheek: 0.35, sweat: false, veins: false },
  angry:    { mouth: "shout", open: 0.65, brow: 1,    lid: 0.78, cheek: 0.15, sweat: false, veins: true },
  nervous:  { mouth: "wavy",  open: 0.2,  brow: -0.7, lid: 0.92, cheek: 0.55, sweat: true,  veins: false },
  sad:      { mouth: "wavy",  open: 0.08, brow: -0.55,lid: 0.62, cheek: 0.2,  sweat: false, veins: false },
};

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };

export class FaceRig {
  private from: Preset = { ...EMOTION_PRESETS.neutral };
  private to: Preset = { ...EMOTION_PRESETS.neutral };
  private blendStart = -10; private blendDur = 0.18;
  private cur: Preset = { ...EMOTION_PRESETS.neutral };
  private rngState: number;
  private nextBlink: number; private blinkStart = -10;
  private gx = 0; private gy = 0; private lastT = 0;
  cheek = 0.25;

  constructor(seed = 1) {
    this.rngState = (seed * 2654435761) >>> 0 || 1;
    this.nextBlink = 1 + this.rand() * 2; // kedip pertama 1..3 dtk
  }
  private rand() { // mulberry32 deterministik per karakter
    this.rngState = (this.rngState + 0x6d2b79f5) >>> 0;
    let z = this.rngState;
    z = Math.imul(z ^ (z >>> 15), z | 1); z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  }
  /** Ganti emosi dengan blend 120..250 ms. */
  setEmotion(e: Emotion, blendMs = 180, t = this.lastT) {
    this.from = { ...this.cur };
    this.to = { ...EMOTION_PRESETS[e] };
    this.blendDur = Math.max(0.12, Math.min(0.25, blendMs / 1000));
    this.blendStart = t;
  }
  /**
   * t = detik; gaze = arah pupil ke lawan bicara (-1..1);
   * talking = sedang bicara (mulut membuka-menutup mengikuti irama).
   * Kembalikan Face siap char.drawFace(); cheek untuk char.setPuff(cheek*0.5).
   */
  update(t: number, gaze: { gx: number; gy: number } = { gx: 0, gy: 0 }, talking = false): Face {
    const dt = Math.max(0, Math.min(0.1, t - this.lastT)); this.lastT = t;
    const k = smooth((t - this.blendStart) / this.blendDur);
    const L = (a: number, b: number) => a + (b - a) * k;
    this.cur = {
      mouth: k < 0.5 ? this.from.mouth : this.to.mouth,
      open: L(this.from.open, this.to.open), brow: L(this.from.brow, this.to.brow),
      lid: L(this.from.lid, this.to.lid), cheek: L(this.from.cheek, this.to.cheek),
      sweat: k < 0.5 ? this.from.sweat : this.to.sweat,
      veins: k < 0.5 ? this.from.veins : this.to.veins,
    };
    // blink: jeda acak 2,4..4,5 dtk, kelopak menutup ~140 ms
    if (t >= this.nextBlink) { this.blinkStart = t; this.nextBlink = t + 2.4 + this.rand() * 2.1; }
    const bp = (t - this.blinkStart) / 0.14;
    const blinkLid = bp >= 0 && bp <= 1 ? Math.abs(bp * 2 - 1) : 1;
    // pupil mengikuti lawan bicara, halus + saccade kecil
    const ease = 1 - Math.exp(-dt * 10);
    this.gx += (Math.max(-1, Math.min(1, gaze.gx)) - this.gx) * ease;
    this.gy += (Math.max(-1, Math.min(1, gaze.gy)) - this.gy) * ease;
    const open = talking
      ? 0.25 + 0.55 * Math.abs(Math.sin(t * 11) * 0.7 + Math.sin(t * 23.7) * 0.3)
      : this.cur.open;
    this.cheek = this.cur.cheek;
    return {
      mouth: talking && this.cur.mouth !== "shout" ? "talk" : this.cur.mouth,
      open, brow: this.cur.brow,
      lid: Math.max(0.02, this.cur.lid * blinkLid),
      gx: this.gx + Math.sin(t * 1.7) * 0.03, gy: this.gy,
      sweat: this.cur.sweat, veins: this.cur.veins,
    };
  }
}
