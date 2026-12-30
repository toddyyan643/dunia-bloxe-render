import * as THREE from "three";
import { Character, box, mat, type Pose } from "../../engine/app/src/anim/character";
import { PhysicsWorld, type Body, type StaticCollider } from "../../modul/physics";
import { newWalkState, updateWalk, type WalkState } from "../../modul/walk";
import { buildHairStyle, hairStyleByCode, SKIN_PEACH } from "../../modul/hairface";
import { applyOutfit, outfitByCode } from "../../modul/outfit";
import { ExpressionRig, type Emotion2 } from "../../modul/expression";

/* ============================================================
 * DIA MEMBAKAR SURAT CINTA 10 TAHUN DI DEPAN PACARNYA!
 * Episode Three.js DUNIA BLOXE, pola contoh/surat.
 * 3 aktor main BARU (nama/rambut/model baju beda dari surat+surat):
 *   Rizki      rambut H095 Wolf Cut biru navy,
 *              baju B005 Hoodie Biru Royal motif bintang (jam tangan)
 *   Nadia      rambut H127 Panjang Lurus cokelat tua aksen,
 *              baju B246 Batik Merah Bata motif batik + rok (kalung)
 *   Bu Lastri rambut H030 Buzz Cepak cokelat tua,
 *              baju B262 Batik Ungu Anggur motif batik (kacamata)
 * Baju harian bercorak batik/fashion, satu outfit per tokoh.
 * Hook detik pertama: close-up surat cinta di tangan Nadia terbakar
 * api hidup (lidah api menjilat, bara naik, asap, kertas menghitam
 * melengkung). Twist: surat palsu jebakan; Rizki melacak pengirim
 * DUDUK pakai laptop seperti hacker di warung kopi (layar kode,
 * mengetik cepat, insert layar bukti baris melacak); surat asli
 * disimpan Bu Lastri, diambil di kantor pos, dibacakan di teras.
 * Latar berpindah jelas: halaman rumah -> warung kopi ->
 * kantor pos -> teras rumah. Latar putih terang bersih.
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
  ["Narator", "Di depan tamu, Bu Lastri membalik meja pinangan!"],
  ["Bu Lastri", "Pinangan ini saya tolak, calonnya penipu!"],
  ["Nadia", "Ibu, kenapa Ibu tahu dia penipu?"],
  ["Rizki", "Bu, saya yang melacaknya pakai laptop semalam."],
  ["Bu Lastri", "Dia mengincar warung kita, bukan anak saya."],
  ["Narator", "Ternyata calon kaya itu ingin merebut warung keluarga."],
  ["Rizki", "Saya sudah merekam pengakuannya, Bu."],
  ["Nadia", "Rizki yang menyelamatkan warung kita dari utang."],
  ["Bu Lastri", "Nak, dulu Ibu galak, sekarang Ibu yang melindungimu."],
  ["Rizki", "Bu, izinkan saya melamar Nadia hari ini."],
  ["Nadia", "Kali ini mejanya jangan dibalik, Bu."],
  ["Bu Lastri", "Meja ini untuk saksi, biar semua tahu kalian pulang."],
  ["Narator", "Meja yang dibalik itu penolakan, meja yang dijaga itu restu."],
  ["Rizki", "Kalau kalian suka animasi seperti ini, jangan lupa like, comment, dan share ya. Terima kasih."],
];
// Timing PLACEHOLDER dari contoh/sepatu (75 dtk), diganti dari audio final nanti. SETS/kamera di bawah
// diturunkan dari STARTS, jadi cukup ganti dua array ini (+ SPEAKER bila perlu).
const STARTS = [0.3, 5.108, 9.913, 14.194, 18.955, 24.26, 30.375, 34.553, 39.48, 46.003, 50.959, 55.19, 61.307, 67.908];
const DURS = [3.958, 3.905, 3.231, 3.811, 4.155, 5.115, 3.128, 3.827, 5.473, 3.956, 3.281, 4.967, 5.501, 6.959];
// SPEAKER visual: narator pembuka menyorot Nadia + surat terbakar,
// narator twist menyorot Rizki menuju laptop, narator akhir Nadia.
const SPEAKER = ["lastri", "lastri", "nadia", "rizki", "lastri", "rizki", "rizki", "nadia", "lastri", "rizki", "nadia", "lastri", "nadia", "rizki"];
// Mulut hanya bergerak saat tokohnya sendiri yang bicara (narator: tidak).
const TALKING = [false, true, true, true, true, false, true, true, true, true, true, true, false, true];
const BIG = ["MEJA PINANGAN DIBALIK!", "PINANGAN DITOLAK!", "KENAPA PENIPU?", "KULACAK PAKAI LAPTOP!", "MENGINCAR WARUNG KITA!", "CALON KAYA PENIPU!", "PENGAKUANNYA TEREKAM!", "WARUNG KITA SELAMAT!", "IBU MELINDUNGIMU!", "IZINKAN SAYA MELAMAR!", "JANGAN DIBALIK LAGI!", "MEJA UNTUK SAKSI!", "PENOLAKAN JADI RESTU!", "LIKE, COMMENT, SHARE!"];
// Emosi per baris per aktor (ExpressionRig: blink/pupil/napas/partikel hidup).
const EMO: { nadia: Emotion2; rizki: Emotion2; lastri: Emotion2 }[] = [
  { nadia: "surprise", rizki: "surprise", lastri: "angry" },
  { nadia: "surprise", rizki: "neutral", lastri: "angry" },
  { nadia: "strict", rizki: "surprise", lastri: "strict" },   // 3 Rizki kaget (partikel puncak)
  { nadia: "neutral", rizki: "neutral", lastri: "angry" },    // 4 Bu Lastri marah
  { nadia: "neutral", rizki: "neutral", lastri: "strict" },       // 5 Nadia menjelaskan (air mata tipis puncak)
  { nadia: "neutral", rizki: "strict", lastri: "neutral" },// 6 narator: jebakan, Rizki bergerak
  { nadia: "neutral", rizki: "strict", lastri: "neutral" },// 7 Rizki melacak hacker
  { nadia: "neutral", rizki: "neutral", lastri: "strict" },   // 8 Nadia bertanya surat asli
  { nadia: "neutral", rizki: "neutral", lastri: "grief" },    // 9 Bu Lastri mengaku (haru puncak)
  { nadia: "neutral", rizki: "neutral", lastri: "strict" },   // 10 Rizki melamar
  { nadia: "love", rizki: "neutral", lastri: "neutral" },     // 11 bacakan surat asli (hati puncak)
  { nadia: "neutral", rizki: "neutral", lastri: "laugh" },         // 12 Bu Lastri merestui
  { nadia: "love", rizki: "neutral", lastri: "neutral" },     // 13 narator: cinta asli
  { nadia: "neutral", rizki: "neutral", lastri: "neutral" },        // 14 CTA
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
// di antara kamera dan pembicara (dulu pohon 20,5/3,4 menutup Nadia melamar ~dtk 48).
for (const [x, z, s] of [[-33, 2, 1.25], [-6.5, -2.9, 1.05], [7.8, -2.7, 1.15], [20.5, -3.1, 1.2], [38, 2, 1.25], [-26, -16, 1.2]] as const)
  put(scene, tree(s), x, 0, z);
// lampu jalan putih di BELAKANG aktor (z=-3), x di celah antar posisi aktor:
// dulu di trotoar z=6,2 tiangnya menutup Rizki di tengah frame ~dtk 38.
for (const lx of [-24, -10, 4, 18, 34]) {
  put(scene, box(0.16, 5.2, 0.16, "#8a9aa8"), lx, 2.6, -3.0);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
  put(scene, lamp, lx, 5.4, -3.0);
}

// ---------- latar 1: halaman rumah Nadia (x=-18) ----------
{
  // rumah Nadia besar tinggi di belakang gerbang
  put(scene, box(26, 12, 8, "#fbfcfd"), -18, 6, -13);
  put(scene, box(26.4, 1.1, 8.4, "#2a6b9e"), -18, 0.55, -13);
  for (const sd of [-1, 1]) { const rf = put(scene, box(14.6, 0.45, 10, "#b3262e"), -18 + sd * 6.2, 13.6, -13); rf.rotation.z = -sd * 0.3; }
  put(scene, signBoard("RUMAH ZAHRA", 11, "#a83a30"), -18, 9.2, -8.9);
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
  // lampu halaman + pot bunga di sisi gerbang (tidak menutupi aktor)
  put(scene, box(0.14, 6.5, 0.14, "#8a9aa8"), -9.8, 3.25, -7.6);
  const yardLamp = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
  put(scene, yardLamp, -9.8, 6.7, -7.6);
  for (const px of [-21.6, -14.4]) {
    const potY = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.46, 0.95, 14), mat("#b3262e", 0.8));
    put(scene, potY, px, 0.48, -3.4);
    for (let i = 0; i < 5; i++) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mat(["#e86a9a", "#f2c14e", "#d94f30"][i % 3], 0.8));
      put(scene, fl, px - 0.4 + i * 0.2, 1.25 + (i % 2) * 0.18, -3.4);
    }
  }
}

// ---------- latar 2: warung kopi, rumah berdempetan (x=-1) ----------
let codeBar: THREE.Mesh;      // garis sorot melacak di layar laptop
let codeCursor: THREE.Mesh;   // kursor berkedip layar kode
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
{ // warung kopi: papan + awning + counter di belakang, meja laptop di depan
  put(scene, signBoard("WARUNG", 8, "#6b3a1e"), -1, 6.6, -3.6);
  const roofW = put(scene, box(11, 0.3, 3.8, "#8a5a2b"), -1, 5.6, -3.4); roofW.rotation.x = 0.1;
  for (let i = 0; i < 7; i++) {
    const stripe = put(scene, box(0.85, 0.34, 3.8, i % 2 ? "#ffffff" : "#c93a32"), -5.6 + i * 1.55, 5.62, -3.4);
    stripe.rotation.x = 0.1;
  }
  for (const px of [-6.2, 4.2]) put(scene, box(0.35, 5.6, 0.35, "#5a4632"), px, 2.8, -3.2);
  put(scene, box(9.5, 1.5, 1.1, "#a87a42"), -1, 0.75, -3.7);           // counter warung
  put(scene, box(9.7, 0.18, 1.3, "#6b4a33"), -1, 1.58, -3.7);
  for (let i = 0; i < 6; i++) {                                       // toples kopi/gula di counter
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.9, 12),
      mat(["#6b3a1e", "#f2e6d0", "#c93a32", "#1e9e5a", "#f0b928", "#2563d8"][i], 0.35));
    put(scene, jar, -4.6 + i * 1.45, 2.12, -3.7);
  }
  put(scene, signBoard("KOPI 5 RIBU", 4.6, "#ffffff", "#6b3a1e"), 3.4, 4.3, -3.55); // menu
  // meja + kursi laptop Rizki (tengah, menghadap kamera) + cangkir kopi
  put(scene, box(2.7, 0.16, 1.35, "#8a5a2b"), -1.1, 1.42, 1.3);
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    put(scene, box(0.15, 1.42, 0.15, "#6b4a33"), -1.1 + sx * 1.2, 0.71, 1.3 + sz * 0.55);
  put(scene, box(1.25, 0.15, 1.15, "#5e94ae"), -1.2, 0.95, -0.05);     // kursi duduk Rizki
  put(scene, box(1.25, 1.5, 0.13, "#4a7a94"), -1.2, 1.75, -0.62);
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    put(scene, box(0.13, 0.95, 0.13, "#6b4a33"), -1.2 + sx * 0.52, 0.48, -0.05 + sz * 0.46);
  const cupK = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.14, 0.36, 12), mat("#ffffff", 0.4));
  put(scene, cupK, -2.15, 1.68, 1.45);
  const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 12), mat("#3a2410", 0.3));
  put(scene, coffee, -2.15, 1.85, 1.45);
  // LAPTOP hacker: basis keyboard + layar kode menghadap kamera (bukti terbaca)
  const lap = new THREE.Group(); lap.position.set(-0.82, 1.5, 1.32); lap.rotation.y = -0.18; scene.add(lap);
  put(lap, box(1.55, 0.09, 1.05, "#23262e"), 0, 0.05, 0.1);
  for (let r2 = 0; r2 < 4; r2++) for (let c2 = 0; c2 < 9; c2++)
    put(lap, box(0.13, 0.035, 0.13, (r2 + c2) % 5 ? "#3a3f4a" : "#17a398"), -0.62 + c2 * 0.155, 0.11, -0.18 + r2 * 0.19);
  const scr = document.createElement("canvas"); scr.width = 640; scr.height = 440;
  const sc2 = scr.getContext("2d")!;
  sc2.fillStyle = "#0b1220"; sc2.fillRect(0, 0, 640, 440);
  sc2.font = "700 25px monospace"; sc2.textAlign = "left";
  const codeLines = ["$ lacak --calon-penipu", "memindai nomor HP... OK", "riwayat transfer.... OK",
    "identitas calon..... ?", "mencocokkan data...", ">> JEJAK DITEMUKAN <<", "calon: PENIPU",
    "motif: REBUT WARUNG", "bukti tersimpan ✓"];
  codeLines.forEach((ln, i) => {
    sc2.fillStyle = i >= 5 ? "#ffd21f" : i % 2 ? "#37e08b" : "#7ac0e8";
    sc2.fillText(ln, 28, 52 + i * 43);
  });
  const scrTex = new THREE.CanvasTexture(scr); scrTex.colorSpace = THREE.SRGBColorSpace; scrTex.anisotropy = MAX_ANISO;
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.03),
    new THREE.MeshBasicMaterial({ map: scrTex }));
  put(lap, box(1.62, 1.15, 0.07, "#17161a"), 0, 0.66, -0.42);
  put(lap, screenMesh, 0, 0.66, -0.375);
  codeBar = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.1),
    new THREE.MeshBasicMaterial({ color: "#ff3b30", transparent: true, opacity: 0.4 }));
  put(lap, codeBar, 0, 1.05, -0.365);                                 // garis melacak turun-naik
  codeCursor = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.13),
    new THREE.MeshBasicMaterial({ color: "#37e08b" }));
  put(lap, codeCursor, -0.55, 0.22, -0.365);
  // meja samping + bangku pelanggan (tidak menutupi aktor)
  for (const tx of [-5.4, 3.6]) {
    put(scene, box(2.0, 0.15, 1.3, "#a87a42"), tx, 1.3, -1.3);
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      put(scene, box(0.14, 1.3, 0.14, "#6b4a33"), tx + sx * 0.85, 0.65, -1.3 + sz * 0.5);
    const cup2 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.32, 12), mat("#ffffff", 0.4));
    put(scene, cup2, tx + 0.35, 1.54, -1.3);
  }
}

// ---------- latar 3: kantor pos (x=14) ----------
{
  const wx = 14;
  flatBox(13, 0.1, 7, "#e8eef2", wx, 0.05, -3.4);                     // lantai warung terang
  put(scene, box(11, 8.5, 0.4, "#fbfcfd"), wx, 4.25, -7.4);            // dinding belakang
  put(scene, box(11, 1.0, 0.45, "#e86a17"), wx, 8.9, -7.4);
  for (const px of [wx - 5.2, wx + 5.2]) put(scene, box(0.5, 7.6, 0.5, "#8a5a2b"), px, 3.8, -2.6);
  const awn = put(scene, box(12.4, 0.3, 6.4, "#e86a17"), wx, 7.9, -4.8); awn.rotation.x = 0.16;
  for (let i = 0; i < 8; i++) {                                       // garis awning putih-hijau
    const stripe = put(scene, box(0.8, 0.34, 6.4, i % 2 ? "#ffffff" : "#ffd21f"), wx - 5.4 + i * 1.55, 7.92, -4.8);
    stripe.rotation.x = 0.16;
  }
  put(scene, signBoard("JALAN KAMPUNG", 8.5, "#e86a17"), wx, 6.05, -2.35);
  // etalase kaca + rak jajanan warna-warni di belakang meja kasir
  put(scene, box(7.6, 2.2, 1.4, "#a87a42"), wx - 0.8, 1.15, -5.6);     // meja etalase
  const glass = new THREE.Mesh(new THREE.BoxGeometry(7.4, 1.7, 1.25),
    new THREE.MeshStandardMaterial({ color: "#dff2fb", transparent: true, opacity: 0.38, roughness: 0.15 }));
  put(scene, glass, wx - 0.8, 3.15, -5.6);
  const snackCols = ["#c9a86a", "#e86a17", "#f2e6d0", "#a87a42", "#d94f30", "#7a9ab0"]; // paket + amplop pos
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
  // kotak pos oranye + papan LOKET + tumpukan amplop/parsel
  put(scene, box(1.1, 1.9, 0.9, "#e86a17"), wx + 6.1, 0.95, -2.2);
  put(scene, box(0.8, 0.12, 0.06, "#17161a"), wx + 6.1, 1.55, -1.73);
  put(scene, signBoard("WARUNG", 1.6, "#ffffff", "#e86a17"), wx + 6.1, 1.05, -1.73);
  put(scene, signBoard("WARUNG KELUARGA", 5.5, "#ffffff", "#e86a17"), wx - 0.8, 5.1, -7.15);
  for (let i = 0; i < 5; i++)
    put(scene, box(1.15 - i * 0.06, 0.34, 0.85, ["#c9a86a", "#f2e6d0", "#a87a42"][i % 3]), wx - 5.7, 0.2 + i * 0.36, -3.2);
}

// ---------- latar 4: teras rumah Bu Lastri (x=29) ----------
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
// jarak wajah dijaga >= ~2,4 unit; Nadia pemeran utama selalu disorot
const nadia = actor("girl", "H051", "B175", 0.95); // ponytail tembaga + cardigan bercorak
const rizki = actor("ours", "H039", "B095", 0.97); // curtain cokelat + kemeja bercorak
const lastri = actor("girl", "H013", "B290", 1.0); // sanggul cepol hitam ibu + gamis bercorak

// ---------- properti signature: surat cinta terbakar di tangan Nadia ----------
const letter = new THREE.Group();          // surat palsu yang dibakar
const flames: THREE.Mesh[] = [];           // lidah api menjilat
let letterPaper: THREE.Mesh; let charEdge: THREE.Mesh;
let emberPts: THREE.Points; let smokePuffs: THREE.Mesh[] = [];
let fireLight: THREE.PointLight;
{
  const pc = document.createElement("canvas"); pc.width = 256; pc.height = 340;
  const pg = pc.getContext("2d")!;
  pg.fillStyle = "#fff8ea"; pg.fillRect(0, 0, 256, 340);
  pg.strokeStyle = "#8a5a2b"; pg.lineWidth = 5; pg.strokeRect(10, 10, 236, 320);
  pg.fillStyle = "#c1121f"; pg.font = "900 44px Arial"; pg.textAlign = "center";
  pg.fillText("♥ ♥ ♥", 128, 66);
  pg.fillStyle = "#5a4632";
  for (let i = 0; i < 7; i++) pg.fillRect(34, 105 + i * 30, 188 - (i % 3) * 34, 9);
  const pTex = new THREE.CanvasTexture(pc); pTex.colorSpace = THREE.SRGBColorSpace; pTex.anisotropy = MAX_ANISO;
  // kertas melengkung: bidang bersegmen dibengkokkan ke belakang di atas
  const pGeo = new THREE.PlaneGeometry(0.78, 1.05, 6, 10);
  const posA = pGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posA.count; i++) {
    const y = posA.getY(i), k = Math.max(0, (y - 0.05) / 0.48);
    posA.setZ(i, -k * k * 0.34); posA.setX(i, posA.getX(i) * (1 - k * 0.16));
  }
  pGeo.computeVertexNormals();
  letterPaper = new THREE.Mesh(pGeo, new THREE.MeshStandardMaterial({
    map: pTex, roughness: 0.9, side: THREE.DoubleSide }));
  put(letter, letterPaper, 0, 0.1, 0);
  // tepi menghitam terbakar (opacity naik mengikuti progres bakar)
  charEdge = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5),
    new THREE.MeshBasicMaterial({ color: "#1a120c", transparent: true, opacity: 0.25, side: THREE.DoubleSide }));
  charEdge.position.set(0, 0.42, -0.1); charEdge.rotation.x = -0.55; letter.add(charEdge);
  // lidah api hidup: kerucut berlapis oranye/kuning/putih, aditif
  const flameCols: [string, number, number][] = [["#ff5a00", 0.34, 0.95], ["#ff9e00", 0.25, 0.8], ["#ffd21f", 0.16, 0.62], ["#fff3c4", 0.09, 0.42]];
  flameCols.forEach(([col, r, h], i) => {
    const f = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.82 - i * 0.1,
        blending: THREE.AdditiveBlending, depthWrite: false }));
    f.position.set((i - 1.5) * 0.07, 0.55 + h / 2, 0.02); f.userData.ph = i * 1.7;
    letter.add(f); flames.push(f);
  });
  for (const sd of [-1, 1]) { // lidah api samping menjilat
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.62, 8),
      new THREE.MeshBasicMaterial({ color: "#ff7a1a", transparent: true, opacity: 0.75,
        blending: THREE.AdditiveBlending, depthWrite: false }));
    f.position.set(sd * 0.3, 0.72, 0); f.rotation.z = -sd * 0.42; f.userData.ph = sd * 2.3;
    letter.add(f); flames.push(f);
  }
  // partikel bara naik
  const N = 42, ePos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { ePos[i * 3] = (Math.sin(i * 12.9) * 0.3); ePos[i * 3 + 1] = (i % 14) / 14 * 1.5; ePos[i * 3 + 2] = Math.cos(i * 7.7) * 0.12; }
  const eGeo = new THREE.BufferGeometry();
  eGeo.setAttribute("position", new THREE.BufferAttribute(ePos, 3));
  emberPts = new THREE.Points(eGeo, new THREE.PointsMaterial({
    color: "#ffb020", size: 0.055, transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false }));
  emberPts.position.y = 0.55; letter.add(emberPts);
  // asap membubung
  for (let i = 0; i < 6; i++) {
    const sm = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8),
      new THREE.MeshBasicMaterial({ color: "#9aa4ae", transparent: true, opacity: 0.3, depthWrite: false }));
    sm.userData.ph = i / 6; letter.add(sm); smokePuffs.push(sm);
  }
  fireLight = new THREE.PointLight("#ff8a2a", 26, 9, 1.7);
  fireLight.position.set(0, 0.9, 0.7); letter.add(fireLight); // cahaya pijar berkedip
  letter.position.set(0, -0.62, 0.42); letter.rotation.set(-0.18, 0.1, 0.06);
  letter.scale.setScalar(1.45); // besar terbaca di close-up detik pertama
  nadia.c.hand.add(letter);
}
// amplop surat ASLI: di tangan Bu Lastri (kantor pos), lalu dibaca Nadia (teras)
function makeEnvelope(): THREE.Group {
  const env = new THREE.Group();
  put(env, box(0.92, 0.62, 0.05, "#f7ead0"), 0, 0, 0);
  const flap = put(env, box(0.92, 0.34, 0.03, "#ecd9ae"), 0, 0.16, 0.035); flap.rotation.x = 0.12;
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 16), mat("#c1121f", 0.45));
  seal.rotation.x = Math.PI / 2; put(env, seal, 0, 0.02, 0.06);       // segel hati merah
  put(env, box(0.34, 0.07, 0.02, "#8a5a2b"), -0.2, -0.18, 0.04);
  put(env, box(0.26, 0.07, 0.02, "#8a5a2b"), -0.24, -0.28, 0.04);
  env.position.set(0, -0.66, 0.4); env.rotation.set(-0.25, 0.08, -0.05);
  env.scale.setScalar(1.3);
  return env;
}
const envLastri = makeEnvelope(); lastri.c.hand.add(envLastri);
const envNadia = makeEnvelope(); envNadia.position.set(0, -0.72, 0.3); nadia.c.arms[0].e.add(envNadia);

// ---------- meja pinangan melayang (hook) + piring/gelas fisika ----------
const flipTable = new THREE.Group(); scene.add(flipTable);
const flying: { m: THREE.Mesh; v: [number,number,number]; r: [number,number,number]; p0: [number,number,number] }[] = [];
{
  put(flipTable, box(3.6, 0.22, 1.9, "#8a5a2b"), 0, 1.35, 0);
  put(flipTable, box(3.8, 0.12, 2.1, "#c1121f"), 0, 1.5, 0); // taplak merah pinangan
  for (const sx of [-1,1]) for (const sz of [-1,1]) put(flipTable, box(0.18,1.35,0.18,"#6b4a33"), sx*1.6, 0.67, sz*0.8);
  // seserahan di atas meja
  put(flipTable, box(0.9,0.55,0.7,"#f2c14e"), -1.1, 1.85, 0);
  put(flipTable, box(0.7,0.45,0.6,"#e86a9a"), 0.1, 1.8, -0.3);
  const ringBox = put(flipTable, box(0.45,0.3,0.45,"#7a1020"), 1.1, 1.72, 0.25);
  flipTable.position.set(-17.2, 0, 2.6);
  const cols=["#ffffff","#dff2fb","#ffd21f","#e86a9a","#ffffff","#c9a86a"];
  for (let i=0;i<12;i++){
    const isCup=i%3===0;
    const m=new THREE.Mesh(isCup?new THREE.CylinderGeometry(0.17,0.12,0.34,12):new THREE.CylinderGeometry(0.34,0.26,0.09,16), mat(cols[i%6],0.35));
    scene.add(m);
    const p0:[number,number,number]=[-18.6+ (i%6)*0.55, 1.72+Math.floor(i/6)*0.25, 2.25+(i%2)*0.7];
    flying.push({m,p0,v:[(i%5-2)*1.5, 5.2+(i%4)*1.1, 1.6+(i%3)*0.9],r:[2+i,3-i*0.4,1.5+i*0.7]});
  }
  // sofa ruang tamu di belakang aktor
  put(scene, box(7.5,1.1,1.6,"#2a6b9e"), -17.2, 0.85, -3.2);
  put(scene, box(7.5,2.2,0.5,"#2563d8"), -17.2, 1.9, -3.9);
  for (const sx of [-1,1]) put(scene, box(0.8,1.7,1.7,"#1d4e79"), -17.2+sx*3.9, 1.2, -3.2);
}
function applyTable(t:number){
  // slow-motion sebentar: waktu meja berjalan lambat 0.45-2.6 dtk
  const tt = t<0.45?0 : t<2.6? (t-0.45)*0.45 : 0.97+(t-2.6)*1.15;
  if (tt<=0){ flipTable.position.set(-17.2,0,2.6); flipTable.rotation.set(0,0,0); }
  else {
    const g=9.8, vy=6.4;
    let y=vy*tt-0.5*g*tt*tt; const floorY=0.15;
    let bounce=0;
    if (y<floorY){ const tb=tt-1.32; y=floorY+Math.max(0,2.2*tb-0.5*g*tb*tb)*(tb<0.45?1:0); bounce=Math.min(1,Math.max(0,tb*3)); }
    flipTable.position.set(-17.2+Math.min(tt,1.6)*0.9, Math.max(floorY,y), 2.6+Math.min(tt,1.6)*1.15);
    flipTable.rotation.set(Math.min(tt*2.5,Math.PI*0.92), tt*0.7, Math.sin(tt*2.2)*0.35*(1-bounce*0.7));
  }
  for (const f of flying){
    if (tt<=0){ f.m.position.set(...f.p0); f.m.rotation.set(0,0,0); continue; }
    const g=9.8; let x=f.p0[0]+f.v[0]*tt, z=f.p0[2]+f.v[2]*tt;
    let y=f.p0[1]+f.v[1]*tt-0.5*g*tt*tt;
    if (y<0.18){ const tb=tt-1.25; y=0.18+Math.max(0,(1.6)*tb-0.5*g*tb*tb)*(tb<0.35?1:0); }
    f.m.position.set(x,Math.max(0.18,y),z);
    f.m.rotation.set(f.r[0]*tt,f.r[1]*tt,f.r[2]*tt);
  }
  flipTable.visible = t < STARTS[5];
  flying.forEach(f=>f.m.visible = t < STARTS[5]);
}

function applyProps(t: number, idx: number) {
  applyTable(t); letter.visible=false;
  // api hidup + kertas menghitam melengkung menyusut sampai jadi abu (baris 6)
  const burn = seg(t, 0.15, STARTS[5]);                    // progres bakar 0..1
  letter.visible = t < STARTS[5] + 0.2;
  if (letter.visible) {
    const flick = 0.86 + Math.sin(t * 11.3) * 0.09 + Math.sin(t * 23.7) * 0.07 + Math.sin(t * 5.1) * 0.06;
    const fireScale = (1 - burn * 0.62) * flick;
    flames.forEach((f, i) => {
      const w = Math.sin(t * (7 + i * 1.3) + f.userData.ph);
      f.scale.set(1 + w * 0.16, fireScale * (1 + w * 0.22), 1);
      f.rotation.z = (i >= 4 ? (i === 4 ? 0.42 : -0.42) : 0) + Math.sin(t * 6.2 + f.userData.ph) * 0.13;
      f.position.x += Math.sin(t * 9 + f.userData.ph) * 0.0006;
    });
    letterPaper.scale.y = 1 - burn * 0.58;                  // kertas habis terbakar
    letterPaper.position.y = 0.1 - burn * 0.3;
    letterPaper.rotation.x = -burn * 0.5;                   // makin melengkung
    (letterPaper.material as THREE.MeshStandardMaterial).color.setScalar(1 - burn * 0.72); // menghitam
    (charEdge.material as THREE.MeshBasicMaterial).opacity = 0.25 + burn * 0.7;
    charEdge.position.y = 0.42 - burn * 0.42;
    emberPts.rotation.y = t * 1.4;
    emberPts.position.y = 0.55 + Math.sin(t * 2.2) * 0.05;
    (emberPts.material as THREE.PointsMaterial).opacity = 0.95 * (1 - burn * 0.6);
    smokePuffs.forEach((sm) => {
      const cyc = (t * 0.32 + sm.userData.ph) % 1;
      sm.position.set(Math.sin((cyc + sm.userData.ph) * 9) * 0.16, 1.15 + cyc * 1.5, -0.05);
      sm.scale.setScalar(0.7 + cyc * 1.9);
      (sm.material as THREE.MeshBasicMaterial).opacity = 0.3 * (1 - cyc) * (1 - burn * 0.4);
    });
    fireLight.intensity = 26 * fireScale * (0.85 + Math.sin(t * 17.9) * 0.15);
    letter.rotation.z = 0.06 + Math.sin(t * 1.6) * 0.03;
  }
  nadia.holdArm = null; lastri.holdArm = idx<=1 ? [-1.7,0.2,-0.9] : null;
  if (idx===8||idx===9) lastri.holdArm=[-1.1,0.25,-0.5];
  envLastri.visible = idx === 8 || idx === 9;
  envNadia.visible = idx >= 10;
  // layar laptop: garis melacak menyapu baris kode, kursor berkedip
  const sweep = (t * 0.45) % 1;
  codeBar.position.y = 1.08 - sweep * 0.85;
  (codeBar.material as THREE.MeshBasicMaterial).opacity = idx === 6 ? 0.55 : 0.3;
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
  a.body.pos.x = x; a.body.pos.z = z; // kinematik saat berpindah latar: tidak tersangkut collider
}
function buildStatics(): StaticCollider[] {
  return [
    { kind: "box", minX: -32, maxX: -20.6, minZ: -4.75, maxZ: -4.25, top: 2.6 }, // pagar halaman kiri
    { kind: "box", minX: -15.4, maxX: -4, minZ: -4.75, maxZ: -4.25, top: 2.6 },  // pagar halaman kanan
    { kind: "box", minX: -31, maxX: -5, minZ: -17, maxZ: -8.8, top: 12 },        // rumah Nadia
    { kind: "box", minX: -12.2, maxX: 10.2, minZ: -11.5, maxZ: -3.4, top: 11 },  // rumah berdempetan warung kopi
    { kind: "box", minX: -6.2, maxX: 4.2, minZ: -4.4, maxZ: -3.1, top: 1.7 },    // counter warung kopi
    { kind: "box", minX: -2.5, maxX: 0.3, minZ: 0.62, maxZ: 2.0, top: 1.5 },     // meja laptop Rizki
    { kind: "box", minX: 9.6, maxX: 18.4, minZ: -7.6, maxZ: -4.8, top: 8.5 },    // kantor pos: dinding+loket
    { kind: "box", minX: 8.2, maxX: 10.6, minZ: -2.1, maxZ: -0.3, top: 1.5 },    // meja kantor pos kiri
    { kind: "box", minX: 17.6, maxX: 20.0, minZ: -2.3, maxZ: -0.5, top: 1.5 },   // meja kantor pos kanan
    { kind: "box", minX: 21, maxX: 37, minZ: -8.5, maxZ: -7.9, top: 11 },        // dinding teras Bu Lastri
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
    if (a.holdArm) dp.armR = [...a.holdArm] as Pose["armR"]; // tangan surat stabil, termasuk saat jalan
    a.c.setPose(dp);
    a.c.setPuff(a.cheek * 0.18); // pipi tipis saja, bukan bentol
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
// Latar berpindah: halaman rumah -> warung kopi -> warung -> teras.
// Waktu ganti latar diturunkan dari STARTS (baris narator/foto/melamar).
const SETS: { t: number; pos: { [k: string]: [number, number] } }[] = [
  { t: 0, pos: { lastri: [-17.2, 0.5], nadia: [-19.9, 0.9], rizki: [-14.6, -0.2] } },          // halaman rumah
  { t: STARTS[5], pos: { nadia: [-3.9, 1.0], rizki: [-1.2, 0.05], lastri: [1.6, 0.6] } },      // warung kopi (Rizki duduk laptop)
  { t: STARTS[7], pos: { nadia: [13.0, 0.6], rizki: [10.6, 1.0], lastri: [16.0, 0.2] } },      // kantor pos
  { t: STARTS[9], pos: { nadia: [25.3, -0.8], rizki: [27.8, -1.2], lastri: [30.6, -1.8] } },   // teras rumah
];
const WALK_DUR = 4.0; // jalan berpindah tempat selama 4 detik pertama latar baru
function setPos(t: number, k: string): [number, number] {
  let i = 0; while (i < SETS.length - 1 && t >= SETS[i + 1].t) i++;
  if (i === 0) return SETS[0].pos[k];
  const a = SETS[i - 1].pos[k], b = SETS[i].pos[k];
  const kk = seg(t, SETS[i].t, SETS[i].t + WALK_DUR);
  if (kk >= 1) return b;
  // titik singgah di trotoar/jalan agar tidak tembus pagar, etalase, meja
  const off = k === "rizki" ? 0 : k === "lastri" ? 2.6 : -2.6;
  // warung kopi: titik singgah khusus agar tidak tembus meja laptop Rizki
  const warungVia: { [k: string]: [number, number] } = { nadia: [-5.5, 4.2], rizki: [-3.4, 3.8], lastri: [3.2, 4.2] };
  const via: [number, number] = i === 1 ? warungVia[k]
    : [(a[0] + b[0]) / 2 + off * 0.4, 3.6 + Math.abs(off) * 0.3];
  if (kk < 0.5) { const u = seg(kk, 0, 0.5); return [lerp(a[0], via[0], u), lerp(a[1], via[1], u)]; }
  const u = seg(kk, 0.5, 1); return [lerp(via[0], b[0], u), lerp(via[1], b[1], u)];
}
function moving(t: number): boolean { return SETS.some(s => s.t > 0 && t >= s.t && t < s.t + WALK_DUR); }

function update(t: number) {
  const idx = Math.max(0, STARTS.findIndex((s, i) => t >= s && (i === STARTS.length - 1 || t < STARTS[i + 1])));
  const speaker = SPEAKER[idx];
  applyProps(t, idx); // surat terbakar / amplop asli / layar laptop
  const acts: { [k: string]: Actor } = { nadia, rizki, lastri };
  const walk = moving(t);
  const ctaRaise = t >= STARTS[13] + 3.8;
  for (const k of Object.keys(acts)) {
    const a = acts[k]; a.boost = k === speaker && !walk && !(k === "rizki" && idx === 6) ? 0.55 : 0; // duduk laptop: tanpa boost ke meja
    const [x, z] = setPos(t, k);
    const other = k === "lastri" ? "nadia" : k === "nadia" ? "rizki" : "nadia";
    const [ox, oz] = setPos(t, other);
    // wajah condong ke lawan bicara tapi tetap terlihat dari kamera depan;
    // Nadia pemeran utama lebih menghadap kamera. Tanpa sorot belakang.
    const ryFace = faceTo(x, z, ox, oz);
    let ry = walk ? faceTo(x, z, x + (setPos(t + 0.15, k)[0] - x), z + (setPos(t + 0.15, k)[1] - z) + 0.001)
      : ryFace * (k === speaker ? 0.22 : 0.45) // pembicara dari depan, bukan profil menyamping;
    if (k === "nadia" && t < STARTS[1]) ry = 0.1; // dari depan, surat terbakar diangkat ke kamera
    let pose = explainPose;
    if (k === speaker) pose = pointPose;
    if (k === "nadia") {
      if (idx <= 1) pose = shockPose;
      else if (idx === 4) pose = explainPose;                  // menjelaskan jebakan
      else if (idx === 7) pose = explainPose;
      else if (idx >= 10) pose = shyPose;
      else if (k !== speaker) pose = shyPose;
    }
    if (k === "rizki") {
      if (idx <= 2) pose = shockPose;
      else if (idx === 9) pose = bowPose;                      // membungkuk melamar
      else if (idx === 12) pose = heartPose;                   // haru cinta asli
      else if (k !== speaker) pose = shyPose;
    }
    if (k === "lastri") {
      if (idx <= 1) pose = raisedPose; else if (idx === 4) pose = pointPose;
      else if (idx === 8) pose = heartPose;
      else if (idx === 11) pose = explainPose;
      else if (k !== speaker) pose = sternPose;
    }
    if (ctaRaise) pose = raisedPose;
    const speaking = k === speaker && TALKING[idx] && !ctaRaise;
    const lineAge = t - STARTS[idx];
    // ekspresi hidup: ganti emosi tiap baris, blink/pupil/partikel dari rig
    const emo = EMO[idx][k as "nadia" | "rizki" | "lastri"];
    if (a.lastEmo !== emo) { a.rig.setEmotion(emo, 200, t); a.lastEmo = emo; }
    const gaze = Math.max(-1, Math.min(1, (ryFace - ry) * 1.4));
    const fr = a.rig.update(t, { gx: gaze, gy: 0 }, speaking);
    a.cheek = fr.cheek; a.breath = fr.breath; a.headTilt = fr.headTilt; a.hairSway = fr.hairSway;
    a.c.drawFace(fr.face); // mulut bicara saat speaking, pendengar bereaksi via emosi
    const energy = idx === 1 || idx === 3 ? 1.25 : idx === 10 || idx === 11 ? 1.1 : idx === 8 || idx === 12 ? 0.65 : 1.0;
    pose = lifePose(pose, t, a.seed, speaking, lineAge, Math.max(-0.7, Math.min(0.7, ryFace - ry)), energy);
    pose.hipY += fr.breath; pose.head[2] += fr.headTilt;
    // pendengar mundur selangkah kecil saat baris baru mulai (reaksi natural)
    let px = x, pz = z;
    if (!speaking && !walk && !ctaRaise) {
      const back = Math.exp(-lineAge * 2.2) * 0.22;
      const dx = x - ox, dz = z - oz, dl = Math.hypot(dx, dz) || 1; px += dx / dl * back; pz += dz / dl * back;
    }
    if (k === "rizki" && idx === 6 && !walk) {
      // DUDUK seperti hacker: kursi warung, badan condong ke laptop,
      // kedua tangan mengetik cepat bergantian di keyboard.
      px = -1.2; pz = 0.05; ry = 0.06;
      const tap = Math.sin(t * 15), tap2 = Math.sin(t * 15 + Math.PI);
      pose = P({
        armL: [-0.92 + tap * 0.07, 0.18, -0.62 + tap2 * 0.09],
        armR: [-0.92 + tap2 * 0.07, 0.18, -0.62 + tap * 0.09],
        legL: [-1.42, 1.38], legR: [-1.42, 1.38],             // paha maju, lutut menekuk
        torso: [0.22 + Math.sin(t * 2.1) * 0.015, 0, 0],      // condong serius ke layar
        head: [0.28 + Math.sin(t * 3.3) * 0.03, Math.sin(t * 1.7) * 0.05, 0],
        hipY: 1.04,                                           // duduk di kursi (bukan berdiri)
      });
    }
    if (walk && !ctaRaise) placeWalk(a, px, pz, ry);
    else place(a, px, pz, ry, pose);
  }
  applyPhysics(t);
  // Kamera dari depan, Nadia selalu dalam sorotan, spline halus.
  // Kunci kamera diturunkan dari STARTS agar mudah diganti timing final.
  const S = STARTS;
  const CIN: CamKey[] = [
    // HOOK detik pertama: close-up surat terbakar di tangan Nadia, api hidup,
    // lalu wajah Nadia, pull-back wide halaman rumah tiga tokoh
    [0, [-16.1, 3.05, 4.7], [-16.85, 2.75, 0.9]],
    [1.3, [-16.35, 3.2, 3.9], [-16.85, 2.85, 0.9]],
    [2.7, [-15.6, 3.5, 6.4], [-17.2, 2.7, 0.5]],
    [4.3, [-17.0, 6.8, 13.5], [-17.5, 2.0, -2.5]],
    [S[1], [-17.2, 3.25, 6.2], [-17.2, 2.05, 0.5]],           // Nadia menuduh
    [S[2], [-19.9, 3.25, 6.6], [-19.9, 2.05, 0.9]],           // Rizki kaget
    [S[3], [-14.6, 3.25, 5.5], [-14.6, 2.05, -0.2]],          // Bu Lastri marah
    [S[4], [-17.2, 3.25, 6.2], [-17.2, 2.05, 0.5]],           // Nadia menjelaskan
    // warung kopi: narator twist, tracking jalan berpindah latar
    [S[5], [-13.5, 5.6, 12.5], [-15.0, 2.2, 0.5]],
    [S[5] + 2.2, [-7.0, 5.2, 12.8], [-8.0, 2.2, 1.0]],
    [S[5] + WALK_DUR, [-1.2, 3.0, 6.6], [-1.2, 1.9, 0.6]],    // tiba warung, Rizki ke laptop
    [S[6], [-1.2, 3.0, 6.6], [-1.2, 1.9, 0.6]],               // Rizki duduk melacak
    // kantor pos: Nadia berjalan bertanya, Bu Lastri mengaku
    [S[7], [3.5, 5.4, 12.5], [2.0, 2.2, 1.2]],
    [S[7] + 2.2, [8.5, 4.6, 11.5], [8.0, 2.2, 1.0]],
    [S[7] + WALK_DUR, [13.0, 3.25, 6.3], [13.0, 2.05, 0.6]],  // tiba kantor pos, Nadia
    [S[8], [16.0, 3.25, 5.9], [16.0, 2.05, 0.2]],             // Bu Lastri + amplop asli
    // teras rumah: Rizki berjalan tiba, melamar, surat asli dibacakan
    [S[9], [19.5, 5.2, 11.5], [17.0, 2.2, 0.4]],
    [S[9] + 2.2, [24.5, 4.6, 9.5], [24.0, 2.2, -0.6]],
    [S[9] + WALK_DUR, [27.8, 3.25, 4.5], [27.8, 2.05, -1.2]], // Rizki melamar close
    [S[10], [25.3, 3.25, 4.9], [25.3, 2.05, -0.8]],           // Nadia: bacakan surat asli
    [S[11], [30.6, 3.25, 3.9], [30.6, 2.05, -1.8]],           // Bu Lastri merestui
    [S[12], [25.3, 3.25, 4.9], [25.3, 2.05, -0.8]],           // narator: Nadia + surat asli
    [S[13], [27.8, 3.25, 4.5], [27.8, 2.05, -1.2]],           // CTA Rizki
    [S[13] + 4.2, [28.0, 4.6, 7.6], [28.0, 2.3, -1.2]],       // pull-back tiga tokoh teras
    [DUR, [28.0, 4.2, 8.6], [28.0, 2.4, -1.2]],
  ];
  const [cp, cl] = camPath(t, CIN);
  const [spx, spz] = setPos(t, speaker);
  // Zoom halus ke pembicara: satu karakter utuh full body memenuhi frame,
  // bergantian tiap ganti bicara. Timing pas: transisi mulai tepat di
  // awal baris bicara (S[idx]), 0,9 detik halus, lalu shot ditahan
  // sampai baris selesai agar ekspresi terbaca, tidak cepat/telat.
  const FACE_IDX = [1, 2, 8, 10]; // emosi kuat: close-up wajah; lain: full body utuh
  const closeOf = (k: string, tt: number, lineIdx = idx): [[number, number, number], [number, number, number]] => {
    const [ax, az] = setPos(tt, k);
    if (k === "rizki" && lineIdx === 6) return [[ax - 0.3, 3.0, az + 6.4], [ax - 0.1, 1.85, az + 0.7]]; // duduk laptop full
    if (FACE_IDX.includes(lineIdx)) return [[ax, 3.55, az + 3.1], [ax, 3.05, az]];
    return [[ax, 3.25, az + 5.7], [ax, 2.05, az]];
  };
  let camP: [number, number, number] = cp, camL: [number, number, number] = cl;
  if (t >= S[1] && t < S[13] + 4.2 && !moving(t)) {
    const [curP, curL] = closeOf(speaker, t);
    let fromP = cp, fromL = cl;
    if (idx > 1) { const [pp, pl] = closeOf(SPEAKER[idx - 1], S[idx] - 0.01, idx - 1); fromP = pp; fromL = pl; }
    const kk = seg(t - S[idx], 0, 0.9);
    const mix3 = (a: number[], b: number[]): [number, number, number] =>
      [lerp(a[0], b[0], kk), lerp(a[1], b[1], kk), lerp(a[2], b[2], kk)];
    camP = mix3(fromP, curP); camL = mix3(fromL, curL);
    // two-shot depan berdua full body: Nadia menjelaskan (baris 5) dan
    // surat asli dibacakan (baris 11, Nadia + Rizki + amplop bersama)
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
    if (idx === 4) twoShot("lastri", "nadia", S[4], S[5]);
    if (idx === 10) twoShot("nadia", "lastri", S[10], S[11]);
    // INSERT layar laptop bukti melacak: paruh kedua baris Rizki hacker,
    // kamera zoom halus ke layar kode (baris JEJAK DITEMUKAN terbaca),
    // lalu kembali ke Rizki sebelum baris selesai.
    if (idx === 6) {
      const f = seg(t, S[6] + 2.1, S[6] + 2.9) * (1 - seg(t, S[7] - 0.9, S[7] - 0.15));
      if (f > 0) {
        camP = [lerp(camP[0], -0.55, f), lerp(camP[1], 2.35, f), lerp(camP[2], 4.15, f)];
        camL = [lerp(camL[0], -0.82, f), lerp(camL[1], 2.12, f), lerp(camL[2], 1.05, f)];
      }
    }
    // sorot samping SEBENTAR saja untuk variasi (restu Bu Lastri, ~1,2 dtk),
    // utama tetap depan pembicara full/wajah.
    if (idx === 11) {
      const f = seg(t, S[11] + 0.5, S[11] + 1.1) * (1 - seg(t, S[11] + 1.7, S[11] + 2.3));
      camP = [camP[0] + f * 2.4, camP[1], camP[2] - f * 1.1];
    }
  } else if (moving(t)) {
    // Pindah tempat seru: tracking tokoh berjalan seperti pemain sepakbola
    // disorot di lapangan — mulai dari DEPAN, bergeser halus ke SAMPING,
    // kamera drone naik pull-back dari udara di tengah lalu zoom turun
    // kembali ke pembicara. Tokoh tetap pusat frame full body, sebentar saja.
    const wStart = Math.max(...SETS.filter(s2 => s2.t > 0 && t >= s2.t).map(s2 => s2.t));
    const wp = Math.min(1, (t - wStart) / WALK_DUR);
    const ang = wp * 1.15;                       // depan -> depan-samping
    const drone = Math.sin(wp * Math.PI);        // naik di tengah, turun lagi
    const dist = 6.2 + drone * 5.5;              // pull-back udara lalu zoom turun
    camP = [spx + Math.sin(ang) * dist, 3.3 + drone * 5.2, spz + Math.cos(ang) * dist];
    camL = [spx, 2.1, spz];
  } else if (t >= S[13] + 4.2) {
    // akhir CTA: blend halus dari close Rizki ke wide teras tiga tokoh
    const [bp, bl] = closeOf("rizki", t);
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
  text("IBU INI MEMBALIK MEJA PINANGAN", W / 2, 44, 31, "#ffd21f", "#c1121f", 10);
  text("DI DEPAN TAMU!", W / 2, 94, 40, "#ffd21f", "#c1121f", 10);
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
