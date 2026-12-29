import * as THREE from "three";
import { box, mat } from "@/anim/character";

/* ============================================================
 *  1000 VARIASI RAMBUT = 25 gaya × 40 warna
 *  Dibangun dari balok bersudut-bulat yang sama dengan model asli.
 *  Koordinat: origin kepala = leher; wajah menghadap +z.
 * ============================================================ */

export const HAIR_COLORS: { name: string; hex: string }[] = [
  { name: "Hitam Pekat", hex: "#16121a" },
  { name: "Hitam Kebiruan", hex: "#1b2133" },
  { name: "Cokelat Tua", hex: "#3a2015" },
  { name: "Cokelat Kopi", hex: "#4e2e1c" },
  { name: "Cokelat Karamel", hex: "#7a4a26" },
  { name: "Cokelat Muda", hex: "#9a6b3f" },
  { name: "Kastanye", hex: "#5a2e1a" },
  { name: "Merah Marun", hex: "#6e1824" },
  { name: "Merah Tembaga", hex: "#a8441f" },
  { name: "Jahe", hex: "#c46a2b" },
  { name: "Pirang Stroberi", hex: "#d9966a" },
  { name: "Pirang Madu", hex: "#d6a74a" },
  { name: "Pirang Emas", hex: "#f0b928" },
  { name: "Pirang Pasir", hex: "#e0c68a" },
  { name: "Pirang Platinum", hex: "#efe6c8" },
  { name: "Putih Salju", hex: "#f4f4f2" },
  { name: "Perak", hex: "#c3c8d0" },
  { name: "Abu-abu Uban", hex: "#8c8f96" },
  { name: "Abu Arang", hex: "#4b4e57" },
  { name: "Biru Navy", hex: "#1c2f6b" },
  { name: "Biru Laut", hex: "#2a6fd1" },
  { name: "Biru Langit", hex: "#6fb6f2" },
  { name: "Biru Neon", hex: "#1fa2ff" },
  { name: "Turquoise", hex: "#27c9c0" },
  { name: "Teal Gelap", hex: "#0f6b6b" },
  { name: "Hijau Zamrud", hex: "#118a55" },
  { name: "Hijau Mint", hex: "#7fe0b4" },
  { name: "Hijau Lime", hex: "#9be02a" },
  { name: "Hijau Hutan", hex: "#2e5a2a" },
  { name: "Kuning Lemon", hex: "#f6e23a" },
  { name: "Oranye Menyala", hex: "#ff7a1a" },
  { name: "Merah Menyala", hex: "#e0242e" },
  { name: "Magenta", hex: "#c21f86" },
  { name: "Pink Permen", hex: "#f7a1c8" },
  { name: "Pink Neon", hex: "#ff4fa3" },
  { name: "Lavender", hex: "#b8a2e8" },
  { name: "Ungu Royal", hex: "#6a2fb8" },
  { name: "Ungu Malam", hex: "#2a1a45" },
  { name: "Emas Metalik", hex: "#d4af37" },
  { name: "Perunggu", hex: "#8c5a2b" },
];

export const HAIR_STYLES = [
  "Cepak",
  "Belah Samping Rapi",
  "Jabrik Spike",
  "Poni Menyapu",
  "Model Mangkuk",
  "Mohawk",
  "Pompadour",
  "Afro Bulat",
  "Kuncir Dua",
  "Kuncir Kuda",
  "Cepol Atas",
  "Panjang Lurus",
  "Panjang Bergelombang",
  "Bob Sebahu",
  "Cepol Ganda",
  "Kepang Panjang",
  "Undercut",
  "Man Bun",
  "Gimbal Dread",
  "Pixie",
  "Keriting Pendek",
  "Wolf Cut",
  "Topknot Samurai",
  "Mullet",
  "Hime Poni Rata",
] as const;

export const HAIR_COUNT = HAIR_STYLES.length * HAIR_COLORS.length; // 1000

export interface HairVariant {
  index: number; // 0..999
  style: number;
  color: number;
  name: string;
}

export function hairAt(index: number): HairVariant {
  const i = ((index % HAIR_COUNT) + HAIR_COUNT) % HAIR_COUNT;
  const style = i % HAIR_STYLES.length;
  const color = Math.floor(i / HAIR_STYLES.length);
  return { index: i, style, color, name: `${HAIR_STYLES[style]} · ${HAIR_COLORS[color].name}` };
}

export const SKIN_TONES = [
  { name: "Gading", hex: "#f7d3b5" },
  { name: "Asli", hex: "#f2b98c" },
  { name: "Sawo Muda", hex: "#d9a070" },
  { name: "Sawo Matang", hex: "#b97a4c" },
  { name: "Cokelat", hex: "#8d5a36" },
  { name: "Cokelat Tua", hex: "#5e3a22" },
  { name: "Pucat Dingin", hex: "#f0d9cc" },
  { name: "Zombi Kehijauan", hex: "#9bb98a" },
];

export const EYE_COLORS = [
  { name: "Cokelat", hex: "#8a4524" },
  { name: "Hitam", hex: "#2a1a14" },
  { name: "Biru", hex: "#4a86c8" },
  { name: "Hijau", hex: "#3f9a5a" },
  { name: "Ungu", hex: "#9d86c9" },
  { name: "Emas", hex: "#d6a02a" },
  { name: "Merah", hex: "#c8323a" },
  { name: "Abu Perak", hex: "#9aa3ad" },
];

export const BODY_TYPES = [
  { name: "Dewasa", s: [1, 1] },
  { name: "Remaja", s: [0.92, 0.92] },
  { name: "Anak", s: [0.78, 0.78] },
  { name: "Jangkung", s: [0.95, 1.12] },
  { name: "Gempal", s: [1.15, 0.97] },
] as const;

export const HAIR_ACCESSORIES = ["Tanpa Aksesori", "Pita", "Bando", "Bandana", "Jepit Bunga", "Headphone", "Kacamata"] as const;

/* ---------------- pembantu ---------------- */
function put<T extends THREE.Object3D>(p: THREE.Object3D, o: T, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): T {
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  p.add(o);
  return o;
}
const B = (h: THREE.Group, w: number, hh: number, d: number, c: string, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, r = 0.08) =>
  put(h, box(w, hh, d, c, r), x, y, z, rx, ry, rz);
function C(h: THREE.Group, rad: number, len: number, c: string, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, seg = 5) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(rad, len, seg), mat(c, 0.4));
  m.castShadow = true;
  return put(h, m, x, y, z, rx, ry, rz);
}
function S(h: THREE.Group, r: number, c: string, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, detail = 1) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, detail), mat(c, 0.5));
  m.castShadow = true;
  m.scale.set(sx, sy, sz);
  return put(h, m, x, y, z);
}
const tint = (c: string, k: number) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();
const light = (c: string, k: number) => "#" + new THREE.Color(c).lerp(new THREE.Color("#ffffff"), k).getHexString();
const accentOf = (c: string) => {
  const hsl = { h: 0, s: 0, l: 0 };
  new THREE.Color(c).getHSL(hsl);
  return "#" + new THREE.Color().setHSL((hsl.h + 0.5) % 1, 0.75, 0.55).getHexString();
};

/** tempurung kepala dasar */
function cap(h: THREE.Group, c: string, top = 0.38, back = 0.9) {
  B(h, 1.42, top, 1.2, c, 0, 1.3, -0.04, 0, 0, 0, 0.18);
  B(h, 1.4, back, 0.3, c, 0, 0.82, -0.52, 0, 0, 0, 0.14);
  for (const s of [1, -1]) B(h, 0.14, 0.55, 0.72, c, s * 0.68, 1.02, -0.2);
}
/** tempurung tipis untuk gaya pendek */
function shortCap(h: THREE.Group, c: string, t = 0.22) {
  B(h, 1.38, t, 1.14, c, 0, 1.28, -0.02, 0, 0, 0, 0.1);
  B(h, 1.36, 0.62, 0.16, c, 0, 0.95, -0.52);
  for (const s of [1, -1]) B(h, 0.1, 0.42, 0.62, c, s * 0.67, 1.0, -0.15);
}
/** poni berupa kerucut di dahi */
function fringe(h: THREE.Group, c: string, n: number, len: number, tilt = 0, jitter = 0.07, tipColor?: string) {
  for (let i = 0; i < n; i++) {
    const x = -0.62 + (i / (n - 1)) * 1.24;
    const l = len + ((i * 7) % 3) * jitter;
    const m = C(h, 0.17, l, i % 2 && tipColor ? tipColor : c, x, 1.26 - l * 0.25, 0.56, 0, 0, Math.PI + tilt + (i % 2 ? 0.1 : -0.06));
    m.scale.z = 0.5;
  }
}
const tie = (h: THREE.Group, c: string, x: number, y: number, z: number, r = 0.14) => S(h, r, c, x, y, z, 1, 0.8, 1, 0);

/* ---------------- 25 gaya ---------------- */
type StyleFn = (h: THREE.Group, c: string, c2: string, ac: string) => void;

const STYLES: StyleFn[] = [
  // 0 Cepak
  (h, c) => {
    shortCap(h, c, 0.16);
    B(h, 1.1, 0.1, 0.1, c, 0, 1.2, 0.5);
  },
  // 1 Belah samping rapi
  (h, c) => {
    cap(h, c, 0.34, 0.8);
    B(h, 1.32, 0.2, 1.0, c, 0, 1.5, 0, 0, 0, 0.06);
    B(h, 0.95, 0.22, 0.28, c, -0.2, 1.2, 0.55, 0, 0, 0.12);
    B(h, 0.04, 0.02, 0.75, tint(c, 0.5), 0.36, 1.61, 0.02, 0, 0, 0, 0.01);
  },
  // 2 Jabrik
  (h, c, c2) => {
    cap(h, c);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 * 3.07;
      const r = 0.25 + (i % 4) * 0.13;
      const m = C(h, 0.19, 0.62 + (i % 3) * 0.14, i % 5 === 0 ? c2 : c, Math.cos(a) * r, 1.52 + (i % 2) * 0.05, Math.sin(a) * r * 0.8 - 0.1);
      m.rotation.set(Math.sin(a) * r * 1.3 - 0.2, 0, -Math.cos(a) * r * 1.5);
    }
    for (const [x, len, rz] of [[-0.55, 0.55, -0.35], [-0.3, 0.36, -0.2], [0.02, 0.3, 0.1], [0.34, 0.38, 0.25], [0.58, 0.55, 0.35]]) {
      C(h, 0.16, len, c, x, 1.3 - len / 3, 0.57, 0, 0, Math.PI + rz);
    }
  },
  // 3 Poni menyapu
  (h, c, c2) => {
    cap(h, c, 0.36, 0.9);
    B(h, 1.5, 0.2, 1.15, c, 0, 1.5, -0.05, 0, 0, 0.05, 0.1);
    B(h, 1.2, 0.26, 0.26, c, 0.1, 1.17, 0.58, 0, 0, -0.32);
    B(h, 0.6, 0.24, 0.24, c2, 0.5, 1.08, 0.6, 0, 0, -0.55);
    fringe(h, c, 6, 0.34, -0.45);
  },
  // 4 Mangkuk
  (h, c) => {
    cap(h, c, 0.4, 1.0);
    B(h, 1.44, 0.24, 0.22, c, 0, 1.13, 0.56);
    for (const s of [1, -1]) B(h, 0.16, 0.6, 0.95, c, s * 0.7, 0.92, -0.02);
  },
  // 5 Mohawk
  (h, c, c2) => {
    shortCap(h, tint(c, 0.55), 0.14);
    for (let i = 0; i < 9; i++) {
      const z = 0.48 - i * 0.12;
      const hh = 0.5 + Math.sin((i / 8) * Math.PI) * 0.5;
      B(h, 0.2, hh, 0.17, i % 3 === 0 ? c2 : c, 0, 1.28 + hh / 2, z, 0, 0, 0, 0.05);
    }
  },
  // 6 Pompadour
  (h, c) => {
    cap(h, c, 0.3, 0.8);
    B(h, 1.2, 0.6, 0.7, c, 0, 1.58, 0.28, -0.28, 0, 0, 0.2);
    B(h, 1.3, 0.3, 0.9, c, 0, 1.5, -0.2, 0, 0, 0, 0.15);
    for (const s of [1, -1]) B(h, 0.16, 0.7, 0.9, c, s * 0.69, 0.98, -0.06);
  },
  // 7 Afro
  (h, c) => {
    S(h, 1, c, 0, 1.45, -0.2, 1.15, 0.8, 1.0, 2);
    S(h, 0.55, c, 0, 0.85, -0.55, 1.3, 1.1, 0.5, 1);
    for (const s of [1, -1]) S(h, 0.35, c, s * 0.78, 1.0, -0.1, 0.6, 1.2, 1.2, 1);
  },
  // 8 Kuncir dua
  (h, c, _c2, ac) => {
    cap(h, c);
    fringe(h, c, 9, 0.34);
    for (const s of [1, -1]) {
      tie(h, ac, s * 0.86, 1.02, -0.05);
      B(h, 0.26, 0.95, 0.26, c, s * 0.9, 0.42, -0.08, 0, 0, s * 0.14, 0.12);
      C(h, 0.17, 0.4, c, s * 0.98, -0.2, -0.08, 0, 0, Math.PI - s * 0.14);
    }
  },
  // 9 Kuncir kuda
  (h, c, _c2, ac) => {
    cap(h, c);
    fringe(h, c, 8, 0.36, -0.1);
    tie(h, ac, 0, 1.18, -0.68);
    B(h, 0.34, 1.0, 0.3, c, 0, 0.62, -0.84, -0.18, 0, 0, 0.14);
    C(h, 0.2, 0.55, c, 0, -0.1, -0.95, 0, 0, Math.PI);
  },
  // 10 Cepol atas
  (h, c, _c2, ac) => {
    cap(h, c);
    fringe(h, c, 8, 0.34);
    S(h, 0.36, c, 0, 1.68, -0.12, 1, 0.9, 1, 1);
    B(h, 0.5, 0.08, 0.5, ac, 0, 1.52, -0.12, 0, 0, 0, 0.04);
  },
  // 11 Panjang lurus
  (h, c) => {
    cap(h, c);
    fringe(h, c, 9, 0.34);
    B(h, 1.5, 1.9, 0.32, c, 0, 0.28, -0.57, 0, 0, 0, 0.14);
    for (const s of [1, -1]) B(h, 0.22, 1.15, 0.36, c, s * 0.74, 0.6, 0.18, 0, 0, 0, 0.1);
  },
  // 12 Panjang bergelombang
  (h, c, c2) => {
    cap(h, c);
    fringe(h, c, 9, 0.32, 0.1);
    for (let i = 0; i < 7; i++) B(h, 1.5, 0.3, 0.34, i % 3 === 1 ? c2 : c, Math.sin(i * 1.3) * 0.09, 0.95 - i * 0.28, -0.57, 0, 0, Math.sin(i * 1.3) * 0.1, 0.12);
    for (const s of [1, -1]) {
      for (let i = 0; i < 4; i++) B(h, 0.24, 0.3, 0.34, c, s * (0.74 + Math.sin(i * 1.7) * 0.04), 0.95 - i * 0.27, 0.2, 0, 0, s * Math.sin(i * 1.7) * 0.25, 0.1);
    }
  },
  // 13 Bob
  (h, c) => {
    cap(h, c, 0.4, 1.0);
    fringe(h, c, 9, 0.34);
    B(h, 1.5, 1.05, 0.34, c, 0, 0.58, -0.56, 0, 0, 0, 0.14);
    for (const s of [1, -1]) B(h, 0.26, 0.85, 0.95, c, s * 0.72, 0.78, -0.05, 0, 0, s * -0.06, 0.12);
  },
  // 14 Cepol ganda
  (h, c, _c2, ac) => {
    cap(h, c);
    fringe(h, c, 9, 0.34);
    for (const s of [1, -1]) {
      S(h, 0.31, c, s * 0.58, 1.6, -0.08, 1, 1, 1, 1);
      B(h, 0.3, 0.07, 0.3, ac, s * 0.5, 1.4, -0.08, 0, 0, s * -0.4, 0.03);
    }
  },
  // 15 Kepang panjang
  (h, c, _c2, ac) => {
    cap(h, c);
    fringe(h, c, 8, 0.36, 0.08);
    B(h, 0.5, 0.5, 0.3, c, 0, 1.0, -0.6);
    for (let i = 0; i < 8; i++) B(h, 0.34, 0.28, 0.3, c, Math.sin(i * 1.6) * 0.06, 0.74 - i * 0.28, -0.68, 0, 0, i % 2 ? 0.35 : -0.35, 0.1);
    tie(h, ac, 0, -1.5, -0.68, 0.12);
  },
  // 16 Undercut
  (h, c) => {
    shortCap(h, tint(c, 0.6), 0.1);
    B(h, 1.0, 0.42, 1.12, c, 0, 1.46, 0, 0, 0, 0, 0.14);
    B(h, 0.9, 0.3, 0.46, c, 0.05, 1.5, 0.45, -0.3, 0, 0, 0.12);
    B(h, 1.0, 0.4, 0.3, c, 0, 1.28, -0.5, 0, 0, 0, 0.1);
  },
  // 17 Man bun
  (h, c, _c2, ac) => {
    shortCap(h, c, 0.3);
    B(h, 1.2, 0.18, 1.0, c, 0, 1.46, 0.0, 0.1, 0, 0, 0.08);
    S(h, 0.3, c, 0, 1.5, -0.7, 1, 1, 1, 1);
    B(h, 0.46, 0.07, 0.3, ac, 0, 1.36, -0.62, 0, 0, 0, 0.03);
  },
  // 18 Gimbal
  (h, c, c2) => {
    cap(h, c, 0.4, 0.5);
    fringe(h, c, 7, 0.4, 0, 0.12);
    for (let i = 0; i < 16; i++) {
      const a = Math.PI * 0.55 + (i / 15) * Math.PI * 1.9;
      const x = Math.sin(a) * 0.68;
      const z = Math.cos(a) * 0.55 - 0.05;
      if (z > 0.3 && Math.abs(x) < 0.5) continue;
      const len = 0.8 + (i % 4) * 0.28;
      B(h, 0.16, len, 0.16, i % 5 === 0 ? c2 : c, x * 1.05, 0.9 - len / 2 + 0.2, z - 0.04, 0, 0, 0, 0.07);
    }
  },
  // 19 Pixie
  (h, c, c2) => {
    shortCap(h, c, 0.3);
    B(h, 1.3, 0.2, 1.0, c, 0, 1.45, 0, 0, 0, 0.06, 0.1);
    fringe(h, c, 7, 0.32, -0.4);
    for (const s of [1, -1]) C(h, 0.12, 0.45, c2, s * 0.7, 0.72, 0.28, 0, 0, Math.PI);
  },
  // 20 Keriting pendek
  (h, c) => {
    cap(h, c, 0.28, 0.5);
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4;
      const r = 0.3 + (i % 5) * 0.12;
      const y = 1.42 + (i % 4) * 0.1 - (r > 0.7 ? 0.35 : 0);
      S(h, 0.22, c, Math.cos(a) * r, y, Math.sin(a) * r * 0.85 - 0.12, 1, 1, 1, 1);
    }
    for (let i = 0; i < 6; i++) S(h, 0.2, c, -0.55 + i * 0.22, 1.2, 0.5, 1, 0.9, 0.6, 1);
  },
  // 21 Wolf cut
  (h, c, c2) => {
    cap(h, c, 0.42, 0.9);
    fringe(h, c, 9, 0.38, 0.05, 0.1);
    for (let i = 0; i < 14; i++) {
      const a = Math.PI * 0.6 + (i / 13) * Math.PI * 1.8;
      const x = Math.sin(a) * 0.78;
      const z = Math.cos(a) * 0.6 - 0.05;
      if (z > 0.35) continue;
      C(h, 0.17, 0.8 + (i % 3) * 0.2, i % 4 === 0 ? c2 : c, x, 0.55, z - 0.02, Math.cos(a) * -0.2, 0, Math.sin(a) * -0.22 + Math.PI);
    }
    for (let i = 0; i < 6; i++) C(h, 0.16, 0.5 + (i % 2) * 0.2, c, -0.5 + i * 0.2, 1.6, -0.1 + (i % 3) * 0.2, 0.2, 0, (i - 2.5) * 0.15);
  },
  // 22 Topknot samurai
  (h, c, _c2, ac) => {
    shortCap(h, c, 0.16);
    tie(h, ac, 0, 1.45, -0.1, 0.12);
    B(h, 0.22, 0.5, 0.22, c, 0, 1.72, -0.16, 0.25, 0, 0, 0.1);
    C(h, 0.12, 0.3, c, 0, 2.03, -0.28, -0.7, 0, 0);
    B(h, 1.0, 0.1, 0.14, tint(c, 0.8), 0, 1.22, 0.5);
  },
  // 23 Mullet
  (h, c, c2) => {
    cap(h, c, 0.4, 0.8);
    B(h, 1.3, 0.2, 1.0, c, 0, 1.5, 0, 0, 0, 0, 0.08);
    fringe(h, c, 7, 0.34, 0.1);
    B(h, 1.0, 1.25, 0.26, c, 0, 0.38, -0.58, 0, 0, 0, 0.1);
    C(h, 0.4, 0.5, c2, 0, -0.45, -0.58, 0, 0, Math.PI);
  },
  // 24 Hime
  (h, c, _c2, ac) => {
    cap(h, c, 0.4, 0.9);
    B(h, 1.3, 0.24, 0.2, c, 0, 1.12, 0.57);
    B(h, 1.55, 2.0, 0.3, c, 0, 0.22, -0.58, 0, 0, 0, 0.12);
    for (const s of [1, -1]) {
      B(h, 0.22, 1.4, 0.2, c, s * 0.72, 0.5, 0.42, 0, 0, 0, 0.09);
      B(h, 0.2, 0.9, 0.7, c, s * 0.7, 1.0, 0.1);
    }
    B(h, 0.2, 0.08, 0.14, ac, 0.6, 1.32, 0.35, 0, 0, 0.3, 0.03);
  },
];

export function buildHair(head: THREE.Group, styleIdx: number, colorIdx: number) {
  const c = HAIR_COLORS[colorIdx].hex;
  const c2 = light(c, 0.3);
  const ac = accentOf(c);
  STYLES[styleIdx](head, c, c2, ac);
}

export function hairBrowColor(colorIdx: number) {
  return tint(HAIR_COLORS[colorIdx].hex, 0.6);
}

export function addAccessory(head: THREE.Group, key: number, colorIdx: number) {
  if (key <= 0) return;
  const ac = accentOf(HAIR_COLORS[colorIdx].hex);
  if (key === 1) {
    // pita besar
    B(head, 0.22, 0.2, 0.12, ac, 0.55, 1.5, 0.3, 0, 0, 0.6, 0.05);
    B(head, 0.22, 0.2, 0.12, ac, 0.9, 1.52, 0.3, 0, 0, -0.6, 0.05);
    S(head, 0.1, ac, 0.72, 1.5, 0.32, 1, 1, 1, 0);
  } else if (key === 2) {
    B(head, 1.5, 0.1, 1.26, "#f2f2f2", 0, 1.44, -0.04, 0, 0, 0, 0.05);
  } else if (key === 3) {
    B(head, 1.48, 0.2, 1.22, ac, 0, 1.17, -0.02, 0, 0, 0, 0.08);
    B(head, 0.22, 0.34, 0.1, ac, 0.3, 1.0, -0.7, 0, 0, 0.3, 0.04);
  } else if (key === 4) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      S(head, 0.07, "#fff6d6", 0.66 + Math.cos(a) * 0.1, 1.44 + Math.sin(a) * 0.1, 0.3, 1, 1, 1, 0);
    }
    S(head, 0.06, "#f2b21a", 0.66, 1.44, 0.34, 1, 1, 1, 0);
  } else if (key === 5) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.06, 8, 20, Math.PI), mat("#222", 0.5));
    put(head, m, 0, 0.85, -0.02, 0, 0, 0);
    for (const s of [1, -1]) B(head, 0.3, 0.44, 0.44, "#1f1f26", s * 0.74, 0.72, 0, 0, 0, 0, 0.12);
  } else if (key === 6) {
    for (const s of [1, -1]) {
      const m = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.03, 8, 20), mat("#18181c", 0.4));
      put(head, m, s * 0.23, 0.73, 0.575);
    }
    B(head, 0.1, 0.03, 0.03, "#18181c", 0, 0.76, 0.575, 0, 0, 0, 0.01);
  }
}
