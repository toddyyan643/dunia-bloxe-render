
import * as THREE from "three";
import { Character, box, mat, type Pose } from "../../engine/app/src/anim/character";
import { PhysicsWorld, type Body, type StaticCollider } from "../../modul/physics";
import { newWalkState, updateWalk, type WalkState } from "../../modul/walk";
import { buildHairStyle, hairStyleByCode, SKIN_PEACH } from "../../modul/hairface";
import { applyOutfit, outfitByCode } from "../../modul/outfit";
import { ExpressionRig, type Emotion2 } from "../../modul/expression";
import { livingMotion, blendPoseOvershoot, springStep, reactionDelay } from "../../modul/motion";
import { GAZE_OFFSET, browTilt } from "../../modul/rain";
import { sign as kitSign } from "../../modul/ekspresi-hujan/kit";

/* ============================================================
 * TEROMPET TAHUN BARU INI BUNYI SENDIRI TEPAT JAM 12!
 * Episode Three.js DUNIA BLOXE 75 detik lucu + tutorial
 * gelombang suara VISUAL: balon tiup tertekan kaki kucing,
 * udara terdorong keluar, cincin/partikel gelombang merambat
 * lewat udara masuk ke telinga, getaran kuat = bunyi keras.
 * Tokoh BARU: Gilang H005 Quiff Hitam B032 Hoodie Toska motif kotak,
 * Rani H051 Ponytail Tembaga B239 Sweater Vest Pink bintang,
 * Bu Sari H006 Bob Hitam B299 Gamis Kuning motif batik.
 * Kucing oranye aktor latar. Latar putih terang berpindah:
 * teras rumah -> ruang tamu -> halaman -> jalan kampung.
 * Motion lentur livingMotion()+blendPoseOvershoot().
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

// ---------- dialog persis + timing dari audio final ----------
const LINES: [string, string][] = [
  ["Narator", "Tepat jam dua belas, terompet ini bunyi sendiri!"],
  ["Gilang", "Siapa yang meniup terompetku?"],
  ["Rani", "Gilang, terompetnya bergerak sendiri!"],
  ["Bu Sari", "Lihat, kucing menginjak balon tiupnya!"],
  ["Gilang", "Jadi udara di dalam balon terdorong keluar?"],
  ["Bu Sari", "Betul, udara bergetar, lalu jadi gelombang suara."],
  ["Narator", "Getaran merambat lewat udara sampai ke telinga."],
  ["Rani", "Makanya bunyinya keras sekali, seperti ditiup!"],
  ["Bu Sari", "Semakin kuat getarannya, semakin keras bunyinya."],
  ["Gilang", "Tutorialnya jelas, sekarang aku tiup sendiri!"],
  ["Rani", "Kucingnya kaget, lucu sekali!"],
  ["Bu Sari", "Selamat tahun baru, tertawa boleh, belajar juga."],
  ["Narator", "Terompet bunyi karena udara bergetar, bukan hantu."],
  ["Gilang", "Kalau kalian suka animasi seperti ini, jangan lupa like, comment, dan share ya. Terima kasih."],
];
const STARTS = [0.3, 5.219, 9.088, 13.528, 18.236, 23.08, 29.707, 34.982, 40.083, 46.311, 51.048, 55.461, 61.742, 66.887];
const DURS = [3.619, 2.469, 2.94, 3.308, 3.244, 4.627, 3.575, 3.601, 4.628, 3.337, 2.913, 4.681, 3.445, 5.925];
const SPEAKER = ["gilang", "gilang", "rani", "busari", "gilang", "busari", "gilang", "rani", "busari", "gilang", "rani", "busari", "gilang", "gilang"];
const TALKING = [false, true, true, true, true, true, false, true, true, true, true, true, false, true];
const BIG = ["BUNYI SENDIRI JAM 12!", "SIAPA YANG MENIUP?!", "BERGERAK SENDIRI!", "KUCING INJAK BALONNYA!", "UDARA TERDORONG KELUAR?", "UDARA BERGETAR!", "GELOMBANG KE TELINGA!", "KERAS SEPERTI DITIUP!", "GETARAN KUAT = KERAS!", "SEKARANG AKU TIUP!", "KUCINGNYA KAGET!", "SELAMAT TAHUN BARU!", "BUKAN HANTU, UDARA BERGETAR!", "LIKE, COMMENT, SHARE!"];
const EMO: Record<string, Emotion2>[] = [
  { gilang: "surprise", rani: "surprise", busari: "surprise" },
  { gilang: "surprise", rani: "nervous", busari: "strict" },
  { gilang: "nervous", rani: "surprise", busari: "strict" },
  { gilang: "surprise", rani: "surprise", busari: "determined" },
  { gilang: "surprise", rani: "neutral", busari: "strict" },
  { gilang: "neutral", rani: "surprise", busari: "determined" },
  { gilang: "surprise", rani: "surprise", busari: "happy" },
  { gilang: "happy", rani: "surprise", busari: "happy" },
  { gilang: "neutral", rani: "neutral", busari: "determined" },
  { gilang: "happy", rani: "happy", busari: "happy" },
  { gilang: "happy", rani: "laugh", busari: "laugh" },
  { gilang: "happy", rani: "happy", busari: "happy" },
  { gilang: "happy", rani: "happy", busari: "happy" },
  { gilang: "happy", rani: "happy", busari: "happy" },
];
const HONK1 = 0.95; // terompet bunyi sendiri tepat jam 12
const HONKS = [HONK1, STARTS[3] + 0.25, STARTS[5] + 0.4, STARTS[6] + 0.3, STARTS[8] + 0.35, STARTS[8] + 1.9,
  STARTS[9] + 0.5, STARTS[9] + 0.92, STARTS[9] + 1.34, STARTS[9] + 1.76,
  STARTS[11] + 0.3, STARTS[11] + 0.8, STARTS[11] + 1.3, STARTS[13] + 4.6, 72.6];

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
function lampion(x: number, y: number, z: number, color: string, s = 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12),
    new THREE.MeshStandardMaterial({ color, roughness: 0.5, emissive: color, emissiveIntensity: 0.35 }));
  body.scale.y = 0.82; g.add(body);
  put(g, box(0.3, 0.12, 0.3, "#c9a227"), 0, 0.38, 0);
  put(g, box(0.05, 0.55, 0.05, "#c9a227"), 0, -0.55, 0);
  g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g); return g;
}
const lampions: THREE.Group[] = [];
function lampionString(x0: number, x1: number, y: number, z: number) {
  for (let i = 0; i <= 8; i++) {
    const u = i / 8, x = lerp(x0, x1, u), yy = y - Math.sin(u * Math.PI) * 0.7;
    lampions.push(lampion(x, yy, z, ["#e8362f", "#ffd11f", "#2f8fe8", "#e5488c"][i % 4], 0.9));
  }
}
function balon(x: number, y: number, z: number, color: string) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12),
    new THREE.MeshStandardMaterial({ color, roughness: 0.25, emissive: color, emissiveIntensity: 0.12 }));
  b.scale.y = 1.18; g.add(b);
  put(g, box(0.04, 1.6, 0.04, "#888888"), 0, -1.35, 0);
  g.position.set(x, y, z); scene.add(g); return g;
}
const balons: THREE.Group[] = [];
// jam dinding/meja: jarum menuju tepat jam 12
function makeClock(r: number) {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.16, 28), mat("#b3262e", 0.5));
  rim.rotation.x = Math.PI / 2; g.add(rim);
  const face = new THREE.Mesh(new THREE.CircleGeometry(r * 0.88, 28), mat("#ffffff", 0.4));
  face.position.z = 0.1; g.add(face);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    put(g, box(0.07, i % 3 === 0 ? 0.24 : 0.14, 0.04, "#222222"), Math.sin(a) * r * 0.72, Math.cos(a) * r * 0.72, 0.13).rotation.z = -a;
  }
  const hour = new THREE.Group(); put(hour, box(0.1, r * 0.52, 0.05, "#222222"), 0, r * 0.24, 0.15); g.add(hour);
  const minute = new THREE.Group(); put(minute, box(0.07, r * 0.78, 0.05, "#b3262e"), 0, r * 0.36, 0.17); g.add(minute);
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), mat("#c9a227", 0.3)); pin.position.z = 0.18; g.add(pin);
  return { group: g, hour, minute };
}
const clockTable = makeClock(0.5); clockTable.group.position.set(-19.7, 2.12, 2.1); scene.add(clockTable.group);
put(scene, box(0.14, 0.6, 0.14, "#6b4a33"), -19.7, 1.82, 2.05);
const clockWall = makeClock(1.05); clockWall.group.position.set(-18, 7.3, -7.85); scene.add(clockWall.group);
const clockRoom = makeClock(0.95); clockRoom.group.position.set(5.6, 6.4, -7.85); scene.add(clockRoom.group);

// ---------- latar 1: teras rumah (x=-18) ----------
{
  const hx = -18;
  flatBox(20, 0.06, 13, "#eef3f6", hx, 0.03, -0.6);
  put(scene, box(17, 11, 0.4, "#fbfcfd"), hx, 5.5, -8.2);
  put(scene, box(17, 1.1, 0.46, "#7a9ab0"), hx, 0.55, -8.15);
  for (const sd of [-1, 1]) { const rf = put(scene, box(10, 0.45, 11, "#b3262e"), hx + sd * 4.1, 12.4, -10.5); rf.rotation.z = -sd * 0.32; }
  const porchRoof = put(scene, box(18.4, 0.35, 6.8, "#a83a30"), hx, 8.6, -5.0); porchRoof.rotation.x = 0.1;
  for (const px of [hx - 8.2, hx + 8.2]) put(scene, box(0.55, 8.4, 0.55, "#8a5a2b"), px, 4.2, -2.2);
  const door = put(scene, box(2.8, 5.8, 0.3, "#7a4a26"), hx - 5.4, 2.9, -7.95); door.rotation.y = -0.4;
  put(scene, box(0.16, 0.55, 0.16, "#e8e8e8"), hx - 4.3, 2.7, -7.55);
  put(scene, signBoard("SELAMAT TAHUN BARU!", 9.5, "#b3262e"), hx, 9.6, -7.9);
  for (const wx of [hx + 5.2]) {
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.2),
      new THREE.MeshStandardMaterial({ color: "#dff2fb", transparent: true, opacity: 0.6, roughness: 0.15, side: THREE.DoubleSide }));
    put(scene, glass, wx, 5.2, -7.95);
    put(scene, box(3.7, 0.28, 0.2, "#6b4a33"), wx, 7.45, -7.93);
    put(scene, box(3.9, 0.5, 0.8, "#b3262e"), wx, 2.5, -7.8);
  }
  mejaKayu(hx, 2.7, 4.6, 1.9, 1.5);              // meja terompet + kucing
  kursi(hx - 4.6, 0.6); kursi(hx + 4.6, 0.6, "#a87a42");
  potFlowers(hx - 7.2, -1.6); potFlowers(hx + 7.2, -1.6);
  lampionString(hx - 8, hx + 8, 7.9, -2.0);
  balons.push(balon(hx - 6.4, 4.6, 1.6, "#e8362f"), balon(hx + 6.4, 4.8, 1.6, "#2f8fe8"), balon(hx + 5.6, 4.1, 1.9, "#ffd11f"));
  building(-38, -10, 12, 11, "#f7fafc", "#7a9ab0");
}
// ---------- latar 2: ruang tamu (x=-1) + papan tutorial gelombang ----------
{
  const hx = -1;
  flatBox(20, 0.06, 13, "#f3ede2", hx, 0.03, -0.6);
  flatBox(11, 0.05, 6.5, "#c93a32", hx, 0.05, 1.2);                 // karpet
  flatBox(9.6, 0.06, 5.2, "#e8b64c", hx, 0.06, 1.2);
  put(scene, box(18, 11, 0.4, "#fdf6ec"), hx, 5.5, -8.2);
  put(scene, box(18, 1.1, 0.46, "#a87a42"), hx, 0.55, -8.15);
  put(scene, signBoard("RUANG TAMU", 6.5, "#2563d8"), hx - 4.6, 9.4, -7.9);
  // jendela besar: kembang api di luar
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6),
    new THREE.MeshStandardMaterial({ color: "#eaf6ff", transparent: true, opacity: 0.55, roughness: 0.15, side: THREE.DoubleSide }));
  put(scene, glass, hx + 5.6, 5.6, -7.95);
  put(scene, box(4.9, 0.28, 0.2, "#6b4a33"), hx + 5.6, 8.0, -7.93);
  put(scene, box(0.24, 4.6, 0.18, "#6b4a33"), hx + 5.6, 5.6, -7.93);
  // sofa + meja terompet
  put(scene, box(6.4, 1.1, 2.0, "#17a398"), hx - 5.4, 0.85, -3.4);
  put(scene, box(6.4, 2.0, 0.5, "#128a7e"), hx - 5.4, 2.0, -4.25);
  for (const sx of [-1, 1]) put(scene, box(0.7, 1.7, 2.0, "#128a7e"), hx - 5.4 + sx * 3.1, 1.35, -3.4);
  mejaKayu(hx, 2.7, 4.6, 1.9, 1.5);
  kursi(hx + 4.8, 0.4, "#a87a42");
  // TUTORIAL VISUAL gelombang suara: 3 papan + papan keras
  const tut: [string, string, string][] = [
    ["1", "UDARA BERGETAR", "#e8362f"], ["2", "GELOMBANG SUARA", "#2563d8"], ["3", "SAMPAI KE TELINGA", "#1e9e5a"],
  ];
  tut.forEach(([num, txt, bg], i) => {
    const bx = hx - 4.0 + i * 4.0;
    put(scene, box(0.2, 4.0, 0.2, "#6b4a33"), bx, 2.0, -4.0);
    kitSign(3.7, 1.7, [
      { text: num, size: 110, color: bg, y: 0.3 },
      { text: txt, size: txt.length > 14 ? 42 : 52, color: "#222222", y: 0.74 },
    ], "#ffffff", scene, bx, 5.35, -4.0);
  });
  kitSign(7.6, 1.7, [
    { text: "GETARAN KUAT = BUNYI KERAS!", size: 52, color: "#b3262e", y: 0.5 },
  ], "#fff7d6", scene, hx, 7.9, -4.0);
  lampionString(hx - 8, hx + 8, 8.2, -4.6);
  potFlowers(hx - 7.6, -1.2); potFlowers(hx + 7.6, -1.2);
}
// ---------- latar 3: halaman rumah (x=14) ----------
{
  const hx = 14;
  flatBox(19, 0.06, 13, "#a8d89a", hx, 0.03, -0.6);
  flatBox(7, 0.07, 10, "#e9e4d8", hx, 0.04, 0.4);
    building(hx + 11.5, -9.5, 9, 11, "#fdf3f3", "#b3262e");
  put(scene, box(15, 10, 0.4, "#fbfcfd"), hx, 5, -8.6);
  for (const sd of [-1, 1]) { const rf = put(scene, box(9, 0.45, 10, "#2563d8"), hx + sd * 3.7, 11.2, -10.6); rf.rotation.z = -sd * 0.32; }
  put(scene, signBoard("HALAMAN RUMAH", 7.5, "#1e9e5a"), hx, 8.6, -8.3);
  const door = put(scene, box(2.8, 5.8, 0.3, "#5e3a1e"), hx, 2.9, -8.35); door.rotation.y = 0.35;
  // pagar halaman
  for (let i = 0; i < 13; i++) {
    if (i >= 5 && i <= 7) continue;
    put(scene, box(0.22, 1.7, 0.22, "#ffffff"), hx - 8.4 + i * 1.4, 0.85, 4.6);
  }
  put(scene, box(17.5, 0.18, 0.14, "#e8e8e8"), hx, 1.45, 4.6);
  mejaKayu(hx + 5.6, -2.6, 2.6, 1.4, 1.35); kursi(hx + 5.6, -4.0);
  potFlowers(hx - 6.8, 2.4); potFlowers(hx + 6.8, 2.4); potFlowers(hx - 3.4, -3.2);
  lampionString(hx - 8, hx + 8, 7.4, -3.4);
  balons.push(balon(hx - 5.8, 4.4, 2.2, "#e5488c"), balon(hx + 6.2, 4.6, 2.0, "#1e9e5a"));
  put(scene, tree(1.25), hx - 6.6, 0, -5.2);
}
// ---------- latar 4: jalan kampung (x=29) tahun baru ----------
{
  const hx = 29;
  flatBox(26, 0.06, 12, "#eef3f6", hx, 0.03, -0.6);
  building(21.5, -9.5, 10, 11, "#f7fafc", "#b3262e", "WARUNG TAHUN BARU", "#1e9e5a");
  building(37.5, -9.5, 11, 12, "#eef6ee", "#2563d8", "SELAMAT TAHUN BARU!", "#b3262e");
  put(scene, signBoard("SELAMAT TAHUN BARU!", 11, "#b3262e"), hx, 8.9, -4.4);
  for (const px of [hx - 5.8, hx + 5.8]) put(scene, box(0.3, 8.9, 0.3, "#6b4a33"), px, 4.45, -4.4);
  lampionString(hx - 9, hx + 9, 7.6, -1.6);
  lampionString(hx - 9, hx + 9, 8.4, 3.4);
  balons.push(balon(hx - 6.6, 4.7, 1.8, "#ffd11f"), balon(hx + 6.6, 4.7, 1.8, "#e8362f"), balon(hx + 5.7, 4.0, 2.2, "#2f8fe8"));
  potFlowers(hx - 7.4, 1.2); potFlowers(hx + 7.4, 1.2);
  mejaKayu(hx - 5.2, -2.4, 2.6, 1.4, 1.35); kursi(hx - 5.2, -3.8);
}

// ---------- kembang api + confetti (deterministik) ----------
interface Burst { pts: THREE.Mesh[]; cx: number; cy: number; cz: number; t0: number; color: string }
const bursts: Burst[] = [];
function makeBurst(cx: number, cy: number, cz: number, t0: number, color: string) {
  const pts: THREE.Mesh[] = [];
  for (let i = 0; i < 26; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0 }));
    p.visible = false; scene.add(p); pts.push(p);
  }
  bursts.push({ pts, cx, cy, cz, t0, color });
}
makeBurst(24, 15.5, -14, STARTS[11] + 2.6, "#ffd11f");
makeBurst(35, 16.5, -15, STARTS[12] + 1.2, "#e5488c");
makeBurst(29, 17.5, -16, STARTS[13] + 5.2, "#2f8fe8");
makeBurst(4.6, 9.5, -12, STARTS[7] + 1.6, "#ffd11f");
makeBurst(29, 16, -14, 72.6, "#1e9e5a");
const confetti: THREE.Mesh[] = [];
for (let i = 0; i < 90; i++) {
  const c = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.1),
    new THREE.MeshBasicMaterial({ color: ["#e8362f", "#ffd11f", "#2f8fe8", "#1e9e5a", "#e5488c"][i % 5], side: THREE.DoubleSide }));
  c.visible = false; scene.add(c); confetti.push(c);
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
const gilang = actor("ours", "H005", "B032", 0.97);
const rani = actor("girl", "H051", "B239", 0.94);
const busari = actor("girl", "H006", "B299", 1.0);
gilang.holdArm = "R";

// ---------- terompet kertas + balon tiup (bulb) ----------
const trumpet = new THREE.Group(); trumpet.scale.setScalar(0.7); scene.add(trumpet);
let bulb: THREE.Mesh;
{
  // balon tiup karet merah di ujung belakang (ditekan kaki kucing / ditiup Gilang)
  bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14),
    new THREE.MeshStandardMaterial({ color: "#e8362f", roughness: 0.35, emissive: "#e8362f", emissiveIntensity: 0.08 }));
  bulb.scale.set(1, 0.92, 1.25); trumpet.add(bulb);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 0.35, 12), mat("#c9a227", 0.35));
  neck.rotation.x = Math.PI / 2; neck.position.z = 0.55; trumpet.add(neck);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 1.15, 14),
    new THREE.MeshStandardMaterial({ color: "#ffd11f", roughness: 0.4 }));
  tube.rotation.x = Math.PI / 2; tube.position.z = 1.25; trumpet.add(tube);
  for (let i = 0; i < 4; i++) { // cincin warna tabung
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15 + i * 0.02, 0.045, 8, 18),
      mat(["#e8362f", "#2f8fe8", "#1e9e5a", "#e5488c"][i], 0.4));
    ring.position.z = 0.85 + i * 0.3; trumpet.add(ring);
  }
  // corong kertas bergaris warna-warni
  const cc = document.createElement("canvas"); cc.width = 512; cc.height = 128;
  const cg = cc.getContext("2d")!;
  const cols = ["#e8362f", "#ffffff", "#2f8fe8", "#ffd11f"];
  for (let i = 0; i < 16; i++) { cg.fillStyle = cols[i % 4]; cg.fillRect(i * 32, 0, 32, 128); }
  const coneTex = new THREE.CanvasTexture(cc); coneTex.colorSpace = THREE.SRGBColorSpace;
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.17, 1.05, 24, 1, true),
    new THREE.MeshStandardMaterial({ map: coneTex, roughness: 0.5, side: THREE.DoubleSide }));
  bell.rotation.x = Math.PI / 2; bell.position.z = 2.3; trumpet.add(bell);
  const bellRim = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.06, 10, 28), mat("#e8362f", 0.4));
  bellRim.position.z = 2.82; trumpet.add(bellRim);
  const bellInner = new THREE.Mesh(new THREE.CircleGeometry(0.72, 24),
    new THREE.MeshBasicMaterial({ color: "#a83a30", side: THREE.DoubleSide }));
  bellInner.position.z = 2.78; trumpet.add(bellInner);
}
const bellWorld = new THREE.Vector3();
// kunci posisi terompet: meja teras -> meja ruang tamu -> mulut Gilang -> diangkat merayakan
function trumpetKey(t: number): { pos: [number, number, number]; ry: number; rx: number } {
  const S = STARTS;
  const tableA: [number, number, number] = [-17.2, 1.88, 2.3];
  const tableB: [number, number, number] = [-0.2, 1.88, 2.3];
  const [gx, gz] = setPos(t, "gilang");
  const mouth: [number, number, number] = [gx + 0.52, 3.22, gz + 0.62];
  const raised: [number, number, number] = [gx + 1.75, 4.55, gz + 0.55];
  const mixK = (a: [number, number, number], b: [number, number, number], u: number): [number, number, number] =>
    [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + Math.sin(u * Math.PI) * 0.7, lerp(a[2], b[2], u)];
  if (t < S[7]) return { pos: tableA, ry: -0.55, rx: -0.1 };
  if (t < S[9]) { const u = seg(t, S[7] + 0.4, S[7] + 3.4); return { pos: mixK(tableA, tableB, u), ry: -0.55, rx: -0.1 }; }
  if (t < S[11]) { const u = seg(t, S[9] + 0.2, S[9] + 2.2); return { pos: mixK(tableB, mouth, u), ry: lerp(-0.55, -0.38, u), rx: lerp(-0.1, -0.16, u) }; }
  const u = seg(t, S[11] + 0.3, S[11] + 2.4);
  return { pos: mixK(mouth, raised, u), ry: lerp(-0.38, -1.15, u), rx: lerp(-0.16, -0.3, u) };
}

// ---------- kucing oranye ----------
const cat = new THREE.Group(); scene.add(cat);
let catPaw: THREE.Group, catTail: THREE.Group, catHead: THREE.Group, catBody: THREE.Group;
{
  const orange = "#f08a24", dark = "#c9651a", cream = "#fff1dd";
  catBody = new THREE.Group(); cat.add(catBody);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.52, 18, 14), mat(orange, 0.7));
  body.scale.set(1.05, 0.82, 1.25); body.position.y = 0.48; catBody.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), mat(cream, 0.8));
  belly.scale.set(0.85, 0.65, 0.7); belly.position.set(0, 0.36, 0.34); catBody.add(belly);
  for (let i = 0; i < 4; i++) put(catBody, box(0.72, 0.1, 0.16, dark), 0, 0.82 - Math.abs(i - 1.5) * 0.07, -0.42 + i * 0.3);
  catHead = new THREE.Group(); catHead.position.set(0, 0.92, 0.52); catBody.add(catHead);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.44, 18, 14), mat(orange, 0.7));
  head.scale.set(1.05, 0.92, 0.95); catHead.add(head);
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), mat(cream, 0.8));
  muzzle.scale.set(1.15, 0.7, 0.8); muzzle.position.set(0, -0.14, 0.34); catHead.add(muzzle);
  for (const sd of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.42, 4), mat(orange, 0.7));
    ear.position.set(sd * 0.27, 0.44, -0.02); ear.rotation.z = -sd * 0.18; catHead.add(ear);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 4), mat("#f2a7b8", 0.7));
    inner.position.set(sd * 0.27, 0.42, 0.06); inner.rotation.z = -sd * 0.18; catHead.add(inner);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), mat("#1c1c22", 0.25));
    eye.position.set(sd * 0.17, 0.08, 0.4); catHead.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
    glint.position.set(sd * 0.17 + 0.03, 0.12, 0.46); catHead.add(glint);
    for (let wI = 0; wI < 3; wI++) {
      const wh = put(catHead, box(0.42, 0.02, 0.02, "#ffffff"), sd * 0.42, -0.1 + wI * 0.07, 0.36);
      wh.rotation.z = sd * (0.12 - wI * 0.14);
    }
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.08, 3), mat("#e5488c", 0.5));
  nose.rotation.x = Math.PI / 2; nose.position.set(0, -0.05, 0.52); catHead.add(nose);
  for (let i = 0; i < 3; i++) put(catHead, box(0.09, 0.2, 0.05, dark), -0.16 + i * 0.16, 0.34, 0.34);
  // kaki: paw kanan depan menginjak balon tiup
  catPaw = new THREE.Group(); catPaw.position.set(-0.34, 0.42, 0.42); catBody.add(catPaw);
  const pawLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.62, 10), mat(orange, 0.7));
  pawLeg.position.y = -0.28; catPaw.add(pawLeg);
  const pawFoot = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), mat(cream, 0.8));
  pawFoot.scale.set(1, 0.62, 1.25); pawFoot.position.set(0, -0.58, 0.06); catPaw.add(pawFoot);
  for (const [lx, lz] of [[0.34, 0.42], [-0.36, -0.4], [0.36, -0.4]] as const) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.5, 10), mat(orange, 0.7));
    leg.position.set(lx, 0.25, lz); catBody.add(leg);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), mat(cream, 0.8));
    foot.scale.set(1, 0.6, 1.25); foot.position.set(lx, 0.08, lz + 0.05); catBody.add(foot);
  }
  catTail = new THREE.Group(); catTail.position.set(0, 0.62, -0.58); catBody.add(catTail);
  for (let i = 0; i < 5; i++) {
    const segm = new THREE.Mesh(new THREE.SphereGeometry(0.13 - i * 0.012, 10, 8), mat(i % 2 ? dark : orange, 0.7));
    segm.position.set(Math.sin(i * 0.55) * 0.22, i * 0.24, -i * 0.13); catTail.add(segm);
  }
}
function catKey(t: number): { pos: [number, number, number]; ry: number } {
  const S = STARTS;
  const tableA: [number, number, number] = [-16.55, 1.58, 2.15];
  const tableB: [number, number, number] = [0.45, 1.58, 2.15];
  const yard: [number, number, number] = [16.9, 0.06, 2.6];
  const street: [number, number, number] = [31.9, 0.06, 2.7];
  const mixK = (a: [number, number, number], b: [number, number, number], u: number): [number, number, number] =>
    [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + Math.abs(Math.sin(u * Math.PI * 5)) * 0.35, lerp(a[2], b[2], u)];
  if (t < S[7]) return { pos: tableA, ry: -0.8 };
  if (t < S[9]) { const u = seg(t, S[7] + 0.7, S[7] + 3.6); return { pos: mixK(tableA, tableB, u), ry: -0.8 }; }
  if (t < S[11]) { const u = seg(t, S[9] + 0.5, S[9] + 3.5); return { pos: mixK(tableB, yard, u), ry: lerp(-0.8, 0.25, u) }; }
  const u = seg(t, S[11] + 0.6, S[11] + 3.6);
  return { pos: mixK(yard, street, u), ry: 0.25 };
}

// ---------- gelombang suara: cincin + partikel ke telinga ----------
const rings: THREE.Mesh[] = [];
for (let i = 0; i < 28; i++) {
  const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.028, 8, 40),
    new THREE.MeshBasicMaterial({ color: ["#2f8fe8", "#ffd11f", "#e5488c"][i % 3], transparent: true, opacity: 0, depthWrite: false }));
  r.visible = false; scene.add(r); rings.push(r);
}
const waveDots: THREE.Mesh[] = [];
for (let i = 0; i < 72; i++) {
  const d = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6),
    new THREE.MeshBasicMaterial({ color: ["#2f8fe8", "#ffd11f", "#1e9e5a"][i % 3], transparent: true, opacity: 0.95 }));
  d.visible = false; scene.add(d); waveDots.push(d);
}
const earGlows: THREE.Mesh[] = [];
for (let i = 0; i < 3; i++) {
  const e = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10),
    new THREE.MeshBasicMaterial({ color: "#ffd11f", transparent: true, opacity: 0, depthWrite: false }));
  scene.add(e); earGlows.push(e);
}

function applyProps(t: number, idx: number) {
  const S = STARTS;
  // jam: jarum menit tiba tepat 12 saat HONK1
  const minA = lerp(-0.55, 0, seg(t, 0, HONK1)) + Math.max(0, t - HONK1) * 0.004;
  for (const ck of [clockTable, clockWall, clockRoom]) { ck.minute.rotation.z = minA; ck.hour.rotation.z = -0.03; }
  // terompet + balon tiup tertekan
  const tk = trumpetKey(t);
  const honkPulse = Math.max(...HONKS.map(h => { const a = t - h; return a >= 0 && a < 0.9 ? Math.sin(a * Math.PI / 0.9) : 0; }));
  const tutorialVibe = (idx >= 5 && idx <= 8) ? (0.5 + 0.5 * Math.sin(t * (idx === 8 ? 16 : 10))) * 0.55 : 0;
  const press = Math.max(honkPulse, tutorialVibe);
  const shake = press * 0.035;
  trumpet.position.set(tk.pos[0] + Math.sin(t * 42) * shake, tk.pos[1] + Math.cos(t * 47) * shake, tk.pos[2]);
  trumpet.rotation.set(tk.rx, tk.ry, Math.sin(t * 39) * shake * 1.6);
  trumpet.updateMatrixWorld(true);
  bellWorld.set(0, 0, 2.85); trumpet.localToWorld(bellWorld);
  const squash = 1 - press * 0.42;               // balon tiup tertekan: udara terdorong keluar
  bulb.scale.set(1 + press * 0.3, 0.92 * squash, 1.25 * (1 + press * 0.12));
  // kucing: paw menekan balon, ekor bergoyang, kaget melompat baris 10
  const ck2 = catKey(t);
  const jumpAge = t - (S[10] + 0.35);
  const jump = jumpAge >= 0 && jumpAge < 1.1 ? Math.sin(jumpAge / 1.1 * Math.PI) : 0;
  const hookStartle = t >= HONK1 && t < HONK1 + 0.8 ? Math.sin((t - HONK1) / 0.8 * Math.PI) : 0;
  cat.position.set(ck2.pos[0], ck2.pos[1] + jump * 1.25 + hookStartle * 0.3 + Math.abs(Math.sin(t * 2.2)) * 0.03, ck2.pos[2]);
  cat.rotation.y = ck2.ry + Math.sin(t * 0.9) * 0.08;
  cat.rotation.z = jump * 0.35;
  const onTable = t < S[9] + 0.5;
  catPaw.rotation.x = onTable ? -1.2 - press * 0.45 : -0.15 - jump * 1.2;
  catPaw.position.y = onTable ? 0.62 - press * 0.2 : 0.42;
  catTail.rotation.z = Math.sin(t * 3.1) * 0.35 + jump * 0.6;
  catTail.rotation.x = -0.25 - jump * 0.5;
  catHead.rotation.z = Math.sin(t * 1.7) * 0.09 + jump * 0.3;
  catHead.rotation.x = -press * 0.18 - jump * 0.35;
  catBody.scale.setScalar(1 + jump * 0.14 + hookStartle * 0.08); // bulu mengembang saat kaget
  // lampion + balon bergoyang lembut
  lampions.forEach((l, i) => { l.rotation.z = Math.sin(t * 1.3 + i * 1.1) * 0.07; });
  balons.forEach((b, i) => { b.rotation.z = Math.sin(t * 1.1 + i * 2.0) * 0.06; });
  // gelombang suara: cincin merambat dari corong, membesar lalu memudar
  const waveOn = press > 0.06 || (idx >= 5 && idx <= 8);
  const strength = idx === 8 ? 1.5 : idx >= 5 ? 1.05 : 0.85;   // getaran kuat = gelombang besar
  rings.forEach((r, i) => {
    const cycle = 1.5 / strength;
    const age = ((t * 1.0 + i * (cycle / 7)) % cycle) / cycle;
    const on = waveOn && i < 14;
    r.visible = on;
    if (!on) return;
    const dist = age * 5.0 * strength;
    const dir = new THREE.Vector3(Math.sin(tk.ry) * -0.4, 0.22, 1).normalize();
    r.position.copy(bellWorld).addScaledVector(dir, dist);
    const sc = (0.32 + age * 1.65) * strength;
    r.scale.set(sc, sc, 1);
    r.lookAt(r.position.clone().add(dir));
    (r.material as THREE.MeshBasicMaterial).opacity = (1 - age) * 0.5;
  });
  // partikel udara bergetar: corong -> telinga tiap tokoh (tutorial visual)
  const earOf = (k: string): [number, number, number] => {
    const [ax, az] = setPos(t, k); return [ax + (k === "rani" ? 0.72 : -0.72), 3.3, az + 0.15];
  };
  const ears: [number, number, number][] = [earOf("gilang"), earOf("rani"), earOf("busari")];
  const dotsOn = idx >= 4 && idx <= 8;
  waveDots.forEach((d, i) => {
    d.visible = dotsOn;
    if (!dotsOn) return;
    const target = ears[i % 3];
    const u = ((t * 0.55 + i / waveDots.length * 3) % 1);
    const wob = Math.sin(u * 22 + i) * 0.16 * (idx === 8 ? 1.7 : 1); // amplitudo getaran
    d.position.set(
      lerp(bellWorld.x, target[0], u),
      lerp(bellWorld.y, target[1], u) + Math.sin(u * Math.PI) * 0.8 + wob,
      lerp(bellWorld.z, target[2], u) + Math.cos(u * 18 + i) * 0.1,
    );
    const s = 0.65 + Math.sin(u * Math.PI) * (idx === 8 ? 0.8 : 0.45);
    d.scale.setScalar(s);
  });
  earGlows.forEach((e, i) => {
    e.position.set(ears[i][0], ears[i][1], ears[i][2]);
    const on = idx >= 6 && idx <= 8;
    (e.material as THREE.MeshBasicMaterial).opacity = on ? 0.3 + 0.25 * Math.sin(t * 9 + i * 2) : 0;
    e.scale.setScalar(1 + (on ? Math.sin(t * 9 + i * 2) * 0.35 : 0));
  });
  // kembang api
  for (const b of bursts) {
    const age = t - b.t0;
    b.pts.forEach((p, i) => {
      const on = age >= 0 && age < 1.6;
      p.visible = on;
      if (!on) return;
      const a = (i / b.pts.length) * Math.PI * 2, el = Math.sin(i * 2.7) * 0.8;
      const r = age * 4.2;
      p.position.set(b.cx + Math.cos(a) * r, b.cy + Math.sin(a) * r * 0.7 + el * r * 0.4 - age * age * 1.6, b.cz);
      (p.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - age / 1.6);
    });
  }
  // confetti tahun baru di jalan kampung + pop hook
  const confOn = t >= S[11] || (t >= HONK1 && t < HONK1 + 2.2);
  confetti.forEach((c, i) => {
    c.visible = confOn && i < 60;
    if (!confOn) return;
    const baseX = t >= S[11] ? 29 : -18;
    const fall = ((t * 0.55 + i * 0.37) % 1);
    c.position.set(baseX - 7 + ((i * 1.37) % 14) + Math.sin(t * 2 + i) * 0.4, 8.6 - fall * 8.2, 0.5 + ((i * 0.83) % 3.5));
    c.rotation.set(t * (2 + (i % 3)) + i, t * 1.7 + i * 2, i);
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
    { kind: "box", minX: -27, maxX: -9, minZ: -9, maxZ: -7.8, top: 11 },
    { kind: "box", minX: -10, maxX: 8, minZ: -9, maxZ: -7.8, top: 11 },
    { kind: "box", minX: 6, maxX: 22, minZ: -9.2, maxZ: -8.2, top: 10 },
    { kind: "box", minX: 16, maxX: 42, minZ: -13.5, maxZ: -5.4, top: 12 },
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
const shockPose = P({ armL: [-1.9, 0.5, -1.4], armR: [-1.9, 0.5, -1.4], torso: [-0.14, 0, 0], head: [-0.24, 0, 0] });
const pointCatPose = P({ armR: [-1.35, 0.2, -0.35], armL: [-0.6, 0.35, -0.8], torso: [0.12, -0.15, 0], head: [0.22, -0.2, 0] });
const explainPose = P({ armR: [-1.2, 0.15, -0.5], armL: [-0.8, 0.25, -0.65], torso: [0.1, 0, 0] });
const sternPose = P({ armL: [0.15, 0.85, -1.15], armR: [0.15, 0.85, -1.15], torso: [0.05, 0, 0], head: [0.1, 0, 0] });
const askPose = P({ armR: [-1.35, 0.3, -0.9], armL: [-0.55, 0.45, -1.1], torso: [0.1, 0.1, 0.05], head: [0.05, 0.15, 0.12] });
const laughPose = P({ armL: [-0.65, 0.3, -1.5], armR: [-1.5, 0.25, -0.4], torso: [0.16, 0, 0.07], head: [-0.14, 0, 0.14] });
const blowPose = P({ armR: [-1.05, 0.55, -2.15], armL: [-0.9, 0.4, -1.2], torso: [0.14, 0, 0], head: [0.06, 0, 0] });
const celebratePose = P({ armR: [-2.7, 0.2, -0.3], armL: [-2.4, 0.35, -0.9], torso: [-0.08, 0, 0.05], head: [-0.16, 0, 0] });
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
// Latar berpindah: teras -> ruang tamu -> halaman -> jalan kampung
const SETS: { t: number; pos: Record<string, [number, number]> }[] = [
  { t: 0, pos: { gilang: [-18, 0.4], rani: [-20.7, 0.1], busari: [-15.3, 0.1] } },
  { t: STARTS[7], pos: { gilang: [-1.8, 0.2], rani: [-4.5, -0.1], busari: [1.0, -0.1] } },
  { t: STARTS[9], pos: { gilang: [14, 0.2], rani: [16.7, -0.1], busari: [11.3, -0.2] } },
  { t: STARTS[11], pos: { gilang: [29, 0.9], rani: [31.7, 0.6], busari: [26.3, 0.6] } },
];
const WALK_DUR = 3.8;
function setPos(t: number, k: string): [number, number] {
  let i = 0; while (i < SETS.length - 1 && t >= SETS[i + 1].t) i++;
  if (i === 0) return SETS[0].pos[k];
  const a = SETS[i - 1].pos[k], b = SETS[i].pos[k];
  const delay = k === "gilang" ? 0 : k === "rani" ? 0.55 : 1.1;
  const kk = seg(t, SETS[i].t + delay, SETS[i].t + delay + WALK_DUR - 0.6);
  if (kk >= 1) return b;
  const off = k === "gilang" ? 0 : k === "busari" ? 3.6 : -3.6;
  const via: [number, number] = [(a[0] + b[0]) / 2 + off * 0.75, 3.6 + Math.abs(off) * 0.45];
  if (kk < 0.5) { const u = seg(kk, 0, 0.5); return [lerp(a[0], via[0], u), lerp(a[1], via[1], u)]; }
  const u = seg(kk, 0.5, 1); return [lerp(via[0], b[0], u), lerp(via[1], b[1], u)];
}
function moving(t: number): boolean { return SETS.some(s => s.t > 0 && t >= s.t && t < s.t + WALK_DUR); }

function update(t: number) {
  const idx = Math.max(0, STARTS.findIndex((s, i) => t >= s && (i === STARTS.length - 1 || t < STARTS[i + 1])));
  const speaker = SPEAKER[idx];
  applyProps(t, idx);
  const acts: Record<string, Actor> = { gilang, rani, busari };
  const walk = moving(t);
  for (const k of Object.keys(acts)) {
    const a = acts[k];
    a.boost = k === speaker && !walk ? 0.5 : 0;
    const [x, z] = setPos(t, k);
    const other = k === "busari" ? "gilang" : k === "gilang" ? "rani" : "gilang";
    const [ox, oz] = setPos(t, other);
    const ryFace = faceTo(x, z, ox, oz);
    let ry = walk
      ? faceTo(x, z, x + (setPos(t + 0.15, k)[0] - x), z + 0.4)
      : ryFace * (k === speaker ? 0.18 : 0.3);
    if (idx <= 1) ry = k === "gilang" ? 0.05 : k === "rani" ? 0.35 : -0.35; // hook dari depan, lihat terompet
    if (k === "gilang" && idx === 13) ry = 0.04;               // CTA ke kamera
    let pose = explainPose;
    if (k === "gilang") {
      if (idx <= 2) pose = shockPose;
      else if (idx === 4) pose = askPose;
      else if (idx === 9 || idx === 10) pose = blowPose;
      else if (idx === 11 || idx === 12) pose = celebratePose;
      else if (idx === 13) pose = ctaPose;
      else pose = explainPose;
    }
    if (k === "rani") {
      if (idx <= 1) pose = shockPose;
      else if (idx === 2 || idx === 7) pose = askPose;
      else if (idx === 10) pose = laughPose;
      else if (idx >= 11) pose = celebratePose;
      else if (k !== speaker) pose = P({ armL: [-0.5, 0.3, -0.9], armR: [0.2, 0.3, -0.5], torso: [0.07, 0, 0.05], head: [0.1, 0, 0.09] });
    }
    if (k === "busari") {
      if (idx <= 2) pose = shockPose;
      else if (idx === 3) pose = pointCatPose;                 // menunjuk kucing injak balon
      else if (idx === 5 || idx === 8) pose = explainPose;
      else if (idx === 11) pose = celebratePose;
      else if (k !== speaker) pose = sternPose;
    }
    const speaking = k === speaker && TALKING[idx];
    a.speaking = speaking; a.lineAge = t - STARTS[idx];
    a.lookYaw = Math.max(-0.7, Math.min(0.7, ryFace - ry));
    a.energy = idx <= 2 || idx === 3 || idx === 10 || idx === 11 ? 1.35 : idx === 12 ? 0.8 : 1.0;
    const emo = idx === 0 && t < HONK1 ? "happy" as Emotion2 : EMO[idx][k];
    if (a.lastEmo !== emo) { a.rig.setEmotion(emo, 200, t); a.lastEmo = emo; }
    const gazeDown = idx <= 3 || idx === 10;                    // lihat terompet/kucing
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
  // pipi mengembang Gilang saat meniup sendiri
  if (idx === 9) gilang.c.setPuff(0.55);
  // ---------- kamera sinematik pembicara dari depan ----------
  const S = STARTS;
  const CIN: CamKey[] = [
    [0, [-17.8, 3.2, 10.9], [-17.7, 2.3, 2.2]],               // HOOK close-up terompet+balon+kucing+jam 12
    [1.7, [-17.6, 3.25, 11.0], [-17.7, 2.3, 2.2]],
    [3.6, [-18, 4.9, 13.2], [-18.1, 2.3, 0.2]],               // pull-back wide teras, semua kaget
    [S[1], [-18, 3.6, 7.4], [-18, 2.4, 0.6]],
    [S[7], [-11.5, 5.6, 12.5], [-12.5, 2.2, 0.6]],
    [S[7] + 2.0, [-5.5, 5.2, 12.8], [-6.0, 2.2, 1.0]],
    [S[9], [5.5, 5.4, 12.5], [4.5, 2.2, 1.0]],
    [S[9] + 2.0, [11.5, 4.9, 11.5], [11.5, 2.2, 0.8]],
    [S[11], [21.5, 5.4, 12.0], [20.5, 2.2, 0.6]],
    [S[11] + 2.0, [26.5, 4.8, 10.8], [26.5, 2.2, 1.0]],
    [S[13] + 4.4, [28.8, 4.5, 10.2], [29.0, 2.3, 1.0]],
    [DUR, [28.8, 4.1, 11.4], [29.0, 2.4, 1.0]],
  ];
  const [cp, cl] = camPath(t, CIN);
  const [spx, spz] = setPos(t, speaker);
  const FACE_IDX = [1, 10];
  const closeOf = (k: string, tt: number, lineIdx = idx): [[number, number, number], [number, number, number]] => {
    const [ax, az] = setPos(tt, k);
    if (FACE_IDX.includes(lineIdx)) return [[ax, 3.7, az + 4.4], [ax, 3.15, az]];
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
    if (idx === 2) twoShot("rani", "gilang", S[2] + 1.2, S[3]);       // berdua full body
    if (idx === 10) twoShot("rani", "gilang", S[10] + 1.0, S[11]);    // tawa berdua + kucing lompat
    if (idx === 3) { // INSERT kucing menginjak balon tiup, terlihat jelas
      const f = seg(t, S[3] + 0.35, S[3] + 1.05) * (1 - seg(t, S[4] - 0.8, S[4] - 0.1));
      if (f > 0) {
        camP = [lerp(camP[0], -17.0, f), lerp(camP[1], 3.2, f), lerp(camP[2], 10.4, f)];
        camL = [lerp(camL[0], -16.95, f), lerp(camL[1], 2.05, f), lerp(camL[2], 2.3, f)];
      }
    }
    if (idx === 5 || idx === 6) { // INSERT gelombang: corong -> telinga (wide tutorial)
      const start = idx === 5 ? S[5] + 1.0 : S[6] + 0.4;
      const end = idx === 5 ? S[6] : S[7] - 0.2;
      const f = seg(t, start, start + 0.8) * (1 - seg(t, end - 0.8, end));
      if (f > 0) {
        camP = [lerp(camP[0], -18, f), lerp(camP[1], 4.2, f), lerp(camP[2], 12.6, f)];
        camL = [lerp(camL[0], -18, f), lerp(camL[1], 2.6, f), lerp(camL[2], 0.8, f)];
      }
    }
    if (idx === 8) { // INSERT papan tutorial gelombang + getaran kuat
      const f = seg(t, S[8] + 1.2, S[8] + 2.0) * (1 - seg(t, S[9] - 0.9, S[9] - 0.2));
      if (f > 0) {
        camP = [lerp(camP[0], -1.0, f), lerp(camP[1], 5.6, f), lerp(camP[2], 13.4, f)];
        camL = [lerp(camL[0], -1.0, f), lerp(camL[1], 4.9, f), lerp(camL[2], -4.6, f)];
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
    const [bp, bl] = closeOf("gilang", t);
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
  text("TEROMPET TAHUN BARU INI", W / 2, 44, 32, "#ffd21f", "#c1121f", 10);
  text("BUNYI SENDIRI TEPAT JAM 12!", W / 2, 94, 30, "#ffd21f", "#c1121f", 10);
  text("BLOX BOXE", W / 2, 144, 26, "#ffffff", "#111", 6); // watermark khusus episode ini (user 2026-12-31); standar berikutnya tetap DUNIA BLOXE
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
