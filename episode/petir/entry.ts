import * as THREE from "three";
import { Character, box, mat, type Pose } from "../../engine/app/src/anim/character";
import { PhysicsWorld, type Body, type StaticCollider } from "../../modul/physics";
import { newWalkState, updateWalk, type WalkState } from "../../modul/walk";
import { buildHairStyle, hairStyleByCode, SKIN_PEACH } from "../../modul/hairface";
import { applyOutfit, outfitByCode } from "../../modul/outfit";
import { ExpressionRig, type Emotion2 } from "../../modul/expression";
import { livingMotion, blendPoseOvershoot, springStep, reactionDelay } from "../../modul/motion";
import { RainLayer, makeWetGround, raincoatFrontPoint, raincoatFlapPoint, GAZE_OFFSET, browTilt } from "../../modul/rain";
// Kode ekspresi-hujan milik user sendiri (modul/ekspresi-hujan):
import { makeRaincoat } from "../../modul/ekspresi-hujan/props";
import { sign as kitSign, ball as kitBall, tube as kitTube, V } from "../../modul/ekspresi-hujan/kit";
import { warung } from "../../modul/ekspresi-hujan/sets";

/* ============================================================
 * DIA MENYANYI DI HUJAN, PETIR MENYAMBAR PAYUNGNYA!
 * Episode Three.js DUNIA BLOXE 75 detik lucu + tutorial petir.
 * Tokoh BARU (nama/rambut/model baju beda episode sebelumnya):
 *   Bimo   H009 Spiky Jabrik hitam,  B059 Kaos Kuning motif batik
 *   Tania  H031 Ponytail cokelat,    B197 Cardigan Pink motif kotak
 *   Pak RT H024 Belah Samping cokelat + peci, B251 Batik Hijau Daun
 * Hook detik pertama: petir menyambar ujung logam payung Bimo
 * saat menyanyi di hujan, payung bolong, rambut berdiri lucu.
 * Adegan terbentuknya petir VISUAL: drone naik ke awan, partikel
 * es/air bergesek, muatan + / - berpisah, kilatan dalam awan,
 * saluran bercabang turun menyambar payung, lalu tutorial.
 * Latar: jalan kampung hujan -> awan (drone) -> teras warung ->
 * halaman rumah -> pos ronda. Latar putih terang walau hujan.
 * Motion lentur: livingMotion()+blendPoseOvershoot().
 * ============================================================ */

const W = 720, H = 1280, DUR = 75;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setSize(720, 1280); renderer.setPixelRatio(1);
const MAX_ANISO = renderer.capabilities.getMaxAnisotropy();
const scene = new THREE.Scene();
scene.background = new THREE.Color("#f4f8fb");
scene.fog = new THREE.Fog("#f4f8fb", 110, 260);
scene.add(new THREE.HemisphereLight("#ffffff", "#dfe8ee", 2.05));
const sun = new THREE.DirectionalLight("#ffffff", 2.1); sun.position.set(-18, 24, 16); scene.add(sun);
const camera = new THREE.PerspectiveCamera(64, 9 / 16, 0.1, 320);
const fill = new THREE.DirectionalLight("#ffffff", 0.9); fill.position.set(1, 2, 3);
camera.add(fill, fill.target); fill.target.position.set(0, 0, -5); scene.add(camera);
const flashLight = new THREE.PointLight("#fff6c8", 0, 90); flashLight.position.set(-18, 18, 6); scene.add(flashLight);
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
  c.fillStyle = fg; c.font = `900 ${text.length > 16 ? 62 : text.length > 11 ? 80 : 104}px Arial`; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(text, 512, 100);
  const tex = new THREE.CanvasTexture(sc); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = MAX_ANISO;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.1875), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
}

// ---------- dialog persis + timing dari audio final ----------
const LINES: [string, string][] = [
  ["Narator", "Bimo menyanyi di hujan, petir menyambar payungnya!"],
  ["Bimo", "Aduh, payungku bolong, rambutku berdiri!"],
  ["Tania", "Bimo, kenapa petir menyambar payungmu?"],
  ["Pak RT", "Karena ujung payung logam itu paling tinggi!"],
  ["Bimo", "Jadi petir mencari jalan tercepat ke tanah?"],
  ["Pak RT", "Betul, muatan listrik awan melompat ke benda tinggi."],
  ["Narator", "Awan bergesek, muatan menumpuk, lalu menyambar."],
  ["Tania", "Makanya jangan berteduh di bawah pohon tinggi!"],
  ["Pak RT", "Masuk rumah, jauhi logam, tunggu petir berhenti."],
  ["Bimo", "Tutorialnya jelas, sekarang aku aman di teras."],
  ["Tania", "Rambutmu masih berdiri, lucu sekali!"],
  ["Pak RT", "Tertawa boleh, tapi ingat aturan petirnya."],
  ["Narator", "Petir menyambar yang tertinggi, jadi berlindunglah di dalam."],
  ["Bimo", "Kalau kalian suka animasi seperti ini, jangan lupa like, comment, dan share ya. Terima kasih."],
];
const STARTS = [0.3, 5.362, 9.998, 14.782, 19.606, 24.763, 31.006, 36.468, 41.331, 46.959, 52.172, 56.715, 62.21, 68.324];
const DURS = [3.662, 3.136, 3.184, 3.324, 3.457, 4.043, 3.662, 3.263, 3.928, 3.713, 2.943, 3.795, 4.314, 6.01];
const SPEAKER = ["bimo", "bimo", "tania", "pakrt", "bimo", "pakrt", "bimo", "tania", "pakrt", "bimo", "tania", "pakrt", "bimo", "bimo"];
const TALKING = [false, true, true, true, true, true, false, true, true, true, true, true, false, true];
const BIG = ["PETIR MENYAMBAR PAYUNG!", "PAYUNGKU BOLONG!", "KENAPA PAYUNGMU?!", "UJUNGNYA PALING TINGGI!", "JALAN TERCEPAT KE TANAH?", "MUATAN MELOMPAT!", "AWAN BERGESEK, MENYAMBAR!", "JANGAN DI BAWAH POHON!", "MASUK RUMAH, JAUHI LOGAM!", "AMAN DI TERAS!", "RAMBUTNYA BERDIRI!", "INGAT ATURAN PETIR!", "BERLINDUNG DI DALAM!", "LIKE, COMMENT, SHARE!"];
const EMO: Record<string, Emotion2>[] = [
  { bimo: "happy", tania: "surprise", pakrt: "surprise" },
  { bimo: "surprise", tania: "surprise", pakrt: "strict" },
  { bimo: "nervous", tania: "surprise", pakrt: "strict" },
  { bimo: "nervous", tania: "neutral", pakrt: "strict" },
  { bimo: "surprise", tania: "neutral", pakrt: "strict" },
  { bimo: "neutral", tania: "surprise", pakrt: "determined" },
  { bimo: "surprise", tania: "surprise", pakrt: "strict" },
  { bimo: "nervous", tania: "determined", pakrt: "strict" },
  { bimo: "neutral", tania: "neutral", pakrt: "determined" },
  { bimo: "happy", tania: "happy", pakrt: "happy" },
  { bimo: "shy", tania: "laugh", pakrt: "laugh" },
  { bimo: "happy", tania: "happy", pakrt: "strict" },
  { bimo: "happy", tania: "happy", pakrt: "happy" },
  { bimo: "happy", tania: "happy", pakrt: "happy" },
];
const STRIKE1 = 0.95;                       // sambaran hook
const STRIKE2 = STARTS[6] + 2.7;            // sambaran adegan awan
const STRIKE3 = STARTS[12] + 1.4;           // petir jauh penutup

// ---------- dunia dasar: tanah basah berkilau + riak, jalan, bukit ----------
const ground = new THREE.Mesh(new THREE.PlaneGeometry(280, 280), mat("#b9d6ab", 0.95));
ground.rotation.x = -Math.PI / 2; ground.position.set(5, -0.06, 0); scene.add(ground);
const wet = makeWetGround(170, "#d7e4ef");   // sheen terang + cincin riak (modul/rain)
wet.group.position.set(5, 0, 2); scene.add(wet.group);
flatBox(200, 0.04, 5.5, "#7d858f", 5, 0.0, 8.5);                       // aspal basah berkilau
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
function tree(s: number, tall = false) {
  const g = new THREE.Group(); put(g, box(0.46, tall ? 6.4 : 2.8, 0.46, "#6b4a33"), 0, tall ? 3.2 : 1.4, 0);
  const gr = ["#4f8f3a", "#5da443", "#3f7c33"];
  const topY = tall ? 6.6 : 3.0;
  for (let i = 0; i < 15; i++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(tall ? 1.15 : 0.8, 0), mat(gr[i % 3], 0.9));
    put(g, m, Math.sin(i * 2.4) * 1.35 * ((i % 4) / 3), topY + (i % 5) * 0.45, Math.cos(i * 2.4) * ((i % 3) / 2));
  }
  g.scale.setScalar(s); return g;
}
for (const [x, z, s] of [[-30, -3.4, 1.2], [-8.5, -3.2, 1.05], [8.2, -3.4, 1.1], [21.5, -3.2, 1.15], [42, -2, 1.25]] as const)
  put(scene, tree(s), x, 0, z);
put(scene, tree(1.35, true), -24.5, 0, -4.2);        // pohon TINGGI (tutorial: jangan berteduh di bawahnya)
for (const lx of [-27, -11, 4, 20, 36]) {
  put(scene, box(0.16, 5.4, 0.16, "#8a9aa8"), lx, 2.7, -3.6);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
  put(scene, lamp, lx, 5.6, -3.6);
}
function building(x: number, z: number, w: number, h: number, color: string, roof: string, sign?: string, signBg = "#b3262e") {
  put(scene, box(w, h, 8, color), x, h / 2, z);
  put(scene, box(w + 0.4, 1.0, 8.4, "#2a6b9e"), x, 0.5, z);
  for (const sd of [-1, 1]) { const rf = put(scene, box(w * 0.62, 0.45, 10, roof), x + sd * w * 0.26, h + 1.6, z); rf.rotation.z = -sd * 0.3; }
  if (sign) put(scene, signBoard(sign, Math.min(w * 0.82, 13), signBg), x, h - 1.7, z + 4.06);
  put(scene, box(3.0, 5.6, 0.3, "#5e3a1e"), x, 2.8, z + 4.05);            // pintu lega
  put(scene, box(0.16, 0.6, 0.16, "#e8e8e8"), x + 1.1, 2.6, z + 4.28);   // gagang pintu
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

// ---------- latar 1: jalan kampung hujan (x=-18) ----------
{
  building(-18, -13, 24, 12, "#fbfcfd", "#b3262e");
  building(-38, -10, 12, 11, "#f7fafc", "#7a9ab0");
  flatBox(30, 0.06, 13, "#e8eef2", -18, 0.03, -0.6);
  // genangan berkilau di jalan
  for (const [px, pz, pr] of [[-20.5, 3.4, 1.7], [-15.2, 4.1, 1.3], [-18.2, 6.8, 2.0]] as const) {
    const pud = new THREE.Mesh(new THREE.CircleGeometry(pr, 26),
      new THREE.MeshStandardMaterial({ color: "#cfe2f2", roughness: 0.08, transparent: true, opacity: 0.85 }));
    pud.rotation.x = -Math.PI / 2; pud.position.set(px, 0.07, pz); scene.add(pud);
  }
  // papan tutorial pohon tinggi dengan tanda silang merah
  put(scene, box(0.22, 3.2, 0.22, "#6b4a33"), -22.6, 1.6, -1.4);
  put(scene, signBoard("JANGAN DI BAWAH POHON TINGGI!", 7.6, "#ffffff", "#b3262e"), -22.6, 3.7, -1.4);
  const x1 = put(scene, box(2.6, 0.34, 0.1, "#d8202a"), -24.5, 7.6, -2.6); x1.rotation.z = 0.7;
  const x2 = put(scene, box(2.6, 0.34, 0.1, "#d8202a"), -24.5, 7.6, -2.6); x2.rotation.z = -0.7;
  potFlowers(-11.6, -1.6); potFlowers(-25.8, 1.8);
}

// ---------- latar 2: teras warung (x=-1), warung dari sets ekspresi-hujan ----------
{
  building(-9.5, -9.5, 7.4, 10, "#f7fafc", "#b3262e");
  building(7.5, -9.5, 7.4, 10, "#fdf3f3", "#8a6a4a");
  flatBox(20, 0.06, 12, "#eef3f6", -1, 0.03, 0.2);
  const wr = warung("WARUNG MBAK RINA"); wr.position.set(-1, 0, -4.6); wr.scale.setScalar(1.35); scene.add(wr);
  // atap teras warung: tempat berteduh aman
  const roofW = put(scene, box(15, 0.32, 6.4, "#8a5a2b"), -1, 7.0, -1.6); roofW.rotation.x = 0.09;
  for (let i = 0; i < 9; i++) {
    const stripe = put(scene, box(0.9, 0.36, 6.4, i % 2 ? "#ffffff" : "#c93a32"), -7.4 + i * 1.6, 7.03, -1.6);
    stripe.rotation.x = 0.09;
  }
  for (const px of [-7.6, 5.6]) put(scene, box(0.38, 7.0, 0.38, "#5a4632"), px, 3.5, 1.2);
  mejaKayu(-4.9, -1.9, 2.6, 1.3, 1.35); kursi(-4.9, -3.1); mejaKayu(3.2, -1.9, 2.6, 1.3, 1.35); kursi(3.2, -3.1);
  // TUTORIAL KESELAMATAN visual: 3 papan aturan petir (kit.sign ekspresi-hujan)
  const tut: [string, string, string][] = [
    ["1", "MASUK RUMAH", "#1e9e5a"], ["2", "JAUHI LOGAM", "#b3262e"], ["3", "TUNGGU PETIR BERHENTI", "#2563d8"],
  ];
  tut.forEach(([num, txt, bg], i) => {
    const bx = -5.6 + i * 4.6;
    put(scene, box(0.2, 3.4, 0.2, "#6b4a33"), bx, 1.7, -3.35);
    kitSign(4.3, 1.9, [
      { text: num, size: 120, color: bg, y: 0.3 },
      { text: txt, size: txt.length > 12 ? 44 : 58, color: "#222222", y: 0.74 },
    ], "#ffffff", scene, bx, 4.35, -3.35);
  });
  potFlowers(-7.2, 0.8); potFlowers(5.2, 0.8);
}

// ---------- latar 3: halaman + teras rumah Bimo (x=14) ----------
{
  const hx = 14;
  flatBox(18, 0.06, 12, "#e8eef2", hx, 0.03, -0.8);
  flatBox(10, 0.05, 5, "#a8d89a", hx - 5.5, 0.04, 2.6);                  // halaman hijau basah
  put(scene, box(16, 11, 0.4, "#fbfcfd"), hx, 5.5, -8.2);
  put(scene, box(16, 1.1, 0.46, "#7a9ab0"), hx, 0.55, -8.15);
  for (const sd of [-1, 1]) { const rf = put(scene, box(9.6, 0.45, 11, "#1e9e5a"), hx + sd * 3.9, 12.4, -10.5); rf.rotation.z = -sd * 0.32; }
  const porchRoof = put(scene, box(17.4, 0.35, 6.6, "#a83a30"), hx, 8.4, -5.0); porchRoof.rotation.x = 0.1;
  for (const px of [hx - 7.8, hx + 7.8]) put(scene, box(0.55, 8.2, 0.55, "#8a5a2b"), px, 4.1, -2.2);
  const door = put(scene, box(2.8, 5.8, 0.3, "#7a4a26"), hx, 2.9, -7.95); door.rotation.y = -0.35; // pintu terbuka lega
  put(scene, box(0.16, 0.55, 0.16, "#e8e8e8"), hx + 1.15, 2.7, -7.55);
  put(scene, signBoard("RUMAH BIMO", 7.0, "#1e9e5a"), hx, 6.9, -7.9);
  for (const wx of [hx - 5.2, hx + 5.2]) {
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.2),
      new THREE.MeshStandardMaterial({ color: "#dff2fb", transparent: true, opacity: 0.6, roughness: 0.15, side: THREE.DoubleSide }));
    put(scene, glass, wx, 5.2, -7.95);
    put(scene, box(3.7, 0.28, 0.2, "#6b4a33"), wx, 7.45, -7.93);
    put(scene, box(3.9, 0.5, 0.8, "#b3262e"), wx, 2.5, -7.8);
    for (let i = 0; i < 5; i++) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat(["#e86a9a", "#f2c14e", "#d94f30"][i % 3], 0.8));
      put(scene, fl, wx - 1.5 + i * 0.75, 2.95, -7.75);
    }
  }
  mejaKayu(hx + 5.8, -4.4, 2.4, 1.5, 1.35); kursi(hx + 3.8, -4.4, "#a87a42");
  potFlowers(hx - 7.0, -2.4); potFlowers(hx + 7.0, -2.4);
  // tiang penangkal petir rumah (logam tertinggi yang aman)
  put(scene, box(0.12, 4.6, 0.12, "#c0c8d0"), hx + 6.8, 13.6, -8.4);
  const rodTip = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), mat("#ffd21f", 0.3));
  put(scene, rodTip, hx + 6.8, 16.0, -8.4);
}

// ---------- latar 4: pos ronda (x=29) ----------
{
  building(22.5, -9.5, 9, 10, "#f7fafc", "#b3262e");
  building(36.5, -9.5, 10, 11, "#eef6ee", "#2563d8");
  flatBox(24, 0.06, 12, "#eef3f6", 29, 0.03, -0.4);
  // pos ronda: panggung + tiang + atap + papan
  put(scene, box(11, 0.9, 6.4, "#a87a42"), 29, 0.45, -2.2);
  for (const px of [24.2, 33.8]) for (const pz of [-4.9, 0.5])
    put(scene, box(0.42, 7.6, 0.42, "#6b4a33"), px, 3.8, pz);
  for (const sd of [-1, 1]) { const rf = put(scene, box(7.2, 0.4, 8.6, "#2563d8"), 29 + sd * 3.0, 8.6, -2.2); rf.rotation.z = -sd * 0.3; }
  put(scene, signBoard("POS RONDA", 7.6, "#2563d8"), 29, 6.7, 0.85);
  put(scene, box(9.6, 0.5, 0.4, "#8a5a2b"), 29, 1.55, -4.9);            // bangku panjang
  put(scene, box(9.6, 1.3, 0.18, "#8a5a2b"), 29, 2.3, -5.25);
  // kentongan pos ronda tergantung
  const kent = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 1.9, 12), mat("#8a5a2b", 0.7));
  put(scene, kent, 24.2, 4.6, 0.5);
  put(scene, box(0.08, 1.6, 0.08, "#5a4632"), 24.2, 6.2, 0.5);
  // papan pengingat aturan petir di pos
  kitSign(5.6, 2.0, [
    { text: "INGAT ATURAN PETIR!", size: 54, color: "#b3262e", y: 0.32 },
    { text: "DI DALAM LEBIH AMAN", size: 48, color: "#222222", y: 0.72 },
  ], "#ffffff", scene, 33.6, 4.1, -3.2);
  // tiang listrik tinggi jauh (sasaran petir penutup, jauh dari tokoh)
  put(scene, box(0.26, 10.5, 0.26, "#8a9aa8"), 41.5, 5.25, -3.4);
  put(scene, box(3.0, 0.2, 0.2, "#8a9aa8"), 41.5, 9.9, -3.4);
  potFlowers(24.8, 1.6); potFlowers(33.4, 1.6);
}

// ---------- awan petir + partikel es/air + muatan + / - ----------
const cloud = new THREE.Group(); cloud.position.set(-18, 24.5, -4); scene.add(cloud);
const cloudPuffs: THREE.Mesh[] = [];
{
  const cols = ["#ffffff", "#eef3f8", "#e2eaf2", "#f7fafc"];
  for (let i = 0; i < 26; i++) {
    const a = i * 2.399, r = 1.2 + (i % 6) * 1.15;
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5 + (i % 4) * 0.55, 1),
      new THREE.MeshStandardMaterial({ color: cols[i % 4], roughness: 0.95, flatShading: true }));
    puff.position.set(Math.cos(a) * r * 1.5, Math.sin(i * 1.7) * 1.15 + (i % 3) * 0.5, Math.sin(a) * r * 0.62);
    puff.scale.y = 0.72; cloud.add(puff); cloudPuffs.push(puff);
  }
  // awan pendamping kecil di kejauhan (langit tetap putih terang)
  for (const [cx, cy, cz, cs] of [[-2, 27, -26, 0.8], [18, 29, -30, 1.0], [38, 26, -24, 0.7]] as const) {
    const g2 = new THREE.Group(); g2.position.set(cx, cy, cz);
    for (let i = 0; i < 9; i++) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 1),
        new THREE.MeshStandardMaterial({ color: "#f2f6fa", roughness: 0.95, flatShading: true }));
      puff.position.set(Math.cos(i * 2.4) * 3.2, Math.sin(i * 1.9) * 0.8, Math.sin(i * 2.4) * 1.4);
      puff.scale.y = 0.65; g2.add(puff);
    }
    g2.scale.setScalar(cs); scene.add(g2);
  }
}
// partikel es (putih-biru) + air (biru) di dalam awan, bergesek berputar
const iceParts: THREE.Mesh[] = [], waterParts: THREE.Mesh[] = [];
for (let i = 0; i < 34; i++) {
  const ice = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0),
    new THREE.MeshStandardMaterial({ color: "#dff2ff", roughness: 0.25, emissive: "#9fd4ff", emissiveIntensity: 0.35 }));
  cloud.add(ice); iceParts.push(ice);
  const wat = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8),
    new THREE.MeshStandardMaterial({ color: "#4aa3e8", roughness: 0.15, transparent: true, opacity: 0.9 }));
  cloud.add(wat); waterParts.push(wat);
}
function chargeSprite(sym: string, color: string): THREE.Mesh {
  const sc = document.createElement("canvas"); sc.width = sc.height = 160;
  const c = sc.getContext("2d")!;
  c.fillStyle = color; c.beginPath(); c.arc(80, 80, 72, 0, 7); c.fill();
  c.fillStyle = "#ffffff"; c.font = "900 104px Arial"; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(sym, 80, 86);
  const tex = new THREE.CanvasTexture(sc); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  return m;
}
const plusCharges: THREE.Mesh[] = [], minusCharges: THREE.Mesh[] = [];
for (let i = 0; i < 9; i++) { const p = chargeSprite("+", "#e8862a"); cloud.add(p); plusCharges.push(p); }
for (let i = 0; i < 9; i++) { const p = chargeSprite("-", "#2563d8"); cloud.add(p); minusCharges.push(p); }
// kilatan kecil dalam awan
const innerGlow = new THREE.Mesh(new THREE.SphereGeometry(3.4, 18, 14),
  new THREE.MeshBasicMaterial({ color: "#fff3a8", transparent: true, opacity: 0, depthWrite: false }));
innerGlow.position.set(0, -0.6, 1.2); cloud.add(innerGlow);

// ---------- saluran petir bercabang (silinder bergerigi) ----------
function makeBolt(points: [number, number, number][], branches: [number, number, number][][]): THREE.Group {
  const g = new THREE.Group();
  const boltMat = new THREE.MeshBasicMaterial({ color: "#fff7c8" });
  const glowMat = new THREE.MeshBasicMaterial({ color: "#ffd21f", transparent: true, opacity: 0.45, depthWrite: false });
  const segMesh = (a: number[], b: number[], r: number, m: THREE.Material) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const len = va.distanceTo(vb);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.75, len, 6), m);
    mesh.position.copy(va).lerp(vb, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.sub(va).normalize());
    g.add(mesh);
  };
  for (let i = 0; i < points.length - 1; i++) {
    segMesh(points[i], points[i + 1], 0.24, glowMat);
    segMesh(points[i], points[i + 1], 0.11, boltMat);
  }
  for (const br of branches)
    for (let i = 0; i < br.length - 1; i++) segMesh(br[i], br[i + 1], 0.07, boltMat);
  g.visible = false; scene.add(g); return g;
}
// sambaran hook: dari langit ke ujung payung Bimo (-17.55, 5.75, 1.15)
const bolt1 = makeBolt(
  [[-21.0, 14.5, 0.4], [-19.6, 11.8, 0.9], [-20.3, 9.6, 0.6], [-19.2, 7.8, 1.0], [-18.85, 6.2, 1.15]],
  [[[-18.3, 13.5, 0.9], [-16.6, 11.8, 1.2], [-16.9, 10.2, 1.0]],
   [[-19.1, 10.5, 0.6], [-20.6, 9.0, 0.9], [-20.2, 7.6, 0.7]]]);
// sambaran adegan awan: dari dasar awan turun bercabang ke payung
const bolt2 = makeBolt(
  [[-18, 22.6, -2.5], [-17.2, 18.5, -0.8], [-18.6, 15.0, 0.2], [-17.6, 11.5, 0.8], [-18.3, 8.6, 1.0], [-18.85, 6.2, 1.15]],
  [[[-17.2, 18.5, -0.8], [-15.4, 16.8, 0.2], [-15.8, 15.0, 0.4]],
   [[-18.6, 15.0, 0.2], [-20.4, 13.2, 0.6], [-20.0, 11.4, 0.5]],
   [[-17.6, 11.5, 0.8], [-16.0, 9.8, 1.1], [-16.3, 8.2, 0.9]]]);
// petir jauh penutup menyambar tiang listrik tertinggi
const bolt3 = makeBolt(
  [[40.2, 19, -3.4], [41.3, 15.5, -3.2], [40.7, 12.8, -3.5], [41.5, 10.6, -3.4]],
  [[[41.3, 15.5, -3.2], [43.0, 14.0, -3.0], [42.7, 12.6, -3.1]]]);

// hujan garis miring angin (RainLayer modul/rain, deterministik)
const rain = new RainLayer({ count: 1300, opacity: 0.5, windX: 0.14 });
scene.add(rain.lines);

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
const bimo = actor("ours", "H009", "B059", 0.97);
const tania = actor("girl", "H031", "B197", 0.94);
const pakrt = actor("ours", "H024", "B251", 1.03);
{ // peci hitam Pak RT di atas rambut katalognya
  const peci = new THREE.Group();
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.66, 0.38, 18), mat("#17171c", 0.55));
  put(peci, crown, 0, 0.26, 0);
  peci.position.set(0, 1.42, -0.02); peci.rotation.x = -0.06; pakrt.c.head.add(peci);
}
// rambut Bimo BERDIRI sesudah kesambar (spike tambahan, pegas overshoot)
const hairSpikes = new THREE.Group();
for (let i = 0; i < 14; i++) {
  const a = (i / 14) * Math.PI * 2;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.95, 5), mat("#17131c", 0.42));
  cone.position.set(Math.cos(a) * 0.42, 1.78, Math.sin(a) * 0.38 - 0.05);
  cone.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55);
  hairSpikes.add(cone);
}
hairSpikes.scale.setScalar(0.001); bimo.c.head.add(hairSpikes);

// ---------- payung Bimo: dipegang tangan kanan, ujung logam, bolong ----------
const umbrella = new THREE.Group();
{
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.5, 10),
    new THREE.MeshStandardMaterial({ color: "#9aa6b2", roughness: 0.25, metalness: 0.85 }));
  shaft.position.y = 1.05; umbrella.add(shaft);                        // batang logam
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.07, 0.55, 10),
    new THREE.MeshStandardMaterial({ color: "#d7dee6", roughness: 0.15, metalness: 0.95 }));
  tip.position.y = 2.55; umbrella.add(tip);                            // UJUNG LOGAM tertinggi
  const tipBall = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10),
    new THREE.MeshStandardMaterial({ color: "#ffd21f", roughness: 0.2, metalness: 0.8 }));
  tipBall.position.y = 2.86; umbrella.add(tipBall);
  // kanopi warna-warni bergaris (tekstur canvas)
  const cc = document.createElement("canvas"); cc.width = 512; cc.height = 128;
  const cg = cc.getContext("2d")!;
  const cols = ["#e8362f", "#ffffff", "#2f8fe8", "#ffd11f"];
  for (let i = 0; i < 16; i++) { cg.fillStyle = cols[i % 4]; cg.fillRect(i * 32, 0, 32, 128); }
  const canopyTex = new THREE.CanvasTexture(cc); canopyTex.colorSpace = THREE.SRGBColorSpace;
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 1.62, 0.62, 24, 1, true),
    new THREE.MeshStandardMaterial({ map: canopyTex, roughness: 0.55, side: THREE.DoubleSide }));
  canopy.position.y = 2.02; umbrella.add(canopy);
  for (let i = 0; i < 8; i++) {                                        // jari-jari payung
    const a = (i / 8) * Math.PI * 2;
    kitTube([V(0, 2.28, 0), V(Math.cos(a) * 0.85, 2.02, Math.sin(a) * 0.85), V(Math.cos(a) * 1.62, 1.72, Math.sin(a) * 1.62)],
      0.028, "#5a4632", umbrella);
  }
  const grip = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.05, 8, 16, Math.PI), mat("#6b3a1e", 0.5));
  grip.position.y = -0.2; grip.rotation.z = Math.PI; umbrella.add(grip);
}
const umbrellaHole = new THREE.Group();                                 // lubang gosong + asap
{
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.34, 9),
    new THREE.MeshBasicMaterial({ color: "#17130f", side: THREE.DoubleSide }));
  hole.position.set(0.42, 2.24, 0.3); hole.rotation.set(-0.9, 0.3, 0.4); umbrellaHole.add(hole);
  const rim = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.44, 9),
    new THREE.MeshBasicMaterial({ color: "#4a2c14", side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
  rim.position.copy(hole.position); rim.rotation.copy(hole.rotation); umbrellaHole.add(rim);
}
umbrellaHole.visible = false; umbrella.add(umbrellaHole);
const smokePuffs: THREE.Mesh[] = [];
for (let i = 0; i < 7; i++) {
  const s = new THREE.Mesh(new THREE.SphereGeometry(0.14 + i * 0.035, 10, 8),
    new THREE.MeshStandardMaterial({ color: "#cfd6dd", transparent: true, opacity: 0.55, roughness: 1 }));
  umbrella.add(s); smokePuffs.push(s);
}
const sparkPts: THREE.Mesh[] = [];
for (let i = 0; i < 16; i++) {
  const sp = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6),
    new THREE.MeshBasicMaterial({ color: i % 2 ? "#ffd21f" : "#fff3a8" }));
  umbrella.add(sp); sparkPts.push(sp);
}
umbrella.position.set(0, -0.05, 0.1); umbrella.rotation.set(-0.1, 0, Math.PI + 0.52); umbrella.scale.setScalar(0.92);
bimo.c.hand.add(umbrella); bimo.holdArm = "R";

// ---------- jas hujan berkibar: Tania (props ekspresi-hujan) + Pak RT (modul/rain) ----------
const coatTania = makeRaincoat();
coatTania.group.scale.set(0.52, 0.76, 0.52); coatTania.group.position.y = -0.28;
tania.c.root.add(coatTania.group);
function sheetCoat(color: string) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.32, side: THREE.DoubleSide, emissive: color, emissiveIntensity: 0.12 });
  const mk = (nu: number, nv: number) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, nu, nv), m);
    mesh.frustumCulled = false; g.add(mesh); return mesh;
  };
  const front = mk(40, 14), flap = mk(18, 20);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.15, 10, 28), m);
  collar.rotation.x = Math.PI / 2; collar.position.y = 3.72; g.add(collar);
  const set = (mesh: THREE.Mesh, nu: number, nv: number, f: (u: number, v: number) => [number, number, number]) => {
    const pos = mesh.geometry.attributes.position as THREE.BufferAttribute;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const p = f(i / nu, j / nv); pos.setXYZ(j * (nu + 1) + i, p[0] * 0.88, p[1] * 0.88, p[2] * 0.88);
    }
    pos.needsUpdate = true; mesh.geometry.computeVertexNormals();
  };
  return {
    group: g,
    update(t: number, mode: "sail" | "cover" | "solo") {
      set(front, 40, 14, (u, v) => raincoatFrontPoint(u, v, t));
      set(flap, 18, 20, (u, v) => raincoatFlapPoint(u, v, t, mode));
    },
  };
}
const coatPakRT = sheetCoat("#2f8fe8");
coatPakRT.group.scale.set(0.62, 0.88, 0.62); coatPakRT.group.position.y = -0.34; pakrt.c.root.add(coatPakRT.group);

function applyProps(t: number, idx: number) {
  // payung: terangkat saat menyanyi/hujan, diturunkan miring di teras/pos
  const lowered = seg(t, STARTS[8], STARTS[8] + 1.2);
  umbrella.rotation.set(-0.1 - lowered * 0.18, 0, Math.PI + 0.52 - lowered * 0.22 + Math.sin(t * 1.7) * 0.03);
  umbrella.position.y = moving(t) ? 1.45 : -0.05;
  const closeF = seg(t, STARTS[8] + 0.2, STARTS[8] + 1.6);
  umbrella.scale.set(0.92 * (1 - closeF * 0.68), 0.92, 0.92 * (1 - closeF * 0.68));
  umbrellaHole.visible = t >= STRIKE1;
  const smokeAge = t - STRIKE1;
  smokePuffs.forEach((s, i) => {
    const u = ((smokeAge * 0.55 + i / smokePuffs.length) % 1);
    s.visible = smokeAge > 0 && smokeAge < 9;
    s.position.set(0.42 + Math.sin(u * 9 + i) * 0.14, 2.35 + u * 1.15, 0.3);
    (s.material as THREE.MeshStandardMaterial).opacity = 0.55 * (1 - u);
    s.scale.setScalar(0.7 + u * 1.5);
  });
  sparkPts.forEach((sp, i) => {
    const age = t - STRIKE1;
    const on = age > 0 && age < 0.85;
    sp.visible = on;
    if (on) {
      const a = i * 2.4, r = age * (1.1 + (i % 4) * 0.35);
      sp.position.set(Math.cos(a) * r, 2.86 + Math.sin(age * 9 + i) * 0.3 - age * age * 2.2, Math.sin(a) * r);
    }
  });
  // rambut berdiri: pegas overshoot lalu menetap, tetap berdiri sampai akhir (lucu)
  const up = springStep(Math.max(0, t - STRIKE1) * 1.5, 3.4, 0.45);
  hairSpikes.scale.setScalar(Math.max(0.001, up));
  hairSpikes.rotation.z = Math.sin(t * 2.3) * 0.045 * clamp(up);
  // jas hujan berkibar angin; dilepas di bawah atap (baris 8+)
  const coatOn = t < STARTS[8] + 0.4;
  coatTania.group.visible = coatOn; coatPakRT.group.visible = coatOn;
  if (coatOn) {
    coatTania.update(t, "solo");
    coatPakRT.update(t, "solo");
  }
  // awan: partikel es/air bergesek berputar, muatan berpisah (+ atas, - bawah)
  const cloudScene = seg(t, STARTS[6] - 2.2, STARTS[6] - 0.4) * (1 - seg(t, STARTS[7] - 0.6, STARTS[7] + 0.6));
  const spin = t * (0.7 + cloudScene * 2.6);
  iceParts.forEach((p, i) => {
    const a = spin + i * 2.399, r = 2.2 + (i % 5) * 0.85;
    p.position.set(Math.cos(a) * r * 1.35, 0.9 + Math.sin(spin * 1.7 + i * 1.3) * 0.85, 3.1 + Math.sin(a) * 0.5);
    p.rotation.set(spin + i, spin * 1.3, i);
  });
  waterParts.forEach((p, i) => {
    const a = -spin * 1.15 + i * 2.399, r = 2.0 + (i % 5) * 0.8;
    p.position.set(Math.cos(a) * r * 1.35, -0.7 + Math.cos(spin * 1.9 + i) * 0.7, 3.3 + Math.cos(a) * 0.5);
  });
  const sep = 0.35 + cloudScene * 1.5;                       // pemisahan muatan membesar
  plusCharges.forEach((p, i) => {
    p.position.set(-5.2 + (i % 3) * 4.6 + Math.sin(t * 1.4 + i) * 0.25, sep + 1.15 + Math.floor(i / 3) * 0.85, 2.6);
    p.visible = cloudScene > 0.03;
  });
  minusCharges.forEach((p, i) => {
    p.position.set(-5.2 + (i % 3) * 4.6 + Math.cos(t * 1.3 + i) * 0.25, -sep - 0.9 - Math.floor(i / 3) * 0.8, 2.6);
    p.visible = cloudScene > 0.03;
  });
  // kilatan kecil dalam awan sebelum sambaran utama
  const flick = (at: number, dur: number) => {
    const age = t - at; if (age < 0 || age > dur) return 0;
    return Math.abs(Math.sin(age * 34)) * (1 - age / dur);
  };
  (innerGlow.material as THREE.MeshBasicMaterial).opacity =
    Math.max(flick(STARTS[6] - 0.6, 0.8), flick(STARTS[6] + 1.1, 0.9), flick(STRIKE2, 0.7)) * 0.75;
  // saluran petir + cahaya berkedip
  const boltOn = (at: number, dur: number) => {
    const age = t - at; return age >= 0 && age <= dur && Math.sin(age * 46) > -0.55;
  };
  bolt1.visible = boltOn(STRIKE1, 0.62);
  bolt2.visible = boltOn(STRIKE2, 0.85);
  bolt3.visible = boltOn(STRIKE3, 0.7);
  flashLight.intensity = Math.max(flick(STRIKE1, 0.7), flick(STRIKE2, 0.9), flick(STRIKE3, 0.8)) * 2600;
  flashLight.position.set(t < STARTS[6] ? -18 : t < STARTS[12] ? -18 : 41, 16, 8);
  cloud.position.y = 24.5 + Math.sin(t * 0.5) * 0.35;
  cloud.position.x = -18 + Math.sin(t * 0.22) * 0.8;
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
    { kind: "box", minX: -30, maxX: -6, minZ: -17, maxZ: -8.9, top: 12 },
    { kind: "box", minX: -13.5, maxX: 11.5, minZ: -13.5, maxZ: -6.2, top: 11 },
    { kind: "box", minX: 6, maxX: 22, minZ: -8.5, maxZ: -7.9, top: 11 },
    { kind: "box", minX: 17.5, maxX: 41.5, minZ: -13.5, maxZ: -5.4, top: 11 },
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
const singPose = P({ armR: [-2.55, 0.25, -0.25], armL: [-0.9, 0.7, -0.6], torso: [-0.08, 0.12, 0.06], head: [-0.22, 0.1, 0.08] });
const shockPose = P({ armR: [-2.55, 0.25, -0.25], armL: [-1.9, 0.5, -1.4], torso: [-0.14, 0, 0], head: [-0.3, 0, 0] });
const holdUmbrellaPose = P({ armR: [-2.35, 0.2, -0.35], armL: [-0.7, 0.35, -0.7], torso: [0.06, 0, 0] });
const loweredPose = P({ armR: [-1.15, 0.3, -0.5], armL: [-0.85, 0.3, -0.8], torso: [0.05, 0, 0] });
const pointUpPose = P({ armR: [-2.7, 0.15, -0.1], armL: [0.2, 0.35, -0.5], torso: [-0.06, -0.12, 0], head: [-0.28, 0, 0] });
const explainPose = P({ armR: [-1.2, 0.15, -0.5], armL: [-0.8, 0.25, -0.65], torso: [0.1, 0, 0] });
const sternPose = P({ armL: [0.15, 0.85, -1.15], armR: [0.15, 0.85, -1.15], torso: [0.05, 0, 0], head: [0.1, 0, 0] });
const askPose = P({ armR: [-1.35, 0.3, -0.9], armL: [-0.55, 0.45, -1.1], torso: [0.1, 0.1, 0.05], head: [0.05, 0.15, 0.12] });
const laughPose = P({ armL: [-0.65, 0.3, -1.5], armR: [-1.5, 0.25, -0.4], torso: [0.16, 0, 0.07], head: [-0.14, 0, 0.14] });
const safePose = P({ armR: [-1.15, 0.3, -0.5], armL: [-2.2, 0.35, -0.4], torso: [-0.05, 0, 0], head: [-0.1, 0, 0] });
const ctaPose = P({ armR: [-1.5, 0.1, -0.15], armL: [-0.85, 0.4, -0.7], torso: [0.08, -0.08, 0] });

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
// Latar berpindah: jalan kampung -> teras warung -> halaman rumah -> pos ronda
const SETS: { t: number; pos: Record<string, [number, number]> }[] = [
  { t: 0, pos: { bimo: [-18, 1.0], tania: [-20.7, 0.7], pakrt: [-15.3, 0.6] } },
  { t: STARTS[7], pos: { bimo: [-1.8, 0.8], tania: [-4.5, 0.5], pakrt: [1.0, 0.5] } },
  { t: STARTS[9], pos: { bimo: [14, 0.2], tania: [16.7, -0.1], pakrt: [11.3, -0.2] } },
  { t: STARTS[11], pos: { bimo: [29, 0.9], tania: [31.7, 0.6], pakrt: [26.3, 0.6] } },
];
const WALK_DUR = 3.8;
function setPos(t: number, k: string): [number, number] {
  let i = 0; while (i < SETS.length - 1 && t >= SETS[i + 1].t) i++;
  if (i === 0) return SETS[0].pos[k];
  const a = SETS[i - 1].pos[k], b = SETS[i].pos[k];
  const delay = k === "bimo" ? 0 : k === "tania" ? 0.55 : 1.1;
  const kk = seg(t, SETS[i].t + delay, SETS[i].t + delay + WALK_DUR - 0.6);
  if (kk >= 1) return b;
  const off = k === "bimo" ? 0 : k === "pakrt" ? 3.6 : -3.6;
  const via: [number, number] = [(a[0] + b[0]) / 2 + off * 0.75, 3.6 + Math.abs(off) * 0.45];
  if (kk < 0.5) { const u = seg(kk, 0, 0.5); return [lerp(a[0], via[0], u), lerp(a[1], via[1], u)]; }
  const u = seg(kk, 0.5, 1); return [lerp(via[0], b[0], u), lerp(via[1], b[1], u)];
}
function moving(t: number): boolean { return SETS.some(s => s.t > 0 && t >= s.t && t < s.t + WALK_DUR); }

function update(t: number) {
  const idx = Math.max(0, STARTS.findIndex((s, i) => t >= s && (i === STARTS.length - 1 || t < STARTS[i + 1])));
  const speaker = SPEAKER[idx];
  applyProps(t, idx);
  const acts: Record<string, Actor> = { bimo, tania, pakrt };
  const walk = moving(t);
  for (const k of Object.keys(acts)) {
    const a = acts[k];
    a.boost = k === speaker && !walk ? 0.5 : 0;
    const [x, z] = setPos(t, k);
    const other = k === "pakrt" ? "bimo" : k === "bimo" ? "tania" : "bimo";
    const [ox, oz] = setPos(t, other);
    const ryFace = faceTo(x, z, ox, oz);
    let ry = walk
      ? faceTo(x, z, x + (setPos(t + 0.15, k)[0] - x), z + 0.4)
      : ryFace * (k === speaker ? 0.18 : 0.3);
    if (k === "bimo" && idx <= 1) ry = 0.06;                 // hook dari depan
    if (k === "bimo" && idx === 13) ry = 0.04;               // CTA ke kamera
    let pose = explainPose;
    if (k === "bimo") {
      if (t < STRIKE1) pose = singPose;                      // menyanyi ceria
      else if (idx <= 1) pose = shockPose;                   // kesambar, kaget
      else if (idx <= 7) pose = holdUmbrellaPose;
      else if (idx === 9) pose = safePose;
      else if (idx === 13) pose = ctaPose;
      else pose = loweredPose;
    }
    if (k === "tania") {
      if (idx <= 1) pose = P({ armL: [-1.8, 0.45, -1.3], armR: [-1.8, 0.45, -1.3], torso: [-0.1, 0, 0], head: [-0.2, 0, 0] });
      else if (idx === 2 || idx === 7) pose = askPose;
      else if (idx === 10) pose = laughPose;
      else if (k !== speaker) pose = P({ armL: [-0.5, 0.3, -0.9], armR: [0.2, 0.3, -0.5], torso: [0.07, 0, 0.05], head: [0.1, 0, 0.09] });
    }
    if (k === "pakrt") {
      if (idx <= 2) pose = P({ armL: [-1.5, 0.4, -1.1], armR: [-1.5, 0.4, -1.1], torso: [-0.08, 0, 0], head: [-0.18, 0, 0] });
      else if (idx === 3 || idx === 5) pose = pointUpPose;   // menunjuk ujung payung / awan
      else if (idx === 8) pose = explainPose;
      else if (idx === 11) pose = sternPose;
      else if (k !== speaker) pose = sternPose;
    }
    const speaking = k === speaker && TALKING[idx];
    a.speaking = speaking; a.lineAge = t - STARTS[idx];
    a.lookYaw = Math.max(-0.7, Math.min(0.7, ryFace - ry));
    a.energy = idx <= 1 || idx === 3 || idx === 6 || idx === 10 ? 1.35 : idx === 9 || idx === 12 ? 0.75 : 1.0;
    const emo = idx === 0 && t >= STRIKE1 ? "surprise" as Emotion2 : EMO[idx][k];
    if (a.lastEmo !== emo) { a.rig.setEmotion(emo, 200, t); a.lastEmo = emo; }
    // tatapan: ke atas saat petir/awan (GAZE_OFFSET ekspresi-hujan), alis browTilt
    const gazeUp = (idx <= 1 && t >= STRIKE1) || idx === 3 || idx === 5 || idx === 6;
    const gz = gazeUp ? GAZE_OFFSET.up : GAZE_OFFSET.front;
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
  wet.update(t);
  // ---------- kamera sinematik pembicara dari depan ----------
  const S = STARTS;
  const CIN: CamKey[] = [
    [0, [-18, 4.1, 8.8], [-18, 3.6, 1.0]],                    // HOOK close-up emosi + payung
    [1.6, [-17.3, 4.2, 8.8], [-18, 3.5, 1.0]],
    [3.4, [-18, 4.8, 12.4], [-18.2, 2.2, 0.2]],               // pull-back wide jalan hujan
    [S[1], [-18, 3.5, 7.0], [-18, 2.2, 1.0]],
    [S[7], [-12.5, 5.6, 12.5], [-13.5, 2.2, 0.6]],
    [S[7] + 2.0, [-6.0, 5.2, 12.8], [-6.5, 2.2, 1.0]],
    [S[9], [4.5, 5.4, 12.5], [3.5, 2.2, 1.0]],
    [S[9] + 2.0, [10.5, 4.9, 11.5], [10.5, 2.2, 0.8]],
    [S[11], [20.5, 5.4, 12.0], [19.5, 2.2, 0.6]],
    [S[11] + 2.0, [25.5, 4.8, 10.8], [25.5, 2.2, 1.0]],
    [S[13] + 4.4, [28.8, 4.5, 10.2], [29.0, 2.3, 1.0]],
    [DUR, [28.8, 4.1, 11.2], [29.0, 2.4, 1.0]],
  ];
  const [cp, cl] = camPath(t, CIN);
  const [spx, spz] = setPos(t, speaker);
  const FACE_IDX = [1, 10];
  const closeOf = (k: string, tt: number, lineIdx = idx): [[number, number, number], [number, number, number]] => {
    const [ax, az] = setPos(tt, k);
    if (FACE_IDX.includes(lineIdx)) return [[ax, 3.7, az + 4.3], [ax, 3.15, az]];
    return [[ax, 3.4, az + 6.4], [ax, 2.25, az]];             // full body utuh + payung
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
    if (idx === 2) twoShot("tania", "bimo", S[2] + 1.2, S[3]);       // berdua full body
    if (idx === 10) twoShot("tania", "bimo", S[10] + 1.0, S[11]);    // tawa berdua
    if (idx === 3) { // INSERT ujung logam payung yang disambar
      const f = seg(t, S[3] + 0.7, S[3] + 1.4) * (1 - seg(t, S[4] - 0.8, S[4] - 0.1));
      if (f > 0) {
        camP = [lerp(camP[0], -18.2, f), lerp(camP[1], 5.8, f), lerp(camP[2], 6.4, f)];
        camL = [lerp(camL[0], -18.7, f), lerp(camL[1], 5.6, f), lerp(camL[2], 1.15, f)];
      }
    }
    if (idx === 8) { // INSERT papan tutorial keselamatan
      const f = seg(t, S[8] + 1.1, S[8] + 1.9) * (1 - seg(t, S[9] - 0.9, S[9] - 0.2));
      if (f > 0) {
        camP = [lerp(camP[0], -1.0, f), lerp(camP[1], 4.9, f), lerp(camP[2], 11.0, f)];
        camL = [lerp(camL[0], -1.0, f), lerp(camL[1], 3.8, f), lerp(camL[2], -3.2, f)];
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
    const dist = 6.4 + drone * 5.2;
    camP = [spx + Math.sin(ang) * dist, 3.4 + drone * 5.0, spz + Math.cos(ang) * dist];
    camL = [spx, 2.1, spz];
  } else if (t >= S[13] + 4.4) {
    const [bp, bl] = closeOf("bimo", t);
    const f = seg(t, S[13] + 4.4, S[13] + 5.9);
    camP = [lerp(bp[0], cp[0], f), lerp(bp[1], cp[1], f), lerp(bp[2], cp[2], f)];
    camL = [lerp(bl[0], cl[0], f), lerp(bl[1], cl[1], f), lerp(bl[2], cl[2], f)];
  }
  // DRONE KE AWAN: adegan terbentuknya petir (akhir baris 5 -> baris 6 -> turun)
  const cloudCam = seg(t, S[6] - 2.0, S[6] - 0.7) * (1 - seg(t, S[7] - 1.1, S[7] + 0.15));
  if (cloudCam > 0) {
    const cu = seg(t, S[6] - 2.0, S[7]);
    const orbit = Math.sin(cu * Math.PI * 1.15) * 5.5;
    const rise = seg(t, S[6] - 2.0, S[6] + 0.4);
    const dive = seg(t, STRIKE2 + 0.25, S[7]);
    const cP: [number, number, number] = [
      lerp(-15.3, -18 + orbit, rise),
      lerp(4.2, 25.8 - dive * 8.8, rise),
      lerp(7.2, 19.5 + dive * 2.0, rise),
    ];
    const cL: [number, number, number] = [
      lerp(-15.3, -18, rise),
      lerp(2.4, 23.8 - dive * 13.5, rise),
      lerp(0.6, -2.5 + dive * 3.0, rise),
    ];
    camP = [lerp(camP[0], cP[0], cloudCam), lerp(camP[1], cP[1], cloudCam), lerp(camP[2], cP[2], cloudCam)];
    camL = [lerp(camL[0], cL[0], cloudCam), lerp(camL[1], cL[1], cloudCam), lerp(camL[2], cL[2], cloudCam)];
  }
  camera.position.set(camP[0], camP[1], camP[2]);
  camera.lookAt(camL[0], camL[1], camL[2]);
  rain.update(t, camera);                                      // hujan selalu mengisi frame
  const focus: [number, number, number] = cloudCam > 0.5 ? [-18, 23.5, -2] : [spx, 2.3, spz];
  (window as any).focusPoint = focus;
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
  // kilatan cahaya petir (berkedip, bukan kamera kejut)
  const flickA = (at: number, dur: number) => {
    const age = t - at; if (age < 0 || age > dur) return 0;
    return Math.abs(Math.sin(age * 36)) * (1 - age / dur) * 0.34;
  };
  const flashA = Math.max(flickA(STRIKE1, 0.65), flickA(STRIKE2, 0.85), flickA(STRIKE3, 0.75),
    flickA(STARTS[6] - 0.6, 0.5) * 0.5, flickA(STARTS[6] + 1.1, 0.5) * 0.5);
  if (flashA > 0.01) { g.save(); g.fillStyle = `rgba(255,250,215,${flashA})`; g.fillRect(0, 0, W, H); g.restore(); }
  g.save();
  const grad = g.createLinearGradient(0, 0, 0, 196);
  grad.addColorStop(0, "rgba(0,0,0,0.46)"); grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad; g.fillRect(0, 0, W, 196); g.restore();
  text("DIA MENYANYI DI HUJAN,", W / 2, 44, 32, "#ffd21f", "#c1121f", 10);
  text("PETIR MENYAMBAR PAYUNGNYA!", W / 2, 94, 31, "#ffd21f", "#c1121f", 10);
  text("DUNIA BLOXE", W / 2, 144, 26, "#ffffff", "#111", 6);
  if (big) text(big, 322, 240, big.length > 19 ? 36 : big.length > 13 ? 46 : 60, "#ffffff", "#b3121b", 12);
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
