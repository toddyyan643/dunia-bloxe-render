import * as THREE from "three";
import { Character, box, mat, type Pose } from "../../engine/app/src/anim/character";
import { PhysicsWorld, type Body, type StaticCollider } from "../../modul/physics";
import { newWalkState, updateWalk, type WalkState } from "../../modul/walk";
import { buildHairStyle, hairStyleByCode, SKIN_PEACH } from "../../modul/hairface";
import { applyOutfit, outfitByCode } from "../../modul/outfit";
import { ExpressionRig, type Emotion2 } from "../../modul/expression";
import { livingMotion, blendPoseOvershoot, reactionDelay } from "../../modul/motion";
import { GAZE_OFFSET, browTilt, makeTearStreams } from "../../modul/rain";
import { sign as kitSign } from "../../modul/ekspresi-hujan/kit";

/* ============================================================
 * DIA MENAHAN TANGIS DI UPACARA, SEMUA MENERTAWAKANNYA!
 * Genre: baper sedih + plot twist (SOUL: penjiwaan ditahan,
 * mata berkaca-kaca, tangis pecah hanya di puncak, akhir
 * membalik arti aturan MENANGIS = LEMAH -> MENANGIS = BERANI).
 * Pembuka narator: "Di dunia ini, yang menangis di depan
 * umum dianggap lemah."
 * Tokoh BARU: Arka H022 Poni Lurus Cokelat B434 Pramuka polos,
 * Bu Guru Sinta H113 Cepol Atas Hitam (sanggul rapi) B257
 * Batik Kuning bercorak, Pak Kepala H025 Quiff Cokelat B415 Jas.
 * Latar putih terang: lapangan upacara -> kelas -> jalan
 * kampung -> teras rumah. Motion lentur livingMotion().
 * ============================================================ */

const W = 720, H = 1280, DUR = 75;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setSize(720, 1280); renderer.setPixelRatio(1);
const MAX_ANISO = renderer.capabilities.getMaxAnisotropy();
const scene = new THREE.Scene();
scene.background = new THREE.Color("#f6f9fc");
scene.fog = new THREE.Fog("#f6f9fc", 110, 260);
scene.add(new THREE.HemisphereLight("#ffffff", "#e2e8ee", 2.05));
const sun = new THREE.DirectionalLight("#ffffff", 2.1); sun.position.set(-18, 24, 16); scene.add(sun);
const camera = new THREE.PerspectiveCamera(64, 9 / 16, 0.1, 320);
const fill = new THREE.DirectionalLight("#ffffff", 0.9); fill.position.set(1, 2, 3);
camera.add(fill, fill.target); fill.target.position.set(0, 0, -5); scene.add(camera);
const put = <T extends THREE.Object3D>(p: THREE.Object3D, o: T, x = 0, y = 0, z = 0): T => { o.position.set(x, y, z); p.add(o); return o; };
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const seg = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const lerp = THREE.MathUtils.lerp;
const faceTo = (x: number, z: number, tx: number, tz: number) => Math.atan2(tx - x, tz - z);
function flatBox(w: number, h: number, d: number, color: string, x: number, y: number, z: number) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); mesh.position.set(x, y, z); scene.add(mesh); return mesh;
}
function signBoard(text: string, w: number, bg = "#b3262e", fg = "#ffffff") {
  const sc = document.createElement("canvas"); sc.width = 1024; sc.height = 192;
  const c = sc.getContext("2d")!; c.fillStyle = bg; c.fillRect(0, 0, 1024, 192);
  c.fillStyle = fg; c.font = `900 ${text.length > 16 ? 58 : text.length > 11 ? 78 : 102}px Arial`; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(text, 512, 100);
  const tex = new THREE.CanvasTexture(sc); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = MAX_ANISO;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.1875), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
}

// ---------- dialog persis INFO + timing dari audio final ----------
const LINES: [string, string][] = [
  ["Narator", "Di dunia ini, yang menangis di depan umum dianggap lemah."],
  ["Arka", "Aku tidak akan menangis di upacara ini."],
  ["Bu Guru Sinta", "Arka, kenapa matamu berkaca-kaca?"],
  ["Pak Kepala Sekolah", "Anak lemah tidak pantas jadi pemimpin upacara!"],
  ["Arka", "Saya menahan tangis, bukan karena lemah, Pak."],
  ["Narator", "Semua menertawakannya, padahal dia baru kehilangan ayahnya."],
  ["Bu Guru Sinta", "Arka, ayahmu berpesan apa sebelum pergi?"],
  ["Arka", "Ayah bilang, berani itu tetap berdiri walau sedih."],
  ["Pak Kepala Sekolah", "Maafkan Bapak, kamu yang paling berani hari ini."],
  ["Arka", "Sekarang saya boleh menangis, Bu?"],
  ["Bu Guru Sinta", "Menangislah, Nak, kami semua di sini."],
  ["Pak Kepala Sekolah", "Hormat untuk Arka, pemimpin upacara kita!"],
  ["Narator", "Menangis bukan lemah, berani itu tetap berdiri."],
  ["Arka", "Kalau kalian suka animasi seperti ini, jangan lupa like, comment, dan share ya. Terima kasih."],
];
const STARTS = [0.3, 5.841, 10.107, 15.137, 20.531, 25.39, 32.341, 37.393, 43.261, 48.438, 52.217, 57.713, 62.848, 68.179];
const DURS = [4.32, 2.923, 3.809, 3.44, 3.271, 4.631, 3.587, 3.792, 3.712, 2.314, 3.542, 3.303, 3.743, 5.72];
const SPEAKER = ["arka", "arka", "sinta", "kepala", "arka", "arka", "sinta", "arka", "kepala", "arka", "sinta", "kepala", "arka", "arka"];
const TALKING = [false, true, true, true, true, false, true, true, true, true, true, true, false, true];
const BIG = ["MENANGIS = LEMAH", "AKU TIDAK AKAN MENANGIS", "MATAMU BERKACA-KACA?", "ANAK LEMAH!", "BUKAN KARENA LEMAH", "DIA BARU KEHILANGAN AYAHNYA", "PESAN AYAHMU?", "BERANI ITU TETAP BERDIRI", "MAAFKAN BAPAK", "BOLEH MENANGIS, BU?", "MENANGISLAH, NAK", "HORMAT UNTUK ARKA!", "MENANGIS = BERANI", "LIKE, COMMENT, SHARE!"];
const EMO: Record<string, Emotion2>[] = [
  { arka: "sad", sinta: "sad", kepala: "strict" },
  { arka: "determined", sinta: "sad", kepala: "strict" },
  { arka: "sad", sinta: "sad", kepala: "strict" },
  { arka: "nervous", sinta: "surprise", kepala: "angry" },
  { arka: "determined", sinta: "sad", kepala: "strict" },
  { arka: "grief", sinta: "sad", kepala: "surprise" },
  { arka: "sad", sinta: "sad", kepala: "sad" },
  { arka: "determined", sinta: "sad", kepala: "sad" },
  { arka: "surprise", sinta: "happy", kepala: "sad" },
  { arka: "sad", sinta: "happy", kepala: "happy" },
  { arka: "cry", sinta: "sad", kepala: "sad" },
  { arka: "cry", sinta: "happy", kepala: "determined" },
  { arka: "happy", sinta: "happy", kepala: "happy" },
  { arka: "happy", sinta: "happy", kepala: "happy" },
];

// ---------- dunia dasar ----------
const ground = new THREE.Mesh(new THREE.PlaneGeometry(280, 280), mat("#b9d6ab", 0.95));
ground.rotation.x = -Math.PI / 2; ground.position.set(5, -0.06, 0); scene.add(ground);
flatBox(200, 0.04, 5.5, "#8b939c", 5, 0.0, 8.5);
for (let x = -88; x < 98; x += 5) flatBox(1.6, 0.02, 0.2, "#ffd23a", x, 0.03, 8.5);
flatBox(200, 0.05, 1.9, "#e9e4d8", 5, 0.02, 5.3);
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
hill(-56, -88, 30, 30, "#8fbc8a"); hill(62, -92, 32, 34, "#84b184"); hill(2, -130, 48, 56, "#a8bfd4", true);
function tree(s: number) {
  const g = new THREE.Group(); put(g, box(0.46, 2.8, 0.46, "#6b4a33"), 0, 1.4, 0);
  const gr = ["#4f8f3a", "#5da443", "#3f7c33"];
  for (let i = 0; i < 15; i++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 0), mat(gr[i % 3], 0.9));
    put(g, m, Math.sin(i * 2.4) * 1.35 * ((i % 4) / 3), 3.0 + (i % 5) * 0.45, Math.cos(i * 2.4) * ((i % 3) / 2));
  }
  g.scale.setScalar(s); return g;
}
for (const [x, z, s] of [[-30, -3.4, 1.2], [-8.5, -3.2, 1.05], [8.2, -3.4, 1.1], [21.5, -3.2, 1.15], [42, -2, 1.25]] as const)
  put(scene, tree(s), x, 0, z);
function building(x: number, z: number, w: number, h: number, color: string, roof: string, sign?: string, signBg = "#b3262e") {
  put(scene, box(w, h, 8, color), x, h / 2, z);
  put(scene, box(w + 0.4, 1.0, 8.4, "#2a6b9e"), x, 0.5, z);
  for (const sd of [-1, 1]) { const rf = put(scene, box(w * 0.62, 0.45, 10, roof), x + sd * w * 0.26, h + 1.6, z); rf.rotation.z = -sd * 0.3; }
  if (sign) put(scene, signBoard(sign, Math.min(w * 0.82, 13), signBg), x, h - 1.7, z + 4.06);
  put(scene, box(3.0, 5.6, 0.3, "#5e3a1e"), x, 2.8, z + 4.05);
  put(scene, box(0.16, 0.6, 0.16, "#e8e8e8"), x + 1.1, 2.6, z + 4.28);
  for (const wx of [-w / 2 + 2.2, -w / 4, w / 4, w / 2 - 2.2]) {
    if (Math.abs(wx) < 2.4) continue;
    for (const wy of [4.4, 7.6]) {
      if (wy > h - 2.6) continue;
      put(scene, box(2.4, 2.7, 0.18, "#bfe3f2"), x + wx, wy, z + 4.06);
      put(scene, box(2.7, 0.24, 0.2, "#6b4a33"), x + wx, wy + 1.45, z + 4.08);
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

// murid latar sederhana (barisan upacara / saksi di teras)
interface Student { g: THREE.Group; armL: THREE.Group; armR: THREE.Group; head: THREE.Group; phase: number }
const students: Student[] = [];
function student(x: number, z: number, shirt: string, phase: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  put(g, box(0.85, 1.15, 0.5, shirt), 0, 1.55, 0);
  put(g, box(0.34, 1.0, 0.4, "#6e4f30"), -0.24, 0.5, 0);
  put(g, box(0.34, 1.0, 0.4, "#6e4f30"), 0.24, 0.5, 0);
  const head = new THREE.Group(); head.position.set(0, 2.55, 0); g.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 12), mat("#f6c9a0", 0.7));
  skull.scale.set(1, 0.95, 0.92); head.add(skull);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 10), mat("#241a16", 0.85));
  hair.scale.set(1.02, 0.62, 0.95); hair.position.set(0, 0.24, -0.05); head.add(hair);
  for (const sd of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mat("#1c1c22", 0.3));
    eye.position.set(sd * 0.16, 0.02, 0.42); head.add(eye);
  }
  const mkArm = (sd: number) => {
    const a = new THREE.Group(); a.position.set(sd * 0.52, 2.0, 0); g.add(a);
    put(a, box(0.26, 1.05, 0.3, shirt), 0, -0.45, 0);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), mat("#f6c9a0", 0.7));
    hand.position.set(0, -1.0, 0); a.add(hand);
    a.rotation.z = sd * 0.12; return a;
  };
  const s: Student = { g, armL: mkArm(-1), armR: mkArm(1), head, phase };
  students.push(s); return s;
}

// bendera merah putih berkibar lembut
const flagGroup = new THREE.Group();
let flagRed: THREE.Mesh, flagWhite: THREE.Mesh;
function flagPole(x: number, z: number, hgt: number, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  put(g, box(0.16, hgt, 0.16, "#c8d2da"), 0, hgt / 2, 0);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10),
    new THREE.MeshStandardMaterial({ color: "#c9a227", roughness: 0.3, metalness: 0.5 }));
  ball.position.y = hgt + 0.15; g.add(ball);
  put(g, box(1.7, 0.5, 1.7, "#e8e2d4"), 0, 0.25, 0);
  put(g, box(1.2, 0.45, 1.2, "#d8cfba"), 0, 0.7, 0);
  const flag = new THREE.Group(); flag.position.set(0.1, hgt - 0.85, 0); g.add(flag);
  const geo = new THREE.PlaneGeometry(3.4 * s, 0.85 * s, 16, 4);
  flagRed = new THREE.Mesh(geo.clone(), new THREE.MeshStandardMaterial({ color: "#d8232a", side: THREE.DoubleSide, roughness: 0.7 }));
  flagRed.position.set(1.7 * s, 0.43 * s, 0); flag.add(flagRed);
  flagWhite = new THREE.Mesh(geo.clone(), new THREE.MeshStandardMaterial({ color: "#ffffff", side: THREE.DoubleSide, roughness: 0.7 }));
  flagWhite.position.set(1.7 * s, -0.43 * s, 0); flag.add(flagWhite);
  flagGroup.add(flag); return g;
}

// ---------- latar 1: lapangan upacara (x=-18) ----------
{
  const hx = -18;
  flatBox(22, 0.06, 14, "#dfe8dd", hx, 0.03, -0.6);
  flatBox(16, 0.07, 9, "#eef3ea", hx, 0.04, 0.6);
  for (let i = 0; i < 5; i++) flatBox(15, 0.02, 0.16, "#ffffff", hx, 0.09, -2.6 + i * 1.7);
  building(hx, -13.5, 20, 12, "#fbfcfd", "#b3262e", "SEKOLAH", "#2563d8");
  building(hx - 15, -11, 9, 10, "#f7fafc", "#2563d8");
  building(hx + 15, -11, 9, 10, "#fdf6ec", "#1e9e5a");
  flagPole(hx + 4.6, -4.6, 11.5);
  // podium pemimpin upacara di samping Arka
  put(scene, box(1.5, 1.5, 1.1, "#8a5a2b"), hx - 2.1, 0.75, 1.9);
  put(scene, box(1.7, 0.16, 1.3, "#6b4a33"), hx - 2.1, 1.58, 1.9);
  // papan aturan dunia
  put(scene, box(0.2, 3.6, 0.2, "#6b4a33"), hx - 6.2, 1.8, -3.6);
  kitSign(5.4, 1.9, [
    { text: "MENANGIS = LEMAH", size: 64, color: "#b3262e", y: 0.38 },
    { text: "aturan di dunia ini", size: 40, color: "#444444", y: 0.74 },
  ], "#ffffff", scene, hx - 6.2, 4.6, -3.6);
  // barisan murid latar
  const shirts = ["#a9825a", "#f7f7f2", "#a9825a", "#f7f7f2", "#a9825a", "#f7f7f2", "#a9825a", "#f7f7f2"];
  for (let i = 0; i < 8; i++) student(hx - 7.7 + i * 2.2, -2.9, shirts[i], i * 0.9);
  for (let i = 0; i < 6; i++) student(hx - 6.6 + i * 2.6, -4.9, shirts[(i + 3) % 8], i * 1.3 + 0.4);
  potFlowers(hx - 8.6, 1.8); potFlowers(hx + 8.6, 1.8);
}
// ---------- latar 2: kelas (x=-1) ----------
{
  const hx = -1;
  flatBox(20, 0.06, 13, "#f3ede2", hx, 0.03, -0.6);
  put(scene, box(18, 11, 0.4, "#fdf6ec"), hx, 5.5, -8.2);
  put(scene, box(18, 1.1, 0.46, "#2563d8"), hx, 0.55, -8.15);
  put(scene, signBoard("KELAS 6", 5.5, "#2563d8"), hx - 5.2, 9.5, -7.9);
  // papan tulis
  put(scene, box(8.6, 4.4, 0.22, "#6b4a33"), hx + 1.6, 5.4, -7.95);
  kitSign(8.0, 3.9, [
    { text: "BERANI ITU", size: 84, color: "#ffffff", y: 0.3 },
    { text: "TETAP BERDIRI", size: 84, color: "#ffe27a", y: 0.58 },
    { text: "walau sedih", size: 48, color: "#d8f2e2", y: 0.82 },
  ], "#1e6b4a", scene, hx + 1.6, 5.4, -7.8);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 4.2),
    new THREE.MeshStandardMaterial({ color: "#dff2fb", transparent: true, opacity: 0.6, roughness: 0.15, side: THREE.DoubleSide }));
  put(scene, glass, hx - 6.4, 5.4, -7.95);
  put(scene, box(3.9, 0.28, 0.2, "#6b4a33"), hx - 6.4, 7.65, -7.93);
  mejaKayu(hx - 5.6, -2.2, 3.2, 1.5, 1.4); kursi(hx - 5.6, -3.6);
  mejaKayu(hx + 5.8, -2.2, 3.2, 1.5, 1.4); kursi(hx + 5.8, -3.6, "#a87a42");
  mejaKayu(hx, 3.4, 3.6, 1.6, 1.45);
  potFlowers(hx - 7.8, 0.6); potFlowers(hx + 7.8, 0.6);
  // foto ayah di meja kelas (penanda emosi)
  put(scene, box(1.15, 1.45, 0.12, "#6b4a33"), hx + 0.9, 2.25, 3.15).rotation.x = -0.12;
  put(scene, box(0.9, 1.2, 0.06, "#bfe3f2"), hx + 0.9, 2.25, 3.23).rotation.x = -0.12;
  const dadHead = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), mat("#f6c9a0", 0.7));
  put(scene, dadHead, hx + 0.9, 2.5, 3.3);
  put(scene, box(0.62, 0.55, 0.08, "#2563d8"), hx + 0.9, 1.95, 3.3);
}
// ---------- latar 3: jalan kampung (x=14) ----------
{
  const hx = 14;
  flatBox(22, 0.06, 13, "#eef3f6", hx, 0.03, -0.6);
  building(hx - 7.5, -10.5, 10, 11, "#f7fafc", "#b3262e", "WARUNG", "#1e9e5a");
  building(hx + 7.5, -10.5, 10, 12, "#fdf6ec", "#2563d8", "TOKO BUKU", "#b3262e");
  put(scene, tree(1.25), hx - 6.8, 0, -4.6);
  put(scene, tree(1.1), hx + 6.8, 0, -4.6);
  mejaKayu(hx - 5.4, -2.4, 2.6, 1.4, 1.35); kursi(hx - 5.4, -3.8);
  potFlowers(hx - 7.6, 1.4); potFlowers(hx + 7.6, 1.4);
  for (const lx of [hx - 4, hx + 4]) {
    put(scene, box(0.16, 5.4, 0.16, "#8a9aa8"), lx, 2.7, -3.8);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
    put(scene, lamp, lx, 5.6, -3.8);
  }
}
// ---------- latar 4: teras rumah (x=29) ----------
let boardBerani: THREE.Group;
{
  const hx = 29;
  flatBox(20, 0.06, 13, "#eef3f6", hx, 0.03, -0.6);
  put(scene, box(17, 11, 0.4, "#fbfcfd"), hx, 5.5, -8.2);
  put(scene, box(17, 1.1, 0.46, "#7a9ab0"), hx, 0.55, -8.15);
  for (const sd of [-1, 1]) { const rf = put(scene, box(10, 0.45, 11, "#b3262e"), hx + sd * 4.1, 12.4, -10.5); rf.rotation.z = -sd * 0.32; }
  const porchRoof = put(scene, box(18.4, 0.35, 6.8, "#a83a30"), hx, 8.6, -5.0); porchRoof.rotation.x = 0.1;
  for (const px of [hx - 8.2, hx + 8.2]) put(scene, box(0.55, 8.4, 0.55, "#8a5a2b"), px, 4.2, -2.2);
  const door = put(scene, box(2.8, 5.8, 0.3, "#7a4a26"), hx - 5.4, 2.9, -7.95); door.rotation.y = -0.4;
  put(scene, box(0.16, 0.55, 0.16, "#e8e8e8"), hx - 4.3, 2.7, -7.55);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.2),
    new THREE.MeshStandardMaterial({ color: "#dff2fb", transparent: true, opacity: 0.6, roughness: 0.15, side: THREE.DoubleSide }));
  put(scene, glass, hx + 5.2, 5.2, -7.95);
  put(scene, box(3.7, 0.28, 0.2, "#6b4a33"), hx + 5.2, 7.45, -7.93);
  kursi(hx - 4.6, 0.6); kursi(hx + 4.6, 0.6, "#a87a42");
  mejaKayu(hx + 5.8, 2.4, 2.4, 1.3, 1.35);
  potFlowers(hx - 7.2, -1.6); potFlowers(hx + 7.2, -1.6);
  // papan arti baru, muncul saat hormat
  boardBerani = new THREE.Group(); boardBerani.position.set(hx, 0, -4.2); scene.add(boardBerani);
  put(boardBerani, box(0.2, 3.8, 0.2, "#6b4a33"), -2.6, 1.9, 0);
  put(boardBerani, box(0.2, 3.8, 0.2, "#6b4a33"), 2.6, 1.9, 0);
  kitSign(6.6, 2.1, [
    { text: "MENANGIS = BERANI", size: 66, color: "#1e9e5a", y: 0.38 },
    { text: "berani itu tetap berdiri", size: 42, color: "#444444", y: 0.74 },
  ], "#fff7d6", boardBerani, 0, 4.9, 0);
  boardBerani.visible = false;
  // saksi murid di teras, ikut hormat di akhir
  for (let i = 0; i < 4; i++) student(hx - 6.6 + i * 1.9, -3.1, i % 2 ? "#f7f7f2" : "#a9825a", i * 1.1 + 2);
  for (let i = 0; i < 4; i++) student(hx + 3.4 + i * 1.9, -3.1, i % 2 ? "#a9825a" : "#f7f7f2", i * 1.4 + 3);
}

// ---------- tokoh: 3 aktor main ----------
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
    new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.18, depthWrite: false }));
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
const arka = actor("ours", "H022", "B434", 0.9);
const sinta = actor("girl", "H113", "B257", 0.97);
const kepala = actor("ours", "H025", "B415", 1.02);
arka.holdArm = "L"; // tangan kiri menggenggam sapu tangan ayahnya
const tears = makeTearStreams();
arka.c.head.add(tears.group);

// sapu tangan ayah: kain putih kecil di genggaman Arka, naik ke wajah saat tangis pecah
const hanky = new THREE.Group(); scene.add(hanky);
{
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.72, 6, 6),
    new THREE.MeshStandardMaterial({ color: "#ffffff", side: THREE.DoubleSide, roughness: 0.85 }));
  hanky.add(cloth);
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.1),
    new THREE.MeshStandardMaterial({ color: "#2563d8", side: THREE.DoubleSide, roughness: 0.85 }));
  stripe.position.set(0, -0.28, 0.012); hanky.add(stripe);
  const heart = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8),
    new THREE.MeshStandardMaterial({ color: "#e5488c", roughness: 0.6 }));
  heart.scale.set(1, 0.9, 0.35); heart.position.set(0.14, 0.12, 0.02); hanky.add(heart);
}
// kelopak bunga lembut di puncak haru (hormat + penutup)
const petals: THREE.Mesh[] = [];
for (let i = 0; i < 70; i++) {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.11),
    new THREE.MeshBasicMaterial({ color: ["#f2a7b8", "#ffffff", "#ffe27a"][i % 3], side: THREE.DoubleSide, transparent: true, opacity: 0.95 }));
  p.visible = false; scene.add(p); petals.push(p);
}

function applyProps(t: number, idx: number) {
  const S = STARTS;
  // bendera berkibar: gelombang sinus deterministik pada verteks
  for (const [mesh, phase] of [[flagRed, 0], [flagWhite, 0.4]] as const) {
    const pos = mesh.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      pos.setZ(i, Math.sin(x * 2.2 - t * 3.2 + phase) * 0.09 * (x / 1.7 + 0.5));
    }
    pos.needsUpdate = true;
  }
  // murid latar: diam hormat, menertawakan (baris 3-5), lalu hormat untuk Arka (baris 11+)
  const laugh = idx >= 3 && idx <= 5;
  const salute = idx >= 11;
  students.forEach((s, i) => {
    const atTeras = i >= 14;
    const active = atTeras ? idx >= 11 : idx <= 5;
    s.g.visible = true;
    const bob = laugh && active ? Math.abs(Math.sin(t * 7 + s.phase)) * 0.16 : Math.sin(t * 1.8 + s.phase) * 0.03;
    s.g.position.y = bob;
    s.head.rotation.z = laugh && active ? Math.sin(t * 6 + s.phase) * 0.16 : Math.sin(t * 1.4 + s.phase) * 0.04;
    s.head.rotation.x = laugh && active ? -0.22 + Math.sin(t * 7 + s.phase) * 0.1 : salute && atTeras ? -0.08 : 0.05;
    if (salute && atTeras) { // hormat: tangan kanan ke pelipis
      s.armR.rotation.set(-2.55, 0, -0.55);
      s.armL.rotation.set(0.05, 0, -0.12);
    } else if (laugh && active) { // menunjuk sambil tertawa
      s.armR.rotation.set(-1.35 + Math.sin(t * 7 + s.phase) * 0.18, 0, -0.3);
      s.armL.rotation.set(-0.7, 0, 0.5);
    } else {
      s.armR.rotation.set(Math.sin(t * 1.8 + s.phase) * 0.06, 0, -0.12);
      s.armL.rotation.set(-Math.sin(t * 1.8 + s.phase) * 0.06, 0, 0.12);
    }
  });
  // sapu tangan mengikuti genggaman Arka; naik ke wajah saat tangis pecah
  const [ax, az] = setPos(t, "arka");
  const cryRaise = idx === 10 ? seg(t, S[10] + 0.5, S[10] + 1.4) * (1 - seg(t, S[11] - 0.6, S[11])) : 0;
  const holdPos: [number, number, number] = [ax - 0.68, 2.05, az + 0.55];
  const facePos: [number, number, number] = [ax - 0.3, 3.05, az + 0.62];
  hanky.position.set(
    lerp(holdPos[0], facePos[0], cryRaise),
    lerp(holdPos[1], facePos[1], cryRaise) + Math.sin(t * 2.6) * 0.03,
    lerp(holdPos[2], facePos[2], cryRaise),
  );
  hanky.rotation.set(-0.25 + cryRaise * 0.3, 0.15, Math.sin(t * 3.1) * 0.1);
  // air mata hanya sebentar di puncak (baris 10-11 awal)
  const cryAge = idx === 10 ? t - S[10] - 0.45 : idx === 11 ? t - S[10] - 0.45 : -1;
  tears.update(cryAge >= 0 ? "cry" : "sad", Math.max(0, cryAge));
  // papan arti baru + kelopak saat hormat/penutup
  boardBerani.visible = t >= S[11] - 0.4;
  const petalOn = t >= S[11];
  petals.forEach((p, i) => {
    p.visible = petalOn;
    if (!petalOn) return;
    const fall = ((t * 0.32 + i * 0.29) % 1);
    p.position.set(29 - 7 + ((i * 1.53) % 14) + Math.sin(t * 1.6 + i) * 0.5, 8.4 - fall * 8.0, 0.8 + ((i * 0.71) % 3.2));
    p.rotation.set(t * 1.8 + i, t * 1.3 + i * 2, i);
  });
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
    { kind: "box", minX: -28, maxX: -8, minZ: -14.5, maxZ: -9.4, top: 12 },
    { kind: "box", minX: -10, maxX: 8, minZ: -9, maxZ: -7.8, top: 11 },
    { kind: "box", minX: 5, maxX: 23, minZ: -14.5, maxZ: -6.4, top: 12 },
    { kind: "box", minX: 20, maxX: 38, minZ: -9, maxZ: -7.8, top: 11 },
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
    a.c.setPuff(a.cheek * 0.18); // pipi pink halus tipis, bukan bentol
    a.hairGroup.rotation.z = a.hairSway;
    a.placed = false;
  }
}
// pose penjiwaan baper: ditahan, kecil, lalu lega
const salutePose = P({ armR: [-2.55, 0.25, -2.35], armL: [-0.75, 0.3, -1.25], torso: [0.03, 0, 0], head: [-0.06, 0, 0] });
const clutchPose = P({ armL: [-0.8, 0.35, -1.35], armR: [-0.55, 0.3, -1.1], torso: [0.1, 0, 0], head: [0.2, 0, 0.06] });
const bravePose = P({ armL: [-0.8, 0.35, -1.35], armR: [-0.25, 0.15, -0.4], torso: [-0.04, 0, 0], head: [-0.08, 0, 0] });
const cryPose = P({ armL: [-1.15, 0.45, -2.0], armR: [-1.0, 0.4, -1.7], torso: [0.24, 0, 0.05], head: [0.38, 0, 0.08] });
const askSoftPose = P({ armR: [-0.95, 0.3, -0.85], armL: [-0.8, 0.35, -1.35], torso: [0.12, 0.08, 0.04], head: [0.12, 0.12, 0.14] });
const sternPose = P({ armL: [0.15, 0.85, -1.15], armR: [0.15, 0.85, -1.15], torso: [0.05, 0, 0], head: [0.1, 0, 0] });
const pointPose = P({ armR: [-1.4, 0.15, -0.3], armL: [0.15, 0.85, -1.15], torso: [0.1, -0.12, 0], head: [0.12, -0.15, 0] });
const softenPose = P({ armL: [-0.85, 0.3, -0.75], armR: [-0.85, 0.3, -0.75], torso: [0.14, 0, 0.05], head: [0.14, 0, 0.12] });
const bowPose = P({ armL: [-0.4, 0.25, -0.6], armR: [-0.4, 0.25, -0.6], torso: [0.42, 0, 0], head: [0.3, 0, 0] });
const honorPose = P({ armR: [-2.55, 0.25, -2.35], armL: [0.05, 0.1, -0.1], torso: [-0.03, 0, 0], head: [-0.06, 0, 0] });
const ctaPose = P({ armR: [-1.5, 0.1, -0.15], armL: [-0.8, 0.35, -1.2], torso: [0.06, -0.06, 0] });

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
// Latar berpindah: lapangan upacara -> kelas -> jalan kampung -> teras rumah
const SETS: { t: number; pos: Record<string, [number, number]> }[] = [
  { t: 0, pos: { arka: [-18, 0.4], sinta: [-20.7, 0.0], kepala: [-15.3, 0.0] } },
  { t: STARTS[6], pos: { arka: [-1, 0.2], sinta: [-3.7, -0.1], kepala: [1.7, -0.1] } },
  { t: STARTS[9], pos: { arka: [14, 0.2], sinta: [11.3, -0.1], kepala: [16.7, -0.1] } },
  { t: STARTS[11], pos: { arka: [29, 0.7], sinta: [26.3, 0.4], kepala: [31.7, 0.4] } },
];
const WALK_DUR = 3.8;
function setPos(t: number, k: string): [number, number] {
  let i = 0; while (i < SETS.length - 1 && t >= SETS[i + 1].t) i++;
  if (i === 0) return SETS[0].pos[k];
  const a = SETS[i - 1].pos[k], b = SETS[i].pos[k];
  const delay = k === "arka" ? 0 : k === "sinta" ? 0.55 : 1.1;
  const kk = seg(t, SETS[i].t + delay, SETS[i].t + delay + WALK_DUR - 0.6);
  if (kk >= 1) return b;
  const off = k === "arka" ? 0 : k === "kepala" ? 3.6 : -3.6;
  const via: [number, number] = [(a[0] + b[0]) / 2 + off * 0.75, 3.6 + Math.abs(off) * 0.45];
  if (kk < 0.5) { const u = seg(kk, 0, 0.5); return [lerp(a[0], via[0], u), lerp(a[1], via[1], u)]; }
  const u = seg(kk, 0.5, 1); return [lerp(via[0], b[0], u), lerp(via[1], b[1], u)];
}
function moving(t: number): boolean { return SETS.some(s => s.t > 0 && t >= s.t && t < s.t + WALK_DUR); }

function update(t: number) {
  const idx = Math.max(0, STARTS.findIndex((s, i) => t >= s && (i === STARTS.length - 1 || t < STARTS[i + 1])));
  const speaker = SPEAKER[idx];
  applyProps(t, idx);
  const acts: Record<string, Actor> = { arka, sinta, kepala };
  const walk = moving(t);
  for (const k of Object.keys(acts)) {
    const a = acts[k];
    a.boost = k === speaker && !walk ? 0.5 : 0;
    const [x, z] = setPos(t, k);
    const other = k === "kepala" ? "arka" : k === "arka" ? "sinta" : "arka";
    const [ox, oz] = setPos(t, other);
    const ryFace = faceTo(x, z, ox, oz);
    let ry = walk
      ? faceTo(x, z, x + (setPos(t + 0.15, k)[0] - x), z + 0.4)
      : ryFace * (k === speaker ? 0.18 : 0.3);
    if (idx <= 1) ry = k === "arka" ? 0.04 : k === "sinta" ? 0.35 : -0.35; // hook dari depan
    if (k === "arka" && idx === 13) ry = 0.04;               // CTA ke kamera
    let pose = clutchPose;
    if (k === "arka") {
      if (idx <= 1) pose = salutePose;
      else if (idx === 2 || idx === 3 || idx === 5 || idx === 6) pose = clutchPose;
      else if (idx === 4 || idx === 7 || idx === 8) pose = bravePose;
      else if (idx === 9) pose = askSoftPose;
      else if (idx === 10 || idx === 11) pose = cryPose;
      else if (idx === 12) pose = bravePose;
      else pose = ctaPose;
    }
    if (k === "sinta") {
      if (idx <= 1) pose = sternPose;
      else if (idx === 2 || idx === 6) pose = softenPose;
      else if (idx === 10) pose = softenPose;
      else if (idx >= 11) pose = honorPose;
      else if (k !== speaker) pose = P({ armL: [-0.5, 0.3, -0.9], armR: [0.2, 0.3, -0.5], torso: [0.08, 0, 0.05], head: [0.14, 0, 0.09] });
    }
    if (k === "kepala") {
      if (idx <= 2) pose = sternPose;
      else if (idx === 3) pose = pointPose;
      else if (idx === 8) pose = bowPose;
      else if (idx >= 11) pose = honorPose;
      else if (k !== speaker) pose = idx >= 5 ? softenPose : sternPose;
    }
    const speaking = k === speaker && TALKING[idx];
    a.speaking = speaking; a.lineAge = t - STARTS[idx];
    a.lookYaw = Math.max(-0.7, Math.min(0.7, ryFace - ry));
    a.energy = idx === 3 || idx === 11 ? 1.2 : idx === 10 ? 0.75 : 0.85; // takaran baper: ditahan
    const emo = EMO[idx][k];
    if (a.lastEmo !== emo) { a.rig.setEmotion(emo, 220, t); a.lastEmo = emo; }
    const gazeDown = k === "arka" && (idx === 5 || idx === 10);
    const gz = gazeDown ? GAZE_OFFSET.down : GAZE_OFFSET.front;
    const bt = browTilt(emo);
    const fr = a.rig.update(t, { gx: Math.max(-1, Math.min(1, a.eyeYaw * 1.6 + gz.gx)), gy: gz.gy + bt.lift * 0.1 }, speaking);
    a.cheek = fr.cheek; a.breath = fr.breath; a.headTilt = fr.headTilt; a.hairSway = fr.hairSway;
    a.c.drawFace(fr.face);
    let px = x, pz = z;
    if (!speaking && !walk) {
      const back = Math.exp(-a.lineAge * 2.2) * 0.2;
      const dx = x - ox, dz = z - oz, dl = Math.hypot(dx, dz) || 1; px += dx / dl * back; pz += dz / dl * back;
    }
    if (walk) placeWalk(a, px, pz, ry);
    else place(a, px, pz, ry, pose);
  }
  applyPhysics(t);
  // ---------- kamera sinematik pembicara dari depan ----------
  const S = STARTS;
  const CIN: CamKey[] = [
    [0, [-18, 3.6, 6.2], [-18, 2.9, 0.4]],                    // HOOK close-up wajah Arka berkaca-kaca
    [2.2, [-18, 3.7, 6.6], [-18, 2.85, 0.4]],
    [4.2, [-18, 5.2, 13.6], [-18.1, 2.4, -0.6]],             // pull-back wide lapangan + bendera + barisan
    [S[1], [-18, 3.6, 7.6], [-18, 2.4, 0.6]],
    [S[6], [-11.5, 5.6, 12.5], [-12.5, 2.2, 0.6]],
    [S[6] + 2.0, [-5.5, 5.2, 12.8], [-6.0, 2.2, 1.0]],
    [S[9], [5.5, 5.4, 12.5], [4.5, 2.2, 1.0]],
    [S[9] + 2.0, [11.5, 4.9, 11.5], [11.5, 2.2, 0.8]],
    [S[11], [21.5, 5.4, 12.0], [20.5, 2.2, 0.6]],
    [S[11] + 2.0, [26.5, 4.8, 11.2], [26.5, 2.2, 1.0]],
    [S[13] + 4.4, [28.8, 4.5, 10.6], [29.0, 2.3, 1.0]],
    [DUR, [28.8, 4.2, 11.8], [29.0, 2.4, 1.0]],
  ];
  const [cp, cl] = camPath(t, CIN);
  const [spx, spz] = setPos(t, speaker);
  const FACE_IDX = [1, 9, 10];
  const closeOf = (k: string, tt: number, lineIdx = idx): [[number, number, number], [number, number, number]] => {
    const [ax, az] = setPos(tt, k);
    if (FACE_IDX.includes(lineIdx)) return [[ax, 3.55, az + 4.6], [ax, 3.0, az]];
    return [[ax, 3.4, az + 6.6], [ax, 2.25, az]];             // full body utuh
  };
  let camP: [number, number, number] = cp, camL: [number, number, number] = cl;
  if (t >= S[1] && t < S[13] + 4.4 && !moving(t)) {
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
      const dist2 = Math.max(8.4, sep * 2.1 + 3.8);
      camP = [lerp(camP[0], mx, f), lerp(camP[1], 3.5, f), lerp(camP[2], mz + dist2, f)];
      camL = [lerp(camL[0], mx, f), lerp(camL[1], 2.3, f), lerp(camL[2], mz, f)];
    };
    if (idx === 7) twoShot("arka", "sinta", S[7] + 1.2, S[8]);        // berdua full body di kelas
    if (idx === 10) twoShot("sinta", "arka", S[10] + 1.6, S[11]);     // tangis pecah berdua
    if (idx === 5) { // INSERT sapu tangan ayah di genggaman + barisan tertawa di belakang
      const f = seg(t, S[5] + 0.6, S[5] + 1.3) * (1 - seg(t, S[6] - 0.9, S[6] - 0.2));
      if (f > 0) {
        camP = [lerp(camP[0], -18.4, f), lerp(camP[1], 3.1, f), lerp(camP[2], 6.4, f)];
        camL = [lerp(camL[0], -18.3, f), lerp(camL[1], 2.35, f), lerp(camL[2], 0.7, f)];
      }
    }
    if (idx === 12) { // wide papan MENANGIS = BERANI + semua hormat
      const f = seg(t, S[12] + 0.5, S[12] + 1.3) * (1 - seg(t, S[13] - 0.8, S[13] - 0.1));
      if (f > 0) {
        camP = [lerp(camP[0], 29, f), lerp(camP[1], 4.6, f), lerp(camP[2], 13.2, f)];
        camL = [lerp(camL[0], 29, f), lerp(camL[1], 3.0, f), lerp(camL[2], -1.2, f)];
      }
    }
    if (idx === 4) { // samping SEBENTAR saja, utama tetap depan
      const f = seg(t, S[4] + 0.6, S[4] + 1.2) * (1 - seg(t, S[4] + 1.8, S[4] + 2.4));
      camP = [camP[0] + f * 2.3, camP[1], camP[2] - f * 1.0];
    }
  } else if (moving(t)) {
    // tracking berjalan depan -> samping seperti pemain sepakbola + drone aerial sebentar
    const wStart = Math.max(...SETS.filter(s2 => s2.t > 0 && t >= s2.t).map(s2 => s2.t));
    const wp = Math.min(1, (t - wStart) / WALK_DUR);
    const ang = wp * 1.1;
    const drone = Math.sin(wp * Math.PI);
    const dist = 6.6 + drone * 5.4;
    camP = [spx + Math.sin(ang) * dist, 3.4 + drone * 5.2, spz + Math.cos(ang) * dist];
    camL = [spx, 2.1, spz];
  } else if (t >= S[13] + 4.4) {
    const [bp, bl] = closeOf("arka", t);
    const f = seg(t, S[13] + 4.4, S[13] + 5.9);
    camP = [lerp(bp[0], cp[0], f), lerp(bp[1], cp[1], f), lerp(bp[2], cp[2], f)];
    camL = [lerp(bl[0], cl[0], f), lerp(bl[1], cl[1], f), lerp(bl[2], cl[2], f)];
  }
  camera.position.set(camP[0], camP[1], camP[2]);
  camera.lookAt(camL[0], camL[1], camL[2]);
  (window as any).focusPoint = [spx, 2.3, spz];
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
  text("DIA MENAHAN TANGIS DI UPACARA,", W / 2, 44, 30, "#ffd21f", "#c1121f", 10);
  text("SEMUA MENERTAWAKANNYA!", W / 2, 94, 32, "#ffd21f", "#c1121f", 10);
  text("DUNIA BLOXE", W / 2, 144, 26, "#ffffff", "#111", 6);
  if (big) text(big, 322, 240, big.length > 19 ? 34 : big.length > 13 ? 44 : 58, "#ffffff", "#b3121b", 12);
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
