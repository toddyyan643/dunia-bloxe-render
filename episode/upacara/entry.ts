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
 * Bu Guru Sinta H013 Cepol Atas Hitam (sanggul rapi) B257
 * Batik Kuning bercorak, Pak Kepala H025 Quiff Cokelat B415 Jas.
 * v2 koreksi bos: latar lembut TIDAK SILAU (#e9eff3, cahaya
 * diturunkan, ACES 0.95), adegan aksi berantai sebab-akibat,
 * cut on action/match cut/J-cut/reaction/insert, murid latar
 * karakter katalog beragam (H/B/skin beda semua), properti
 * dipakai, burung+kucing disorot, matahari pagi sebentar.
 * Detail pendukung dirancang per beat: 3 petugas pengibar
 * menarik tali bendera, pemimpin barisan aba-aba hormat,
 * pembawa nampan, 2 pembawa papan BERANI, 1 murid pembully
 * mengejek lalu menebus dengan mengembalikan tas Arka.
 * Pak Kepala = tokoh besar penengah: berlari masuk ke tengah
 * jalan, tangan terangkat menghentikan pembully, membela
 * Arka, pembully malu menunduk mundur, lalu ia minta maaf.
 * Lapangan -> kelas -> jalan kampung -> teras. Dialog sama.
 * v3 koreksi bos: ANTI-TEMBUS total (semua murid+kucing jadi
 * kapsul fisika, semua properti latar jadi collider AABB/
 * lingkaran/segmen, tabrakan memantul restitusi+gesekan,
 * gravitasi benda jatuh), GENGGAMAN pas dari posisi tangan
 * asli (jari membungkus permukaan benda, benda mengikuti
 * tangan, lengan pemegang gestur dikurangi), JALAN mulus
 * manusia untuk semua yang berpindah (kaki bergantian fase
 * dari jarak nyata, ayunan tangan berlawanan, menyamping
 * model sendiri, tidak diseret), SERAGAM SAMA polos B434
 * Pramuka untuk Arka+pembully+semua murid (beragam hanya
 * skin/rambut/wajah/tinggi, bukan baju).
 * ============================================================ */

const W = 720, H = 1280, DUR = 75;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setSize(720, 1280); renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
const MAX_ANISO = renderer.capabilities.getMaxAnisotropy();
const scene = new THREE.Scene();
scene.background = new THREE.Color("#e9eff3");
scene.fog = new THREE.Fog("#e9eff3", 110, 260);
scene.add(new THREE.HemisphereLight("#f4f7f9", "#c9d4dc", 1.2));
const sun = new THREE.DirectionalLight("#fff6e8", 1.3); sun.position.set(-18, 24, 16); scene.add(sun);
const camera = new THREE.PerspectiveCamera(64, 9 / 16, 0.1, 320);
const fill = new THREE.DirectionalLight("#ffffff", 0.42); fill.position.set(1, 2, 3);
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
const ground = new THREE.Mesh(new THREE.PlaneGeometry(280, 280), mat("#a4c294", 0.95));
ground.rotation.x = -Math.PI / 2; ground.position.set(5, -0.06, 0); scene.add(ground);
flatBox(200, 0.04, 5.5, "#8b939c", 5, 0.0, 8.5);
for (let x = -88; x < 98; x += 5) flatBox(1.6, 0.02, 0.2, "#ffd23a", x, 0.03, 8.5);
flatBox(200, 0.05, 1.9, "#d5cdbb", 5, 0.02, 5.3);
function hill(x: number, z: number, r: number, h: number, color: string, snow = false) {
  const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mat(color, 0.95));
  m.position.y = h / 2; g.add(m);
  if (snow) { const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.34, h * 0.34, 7), mat("#ffffff", 0.9)); cap.position.y = h * 0.83; g.add(cap); }
  for (let i = 0; i < 4; i++) {
    const a = i * 1.4 + x, rr = r * (0.45 + (i % 3) * 0.16);
    put(g, box(3.4, 2.6, 3, i % 2 ? "#dbe4e8" : "#d0dce2"), Math.cos(a) * rr, h * (1 - rr / r) * 0.82, Math.sin(a) * rr * 0.55 + r * 0.28);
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

// murid latar KARAKTER KATALOG penuh: Character + rambut H +
// pakaian B seragam polos B431-B434 divariasikan aksesori/bawahan/
// sepatu + ExpressionRig. SEMUA beda: kode H unik, varian B unik,
// skin tone, jenis kelamin, skala, aksesori. Ukuran sebanding
// tokoh utama (bukan murid kecil polos).
interface Student {
  c: Character; rig: ExpressionRig; hairGroup: THREE.Group;
  x: number; z: number; phase: number; scale: number; seed: number;
  hairCode: string; outfitCode: string; lastEmo: Emotion2 | "";
  role: string; dispPose?: Pose;
  skin: string; body?: Body; tx: number; tz: number; bob: number;
  prevTx?: number; prevTz?: number; walk: WalkState; ry: number; vx: number; vz: number;
}
const students: Student[] = [];
const STUDENT_HAIR = ["H001","H006","H011","H017","H028","H034","H041","H047","H053","H059","H066","H072","H078","H084","H091","H097","H103","H110","H116","H123","H129","H136","H143","H149","H155","H162","H168","H174","H181","H187"];
const STUDENT_SKIN = ["#f6c39a","#e8a878","#c97e52","#a8663c","#f2b98c","#d99a68","#8a5636","#f8d0ac","#e0a070","#b87a4e","#f0bc90","#cc8a5a","#9c6a42","#f4c8a2","#dda276","#c08254","#eab088","#a87048","#f6cdaa","#d29462","#b47c50","#e6ac7e","#e2a87c","#c48a5e","#f0c49c","#b07a52","#daa06e","#9a6c46","#f4caa6","#ca9064"];
const sBase = (): Pose => ({ armL: [0, 0.08, -0.05], armR: [0, 0.08, -0.05], legL: [0, 0], legR: [0, 0], torso: [0, 0, 0], head: [0, 0, 0], hipY: 1.5 });
const sP = (p: Partial<Pose>): Pose => ({ ...sBase(), ...p });
function student(x: number, z: number, _shirt: string, phase: number, role = "lapangan") {
  const i = students.length;
  const female = i % 2 === 1;
  const hairCode = STUDENT_HAIR[i % STUDENT_HAIR.length];
  const style = hairStyleByCode(hairCode);
  const hairGroup = new THREE.Group();
  const c = new Character(female ? "girl" : "ours", {
    skin: STUDENT_SKIN[i % STUDENT_SKIN.length], shirt: "#e9e4d8", pants: "#3a3f4a", brow: style.brow,
    hair: (h) => { buildHairStyle(hairGroup, style); h.add(hairGroup); },
  });
  // SERAGAM SAMA polos untuk SEMUA murid (Arka, pembully, latar):
  // B434 Pramuka cokelat + bawahan cokelat tua + sepatu hitam +
  // syal pramuka merah-putih yang sama. Keberagaman hanya dari
  // skin, rambut H unik, wajah, dan tinggi/skala -- BUKAN baju.
  const outfit = { ...outfitByCode("B434"), shoes: "#17161a", accessory: "tanpa", skirt: false };
  applyOutfit(c, outfit);
  put(c.torso, box(0.5, 0.34, 0.06, "#c93a32", 0.02), 0, 1.08, 0.4);   // syal pramuka sama
  put(c.torso, box(0.5, 0.12, 0.06, "#f7f7f2", 0.02), 0, 1.2, 0.41);
  const scale = 0.8 + ((i * 37) % 13) * 0.011; // 0.80-0.93, sebanding Arka 0.9
  c.root.scale.setScalar(scale);
  c.root.position.set(x, 0, z);
  scene.add(c.root);
  const rig = new ExpressionRig(101 + i * 7);
  rig.attach(c.head);
  const st: Student = { c, rig, hairGroup, x, z, phase, scale, seed: 3.1 + i * 1.37, hairCode, outfitCode: outfit.code, lastEmo: "", role, skin: STUDENT_SKIN[i % STUDENT_SKIN.length], tx: x, tz: z, bob: 0, walk: newWalkState(i * 0.37), ry: 0, vx: 0, vz: 0 };
  students.push(st); return st;
}
// pose murid: hormat / menertawakan menunjuk / kaget / hormat akhir
const stuSalute = sP({ armR: [-2.55, 0.25, -2.35], armL: [0.05, 0.1, -0.1], torso: [-0.03, 0, 0], head: [-0.06, 0, 0] });
const stuLaugh = sP({ armR: [-1.45, 0.2, -0.25], armL: [-0.85, 0.55, -0.9], torso: [0.16, -0.1, 0.06], head: [-0.2, 0, 0.12] });
const stuShock = sP({ armL: [-1.9, 0.7, -0.7], armR: [-1.9, 0.7, -0.7], torso: [-0.1, 0, 0], head: [-0.14, 0, 0] });
const stuIdle = sP({ armL: [-0.3, 0.2, -0.6], armR: [-0.3, 0.2, -0.6], torso: [0.05, 0, 0.03], head: [0.06, 0, 0.05] });
const stuSignal = sP({ armR: [-2.9, 0.3, -0.4], armL: [0.1, 0.85, -1.1], torso: [-0.05, -0.12, 0], head: [-0.1, -0.15, 0] });
const stuPullUp = sP({ armL: [-2.3, 0.3, -0.7], armR: [-1.7, 0.3, -1.0], torso: [-0.14, 0, 0.04], head: [-0.34, 0, 0], legL: [-0.2, 0.25], legR: [0.25, 0.1] });
const stuPullDown = sP({ armL: [-0.7, 0.3, -0.9], armR: [-1.15, 0.3, -1.15], torso: [0.3, 0, -0.04], head: [-0.18, 0, 0], legL: [0.25, 0.1], legR: [-0.2, 0.25] });
const stuTray = sP({ armL: [-1.05, 0.35, -0.55], armR: [-1.05, 0.35, -0.55], torso: [0.06, 0, 0.03], head: [0.08, 0, 0.05] });
const stuLiftBoard = sP({ armL: [-2.45, 0.45, -0.6], armR: [-2.45, 0.45, -0.6], torso: [-0.08, 0, 0], head: [-0.2, 0, 0] });
const stuMock = sP({ armR: [-1.55, 0.25, -0.2], armL: [0.2, 0.95, -1.25], torso: [0.1, -0.18, 0.1], head: [-0.12, -0.2, 0.18] });
const stuMockCry = sP({ armL: [-1.95, 0.4, -1.9], armR: [-1.95, 0.4, -1.9], torso: [0.18, 0, 0.08], head: [0.22, 0, 0.14] });
const stuShame = sP({ armL: [-0.65, 0.3, -1.05], armR: [-0.65, 0.3, -1.05], torso: [0.3, 0, 0.04], head: [0.34, 0, 0.06] });
const stuPresent = sP({ armL: [-1.25, 0.35, -0.45], armR: [-1.25, 0.35, -0.45], torso: [0.44, 0, 0.03], head: [0.4, 0, 0.05] });

// bendera merah putih berkibar lembut
const flagGroup = new THREE.Group();
let flagRed: THREE.Mesh, flagWhite: THREE.Mesh;
let flagInner: THREE.Group, flagRope: THREE.Mesh, flagPulley: THREE.Mesh;
const dyn: Record<string, THREE.Group> = {};
const dynParts: Record<string, THREE.Object3D> = {};
function flagPole(x: number, z: number, hgt: number, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  put(g, box(0.16, hgt, 0.16, "#c8d2da"), 0, hgt / 2, 0);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10),
    new THREE.MeshStandardMaterial({ color: "#c9a227", roughness: 0.3, metalness: 0.5 }));
  ball.position.y = hgt + 0.15; g.add(ball);
  put(g, box(1.7, 0.5, 1.7, "#d8d0bd"), 0, 0.25, 0);
  put(g, box(1.2, 0.45, 1.2, "#c9bda0"), 0, 0.7, 0);
  const flag = new THREE.Group(); flag.position.set(0.1, hgt - 4.4, 0); g.add(flag); flagInner = flag;
  // tali + katrol: bendera benar-benar dinaikkan saat upacara
  flagRope = put(g, box(0.045, 1, 0.045, "#8a7a5a"), -0.22, hgt / 2, 0.55);
  flagPulley = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 18), mat("#6b4a33", 0.5));
  flagPulley.position.set(-0.22, hgt - 0.35, 0.55); g.add(flagPulley);
  const geo = new THREE.PlaneGeometry(3.4 * s, 0.85 * s, 16, 4);
  flagRed = new THREE.Mesh(geo.clone(), new THREE.MeshStandardMaterial({ color: "#d8232a", side: THREE.DoubleSide, roughness: 0.7 }));
  flagRed.position.set(1.7 * s, 0.43 * s, 0); flag.add(flagRed);
  flagWhite = new THREE.Mesh(geo.clone(), new THREE.MeshStandardMaterial({ color: "#f2efe6", side: THREE.DoubleSide, roughness: 0.7 }));
  flagWhite.position.set(1.7 * s, -0.43 * s, 0); flag.add(flagWhite);
  return g; // flag tetap anak tiang (flagGroup lama tidak masuk scene)
}

// ---------- matahari pagi lembut + burung + kucing oranye ----------
{
  const sunG = new THREE.Group(); sunG.position.set(-21, 19.3, -18); sunG.scale.setScalar(0.95); scene.add(sunG); dyn.sun = sunG;
  const halo = new THREE.Mesh(new THREE.CircleGeometry(4.6, 36),
    new THREE.MeshBasicMaterial({ color: "#ffeec2", transparent: true, opacity: 0.35, toneMapped: false }));
  sunG.add(halo);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(2.5, 36),
    new THREE.MeshBasicMaterial({ color: "#ffdf8e", toneMapped: false }));
  disc.position.z = 0.05; sunG.add(disc);
  const rays = new THREE.Group(); sunG.add(rays); dyn.sunRays = rays;
  for (let i = 0; i < 8; i++) {
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.6),
      new THREE.MeshBasicMaterial({ color: "#ffe9b0", transparent: true, opacity: 0.55, toneMapped: false, side: THREE.DoubleSide }));
    const a = (i / 8) * Math.PI * 2;
    ray.position.set(Math.cos(a) * 3.9, Math.sin(a) * 3.9, 0.02); ray.rotation.z = a + Math.PI / 2;
    rays.add(ray);
  }
}
function makeBird(bodyCol: string, wingCol: string, s = 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), mat(bodyCol, 0.7));
  body.scale.set(1.35, 0.85, 0.85); g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), mat(bodyCol, 0.7));
  head.position.set(0.52, 0.22, 0); g.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.42, 8), mat("#f0b928", 0.6));
  beak.rotation.z = -Math.PI / 2; beak.position.set(0.92, 0.2, 0); g.add(beak);
  for (const sd of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), mat("#1c1c22", 0.3));
    eye.position.set(0.66, 0.32, sd * 0.24); g.add(eye);
  }
  const tail = put(g, box(0.62, 0.08, 0.4, wingCol), -0.72, 0.08, 0); tail.rotation.z = 0.25;
  const wings: THREE.Group[] = [];
  for (const sd of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(0, 0.22, sd * 0.28); g.add(w);
    put(w, box(0.85, 0.07, 1.25, wingCol), -0.08, 0, sd * 0.62);
    wings.push(w);
  }
  g.scale.setScalar(s); g.userData.wings = wings; scene.add(g); return g;
}
const bird = makeBird("#e86a2a", "#c94f1e", 1.35); dyn.bird = bird;
const bird2 = makeBird("#17a398", "#128276", 1.1); dyn.bird2 = bird2;
const bird3 = makeBird("#8a5fc0", "#6a2fb8", 0.95); dyn.bird3 = bird3;
function birdPos(t: number): [number, number, number] {
  // lintasan 1: lapangan -> kelas (J-cut), lintasan 2: jalan -> teras
  if (t < 40) { const u = seg(t, 30.55, 32.45); return [lerp(-27, -2.5, u), 9.2 + Math.sin(u * Math.PI) * 2.0, lerp(-5.5, -7.5, u)]; }
  const u = seg(t, 55.85, 57.75); return [lerp(7, 30.5, u), 9.0 + Math.sin(u * Math.PI) * 2.2, lerp(-4.5, -6.5, u)];
}
{
  const cat = new THREE.Group(); scene.add(cat); dyn.cat = cat;
  const orange = "#e8873a", cream = "#f7e3c8";
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.52, 16, 12), mat(orange, 0.8));
  body.scale.set(1.35, 0.85, 0.85); body.position.y = 0.62; cat.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.44, 14, 10), mat(cream, 0.8));
  belly.scale.set(1.2, 0.7, 0.75); belly.position.set(0.08, 0.5, 0.12); cat.add(belly);
  for (let i = 0; i < 3; i++) put(cat, box(0.12, 0.3, 0.72, "#c96a24"), -0.35 + i * 0.34, 0.98, 0);
  const head = new THREE.Group(); head.position.set(0.78, 0.92, 0); cat.add(head); dyn.catHead = head;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), mat(orange, 0.8));
  skull.scale.set(1, 0.92, 0.95); head.add(skull);
  for (const sd of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.34, 4), mat(orange, 0.8));
    ear.position.set(-0.08, 0.42, sd * 0.24); ear.rotation.y = Math.PI / 4; head.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mat("#1c1c22", 0.3));
    eye.position.set(0.38, 0.08, sd * 0.17); head.add(eye);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mat("#e5488c", 0.5));
  nose.position.set(0.42, -0.05, 0); head.add(nose);
  const legs: THREE.Group[] = [];
  for (const [lx, lz] of [[0.42, 0.3], [0.42, -0.3], [-0.45, 0.3], [-0.45, -0.3]] as const) {
    const leg = new THREE.Group(); leg.position.set(lx, 0.48, lz); cat.add(leg);
    put(leg, box(0.17, 0.48, 0.17, orange), 0, -0.22, 0);
    put(leg, box(0.24, 0.1, 0.18, cream), 0.04, -0.45, 0);
    legs.push(leg);
  }
  cat.userData.legs = legs;
  const tail = new THREE.Group(); tail.position.set(-0.68, 0.78, 0); cat.add(tail); dyn.catTail = tail;
  for (let i = 0; i < 3; i++) put(tail, box(0.34, 0.13, 0.13, i === 2 ? cream : orange), -0.16 - i * 0.26, 0.1 + i * 0.2, 0, 0, 0, 0.5);
  cat.visible = false;
}
function catPos(t: number): [number, number, number] {
  // masuk teras, menggesek kaki Arka (29,0.7), lalu duduk di dekatnya
  if (t < 61.1) { const u = seg(t, 59.7, 61.1); return [lerp(36.5, 30.1, u), 0, lerp(2.8, 1.9, u)]; }
  if (t < 63.2) { const a = (t - 61.1) * 2.4; return [29 + Math.cos(a) * 0.95, 0, 0.9 + Math.sin(a) * 0.8]; }
  const u = seg(t, 63.2, 64.2); return [lerp(29.9, 30.15, u), 0, lerp(1.75, 1.85, u)];
}

// ---------- latar 1: lapangan upacara (x=-18) ----------
{
  const hx = -18;
  flatBox(22, 0.06, 14, "#cbd9cb", hx, 0.03, -0.6);
  flatBox(16, 0.07, 9, "#dbe5d8", hx, 0.04, 0.6);
  for (let i = 0; i < 5; i++) flatBox(15, 0.02, 0.16, "#ffffff", hx, 0.09, -2.6 + i * 1.7);
  building(hx, -13.5, 20, 12, "#e6ecef", "#b3262e", "SEKOLAH", "#2563d8");
  building(hx - 15, -11, 9, 10, "#e0e8eb", "#2563d8");
  building(hx + 15, -11, 9, 10, "#eadfc9", "#1e9e5a");
  flagPole(hx + 4.6, -4.6, 11.5);
  // podium pemimpin upacara di samping Arka
  put(scene, box(1.5, 1.5, 1.1, "#8a5a2b"), hx - 2.1, 0.75, 1.9);
  put(scene, box(1.7, 0.16, 1.3, "#6b4a33"), hx - 2.1, 1.58, 1.9);
  // papan aturan dunia
  put(scene, box(0.2, 3.6, 0.2, "#6b4a33"), hx - 6.2, 1.8, -3.6);
  kitSign(5.4, 1.9, [
    { text: "MENANGIS = LEMAH", size: 64, color: "#b3262e", y: 0.38 },
    { text: "aturan di dunia ini", size: 40, color: "#444444", y: 0.74 },
  ], "#f0ede2", scene, hx - 6.2, 4.6, -3.6);
  // barisan murid latar
  const shirts = ["#a9825a", "#f7f7f2", "#a9825a", "#f7f7f2", "#a9825a", "#f7f7f2", "#a9825a", "#f7f7f2"];
  for (const [i, rx] of [-25.7, -23.5, -21.3, -19.1, -16.9, -10.9].entries())
    student(rx, -2.9, shirts[i], i * 0.9);
  for (const [i, rx] of [-25.9, -23.3, -20.7, -18.1, -15.9, -11.3].entries())
    student(rx, -4.9, shirts[(i + 3) % 8], i * 1.3 + 0.4);
  // DETAIL PENDUKUNG per beat: 3 petugas pengibar menarik tali di
  // tiang, pemimpin barisan aba-aba, pembawa nampan, murid pembully
  student(-14.55, -3.45, "", 4.1, "pengibar");  // kiri tali, menghadap bendera
  student(-13.62, -3.15, "", 4.7, "pengibar");  // tepat di depan tali
  student(-12.55, -3.45, "", 5.3, "pengibar");  // kanan tali
  student(hx - 7.1, -1.15, "", 5.9, "pemimpin");
  student(hx - 4.9, 1.55, "", 6.5, "nampan");
  student(hx + 3.8, -0.9, "", 7.1, "pembully");
  const tray = new THREE.Group(); scene.add(tray); dyn.tray = tray;
  put(tray, box(1.25, 0.09, 0.85, "#c9a227"), 0, 0, 0);
  put(tray, box(0.85, 0.3, 0.6, "#d8232a"), 0, 0.2, 0);      // bendera lipat di nampan
  put(tray, box(0.85, 0.16, 0.6, "#f2efe6"), 0, 0.42, 0);
  const bullyBag = new THREE.Group(); scene.add(bullyBag); dyn.bullyBag = bullyBag;
  put(bullyBag, box(0.78, 1.0, 0.46, "#c93a32"), 0, 0, 0);   // tas Arka dikembalikan pembully
  put(bullyBag, box(0.54, 0.44, 0.15, "#3a3f4a"), 0, -0.05, 0.3);
  put(bullyBag, box(0.62, 0.1, 0.12, "#8e2f28"), 0, 0.58, 0);      // handle atas
  put(bullyBag, box(0.1, 0.22, 0.1, "#8e2f28"), -0.26, 0.48, 0);
  put(bullyBag, box(0.1, 0.22, 0.1, "#8e2f28"), 0.26, 0.48, 0);
  bullyBag.visible = false;
  potFlowers(hx - 8.6, 1.8); potFlowers(hx + 8.6, 1.8);
  // mikrofon + buku di podium, tas sekolah berjejer (dipakai/dilihat)
  put(scene, box(0.07, 1.0, 0.07, "#3a3f4a"), hx - 2.1, 2.15, 1.9).rotation.z = 0.35;
  const mic = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), mat("#23262e", 0.5));
  put(scene, mic, hx - 2.28, 2.68, 1.9);
  put(scene, box(0.85, 0.14, 0.62, "#2563d8"), hx - 1.75, 1.72, 2.05).rotation.y = 0.3;
  put(scene, box(0.78, 0.1, 0.56, "#f2efe6"), hx - 1.75, 1.82, 2.05).rotation.y = 0.3;
  for (let i = 0; i < 3; i++) {
    const bagCol = ["#c93a32", "#1e9e5a", "#f0b928"][i];
    put(scene, box(0.72, 0.95, 0.42, bagCol), hx - 4.6 + i * 0.95, 0.5, 3.1);
    put(scene, box(0.5, 0.4, 0.14, "#3a3f4a"), hx - 4.6 + i * 0.95, 0.55, 3.36);
  }
}
// ---------- latar 2: kelas (x=-1) ----------
{
  const hx = -1;
  flatBox(20, 0.06, 13, "#e3d7bf", hx, 0.03, -0.6);
  put(scene, box(18, 11, 0.4, "#eadfc9"), hx, 5.5, -6.7);
  put(scene, box(18, 1.1, 0.46, "#2563d8"), hx, 0.55, -6.65);
  put(scene, signBoard("KELAS 6", 5.5, "#2563d8"), hx - 5.2, 9.5, -6.4);
  // papan tulis
  put(scene, box(8.6, 4.4, 0.22, "#6b4a33"), hx + 1.6, 5.4, -6.45);
  kitSign(8.0, 3.9, [
    { text: "BERANI ITU", size: 84, color: "#ffffff", y: 0.3 },
    { text: "TETAP BERDIRI", size: 84, color: "#ffe27a", y: 0.58 },
    { text: "walau sedih", size: 48, color: "#d8f2e2", y: 0.82 },
  ], "#1e6b4a", scene, hx + 1.6, 5.4, -6.3);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 4.2),
    new THREE.MeshStandardMaterial({ color: "#cfe4ee", transparent: true, opacity: 0.6, roughness: 0.15, side: THREE.DoubleSide }));
  put(scene, glass, hx + 6.6, 5.4, -6.45);
  put(scene, box(3.9, 0.28, 0.2, "#6b4a33"), hx + 6.6, 7.65, -6.43);
  // pintu kelas dibuka Arka masuk, ditutup Sinta (pivot engsel)
  put(scene, box(3.1, 6.1, 0.24, "#5e3a1e"), hx - 6.9, 3.05, -6.55);
  const classDoor = new THREE.Group(); classDoor.position.set(hx - 8.25, 0, -6.4); scene.add(classDoor);
  dyn.classDoor = classDoor;
  put(classDoor, box(2.7, 5.8, 0.22, "#8a5a2b"), 1.35, 2.9, 0);
  put(classDoor, box(1.5, 2.0, 0.1, "#cfe4ee"), 1.35, 4.1, 0.14);
  put(classDoor, box(0.14, 0.55, 0.14, "#d8d8d8"), 2.45, 2.7, 0.22);
  // jam dinding kelas (jarum bergerak) + kalender
  const clockG = new THREE.Group(); clockG.position.set(hx - 2.2, 8.6, -6.4); scene.add(clockG);
  const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.14, 28), mat("#f2efe6", 0.6));
  clockFace.rotation.x = Math.PI / 2; clockG.add(clockFace);
  const clockRim = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.09, 8, 32), mat("#b3262e", 0.6));
  clockG.add(clockRim);
  const hourHand = put(clockG, box(0.1, 0.62, 0.05, "#23262e"), 0, 0.2, 0.12);
  const minHand = put(clockG, box(0.08, 0.9, 0.05, "#23262e"), 0, 0.32, 0.14);
  dynParts.hourHand = hourHand; dynParts.minHand = minHand;
  kitSign(2.2, 2.9, [
    { text: "JANUARI", size: 72, color: "#b3262e", y: 0.2 },
    { text: "1", size: 150, color: "#23262e", y: 0.55 },
    { text: "tahun baru", size: 44, color: "#666666", y: 0.84 },
  ], "#f2efe6", scene, hx + 6.6, 8.9, -6.4);
  mejaKayu(hx - 5.6, -2.2, 3.2, 1.5, 1.4);
  // kursi ini digeser Sinta saat Arka masuk kelas
  const classChair = new THREE.Group(); classChair.position.set(hx - 5.6, 0, -3.6); scene.add(classChair);
  dyn.classChair = classChair;
  put(classChair, box(1.25, 0.15, 1.15, "#5e94ae"), 0, 0.95, 0);
  put(classChair, box(1.25, 1.5, 0.13, "#4a7a94"), 0, 1.75, -0.57);
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    put(classChair, box(0.13, 0.95, 0.13, "#6b4a33"), sx * 0.52, 0.48, sz * 0.46);
  mejaKayu(hx + 5.8, -2.2, 3.2, 1.5, 1.4); kursi(hx + 5.8, -3.6, "#a87a42");
  mejaKayu(hx, 3.4, 3.6, 1.6, 1.45);
  potFlowers(hx - 7.8, 0.6); potFlowers(hx + 7.8, 0.6);
  // foto ayah: dibawa Arka masuk kelas, diletakkan di meja (bergerak)
  const photo = new THREE.Group(); scene.add(photo); dyn.photo = photo; photo.visible = false;
  put(photo, box(1.15, 1.45, 0.12, "#6b4a33"), 0, 0, 0);
  put(photo, box(0.9, 1.2, 0.06, "#bcd9e8"), 0, 0, 0.08);
  const dadHead = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), mat("#e8a878", 0.7));
  put(photo, dadHead, 0, 0.25, 0.15);
  put(photo, box(0.62, 0.55, 0.08, "#2563d8"), 0, -0.32, 0.15);
  // tumpukan buku + penggaris di meja, buku di tangan Sinta, penggaris Kepala
  for (let i = 0; i < 3; i++)
    put(scene, box(0.95 - i * 0.1, 0.16, 0.7, ["#c93a32", "#1e9e5a", "#f0b928"][i]), hx - 1.15, 1.62 + i * 0.17, 3.35).rotation.y = i * 0.22;
  put(scene, box(1.5, 0.06, 0.22, "#e8c87a"), hx + 1.35, 1.56, 3.6).rotation.y = -0.4;
  const bookSinta = new THREE.Group(); scene.add(bookSinta); dyn.bookSinta = bookSinta;
  put(bookSinta, box(0.72, 0.95, 0.16, "#1e9e5a"), 0, 0, 0);
  put(bookSinta, box(0.6, 0.82, 0.05, "#f2efe6"), 0, 0, 0.1);
  const rulerKepala = new THREE.Group(); scene.add(rulerKepala); dyn.rulerKepala = rulerKepala;
  put(rulerKepala, box(0.2, 1.7, 0.07, "#e8c87a"), 0, 0.5, 0);
}
// ---------- latar 3: jalan kampung (x=14) ----------
{
  const hx = 14;
  flatBox(22, 0.06, 13, "#dbe4e9", hx, 0.03, -0.6);
  building(hx - 7.5, -10.5, 10, 11, "#e0e8eb", "#b3262e", "WARUNG", "#1e9e5a");
  building(hx + 7.5, -10.5, 10, 12, "#eadfc9", "#2563d8", "TOKO BUKU", "#b3262e");
  put(scene, tree(1.25), hx - 6.8, 0, -4.6);
  put(scene, tree(1.1), hx + 6.8, 0, -4.6);
  mejaKayu(hx - 5.4, -2.4, 2.6, 1.4, 1.35); kursi(hx - 5.4, -3.8);
  // gerobak warung: kanopi, roda, mangkuk, uap naik
  const cart = new THREE.Group(); cart.position.set(hx - 6.4, 0, -0.6); scene.add(cart); dyn.cart = cart;
  put(cart, box(2.7, 1.5, 1.5, "#8a5a2b"), 0, 1.35, 0);
  put(cart, box(2.9, 0.14, 1.7, "#6b4a33"), 0, 2.18, 0);
  for (const px of [-1.3, 1.3]) put(cart, box(0.12, 2.1, 0.12, "#6b4a33"), px, 3.2, 0.65);
  const canopy = put(cart, box(3.3, 0.12, 2.2, "#c93a32"), 0, 4.35, 0.1); canopy.rotation.x = 0.12;
  put(cart, box(3.3, 0.12, 0.5, "#f2efe6"), 0, 4.18, 1.05);
  for (const wx of [-0.95, 0.95]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.09, 8, 22), mat("#3a3f4a", 0.6));
    wheel.position.set(wx, 0.55, 0.82); cart.add(wheel);
    put(cart, box(0.08, 1.0, 0.06, "#8a9aa8"), wx, 0.55, 0.82);
  }
  for (let i = 0; i < 4; i++) {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.2, 0.22, 14), mat(["#f2efe6", "#bcd9e8", "#f7d9a8", "#d8ecd8"][i], 0.5));
    put(cart, bowl, -1.0 + i * 0.66, 2.38, 0.35);
  }
  const steam: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8),
      new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.5 }));
    puff.position.set(-0.8 + (i % 3) * 0.7, 2.8, 0.35); cart.add(puff); steam.push(puff);
  }
  cart.userData.steam = steam;
  // sepeda disandarkan di dekat gerobak, roda depan berputar tertiup angin
  const bike = new THREE.Group(); bike.position.set(hx + 6.2, 0, -2.6); bike.rotation.y = -0.35; scene.add(bike);
  dyn.bike = bike;
  const bikeWheels: THREE.Group[] = [];
  for (const wx of [-0.95, 0.95]) {
    const wg = new THREE.Group(); wg.position.set(wx, 0.72, 0); bike.add(wg);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.07, 8, 28), mat("#23262e", 0.6));
    wg.add(tire);
    for (let sp = 0; sp < 3; sp++) put(wg, box(0.05, 1.38, 0.05, "#aab6c0"), 0, 0, 0, 0, 0, sp * Math.PI / 3);
    bikeWheels.push(wg);
  }
  bike.userData.wheels = bikeWheels;
  put(bike, box(1.7, 0.11, 0.11, "#2563d8"), 0, 1.15, 0, 0, 0, 0.18);
  put(bike, box(1.15, 0.11, 0.11, "#2563d8"), -0.35, 0.95, 0, 0, 0, -0.5);
  put(bike, box(0.11, 0.85, 0.11, "#2563d8"), 0.88, 1.15, 0, 0, 0, 0.25);
  put(bike, box(0.09, 0.09, 0.95, "#3a3f4a"), 0.78, 1.62, 0);
  put(bike, box(0.55, 0.12, 0.4, "#6b4a33"), -0.72, 1.52, 0);
  put(bike, box(0.62, 0.45, 0.5, "#a87a42"), 1.05, 1.15, 0); // keranjang depan
  put(scene, box(0.72, 0.95, 0.42, "#6a2fb8"), hx + 4.6, 0.5, 2.9); // tas sekolah di jalan
  put(scene, box(0.5, 0.4, 0.14, "#3a3f4a"), hx + 4.6, 0.55, 3.16);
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
  flatBox(20, 0.06, 13, "#dbe4e9", hx, 0.03, -0.6);
  put(scene, box(17, 11, 0.4, "#e6ecef"), hx, 5.5, -6.2);
  put(scene, box(17, 1.1, 0.46, "#7a9ab0"), hx, 0.55, -6.15);
  for (const sd of [-1, 1]) { const rf = put(scene, box(10, 0.45, 11, "#b3262e"), hx + sd * 4.1, 12.4, -10.5); rf.rotation.z = -sd * 0.32; }
  const porchRoof = put(scene, box(18.4, 0.35, 6.8, "#a83a30"), hx, 8.6, -5.0); porchRoof.rotation.x = 0.1;
  for (const px of [hx - 8.2, hx + 8.2]) put(scene, box(0.55, 8.4, 0.55, "#8a5a2b"), px, 4.2, -2.2);
  put(scene, box(3.1, 6.1, 0.24, "#5e3a1e"), hx - 5.4, 3.05, -6.05);
  const terasDoor = new THREE.Group(); terasDoor.position.set(hx - 6.75, 0, -5.9); scene.add(terasDoor);
  dyn.terasDoor = terasDoor;
  put(terasDoor, box(2.7, 5.8, 0.24, "#7a4a26"), 1.35, 2.9, 0);
  put(terasDoor, box(1.4, 1.9, 0.1, "#cfe4ee"), 1.35, 4.15, 0.15);
  put(terasDoor, box(0.16, 0.55, 0.16, "#d8d8d8"), 2.45, 2.7, 0.24);
  // penyiram tanaman di tangan Sinta + pot yang disiram / digeser kucing
  const can = new THREE.Group(); scene.add(can); dyn.waterCan = can;
  const canBody = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.75, 16), mat("#17a398", 0.55));
  can.add(canBody);
  put(can, box(0.85, 0.14, 0.14, "#128276"), 0.62, 0.18, 0, 0, 0, -0.5);
  const canHandle = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.055, 8, 20, Math.PI), mat("#128276", 0.55));
  canHandle.position.y = 0.38; can.add(canHandle);                  // handle genggaman
  const rose = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.3, 12), mat("#128276", 0.55));
  rose.rotation.z = 1.1; rose.position.set(1.05, -0.02, 0); can.add(rose);
  const drops: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6),
      new THREE.MeshBasicMaterial({ color: "#7fc4e8", transparent: true, opacity: 0.85 }));
    d.visible = false; scene.add(d); drops.push(d);
  }
  can.userData.drops = drops;
  const movablePot = new THREE.Group(); movablePot.position.set(hx - 1.6, 0, 2.2); scene.add(movablePot);
  dyn.movablePot = movablePot;
  const mp = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.46, 0.95, 14), mat("#b3262e", 0.8));
  put(movablePot, mp, 0, 0.48, 0);
  for (let i = 0; i < 5; i++) {
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mat(["#e86a9a", "#f2c14e", "#d94f30"][i % 3], 0.8));
    put(movablePot, fl, -0.4 + i * 0.2, 1.25 + (i % 2) * 0.18, 0);
  }
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.2),
    new THREE.MeshStandardMaterial({ color: "#cfe4ee", transparent: true, opacity: 0.6, roughness: 0.15, side: THREE.DoubleSide }));
  put(scene, glass, hx + 5.2, 5.2, -5.95);
  put(scene, box(3.7, 0.28, 0.2, "#6b4a33"), hx + 5.2, 7.45, -5.93);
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
  for (const [i, rx] of [21.9, 23.7, 25.3].entries()) student(rx, -3.1, "", i * 1.1 + 2, "teras");
  for (const [i, rx] of [32.9, 34.7, 36.5].entries()) student(rx, -3.1, "", i * 1.4 + 3, "teras");
  // 2 petugas pembawa papan MENANGIS = BERANI, mengangkatnya di puncak
  student(hx - 2.6, -3.42, "", 8.3, "papan");  // tangan di tiang kiri papan
  student(hx + 2.6, -3.42, "", 8.9, "papan");  // tangan di tiang kanan papan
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
  vx: number; vz: number;
  ryDisp?: number; prevPos?: { x: number; z: number };
}
const world = new PhysicsWorld({ gravity: -9.8, restitution: 0.38, friction: 0.8, springK: 90, springC: 17, maxSpeed: 8 });
let simTime = 0, simInit = false;
const allActors: Actor[] = [];
function actor(kind: "ours" | "girl", hairCode: string, outfitCode: string, scale: number): Actor {
  const style = hairStyleByCode(hairCode);
  const hairGroup = new THREE.Group();
  const c = new Character(kind, {
    skin: SKIN_PEACH, shirt: "#f1eee6", pants: "#3a3f4a", brow: style.brow,
    hair: (h) => { buildHairStyle(hairGroup, style); h.add(hairGroup); },
  });
  // seragam sekolah B434: sepatu hitam + tanpa aksesori, SAMA
  // persis dengan semua murid (Arka termasuk seragam yang sama)
  applyOutfit(c, outfitCode === "B434"
    ? { ...outfitByCode(outfitCode), shoes: "#17161a", accessory: "tanpa", skirt: false }
    : outfitByCode(outfitCode));
  c.root.scale.setScalar(scale); scene.add(c.root);
  const seed = allActors.length * 1.7 + 0.3;
  const rig = new ExpressionRig(Math.round(seed * 10) + 3);
  rig.attach(c.head);
  const body = world.addBody({ id: `a${allActors.length}`, pos: { x: 0, z: 99 }, radius: 0.6 * scale, height: 3.6 * scale, mass: scale });
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.6 * scale, 18),
    new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.18, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.22; scene.add(blob);
  const a: Actor = {
    c, seed, body, ry: 0, pose: base(), placed: false, blob, scale,
    walking: false, walk: newWalkState(allActors.length), rig, hairGroup,
    lastEmo: "", cheek: 0.25, breath: 0, headTilt: 0, hairSway: 0,
    holdArm: null, boost: 0, rank: allActors.length, poseT: 1,
    speaking: false, lineAge: 0, lookYaw: 0, energy: 1, eyeYaw: 0, vx: 0, vz: 0,
  };
  allActors.push(a); return a;
}
const arka = actor("ours", "H022", "B434", 0.9);
const sinta = actor("girl", "H013", "B257", 0.97);
const kepala = actor("ours", "H025", "B415", 1.08); // tokoh besar penengah, paling berwibawa
arka.holdArm = "L"; // tangan kiri menggenggam sapu tangan ayahnya
sinta.holdArm = "R"; // tangan kanan memegang buku / penyiram / menangkap sapu tangan
kepala.holdArm = "R"; // tangan kanan memegang penggaris
// syal pramuka Arka SAMA dengan semua murid (seragam sama polos)
put(arka.c.torso, box(0.5, 0.34, 0.06, "#c93a32", 0.02), 0, 1.08, 0.4);
put(arka.c.torso, box(0.5, 0.12, 0.06, "#f7f7f2", 0.02), 0, 1.2, 0.41);
// SEMUA murid latar + kucing = kapsul fisika anti-tembus (bukan
// dekorasi kinematik): target koreografi + pegas + pantulan.
for (const [i, st] of students.entries())
  st.body = world.addBody({ id: `stu${i}`, pos: { x: st.x, z: st.z }, radius: 0.6 * st.scale, height: 3.5 * st.scale, mass: 0.9 });
const catBody = world.addBody({ id: "cat", pos: { x: 36.5, z: 2.8 }, radius: 0.55, height: 1.25, mass: 0.45 });
let catTx = 36.5, catTz = 2.8, catPrevTx = 36.5, catPrevTz = 2.8;
const studentByRole = (role: string) => students.find(st => st.role === role)!;
const tears = makeTearStreams();
// jari membungkus permukaan tiap benda pegangan
addFingers(dyn.tray, 0, -0.1, 0.46, studentByRole("nampan").skin, 0.13);       // jari di tepi depan nampan
addFingers(dyn.bullyBag, 0, 0.6, 0.1, studentByRole("pembully").skin, 0.12);  // jari di handle tas
addFingers(dyn.photo, 0, -0.78, 0.1, SKIN_PEACH, 0.12);                       // jari di tepi bawah foto
addFingers(dyn.bookSinta, -0.2, -0.52, 0.14, SKIN_PEACH, 0.1);                // jari di sampul buku
addFingers(dyn.rulerKepala, 0, -0.28, 0.09, SKIN_PEACH, 0.07);                // jari di ujung penggaris
addFingers(dyn.waterCan, 0, 0.68, 0.08, SKIN_PEACH, 0.09);                    // jari di handle penyiram
arka.c.head.add(tears.group);

// ---------- GENGGAMAN PAS (standar bos, semua film) ----------
// Benda dipegang dipasang dari POSISI TANGAN ASLI sesudah pose +
// fisika (bukan offset tetap dari badan): permukaan benda tepat
// di permukaan tangan, jari kecil membungkus sisi depan benda,
// benda mengikuti tangan tiap frame, lengan pemegang gesturnya
// dikurangi (holdArm livingMotion 18%). Tangan tidak masuk ke
// dalam benda dan tidak tembus badan sendiri/orang lain karena
// kapsul badan menjaga jarak antar tokoh.
const _hv = new THREE.Vector3();
function handWorld(c: Character, side: "L" | "R"): THREE.Vector3 {
  c.root.updateMatrixWorld(true);
  _hv.set(0, -0.68, 0); // pusat kubus tangan di ujung lengan bawah
  return c.arms[side === "L" ? 0 : 1].e.localToWorld(_hv.clone());
}
function addFingers(prop: THREE.Group, x: number, y: number, z: number, skin: string, spread = 0.11) {
  for (let i = 0; i < 4; i++)
    put(prop, box(0.085, 0.24, 0.085, skin, 0.03), x + (i - 1.5) * spread, y, z);
}
// sapu tangan ayah: kain putih kecil di genggaman Arka, naik ke wajah saat tangis pecah
const hanky = new THREE.Group(); scene.add(hanky);
{
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.58, 6, 6),
    new THREE.MeshStandardMaterial({ color: "#ffffff", side: THREE.DoubleSide, roughness: 0.85 }));
  hanky.add(cloth);
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.09),
    new THREE.MeshStandardMaterial({ color: "#2563d8", side: THREE.DoubleSide, roughness: 0.85 }));
  stripe.position.set(0, -0.28, 0.012); hanky.add(stripe);
  const heart = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8),
    new THREE.MeshStandardMaterial({ color: "#e5488c", roughness: 0.6 }));
  heart.scale.set(1, 0.9, 0.35); heart.position.set(0.14, 0.12, 0.02); hanky.add(heart);
  addFingers(hanky, 0, 0.3, 0.06, SKIN_PEACH, 0.09); // jari menggenggam tepi atas kain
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
  // bendera berkibar + DINAIKKAN tali/katrol selama upacara (0-8,5 dtk)
  for (const [mesh, phase] of [[flagRed, 0], [flagWhite, 0.4]] as const) {
    const pos = mesh.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      pos.setZ(i, Math.sin(x * 2.2 - t * 3.2 + phase) * 0.09 * (x / 1.7 + 0.5));
    }
    pos.needsUpdate = true;
  }
  const flagY = lerp(11.5 - 4.4, 11.5 - 0.85, seg(t, 0.3, 8.5));
  flagInner.position.y = flagY;
  const ropeLen = Math.max(0.3, 11.15 - flagY);
  flagRope.scale.y = ropeLen; flagRope.position.y = flagY + ropeLen / 2;
  flagPulley.rotation.z = -seg(t, 0.3, 8.5) * 9;
  // matahari pagi: sinar berputar pelan, disc lembut (bukan silau)
  dyn.sunRays.rotation.z = t * 0.05;
  // burung lewat: kepak sayap, dua lintasan transisi
  const bp = birdPos(t);
  const birdOn = (t > 30.5 && t < 32.5) || (t > 55.8 && t < 57.8);
  [dyn.bird, dyn.bird2, dyn.bird3].forEach((b, bi) => {
    b.visible = birdOn;
    if (!birdOn) return;
    b.position.set(bp[0] - bi * 2.1, bp[1] + bi * 0.85, bp[2] - bi * 0.9);
    b.rotation.y = Math.PI / 2 - 0.18; // terbang ke +x, wajah terlihat miring depan
    b.rotation.z = Math.sin(t * 2.2 + bi) * 0.08;
    (b.userData.wings as THREE.Group[]).forEach((w, wi) => {
      w.rotation.x = (wi === 0 ? -1 : 1) * Math.sin(t * 11 + bi * 1.3) * 0.75;
    });
  });
  // kucing oranye masuk teras, menggesek kaki Arka, duduk
  const cat = dyn.cat;
  cat.visible = t > 59.6;
  if (cat.visible) {
    const cp = catPos(t), cp2 = catPos(Math.min(74.9, t + 0.12));
    catTx = cp[0]; catTz = cp[2]; // posisi akhir ditentukan kapsul fisika
    const dx = cp2[0] - cp[0], dz = cp2[2] - cp[2];
    if (Math.hypot(dx, dz) > 0.001) cat.rotation.y = Math.atan2(-dz, dx);
    else cat.rotation.y = -2.2; // duduk menatap Arka/kamera
    const trot = t < 63.2 ? Math.sin(t * 10) * 0.55 : Math.sin(t * 1.6) * 0.05;
    (cat.userData.legs as THREE.Group[]).forEach((leg, li) => { leg.rotation.z = (li % 2 ? -trot : trot); });
    dyn.catTail.rotation.y = Math.sin(t * 2.6) * 0.45;
    dyn.catHead.rotation.z = Math.sin(t * 1.9) * 0.1;
    dyn.catHead.rotation.y = t >= 63.2 ? Math.sin(t * 0.9) * 0.3 - 0.4 : 0;
  }
  // murid katalog: hormat -> menertawakan menunjuk -> kaget -> bubar
  // bergeser; saksi teras hormat bertahap. Fase beda, tidak twinning.
  students.forEach((st, i) => {
    const atTeras = st.role === "teras";
    const delay = (i % 7) * 0.13 + Math.floor(i / 7) * 0.07;
    let pose = stuIdle, emo: Emotion2 = "neutral";
    let ox = 0, oz = 0, bob = 0, absPos: [number, number] | null = null;
    if (st.role === "pengibar") {
      // menarik tali bergantian sampai bendera naik, lalu hormat
      const pull = seg(t, 0.3, 1.0) * (1 - seg(t, 8.2, 9.0));
      const cyc = 0.5 + 0.5 * Math.sin(t * 3.4 + st.phase * 2.1);
      pose = blendPoseOvershoot(stuSalute, blendPoseOvershoot(stuPullUp, stuPullDown, cyc), pull);
      if (t > 9.0) pose = blendPoseOvershoot(pose, stuSalute, seg(t, 9.0, 9.8));
      emo = pull > 0.4 ? "determined" : "happy";
      bob = pull * Math.abs(Math.sin(t * 3.4 + st.phase * 2.1)) * 0.06;
    } else if (st.role === "pemimpin") {
      // aba-aba hormat di awal, mencoba menghentikan tawa, lalu kaget
      const signal = Math.max(seg(t, 0.25, 0.7) * (1 - seg(t, 2.3, 2.9)),
        seg(t, 5.55, 6.0) * (1 - seg(t, 7.3, 7.9)),
        seg(t, 16.6, 17.1) * (1 - seg(t, 18.6, 19.2)));
      pose = blendPoseOvershoot(stuSalute, stuSignal, signal);
      if (t > 25.4) pose = blendPoseOvershoot(pose, stuShock, seg(t, 27.8, 28.6) * (1 - seg(t, 30.2, 31.2)));
      emo = signal > 0.5 ? "strict" : t > 27.8 && t < 30.2 ? "surprise" : "determined";
    } else if (st.role === "nampan") {
      pose = stuTray; emo = idx >= 3 && idx <= 5 ? "surprise" : "neutral";
      oz = seg(t, 9.5, 11.0) * 0.5 - seg(t, 29.0, 30.5) * 0.5;
      bob = Math.abs(Math.sin(t * 2.1 + st.phase)) * 0.03;
    } else if (st.role === "papan") {
      const lift = seg(t, S[11] + 0.2, S[11] + 1.9);
      pose = blendPoseOvershoot(stuIdle, stuLiftBoard, lift);
      if (t > S[12] + 1.2) pose = blendPoseOvershoot(pose, stuSalute, seg(t, S[12] + 1.2, S[12] + 2.0));
      emo = lift > 0.5 ? "happy" : "neutral";
      oz = seg(t, 56.2 + delay, 57.4 + delay) * 0.5;
    } else if (st.role === "pembully") {
      if (t >= S[8] && t < S[11]) {
        // mengikuti ke jalan, dihentikan tangan penengah, malu mundur
        if (t < 44.9) {
          const u = seg(t, S[8], 44.9);
          absPos = [lerp(21.2, 18.45, u), lerp(-2.1, -1.35, u)];
          pose = stuMock; emo = "smug"; bob = Math.abs(Math.sin(t * 7.0)) * 0.07;
        } else if (t < 46.0) {
          absPos = [18.45, -1.35]; pose = stuShock; emo = "surprise";
        } else {
          const u = seg(t, 46.0, 48.2);
          absPos = [lerp(18.45, 19.7, u), lerp(-1.35, -2.3, u)];
          pose = stuShame; emo = "sad";
        }
      } else if (t < S[11]) {
        // mengejek: menunjuk smug -> tertawa -> pura-pura menangis -> malu
        ox = -seg(t, 15.1, 16.2) * 0.5 + seg(t, 28.5, 30.0) * 0.55;
        oz = seg(t, 15.1, 16.2) * 0.35;
        if (t < 15.1) { pose = stuSalute; emo = "smug"; }
        else if (t < 25.4) { pose = stuMock; emo = t < 17.0 ? "smug" : "laugh"; bob = Math.abs(Math.sin(t * 7.5)) * 0.14; }
        else if (t < 28.4) { pose = stuMockCry; emo = "laugh"; bob = Math.abs(Math.sin(t * 6.8)) * 0.1; }
        else { pose = stuShame; emo = "sad"; }
      } else {
        // penyesalan terlihat: membawa tas Arka, menyerahkan dua tangan
        // sambil menunduk, mundur, baru ikut hormat
        if (t < 60.3) {
          const u = seg(t, S[11], 60.3);
          absPos = [lerp(23.9, 27.55, u), lerp(-2.6, 1.55, u)];
          pose = stuPresent; emo = "sad";
          bob = Math.abs(Math.sin(t * 7.2)) * 0.07;
        } else if (t < 61.4) {
          absPos = [27.55, 1.55]; pose = stuPresent; emo = "sad";
        } else if (t < 62.4) {
          const u = seg(t, 61.4, 62.4);
          absPos = [lerp(27.55, 26.7, u), lerp(1.55, 0.1, u)];
          pose = blendPoseOvershoot(stuPresent, stuShame, u); emo = "sad";
        } else {
          absPos = [26.7, 0.1];
          pose = blendPoseOvershoot(stuShame, stuSalute, seg(t, 62.4, 63.3));
          emo = t > 63.3 ? "happy" : "sad";
        }
      }
    } else if (!atTeras) {
      const laughAmt = seg(t, S[3] + 0.25 + delay, S[3] + 0.85 + delay) * (1 - seg(t, S[5] + 2.6 + delay, S[5] + 3.4 + delay));
      const shockAmt = seg(t, S[5] + 2.8 + delay, S[5] + 3.5 + delay);
      const disperse = seg(t, S[5] + 3.6 + delay, S[6] - 0.4);
      pose = blendPoseOvershoot(stuSalute, stuLaugh, laughAmt);
      if (shockAmt > 0) pose = blendPoseOvershoot(pose, stuShock, shockAmt * (1 - disperse * 0.6));
      if (disperse > 0) pose = blendPoseOvershoot(pose, stuIdle, disperse);
      emo = laughAmt > 0.5 ? "laugh" : shockAmt > 0.5 && disperse < 0.5 ? "surprise" : idx <= 2 ? "determined" : "sad";
      bob = laughAmt * Math.abs(Math.sin(t * 6.5 + st.phase)) * 0.13;
      ox = disperse * ((i % 5) - 2) * 0.55;
      oz = disperse * (0.7 + (i % 3) * 0.4);
    } else {
      const saluteAmt = seg(t, S[11] + 0.3 + delay, S[11] + 1.1 + delay);
      pose = blendPoseOvershoot(stuIdle, stuSalute, saluteAmt);
      emo = saluteAmt > 0.5 ? "happy" : "neutral";
      bob = saluteAmt * Math.abs(Math.sin(t * 3.2 + st.phase)) * 0.035;
      oz = seg(t, 56.2 + delay, 57.4 + delay) * 0.5; // maju bersiap saat pintu teras dibuka (J-cut)
    }
    // target koreografi -> kapsul fisika yang menentukan posisi akhir
    st.tx = absPos ? absPos[0] : st.x + ox;
    st.tz = absPos ? absPos[1] : st.z + oz;
    st.bob = bob;
    const holdArm = st.role === "nampan" || st.role === "papan" || st.role === "pengibar" ? "L"
      : st.role === "pembully" && t >= S[11] ? "L" : null;
    const m = livingMotion(pose, t, { seed: st.seed, speaking: false, lineAge: Math.max(0, t - S[idx] - delay), lookYaw: 0.15, energy: 0.8, holdArm });
    const dp = m.pose; dp.hipY += bob;
    // JALAN manusia untuk murid yang berpindah (pembully menyusul/
    // menyerahkan tas, barisan bubar, saksi maju): kaki bergantian
    // fase dari jarak nyata, tidak diseret; lengan tetap pose peran
    // (memegang nampan/tas/tali/papan), menyamping model sendiri
    // lewat updateWalk. Kecepatan dari target frame ini vs lalu.
    const fdt = 1 / 24;
    const vx = st.prevTx === undefined ? 0 : (st.tx - st.prevTx) / fdt;
    const vz = st.prevTz === undefined ? 0 : (st.tz - st.prevTz) / fdt;
    st.vx = vx; st.vz = vz;
    const spd = Math.hypot(vx, vz);
    const jumpCut = spd > 6; // potong adegan: bukan jalan
    if (spd > 0.32 && !jumpCut) {
      const ryMove = Math.max(-1.25, Math.min(1.25, Math.atan2(vx, vz)));
      const wp = updateWalk(st.walk, vx, vz, ryMove, fdt, st.scale, spd * fdt);
      dp.legL = wp.legL; dp.legR = wp.legR; dp.legLz = wp.legLz; dp.legRz = wp.legRz;
      dp.footL = wp.footL; dp.footR = wp.footR;
      dp.hipY = wp.hipY + bob * 0.4;
      st.ry = ryMove;
    } else {
      st.walk.amp *= 0.8;
      st.ry = st.role === "pengibar" ? 2.9 + Math.sin(t * 0.7 + st.phase) * 0.06 // menghadap bendera, tangan ke tali
        : Math.sin(t * 0.7 + st.phase) * 0.07;
    }
    st.prevTx = st.tx; st.prevTz = st.tz;
    st.c.setPose(dp);
    st.c.root.rotation.y = st.ry;
    st.c.root.scale.set(st.scale * m.squashX, st.scale * m.squashY, st.scale * m.squashX);
    if (st.lastEmo !== emo) { st.rig.setEmotion(emo, 200, t); st.lastEmo = emo; }
    const fr = st.rig.update(t, { gx: Math.sin(t * 0.8 + st.phase) * 0.35, gy: 0 }, false);
    st.c.drawFace(fr.face);
    st.c.setPuff(fr.cheek * 0.15);
    st.hairGroup.rotation.z = fr.hairSway;
  });
  // pintu kelas: terbuka saat Arka masuk (J-cut 31,6), ditutup Sinta
  dyn.classDoor.rotation.y = -1.85 * seg(t, 31.6, 32.35) * (1 - seg(t, 33.1, 34.3)) - 0.06;
  // kursi digeser Sinta
  const chairU = seg(t, 34.6, 36.0);
  dyn.classChair.position.set(-1 - 5.6 + chairU * 1.15, 0, -3.6 + chairU * 1.5);
  dyn.classChair.rotation.y = chairU * 0.55;
  // jam dinding kelas berputar
  (dynParts.minHand as THREE.Mesh).rotation.z = -t * 0.5;
  (dynParts.hourHand as THREE.Mesh).rotation.z = -0.9 - t * 0.04;
  // foto/buku/penggaris dipasang di pass genggaman (applyGrips)
  // gerobak: uap naik; sepeda: roda depan berputar tertiup angin
  (dyn.cart.userData.steam as THREE.Mesh[]).forEach((puff, i) => {
    const u = (t * 0.35 + i * 0.17) % 1;
    puff.position.y = 2.75 + u * 1.5;
    puff.position.x = -0.8 + (i % 3) * 0.7 + Math.sin(t * 1.8 + i) * 0.16 * u;
    puff.scale.setScalar(0.7 + u * 1.3);
    (puff.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - u);
  });
  const bikeWheels = dyn.bike.userData.wheels as THREE.Group[];
  bikeWheels[1].rotation.z = -t * (t > 49.4 && t < 52 ? 3.2 : 0.7); // angin kencang saat sapu tangan terbang
  bikeWheels[0].rotation.z = -t * 0.15;
  dyn.bike.rotation.z = Math.sin(t * 1.4) * 0.02;
  // pintu teras dibuka (J-cut), papan BERANI terangkat, pot disiram
  dyn.terasDoor.rotation.y = -1.7 * seg(t, 56.9, 57.8);
  boardBerani.visible = t >= S[11] - 0.2;
  boardBerani.position.y = lerp(-2.6, 0, seg(t, S[11] + 0.2, S[11] + 1.9));
  // pot bergeser sedikit terkena siraman/kucing lewat (collider ikut)
  const potU = seg(t, 60.1, 61.0);
  dyn.movablePot.position.set(29 - 1.6 + potU * 0.4, 0, 2.2 + potU * 0.25);
  dyn.movablePot.rotation.y = potU * 0.5;
  // penyiram + tetes air dipasang di pass genggaman (applyGrips)
  // sapu tangan dipasang di pass genggaman (applyGrips)
  // air mata hanya sebentar di puncak (baris 10-11 awal)
  const cryAge = t >= S[10] + 1.1 && t < S[11] + 1.6 ? t - S[10] - 1.1 : -1;
  tears.update(cryAge >= 0 ? "cry" : "sad", Math.max(0, cryAge));
  // kelopak bunga lembut saat hormat/penutup
  const petalOn = t >= S[11] + 0.8;
  petals.forEach((p, i) => {
    p.visible = petalOn;
    if (!petalOn) return;
    const fall = ((t * 0.32 + i * 0.29) % 1);
    p.position.set(29 - 7 + ((i * 1.53) % 14) + Math.sin(t * 1.6 + i) * 0.5, 8.4 - fall * 8.0, 0.8 + ((i * 0.71) % 3.2));
    p.rotation.set(t * 1.8 + i, t * 1.3 + i * 2, i);
  });
}
const LEAD = 17 / 90; // kompensasi lag pegas: target di depan searah gerak
function place(a: Actor, x: number, z: number, ry: number, pose: Pose) {
  const jump = Math.hypot(x - a.body.pos.x, z - a.body.pos.z);
  if (!a.placed || jump > 3.2) { a.body.pos.x = x; a.body.pos.z = z; a.body.vel.x = 0; a.body.vel.z = 0; a.body.y = 0; a.body.vy = 0; }
  a.body.target = { x: x + a.vx * LEAD, z: z + a.vz * LEAD + a.boost }; a.body.hopHeight = 0;
  a.ry = ry; a.pose = pose; a.placed = true; a.walking = false; a.c.root.visible = true;
}
function placeWalk(a: Actor, x: number, z: number, ry: number, arms: "swing" | "hold" = "swing") {
  // TIDAK teleport tiap frame: kapsul fisika berjalan ke target,
  // tabrakan memantul, kaki fase dari jarak nyata badan.
  place(a, x, z, ry, base()); a.walking = true; a.walk.arms = arms;
}
// Collider SEMUA properti latar (anti-tembus): bangunan/dinding/
// meja = AABB, tiang/pot/pohon/kursi = lingkaran, pintu/sepeda/
// gerobak sisi = segmen. top = tinggi permukaan (badan di atasnya
// tidak ditabrak). Pintu/kursi/pot bergerak mengikuti objeknya.
function buildStatics(t: number): StaticCollider[] {
  const boxC = (cx: number, cz: number, w: number, d: number, top?: number): StaticCollider =>
    ({ kind: "box", minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, top });
  const circ = (x: number, z: number, radius: number, top?: number): StaticCollider =>
    ({ kind: "circle", x, z, radius, top });
  const segC = (ax: number, az: number, bx: number, bz: number, radius: number): StaticCollider =>
    ({ kind: "segment", ax, az, bx, bz, radius });
  const doorSeg = (hinge: THREE.Group, len: number): StaticCollider => {
    const th = hinge.rotation.y;
    return segC(hinge.position.x, hinge.position.z,
      hinge.position.x + Math.cos(th) * len, hinge.position.z - Math.sin(th) * len, 0.18);
  };
  const list: StaticCollider[] = [
    // pohon-pohon jalan
    circ(-30, -3.4, 0.42), circ(-8.5, -3.2, 0.37), circ(8.2, -3.4, 0.39),
    circ(21.5, -3.2, 0.4), circ(42, -2, 0.44),
    // latar 1 lapangan: gedung, tiang bendera, podium, papan, pot, tas
    boxC(-18, -13.5, 20, 8, 12), boxC(-33, -11, 9, 8, 10), boxC(-3, -11, 9, 8, 10),
    circ(-13.4, -4.6, 0.95, 1.0), circ(-13.4, -4.6, 0.2),
    boxC(-20.1, 1.9, 1.7, 1.3, 1.66),
    circ(-24.2, -3.6, 0.2),
    circ(-26.6, 1.8, 0.62, 1.0), circ(-9.4, 1.8, 0.62, 1.0),
    circ(-22.6, 3.1, 0.46, 1.0), circ(-21.65, 3.1, 0.46, 1.0), circ(-20.7, 3.1, 0.46, 1.0),
    // latar 2 kelas: dinding, pintu, meja, kursi, pot
    boxC(-1, -6.7, 18, 0.5, 11),
    doorSeg(dyn.classDoor, 2.7),
    boxC(-6.6, -2.2, 3.2, 1.5, 1.48), boxC(4.8, -2.2, 3.2, 1.5, 1.48),
    boxC(-1, 3.4, 3.6, 1.6, 1.53),
    circ(dyn.classChair.position.x, dyn.classChair.position.z, 0.62, 1.05),
    circ(4.8, -3.6, 0.62, 1.05),
    circ(-8.8, 0.6, 0.62, 1.0), circ(6.8, 0.6, 0.62, 1.0),
    // latar 3 jalan: gedung, pohon, meja/kursi, gerobak, sepeda, tas, pot, lampu
    boxC(6.5, -10.5, 10, 8, 11), boxC(21.5, -10.5, 10, 8, 12),
    circ(7.2, -4.6, 0.44), circ(20.8, -4.6, 0.39),
    boxC(8.6, -2.4, 2.6, 1.4, 1.43), circ(8.6, -3.8, 0.62, 1.05),
    boxC(7.6, -0.6, 2.9, 1.7, 2.25),
    segC(20.2 - Math.cos(-0.35) * 1.3, -2.6 + Math.sin(-0.35) * 1.3,
         20.2 + Math.cos(-0.35) * 1.3, -2.6 - Math.sin(-0.35) * 1.3, 0.38),
    circ(18.6, 2.9, 0.46, 1.0),
    circ(6.4, 1.4, 0.62, 1.0), circ(21.6, 1.4, 0.62, 1.0),
    circ(10, -3.8, 0.18), circ(18, -3.8, 0.18),
    // latar 4 teras: dinding, pintu, tiang teras, kursi, meja, pot
    boxC(29, -6.2, 17, 0.5, 11),
    doorSeg(dyn.terasDoor, 2.7),
    circ(20.8, -2.2, 0.42), circ(37.2, -2.2, 0.42),
    circ(24.4, 0.6, 0.62, 1.05), circ(33.6, 0.6, 0.62, 1.05),
    boxC(34.8, 2.4, 2.4, 1.3, 1.43),
    circ(21.8, -1.6, 0.62, 1.0), circ(36.2, -1.6, 0.62, 1.0),
    circ(dyn.movablePot.position.x, dyn.movablePot.position.z, 0.62, 1.0),
  ];
  if (boardBerani.visible) { // tiang papan BERANI saat terangkat
    list.push(circ(26.4, -4.2, 0.2), circ(31.6, -4.2, 0.2));
  }
  return list;
}
let prevT = -1;
let worstPen = -Infinity; // penetrasi maksimum sesudah resolusi (QA)
function applyPhysics(t: number) {
  const frameDt = prevT < 0 || t <= prevT || t - prevT > 0.2 ? 1 / 24 : t - prevT; prevT = t;
  const snap = !simInit || t < simTime - 0.001;
  if (snap) { simTime = Math.max(0, t - 1 / 24); simInit = true; }
  // target murid + kucing; potong adegan/shard baru = snap ke target
  for (const st of students) {
    const b = st.body!;
    const jump = Math.hypot(st.tx - b.pos.x, st.tz - b.pos.z);
    if (snap || jump > 1.6) { b.pos.x = st.tx; b.pos.z = st.tz; b.vel.x = 0; b.vel.z = 0; b.y = 0; b.vy = 0; }
    const vx = st.vx, vz = st.vz;
    const lead = Math.hypot(vx, vz) > 6 ? 0 : LEAD;
    b.target = { x: st.tx + vx * lead, z: st.tz + vz * lead };
    b.hopHeight = 0;
  }
  const catOn = dyn.cat.visible;
  if (catOn) {
    const jump = Math.hypot(catTx - catBody.pos.x, catTz - catBody.pos.z);
    if (snap || jump > 1.6) { catBody.pos.x = catTx; catBody.pos.z = catTz; catBody.vel.x = 0; catBody.vel.z = 0; }
    const vx = (catTx - catPrevTx) / frameDt, vz = (catTz - catPrevTz) / frameDt;
    const lead = Math.hypot(vx, vz) > 6 ? 0 : LEAD;
    catBody.target = { x: catTx + vx * lead, z: catTz + vz * lead };
  }
  catPrevTx = catTx; catPrevTz = catTz;
  if (snap) for (const a of allActors) if (a.body.target) {
    a.body.pos.x = a.body.target.x - a.vx * LEAD; a.body.pos.z = a.body.target.z - a.vz * LEAD;
    a.body.vel.x = 0; a.body.vel.z = 0;
  }
  world.bodies = [
    ...allActors.filter(a => a.placed && a.c.root.visible).map(a => a.body),
    ...students.map(st => st.body!),
    ...(catOn ? [catBody] : []),
  ];
  world.setStatics(buildStatics(t));
  const dt = 1 / 120;
  while (simTime < t - 1e-9) { const h = Math.min(dt, t - simTime); world.step(h); simTime += h; }
  const penNow = world.maxPenetration();
  if (penNow > worstPen) {
    worstPen = penNow;
    let label = "";
    for (let i = 0; i < world.bodies.length; i++)
      for (let j = i + 1; j < world.bodies.length; j++) {
        const a = world.bodies[i], b = world.bodies[j];
        const pen = a.radius + b.radius - Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z);
        if (Math.abs(pen - penNow) < 1e-6) label = `${a.id} vs ${b.id}`;
      }
    (window as any).__physWorst = { t, pen: penNow, label: label || "vs statis" };
  }
  (window as any).__physStats = { maxPenetration: worstPen, collisions: world.collisions, bodies: world.bodies.length, statics: world.statics.length, worst: (window as any).__physWorst };
  // posisi akhir murid + kucing dari kapsul fisika
  for (const st of students)
    st.c.root.position.set(st.body!.pos.x, st.body!.y + st.bob * 0.6, st.body!.pos.z);
  if (catOn) dyn.cat.position.set(catBody.pos.x,
    Math.abs(Math.sin(t * 9)) * (t < 63.2 ? 0.05 : 0.012), catBody.pos.z);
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
// ---------- pass GENGGAMAN: benda mengikuti tangan asli ----------
// Dipanggil SESUDAH pose+fisika, jadi tangan yang terlihat di
// frame adalah tangan yang memegang benda: permukaan benda pas
// di permukaan tangan, jari membungkus sisi depan, tidak ada
// offset tetap yang melayang/menembus saat badan bergeser.
function applyGrips(t: number) {
  const S = STARTS;
  const fwdOf = (ry: number): [number, number] => [Math.sin(ry), Math.cos(ry)];
  // nampan bendera: dua tangan di bawah tepi depan nampan
  {
    const st = studentByRole("nampan");
    const hl = handWorld(st.c, "L"), hr = handWorld(st.c, "R");
    const [fx, fz] = fwdOf(st.ry);
    dyn.tray.position.set((hl.x + hr.x) / 2 - fx * 0.18,
      (hl.y + hr.y) / 2 + 0.16 * st.scale + 0.05,
      (hl.z + hr.z) / 2 - fz * 0.18);
    dyn.tray.rotation.set(0, st.ry, Math.sin(t * 2.1 + st.phase) * 0.035);
  }
  // tas Arka: pembully menggenggam handle dua tangan, lalu meletakkan
  {
    const st = studentByRole("pembully");
    const bag = dyn.bullyBag;
    bag.visible = t >= S[11];
    if (bag.visible) {
      const hl = handWorld(st.c, "L"), hr = handWorld(st.c, "R");
      const [fx, fz] = fwdOf(st.ry);
      const hold: [number, number, number] = [(hl.x + hr.x) / 2 + fx * 0.1,
        (hl.y + hr.y) / 2 - 0.72, (hl.z + hr.z) / 2 + fz * 0.1];
      const rest: [number, number, number] = [28.15, 0.52, 2.35];
      const u = seg(t, 61.4, 61.95); // diletakkan, gravitasi menurunkannya
      bag.position.set(lerp(hold[0], rest[0], u),
        lerp(hold[1], rest[1], u) - Math.sin(u * Math.PI) * 0.06,
        lerp(hold[2], rest[2], u));
      bag.rotation.y = lerp(st.ry, 0.25, u);
    }
  }
  // foto ayah: dua tangan Arka di tepi bawah, lalu diletakkan di meja
  {
    const photo = dyn.photo;
    photo.visible = t >= 32.3;
    if (photo.visible) {
      const hl = handWorld(arka.c, "L"), hr = handWorld(arka.c, "R");
      const ry = arka.ryDisp ?? 0; const [fx, fz] = fwdOf(ry);
      const hold: [number, number, number] = [(hl.x + hr.x) / 2 + fx * 0.14,
        (hl.y + hr.y) / 2 + 0.66, (hl.z + hr.z) / 2 + fz * 0.14];
      const desk: [number, number, number] = [-0.1, 2.26, 3.12]; // alas foto pas di permukaan meja
      const u = seg(t, 37.5, 39.1);
      photo.position.set(lerp(hold[0], desk[0], u),
        lerp(hold[1], desk[1], u) + Math.sin(u * Math.PI) * 0.22,
        lerp(hold[2], desk[2], u));
      photo.rotation.set(-0.12 * u, ry * (1 - u), Math.sin(t * 2.2) * 0.02 * (1 - u));
    }
  }
  // buku Sinta di tangan kanan; penggaris Kepala di tangan kanan
  {
    const ry = sinta.ryDisp ?? 0; const [fx, fz] = fwdOf(ry);
    const h = handWorld(sinta.c, "R");
    dyn.bookSinta.visible = t >= 32.3 && t < 43.3;
    dyn.bookSinta.position.set(h.x + fx * 0.18, h.y + 0.34, h.z + fz * 0.18);
    dyn.bookSinta.rotation.set(-0.3, ry + 0.2, 0.1);
  }
  {
    const ry = kepala.ryDisp ?? 0; const [fx, fz] = fwdOf(ry);
    const h = handWorld(kepala.c, "R");
    dyn.rulerKepala.visible = t >= 32.3 && t < 43.3;
    const down = seg(t, S[7] + 0.6, S[7] + 1.8);
    dyn.rulerKepala.position.set(h.x + fx * 0.1, h.y + 0.28, h.z + fz * 0.1);
    dyn.rulerKepala.rotation.set(0, ry, lerp(0.12, 1.25, down));
  }
  // penyiram tanaman: handle di tangan kanan Sinta, miring saat menyiram
  {
    const can = dyn.waterCan;
    can.visible = t >= 56.9;
    if (can.visible) {
      const waterU = seg(t, S[11] + 0.2, S[11] + 0.9) * (1 - seg(t, S[12] - 1.1, S[12] - 0.3));
      const ry = sinta.ryDisp ?? 0; const [fx, fz] = fwdOf(ry);
      const h = handWorld(sinta.c, "R");
      const hold: [number, number, number] = [h.x + fx * 0.12, h.y - 0.72, h.z + fz * 0.12];
      const rest: [number, number, number] = [25.2, 0.42, 2.4];
      can.position.set(lerp(rest[0], hold[0], waterU), lerp(rest[1], hold[1], waterU),
        lerp(rest[2], hold[2], waterU));
      can.rotation.set(0, ry * waterU, -0.75 * waterU);
      const drops = can.userData.drops as THREE.Mesh[];
      drops.forEach((d, i) => {
        const pouring = waterU > 0.75;
        d.visible = pouring;
        if (!pouring) return;
        const u = (t * 1.6 + i * 0.13) % 1;
        // tetes jatuh dari ujung corong dengan gravitasi (makin cepat)
        d.position.set(can.position.x + 0.95 + u * 0.4,
          can.position.y - 0.15 - u * u * 1.25, can.position.z + Math.sin(i * 2.4) * 0.14);
      });
    }
  }
  // sapu tangan ayah: digenggam tangan kiri Arka; jatuh (gravitasi)
  // -> diambil -> terbang tertiup angin -> ditangkap Sinta ->
  // dikembalikan -> usap tangis (tangan naik, kain ikut ke wajah)
  {
    const ry = arka.ryDisp ?? 0; const [fx, fz] = fwdOf(ry);
    const h = handWorld(arka.c, "L");
    const held: [number, number, number] = [h.x + fx * 0.1, h.y - 0.34, h.z + fz * 0.1];
    let hp: [number, number, number] = [...held];
    let hRot = Math.sin(t * 3.1) * 0.12;
    const fallU = seg(t, 25.95, 26.75), pickU = seg(t, 27.85, 28.65);
    if (t >= 25.95 && t < 28.65) {
      const groundP: [number, number, number] = [-17.15, 0.3, 2.35]; // kain tergeletak di tanah
      const from: [number, number, number] = [-18.68, 2.0, 1.1];
      const u = pickU > 0 ? pickU : fallU;
      const a = pickU > 0 ? groundP : from, b = pickU > 0 ? held : groundP;
      const grav = pickU > 0 ? Math.sin(u * Math.PI) * 0.3 : -u * u * 0.35; // jatuh makin cepat
      hp = [lerp(a[0], b[0], u) + Math.sin(u * Math.PI * 2) * 0.2,
        lerp(a[1], b[1], u) + grav, lerp(a[2], b[2], u)];
      if (t >= 26.75 && t < 27.85) hp = [...groundP];
      hRot = u * 2.4;
    }
    const flyU = seg(t, 49.55, 50.85), returnU = seg(t, 52.45, 53.45);
    if (t >= 49.55 && t < 53.45) {
      const sh = handWorld(sinta.c, "R");
      const sintaHand: [number, number, number] = [sh.x, sh.y - 0.2, sh.z + 0.1];
      const arkaHand: [number, number, number] = [13.32, 2.1, 0.95];
      const u = returnU > 0 ? returnU : flyU;
      const a = returnU > 0 ? sintaHand : arkaHand, b = returnU > 0 ? arkaHand : sintaHand;
      hp = [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + Math.sin(u * Math.PI) * (returnU > 0 ? 0.35 : 1.15),
        lerp(a[2], b[2], u) + Math.sin(u * Math.PI * 1.5) * 0.3];
      hRot = u * 5.2;
    }
    hanky.position.set(hp[0], hp[1], hp[2]);
    hanky.rotation.set(-0.25, ry + 0.15, hRot);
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
const carryPose = P({ armL: [-0.85, 0.3, -1.1], armR: [-0.95, 0.3, -1.15], torso: [0.12, 0, 0.04], head: [0.18, 0, 0.06] });
const placePhotoPose = P({ armR: [-1.25, 0.25, -0.55], armL: [-0.8, 0.35, -1.35], torso: [0.22, -0.08, 0.03], head: [0.26, 0, 0.05] });
const pushDoorPose = P({ armR: [-1.35, 0.2, -0.25], armL: [-0.6, 0.3, -0.9], torso: [0.14, -0.1, 0], head: [0.08, 0, 0.05] });
const chairPose = P({ armL: [-1.05, 0.3, -0.6], armR: [-1.05, 0.3, -0.6], torso: [0.26, 0.06, 0], head: [0.2, 0, 0.04] });
const shockPose = P({ armL: [-1.85, 0.55, -1.5], armR: [-1.85, 0.55, -1.5], torso: [-0.12, 0, 0], head: [-0.16, 0, 0] });
const supportPose = P({ armR: [-1.15, 0.35, -0.55], armL: [-0.7, 0.3, -1.15], torso: [0.12, 0.1, 0.06], head: [0.14, 0.1, 0.12] });
const pickPose = P({ armL: [-1.5, 0.3, -0.5], armR: [-0.7, 0.3, -0.9], torso: [0.62, 0, 0.05], head: [0.4, 0, 0.05], legL: [-0.25, 0.35], legR: [0.2, 0.15] });
const catchPose = P({ armR: [-2.15, 0.35, -0.85], armL: [-0.9, 0.3, -1.0], torso: [-0.08, -0.08, 0], head: [-0.24, 0, 0] });
const returnPose = P({ armR: [-1.3, 0.3, -0.45], armL: [-0.85, 0.3, -1.1], torso: [0.16, 0.08, 0.05], head: [0.16, 0.08, 0.12] });
const waterPose = P({ armR: [-1.15, 0.3, -0.65], armL: [-0.55, 0.3, -0.95], torso: [0.2, -0.06, 0.04], head: [0.24, 0, 0.06] });
const wavePose = P({ armR: [-2.5, 0.45, -1.9], armL: [-0.8, 0.35, -1.2], torso: [0.02, -0.05, 0], head: [-0.05, 0, 0.08] });
const mediatorPose = P({ armR: [-2.75, 0.35, -0.35], armL: [-1.05, 0.75, -0.55], torso: [-0.06, -0.14, 0], head: [-0.1, -0.18, 0], legL: [-0.3, 0.3], legR: [0.3, 0.12] });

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
  { t: STARTS[8], pos: { arka: [14, 0.2], sinta: [11.3, -0.1], kepala: [16.7, -0.1] } },
  { t: STARTS[11], pos: { arka: [29, 0.7], sinta: [26.3, 0.4], kepala: [31.7, 0.4] } },
];
// Posisi = basis latar + offset AKSI nyata per beat (mendekat, melangkah
// maju, masuk pintu membawa foto, menggeser kursi, berlari menyusul,
// menangkap sapu tangan, menyiram pot). Pindah latar = cut on action /
// J-cut / match cut, bukan jalan kaki monoton; aksi sudah berjalan
// hidup di shot pertama tempat baru.
function setPos(t: number, k: string): [number, number] {
  let i = 0; while (i < SETS.length - 1 && t >= SETS[i + 1].t) i++;
  const [bx, bz] = SETS[i].pos[k];
  let x = bx, z = bz;
  if (k === "arka") {
    if (i === 0) {
      z += seg(t, 20.5, 21.3) * 0.85;
      x += seg(t, 26.6, 27.6) * 0.55 - seg(t, 28.8, 29.8) * 0.55;
      z += seg(t, 26.6, 27.6) * 0.35 - seg(t, 28.8, 29.8) * 0.2;
    } else if (i === 1) {
      const u = seg(t, STARTS[6], 34.9);
      x = lerp(-6.8, bx, u); z = lerp(-4.2, bz, u);
      x -= seg(t, 37.4, 38.2) * 0.3;
      z += seg(t, 37.4, 38.2) * 1.15 - seg(t, 39.6, 40.4) * 0.75;
    } else if (i === 2) {
      z += seg(t, 48.4, 49.2) * 0.4;
      x -= seg(t, 49.5, 50.2) * 0.35 - seg(t, 52.6, 53.4) * 0.2;
    } else {
      z += seg(t, 62.85, 63.7) * 0.45;
    }
  } else if (k === "sinta") {
    if (i === 0) {
      x += seg(t, 10.1, 11.6) * 1.05 - seg(t, 14.2, 15.2) * 0.45 + seg(t, 20.5, 21.5) * 0.35;
      z += seg(t, 10.1, 11.6) * 0.35;
    } else if (i === 1) {
      if (t < 34.6) { const u = seg(t, STARTS[6], 34.6); x = lerp(-6.1, -4.9, u); z = lerp(-4.7, -1.4, u); }
      else { const u = seg(t, 34.6, 36.4); x = lerp(-4.9, bx, u); z = lerp(-1.4, bz, u); }
    } else if (i === 2) {
      x += seg(t, 49.9, 50.7) * 0.55 + seg(t, 52.2, 53.0) * 0.45 - seg(t, 54.0, 55.0) * 0.5;
      z += seg(t, 49.9, 50.7) * 0.3;
    } else {
      z += seg(t, 57.7, 58.6) * 0.7 - seg(t, 61.8, 62.8) * 0.4;
    }
  } else {
    if (i === 0) {
      x -= seg(t, 15.1, 16.0) * 0.95 - seg(t, 19.8, 20.8) * 0.55;
      z += seg(t, 15.1, 16.0) * 0.5;
    } else if (i === 1) {
      x += seg(t, 37.4, 38.4) * 0.5;
      z -= seg(t, 37.4, 38.4) * 0.3;
    } else if (i === 2) {
      const u = seg(t, STARTS[8], 44.9);
      x = lerp(21.5, bx - 0.4, u); z = lerp(1.6, bz + 0.7, u);
      x += seg(t, 44.9, 45.6) * 0.55;              // melangkah ke tengah, menghadang pembully
      x -= seg(t, 46.0, 46.9) * 1.15;              // berbalik membela Arka, membungkuk minta maaf
      z += seg(t, 46.0, 46.9) * 0.25;
    } else {
      z += seg(t, 57.7, 58.6) * 0.4;
    }
  }
  return [x, z];
}
function moving(_t: number): boolean { return false; } // cut on action
const WALK_DUR = 3.8;

// Shot variasi: insert / reaction / wide / J-cut burung / kucing /
// matahari pagi. Potong keras (cut) 1,1-1,9 dtk, pembicara tetap
// dari depan di shot dialog utama.
function shotOverride(t: number): [[number, number, number], [number, number, number]] | null {
  const bp = birdPos(t), cp = catPos(t);
  const shots: [number, number, [number, number, number], [number, number, number]][] = [
    [4.62, 5.80, [-17.5, 5.2, 10.5], [-20.5, 13.5, -16]],       // matahari pagi + atap sekolah
    [7.55, 8.75, [-23.9, 3.3, 4.6], [-23.9, 2.1, -2.9]],        // pemimpin aba-aba + murid hormat
    [8.8, 10.0, [-12.6, 5.4, 7.4], [-12.8, 7.9, -4.6]],         // bendera naik + petugas pengibar
    [11.9, 13.3, [-18.8, 3.4, 7.8], [-18.8, 2.2, 0.4]],         // berdua full body
    [16.85, 18.05, [-14.7, 3.4, 4.2], [-14.7, 2.6, -0.9]],      // pembully tertawa menunjuk (close)
    [18.05, 19.25, [-18.2, 3.55, 4.7], [-18.1, 3.0, 0.4]],      // REACTION CUT wajah Arka menahan tangis
    [19.25, 20.35, [-20.1, 3.5, 5.2], [-20.1, 2.6, 0]],         // reaction Sinta kaget
    [22.4, 23.6, [-18.4, 2.9, 5.6], [-18.5, 2.2, 1.2]],         // insert sapu tangan digenggam
    [26.1, 27.7, [-17.3, 1.9, 6.8], [-17.3, 1.15, 1.6]],        // sapu tangan jatuh, Arka menunduk
    [27.7, 29.0, [-18, 4.6, 11.5], [-18, 2.2, -2]],             // wide barisan tertawa
    [29.0, 30.05, [-20, 3.5, 5.4], [-20, 2.6, 0.2]],            // reaction Sinta sedih
    [30.85, 32.3, [bp[0] - 0.8, bp[1] - 1.6, bp[2] + 9.2], bp],  // burung disorot, J-cut ke kelas
    [32.34, 33.95, [-0.6, 4.8, 13.6], [-2.6, 2.3, -2]],         // wide kelas, pintu dibuka-ditutup
    [35.5, 36.8, [-0.7, 3.1, 5.4], [-0.6, 2.3, 0.6]],           // insert foto ayah dibawa
    [39.3, 40.6, [0.2, 3.2, 7.6], [-0.1, 2.2, 3.0]],            // foto diletakkan di meja
    [40.6, 41.7, [-1.6, 7.4, 4.5], [-1.6, 8.6, -6.4]],          // insert jam dinding kelas
    [42.75, 44.9, [14, 5.2, 14.5], [14.8, 2.2, -1]],            // J-cut jalan: gerobak, sepeda, penengah berlari masuk
    [44.9, 46.25, [16.2, 3.8, 8.6], [16.4, 2.5, -0.6]],         // penengah besar tangan terangkat menghentikan pembully
    [46.3, 47.4, [14, 3.5, 5.6], [14, 2.7, 0.2]],               // reaction Arka dibela penengah
    [47.4, 48.35, [19.0, 3.4, 3.4], [19.0, 2.5, -1.9]],        // reaction pembully malu menunduk mundur
    [49.55, 50.85, [hanky.position.x, 3.2, 6.4], [hanky.position.x, hanky.position.y, hanky.position.z]], // sapu tangan terbang
    [50.85, 51.95, [11.9, 3.5, 5.6], [11.85, 2.6, 0.3]],        // Sinta menangkap
    [54.1, 55.75, [13.8, 3.55, 4.9], [13.9, 3.0, 0.5]],         // tangis pecah close
    [56.0, 57.65, [bp[0] - 0.8, bp[1] - 1.6, bp[2] + 9.2], bp],  // burung ke teras, J-cut pintu
    [59.4, 60.75, [27.8, 3.8, 8.8], [27.6, 2.1, -0.6]],         // saksi hormat + pembully menyerahkan tas
    [60.75, 62.05, [cp[0] + 2.6, 2.2, cp[2] + 5.2], [cp[0] - 0.4, 1.1, cp[2]]], // kucing menggesek kaki Arka
    [62.9, 66.55, [29, 4.6, 13.4], [29, 3.0, -1.4]],            // wide papan MENANGIS = BERANI
  ];
  for (const [a, b, p, l] of shots) if (t >= a && t < b) return [p, l];
  return null;
}

function update(t: number) {
  const idx = Math.max(0, STARTS.findIndex((s, i) => t >= s && (i === STARTS.length - 1 || t < STARTS[i + 1])));
  const speaker = SPEAKER[idx];
  applyProps(t, idx);
  const acts: Record<string, Actor> = { arka, sinta, kepala };
  for (const k of Object.keys(acts)) {
    const a = acts[k];
    a.boost = 0; // properti sejajar tangan, sorot lewat kamera
    const [x, z] = setPos(t, k);
    const [nx, nz] = setPos(Math.min(74.9, t + 0.15), k);
    const speed = Math.hypot(nx - x, nz - z) / 0.15;
    a.vx = (nx - x) / 0.15; a.vz = (nz - z) / 0.15;
    const walk = speed > 0.32; // berpindah = jalan manusia, bukan diseret
    const other = k === "kepala" ? "arka" : k === "arka" ? "sinta" : "arka";
    const [ox, oz] = setPos(t, other);
    const ryFace = faceTo(x, z, ox, oz);
    let ry = walk
      ? Math.max(-1.35, Math.min(1.35, faceTo(x, z, nx, nz)))
      : ryFace * (k === speaker ? 0.18 : 0.3);
    if (idx <= 1) ry = k === "arka" ? 0.04 : k === "sinta" ? 0.35 : -0.35; // hook dari depan
    if (k === "arka" && idx === 13) ry = 0.04;               // CTA ke kamera
    // pose kunci berganti tiap beat aksi (2-3 dtk), bukan diam berdiri
    let pose = clutchPose;
    if (k === "arka") {
      if (idx <= 1) pose = salutePose;
      else if (idx === 2) pose = t < 12.6 ? clutchPose : askSoftPose;
      else if (idx === 3) pose = clutchPose;
      else if (idx === 4) pose = bravePose;
      else if (idx === 5) pose = t >= 26.6 && t < 28.7 ? pickPose : clutchPose;
      else if (idx === 6) pose = carryPose;
      else if (idx === 7) pose = t < 39.3 ? placePhotoPose : bravePose;
      else if (idx === 8) pose = clutchPose;
      else if (idx === 9) pose = t < 49.5 ? askSoftPose : catchPose;
      else if (idx === 10) pose = cryPose;
      else if (idx === 11) pose = t < 59.6 ? cryPose : honorPose;
      else if (idx === 12) pose = honorPose;
      else pose = t < 71.5 ? ctaPose : wavePose;
    }
    if (k === "sinta") {
      if (idx <= 1) pose = honorPose;
      else if (idx === 2) pose = supportPose;
      else if (idx === 3) pose = shockPose;
      else if (idx === 4) pose = supportPose;
      else if (idx === 5) pose = softenPose;
      else if (idx === 6) pose = t < 34.6 ? pushDoorPose : chairPose;
      else if (idx === 7) pose = softenPose;
      else if (idx === 8) pose = shockPose;
      else if (idx === 9) pose = t < 49.9 ? softenPose : catchPose;
      else if (idx === 10) pose = t < 53.6 ? returnPose : softenPose;
      else if (idx === 11) pose = waterPose;
      else if (idx === 12) pose = honorPose;
      else pose = wavePose;
    }
    if (k === "kepala") {
      if (idx <= 2) pose = sternPose;
      else if (idx === 3) pose = pointPose;
      else if (idx === 4) pose = t < 22.2 ? sternPose : shockPose;
      else if (idx === 5) pose = t < 28.2 ? shockPose : softenPose;
      else if (idx === 6) pose = sternPose;
      else if (idx === 7) pose = t < 39.6 ? sternPose : softenPose;
      else if (idx === 8) pose = t < 46.0 ? mediatorPose : bowPose;
      else if (idx === 9 || idx === 10) pose = softenPose;
      else if (idx === 11) pose = t < 58.6 ? pointPose : honorPose;
      else if (idx === 12) pose = honorPose;
      else pose = wavePose;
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
    if (walk) placeWalk(a, x, z, ry,
      (k === "arka" && idx === 6) || (k === "sinta" && idx === 11) ? "hold" : "swing");
    else place(a, x, z, ry, pose);
  }
  applyPhysics(t);
  applyGrips(t); // benda pas di tangan asli sesudah pose+fisika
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
    const setChange = idx === 6 || idx === 8 || idx === 11; // cut on action antar latar
    if (idx > 1 && !setChange) { const [pp, pl] = closeOf(SPEAKER[idx - 1], S[idx] - 0.01, idx - 1); fromP = pp; fromL = pl; }
    if (setChange) { fromP = curP; fromL = curL; }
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
  const shot = shotOverride(t);
  if (shot) { camP = shot[0]; camL = shot[1]; }
  camera.position.set(camP[0], camP[1], camP[2]);
  camera.lookAt(camL[0], camL[1], camL[2]);
  (window as any).focusPoint = shot ? camL : [spx, 2.3, spz];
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
