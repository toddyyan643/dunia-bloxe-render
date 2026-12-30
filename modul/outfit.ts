import * as THREE from "three";
import { box, mat, type Character } from "../engine/app/src/anim/character";

/* ============================================================
 * KATALOG PAKAIAN BANYAK MODEL — DUNIA BLOXE
 * Terinspirasi sistem gaya animasi blocky populer (hoodie,
 * cardigan, sweater vest, seragam, toga, batik) secara original.
 * Bukan salinan persis tokoh/pakaian mana pun.
 *
 * Aturan user:
 * - Baju sehari-hari bercorak batik / style fashion:
 *   motif garis, kotak, bunga, batik, bintang.
 * - Seragam dinas dan seragam sekolah POLOS tanpa corak.
 *
 * 15 model, katalog terdaftar berkode B001.. :
 *   10 model harian x 8 warna x 5 motif      = 400
 *   blazer + jas x 6 warna x 2 motif halus   =  24
 *   toga wisuda x 6 warna selempang          =   6
 *   seragam sekolah x 4 jenjang (polos)      =   4
 *   seragam dinas x 5 warna instansi (polos) =   5
 *   total                                    = 439 style
 * Tiap style juga menentukan bawahan (celana/rok), sepatu,
 * dan aksesori secara deterministik dari kodenya.
 *
 * Pilih per karakter:
 *   const o = outfitByCode("B001");
 *   applyOutfit(char, o);
 * ============================================================ */

export type Motif = "garis" | "kotak" | "bunga" | "batik" | "bintang" | "polos";
export type OutfitKind =
  | "hoodie" | "kaos" | "kemeja" | "jaket-denim" | "cardigan" | "sweater-vest"
  | "blazer" | "jas" | "batik" | "gamis" | "baju-kerja" | "baju-pasar"
  | "seragam-sekolah" | "seragam-dinas" | "toga";

export interface OutfitModelDef {
  id: OutfitKind; name: string;
  group: "harian" | "formal" | "seragam" | "toga";
  patterned: boolean;      // false = wajib polos (seragam/toga)
  longSleeve: boolean;
  skirtOk: boolean;        // boleh dipasangkan rok
}
export const OUTFIT_MODELS: OutfitModelDef[] = [
  { id: "hoodie",          name: "Hoodie",          group: "harian",  patterned: true,  longSleeve: true,  skirtOk: true },
  { id: "kaos",            name: "Kaos",            group: "harian",  patterned: true,  longSleeve: false, skirtOk: true },
  { id: "kemeja",          name: "Kemeja",          group: "harian",  patterned: true,  longSleeve: true,  skirtOk: true },
  { id: "jaket-denim",     name: "Jaket Denim",     group: "harian",  patterned: true,  longSleeve: true,  skirtOk: true },
  { id: "cardigan",        name: "Cardigan",        group: "harian",  patterned: true,  longSleeve: true,  skirtOk: true },
  { id: "sweater-vest",    name: "Sweater Vest",    group: "harian",  patterned: true,  longSleeve: false, skirtOk: true },
  { id: "batik",           name: "Batik",           group: "harian",  patterned: true,  longSleeve: true,  skirtOk: true },
  { id: "gamis",           name: "Gamis",           group: "harian",  patterned: true,  longSleeve: true,  skirtOk: true },
  { id: "baju-kerja",      name: "Baju Kerja",      group: "harian",  patterned: true,  longSleeve: true,  skirtOk: false },
  { id: "baju-pasar",      name: "Baju Pasar",      group: "harian",  patterned: true,  longSleeve: false, skirtOk: true },
  { id: "blazer",          name: "Blazer",          group: "formal",  patterned: true,  longSleeve: true,  skirtOk: true },
  { id: "jas",             name: "Jas",             group: "formal",  patterned: true,  longSleeve: true,  skirtOk: false },
  { id: "toga",            name: "Toga Wisuda",     group: "toga",    patterned: false, longSleeve: true,  skirtOk: false },
  { id: "seragam-sekolah", name: "Seragam Sekolah", group: "seragam", patterned: false, longSleeve: false, skirtOk: true },
  { id: "seragam-dinas",   name: "Seragam Dinas",   group: "seragam", patterned: false, longSleeve: true,  skirtOk: false },
];

export const OUTFIT_COLORS = [
  { name: "Biru Royal", hex: "#2563d8" }, { name: "Merah Bata", hex: "#c93a32" },
  { name: "Hijau Daun", hex: "#1e9e5a" }, { name: "Kuning Kunyit", hex: "#f0b928" },
  { name: "Ungu Anggur", hex: "#6a2fb8" }, { name: "Oranye Senja", hex: "#ff7a1a" },
  { name: "Toska", hex: "#17a398" }, { name: "Pink Fanta", hex: "#e5488c" },
];
export const OUTFIT_MOTIFS: Motif[] = ["garis", "kotak", "bunga", "batik", "bintang"];
const FORMAL_COLORS = ["#23262e", "#2e3a52", "#4a4a52", "#5a3a2a", "#31473a", "#6e2434"];
const TOGA_SASH = ["#c9a227", "#2563d8", "#c93a32", "#1e9e5a", "#6a2fb8", "#e5488c"];
const SEKOLAH = [ // polos sesuai jenjang: [nama, atasan, bawahan]
  ["SD", "#f7f7f2", "#c93a32"], ["SMP", "#f7f7f2", "#2e3a6e"],
  ["SMA", "#f7f7f2", "#5a5e66"], ["Pramuka", "#a9825a", "#6e4f30"],
] as const;
const DINAS = [ // polos warna instansi
  ["Khaki Pemda", "#b39b6b"], ["Biru Dishub", "#2e4a7a"], ["Hijau Satpol", "#3f5a3a"],
  ["Abu ASN", "#6e7278"], ["Cokelat Pramuka Dinas", "#7a5a3a"],
] as const;
const BOTTOMS = ["#3a3f4a", "#2e3a52", "#5a4632", "#23262e", "#7a7f88", "#31473a"];
const SHOES = ["#17161a", "#f2f2f2", "#c93a32", "#2563d8", "#8a5a34"];
export const OUTFIT_ACCESSORIES = ["tanpa", "tas-selempang", "topi", "kacamata", "jam-tangan", "kalung"] as const;

export interface OutfitStyle {
  index: number; code: string; name: string;
  model: OutfitModelDef;
  color: string; colorName: string;
  motif: Motif;
  bottom: string; skirt: boolean;
  shoes: string; accessory: string;
}

function buildCatalog(): OutfitStyle[] {
  const out: OutfitStyle[] = [];
  const push = (model: OutfitModelDef, color: string, colorName: string, motif: Motif,
    bottom?: string, skirt?: boolean) => {
    const i = out.length;
    out.push({
      index: i, code: "B" + String(i + 1).padStart(3, "0"),
      name: `${model.name} ${colorName}${motif === "polos" ? " Polos" : " Motif " + motif}`,
      model, color, colorName, motif,
      bottom: bottom ?? BOTTOMS[i % BOTTOMS.length],
      skirt: skirt ?? (model.skirtOk && i % 3 === 2),
      shoes: SHOES[i % SHOES.length],
      accessory: OUTFIT_ACCESSORIES[i % OUTFIT_ACCESSORIES.length],
    });
  };
  for (const m of OUTFIT_MODELS.filter((x) => x.group === "harian"))
    for (const c of OUTFIT_COLORS)
      for (const motif of OUTFIT_MOTIFS)
        push(m, c.hex, c.name, m.id === "batik" ? "batik" : motif);
  for (const m of OUTFIT_MODELS.filter((x) => x.group === "formal"))
    for (const hex of FORMAL_COLORS)
      for (const motif of ["garis", "kotak"] as Motif[])
        push(m, hex, "Formal", motif);
  const toga = OUTFIT_MODELS.find((x) => x.id === "toga")!;
  for (const sash of TOGA_SASH) push(toga, "#1c1c22", "Hitam Selempang " + sash, "polos", "#23262e", false);
  const sekolah = OUTFIT_MODELS.find((x) => x.id === "seragam-sekolah")!;
  for (const [jenjang, atas, bawah] of SEKOLAH)
    push(sekolah, atas, jenjang, "polos", bawah, jenjang !== "Pramuka" && out.length % 2 === 0);
  const dinas = OUTFIT_MODELS.find((x) => x.id === "seragam-dinas")!;
  for (const [nama, hex] of DINAS) push(dinas, hex, nama, "polos", "#3a3f4a", false);
  return out;
}
export const OUTFIT_CATALOG: OutfitStyle[] = buildCatalog();
export const OUTFIT_COUNT = OUTFIT_CATALOG.length; // 439
export function outfitAt(index: number): OutfitStyle {
  return OUTFIT_CATALOG[((index % OUTFIT_COUNT) + OUTFIT_COUNT) % OUTFIT_COUNT];
}
export function outfitByCode(code: string): OutfitStyle {
  const n = parseInt(code.replace(/^B/i, ""), 10);
  return outfitAt(Number.isFinite(n) ? n - 1 : 0);
}
export function outfitsOfModel(id: OutfitKind): OutfitStyle[] {
  return OUTFIT_CATALOG.filter((o) => o.model.id === id);
}

/* ---------------- tekstur corak (canvas) ---------------- */
const texCache = new Map<string, THREE.CanvasTexture>();
const shade = (c: string, k: number) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();
const lighten = (c: string, k: number) => "#" + new THREE.Color(c).lerp(new THREE.Color("#ffffff"), k).getHexString();

export function motifTexture(base: string, motif: Motif): THREE.CanvasTexture {
  const key = base + motif;
  const hit = texCache.get(key); if (hit) return hit;
  const cv = document.createElement("canvas"); cv.width = cv.height = 256;
  const c = cv.getContext("2d")!;
  c.fillStyle = base; c.fillRect(0, 0, 256, 256);
  const dark = shade(base, 0.72), light = lighten(base, 0.45), cream = "#fff6e0";
  if (motif === "garis") {
    c.fillStyle = light;
    for (let x = 0; x < 256; x += 42) c.fillRect(x, 0, 13, 256);
    c.fillStyle = dark;
    for (let x = 21; x < 256; x += 42) c.fillRect(x, 0, 5, 256);
  } else if (motif === "kotak") {
    c.fillStyle = light;
    for (let i = 0; i < 256; i += 64) { c.fillRect(i, 0, 22, 256); c.fillRect(0, i, 256, 22); }
    c.fillStyle = dark;
    for (let i = 32; i < 256; i += 64) { c.fillRect(i, 0, 6, 256); c.fillRect(0, i, 256, 6); }
  } else if (motif === "bunga") {
    for (let gy = 0; gy < 4; gy++) for (let gx = 0; gx < 4; gx++) {
      const x = 32 + gx * 64 + (gy % 2) * 20, y = 32 + gy * 64;
      c.fillStyle = cream;
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        c.beginPath(); c.ellipse(x + Math.cos(a) * 13, y + Math.sin(a) * 13, 10, 7, a, 0, 7); c.fill();
      }
      c.fillStyle = "#f0b928"; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill();
      c.fillStyle = dark; c.beginPath(); c.ellipse(x + 22, y + 18, 11, 5, 0.7, 0, 7); c.fill();
    }
  } else if (motif === "batik") {
    // kawung/parang sederhana: lingkaran tumpang + titik + garis miring
    c.strokeStyle = cream; c.lineWidth = 5;
    for (let gy = -1; gy < 5; gy++) for (let gx = -1; gx < 5; gx++) {
      const x = gx * 64 + (gy % 2) * 32, y = gy * 64;
      for (const [dx, dy] of [[0, -20], [0, 20], [-20, 0], [20, 0]]) {
        c.beginPath(); c.ellipse(x + dx, y + dy, 17, 24, dx ? Math.PI / 2 : 0, 0, 7); c.stroke();
      }
      c.fillStyle = "#f0b928"; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill();
    }
    c.fillStyle = light;
    for (let i = 0; i < 256; i += 32) for (let j = 0; j < 256; j += 32) {
      c.beginPath(); c.arc(i + 16, j + 16, 3, 0, 7); c.fill();
    }
  } else if (motif === "bintang") {
    const star = (x: number, y: number, r: number, col: string) => {
      c.fillStyle = col; c.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r;
        const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
        i ? c.lineTo(px, py) : c.moveTo(px, py);
      }
      c.closePath(); c.fill();
    };
    for (let gy = 0; gy < 4; gy++) for (let gx = 0; gx < 4; gx++)
      star(32 + gx * 64 + (gy % 2) * 24, 32 + gy * 64, 17, (gx + gy) % 2 ? cream : "#f0b928");
    c.fillStyle = light;
    for (let i = 0; i < 40; i++) { c.beginPath(); c.arc((i * 67) % 256, (i * 113) % 256, 3, 0, 7); c.fill(); }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  texCache.set(key, tex);
  return tex;
}

function clothBox(w: number, h: number, d: number, style: OutfitStyle, r = 0.1) {
  const m = box(w, h, d, style.color, r);
  if (style.motif !== "polos") {
    m.material = new THREE.MeshStandardMaterial({
      map: motifTexture(style.color, style.motif), roughness: 0.72,
    });
  }
  return m;
}
function put<T extends THREE.Object3D>(p: THREE.Object3D, o: T, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): T {
  o.position.set(x, y, z); o.rotation.set(rx, ry, rz); p.add(o); return o;
}

/**
 * Pasang pakaian katalog ke Character yang sudah dibuat.
 * Overlay menutup torso/lengan/kaki bawaan; pose & fisika tidak berubah.
 */
export function applyOutfit(char: Character, style: OutfitStyle) {
  const m = style.model, col = style.color, dark = shade(col, 0.72), light = lighten(col, 0.35);
  const t = char.torso;
  const long = m.id === "gamis" || m.id === "toga";

  // badan utama bercorak (seragam/toga: polos)
  put(t, clothBox(1.3, long ? 1.9 : 1.3, 0.74, style, 0.15), 0, long ? 0.32 : 0.66, 0);
  // lengan: bahu + lengan atas (+ bawah bila lengan panjang)
  for (const arm of char.arms) {
    put(arm.s, clothBox(0.44, 0.56, 0.52, style, 0.15), 0, -0.14, 0);
    if (m.longSleeve) {
      put(arm.s, clothBox(0.35, 0.62, 0.4, style, 0.12), 0, -0.34, 0);
      put(arm.e, clothBox(0.33, 0.56, 0.38, style, 0.12), 0, -0.24, 0);
      put(arm.e, box(0.35, 0.12, 0.4, dark, 0.05), 0, -0.5, 0); // manset
    }
  }
  // bawahan: rok mengembang atau celana
  if (style.skirt && !long) {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.95, 0.95, 4), mat(style.bottom, 0.7));
    skirt.castShadow = true;
    put(char.hips, skirt, 0, -0.42, 0, 0, Math.PI / 4, 0);
  } else if (!long) {
    put(char.hips, box(1.1, 0.4, 0.68, style.bottom, 0.08), 0, 0.02, 0);
    for (const leg of char.legs) {
      put(leg.s, box(0.52, 0.8, 0.58, style.bottom, 0.08), 0, -0.36, 0);
      put(leg.e, box(0.51, 0.7, 0.56, style.bottom, 0.08), 0, -0.34, 0);
    }
  }
  // sepatu
  for (const leg of char.legs) put(leg.a, box(0.54, 0.22, 0.76, style.shoes, 0.07), 0, 0.01, 0.09);

  // detail per model
  if (m.id === "hoodie") {
    put(t, box(0.72, 0.34, 0.16, dark, 0.07), 0, 0.34, 0.36);           // kantong kanguru
    put(t, box(0.9, 0.3, 0.24, dark, 0.1), 0, 1.34, -0.3);              // hood di belakang
    for (const sd of [1, -1]) put(t, box(0.06, 0.4, 0.05, "#f7f7f2", 0.02), sd * 0.16, 1.05, 0.39, 0, 0, sd * 0.12);
  } else if (m.id === "kaos" || m.id === "baju-pasar") {
    put(t, box(0.56, 0.1, 0.05, light, 0.03), 0, 1.28, 0.38);           // kerah
    if (m.id === "baju-pasar") put(t, box(0.8, 0.62, 0.06, "#e8dcc4", 0.03), 0, 0.55, 0.39); // celemek
  } else if (m.id === "kemeja" || m.id === "batik" || m.id === "baju-kerja") {
    for (const sd of [1, -1]) put(t, box(0.3, 0.18, 0.06, light, 0.03), sd * 0.2, 1.26, 0.38, 0, 0, sd * 0.45);
    for (let i = 0; i < 4; i++) put(t, box(0.08, 0.08, 0.05, "#f7f7f2", 0.03), 0, 1.05 - i * 0.26, 0.39);
    put(t, box(0.3, 0.28, 0.04, dark, 0.02), 0.36, 0.86, 0.38);         // saku dada
    if (m.id === "baju-kerja") put(t, box(0.24, 0.14, 0.04, "#f7f7f2", 0.02), -0.36, 1.0, 0.39); // name tag
  } else if (m.id === "jaket-denim") {
    put(t, clothBox(0.62, 1.1, 0.06, { ...style, color: "#f7f7f2", motif: "polos" }, 0.02), 0, 0.68, 0.38); // kaos dalam
    for (const sd of [1, -1]) {
      put(t, box(0.3, 0.16, 0.06, dark, 0.03), sd * 0.24, 1.28, 0.39, 0, 0, sd * 0.4);
      put(t, box(0.26, 0.22, 0.04, dark, 0.02), sd * 0.44, 0.9, 0.38);
    }
    for (let i = 0; i < 4; i++) put(t, box(0.09, 0.09, 0.05, "#c9ccd4", 0.04), -0.34, 1.05 - i * 0.26, 0.4);
  } else if (m.id === "cardigan") {
    put(t, box(0.58, 1.14, 0.06, "#f7f2e8", 0.02), 0, 0.66, 0.38);      // inner
    for (let i = 0; i < 4; i++) put(t, box(0.09, 0.09, 0.05, dark, 0.04), 0.33, 1.05 - i * 0.26, 0.4);
  } else if (m.id === "sweater-vest") {
    put(t, box(0.5, 0.34, 0.06, "#f7f7f2", 0.02), 0, 1.14, 0.38, 0, 0, 0.0); // V-neck inner
    put(t, box(1.32, 0.14, 0.76, dark, 0.04), 0, 0.08, 0);              // rib bawah
  } else if (m.id === "blazer" || m.id === "jas") {
    put(t, box(0.56, 1.1, 0.06, "#f7f7f2", 0.02), 0, 0.68, 0.38);       // kemeja dalam
    for (const sd of [1, -1]) put(t, box(0.3, 0.62, 0.06, dark, 0.03), sd * 0.38, 0.98, 0.39, 0, 0, sd * 0.28); // lapel
    put(t, box(0.16, 0.72, 0.05, m.id === "jas" ? "#8e1d22" : "#2e3a6e", 0.02), 0, 0.92, 0.41); // dasi
    put(t, box(0.2, 0.1, 0.04, "#f0b928", 0.02), -0.44, 1.02, 0.4);     // pocket square
  } else if (m.id === "gamis") {
    put(t, box(1.34, 0.16, 0.78, dark, 0.04), 0, 0.62, 0);              // sabuk kain
    put(char.head, box(1.58, 0.62, 1.42, light, 0.2), 0, 1.24, -0.02);   // hijab atas
    put(t, box(0.9, 0.7, 0.08, light, 0.04), 0, 1.05, 0.36);            // hijab dada
  } else if (m.id === "toga") {
    const sash = style.colorName.replace("Hitam Selempang ", "");
    put(t, box(0.34, 1.7, 0.06, sash, 0.02), 0.18, 0.45, 0.4, 0, 0, 0.5); // selempang
    put(char.head, box(1.5, 0.09, 1.5, "#1c1c22", 0.02), 0, 1.52, 0);     // mortarboard
    put(char.head, box(0.06, 0.5, 0.06, sash, 0.02), 0.68, 1.28, 0.2);    // tali tassel
  } else if (m.id === "seragam-sekolah") {
    for (const sd of [1, -1]) put(t, box(0.28, 0.16, 0.06, "#f7f7f2", 0.03), sd * 0.2, 1.26, 0.38, 0, 0, sd * 0.45);
    put(t, box(0.14, 0.6, 0.05, style.bottom, 0.02), 0, 0.95, 0.4);      // dasi jenjang
    put(t, box(0.22, 0.16, 0.04, "#c9a227", 0.02), 0.38, 0.95, 0.39);    // badge
    put(t, box(0.9, 0.5, 0.3, "#2563d8", 0.1), 0, 0.75, -0.52);          // ransel
  } else if (m.id === "seragam-dinas") {
    for (const sd of [1, -1]) put(t, box(0.34, 0.1, 0.3, dark, 0.03), sd * 0.62, 1.32, 0); // epaulet
    put(t, box(0.3, 0.14, 0.04, "#f7f7f2", 0.02), -0.36, 1.0, 0.39);     // name tag
    put(t, box(0.2, 0.2, 0.04, "#c9a227", 0.02), 0.38, 1.0, 0.39);       // lencana
    put(t, box(1.32, 0.16, 0.76, "#2b2420", 0.03), 0, 0.1, 0);           // sabuk
    put(char.head, box(1.52, 0.3, 1.36, dark, 0.1), 0, 1.56, 0);        // topi dinas
    put(char.head, box(1.2, 0.07, 0.46, "#1c1c22", 0.02), 0, 1.44, 0.8); // visor
  }

  // aksesori fashion (bukan untuk seragam/toga)
  if (m.group === "harian" || m.group === "formal") {
    if (style.accessory === "tas-selempang") {
      put(t, box(0.14, 1.5, 0.05, "#5a4632", 0.02), 0, 0.72, 0.42, 0, 0, 0.62);
      put(t, box(0.62, 0.5, 0.24, "#8a5a34", 0.08), -0.52, 0.18, 0.3);
    } else if (style.accessory === "topi") {
      put(char.head, box(1.36, 0.3, 1.24, dark, 0.12), 0, 1.44, 0);
      put(char.head, box(1.05, 0.07, 0.5, dark, 0.02), 0, 1.32, 0.78);
    } else if (style.accessory === "kacamata") {
      for (const sd of [1, -1]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.035, 8, 24), mat("#23262e", 0.4));
        put(char.head, ring, sd * 0.3, 0.72, 0.58);
      }
      put(char.head, box(0.24, 0.05, 0.04, "#23262e", 0.01), 0, 0.76, 0.58);
    } else if (style.accessory === "jam-tangan") {
      put(char.arms[1].e, box(0.37, 0.16, 0.42, "#23262e", 0.05), 0, -0.52, 0);
      put(char.arms[1].e, box(0.2, 0.18, 0.05, "#c9ccd4", 0.02), 0, -0.52, 0.2);
    } else if (style.accessory === "kalung") {
      const chain = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 8, 28), mat("#c9a227", 0.35));
      put(t, chain, 0, 1.18, 0.34, 0.5, 0, 0);
    }
  }
  return char;
}
