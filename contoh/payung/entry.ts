import * as THREE from "three";
import { Character, box, mat, type Pose } from "../../engine/app/src/anim/character";
import { PhysicsWorld, type Body, type StaticCollider } from "../../modul/physics";
import { newWalkState, updateWalk, type WalkState } from "../../modul/walk";
import { buildHairStyle, hairStyleByCode, SKIN_PEACH } from "../../modul/hairface";
import { applyOutfit, outfitByCode } from "../../modul/outfit";
import { ExpressionRig, type Emotion2 } from "../../modul/expression";

/* ============================================================
 * PAYUNG KUNING INI SELALU DIBUKA WALAU TIDAK HUJAN!
 * Episode Three.js DUNIA BLOXE, pola contoh/kunci.
 * 3 aktor main BARU, katalog rambut/baju/ekspresi baru:
 *   Bima      rambut H029 Spiky Jabrik cokelat tua (cowok pendek),
 *             baju B272 Batik Toska motif batik (tas selempang)
 *   Laras     rambut H148 Panjang Ikal merah tembaga aksen pita,
 *             baju B198 Cardigan Pink Fanta motif bunga + rok (kalung)
 *   Pak Wiryo rambut H005 Quiff Dewasa hitam pekat,
 *             baju B094 Kemeja Hijau Daun motif batik (kacamata)
 * Pilihan outfit: SATU outfit harian bercorak per tokoh untuk semua
 * adegan (applyOutfit sekali saja); adegan sekolah tetap terbaca
 * dari gerbang + papan SEKOLAH + tiang bendera, bukan seragam.
 * Payung kuning signature prop di tangan kanan Bima sepanjang film:
 * dibuka dramatis detik pertama, ditutup saat tiba di teras rumah
 * Pak Wiryo, dibuka lagi callback saat Laras menyebutnya.
 * Latar berpindah: gerbang sekolah -> jalan kampung -> warung ->
 * teras rumah Pak Wiryo. Latar putih terang bersih.
 * ============================================================ */

const W = 720, H = 1280, DUR=75;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setSize(720, 1280); renderer.setPixelRatio(1);
const MAX_ANISO = renderer.capabilities.getMaxAnisotropy();
const scene = new THREE.Scene();
scene.background = new THREE.Color("#f4f8fb"); // putih terang bersih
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
  c.fillStyle = fg; c.font = "900 104px Arial"; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(text, 512, 100);
  const tex = new THREE.CanvasTexture(sc); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = MAX_ANISO;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.1875), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
}

// ---------- dialog + timing PLACEHOLDER (ganti STARTS/DURS dari audio final) ----------
const LINES: [string, string][] = [
  ["Narator", "Setiap pagi, Bima membuka payung kuning ini, padahal langit cerah."],
  ["Laras", "Kamu kenapa sih, hujan saja tidak?"],
  ["Bima", "Biar kamu gampang menemukan aku di keramaian."],
  ["Pak Wiryo", "Heh, payung itu jangan dipakai main-main!"],
  ["Laras", "Ayah, Bima cuma mengantar saya sampai gerbang."],
  ["Narator", "Bertahun-tahun, payung kuning itu selalu terbuka."],
  ["Bima", "Sekarang aku kerja di kota, tapi payung ini tetap kubawa."],
  ["Laras", "Aku juga menyimpan foto kita di bawah payung ini."],
  ["Pak Wiryo", "Nak, dulu Ayah galak karena Ayah tahu kalian serius."],
  ["Bima", "Pak, izinkan saya melamar Laras hari ini."],
  ["Laras", "Payungnya dibuka lagi, padahal tidak hujan."],
  ["Pak Wiryo", "Buka saja, biar semua orang tahu kalian pulang."],
  ["Narator", "Payung kuning itu bukan penahan hujan, tapi penanda pulang."],
  ["Bima", "Kalau kalian suka animasi seperti ini, jangan lupa like, comment, dan share ya. Terima kasih."],
];
// Timing final dari audio_final.wav (75 dtk). SETS/kamera/payung di bawah
// diturunkan dari STARTS, jadi cukup ganti dua array ini (+ SPEAKER bila perlu).
const STARTS = [0.3, 6.984, 10.848, 15.353, 20.183, 24.845, 29.914, 36.019, 40.774, 46.362, 50.867, 55.772, 60.528, 67.26];
const DURS = [6.134, 3.364, 3.855, 4.33, 3.962, 4.419, 5.555, 4.105, 4.988, 3.955, 4.305, 4.056, 6.082, 6.864];
// SPEAKER visual: baris narator menyorot Bima + payungnya.
const SPEAKER = ["bima", "laras", "bima", "wiryo", "laras", "bima", "bima", "laras", "wiryo", "bima", "laras", "wiryo", "bima", "bima"];
// Mulut hanya bergerak saat tokohnya sendiri yang bicara (narator: tidak).
const TALKING = [false, true, true, true, true, false, true, true, true, true, true, true, false, true];
const BIG = ["PAYUNG KUNING DIBUKA!", "HUJAN SAJA TIDAK?", "BIAR GAMPANG KETEMU!", "JANGAN MAIN-MAIN!",
  "CUMA MENGANTAR, YAH!", "BERTAHUN-TAHUN TERBUKA!", "TETAP KUBAWA KE KOTA!", "FOTO DI BAWAH PAYUNG!",
  "AYAH TAHU KALIAN SERIUS", "IZINKAN SAYA MELAMAR!", "DIBUKA LAGI!", "BIAR SEMUA TAHU PULANG!",
  "PENANDA PULANG!", "LIKE, COMMENT, SHARE!"];
// Emosi per baris per aktor (ExpressionRig: blink/pupil/napas/partikel hidup).
const EMO: { bima: Emotion2; laras: Emotion2; wiryo: Emotion2 }[] = [
  { bima: "shy", laras: "surprise", wiryo: "strict" },        // 1 narator: payung dibuka
  { bima: "shy", laras: "surprise", wiryo: "strict" },        // 2 Laras bertanya
  { bima: "love", laras: "shy", wiryo: "strict" },            // 3 Bima menjawab
  { bima: "nervous", laras: "nervous", wiryo: "angry" },      // 4 Pak Wiryo menegur
  { bima: "shy", laras: "determined", wiryo: "strict" },      // 5 Laras membela
  { bima: "determined", laras: "happy", wiryo: "neutral" },   // 6 narator: bertahun-tahun
  { bima: "determined", laras: "love", wiryo: "neutral" },    // 7 Bima kerja di kota
  { bima: "surprise", laras: "love", wiryo: "happy" },        // 8 Laras menyimpan foto
  { bima: "surprise", laras: "cry", wiryo: "grief" },         // 9 Pak Wiryo haru menyesal
  { bima: "nervous", laras: "surprise", wiryo: "strict" },    // 10 Bima melamar
  { bima: "love", laras: "laugh", wiryo: "happy" },           // 11 payung dibuka lagi
  { bima: "happy", laras: "happy", wiryo: "laugh" },          // 12 Pak Wiryo merestui
  { bima: "love", laras: "love", wiryo: "cry" },              // 13 narator: penanda pulang
  { bima: "happy", laras: "laugh", wiryo: "happy" },          // 14 CTA
];

// ---------- dunia: tanah, jalan terhubung, bukit, pohon ----------
const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), mat("#b9d6ab", 0.95));
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; scene.add(ground);
flatBox(170, 0.04, 5.5, "#6a7078", 0, 0.0, 9.5);                    // jalan utama depan semua latar
for (let x = -80; x < 84; x += 5) flatBox(1.6, 0.02, 0.2, "#ffd23a", x, 0.03, 9.5);
flatBox(170, 0.05, 1.7, "#e9e4d8", 0, 0.02, 6.2);                    // trotoar
flatBox(5.5, 0.04, 60, "#6a7078", -40, 0.0, -6); flatBox(5.5, 0.04, 60, "#6a7078", 46, 0.0, -6);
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
hill(-52, -84, 30, 30, "#8fbc8a"); hill(56, -88, 32, 34, "#84b184"); hill(2, -124, 48, 56, "#a8bfd4", true);
function tree(s: number) {
  const g = new THREE.Group(); put(g, box(0.42, 2.8, 0.42, "#6b4a33"), 0, 1.4, 0);
  const gr = ["#4f8f3a", "#5da443", "#3f7c33"];
  for (let i = 0; i < 13; i++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 0), mat(gr[i % 3], 0.9));
    put(g, m, Math.sin(i * 2.4) * 1.1 * ((i % 4) / 3), 3 + (i % 5) * 0.36, Math.cos(i * 2.4) * ((i % 3) / 2));
  }
  g.scale.setScalar(s); return g;
}
// QA: pohon HANYA di belakang aktor (z negatif) / jauh di ujung, tidak pernah
// di antara kamera dan pembicara (dulu pohon 20,5/3,4 menutup Bima melamar ~dtk 48).
for (const [x, z, s] of [[-33, 2, 1.25], [-6.5, -2.9, 1.05], [7.8, -2.7, 1.15], [20.5, -3.1, 1.2], [38, 2, 1.25], [-26, -16, 1.2]] as const)
  put(scene, tree(s), x, 0, z);
// lampu jalan putih di BELAKANG aktor (z=-3), x di celah antar posisi aktor:
// dulu di trotoar z=6,2 tiangnya menutup Laras di tengah frame ~dtk 38.
for (const lx of [-24, -10, 4, 18, 34]) {
  put(scene, box(0.16, 5.2, 0.16, "#8a9aa8"), lx, 2.6, -3.0);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
  put(scene, lamp, lx, 5.4, -3.0);
}

// ---------- latar 1: gerbang sekolah (x=-18) ----------
{
  // gedung sekolah besar tinggi di belakang gerbang
  put(scene, box(26, 12, 8, "#fbfcfd"), -18, 6, -13);
  put(scene, box(26.4, 1.1, 8.4, "#2a6b9e"), -18, 0.55, -13);
  for (const sd of [-1, 1]) { const rf = put(scene, box(14.6, 0.45, 10, "#b3262e"), -18 + sd * 6.2, 13.6, -13); rf.rotation.z = -sd * 0.3; }
  put(scene, signBoard("SEKOLAH", 11, "#2a6b9e"), -18, 9.2, -8.9);
  for (const wx of [-26.5, -22.5, -13.5, -9.5]) for (const wy of [4.2, 7.4]) {
    put(scene, box(2.6, 2.8, 0.18, "#bfe3f2"), wx, wy, -8.92);
    put(scene, box(2.9, 0.24, 0.2, "#6b4a33"), wx, wy + 1.5, -8.9);
    put(scene, box(0.2, 2.8, 0.2, "#6b4a33"), wx, wy, -8.9);
  }
  put(scene, box(3.0, 5.6, 0.3, "#5e3a1e"), -18, 2.8, -8.9);          // pintu utama lega
  put(scene, box(0.16, 0.6, 0.16, "#e8e8e8"), -16.9, 2.6, -8.68);
  // halaman + jalan masuk gerbang
  flatBox(30, 0.06, 5.4, "#e9e4d8", -18, 0.03, -6.6);
  flatBox(5.2, 0.07, 11, "#dfe6ea", -18, 0.035, -1.5);
  // pagar besi + gerbang terbuka (aktor di depan pagar, tidak tembus)
  const fence = (x0: number, x1: number) => {
    put(scene, box(x1 - x0, 0.16, 0.14, "#3a4a56"), (x0 + x1) / 2, 2.45, -4.5);
    put(scene, box(x1 - x0, 0.14, 0.12, "#3a4a56"), (x0 + x1) / 2, 0.7, -4.5);
    for (let x = x0 + 0.4; x < x1; x += 0.85) put(scene, box(0.11, 2.5, 0.11, "#4a5a66"), x, 1.25, -4.5);
    put(scene, box(x1 - x0, 0.5, 0.4, "#e8eef2"), (x0 + x1) / 2, 0.25, -4.5);
  };
  fence(-32, -20.6); fence(-15.4, -4);
  for (const px of [-20.6, -15.4]) {                                  // pilar gerbang + bola atas
    put(scene, box(0.85, 4.4, 0.85, "#2a6b9e"), px, 2.2, -4.5);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), mat("#ffd21f", 0.4));
    put(scene, ball, px, 4.75, -4.5);
  }
  for (const sd of [-1, 1]) {                                         // daun gerbang terbuka ke dalam
    const gate = new THREE.Group(); gate.position.set(-18 + sd * 2.55, 0, -4.5); gate.rotation.y = sd * 1.9; scene.add(gate);
    put(gate, box(2.5, 0.14, 0.1, "#3a4a56"), -sd * 1.25, 2.35, 0);
    put(gate, box(2.5, 0.14, 0.1, "#3a4a56"), -sd * 1.25, 0.65, 0);
    for (let i = 0; i < 5; i++) put(gate, box(0.1, 2.3, 0.1, "#4a5a66"), -sd * (0.3 + i * 0.48), 1.35, 0);
  }
  // tiang bendera merah-putih di halaman
  put(scene, box(0.14, 9.5, 0.14, "#c8d2da"), -9.8, 4.75, -7.6);
  put(scene, box(2.3, 0.75, 0.06, "#d92b2b"), -8.6, 8.9, -7.6);
  put(scene, box(2.3, 0.75, 0.06, "#ffffff"), -8.6, 8.15, -7.6);
}

// ---------- latar 2: jalan kampung, rumah berdempetan (x=-1) ----------
function neighborHouse(x: number, z: number, w: number, h: number, color: string, roof: string) {
  put(scene, box(w, h, 8, color), x, h / 2, z);
  for (const sd of [-1, 1]) { const rf = put(scene, box(w * 0.62, 0.4, 9.6, roof), x + sd * w * 0.26, h + 1.5, z); rf.rotation.z = -sd * 0.34; }
  put(scene, box(2.2, 5.4, 0.25, "#6b4a33"), x - 1.4, 2.7, z + 4.05);
  put(scene, box(0.14, 0.5, 0.14, "#e8e8e8"), x - 0.6, 2.5, z + 4.22);
  for (const wx of [1.2, 3.4]) {
    if (x + wx > x + w / 2 - 1) continue;
    put(scene, box(1.9, 2.5, 0.18, "#bfe3f2"), x + wx - 0.6, 5.4, z + 4.05);
    put(scene, box(2.2, 0.22, 0.2, "#6b4a33"), x + wx - 0.6, 6.75, z + 4.06);
  }
  put(scene, box(w * 0.9, 0.5, 0.7, "#b3262e"), x, 2.6, z + 4.2);      // pot bunga jendela
  for (let i = 0; i < 6; i++) {
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mat(["#e86a9a", "#f2c14e", "#d94f30"][i % 3], 0.8));
    put(scene, fl, x - w * 0.36 + i * w * 0.145, 3.0, z + 4.2);
  }
}
neighborHouse(-8.5, -7.5, 7.4, 10, "#f7fafc", "#b3262e");
neighborHouse(-1, -8, 7.4, 11, "#eef6ee", "#7a9ab0");
neighborHouse(6.5, -7.5, 7.4, 9.5, "#fdf3f3", "#8a6a4a");
neighborHouse(-38, -8, 12, 11, "#f7fafc", "#7a9ab0");                   // pengisi kota jauh
neighborHouse(44, -9, 13, 12, "#eef6ee", "#b3262e");

// ---------- latar 3: warung (x=14) ----------
{
  const wx = 14;
  flatBox(13, 0.1, 7, "#e8eef2", wx, 0.05, -3.4);                     // lantai warung terang
  put(scene, box(11, 8.5, 0.4, "#fbfcfd"), wx, 4.25, -7.4);            // dinding belakang
  put(scene, box(11, 1.0, 0.45, "#2a6b4f"), wx, 8.9, -7.4);
  for (const px of [wx - 5.2, wx + 5.2]) put(scene, box(0.5, 7.6, 0.5, "#8a5a2b"), px, 3.8, -2.6);
  const awn = put(scene, box(12.4, 0.3, 6.4, "#2a6b4f"), wx, 7.9, -4.8); awn.rotation.x = 0.16;
  for (let i = 0; i < 8; i++) {                                       // garis awning putih-hijau
    const stripe = put(scene, box(0.8, 0.34, 6.4, i % 2 ? "#ffffff" : "#ffd21f"), wx - 5.4 + i * 1.55, 7.92, -4.8);
    stripe.rotation.x = 0.16;
  }
  put(scene, signBoard("WARUNG", 7.5, "#2a6b4f"), wx, 6.05, -2.35);
  // etalase kaca + rak jajanan warna-warni di belakang meja kasir
  put(scene, box(7.6, 2.2, 1.4, "#a87a42"), wx - 0.8, 1.15, -5.6);     // meja etalase
  const glass = new THREE.Mesh(new THREE.BoxGeometry(7.4, 1.7, 1.25),
    new THREE.MeshStandardMaterial({ color: "#dff2fb", transparent: true, opacity: 0.38, roughness: 0.15 }));
  put(scene, glass, wx - 0.8, 3.15, -5.6);
  const snackCols = ["#e5488c", "#f0b928", "#2563d8", "#1e9e5a", "#ff7a1a", "#6a2fb8"];
  for (let i = 0; i < 9; i++) put(scene, box(0.62, 0.85, 0.5, snackCols[i % 6]), wx - 4.0 + i * 0.82, 2.75, -5.6);
  for (let i = 0; i < 9; i++) put(scene, box(0.55, 0.7, 0.45, snackCols[(i + 3) % 6]), wx - 4.0 + i * 0.82, 3.65, -5.6);
  for (let r = 0; r < 3; r++) {                                       // rak dinding: toples + botol
    put(scene, box(8.6, 0.16, 0.7, "#8a5a2b"), wx, 4.6 + r * 1.35, -6.9);
    for (let i = 0; i < 8; i++) {
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.85, 12), mat(snackCols[(i + r) % 6], 0.35));
      put(scene, jar, wx - 3.7 + i * 1.05, 5.1 + r * 1.35, -6.9);
    }
  }
  // gantungan sachet jajanan di tiang kanan
  for (let i = 0; i < 6; i++) put(scene, box(0.55, 0.7, 0.06, snackCols[i % 6]), wx + 4.55, 5.6 - i * 0.78, -2.75);
  // meja + kursi pelanggan di samping (tidak menutupi aktor)
  for (const [tx, tz] of [[wx - 4.6, -1.2], [wx + 4.8, -1.4]] as const) {
    put(scene, box(2.2, 0.16, 1.5, "#a87a42"), tx, 1.35, tz);
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      put(scene, box(0.14, 1.3, 0.14, "#6b4a33"), tx + sx * 0.9, 0.65, tz + sz * 0.58);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.34, 12), mat("#ffffff", 0.4));
    put(scene, cup, tx + 0.4, 1.6, tz);
    put(scene, box(1.1, 0.14, 1.0, "#7ab0c8"), tx, 0.92, tz + 1.35);
    put(scene, box(1.1, 1.3, 0.12, "#5e94ae"), tx, 1.75, tz + 1.85);
  }
  // krat botol + tabung gas di sudut kiri
  put(scene, box(1.5, 0.9, 1.1, "#2563d8"), wx - 5.6, 0.45, -4.6);
  for (let i = 0; i < 4; i++) {
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.75, 10), mat("#7ac0e8", 0.3));
    put(scene, bottle, wx - 6.0 + (i % 2) * 0.7, 1.25, -4.85 + Math.floor(i / 2) * 0.55);
  }
  const gas = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.5, 16), mat("#1e9e5a", 0.5));
  put(scene, gas, wx + 5.9, 0.75, -5.2);
}

// ---------- latar 4: teras rumah Pak Wiryo (x=29) ----------
{
  const hx = 29;
  flatBox(17, 0.16, 5.6, "#e8eef2", hx, 0.08, -3.6);                  // lantai teras
  put(scene, box(16, 11, 0.4, "#fbfcfd"), hx, 5.5, -8.2);              // dinding depan
  put(scene, box(16, 1.1, 0.46, "#7a9ab0"), hx, 0.55, -8.15);
  for (const sd of [-1, 1]) { const rf = put(scene, box(9.6, 0.45, 11, "#b3262e"), hx + sd * 3.9, 12.4, -10.5); rf.rotation.z = -sd * 0.32; }
  const porchRoof = put(scene, box(17.4, 0.35, 6.2, "#a83a30"), hx, 8.4, -5.2); porchRoof.rotation.x = 0.1;
  for (const px of [hx - 7.8, hx + 7.8]) put(scene, box(0.55, 8.2, 0.55, "#8a5a2b"), px, 4.1, -2.4);
  put(scene, box(2.6, 5.8, 0.3, "#7a4a26"), hx, 2.9, -7.95);           // pintu lega
  put(scene, box(2.0, 2.2, 0.1, "#8a5a2b"), hx, 4.3, -7.78);
  put(scene, box(0.16, 0.55, 0.16, "#e8e8e8"), hx + 0.9, 2.7, -7.7);
  for (const wx of [hx - 5.2, hx + 5.2]) {                             // jendela besar berkaca
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.2),
      new THREE.MeshStandardMaterial({ color: "#dff2fb", transparent: true, opacity: 0.6, roughness: 0.15, side: THREE.DoubleSide }));
    put(scene, glass, wx, 5.6, -7.95);
    put(scene, box(3.7, 0.28, 0.2, "#6b4a33"), wx, 7.85, -7.93);
    put(scene, box(3.7, 0.28, 0.2, "#6b4a33"), wx, 3.35, -7.93);
    put(scene, box(0.22, 4.4, 0.2, "#6b4a33"), wx, 5.6, -7.93);
    put(scene, box(3.9, 0.5, 0.8, "#b3262e"), wx, 2.85, -7.8);
    for (let i = 0; i < 5; i++) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat(["#e86a9a", "#f2c14e", "#d94f30"][i % 3], 0.8));
      put(scene, fl, wx - 1.5 + i * 0.75, 3.3, -7.75);
    }
  }
  // meja teh + kursi teras di kanan, pot tanaman di kiri
  put(scene, box(2.4, 0.16, 1.5, "#8a5a2b"), hx + 5.6, 1.35, -4.6);
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    put(scene, box(0.14, 1.3, 0.14, "#6b4a33"), hx + 5.6 + sx * 1.0, 0.65, -4.6 + sz * 0.6);
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), mat("#c0c8d0", 0.35));
  put(scene, pot, hx + 5.1, 1.72, -4.6);
  for (let i = 0; i < 3; i++) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 12), mat("#ffffff", 0.4));
    put(scene, cup, hx + 5.85 + i * 0.42, 1.6, -4.9 + i * 0.3);
  }
  for (const [cx, cz] of [[hx + 3.4, -4.6], [hx + 5.6, -3.1]] as const) {
    put(scene, box(1.2, 0.14, 1.1, "#a87a42"), cx, 0.92, cz);
    put(scene, box(1.2, 1.4, 0.13, "#8a5a2b"), cx, 1.8, cz - 0.55);
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      put(scene, box(0.13, 0.92, 0.13, "#6b4a33"), cx + sx * 0.48, 0.46, cz + sz * 0.44);
  }
  for (const px of [hx - 7.0, hx + 7.0]) {
    const potM = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.45, 0.9, 14), mat("#b3262e", 0.8));
    put(scene, potM, px, 0.45, -2.6);
    for (let i = 0; i < 7; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.7, 7), mat("#4f8f3a", 0.8));
      leaf.rotation.z = Math.sin(i * 2.2) * 0.5;
      put(scene, leaf, px + Math.cos(i * 2.2) * 0.28, 1.6, -2.6 + Math.sin(i * 2.2) * 0.28);
    }
  }
  const porchLamp = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
  put(scene, porchLamp, hx, 6.9, -7.6);
  const porchLight = new THREE.PointLight("#ffffff", 40, 20, 1.6);
  porchLight.position.set(hx, 6.6, -6.2); scene.add(porchLight);
}

// ---------- tokoh: hanya 3 aktor main, katalog rambut/baju baru ----------
const base = (): Pose => ({ armL: [0, 0.08, -0.05], armR: [0, 0.08, -0.05], legL: [0, 0], legR: [0, 0], torso: [0, 0, 0], head: [0, 0, 0], hipY: 1.5 });
const P = (p: Partial<Pose>): Pose => ({ ...base(), ...p });
interface Actor {
  c: Character; seed: number; body: Body; ry: number; pose: Pose; placed: boolean;
  blob: THREE.Mesh; scale: number; walking: boolean; walk: WalkState;
  rig: ExpressionRig; hairGroup: THREE.Group; lastEmo: Emotion2 | "";
  cheek: number; breath: number; headTilt: number; hairSway: number;
  holdArm: [number, number, number] | null; boost: number;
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
  applyOutfit(c, outfitByCode(outfitCode)); // sekali saja: outfit harian bercorak
  c.root.scale.setScalar(scale); scene.add(c.root);
  const seed = allActors.length * 1.7 + 0.3;
  const rig = new ExpressionRig(Math.round(seed * 10) + 3);
  rig.attach(c.head); // partikel hati/keringat/air mata/sparkle
  const body = world.addBody({ id: `a${allActors.length}`, pos: { x: 0, z: 99 }, radius: 0.52 * scale, height: 3.6 * scale, mass: scale });
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.6 * scale, 18),
    new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.2, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.22; scene.add(blob);
  const a: Actor = {
    c, seed, body, ry: 0, pose: base(), placed: false, blob, scale,
    walking: false, walk: newWalkState(allActors.length), rig, hairGroup,
    lastEmo: "", cheek: 0.25, breath: 0, headTilt: 0, hairSway: 0,
    holdArm: null, boost: 0, poseT: 1,
  };
  allActors.push(a); return a;
}
// jarak wajah dijaga >= ~2,4 unit; Bima pemeran utama selalu disorot
const bima = actor("ours", "H029", "B272", 0.97);   // spiky jabrik pendek cokelat + batik toska
const laras = actor("girl", "H148", "B198", 0.95);  // panjang ikal tembaga + cardigan bunga pink
const wiryo = actor("ours", "H005", "B094", 1.02);  // quiff hitam + kemeja batik hijau, kacamata

// ---------- properti signature: payung kuning besar di tangan kanan Bima ----------
const umbrella = new THREE.Group();
let canopy: THREE.Mesh, canopyRim: THREE.Mesh, ribTilts: THREE.Group[] = [];
{
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 4.05, 10), mat("#5e3a1e", 0.45));
  put(umbrella, shaft, 0, 1.72, 0);                                    // gagang panjang -0,3..3,75: kanopi jauh di atas rambut
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.5, 10), mat("#8a5a2b", 0.5));
  put(umbrella, grip, 0, -0.05, 0);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.05, 10, 20, Math.PI), mat("#8a5a2b", 0.5));
  hook.rotation.z = Math.PI; put(umbrella, hook, 0.21, -0.3, 0);       // gagang melengkung J
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 10), mat("#d9b23a", 0.35));
  put(umbrella, tip, 0, 4.02, 0);                                      // ujung atas
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), mat("#d9b23a", 0.35));
  put(umbrella, hub, 0, 3.78, 0);
  // kanopi kuning 8 panel: scale xz membuka, scale y memanjang saat tertutup
  canopy = new THREE.Mesh(new THREE.ConeGeometry(1.88, 0.72, 8, 1, true),
    new THREE.MeshStandardMaterial({ color: "#ffd21f", roughness: 0.55, side: THREE.DoubleSide, flatShading: true }));
  canopy.castShadow = true; put(umbrella, canopy, 0, 3.42, 0);
  canopyRim = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.05, 8, 8),
    new THREE.MeshStandardMaterial({ color: "#e8a812", roughness: 0.5, flatShading: true }));
  canopyRim.rotation.x = Math.PI / 2; canopyRim.rotation.z = Math.PI / 8;
  put(umbrella, canopyRim, 0, 3.06, 0);
  // 8 rusuk: pivot yaw + tilt, sudut membuka mengikuti openK
  ribTilts = [];
  for (let i = 0; i < 8; i++) {
    const yaw = new THREE.Group(); yaw.position.set(0, 3.78, 0); yaw.rotation.y = (i / 8) * Math.PI * 2;
    const tilt = new THREE.Group(); yaw.add(tilt);
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 2.05, 6), mat("#8a6a2a", 0.4));
    rib.position.y = -1.02; tilt.add(rib);                             // rusuk menjuntai dari hub
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), mat("#e8a812", 0.4));
    knob.position.y = -2.05; tilt.add(knob);
    umbrella.add(yaw); ribTilts.push(tilt);
  }
  umbrella.position.set(0, 0.38, 0.1); // kanopi jelas di atas rambut, tidak menyentuh kepala/wajah
  umbrella.rotation.set(1.22, 0, 0.24); // kompensasi siku: gagang tegak, kanopi di atas kepala
  bima.c.hand.add(umbrella);
}
// Buka-tutup payung murni fungsi waktu: dibuka detik pertama, ditutup saat
// tiba di teras (baris melamar), dibuka lagi callback baris Laras.
function umbrellaOpen(t: number): number {
  const open1 = seg(t, 0.15, 1.1);                                     // dramatis di awal
  const bounce = Math.sin(clamp((t - 0.15) / 0.95) * Math.PI) * 0.06 * (t < 1.6 ? 1 : 0);
  const close = seg(t, STARTS[9] + 0.3, STARTS[9] + 1.9);              // sopan tiba di teras
  const reopen = seg(t, STARTS[10] + 0.35, STARTS[10] + 1.6);          // callback "dibuka lagi"
  return clamp(0.1 + 0.9 * open1 + bounce - 0.88 * close + 0.88 * reopen);
}
function applyUmbrella(t: number) {
  const k = umbrellaOpen(t);
  const sway = Math.sin(t * 1.7) * 0.02 + Math.sin(t * 2.9) * 0.008;   // goyang halus hidup
  canopy.scale.set(0.16 + 0.84 * k, 2.1 - 1.1 * k, 0.16 + 0.84 * k);
  // tertutup pun kanopi diangkat (+0,5) agar tidak duduk seperti topi di rambut
  canopy.position.y = 3.78 - 0.36 * canopy.scale.y + (1 - k) * 0.5;
  canopyRim.scale.set(0.16 + 0.84 * k, 0.16 + 0.84 * k, 1);
  canopyRim.position.y = canopy.position.y - 0.36 * canopy.scale.y;
  for (const tilt of ribTilts) { tilt.rotation.z = 0.14 + k * 1.08; tilt.scale.set(1, 0.76 + 0.24 * k, 1); }
  umbrella.rotation.z = 0.24 + sway; // miring keluar: rim menjauh dari rambut
  umbrella.rotation.x = 1.22 - (1 - k) * 0.35;                         // tertutup: dibawa miring
  // lengan kanan Bima selalu memegang payung: terangkat saat terbuka,
  // lebih rendah saat tertutup; gestur bicara tidak mengayun payung liar.
  bima.holdArm = [lerp(-0.3, -0.58, k), 0.32, lerp(-0.45, -1.0, k)];
  return k;
}
// foto kenangan di tangan kiri Laras, muncul mulai baris foto
const photo = new THREE.Group();
{
  put(photo, box(0.62, 0.78, 0.05, "#ffffff"), 0, 0, 0);
  put(photo, box(0.5, 0.58, 0.03, "#bfe3f2"), 0, 0.05, 0.035);
  const mini = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.14, 8), mat("#ffd21f", 0.5));
  put(photo, mini, 0, 0.18, 0.06);                                     // payung kuning mini di foto
  put(photo, box(0.13, 0.3, 0.03, "#2563d8"), -0.13, -0.12, 0.055);
  put(photo, box(0.13, 0.3, 0.03, "#e5488c"), 0.13, -0.12, 0.055);
  photo.position.set(0, -0.72, 0.22); photo.rotation.x = -0.35;
  laras.c.arms[0].e.add(photo);
}

function place(a: Actor, x: number, z: number, ry: number, pose: Pose) {
  const jump = Math.hypot(x - a.body.pos.x, z - a.body.pos.z);
  if (!a.placed || jump > 3.2) { a.body.pos.x = x; a.body.pos.z = z; a.body.vel.x = 0; a.body.vel.z = 0; a.body.y = 0; a.body.vy = 0; }
  a.body.target = { x, z: z + a.boost }; a.body.hopHeight = 0;
  a.ry = ry; a.pose = pose; a.placed = true; a.walking = false; a.c.root.visible = true;
}
function placeWalk(a: Actor, x: number, z: number, ry: number) {
  place(a, x, z, ry, base()); a.walking = true; a.walk.arms = "swing";
  a.body.pos.x = x; a.body.pos.z = z; // kinematik saat berpindah latar: tidak tersangkut collider
}
function buildStatics(): StaticCollider[] {
  return [
    { kind: "box", minX: -32, maxX: -20.6, minZ: -4.75, maxZ: -4.25, top: 2.6 }, // pagar sekolah kiri
    { kind: "box", minX: -15.4, maxX: -4, minZ: -4.75, maxZ: -4.25, top: 2.6 },  // pagar sekolah kanan
    { kind: "box", minX: -31, maxX: -5, minZ: -17, maxZ: -8.8, top: 12 },        // gedung sekolah
    { kind: "box", minX: -12.2, maxX: 10.2, minZ: -11.5, maxZ: -3.4, top: 11 },  // rumah kampung berdempetan
    { kind: "box", minX: 9.6, maxX: 18.4, minZ: -7.6, maxZ: -4.8, top: 8.5 },    // warung: dinding+etalase
    { kind: "box", minX: 8.2, maxX: 10.6, minZ: -2.1, maxZ: -0.3, top: 1.5 },    // meja warung kiri
    { kind: "box", minX: 17.6, maxX: 20.0, minZ: -2.3, maxZ: -0.5, top: 1.5 },   // meja warung kanan
    { kind: "box", minX: 21, maxX: 37, minZ: -8.5, maxZ: -7.9, top: 11 },        // dinding rumah Pak Wiryo
    { kind: "box", minX: 33.4, maxX: 35.8, minZ: -5.5, maxZ: -3.7, top: 1.5 },   // meja teh teras
  ];
}
const clonePose = (p: Pose): Pose => ({
  armL: [...p.armL] as Pose["armL"], armR: [...p.armR] as Pose["armR"],
  legL: [...p.legL] as Pose["legL"], legR: [...p.legR] as Pose["legR"],
  torso: [...p.torso] as Pose["torso"], head: [...p.head] as Pose["head"], hipY: p.hipY,
});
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
    if (!a.dispPose || a.walking) { a.dispPose = a.pose; a.poseFrom = a.pose; a.poseT = 1; }
    else {
      if (a.poseTarget !== a.pose) { a.poseFrom = a.dispPose; a.poseTarget = a.pose; a.poseT = 0; }
      a.poseT = Math.min(1, a.poseT + frameDt / 0.6);
      const k0 = a.poseT, kk = k0 * k0 * (3 - 2 * k0);
      const from = a.poseFrom!, to = a.pose;
      const bl = (x: number[], y: number[]) => x.map((v, j) => v + (y[j] - v) * kk);
      a.dispPose = {
        armL: bl(from.armL, to.armL) as Pose["armL"], armR: bl(from.armR, to.armR) as Pose["armR"],
        legL: bl(from.legL, to.legL) as Pose["legL"], legR: bl(from.legR, to.legR) as Pose["legR"],
        torso: bl(from.torso, to.torso) as Pose["torso"], head: bl(from.head, to.head) as Pose["head"],
        hipY: from.hipY + (to.hipY - from.hipY) * kk,
      };
    }
    if (a.ryDisp === undefined) a.ryDisp = a.ry;
    else {
      let d = a.ry - a.ryDisp; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      a.ryDisp += d * Math.min(1, frameDt * 7);
    }
    a.c.root.rotation.y = a.ryDisp;
    const dp = clonePose(a.dispPose);
    if (a.holdArm) dp.armR = [...a.holdArm] as Pose["armR"]; // tangan payung stabil, termasuk saat jalan
    a.c.setPose(dp);
    a.c.setPuff(a.cheek * 0.42);
    a.hairGroup.rotation.z = a.hairSway; // rambut bergoyang mengikuti gerak kepala
    a.placed = false;
  }
}
const shockPose = P({ armL: [-0.7, 0.2, -2.2], armR: [-0.7, 0.2, -2.2], torso: [-0.12, 0, 0], head: [-0.15, 0, 0] });
const pointPose = P({ armR: [-1.5, 0.1, -0.08], armL: [0.25, 0.35, -0.4], torso: [0.1, -0.15, 0] });
const explainPose = P({ armR: [-1.15, 0.15, -0.5], armL: [-0.75, 0.25, -0.65], torso: [0.12, 0, 0] });
const sternPose = P({ armL: [0.15, 0.85, -1.15], armR: [0.15, 0.85, -1.15], torso: [0.05, 0, 0], head: [0.12, 0, 0] });
const bowPose = P({ torso: [0.42, 0, 0], head: [0.3, 0, 0], armL: [0.1, 0.15, -0.1], armR: [0.1, 0.15, -0.1] });
const raisedPose = P({ armR: [-2.45, 0.2, -0.3], armL: [-2.3, 0.25, -0.35] }); // tangan terangkat diam, tanpa gelombang
const shyPose = P({ armL: [-0.55, 0.3, -0.9], armR: [0.2, 0.3, -0.5], torso: [0.08, 0, 0.05], head: [0.14, 0, 0.1] });
const photoPose = P({ armL: [-1.0, 0.15, -0.55], armR: [-0.6, 0.25, -0.7], torso: [0.1, 0.12, 0] }); // menunjukkan foto
const laughPose = P({ armL: [-1.6, 0.35, -0.7], armR: [-1.6, 0.35, -0.7], torso: [-0.1, 0, 0], head: [-0.14, 0, 0] });
const heartPose = P({ armL: [-0.85, 0.45, -1.5], armR: [-0.85, 0.45, -1.5], torso: [0.06, 0, 0], head: [0.05, 0, 0.08] }); // tangan di dada haru

// ---------- lapisan gerak hidup (anti kaku, ala dracin) ----------
function lifePose(baseP: Pose, t: number, seed: number, speaking: boolean, lineAge: number, lookYaw: number, energy: number): Pose {
  const p = clonePose(baseP);
  const br = Math.sin(t * 1.9 + seed * 2.1);              // napas
  const sway = Math.sin(t * 0.9 + seed * 3.7);            // geser berat badan
  p.torso[0] += br * 0.018; p.torso[2] += sway * 0.03; p.hipY += br * 0.012;
  p.legL[0] += sway * 0.03; p.legR[0] -= sway * 0.03;
  p.head[1] += lookYaw * 0.55 + Math.sin(t * 0.7 + seed) * 0.04;
  p.head[2] += sway * 0.025;
  if (speaking) {
    const g1 = Math.sin(t * 4.6 + seed * 5), g2 = Math.sin(t * 7.3 + seed * 2), beat = Math.max(0, Math.sin(t * 2.3 + seed * 4));
    const amp = (0.16 + 0.13 * beat) * energy;
    p.armR[0] += g1 * amp; p.armR[2] += g2 * amp * 0.8; p.armR[1] += Math.sin(t * 3.1 + seed) * 0.05 * energy;
    p.armL[0] += Math.sin(t * 4.1 + seed * 3 + 1.4) * amp * 0.75; p.armL[2] += Math.cos(t * 6.2 + seed) * amp * 0.6;
    p.head[0] += Math.sin(t * 3.4 + seed * 2) * 0.045 * energy;
    p.torso[0] += beat * 0.035 * energy; p.torso[1] += Math.sin(t * 2.2 + seed) * 0.05;
    p.hipY += Math.abs(Math.sin(t * 4.6 + seed * 5)) * 0.015 * energy;
  } else {
    p.armL[0] += Math.sin(t * 1.6 + seed * 2) * 0.05; p.armR[0] += Math.cos(t * 1.4 + seed * 3) * 0.05;
    p.armL[2] += Math.sin(t * 1.1 + seed) * 0.04; p.armR[2] += Math.cos(t * 1.2 + seed * 2) * 0.04;
    const nod = Math.pow(Math.max(0, Math.sin(t * 1.35 + seed * 6)), 6);
    p.head[0] += nod * 0.09;
    const react = Math.exp(-lineAge * 2.6) * Math.sin(Math.min(1, lineAge * 3) * Math.PI);
    p.torso[0] -= react * 0.07; p.head[0] -= react * 0.05; p.hipY -= react * 0.02;
  }
  return p;
}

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
  // Spline Hermite Catmull-Rom C1: kecepatan kamera kontinu, tanpa gelombang
  // pixel / kamera kejut di sambungan segmen.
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
// Latar berpindah: gerbang sekolah -> jalan kampung -> warung -> teras.
// Waktu ganti latar diturunkan dari STARTS (baris narator/foto/melamar).
const SETS: { t: number; pos: { [k: string]: [number, number] } }[] = [
  { t: 0, pos: { bima: [-17.2, 0.5], laras: [-19.9, 0.9], wiryo: [-14.6, -0.2] } },
  { t: STARTS[5], pos: { bima: [-1.2, 1.2], laras: [-3.9, 1.6], wiryo: [1.5, 0.8] } },
  { t: STARTS[7], pos: { bima: [13.2, 0.6], laras: [10.6, 1.0], wiryo: [16.0, 0.2] } },
  { t: STARTS[9], pos: { bima: [27.8, -1.2], laras: [25.3, -0.8], wiryo: [30.6, -1.8] } },
];
const WALK_DUR = 4.0; // jalan berpindah tempat selama 4 detik pertama latar baru
function setPos(t: number, k: string): [number, number] {
  let i = 0; while (i < SETS.length - 1 && t >= SETS[i + 1].t) i++;
  if (i === 0) return SETS[0].pos[k];
  const a = SETS[i - 1].pos[k], b = SETS[i].pos[k];
  const kk = seg(t, SETS[i].t, SETS[i].t + WALK_DUR);
  if (kk >= 1) return b;
  // titik singgah di trotoar/jalan agar tidak tembus pagar, etalase, meja
  const off = k === "bima" ? 0 : k === "wiryo" ? 2.6 : -2.6;
  const via: [number, number] = [(a[0] + b[0]) / 2 + off * 0.4, 3.6 + Math.abs(off) * 0.3];
  if (kk < 0.5) { const u = seg(kk, 0, 0.5); return [lerp(a[0], via[0], u), lerp(a[1], via[1], u)]; }
  const u = seg(kk, 0.5, 1); return [lerp(via[0], b[0], u), lerp(via[1], b[1], u)];
}
function moving(t: number): boolean { return SETS.some(s => s.t > 0 && t >= s.t && t < s.t + WALK_DUR); }

function update(t: number) {
  const idx = Math.max(0, STARTS.findIndex((s, i) => t >= s && (i === STARTS.length - 1 || t < STARTS[i + 1])));
  const speaker = SPEAKER[idx];
  applyUmbrella(t); // payung selalu terlihat di tangan kanan Bima
  photo.visible = t >= STARTS[7] - 0.5; // foto disimpan Laras, ditunjukkan di warung
  const acts: { [k: string]: Actor } = { bima, laras, wiryo };
  const walk = moving(t);
  const ctaRaise = t >= STARTS[13] + 3.8;
  for (const k of Object.keys(acts)) {
    const a = acts[k]; a.boost = k === speaker && !walk ? 0.55 : 0;
    const [x, z] = setPos(t, k);
    const other = k === "bima" ? "laras" : k === "laras" ? "bima" : "bima";
    const [ox, oz] = setPos(t, other);
    // wajah condong ke lawan bicara tapi tetap terlihat dari kamera depan;
    // Bima pemeran utama lebih menghadap kamera. Tanpa sorot belakang.
    const ryFace = faceTo(x, z, ox, oz);
    let ry = walk ? faceTo(x, z, x + (setPos(t + 0.15, k)[0] - x), z + (setPos(t + 0.15, k)[1] - z) + 0.001)
      : ryFace * (k === "bima" ? 0.5 : 0.72);
    if (k === "bima" && t < STARTS[1]) ry = 0.35; // tiga perempat ke kamera saat membuka payung
    let pose = explainPose;
    if (k === speaker) pose = pointPose;
    if (k === "bima") {
      if (t < STARTS[1]) pose = shyPose;                       // membuka payung, malu-malu
      else if (idx === 3) pose = shockPose;                    // kaget ditegur
      else if (idx === 9) pose = bowPose;                      // membungkuk melamar
      else if (idx === 12) pose = heartPose;                   // haru penanda pulang
      else pose = explainPose;
    }
    if (k === "laras") {
      if (idx === 0 || idx === 9) pose = shockPose;            // kaget payung / lamaran
      else if (idx === 4) pose = pointPose;                    // membela Bima
      else if (idx === 10) pose = laughPose;                   // tertawa payung dibuka lagi
      else if (idx === 7 || idx >= 8) pose = photoPose;        // memegang foto kenangan
      else if (k !== speaker) pose = shyPose;
    }
    if (k === "wiryo") {
      if (idx <= 5 || idx === 9) pose = sternPose;             // galak / menilai lamaran
      else if (idx === 8 || idx === 12) pose = heartPose;      // haru
      else if (idx === 11) pose = laughPose;                   // tertawa merestui
      else if (k !== speaker) pose = sternPose;
    }
    if (ctaRaise) pose = raisedPose;
    const speaking = k === speaker && TALKING[idx] && !ctaRaise;
    const lineAge = t - STARTS[idx];
    // ekspresi hidup: ganti emosi tiap baris, blink/pupil/partikel dari rig
    const emo = EMO[idx][k as "bima" | "laras" | "wiryo"];
    if (a.lastEmo !== emo) { a.rig.setEmotion(emo, 200, t); a.lastEmo = emo; }
    const gaze = Math.max(-1, Math.min(1, (ryFace - ry) * 1.4));
    const fr = a.rig.update(t, { gx: gaze, gy: 0 }, speaking);
    a.cheek = fr.cheek; a.breath = fr.breath; a.headTilt = fr.headTilt; a.hairSway = fr.hairSway;
    a.c.drawFace(fr.face); // mulut bicara saat speaking, pendengar bereaksi via emosi
    const energy = idx === 3 ? 1.25 : idx === 10 || idx === 11 ? 1.15 : idx === 8 || idx === 12 ? 0.65 : 1.0;
    pose = lifePose(pose, t, a.seed, speaking, lineAge, Math.max(-0.7, Math.min(0.7, ryFace - ry)), energy);
    pose.hipY += fr.breath; pose.head[2] += fr.headTilt;
    // pendengar mundur selangkah kecil saat baris baru mulai (reaksi natural)
    let px = x, pz = z;
    if (!speaking && !walk && !ctaRaise) {
      const back = Math.exp(-lineAge * 2.2) * 0.22;
      const dx = x - ox, dz = z - oz, dl = Math.hypot(dx, dz) || 1; px += dx / dl * back; pz += dz / dl * back;
    }
    if (walk && !ctaRaise) placeWalk(a, px, pz, ry);
    else place(a, px, pz, ry, pose);
  }
  applyPhysics(t);
  // Kamera dari depan, Bima selalu dalam sorotan, spline halus.
  // Kunci kamera diturunkan dari STARTS agar mudah diganti timing final.
  const S = STARTS;
  const CIN: CamKey[] = [
    // pembuka dramatis: close-up Bima membuka payung, insert kanopi, pull-back wide gerbang
    [0, [-15.3, 3.7, 5.6], [-17.2, 3.1, 0.5]],
    [1.3, [-15.9, 4.8, 4.7], [-17.2, 4.25, 0.5]],
    [2.7, [-14.6, 4.3, 7.8], [-17.6, 2.6, 0.2]],
    [4.3, [-17.0, 6.8, 13.5], [-17.5, 2.0, -2.5]],
    [S[1], [-19.9, 3.25, 6.6], [-19.9, 2.05, 0.9]],           // Laras
    [S[2], [-17.2, 3.25, 6.2], [-17.2, 2.05, 0.5]],           // Bima
    [S[3], [-14.6, 3.25, 5.5], [-14.6, 2.05, -0.2]],          // Pak Wiryo
    [S[4], [-19.9, 3.25, 6.6], [-19.9, 2.05, 0.9]],           // Laras membela
    // jalan kampung: narator, kamera mengikuti jalan berpindah latar
    [S[5], [-13.5, 5.6, 12.5], [-15.0, 2.2, 0.5]],
    [S[5] + 2.2, [-7.0, 5.2, 12.8], [-8.0, 2.2, 1.0]],
    [S[5] + WALK_DUR, [-1.2, 3.25, 6.9], [-1.2, 2.05, 1.2]],  // tiba di jalan kampung, Bima close
    [S[6], [-1.2, 3.25, 6.9], [-1.2, 2.05, 1.2]],             // Bima di jalan kampung
    // warung: Laras berjalan sambil menunjukkan foto
    [S[7], [3.5, 5.4, 12.5], [2.0, 2.2, 1.2]],
    [S[7] + 2.2, [8.5, 4.6, 11.5], [8.0, 2.2, 1.0]],
    [S[7] + WALK_DUR, [10.6, 3.25, 6.7], [10.6, 2.05, 1.0]],  // tiba di warung, Laras close
    [S[8], [16.0, 3.25, 5.9], [16.0, 2.05, 0.2]],             // Pak Wiryo di warung
    // teras rumah Pak Wiryo: Bima berjalan tiba, payung ditutup, melamar
    [S[9], [19.5, 5.2, 11.5], [17.0, 2.2, 0.4]],
    [S[9] + 2.2, [24.5, 4.6, 9.5], [24.0, 2.2, -0.6]],
    [S[9] + WALK_DUR, [27.8, 3.25, 4.5], [27.8, 2.05, -1.2]], // Bima melamar close
    [S[10], [25.3, 3.25, 4.9], [25.3, 2.05, -0.8]],           // Laras: payung dibuka lagi
    [S[11], [30.6, 3.25, 3.9], [30.6, 2.05, -1.8]],           // Pak Wiryo merestui
    [S[12], [27.8, 3.25, 4.5], [27.8, 2.05, -1.2]],           // narator: Bima + payung
    [S[13], [27.8, 3.25, 4.5], [27.8, 2.05, -1.2]],           // CTA Bima
    [S[13] + 4.2, [28.0, 4.6, 7.6], [28.0, 2.3, -1.2]],       // pull-back tiga tokoh teras
    [DUR, [28.0, 4.2, 8.6], [28.0, 2.4, -1.2]],
  ];
  const [cp, cl] = camPath(t, CIN);
  const [spx, spz] = setPos(t, speaker);
  // Zoom halus ke pembicara: satu karakter utuh full body memenuhi frame,
  // bergantian tiap ganti bicara, transisi 1,6 detik tanpa kamera kejut.
  const closeOf = (k: string, tt: number): [[number, number, number], [number, number, number]] => {
    const [ax, az] = setPos(tt, k);
    return [[ax, 3.25, az + 5.7], [ax, 2.05, az]];
  };
  let camP: [number, number, number] = cp, camL: [number, number, number] = cl;
  if (t >= S[1] && t < S[13] + 4.2 && !moving(t)) {
    const [curP, curL] = closeOf(speaker, t);
    let fromP = cp, fromL = cl;
    if (idx > 1) { const [pp, pl] = closeOf(SPEAKER[idx - 1], S[idx] - 0.01); fromP = pp; fromL = pl; }
    const kk = seg(t - S[idx], 0, 1.6);
    const mix3 = (a: number[], b: number[]): [number, number, number] =>
      [lerp(a[0], b[0], kk), lerp(a[1], b[1], kk), lerp(a[2], b[2], kk)];
    camP = mix3(fromP, curP); camL = mix3(fromL, curL);
    // two-shot depan sesekali: Laras membela (baris 5) dan payung dibuka
    // lagi (baris 11, Bima + Laras + kanopi terlihat bersama)
    const twoShot = (a: string, b: string, start: number, end: number) => {
      const f = seg(t, start, start + 1.2) * (1 - seg(t, end - 1.2, end));
      if (f <= 0) return;
      const [ax, az] = setPos(t, a), [bx, bz] = setPos(t, b);
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      camP = [lerp(camP[0], mx, f), lerp(camP[1], 3.4, f), lerp(camP[2], mz + 7.6, f)];
      camL = [lerp(camL[0], mx, f), lerp(camL[1], 2.2, f), lerp(camL[2], mz, f)];
    };
    if (idx === 4) twoShot("laras", "bima", S[4], S[5]);
    if (idx === 10) twoShot("laras", "bima", S[10], S[11]);
  } else if (moving(t)) {
    camP = cp; camL = [spx, 2.2, spz]; // ikuti pembicara yang berjalan
  } else if (t >= S[13] + 4.2) {
    // akhir CTA: blend halus dari close Bima ke wide teras tiga tokoh
    const [bp, bl] = closeOf("bima", t);
    const f = seg(t, S[13] + 4.2, S[13] + 5.8);
    camP = [lerp(bp[0], cp[0], f), lerp(bp[1], cp[1], f), lerp(bp[2], cp[2], f)];
    camL = [lerp(bl[0], cl[0], f), lerp(bl[1], cl[1], f), lerp(bl[2], cl[2], f)];
  }
  camera.position.set(camP[0], camP[1], camP[2]);
  camera.lookAt(camL[0], camL[1], camL[2]);
  (window as any).focusPoint = [spx, 2.2, spz];
  return BIG[idx];
}

// ---------- rack-focus blur + overlay judul/watermark/subtitle ----------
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
  text("PAYUNG KUNING INI SELALU DIBUKA", W / 2, 44, 34, "#ffd21f", "#c1121f", 10);
  text("WALAU TIDAK HUJAN!", W / 2, 94, 40, "#ffd21f", "#c1121f", 10);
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
