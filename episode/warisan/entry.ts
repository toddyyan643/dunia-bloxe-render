import * as THREE from "three";
import { Character, box, mat, type Pose } from "../../engine/app/src/anim/character";
import { PhysicsWorld, type Body, type StaticCollider } from "../../modul/physics";
import { newWalkState, updateWalk, type WalkState } from "../../modul/walk";
import { buildHairStyle, hairStyleByCode, SKIN_PEACH } from "../../modul/hairface";
import { applyOutfit, outfitByCode } from "../../modul/outfit";
import { ExpressionRig, type Emotion2 } from "../../modul/expression";
import { livingMotion, blendPoseOvershoot, springStep, reactionDelay } from "../../modul/motion";

/* ============================================================
 * DIA MEROBEK SURAT WARISAN 10 MILIAR DI DEPAN NOTARIS!
 * Episode Three.js DUNIA BLOXE 75 detik, pola contoh/meja.
 * Tokoh BARU (nama/rambut/model baju beda episode sebelumnya):
 *   Dimas     H001 Messy Jagged hitam, B152 Jaket Denim Toska kotak
 *   Sari      H066 Bob Sebahu pirang madu, B238 Sweater Vest Pink bunga
 *   Pak Broto H004 Belah Samping hitam rapi, B269 Batik Oranye Senja
 *   Paman     H060 Mullet merah tembaga, B025 Hoodie Ungu bintang (jahat)
 *   Polisi    H010 Buzz Cepak hitam, B436 Seragam Dinas Biru polos + topi
 * Hook detik pertama: close-up Dimas merobek surat warisan jadi dua.
 * Motion lentur bang-motion: livingMotion()+blendPoseOvershoot()
 * (mata duluan, pegas, tangan melengkung, reaksi bertahap).
 * Latar: kantor notaris -> warung (laptop hacker) -> teras rumah
 * Pak Broto + papan tanah wakaf -> jalan kampung (paman kabur,
 * ditangkap polisi, tidak dimaafkan). Latar putih terang.
 * ============================================================ */

const W = 720, H = 1280, DUR = 75;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setSize(720, 1280); renderer.setPixelRatio(1);
const MAX_ANISO = renderer.capabilities.getMaxAnisotropy();
const scene = new THREE.Scene();
scene.background = new THREE.Color("#f4f8fb");
scene.fog = new THREE.Fog("#f4f8fb", 90, 240);
scene.add(new THREE.HemisphereLight("#ffffff", "#dfe8ee", 2.0));
const sun = new THREE.DirectionalLight("#ffffff", 2.1); sun.position.set(-18, 20, 16); scene.add(sun);
const camera = new THREE.PerspectiveCamera(64, 9 / 16, 0.1, 300);
const fill = new THREE.DirectionalLight("#ffffff", 0.9); fill.position.set(1, 2, 3);
camera.add(fill, fill.target); fill.target.position.set(0, 0, -5); scene.add(camera);
const put = <T extends THREE.Object3D>(p: THREE.Object3D, o: T, x = 0, y = 0, z = 0): T => { o.position.set(x, y, z); p.add(o); return o; };
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const seg = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const lerp = THREE.MathUtils.lerp;
const faceTo = (x: number, z: number, tx: number, tz: number) => Math.atan2(tx - x, tz - z);
function flatBox(w: number, h: number, d: number, color: string, x: number, y: number, z: number) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); mesh.position.set(x, y, z); scene.add(mesh); return mesh;
}
function signBoard(text: string, w: number, bg = "#b3262e", fg = "#ffffff") {
  const sc = document.createElement("canvas"); sc.width = 1024; sc.height = 192;
  const c = sc.getContext("2d")!; c.fillStyle = bg; c.fillRect(0, 0, 1024, 192);
  c.fillStyle = fg; c.font = `900 ${text.length > 14 ? 76 : 104}px Arial`; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(text, 512, 100);
  const tex = new THREE.CanvasTexture(sc); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = MAX_ANISO;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.1875), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
}

// ---------- dialog persis + timing dari audio final ----------
const LINES: [string, string][] = [
  ["Narator", "Di depan notaris, Dimas merobek surat warisan sepuluh miliar!"],
  ["Dimas", "Surat ini palsu, tanda tangan ayah dipalsukan!"],
  ["Sari", "Dimas, kenapa kamu berani merobeknya?"],
  ["Pak Broto", "Heh, siapa yang berani memalsukan wasiatku?"],
  ["Dimas", "Paman yang memalsukan, Pak, saya melacaknya pakai laptop."],
  ["Narator", "Ternyata tanah itu sudah diwakafkan untuk warga."],
  ["Sari", "Saya merekam pengakuan paman semalam."],
  ["Pak Broto", "Nak, dulu Bapak galak, sekarang Bapak yang melindungimu."],
  ["Dimas", "Pak, izinkan saya menjaga tanah wakaf ini."],
  ["Sari", "Suratnya dirobek, tapi amanahnya dijaga."],
  ["Pak Broto", "Jaga bersama, biar warga tahu kalian pulang."],
  ["Sari", "Paman kabur membawa surat palsu itu!"],
  ["Dimas", "Polisi sudah menunggu di ujung jalan."],
  ["Pak Broto", "Tangkap dia, biar dia bertanggung jawab."],
  ["Narator", "Pemalsu ditangkap, amanah asli dijaga."],
  ["Dimas", "Kalau kalian suka animasi seperti ini, jangan lupa like, comment, dan share ya. Terima kasih."],
];
const STARTS = [0.3, 5.781, 9.939, 13.995, 18.712, 23.804, 28.174, 32.581, 37.977, 42.358, 47.063, 52.076, 55.746, 59.266, 63.188, 67.536];
const DURS = [4.631, 3.358, 3.106, 3.817, 3.792, 3.52, 3.107, 4.396, 3.431, 3.705, 3.713, 2.92, 2.72, 2.972, 3.298, 6.314];
const SPEAKER = ["dimas", "dimas", "sari", "broto", "dimas", "dimas", "sari", "broto", "dimas", "sari", "broto", "sari", "dimas", "broto", "dimas", "dimas"];
const TALKING = [false, true, true, true, true, false, true, true, true, true, true, true, true, true, false, true];
const BIG = ["SURAT 10 MILIAR DIROBEK!", "SURAT INI PALSU!", "KENAPA DIROBEK?!", "SIAPA MEMALSUKAN?!", "KULACAK PAKAI LAPTOP!", "TANAH SUDAH DIWAKAFKAN!", "PENGAKUANNYA TEREKAM!", "BAPAK MELINDUNGIMU!", "IZINKAN SAYA MENJAGA!", "AMANAHNYA DIJAGA!", "JAGA BERSAMA!", "PAMAN KABUR!", "POLISI MENUNGGU!", "TANGKAP DIA!", "PEMALSU DITANGKAP!", "LIKE, COMMENT, SHARE!"];
const EMO: Record<string, Emotion2>[] = [
  { dimas: "strict", sari: "surprise", broto: "surprise", paman: "smug", polisi: "strict" },
  { dimas: "angry", sari: "surprise", broto: "strict", paman: "nervous", polisi: "strict" },
  { dimas: "strict", sari: "surprise", broto: "strict", paman: "smug", polisi: "strict" },
  { dimas: "neutral", sari: "nervous", broto: "angry", paman: "nervous", polisi: "strict" },
  { dimas: "strict", sari: "neutral", broto: "strict", paman: "nervous", polisi: "strict" },
  { dimas: "strict", sari: "surprise", broto: "surprise", paman: "nervous", polisi: "strict" },
  { dimas: "strict", sari: "strict", broto: "strict", paman: "angry", polisi: "strict" },
  { dimas: "surprise", sari: "love", broto: "grief", paman: "angry", polisi: "strict" },
  { dimas: "strict", sari: "love", broto: "happy", paman: "angry", polisi: "strict" },
  { dimas: "happy", sari: "love", broto: "happy", paman: "angry", polisi: "strict" },
  { dimas: "happy", sari: "happy", broto: "laugh", paman: "angry", polisi: "strict" },
  { dimas: "angry", sari: "surprise", broto: "angry", paman: "nervous", polisi: "strict" },
  { dimas: "strict", sari: "strict", broto: "strict", paman: "nervous", polisi: "strict" },
  { dimas: "strict", sari: "strict", broto: "angry", paman: "cry", polisi: "strict" },
  { dimas: "happy", sari: "happy", broto: "happy", paman: "cry", polisi: "strict" },
  { dimas: "happy", sari: "happy", broto: "happy", paman: "cry", polisi: "strict" },
];

// ---------- dunia dasar: tanah, jalan terhubung, bukit, pohon ----------
const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), mat("#b9d6ab", 0.95));
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; scene.add(ground);
flatBox(190, 0.04, 5.5, "#6a7078", 4, 0.0, 9.5);
for (let x = -84; x < 92; x += 5) flatBox(1.6, 0.02, 0.2, "#ffd23a", x, 0.03, 9.5);
flatBox(190, 0.05, 1.7, "#e9e4d8", 4, 0.02, 6.2);
flatBox(5.5, 0.04, 60, "#6a7078", -40, 0.0, -6); flatBox(5.5, 0.04, 60, "#6a7078", 48, 0.0, -6);
function hill(x: number, z: number, r: number, h: number, color: string, snow = false) {
  const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mat(color, 0.95));
  m.position.y = h / 2; g.add(m);
  if (snow) { const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.34, h * 0.34, 7), mat("#ffffff", 0.9)); cap.position.y = h * 0.83; g.add(cap); }
  for (let i = 0; i < 4; i++) {
    const a = i * 1.4 + x, rr = r * (0.45 + (i % 3) * 0.16);
    put(g, box(3.4, 2.6, 3, i % 2 ? "#f4f8fb" : "#e6eef4"), Math.cos(a) * rr, h * (1 - rr / r) * 0.82, Math.sin(a) * rr * 0.55 + r * 0.28);
  }
  g.position.set(x, 0, z); scene.add(g);
}
hill(-52, -84, 30, 30, "#8fbc8a"); hill(58, -88, 32, 34, "#84b184"); hill(2, -124, 48, 56, "#a8bfd4", true);
function tree(s: number) {
  const g = new THREE.Group(); put(g, box(0.42, 2.8, 0.42, "#6b4a33"), 0, 1.4, 0);
  const gr = ["#4f8f3a", "#5da443", "#3f7c33"];
  for (let i = 0; i < 13; i++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 0), mat(gr[i % 3], 0.9));
    put(g, m, Math.sin(i * 2.4) * 1.1 * ((i % 4) / 3), 3 + (i % 5) * 0.36, Math.cos(i * 2.4) * ((i % 3) / 2));
  }
  g.scale.setScalar(s); return g;
}
for (const [x, z, s] of [[-33, 2, 1.25], [-6.5, -2.9, 1.0], [7.8, -2.7, 1.1], [20.5, -3.1, 1.15], [40, 1, 1.25], [-27, -16, 1.2]] as const)
  put(scene, tree(s), x, 0, z);
for (const lx of [-26, -10, 5, 20, 36]) {
  put(scene, box(0.16, 5.2, 0.16, "#8a9aa8"), lx, 2.6, -3.2);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
  put(scene, lamp, lx, 5.4, -3.2);
}
function building(x: number, z: number, w: number, h: number, color: string, roof: string, sign?: string, signBg = "#b3262e") {
  put(scene, box(w, h, 8, color), x, h / 2, z);
  put(scene, box(w + 0.4, 1.0, 8.4, "#2a6b9e"), x, 0.5, z);
  for (const sd of [-1, 1]) { const rf = put(scene, box(w * 0.62, 0.45, 10, roof), x + sd * w * 0.26, h + 1.6, z); rf.rotation.z = -sd * 0.3; }
  if (sign) put(scene, signBoard(sign, Math.min(w * 0.8, 13), signBg), x, h - 1.6, z + 4.06);
  put(scene, box(3.0, 5.6, 0.3, "#5e3a1e"), x, 2.8, z + 4.05);
  put(scene, box(0.16, 0.6, 0.16, "#e8e8e8"), x + 1.1, 2.6, z + 4.28);
  for (const wx of [-w / 2 + 2.2, -w / 4, w / 4, w / 2 - 2.2]) {
    if (Math.abs(wx) < 2.4) continue;
    for (const wy of [4.4, 7.6]) {
      if (wy > h - 2.6) continue;
      put(scene, box(2.4, 2.7, 0.18, "#bfe3f2"), x + wx, wy, z + 4.06);
      put(scene, box(2.7, 0.24, 0.2, "#6b4a33"), x + wx, wy + 1.45, z + 4.08);
      put(scene, box(0.2, 2.7, 0.2, "#6b4a33"), x + wx, wy, z + 4.08);
    }
  }
}
function potFlowers(x: number, z: number) {
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.46, 0.95, 14), mat("#b3262e", 0.8));
  put(scene, pot, x, 0.48, z);
  for (let i = 0; i < 5; i++) {
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mat(["#e86a9a", "#f2c14e", "#d94f30"][i % 3], 0.8));
    put(scene, fl, x - 0.4 + i * 0.2, 1.25 + (i % 2) * 0.18, z);
  }
}
function mejaKayu(x: number, z: number, w = 2.7, d = 1.35, h = 1.42) {
  put(scene, box(w, 0.16, d, "#8a5a2b"), x, h, z);
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    put(scene, box(0.15, h, 0.15, "#6b4a33"), x + sx * (w / 2 - 0.18), h / 2, z + sz * (d / 2 - 0.18));
}
function kursi(x: number, z: number, color = "#5e94ae") {
  put(scene, box(1.25, 0.15, 1.15, color), x, 0.95, z);
  put(scene, box(1.25, 1.5, 0.13, "#4a7a94"), x, 1.75, z - 0.57);
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    put(scene, box(0.13, 0.95, 0.13, "#6b4a33"), x + sx * 0.52, 0.48, z + sz * 0.46);
}

// ---------- latar 1: kantor notaris (x=-18) ----------
{
  building(-18, -12, 26, 12, "#fbfcfd", "#2a6b9e", "KANTOR NOTARIS", "#1d4e79");
  building(-38, -9, 12, 11, "#f7fafc", "#7a9ab0");
  flatBox(30, 0.06, 14, "#eef3f6", -18, 0.03, -1.2);
  put(scene, signBoard("KANTOR NOTARIS", 8.5, "#1d4e79"), -18, 7.3, -7.92);                    // lantai kantor terang
  // meja notaris besar di belakang aktor + berkas + stempel + papan nama
  mejaKayu(-17.2, -2.6, 6.4, 1.9, 1.5);
  put(scene, box(6.6, 0.14, 2.1, "#5e3a1e"), -17.2, 1.62, -2.6);
  for (let i = 0; i < 4; i++)
    put(scene, box(1.15 - i * 0.08, 0.3, 0.85, ["#ffffff", "#f2e6d0", "#dfeaf2", "#ffffff"][i]), -19.9 + i * 0.12, 1.85 + i * 0.3, -2.7);
  for (let i = 0; i < 3; i++)
    put(scene, box(0.95, 0.26, 0.75, ["#c9a86a", "#ffffff", "#f2e6d0"][i]), -14.6, 1.82 + i * 0.27, -2.55);
  const stempel = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.42, 12), mat("#b3262e", 0.5));
  put(scene, stempel, -16.2, 1.9, -2.35);
  put(scene, signBoard("NOTARIS", 2.6, "#ffffff", "#1d4e79"), -17.2, 1.15, -1.62);
  kursi(-17.2, -4.3, "#7a9ab0"); kursi(-20.6, -1.1); kursi(-13.9, -1.1);
  // lemari arsip berkas di sisi
  for (const lx of [-24.6, -10.2]) {
    put(scene, box(2.6, 5.6, 1.0, "#8a5a2b"), lx, 2.8, -4.6);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++)
      put(scene, box(0.62, 1.0, 0.16, ["#c93a32", "#2563d8", "#f0b928", "#1e9e5a"][(r + i) % 4]), lx - 0.78 + i * 0.78, 1.1 + r * 1.32, -4.05);
  }
  // sofa ruang tunggu + pot
  put(scene, box(6.4, 1.1, 1.6, "#2a6b9e"), -24.2, 0.85, -1.6);
  put(scene, box(6.4, 2.1, 0.5, "#2563d8"), -24.2, 1.85, -2.3);
  potFlowers(-11.4, -1.2); potFlowers(-23.4, 2.2);
  put(scene, signBoard("WASIAT", 3.4, "#ffffff", "#b3262e"), -11.6, 4.6, -4.2);
}

// ---------- latar 2: warung kopi, laptop hacker (x=-1) ----------
let codeBar: THREE.Mesh; let codeCursor: THREE.Mesh;
{
  building(-8.5, -8.5, 7.4, 10, "#f7fafc", "#b3262e");
  building(-1, -9, 7.4, 11, "#eef6ee", "#7a9ab0");
  building(6.5, -8.5, 7.4, 9.5, "#fdf3f3", "#8a6a4a");
  flatBox(16, 0.06, 11, "#eef3f6", -1, 0.03, 0.4);
  put(scene, signBoard("WARUNG", 8, "#6b3a1e"), -1, 6.6, -3.6);
  const roofW = put(scene, box(11, 0.3, 3.8, "#8a5a2b"), -1, 5.6, -3.4); roofW.rotation.x = 0.1;
  for (let i = 0; i < 7; i++) {
    const stripe = put(scene, box(0.85, 0.34, 3.8, i % 2 ? "#ffffff" : "#c93a32"), -5.6 + i * 1.55, 5.62, -3.4);
    stripe.rotation.x = 0.1;
  }
  for (const px of [-6.2, 4.2]) put(scene, box(0.35, 5.6, 0.35, "#5a4632"), px, 2.8, -3.2);
  put(scene, box(9.5, 1.5, 1.1, "#a87a42"), -1, 0.75, -3.7);
  put(scene, box(9.7, 0.18, 1.3, "#6b4a33"), -1, 1.58, -3.7);
  for (let i = 0; i < 6; i++) {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.9, 12),
      mat(["#6b3a1e", "#f2e6d0", "#c93a32", "#1e9e5a", "#f0b928", "#2563d8"][i], 0.35));
    put(scene, jar, -4.6 + i * 1.45, 2.12, -3.7);
  }
  put(scene, signBoard("KOPI 5 RIBU", 4.6, "#ffffff", "#6b3a1e"), 3.4, 4.3, -3.55);
  mejaKayu(-1.1, 1.3); kursi(-1.2, -0.05);
  const cupK = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.14, 0.36, 12), mat("#ffffff", 0.4));
  put(scene, cupK, -2.15, 1.68, 1.45);
  const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 12), mat("#3a2410", 0.3));
  put(scene, coffee, -2.15, 1.85, 1.45);
  // LAPTOP hacker: layar kode bukti melacak paman menghadap kamera
  const lap = new THREE.Group(); lap.position.set(-0.82, 1.5, 1.32); lap.rotation.y = -0.18; scene.add(lap);
  put(lap, box(1.55, 0.09, 1.05, "#23262e"), 0, 0.05, 0.1);
  for (let r2 = 0; r2 < 4; r2++) for (let c2 = 0; c2 < 9; c2++)
    put(lap, box(0.13, 0.035, 0.13, (r2 + c2) % 5 ? "#3a3f4a" : "#17a398"), -0.62 + c2 * 0.155, 0.11, -0.18 + r2 * 0.19);
  const scr = document.createElement("canvas"); scr.width = 640; scr.height = 440;
  const sc2 = scr.getContext("2d")!;
  sc2.fillStyle = "#0b1220"; sc2.fillRect(0, 0, 640, 440);
  sc2.font = "700 25px monospace"; sc2.textAlign = "left";
  const codeLines = ["$ lacak --wasiat-palsu", "tanda tangan ayah... PALSU", "sidik jari paman.... OK",
    "rekaman Sari........ OK", "tanah: WAKAF WARGA", ">> PEMALSU: PAMAN <<", "surat 10 M: TIDAK SAH",
    "bukti tersimpan ✓"];
  codeLines.forEach((ln, i) => {
    sc2.fillStyle = i >= 5 ? "#ffd21f" : i % 2 ? "#37e08b" : "#7ac0e8";
    sc2.fillText(ln, 28, 58 + i * 47);
  });
  const scrTex = new THREE.CanvasTexture(scr); scrTex.colorSpace = THREE.SRGBColorSpace; scrTex.anisotropy = MAX_ANISO;
  put(lap, box(1.62, 1.15, 0.07, "#17161a"), 0, 0.66, -0.42);
  put(lap, new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.03), new THREE.MeshBasicMaterial({ map: scrTex })), 0, 0.66, -0.375);
  codeBar = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.1),
    new THREE.MeshBasicMaterial({ color: "#ff3b30", transparent: true, opacity: 0.4 }));
  put(lap, codeBar, 0, 1.05, -0.365);
  codeCursor = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.13), new THREE.MeshBasicMaterial({ color: "#37e08b" }));
  put(lap, codeCursor, -0.55, 0.22, -0.365);
  for (const tx of [-5.4, 3.6]) { mejaKayu(tx, -1.3, 2.0, 1.3, 1.3); }
}

// ---------- latar 3: teras rumah Pak Broto + tanah wakaf (x=14) ----------
{
  const hx = 14;
  flatBox(17, 0.16, 5.6, "#e8eef2", hx, 0.08, -3.6);
  put(scene, box(16, 11, 0.4, "#fbfcfd"), hx, 5.5, -8.2);
  put(scene, box(16, 1.1, 0.46, "#7a9ab0"), hx, 0.55, -8.15);
  for (const sd of [-1, 1]) { const rf = put(scene, box(9.6, 0.45, 11, "#b3262e"), hx + sd * 3.9, 12.4, -10.5); rf.rotation.z = -sd * 0.32; }
  const porchRoof = put(scene, box(17.4, 0.35, 6.2, "#a83a30"), hx, 8.4, -5.2); porchRoof.rotation.x = 0.1;
  for (const px of [hx - 7.8, hx + 7.8]) put(scene, box(0.55, 8.2, 0.55, "#8a5a2b"), px, 4.1, -2.4);
  put(scene, box(2.6, 5.8, 0.3, "#7a4a26"), hx, 2.9, -7.95);
  put(scene, box(0.16, 0.55, 0.16, "#e8e8e8"), hx + 0.9, 2.7, -7.7);
  put(scene, signBoard("RUMAH PAK BROTO", 7.5, "#1e9e5a"), hx, 6.9, -7.9);
  for (const wx of [hx - 5.2, hx + 5.2]) {
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.2),
      new THREE.MeshStandardMaterial({ color: "#dff2fb", transparent: true, opacity: 0.6, roughness: 0.15, side: THREE.DoubleSide }));
    put(scene, glass, wx, 5.2, -7.95);
    put(scene, box(3.7, 0.28, 0.2, "#6b4a33"), wx, 7.45, -7.93);
    put(scene, box(3.7, 0.28, 0.2, "#6b4a33"), wx, 2.95, -7.93);
    put(scene, box(3.9, 0.5, 0.8, "#b3262e"), wx, 2.5, -7.8);
    for (let i = 0; i < 5; i++) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat(["#e86a9a", "#f2c14e", "#d94f30"][i % 3], 0.8));
      put(scene, fl, wx - 1.5 + i * 0.75, 2.95, -7.75);
    }
  }
  mejaKayu(hx + 5.6, -4.6, 2.4, 1.5, 1.35); kursi(hx + 3.6, -4.6, "#a87a42");
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), mat("#c0c8d0", 0.35));
  put(scene, pot, hx + 5.1, 1.72, -4.6);
  for (let i = 0; i < 3; i++) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 12), mat("#ffffff", 0.4));
    put(scene, cup, hx + 5.85 + i * 0.42, 1.6, -4.9 + i * 0.3);
  }
  potFlowers(hx - 7.0, -2.6); potFlowers(hx + 7.0, -2.6);
  // papan tanah wakaf warga di sisi teras (bukti amanah)
  put(scene, box(0.22, 3.4, 0.22, "#6b4a33"), hx + 6.4, 1.7, -0.6);
  put(scene, signBoard("TANAH WAKAF WARGA", 5.2, "#1e9e5a"), hx + 6.4, 3.9, -0.6);
  flatBox(9, 0.05, 4.5, "#a8d89a", hx + 6.4, 0.03, 1.6);               // petak tanah wakaf hijau
}

// ---------- latar 4: jalan kampung, penangkapan (x=29) ----------
{
  building(23, -9, 9, 10, "#f7fafc", "#b3262e");
  building(32, -9.5, 9, 11, "#eef6ee", "#7a9ab0", "POS KAMPUNG", "#2563d8");
  building(42, -9, 11, 12, "#fdf3f3", "#8a6a4a");
  flatBox(24, 0.05, 4.6, "#6a7078", 29, 0.02, 3.6);                    // aspal jalan kampung
  for (let x = 18; x < 41; x += 3.4) flatBox(1.5, 0.02, 0.2, "#ffffff", x, 0.06, 3.6);
  flatBox(24, 0.06, 1.6, "#e9e4d8", 29, 0.03, 0.9);                    // trotoar
  // pos polisi kecil di ujung jalan
  put(scene, box(3.2, 3.4, 2.6, "#2563d8"), 36.2, 1.7, 0.2);
  put(scene, box(3.8, 0.3, 3.2, "#1d4e79"), 36.2, 3.6, 0.2);
  put(scene, box(2.2, 1.6, 0.14, "#dff2fb"), 36.2, 2.2, 1.55);
  put(scene, signBoard("POLISI", 2.8, "#ffffff", "#2563d8"), 36.2, 3.15, 1.56);
  // tiang listrik + warung kecil sisi jalan
  for (const px of [21.5, 38.5]) {
    put(scene, box(0.24, 7.5, 0.24, "#8a9aa8"), px, 3.75, -1.8);
    put(scene, box(2.4, 0.18, 0.18, "#8a9aa8"), px, 7.1, -1.8);
  }
  mejaKayu(22.2, -2.2, 2.6, 1.3, 1.3);
  put(scene, signBoard("WARUNG", 3.6, "#6b3a1e"), 22.2, 3.4, -2.9);
  potFlowers(25.2, -1.6); potFlowers(34.6, -1.4);
}

// ---------- tokoh: 3 aktor main + paman jahat + polisi ----------
const base = (): Pose => ({ armL: [0, 0.08, -0.05], armR: [0, 0.08, -0.05], legL: [0, 0], legR: [0, 0], torso: [0, 0, 0], head: [0, 0, 0], hipY: 1.5 });
const P = (p: Partial<Pose>): Pose => ({ ...base(), ...p });
interface Actor {
  c: Character; seed: number; body: Body; ry: number; pose: Pose; placed: boolean;
  blob: THREE.Mesh; scale: number; walking: boolean; walk: WalkState;
  rig: ExpressionRig; hairGroup: THREE.Group; lastEmo: Emotion2 | "";
  cheek: number; breath: number; headTilt: number; hairSway: number;
  holdArm: "L" | "R" | null; boost: number; rank: number;
  speaking: boolean; lineAge: number; lookYaw: number; energy: number; eyeYaw: number;
  dispPose?: Pose; poseFrom?: Pose; poseTarget?: Pose; poseT: number;
  ryDisp?: number; prevPos?: { x: number; z: number };
}
const world = new PhysicsWorld({ gravity: -9.8, restitution: 0.35, friction: 0.82 });
let simTime = 0, simInit = false;
const allActors: Actor[] = [];
function actor(kind: "ours" | "girl", hairCode: string, outfitCode: string, scale: number): Actor {
  const style = hairStyleByCode(hairCode);
  const hairGroup = new THREE.Group();
  const c = new Character(kind, {
    skin: SKIN_PEACH, shirt: "#f1eee6", pants: "#3a3f4a", brow: style.brow,
    hair: (h) => { buildHairStyle(hairGroup, style); h.add(hairGroup); },
  });
  applyOutfit(c, outfitByCode(outfitCode));
  c.root.scale.setScalar(scale); scene.add(c.root);
  const seed = allActors.length * 1.7 + 0.3;
  const rig = new ExpressionRig(Math.round(seed * 10) + 3);
  rig.attach(c.head);
  const body = world.addBody({ id: `a${allActors.length}`, pos: { x: 0, z: 99 }, radius: 0.52 * scale, height: 3.6 * scale, mass: scale });
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.6 * scale, 18),
    new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.2, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.22; scene.add(blob);
  const a: Actor = {
    c, seed, body, ry: 0, pose: base(), placed: false, blob, scale,
    walking: false, walk: newWalkState(allActors.length), rig, hairGroup,
    lastEmo: "", cheek: 0.25, breath: 0, headTilt: 0, hairSway: 0,
    holdArm: null, boost: 0, rank: allActors.length, poseT: 1,
    speaking: false, lineAge: 0, lookYaw: 0, energy: 1, eyeYaw: 0,
  };
  allActors.push(a); return a;
}
const dimas = actor("ours", "H001", "B152", 0.97);
const sari = actor("girl", "H066", "B238", 0.94);
const broto = actor("ours", "H004", "B269", 1.02);
const paman = actor("ours", "H060", "B025", 0.99);
const polisi = actor("ours", "H010", "B436", 1.0);
{ // topi polisi + lencana (seragam polos)
  const cap = new THREE.Group();
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.58, 0.34, 16), mat("#1d3a6e", 0.6));
  put(cap, crown, 0, 0.2, 0);
  put(cap, box(0.78, 0.07, 0.4, "#17161a"), 0, 0.0, 0.55);
  const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12), mat("#ffd21f", 0.35));
  badge.rotation.x = Math.PI / 2; put(cap, badge, 0, 0.24, 0.66);
  cap.position.set(0, 1.5, 0.02); cap.scale.setScalar(0.9); polisi.c.head.add(cap);
}

// ---------- properti dipegang: surat robek dua, HP, surat paman ----------
function suratTexture(): THREE.CanvasTexture {
  const pc = document.createElement("canvas"); pc.width = 512; pc.height = 680;
  const pg = pc.getContext("2d")!;
  pg.fillStyle = "#fff8ea"; pg.fillRect(0, 0, 512, 680);
  pg.strokeStyle = "#8a5a2b"; pg.lineWidth = 8; pg.strokeRect(16, 16, 480, 648);
  pg.fillStyle = "#1d4e79"; pg.font = "900 52px Arial"; pg.textAlign = "center";
  pg.fillText("SURAT WARISAN", 256, 92);
  pg.fillStyle = "#b3262e"; pg.font = "900 64px Arial";
  pg.fillText("10 MILIAR", 256, 168);
  pg.fillStyle = "#5a4632";
  for (let i = 0; i < 8; i++) pg.fillRect(64, 230 + i * 44, 384 - (i % 3) * 70, 14);
  pg.strokeStyle = "#b3262e"; pg.lineWidth = 7;
  pg.beginPath(); pg.arc(256, 588, 58, 0, 7); pg.stroke();
  pg.fillStyle = "#b3262e"; pg.font = "900 40px Arial"; pg.fillText("PALSU", 256, 602);
  const tex = new THREE.CanvasTexture(pc); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = MAX_ANISO;
  return tex;
}
const suratTex = suratTexture();
// dua belahan surat dengan tepi robek bergerigi (ShapeGeometry)
function suratHalf(side: 1 | -1): THREE.Group {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  const wHalf = 0.46, hHalf = 0.62;
  shape.moveTo(0, -hHalf);
  for (let i = 0; i <= 8; i++) shape.lineTo((i % 2 ? 0.05 : -0.02) * side, -hHalf + (i / 8) * hHalf * 2);
  shape.lineTo(side * wHalf, hHalf); shape.lineTo(side * wHalf, -hHalf); shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  const uv = geo.attributes.uv as THREE.BufferAttribute, posA = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - (posA.getX(i) + wHalf) / (wHalf * 2), (posA.getY(i) + hHalf) / (hHalf * 2));
  const paper = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: suratTex, roughness: 0.9, side: THREE.DoubleSide }));
  g.add(paper);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(wHalf, hHalf * 2), mat("#f2e6d0", 0.95));
  back.position.set(side * wHalf / 2, 0, -0.012); g.add(back);
  g.scale.setScalar(1.45); // besar terbaca di close-up hook
  return g;
}
const suratL = suratHalf(-1), suratR = suratHalf(1);
suratL.position.set(0, -0.55, 0.42); dimas.c.arms[0].e.add(suratL);
suratR.position.set(0, -0.55, 0.42); dimas.c.hand.add(suratR);
// HP Sari (rekaman pengakuan) di tangan kanan
const hpSari = new THREE.Group();
put(hpSari, box(0.34, 0.62, 0.07, "#17161a"), 0, 0, 0);
{
  const hc = document.createElement("canvas"); hc.width = 256; hc.height = 460;
  const hg = hc.getContext("2d")!;
  hg.fillStyle = "#0b1220"; hg.fillRect(0, 0, 256, 460);
  hg.fillStyle = "#ff3b30"; hg.beginPath(); hg.arc(128, 130, 52, 0, 7); hg.fill();
  hg.fillStyle = "#ffffff"; hg.font = "900 44px Arial"; hg.textAlign = "center";
  hg.fillText("REC", 128, 250); hg.font = "700 34px Arial";
  hg.fillText("pengakuan", 128, 330); hg.fillText("paman ✓", 128, 382);
  const hTex = new THREE.CanvasTexture(hc); hTex.colorSpace = THREE.SRGBColorSpace;
  put(hpSari, new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.56), new THREE.MeshBasicMaterial({ map: hTex })), 0, 0, 0.045);
}
hpSari.position.set(0, -0.78, 0.3); hpSari.rotation.set(-0.3, 2.75, -0.08); hpSari.scale.setScalar(1.25);
sari.c.hand.add(hpSari);
// surat palsu utuh yang dibawa kabur paman
const suratPaman = new THREE.Group();
put(suratPaman, new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.24),
  new THREE.MeshStandardMaterial({ map: suratTex, roughness: 0.9, side: THREE.DoubleSide })), 0, 0, 0);
suratPaman.position.set(0, -0.72, 0.34); suratPaman.rotation.set(-0.2, 0.1, 0.15); suratPaman.scale.setScalar(1.35);
paman.c.hand.add(suratPaman);

function applyProps(t: number, idx: number) {
  // ROBEK detik pertama: dua belahan berpisah dengan pegas overshoot,
  // lalu dipegang terangkat sebagai bukti sampai paman merebutnya (baris 12)
  const tear = springStep(Math.max(0, t - 0.35) * 1.6, 3.0, 0.5);
  suratL.visible = suratR.visible = idx <= 4;
  suratL.rotation.set(-1.25 + 0.35 * tear, 0.3 * tear, Math.PI + 0.5 * tear);
  suratR.rotation.set(-1.25 + 0.35 * tear, -0.3 * tear, Math.PI - 0.5 * tear);
  suratL.position.x = -0.34 * tear; suratR.position.x = 0.34 * tear;
  dimas.holdArm = idx <= 4 ? "R" : null;
  hpSari.visible = idx === 6 || idx === 9 || idx === 11;
  sari.holdArm = hpSari.visible ? "R" : null;
  suratPaman.visible = idx >= 11;
  paman.holdArm = idx >= 11 ? "R" : null;
  const sweep = (t * 0.45) % 1;
  codeBar.position.y = 1.08 - sweep * 0.85;
  (codeBar.material as THREE.MeshBasicMaterial).opacity = idx === 5 || idx === 6 ? 0.55 : 0.3;
  codeCursor.visible = Math.sin(t * 6) > -0.2;
}
function place(a: Actor, x: number, z: number, ry: number, pose: Pose) {
  const jump = Math.hypot(x - a.body.pos.x, z - a.body.pos.z);
  if (!a.placed || jump > 3.2) { a.body.pos.x = x; a.body.pos.z = z; a.body.vel.x = 0; a.body.vel.z = 0; a.body.y = 0; a.body.vy = 0; }
  a.body.target = { x, z: z + a.boost }; a.body.hopHeight = 0;
  a.ry = ry; a.pose = pose; a.placed = true; a.walking = false; a.c.root.visible = true;
}
function placeWalk(a: Actor, x: number, z: number, ry: number) {
  place(a, x, z, ry, base()); a.walking = true; a.walk.arms = "swing";
  a.body.pos.x = x; a.body.pos.z = z;
}
function buildStatics(): StaticCollider[] {
  return [
    { kind: "box", minX: -31, maxX: -5, minZ: -16, maxZ: -7.9, top: 12 },
    { kind: "box", minX: -20.6, maxX: -14.0, minZ: -3.7, maxZ: -1.6, top: 1.7 },  // meja notaris
    { kind: "box", minX: -12.2, maxX: 10.2, minZ: -13.5, maxZ: -4.4, top: 11 },
    { kind: "box", minX: -6.2, maxX: 4.2, minZ: -4.4, maxZ: -3.1, top: 1.7 },    // counter warung
    { kind: "box", minX: -2.5, maxX: 0.3, minZ: 0.62, maxZ: 2.0, top: 1.5 },     // meja laptop
    { kind: "box", minX: 6, maxX: 22, minZ: -8.5, maxZ: -7.9, top: 11 },         // dinding teras
    { kind: "box", minX: 18.4, maxX: 20.9, minZ: -5.5, maxZ: -3.7, top: 1.5 },   // meja teh
    { kind: "box", minX: 18.5, maxX: 36.5, minZ: -13.5, maxZ: -5.4, top: 11 },   // rumah jalan kampung
    { kind: "box", minX: 34.5, maxX: 37.9, minZ: -1.2, maxZ: 1.6, top: 3.6 },    // pos polisi
  ];
}
let prevT = -1;
function applyPhysics(t: number) {
  const frameDt = prevT < 0 || t <= prevT || t - prevT > 0.2 ? 1 / 24 : t - prevT; prevT = t;
  if (!simInit || t < simTime - 0.001) { simTime = Math.max(0, t - 1 / 24); simInit = true; }
  world.bodies = allActors.filter(a => a.placed && a.c.root.visible).map(a => a.body);
  world.setStatics(buildStatics());
  const dt = 1 / 120;
  while (simTime < t - 1e-9) { const h = Math.min(dt, t - simTime); world.step(h); simTime += h; }
  for (const a of allActors) {
    if (!a.placed) { a.blob.visible = false; continue; }
    a.c.root.position.set(a.body.pos.x, a.body.y, a.body.pos.z);
    a.blob.visible = a.c.root.visible;
    a.blob.position.set(a.body.pos.x, 0.22, a.body.pos.z);
    if (a.walking) {
      let dd = a.prevPos ? Math.hypot(a.body.pos.x - a.prevPos.x, a.body.pos.z - a.prevPos.z) : 0;
      if (dd > 0.6) dd = 0;
      a.pose = updateWalk(a.walk, a.body.vel.x, a.body.vel.z, a.ry, frameDt, a.scale, dd);
    } else a.walk.amp *= 0.8;
    a.prevPos = { x: a.body.pos.x, z: a.body.pos.z };
    // blend pose overshoot (bang-motion): lewat target lalu settle
    if (!a.dispPose || a.walking) { a.dispPose = a.pose; a.poseFrom = a.pose; a.poseTarget = a.pose; a.poseT = 1; }
    else {
      if (a.poseTarget !== a.pose) { a.poseFrom = a.dispPose; a.poseTarget = a.pose; a.poseT = 0; }
      a.poseT = Math.min(1, a.poseT + frameDt / 0.6);
      a.dispPose = blendPoseOvershoot(a.poseFrom!, a.pose, a.poseT);
    }
    if (a.ryDisp === undefined) a.ryDisp = a.ry;
    else {
      let d = a.ry - a.ryDisp; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      a.ryDisp += d * Math.min(1, frameDt * 7);
    }
    a.c.root.rotation.y = a.ryDisp;
    // MOTION LENTUR: livingMotion sesudah blend, reaksi bertahap antar tokoh
    const age = a.speaking ? a.lineAge : Math.max(0, a.lineAge - reactionDelay(a.seed, a.rank % 3));
    const m = livingMotion(a.dispPose, t, {
      seed: a.seed, speaking: a.speaking && !a.walking, lineAge: age,
      lookYaw: a.lookYaw, energy: a.walking ? 0.35 : a.energy, holdArm: a.holdArm,
    });
    a.eyeYaw = m.eyeYaw;
    const dp = m.pose;
    dp.hipY += a.breath; dp.head[2] += a.headTilt;
    a.c.setPose(dp);
    a.c.root.scale.set(a.scale * m.squashX, a.scale * m.squashY, a.scale * m.squashX);
    a.c.setPuff(a.cheek * 0.18); // pipi tipis saja, bukan bentol
    a.hairGroup.rotation.z = a.hairSway;
    a.placed = false;
  }
}
const shockPose = P({ armL: [-0.7, 0.2, -2.2], armR: [-0.7, 0.2, -2.2], torso: [-0.12, 0, 0], head: [-0.15, 0, 0] });
const pointPose = P({ armR: [-1.5, 0.1, -0.08], armL: [0.25, 0.35, -0.4], torso: [0.1, -0.15, 0] });
const explainPose = P({ armR: [-1.15, 0.15, -0.5], armL: [-0.75, 0.25, -0.65], torso: [0.12, 0, 0] });
const sternPose = P({ armL: [0.15, 0.85, -1.15], armR: [0.15, 0.85, -1.15], torso: [0.05, 0, 0], head: [0.12, 0, 0] });
const bowPose = P({ torso: [0.42, 0, 0], head: [0.3, 0, 0], armL: [0.1, 0.15, -0.1], armR: [0.1, 0.15, -0.1] });
const raisedPose = P({ armR: [-2.45, 0.2, -0.3], armL: [-2.3, 0.25, -0.35] });
const shyPose = P({ armL: [-0.55, 0.3, -0.9], armR: [0.2, 0.3, -0.5], torso: [0.08, 0, 0.05], head: [0.14, 0, 0.1] });
const heartPose = P({ armL: [-0.85, 0.45, -1.5], armR: [-0.85, 0.45, -1.5], torso: [0.06, 0, 0], head: [0.05, 0, 0.08] });
const tearPose = P({ armL: [-1.55, 0.16, -0.25], armR: [-1.55, 0.16, -0.25], torso: [0.14, 0, 0], head: [0.08, 0, 0] }); // dua tangan merobek
const holdPose = P({ armL: [-1.35, 0.22, -0.35], armR: [-1.35, 0.22, -0.35], torso: [0.08, 0, 0] }); // memegang dua belahan bukti
const phonePose = P({ armR: [-1.25, 0.1, -0.45], armL: [0.2, 0.3, -0.5], torso: [0.1, -0.1, 0] }); // menunjukkan HP rekaman
const grabPose = P({ armL: [-1.5, 0.1, -0.2], armR: [-0.6, 0.35, -0.8], torso: [0.14, 0.18, 0] }); // polisi menahan paman
const caughtPose = P({ armL: [-0.4, 0.4, -1.9], armR: [-0.9, 0.3, -0.4], torso: [0.18, 0.15, 0], head: [0.22, 0, 0.1] }); // paman tertangkap menunduk

// ---------- overlay ----------
const out = document.createElement("canvas"); out.width = W; out.height = H; document.body.appendChild(out);
const g = out.getContext("2d")!;
function text(str: string, x: number, y: number, size: number, fillC: string, strokeC = "#111", lw = 8) {
  g.font = `900 ${size}px 'Arial Black', Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.strokeStyle = strokeC; g.lineWidth = lw; g.strokeText(str, x, y); g.fillStyle = fillC; g.fillText(str, x, y);
}
function wrap(str: string, maxW: number, size: number): string[] {
  g.font = `700 ${size}px Arial, sans-serif`; const lines: string[] = []; let cur = "";
  for (const w of str.split(" ")) {
    const test = cur ? cur + " " + w : w;
    if (g.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
  }
  if (cur) lines.push(cur); return lines;
}
type CamKey = [number, [number, number, number], [number, number, number]];
function camPath(t: number, keys: CamKey[]): [[number, number, number], [number, number, number]] {
  if (t <= keys[0][0]) return [keys[0][1], keys[0][2]];
  const last = keys[keys.length - 1];
  if (t >= last[0]) return [last[1], last[2]];
  let i = 1; while (t >= keys[i][0]) i++;
  const [t0, p0, l0] = keys[i - 1], [t1, p1, l1] = keys[i];
  const pa = keys[Math.max(0, i - 2)], pb = keys[Math.min(keys.length - 1, i + 1)];
  const dt = t1 - t0, u = (t - t0) / dt;
  const herm = (a: number[], b: number[], aa: number[], bb: number[], ta: number, tb: number): [number, number, number] => {
    const o: [number, number, number] = [0, 0, 0];
    for (let c = 0; c < 3; c++) {
      const m0 = 0.45 * (b[c] - aa[c]) / (t1 - ta) * dt, m1 = 0.72 * (bb[c] - a[c]) / (tb - t0) * dt;
      const u2 = u * u, u3 = u2 * u;
      o[c] = (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * b[c] + (u3 - u2) * m1;
    }
    return o;
  };
  return [herm(p0, p1, pa[1], pb[1], pa[0], pb[0]), herm(l0, l1, pa[2], pb[2], pa[0], pb[0])];
}
// Latar berpindah jelas: kantor notaris -> warung -> teras -> jalan kampung
const SETS: { t: number; pos: Record<string, [number, number]> }[] = [
  { t: 0, pos: { dimas: [-17.2, 0.9], sari: [-19.9, 0.6], broto: [-14.5, 0.2], paman: [-22.3, -1.3] } },
  { t: STARTS[5], pos: { dimas: [-1.2, 0.05], sari: [-3.9, 1.0], broto: [1.7, 0.6], paman: [4.9, -1.7] } },
  { t: STARTS[7], pos: { dimas: [14.0, 0.5], sari: [16.7, 0.1], broto: [11.2, -0.4], paman: [19.9, -1.9] } },
  { t: STARTS[11], pos: { dimas: [26.2, 1.4], sari: [28.7, 1.0], broto: [23.8, 0.9], paman: [24.6, 3.5] } },
];
const WALK_DUR = 4.0;
function setPos(t: number, k: string): [number, number] {
  let i = 0; while (i < SETS.length - 1 && t >= SETS[i + 1].t) i++;
  if (i === 0) return SETS[0].pos[k];
  const a = SETS[i - 1].pos[k], b = SETS[i].pos[k];
  const kk = seg(t, SETS[i].t, SETS[i].t + WALK_DUR);
  if (kk >= 1) return b;
  const off = k === "dimas" ? 0 : k === "broto" ? 2.6 : k === "paman" ? 4.2 : -2.6;
  const warungVia: Record<string, [number, number]> = { sari: [-5.5, 4.2], dimas: [-3.4, 3.8], broto: [3.2, 4.2], paman: [6.4, 4.0] };
  const via: [number, number] = i === 1 ? warungVia[k]
    : [(a[0] + b[0]) / 2 + off * 0.4, 3.6 + Math.abs(off) * 0.3];
  if (kk < 0.5) { const u = seg(kk, 0, 0.5); return [lerp(a[0], via[0], u), lerp(a[1], via[1], u)]; }
  const u = seg(kk, 0.5, 1); return [lerp(via[0], b[0], u), lerp(via[1], b[1], u)];
}
function moving(t: number): boolean { return SETS.some(s => s.t > 0 && t >= s.t && t < s.t + WALK_DUR); }
// paman kabur di jalan lalu ditahan polisi (tidak dimaafkan)
function pamanPos(t: number): [number, number] {
  if (t < STARTS[11] + WALK_DUR) return setPos(t, "paman");
  const run = seg(t, STARTS[11] + 2.6, STARTS[13] + 1.05);
  return [lerp(24.6, 31.7, run), lerp(3.5, 3.35, run)];
}
function polisiPos(t: number): [number, number] {
  const lunge = springStep(Math.max(0, t - (STARTS[13] + 0.55)) * 1.8, 3.2, 0.5);
  return [lerp(34.1, 33.15, clamp(lunge)), 3.3];
}

function update(t: number) {
  const idx = Math.max(0, STARTS.findIndex((s, i) => t >= s && (i === STARTS.length - 1 || t < STARTS[i + 1])));
  const speaker = SPEAKER[idx];
  applyProps(t, idx);
  const acts: Record<string, Actor> = { dimas, sari, broto, paman, polisi };
  const walk = moving(t);
  const ctaRaise = t >= STARTS[15] + 3.8;
  const caught = t >= STARTS[13] + 1.05;
  for (const k of Object.keys(acts)) {
    const a = acts[k];
    a.boost = k === speaker && !walk && !(k === "dimas" && idx === 6) ? 0.55 : 0;
    let [x, z] = k === "paman" ? pamanPos(t) : k === "polisi" ? polisiPos(t) : setPos(t, k);
    const other = k === "broto" ? "dimas" : k === "dimas" ? "sari" : k === "sari" ? "dimas" : k === "paman" ? "polisi" : "paman";
    const [ox, oz] = other === "paman" ? pamanPos(t) : other === "polisi" ? polisiPos(t) : setPos(t, other);
    const ryFace = faceTo(x, z, ox, oz);
    const running = k === "paman" && t >= STARTS[11] + 2.6 && !caught;
    let ry = (walk && k !== "polisi") || running
      ? faceTo(x, z, x + ((k === "paman" ? pamanPos(t + 0.15)[0] : setPos(t + 0.15, k)[0]) - x), z + 0.4)
      : ryFace * (k === speaker ? 0.22 : 0.45);
    if (k === "dimas" && t < STARTS[1]) ry = 0.08;      // hook dari depan, surat ke kamera
    if (k === "polisi") ry = caught ? -0.18 : -0.12;     // menghadap paman + kamera
    if (k === "paman" && caught) ry = 0.35;
    let pose = explainPose;
    if (k === speaker) pose = pointPose;
    if (k === "dimas") {
      if (idx === 0) pose = tearPose;
      else if (idx === 1 || idx === 2) pose = holdPose;
      else if (idx === 4) pose = pointPose;
      else if (idx === 8) pose = bowPose;
      else if (idx >= 12) pose = pointPose;
      else if (k !== speaker) pose = shyPose;
    }
    if (k === "sari") {
      if (idx <= 1) pose = shockPose;
      else if (idx === 2) pose = explainPose;
      else if (idx === 6 || idx === 11) pose = phonePose;
      else if (idx === 9) pose = heartPose;
      else if (k !== speaker) pose = shyPose;
    }
    if (k === "broto") {
      if (idx <= 2) pose = shockPose;
      else if (idx === 3 || idx === 13) pose = pointPose;
      else if (idx === 7) pose = heartPose;
      else if (idx === 10) pose = explainPose;
      else if (k !== speaker) pose = sternPose;
    }
    if (k === "paman") pose = caught ? caughtPose : idx >= 11 ? pointPose : sternPose;
    if (k === "polisi") pose = caught ? grabPose : sternPose;
    if (ctaRaise && k !== "paman" && k !== "polisi") pose = raisedPose;
    const speaking = k === speaker && TALKING[idx] && !ctaRaise;
    a.speaking = speaking; a.lineAge = t - STARTS[idx];
    a.lookYaw = Math.max(-0.7, Math.min(0.7, ryFace - ry));
    a.energy = idx === 0 || idx === 1 || idx === 3 || idx === 11 || idx === 13 ? 1.3 : idx === 7 || idx === 10 ? 0.7 : 1.0;
    const emo = EMO[idx][k];
    if (a.lastEmo !== emo) { a.rig.setEmotion(emo, 200, t); a.lastEmo = emo; }
    const fr = a.rig.update(t, { gx: Math.max(-1, Math.min(1, a.eyeYaw * 1.6)), gy: 0 }, speaking);
    a.cheek = fr.cheek; a.breath = fr.breath; a.headTilt = fr.headTilt; a.hairSway = fr.hairSway;
    a.c.drawFace(fr.face);
    let px = x, pz = z;
    if (!speaking && !walk && !ctaRaise && k !== "paman" && k !== "polisi") {
      const back = Math.exp(-a.lineAge * 2.2) * 0.22;
      const dx = x - ox, dz = z - oz, dl = Math.hypot(dx, dz) || 1; px += dx / dl * back; pz += dz / dl * back;
    }
    if (k === "dimas" && idx === 6 && !walk) {
      // DUDUK seperti hacker di warung: mengetik cepat, condong ke laptop
      px = -1.2; pz = 0.05; ry = 0.06;
      const tap = Math.sin(t * 15), tap2 = Math.sin(t * 15 + Math.PI);
      pose = P({
        armL: [-0.92 + tap * 0.07, 0.18, -0.62 + tap2 * 0.09],
        armR: [-0.92 + tap2 * 0.07, 0.18, -0.62 + tap * 0.09],
        legL: [-1.42, 1.38], legR: [-1.42, 1.38],
        torso: [0.22 + Math.sin(t * 2.1) * 0.015, 0, 0],
        head: [0.28 + Math.sin(t * 3.3) * 0.03, Math.sin(t * 1.7) * 0.05, 0],
        hipY: 1.04,
      });
    }
    if ((walk && k !== "polisi") || running) placeWalk(a, px, pz, ry);
    else place(a, px, pz, ry, pose);
  }
  applyPhysics(t);
  // ---------- kamera sinematik pembicara dari depan ----------
  const S = STARTS;
  const CIN: CamKey[] = [
    [0, [-17.2, 3.35, 6.1], [-17.2, 2.65, 0.9]],              // HOOK close-up robek surat
    [1.5, [-16.4, 3.5, 6.2], [-17.1, 2.5, 0.9]],
    [3.1, [-17.2, 4.4, 11.8], [-17.4, 2.1, -0.6]],            // pull-back wide kantor notaris
    [S[1], [-17.2, 3.25, 6.4], [-17.2, 2.05, 0.9]],
    [S[5], [-13.5, 5.6, 12.5], [-15.0, 2.2, 0.5]],
    [S[5] + 2.2, [-7.0, 5.2, 12.8], [-8.0, 2.2, 1.0]],
    [S[7], [3.5, 5.4, 12.5], [2.0, 2.2, 1.2]],
    [S[7] + 2.2, [9.5, 4.8, 11.5], [9.0, 2.2, 1.0]],
    [S[11], [19.5, 5.4, 12.0], [17.5, 2.2, 0.6]],
    [S[11] + 2.2, [24.5, 4.8, 10.5], [24.5, 2.2, 1.2]],
    [S[15] + 4.2, [27.6, 4.6, 9.6], [27.8, 2.3, 1.4]],
    [DUR, [27.6, 4.2, 10.6], [27.8, 2.4, 1.4]],
  ];
  const [cp, cl] = camPath(t, CIN);
  const [spx, spz] = setPos(t, speaker);
  const FACE_IDX = [1, 3, 7, 11];
  const closeOf = (k: string, tt: number, lineIdx = idx): [[number, number, number], [number, number, number]] => {
    const [ax, az] = setPos(tt, k);
    if (k === "dimas" && lineIdx === 6) return [[ax - 0.3, 3.0, az + 6.4], [ax - 0.1, 1.85, az + 0.7]];
    if (FACE_IDX.includes(lineIdx)) return [[ax, 3.55, az + 4.1], [ax, 3.0, az]];
    return [[ax, 3.25, az + 5.7], [ax, 2.05, az]];
  };
  let camP: [number, number, number] = cp, camL: [number, number, number] = cl;
  if (t >= S[1] && t < S[15] + 4.2 && !moving(t)) {
    const [curP, curL] = closeOf(speaker, t);
    let fromP = cp, fromL = cl;
    if (idx > 1) { const [pp, pl] = closeOf(SPEAKER[idx - 1], S[idx] - 0.01, idx - 1); fromP = pp; fromL = pl; }
    const kk = seg(t - S[idx], 0, 0.9);
    const mix3 = (a: number[], b: number[]): [number, number, number] =>
      [lerp(a[0], b[0], kk), lerp(a[1], b[1], kk), lerp(a[2], b[2], kk)];
    camP = mix3(fromP, curP); camL = mix3(fromL, curL);
    const twoShot = (a: string, b: string, start: number, end: number) => {
      const f = seg(t, start, start + 0.8) * (1 - seg(t, end - 0.8, end));
      if (f <= 0) return;
      const [ax, az] = setPos(t, a), [bx, bz] = setPos(t, b);
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      const sep = Math.hypot(ax - bx, az - bz);
      const dist2 = Math.max(8.2, sep * 2.1 + 3.6);
      camP = [lerp(camP[0], mx, f), lerp(camP[1], 3.4, f), lerp(camP[2], mz + dist2, f)];
      camL = [lerp(camL[0], mx, f), lerp(camL[1], 2.2, f), lerp(camL[2], mz, f)];
    };
    if (idx === 6) twoShot("sari", "dimas", S[6], S[7]);       // HP rekaman + laptop berdua
    if (idx === 9) twoShot("sari", "dimas", S[9], S[10]);      // amanah dijaga berdua
    if (idx === 6) { // INSERT layar laptop bukti melacak
      const f = seg(t, S[6] + 1.5, S[6] + 2.2) * (1 - seg(t, S[7] - 0.7, S[7] - 0.1));
      if (f > 0) {
        camP = [lerp(camP[0], -0.55, f), lerp(camP[1], 2.35, f), lerp(camP[2], 4.15, f)];
        camL = [lerp(camL[0], -0.82, f), lerp(camL[1], 2.12, f), lerp(camL[2], 1.05, f)];
      }
    }
    if (idx === 10) { // samping SEBENTAR saja, utama tetap depan
      const f = seg(t, S[10] + 0.5, S[10] + 1.1) * (1 - seg(t, S[10] + 1.7, S[10] + 2.3));
      camP = [camP[0] + f * 2.4, camP[1], camP[2] - f * 1.1];
    }
    if (idx === 13 || idx === 14) { // INSERT penangkapan: polisi menahan paman
      const f = seg(t, S[13] + 0.15, S[13] + 0.9) * (1 - seg(t, S[15] - 0.8, S[15] - 0.1));
      if (f > 0) {
        camP = [lerp(camP[0], 32.4, f), lerp(camP[1], 3.3, f), lerp(camP[2], 10.2, f)];
        camL = [lerp(camL[0], 32.4, f), lerp(camL[1], 2.1, f), lerp(camL[2], 3.3, f)];
      }
    }
  } else if (moving(t)) {
    // tracking berjalan depan -> samping + drone aerial sebentar
    const wStart = Math.max(...SETS.filter(s2 => s2.t > 0 && t >= s2.t).map(s2 => s2.t));
    const wp = Math.min(1, (t - wStart) / WALK_DUR);
    const ang = wp * 1.15;
    const drone = Math.sin(wp * Math.PI);
    const dist = 6.2 + drone * 5.5;
    camP = [spx + Math.sin(ang) * dist, 3.3 + drone * 5.2, spz + Math.cos(ang) * dist];
    camL = [spx, 2.1, spz];
  } else if (t >= S[15] + 4.2) {
    const [bp, bl] = closeOf("dimas", t);
    const f = seg(t, S[15] + 4.2, S[15] + 5.8);
    camP = [lerp(bp[0], cp[0], f), lerp(bp[1], cp[1], f), lerp(bp[2], cp[2], f)];
    camL = [lerp(bl[0], cl[0], f), lerp(bl[1], cl[1], f), lerp(bl[2], cl[2], f)];
  }
  camera.position.set(camP[0], camP[1], camP[2]);
  camera.lookAt(camL[0], camL[1], camL[2]);
  (window as any).focusPoint = [spx, 2.2, spz];
  return BIG[idx];
}

// ---------- rack-focus + overlay judul/watermark/subtitle ----------
const blurCanvas = document.createElement("canvas"); blurCanvas.width = 360; blurCanvas.height = 640;
const blurCtx = blurCanvas.getContext("2d")!;
const sharpCanvas = document.createElement("canvas"); sharpCanvas.width = 720; sharpCanvas.height = 1280;
const sharpCtx = sharpCanvas.getContext("2d")!;
const maskSprite = document.createElement("canvas"); maskSprite.width = 512; maskSprite.height = 512;
{
  const mg = maskSprite.getContext("2d")!;
  const grad = mg.createRadialGradient(256, 256, 90, 256, 256, 256);
  grad.addColorStop(0, "rgba(0,0,0,1)"); grad.addColorStop(0.72, "rgba(0,0,0,1)"); grad.addColorStop(1, "rgba(0,0,0,0)");
  mg.fillStyle = grad; mg.fillRect(0, 0, 512, 512);
}
(window as any).renderFrame = (t: number): string => {
  const big = update(Math.min(t, DUR - 0.001));
  renderer.render(scene, camera);
  const fp = (window as any).focusPoint as number[] | undefined;
  if (fp) {
    const v = new THREE.Vector3(fp[0], fp[1], fp[2]).project(camera);
    const fx = (v.x * 0.5 + 0.5) * W, fy = (-v.y * 0.5 + 0.5) * H;
    const dist = camera.position.distanceTo(new THREE.Vector3(fp[0], fp[1], fp[2]));
    const rx = Math.max(260, Math.min(470, 2200 / dist)), ry = rx * 1.45;
    blurCtx.imageSmoothingEnabled = true; blurCtx.imageSmoothingQuality = "high";
    blurCtx.drawImage(renderer.domElement, 0, 0, 360, 640);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
    g.drawImage(blurCanvas, -6, -6, W + 12, H + 12);
    sharpCtx.globalCompositeOperation = "source-over";
    sharpCtx.clearRect(0, 0, W, H);
    sharpCtx.drawImage(renderer.domElement, 0, 0, W, H);
    sharpCtx.globalCompositeOperation = "destination-in";
    sharpCtx.drawImage(maskSprite, fx - rx, fy - ry, rx * 2, ry * 2);
    g.drawImage(sharpCanvas, 0, 0);
  } else g.drawImage(renderer.domElement, 0, 0, W, H);
  g.save();
  const grad = g.createLinearGradient(0, 0, 0, 196);
  grad.addColorStop(0, "rgba(0,0,0,0.46)"); grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad; g.fillRect(0, 0, W, 196); g.restore();
  text("DIA MEROBEK SURAT WARISAN", W / 2, 44, 31, "#ffd21f", "#c1121f", 10);
  text("10 MILIAR DI DEPAN NOTARIS!", W / 2, 94, 33, "#ffd21f", "#c1121f", 10);
  text("DUNIA BLOXE", W / 2, 144, 26, "#ffffff", "#111", 6);
  if (big) text(big, 322, 240, big.length > 17 ? 38 : big.length > 12 ? 48 : 62, "#ffffff", "#b3121b", 12);
  const idx = STARTS.findIndex((s, i) => t >= s && t < s + DURS[i] + 0.35);
  if (idx >= 0) {
    const str = LINES[idx][1], size = 34, lines = wrap(str, 620, size), lh = 42, padY = 14;
    const boxH = lines.length * lh + padY * 2, boxW = 660, boxX = (W - boxW) / 2, boxY = 1120 - boxH;
    g.save(); g.fillStyle = "rgba(0,0,0,0.62)"; g.beginPath(); g.roundRect(boxX, boxY, boxW, boxH, 16); g.fill(); g.restore();
    lines.forEach((ln, i) => {
      g.font = `700 ${size}px Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillStyle = "#ffffff"; g.fillText(ln, W / 2, boxY + padY + lh / 2 + i * lh);
    });
  }
  return out.toDataURL("image/jpeg", 0.98);
};
(window as any).ready = true;
