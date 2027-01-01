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

/* ANAK MISKIN INI DIUSIR DARI KURSI DEPAN!
 * Genre: baper sedih + plot twist berlapis (SOUL: emosi ditahan,
 * mata berkaca, tangis pecah hanya puncak, bukti dibaca terbalik:
 * kursi ayah pembangun balai, undangan kehormatan, pembully anak
 * pengawal yang dibantu ayah Bimo, wasiat disimpan Bu Haji,
 * Pak RT saksi wasiat). MISKIN=DILARANG DUDUK -> TETAP BERHAK.
 * 5 tempat gaya pindah bervariasi: balai pesta (hook ejekan) ->
 * warteg duduk makan (match cut undangan) -> jalan naik sepeda
 * (tracking+drone) -> dapur masak (cut on action sendok sayur)
 * -> teras duduk nonton (J-cut TV, kucing, senja sebentar, burung)
 * -> balai lagi (insert surat wasiat, pembully menebus memasang
 * bantal kursi + menunduk sebelum hormat, Bimo duduk kursi depan).
 * Tokoh BARU: Bimo H038/B211 batik, Bu Haji Rina sanggul rapi
 * H014/B263 batik, Pak RT Darma tokoh besar H047/B318 batik jas.
 * Latar katalog beragam beda semua; pengawal seragam polos sama.
 * Fisika anti-tembus semua kapsul+collider, grip dari tangan asli,
 * jalan manusia, livingMotion+blendPoseOvershoot, latar putih
 * lembut tidak silau, watermark DUNIA BLOXE. */

const W = 720, H = 1280, DUR = 75;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setSize(720, 1280); renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
const MAX_ANISO = renderer.capabilities.getMaxAnisotropy();
const scene = new THREE.Scene();
scene.background = new THREE.Color("#e9eff3");
scene.fog = new THREE.Fog("#e9eff3", 120, 280);
scene.add(new THREE.HemisphereLight("#f4f7f9", "#c9d4dc", 1.2));
const sun = new THREE.DirectionalLight("#fff6e8", 1.3); sun.position.set(-18, 24, 16); scene.add(sun);
const camera = new THREE.PerspectiveCamera(64, 9 / 16, 0.1, 340);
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

// dialog persis + timing audio final (5 suara generik berbeda)
const LINES: [string, string][] = [
  ["Narator", "Di dunia ini, anak miskin dilarang duduk di kursi depan."],
  ["Pembully", "Kursi depan bukan untuk anak miskin!"],
  ["Bimo", "Aku cuma mau duduk di kursi ayahku."],
  ["Bu Haji Rina", "Undanganmu itu undangan kehormatan, Bimo."],
  ["Pak RT Darma", "Siapa yang berani mengusir pewaris balai ini?"],
  ["Bimo", "Ayahku membangun balai ini untuk semua orang."],
  ["Narator", "Pembully itu anak pengawal yang dulu dibantu ayahnya."],
  ["Bu Haji Rina", "Ini surat wasiat ayahmu, kursi depan untukmu."],
  ["Pembully", "Maafkan aku, Bimo, ayahmu menyelamatkan keluargaku."],
  ["Pak RT Darma", "Hormat untuk Bimo, pewaris balai kampung kita!"],
  ["Bimo", "Sekarang aku boleh duduk bersama kalian?"],
  ["Bu Haji Rina", "Boleh, Nak, kursi ini memang milikmu."],
  ["Narator", "Miskin bukan hina, kebaikan ayah kembali ke anaknya."],
  ["Bimo", "Kalau kalian suka animasi seperti ini, jangan lupa like, comment, dan share ya. Terima kasih."],
];
const STARTS = [0.3, 6.319, 10.851, 15.536, 20.532, 25.421, 30.595, 35.858, 41.077, 47.557, 52.642, 57.372, 62.101, 67.72];
const DURS = [4.365, 2.879, 3.031, 3.342, 3.236, 3.52, 3.609, 3.565, 4.827, 3.431, 3.076, 3.076, 3.965, 6.48];
const SPEAKER = ["bimo", "bully", "bimo", "rina", "darma", "bimo", "bimo", "rina", "bully", "darma", "bimo", "rina", "bimo", "bimo"];
const TALKING = [false, true, true, true, true, true, false, true, true, true, true, true, false, true];
const BIG = ["MISKIN = DILARANG DUDUK", "BUKAN UNTUK ANAK MISKIN!", "KURSI AYAHKU", "UNDANGAN KEHORMATAN", "PEWARIS BALAI INI?", "UNTUK SEMUA ORANG", "ANAK PENGAWAL ITU", "SURAT WASIAT AYAHMU", "MAAFKAN AKU, BIMO", "HORMAT UNTUK BIMO!", "BOLEH DUDUK BERSAMA?", "KURSI INI MILIKMU", "MISKIN = TETAP BERHAK", "LIKE, COMMENT, SHARE!"];
const EMO: Record<string, Emotion2>[] = [
  { bimo: "nervous", rina: "sad", darma: "strict", bully: "smug" },
  { bimo: "nervous", rina: "surprise", darma: "strict", bully: "laugh" },
  { bimo: "grief", rina: "sad", darma: "sad", bully: "smug" },
  { bimo: "surprise", rina: "happy", darma: "happy", bully: "smug" },
  { bimo: "surprise", rina: "happy", darma: "determined", bully: "surprise" },
  { bimo: "determined", rina: "sad", darma: "sad", bully: "sad" },
  { bimo: "sad", rina: "sad", darma: "sad", bully: "grief" },
  { bimo: "surprise", rina: "determined", darma: "determined", bully: "sad" },
  { bimo: "cry", rina: "sad", darma: "sad", bully: "grief" },
  { bimo: "cry", rina: "happy", darma: "determined", bully: "sad" },
  { bimo: "sad", rina: "happy", darma: "happy", bully: "happy" },
  { bimo: "happy", rina: "happy", darma: "happy", bully: "happy" },
  { bimo: "happy", rina: "happy", darma: "happy", bully: "happy" },
  { bimo: "happy", rina: "happy", darma: "happy", bully: "happy" },
];

// ---------- collider registry anti-tembus ----------
const statics: StaticCollider[] = [];
const boxC = (cx: number, cz: number, w: number, d: number, top?: number) =>
  statics.push({ kind: "box", minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, top });
const circC = (x: number, z: number, radius: number, top?: number) =>
  statics.push({ kind: "circle", x, z, radius, top });

// ---------- dunia dasar ----------
const ground = new THREE.Mesh(new THREE.PlaneGeometry(320, 280), mat("#a4c294", 0.95));
ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.06, 0); scene.add(ground);
flatBox(240, 0.04, 5.5, "#8b939c", 0, 0.0, 8.5);
for (let x = -110; x < 115; x += 5) flatBox(1.6, 0.02, 0.2, "#ffd23a", x, 0.03, 8.5);
flatBox(240, 0.05, 1.9, "#d5cdbb", 0, 0.02, 5.3);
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
hill(-70, -95, 32, 32, "#8fbc8a"); hill(72, -98, 34, 36, "#84b184"); hill(0, -140, 52, 58, "#a8bfd4", true);
function tree(s: number) {
  const g = new THREE.Group(); put(g, box(0.46, 2.8, 0.46, "#6b4a33"), 0, 1.4, 0);
  const gr = ["#4f8f3a", "#5da443", "#3f7c33"];
  for (let i = 0; i < 15; i++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 0), mat(gr[i % 3], 0.9));
    put(g, m, Math.sin(i * 2.4) * 1.35 * ((i % 4) / 3), 3.0 + (i % 5) * 0.45, Math.cos(i * 2.4) * ((i % 3) / 2));
  }
  g.scale.setScalar(s); return g;
}
for (const [x, z, s] of [[-42, -3.4, 1.2], [-24, -3.2, 1.05], [-8, -3.4, 1.1], [8, -3.2, 1.15], [24, -3.4, 1.1], [42, -2, 1.25]] as const) {
  put(scene, tree(s), x, 0, z); circC(x, z, 0.42 * s);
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
  boxC(x, z, w, 8, h);
}
function potFlowers(x: number, z: number) {
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.46, 0.95, 14), mat("#b3262e", 0.8));
  put(scene, pot, x, 0.48, z); circC(x, z, 0.62, 1.0);
  for (let i = 0; i < 5; i++) {
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mat(["#e86a9a", "#f2c14e", "#d94f30"][i % 3], 0.8));
    put(scene, fl, x - 0.4 + i * 0.2, 1.25 + (i % 2) * 0.18, z);
  }
}
function mejaKayu(x: number, z: number, w = 2.7, d = 1.35, h = 1.42) {
  put(scene, box(w, 0.16, d, "#8a5a2b"), x, h, z); boxC(x, z, w, d, h + 0.1);
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    put(scene, box(0.15, h, 0.15, "#6b4a33"), x + sx * (w / 2 - 0.18), h / 2, z + sz * (d / 2 - 0.18));
}
function kursi(x: number, z: number, color = "#5e94ae", ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  put(g, box(1.25, 0.15, 1.15, color), 0, 0.95, 0);
  put(g, box(1.25, 1.5, 0.13, "#4a7a94"), 0, 1.75, -0.57);
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    put(g, box(0.13, 0.95, 0.13, "#6b4a33"), sx * 0.52, 0.48, sz * 0.46);
  circC(x, z - 1.05, 0.12, 1.05); return g;
}
const dyn: Record<string, THREE.Group> = {};
const dynParts: Record<string, THREE.Object3D> = {};

// ---------- latar belakang cast katalog beragam ----------
interface Bg {
  c: Character; rig: ExpressionRig; hairGroup: THREE.Group;
  x: number; z: number; phase: number; scale: number; seed: number;
  lastEmo: Emotion2 | ""; role: string; skin: string; body?: Body;
  tx: number; tz: number; bob: number; prevTx?: number; prevTz?: number;
  walk: WalkState; ry: number; vx: number; vz: number;
}
const bgs: Bg[] = [];
const BG_HAIR = ["H003","H009","H019","H031","H044","H052","H063","H071","H082","H093","H104","H115","H126","H137","H148","H159","H170","H181","H192","H007","H023","H036","H058","H079","H098","H121","H144","H167","H188","H013"];
const BG_SKIN = ["#f6c39a","#e8a878","#c97e52","#a8663c","#f2b98c","#d99a68","#8a5636","#f8d0ac","#e0a070","#b87a4e","#f0bc90","#cc8a5a","#9c6a42","#f4c8a2","#dda276","#c08254","#eab088","#a87048","#f6cdaa","#d29462","#b47c50","#e6ac7e","#e2a87c","#c48a5e","#f0c49c","#b07a52","#daa06e","#9a6c46","#f4caa6","#ca9064"];
const BG_OUTFIT = ["B112","B128","B145","B167","B189","B204","B226","B241","B259","B274","B291","B306","B322","B339","B351","B368","B382","B397","B121","B153","B176","B198","B218","B236","B252","B285","B313","B331","B359","B374"];
const sBase = (): Pose => ({ armL: [0, 0.08, -0.05], armR: [0, 0.08, -0.05], legL: [0, 0], legR: [0, 0], torso: [0, 0, 0], head: [0, 0, 0], hipY: 1.5 });
const sP = (p: Partial<Pose>): Pose => ({ ...sBase(), ...p });
function bg(x: number, z: number, role: string, female?: boolean, outfitCode?: string, scaleMul = 1) {
  const i = bgs.length;
  const fem = female ?? (i % 2 === 1);
  const style = hairStyleByCode(BG_HAIR[i % BG_HAIR.length]);
  const hairGroup = new THREE.Group();
  const c = new Character(fem ? "girl" : "ours", {
    skin: BG_SKIN[i % BG_SKIN.length], shirt: "#e9e4d8", pants: "#3a3f4a", brow: style.brow,
    hair: (h) => { buildHairStyle(hairGroup, style); h.add(hairGroup); },
  });
  applyOutfit(c, outfitByCode(outfitCode ?? BG_OUTFIT[i % BG_OUTFIT.length]));
  const scale = (0.86 + ((i * 37) % 13) * 0.014) * scaleMul;
  c.root.scale.setScalar(scale); c.root.position.set(x, 0, z); scene.add(c.root);
  const rig = new ExpressionRig(201 + i * 7); rig.attach(c.head);
  const st: Bg = { c, rig, hairGroup, x, z, phase: i * 0.83, scale, seed: 4.1 + i * 1.37,
    lastEmo: "", role, skin: BG_SKIN[i % BG_SKIN.length], tx: x, tz: z, bob: 0,
    walk: newWalkState(i * 0.37), ry: 0, vx: 0, vz: 0 };
  bgs.push(st); return st;
}
const stuSalute = sP({ armR: [-2.55, 0.25, -2.35], armL: [0.05, 0.1, -0.1], torso: [-0.03, 0, 0], head: [-0.06, 0, 0] });
const stuLaugh = sP({ armR: [-1.45, 0.2, -0.25], armL: [-0.85, 0.55, -0.9], torso: [0.16, -0.1, 0.06], head: [-0.2, 0, 0.12] });
const stuShock = sP({ armL: [-1.9, 0.7, -0.7], armR: [-1.9, 0.7, -0.7], torso: [-0.1, 0, 0], head: [-0.14, 0, 0] });
const stuIdle = sP({ armL: [-0.3, 0.2, -0.6], armR: [-0.3, 0.2, -0.6], torso: [0.05, 0, 0.03], head: [0.06, 0, 0.05] });
const stuMock = sP({ armR: [-1.55, 0.25, -0.2], armL: [0.2, 0.95, -1.25], torso: [0.1, -0.18, 0.1], head: [-0.12, -0.2, 0.18] });
const stuMockCry = sP({ armL: [-1.95, 0.4, -1.9], armR: [-1.95, 0.4, -1.9], torso: [0.18, 0, 0.08], head: [0.22, 0, 0.14] });
const stuShame = sP({ armL: [-0.65, 0.3, -1.05], armR: [-0.65, 0.3, -1.05], torso: [0.3, 0, 0.04], head: [0.34, 0, 0.06] });
const stuPresent = sP({ armL: [-1.25, 0.35, -0.45], armR: [-1.25, 0.35, -0.45], torso: [0.44, 0, 0.03], head: [0.4, 0, 0.05] });
const stuClap = sP({ armL: [-1.15, 0.15, -0.5], armR: [-1.15, 0.15, -0.5], torso: [0.04, 0, 0.03], head: [-0.05, 0, 0.04] });
const stuSit = sP({ armL: [-0.75, 0.25, -0.75], armR: [-0.75, 0.25, -0.75], legL: [-1.3, 1.3], legR: [-1.3, 1.3], torso: [0.08, 0, 0.02], head: [0.05, 0, 0.03], hipY: 0.95 });
const stuEat = sP({ armL: [-0.8, 0.3, -0.7], armR: [-1.5, 0.2, -2.1], legL: [-1.3, 1.3], legR: [-1.3, 1.3], torso: [0.14, 0, 0.02], head: [0.16, 0, 0.03], hipY: 0.95 });
const stuGuard = sP({ armL: [0.12, 0.85, -1.1], armR: [-1.35, 0.3, -0.25], torso: [0.04, -0.1, 0], head: [0.05, -0.12, 0] });
const stuTray = sP({ armL: [-1.05, 0.35, -0.55], armR: [-1.05, 0.35, -0.55], torso: [0.06, 0, 0.03], head: [0.08, 0, 0.05] });
const stuLift = sP({ armL: [-2.45, 0.45, -0.6], armR: [-2.45, 0.45, -0.6], torso: [-0.08, 0, 0], head: [-0.2, 0, 0] });

// ---------- matahari senja sebentar + burung + kucing ----------
{
  const sunG = new THREE.Group(); sunG.position.set(25.5, 13.8, -18); sunG.scale.setScalar(0.9); scene.add(sunG); dyn.sun = sunG;
  const halo = new THREE.Mesh(new THREE.CircleGeometry(4.6, 36),
    new THREE.MeshBasicMaterial({ color: "#ffe3b3", transparent: true, opacity: 0.32, toneMapped: false }));
  sunG.add(halo);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(2.5, 36),
    new THREE.MeshBasicMaterial({ color: "#ffd98a", toneMapped: false }));
  disc.position.z = 0.05; sunG.add(disc);
  const rays = new THREE.Group(); sunG.add(rays); dyn.sunRays = rays;
  for (let i = 0; i < 8; i++) {
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.6),
      new THREE.MeshBasicMaterial({ color: "#ffe9b0", transparent: true, opacity: 0.5, toneMapped: false, side: THREE.DoubleSide }));
    const a = (i / 8) * Math.PI * 2;
    ray.position.set(Math.cos(a) * 3.9, Math.sin(a) * 3.9, 0.02); ray.rotation.z = a + Math.PI / 2;
    rays.add(ray);
  }
  sunG.visible = false;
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
dyn.bird = makeBird("#e86a2a", "#c94f1e", 1.35);
dyn.bird2 = makeBird("#17a398", "#128276", 1.1);
dyn.bird3 = makeBird("#8a5fc0", "#6a2fb8", 0.95);
function birdPos(t: number): [number, number, number] {
  const u = seg(t, 29.2, 31.1); // dapur -> teras J-cut, tokoh mendongak
  return [lerp(9, 33.5, u), 9.0 + Math.sin(u * Math.PI) * 2.1, lerp(-5.5, -7.0, u)];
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
  for (let i = 0; i < 3; i++) put(tail, box(0.34, 0.13, 0.13, i === 2 ? cream : orange), -0.16 - i * 0.26, 0.1 + i * 0.2, 0);
  cat.visible = false;
}
function catPos(t: number): [number, number, number] {
  if (t < 33.4) { const u = seg(t, 31.9, 33.4); return [lerp(38.5, 31.0, u), 0, lerp(3.4, 2.3, u)]; }
  const u = seg(t, 33.4, 34.6); return [lerp(31.0, 30.2, u), 0, lerp(2.3, 1.9, u)];
}

// ---------- tempat 1: balai pesta kampung (x=-32) ----------
const BALAI = -32, WARTEG = -16, JALAN = 0, DAPUR = 16, TERAS = 32;
{
  flatBox(23, 0.06, 15, "#e8dcc4", BALAI, 0.03, -0.6);
  flatBox(15, 0.07, 9, "#f0e6d2", BALAI, 0.04, 0.6);
  building(BALAI, -13.5, 21, 13, "#e6ecef", "#b3262e", "BALAI KAMPUNG", "#2563d8");
  building(BALAI - 16, -11, 9, 10, "#e0e8eb", "#2563d8");
  building(BALAI + 16, -11, 9, 10, "#eadfc9", "#1e9e5a");
  // tenda pesta: tiang + kain segitiga warna-warni + bunting
  for (const sx of [-8.5, 8.5]) for (const sz of [-4.6, 3.8]) {
    put(scene, box(0.22, 6.4, 0.22, "#6b4a33"), BALAI + sx, 3.2, sz); circC(BALAI + sx, sz, 0.2);
  }
  for (const sd of [-1, 1]) {
    const rf = put(scene, box(9.6, 0.18, 9.4, sd < 0 ? "#d8232a" : "#f2efe6"), BALAI + sd * 4.4, 7.0, -0.4);
    rf.rotation.z = -sd * 0.22;
  }
  for (let i = 0; i < 12; i++) {
    const flag = put(scene, box(0.55, 0.7, 0.05, ["#e86a9a", "#f2c14e", "#17a398", "#2563d8"][i % 4]),
      BALAI - 7.7 + i * 1.4, 5.9 - Math.sin(i / 11 * Math.PI) * 0.5, 3.85);
    flag.rotation.z = Math.sin(i * 2.1) * 0.18;
  }
  // panggung rendah + KURSI DEPAN emas ayah Bimo (benda simbolik)
  put(scene, box(7, 0.5, 3.0, "#8a5a2b"), BALAI, 0.25, -3.4); boxC(BALAI, -3.4, 7, 3.0, 0.2);
  const chairG = new THREE.Group(); chairG.position.set(BALAI, 0.5, -1.9); scene.add(chairG); dyn.frontChair = chairG;
  put(chairG, box(1.5, 0.18, 1.35, "#c9a227"), 0, 0.62, 0);
  put(chairG, box(1.5, 2.1, 0.16, "#a8821c"), 0, 1.65, -0.68);
  put(chairG, box(1.1, 0.8, 0.1, "#f2d06b"), 0, 2.0, -0.58);
  for (const sx of [-1, 1]) {
    put(chairG, box(0.16, 0.62, 0.16, "#6b4a33"), sx * 0.62, 0.31, 0.55);
    put(chairG, box(0.16, 0.62, 0.16, "#6b4a33"), sx * 0.62, 0.31, -0.55);
    put(chairG, box(0.16, 0.14, 1.2, "#c9a227"), sx * 0.78, 1.18, 0); // sandaran tangan
    put(chairG, box(0.16, 0.55, 0.16, "#a8821c"), sx * 0.78, 0.9, 0.5);
  }
  circC(BALAI, -2.62, 0.28, 1.6);
  // kursi tamu berjejer + meja hidangan + piring/gelas/kue
  for (const dx of [-6.4, -4.4, 4.4, 6.4]) { kursi(BALAI + dx, -1.2, "#7fb069"); kursi(BALAI + dx, 1.4, "#5e94ae"); }
  mejaKayu(BALAI - 7.6, 2.6, 3.2, 1.5); mejaKayu(BALAI + 7.6, 2.6, 3.2, 1.5);
  for (const mx of [BALAI - 7.6, BALAI + 7.6]) for (let i = 0; i < 4; i++) {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.09, 14), mat("#ffffff", 0.5));
    put(scene, plate, mx - 1.1 + i * 0.72, 1.56, 2.6 + (i % 2) * 0.4 - 0.2);
    put(scene, box(0.3, 0.42, 0.3, ["#e86a9a", "#f2c14e", "#17a398", "#d94f30"][i]), mx - 1.1 + i * 0.72, 1.78, 2.35);
  }
  // papan aturan + papan akhir (diangkat tamu)
  put(scene, box(0.2, 3.6, 0.2, "#6b4a33"), BALAI - 6.4, 1.8, -4.4); circC(BALAI - 6.4, -4.4, 0.2);
  kitSign(6.2, 2.0, [
    { text: "MISKIN = DILARANG DUDUK", size: 52, color: "#b3262e", y: 0.38 },
    { text: "aturan di dunia ini", size: 40, color: "#444444", y: 0.74 },
  ], "#f0ede2", scene, BALAI - 6.4, 4.7, -4.4);
  const board = new THREE.Group(); board.position.set(BALAI, -3.2, -4.6); scene.add(board); dyn.boardBerhak = board;
  put(board, box(0.2, 4.4, 0.2, "#6b4a33"), -2.8, 2.2, 0); put(board, box(0.2, 4.4, 0.2, "#6b4a33"), 2.8, 2.2, 0);
  kitSign(6.6, 2.1, [
    { text: "MISKIN = TETAP BERHAK", size: 56, color: "#1e7a3c", y: 0.38 },
    { text: "balai untuk semua orang", size: 40, color: "#444444", y: 0.74 },
  ], "#eef6ee", board, 0, 4.15, 0);
  board.visible = false;
  potFlowers(BALAI - 9.2, 1.8); potFlowers(BALAI + 9.2, 1.8);
  // tamu latar beragam + pengawal seragam polos sama + pembawa nampan
  for (const dx of [-6.4, -4.4, 4.4, 6.4]) bg(BALAI + dx, -0.2, "tamu");
  bg(BALAI - 8.2, -2.8, "tamu"); bg(BALAI + 8.2, -2.8, "tamu");
  bg(BALAI - 4.3, -3.6, "papan"); bg(BALAI + 4.3, -3.6, "papan");
  bg(BALAI - 1.9, -1.0, "pengawal", false, "B436", 1.08);
  bg(BALAI + 2.4, -1.0, "pengawal2", false, "B436", 1.05);
  bg(BALAI + 5.6, 2.2, "nampan", true);
  const tray = new THREE.Group(); scene.add(tray); dyn.tray = tray;
  put(tray, box(1.25, 0.09, 0.85, "#c9a227"), 0, 0, 0);
  for (let i = 0; i < 3; i++) put(tray, box(0.3, 0.4, 0.3, ["#e86a9a", "#17a398", "#f2c14e"][i]), -0.38 + i * 0.38, 0.26, 0);
}
// ---------- tempat 2: warteg duduk makan (x=-16) ----------
{
  flatBox(20, 0.06, 13, "#e3d7bf", WARTEG, 0.03, -0.6);
  put(scene, box(17, 10, 0.4, "#eadfc9"), WARTEG, 5, -6.2); boxC(WARTEG, -6.2, 17, 0.5, 10);
  put(scene, signBoard("WARTEG", 6, "#1e9e5a"), WARTEG, 8.6, -5.9);
  // etalase kaca lauk: rak + piring lauk warna-warni + uap
  put(scene, box(7.5, 2.2, 1.4, "#8a5a2b"), WARTEG - 2.5, 1.1, -4.6); boxC(WARTEG - 2.5, -4.6, 7.5, 1.4, 2.2);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(7.5, 1.7, 1.3),
    new THREE.MeshStandardMaterial({ color: "#bfe3f2", transparent: true, opacity: 0.35, roughness: 0.15 }));
  put(scene, glass, WARTEG - 2.5, 3.1, -4.6);
  for (let i = 0; i < 6; i++) {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.12, 14), mat("#ffffff", 0.5));
    put(scene, plate, WARTEG - 5.6 + i * 1.25, 2.5, -4.6);
    const food = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), mat(["#d94f30", "#f2c14e", "#7fb069", "#e86a9a", "#c97e52", "#17a398"][i], 0.8));
    food.scale.y = 0.55; put(scene, food, WARTEG - 5.6 + i * 1.25, 2.66, -4.6);
  }
  // meja makan + bangku + piring nasi berkurang + gelas teh + kerupuk
  mejaKayu(WARTEG, 1.9, 4.6, 1.5, 1.25);
  put(scene, box(4.6, 0.16, 0.9, "#7a4a22"), WARTEG, 0.92, 0.55); circC(WARTEG - 2.2, 0.55, 0.15, 1.0); circC(WARTEG + 2.2, 0.55, 0.15, 1.0);
  for (const dx of [-1.5, 1.5]) {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.38, 0.12, 16), mat("#ffffff", 0.5));
    put(scene, plate, WARTEG + dx, 1.4, 1.75);
    const rice = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 9), mat("#fffaf0", 0.9));
    rice.scale.y = 0.6; rice.name = dx < 0 ? "riceBimo" : "riceRina"; put(scene, rice, WARTEG + dx, 1.52, 1.75);
    dynParts[rice.name] = rice;
    put(scene, box(0.34, 0.55, 0.34, "#c97e2e"), WARTEG + dx + 0.75, 1.6, 2.15);
  }
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.9, 14),
    new THREE.MeshStandardMaterial({ color: "#dfe9ee", transparent: true, opacity: 0.55, roughness: 0.2 }));
  put(scene, jar, WARTEG, 1.8, 2.1); circC(WARTEG, 2.1, 0.45, 2.3);
  for (let i = 0; i < 4; i++) put(scene, box(0.4, 0.08, 0.4, "#f2d06b"), WARTEG - 0.15 + (i % 2) * 0.3, 1.65 + i * 0.14, 2.1);
  mejaKayu(WARTEG - 6.2, 1.6, 3.0, 1.3, 1.25); mejaKayu(WARTEG + 6.2, 1.6, 3.0, 1.3, 1.25);
  kursi(WARTEG - 6.9, 0.25); kursi(WARTEG - 5.5, 0.25); kursi(WARTEG + 5.5, 0.25); kursi(WARTEG + 6.9, 0.25);
  potFlowers(WARTEG - 8.4, 1.6); potFlowers(WARTEG + 8.4, 1.6);
  bg(WARTEG - 2.5, -3.1, "penjual", true);          // penjual di balik etalase
  bg(WARTEG - 6.9, 0.25, "makan"); bg(WARTEG - 5.5, 0.25, "makan");
  bg(WARTEG + 5.5, 0.25, "makan"); bg(WARTEG + 6.9, 0.25, "makan");
}
// ---------- tempat 3: jalan kampung naik sepeda (x=0) ----------
{
  flatBox(22, 0.06, 13, "#cbd9cb", JALAN, 0.03, -0.6);
  building(JALAN - 7, -11, 10, 11, "#e0e8eb", "#2563d8", "TOKO", "#1e9e5a");
  building(JALAN + 7.5, -11, 10, 12, "#eadfc9", "#b3262e");
  mejaKayu(JALAN - 7.4, -2.4, 2.6, 1.4); kursi(JALAN - 7.4, -3.9);
  for (const lx of [-4.5, 4.5]) {
    put(scene, box(0.18, 5.4, 0.18, "#3a3f4a"), JALAN + lx, 2.7, -3.8); circC(JALAN + lx, -3.8, 0.18);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), mat("#ffe9b0", 0.4));
    put(scene, lamp, JALAN + lx, 5.6, -3.8);
  }
  potFlowers(JALAN - 9.4, 1.4); potFlowers(JALAN + 9.4, 1.4);
  bg(JALAN - 7.4, -3.9, "dudukjalan"); bg(JALAN + 6.8, -2.6, "warga");
  bg(JALAN - 5.8, 2.8, "warga"); bg(JALAN + 8.6, 1.8, "warga", true);
  // sepeda Pak RT: roda berputar, stang dipegang, keranjang
  const bike = new THREE.Group(); scene.add(bike); dyn.bike = bike;
  const wheels: THREE.Group[] = [];
  for (const wx of [-1.05, 1.05]) {
    const w = new THREE.Group(); w.position.set(wx, 0.78, 0); bike.add(w);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.09, 10, 28), mat("#23262e", 0.7));
    w.add(tire);
    for (let i = 0; i < 6; i++) { const sp = put(w, box(0.05, 1.4, 0.05, "#c8d2da"), 0, 0, 0); sp.rotation.z = i * Math.PI / 6; }
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mat("#c9a227", 0.4)); w.add(hub);
    wheels.push(w);
  }
  bike.userData.wheels = wheels;
  const bar1 = put(bike, box(2.0, 0.11, 0.11, "#2563d8"), 0, 1.55, 0); bar1.rotation.z = 0.1;
  const bar2 = put(bike, box(1.3, 0.11, 0.11, "#2563d8"), -0.45, 1.15, 0); bar2.rotation.z = 0.75;
  const bar3 = put(bike, box(1.2, 0.11, 0.11, "#1e4f9e"), 0.75, 1.25, 0); bar3.rotation.z = -0.65;
  put(bike, box(0.75, 0.16, 0.5, "#6b4a33"), -0.55, 1.95, 0);           // sadel
  put(bike, box(0.11, 0.85, 0.11, "#3a3f4a"), 1.12, 1.85, 0);           // tiang stang
  put(bike, box(0.11, 0.11, 1.15, "#3a3f4a"), 1.12, 2.28, 0);           // stang
  put(bike, box(0.85, 0.6, 0.85, "#c97e2e"), 1.55, 1.75, 0);            // keranjang
  put(bike, box(0.6, 0.35, 0.6, "#7fb069"), 1.55, 2.2, 0);
  const pedal = new THREE.Group(); pedal.position.set(-0.05, 0.82, 0); bike.add(pedal); dynParts.pedal = pedal;
  put(pedal, box(0.08, 0.95, 0.08, "#3a3f4a"), 0, 0, 0.22);
  put(pedal, box(0.42, 0.09, 0.3, "#23262e"), 0, 0.5, 0.3); put(pedal, box(0.42, 0.09, 0.3, "#23262e"), 0, -0.5, 0.3);
}
// ---------- tempat 4: dapur masak (x=16) ----------
{
  flatBox(20, 0.06, 13, "#e8dcc4", DAPUR, 0.03, -0.6);
  put(scene, box(17, 10, 0.4, "#e6ecef"), DAPUR, 5, -6.2); boxC(DAPUR, -6.2, 17, 0.5, 10);
  put(scene, signBoard("DAPUR", 5, "#d94f30"), DAPUR + 4.5, 8.6, -5.9);
  // kompor + panci besar + api hidup kecil + uap
  put(scene, box(3.0, 1.5, 2.0, "#3a3f4a"), DAPUR - 3.4, 0.75, -2.2); boxC(DAPUR - 3.4, -2.2, 3.0, 2.0, 1.5);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.9, 1.0, 20), mat("#9aa7b1", 0.35));
  put(scene, pot, DAPUR - 3.4, 2.05, -2.2);
  const soup = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.1, 20), mat("#e8873a", 0.6));
  put(scene, soup, DAPUR - 3.4, 2.56, -2.2); dynParts.soup = soup;
  const flames: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.55, 7),
      new THREE.MeshBasicMaterial({ color: i % 2 ? "#ff8c1a" : "#ffd21f", transparent: true, opacity: 0.9, toneMapped: false }));
    const a = i / 9 * Math.PI * 2;
    f.position.set(DAPUR - 3.4 + Math.cos(a) * 0.62, 1.62, -2.2 + Math.sin(a) * 0.62);
    scene.add(f); flames.push(f);
  }
  dynParts.flames = flames as unknown as THREE.Object3D;
  const steams: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8),
      new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.4, depthWrite: false }));
    s.position.set(DAPUR - 3.4, 3.0, -2.2); scene.add(s); steams.push(s);
  }
  dynParts.steams = steams as unknown as THREE.Object3D;
  // rak bumbu, sayur, wajan, meja potong, bak cuci
  mejaKayu(DAPUR + 1.8, -3.4, 5.2, 1.5, 1.5);
  for (let i = 0; i < 7; i++) put(scene, box(0.42, 0.75, 0.42, ["#d94f30", "#f2c14e", "#7fb069", "#e86a9a", "#17a398", "#c97e52", "#2563d8"][i]), DAPUR - 0.2 + i * 0.68, 2.0, -3.7);
  for (let i = 0; i < 5; i++) {
    const veg = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), mat(["#7fb069", "#d94f30", "#f2c14e", "#e86a9a", "#17a398"][i], 0.8));
    put(scene, veg, DAPUR + 0.6 + i * 0.62, 1.85, -3.0);
  }
  const wok = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.5, 0.4, 18), mat("#23262e", 0.5));
  put(scene, wok, DAPUR + 5.6, 1.75, -3.4);
  mejaKayu(DAPUR + 4.6, 1.9, 3.4, 1.5, 1.25); kursi(DAPUR + 4.6, 0.6);
  // bata mini balai disusun Bimo (visual ayah membangun balai)
  const bricks = new THREE.Group(); bricks.position.set(DAPUR - 0.4, 1.32, 1.9); scene.add(bricks); dyn.bricks = bricks;
  mejaKayu(DAPUR - 0.4, 1.9, 3.4, 1.6, 1.25);
  for (let row = 0; row < 4; row++) for (let col = 0; col < 4 - (row > 2 ? 1 : 0); col++) {
    const b = put(bricks, box(0.62, 0.3, 0.42, row % 2 ? "#c9553e" : "#d96a4a"),
      -1.05 + col * 0.68 + (row % 2) * 0.3, 0.16 + row * 0.33, 0);
    b.name = `brick${row * 4 + col}`;
  }
  const roofMini = put(bricks, box(2.9, 0.16, 1.1, "#b3262e"), 0, 1.62, 0); roofMini.name = "brickRoof";
  potFlowers(DAPUR - 8.2, 1.6); potFlowers(DAPUR + 8.2, 1.6);
  bg(DAPUR + 6.8, -1.4, "tetangga", true); bg(DAPUR - 6.8, 0.8, "tetangga");
}
// ---------- tempat 5: teras duduk nonton (x=32) ----------
{
  flatBox(20, 0.06, 13, "#d5cdbb", TERAS, 0.03, -0.6);
  put(scene, box(17, 10, 0.4, "#eadfc9"), TERAS, 5, -6.2); boxC(TERAS, -6.2, 17, 0.5, 10);
  for (const sx of [-7.5, 7.5]) { put(scene, box(0.35, 6.8, 0.35, "#6b4a33"), TERAS + sx, 3.4, 3.4); circC(TERAS + sx, 3.4, 0.3); }
  const roof = put(scene, box(17, 0.25, 5.2, "#b3262e"), TERAS, 7.1, 1.2); roof.rotation.x = 0.16;
  // bangku panjang + meja teh + TV menyala (layar berubah)
  put(scene, box(6.4, 0.18, 1.25, "#7a4a22"), TERAS, 0.95, 0.2); boxC(TERAS, -0.68, 6.4, 0.24, 1.05);
  put(scene, box(6.4, 1.5, 0.16, "#8a5a2b"), TERAS, 1.8, -0.45);
  for (const sx of [-2.9, 2.9]) put(scene, box(0.18, 0.95, 1.1, "#6b4a33"), TERAS + sx, 0.48, 0.2);
  mejaKayu(TERAS, 2.1, 3.6, 1.2, 1.05);
  for (let i = 0; i < 3; i++) put(scene, box(0.34, 0.5, 0.34, ["#c97e2e", "#e86a9a", "#17a398"][i]), TERAS - 1.1 + i * 1.1, 1.38, 2.1);
  put(scene, box(4.6, 2.9, 0.35, "#23262e"), TERAS + 6.4, 3.1, 3.4).rotation.y = -0.9; boxC(TERAS + 6.4, 3.4, 4.2, 0.6, 4.6);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 2.4),
    new THREE.MeshBasicMaterial({ color: "#7fc4e8", toneMapped: false }));
  screen.position.set(TERAS + 6.24, 3.1, 3.53); screen.rotation.y = -0.9; scene.add(screen); dynParts.tvScreen = screen;
  // siluet di layar: pengawal + anak dibantu (kisah ayah Bimo)
  const sil1 = put(scene, box(0.8, 1.7, 0.06, "#2a3a5e"), TERAS + 5.64, 2.85, 2.86); sil1.rotation.y = -0.9; sil1.name = "tvSil1";
  const sil2 = put(scene, box(0.55, 1.05, 0.06, "#5e2a3a"), TERAS + 6.54, 2.55, 3.99); sil2.rotation.y = -0.9; sil2.name = "tvSil2";
  const silH1 = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), mat("#2a3a5e", 0.8));
  put(scene, silH1, TERAS + 5.64, 3.95, 2.86);
  const silH2 = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), mat("#5e2a3a", 0.8));
  put(scene, silH2, TERAS + 6.54, 3.3, 3.99);
  put(scene, box(0.5, 1.6, 0.5, "#6b4a33"), TERAS + 5.2, 0.8, 3.9); put(scene, box(0.5, 1.6, 0.5, "#6b4a33"), TERAS + 7.6, 0.8, 2.9);
  kursi(TERAS - 5.6, 0.6); kursi(TERAS + 5.6, 0.6);
  potFlowers(TERAS - 8.2, 1.8); potFlowers(TERAS + 8.2, 1.8);
  bg(TERAS - 5.6, 0.6, "nonton"); bg(TERAS + 5.6, 0.6, "nonton", true);
  bg(TERAS + 7.4, -1.8, "nonton2");
}

// ---------- tokoh: 3 aktor main + pembully ----------
const base = (): Pose => ({ armL: [0, 0.08, -0.05], armR: [0, 0.08, -0.05], legL: [0, 0], legR: [0, 0], torso: [0, 0, 0], head: [0, 0, 0], hipY: 1.5 });
const P = (p: Partial<Pose>): Pose => ({ ...base(), ...p });
interface Actor {
  c: Character; seed: number; body: Body; ry: number; pose: Pose; placed: boolean;
  blob: THREE.Mesh; scale: number; walking: boolean; walk: WalkState;
  rig: ExpressionRig; hairGroup: THREE.Group; lastEmo: Emotion2 | "";
  cheek: number; breath: number; headTilt: number; hairSway: number;
  holdArm: "L" | "R" | null; rank: number;
  speaking: boolean; lineAge: number; lookYaw: number; energy: number; eyeYaw: number;
  dispPose?: Pose; poseFrom?: Pose; poseTarget?: Pose; poseT: number;
  vx: number; vz: number; ryDisp?: number; prevPos?: { x: number; z: number };
  yOff: number;
}
const world = new PhysicsWorld({ gravity: -9.8, restitution: 0.38, friction: 0.8, springK: 90, springC: 17, maxSpeed: 8 });
let simTime = 0, simInit = false;
const allActors: Actor[] = [];
function actor(kind: "ours" | "girl", hairCode: string, outfitCode: string, scale: number, skin = SKIN_PEACH): Actor {
  const style = hairStyleByCode(hairCode);
  const hairGroup = new THREE.Group();
  const c = new Character(kind, {
    skin, shirt: "#f1eee6", pants: "#3a3f4a", brow: style.brow,
    hair: (h) => { buildHairStyle(hairGroup, style); h.add(hairGroup); },
  });
  applyOutfit(c, outfitByCode(outfitCode));
  c.root.scale.setScalar(scale); scene.add(c.root);
  const seed = allActors.length * 1.7 + 0.3;
  const rig = new ExpressionRig(Math.round(seed * 10) + 3); rig.attach(c.head);
  const body = world.addBody({ id: `a${allActors.length}`, pos: { x: 0, z: 99 }, radius: 0.6 * scale, height: 3.6 * scale, mass: scale });
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.6 * scale, 18),
    new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.18, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.22; scene.add(blob);
  const a: Actor = { c, seed, body, ry: 0, pose: base(), placed: false, blob, scale,
    walking: false, walk: newWalkState(allActors.length), rig, hairGroup, lastEmo: "",
    cheek: 0.25, breath: 0, headTilt: 0, hairSway: 0, holdArm: null, rank: allActors.length,
    poseT: 1, speaking: false, lineAge: 0, lookYaw: 0, energy: 1, eyeYaw: 0, vx: 0, vz: 0, yOff: 0 };
  allActors.push(a); return a;
}
const bimo = actor("ours", "H024", "B091", 0.9, "#d99a68");
const rina = actor("girl", "H033", "B263", 0.97, "#f2b98c");   // sanggul rapi Bu Haji
const darma = actor("ours", "H005", "B271", 1.1, "#c97e52");  // tokoh besar penengah
const bully = actor("ours", "H069", "B421", 0.98, "#f6c39a"); // pembully kaya
bimo.holdArm = "L"; rina.holdArm = "R"; darma.holdArm = "R"; bully.holdArm = "L";
for (const [i, st] of bgs.entries())
  st.body = world.addBody({ id: `bg${i}`, pos: { x: st.x, z: st.z }, radius: 0.6 * st.scale, height: 3.5 * st.scale, mass: 0.9 });
const catBody = world.addBody({ id: "cat", pos: { x: 38.5, z: 3.4 }, radius: 0.55, height: 1.25, mass: 0.45 });
let catTx = 38.5, catTz = 3.4, catPrevTx = 38.5, catPrevTz = 3.4;
const bgByRole = (role: string) => bgs.find(st => st.role === role)!;
const tears = makeTearStreams(); bimo.c.head.add(tears.group);

// ---------- GENGGAMAN PAS dari posisi tangan asli ----------
const _hv = new THREE.Vector3();
function handWorld(c: Character, side: "L" | "R"): THREE.Vector3 {
  c.root.updateMatrixWorld(true);
  _hv.set(0, -0.68, 0);
  return c.arms[side === "L" ? 0 : 1].e.localToWorld(_hv.clone());
}
function addFingers(prop: THREE.Group, x: number, y: number, z: number, skin: string, spread = 0.11) {
  for (let i = 0; i < 4; i++) put(prop, box(0.085, 0.24, 0.085, skin, 0.03), x + (i - 1.5) * spread, y, z);
}
function cardProp(w: number, h: number, bgCol: string, lines: [string, number, string, number][]) {
  const g = new THREE.Group(); scene.add(g);
  put(g, box(w, h, 0.05, bgCol), 0, 0, 0);
  kitSign(w * 0.92, h * 0.88, lines.map(([text, size, color, y]) => ({ text, size, color, y })), bgCol, g, 0, 0, 0.04);
  return g;
}
const invitation = cardProp(0.95, 1.25, "#fdf6e0", [
  ["UNDANGAN", 72, "#a8821c", 0.3], ["KEHORMATAN", 60, "#b3262e", 0.58], ["untuk Bimo", 52, "#444444", 0.82],
]);
addFingers(invitation, -0.3, -0.55, 0.09, "#d99a68", 0.1);
const letter = cardProp(1.15, 1.45, "#fffdf4", [
  ["SURAT WASIAT", 62, "#333333", 0.26], ["kursi depan", 54, "#b3262e", 0.52],
  ["untuk Bimo", 54, "#333333", 0.72], ["- Ayah -", 50, "#a8821c", 0.9],
]);
addFingers(letter, 0.35, -0.66, 0.09, "#f2b98c", 0.1);
// sendok makan Bimo + sendok sayur Rina + remote Darma
function spoonProp(len: number, col: string) {
  const g = new THREE.Group(); scene.add(g);
  put(g, box(0.07, len, 0.07, col), 0, len / 2, 0);
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 9), mat(col, 0.35));
  bowl.scale.set(1, 1.35, 0.45); put(g, bowl, 0, len + 0.14, 0);
  return g;
}
const spoon = spoonProp(0.62, "#c8d2da"); addFingers(spoon, 0, 0.05, 0.08, "#d99a68", 0.07);
const ladle = spoonProp(0.95, "#8a5a2b"); addFingers(ladle, 0, 0.05, 0.08, "#f2b98c", 0.07);
const remote = new THREE.Group(); scene.add(remote);
put(remote, box(0.34, 0.85, 0.1, "#23262e"), 0, 0, 0);
put(remote, box(0.16, 0.16, 0.05, "#d8232a"), 0, 0.28, 0.07);
for (let i = 0; i < 3; i++) put(remote, box(0.2, 0.09, 0.05, "#c8d2da"), 0, 0.02 - i * 0.18, 0.07);
addFingers(remote, 0, -0.32, 0.1, "#c97e52", 0.08);
// bantal kursi dibawa pembully sebagai penebusan
const cushion = new THREE.Group(); scene.add(cushion);
put(cushion, box(1.15, 0.34, 1.05, "#b3262e"), 0, 0, 0);
put(cushion, box(0.95, 0.14, 0.85, "#d94f5e"), 0, 0.2, 0);
addFingers(cushion, -0.35, -0.2, 0.42, "#f6c39a", 0.12);
addFingers(cushion, 0.35, -0.2, 0.42, "#f6c39a", 0.12);
addFingers(dyn.tray, 0, -0.1, 0.46, bgByRole("nampan").skin, 0.13);
const petals: THREE.Mesh[] = [];
for (let i = 0; i < 70; i++) {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.11),
    new THREE.MeshBasicMaterial({ color: ["#f2a7b8", "#ffffff", "#ffe27a"][i % 3], side: THREE.DoubleSide, transparent: true, opacity: 0.95 }));
  p.visible = false; scene.add(p); petals.push(p);
}

// ---------- posisi aktor per tempat + aksi berantai ----------
function segIdx(t: number): number {
  if (t < STARTS[3]) return 0; if (t < STARTS[4]) return 1; if (t < STARTS[5]) return 2;
  if (t < STARTS[6]) return 3; if (t < STARTS[7]) return 4; return 5;
}
function setPos(t: number, k: string): [number, number] {
  const s = segIdx(t); const S = STARTS;
  if (k === "bimo") {
    if (s === 0) { // berjalan ke kursi depan -> mundur diejek -> maju lagi
      const u = seg(t, 0.3, 4.6);
      let x = lerp(BALAI - 2.1, BALAI - 0.7, u), z = lerp(2.9, 0.9, u);
      x -= seg(t, S[1] + 0.4, S[1] + 1.4) * 0.7; z += seg(t, S[1] + 0.4, S[1] + 1.4) * 0.5;
      x += seg(t, S[2], S[2] + 1.2) * 0.55; z -= seg(t, S[2], S[2] + 1.2) * 0.45;
      return [x, z];
    }
    if (s === 1) return [WARTEG - 1.5, 0.55];                    // duduk makan warteg
    if (s === 2) { const u = seg(t, S[4], S[4] + 3.4); return [lerp(JALAN - 3.4, JALAN - 1.9, u), lerp(-1.7, -1.6, u)]; }
    if (s === 3) return [DAPUR - 0.4, 0.55];                     // menyusun bata mini balai
    if (s === 4) return [TERAS - 1.7, 0.2];                      // duduk nonton teras
    // balai lagi: berdiri -> duduk di kursi depan ayahnya
    const u = seg(t, S[9] + 0.6, S[9] + 2.2);
    return [lerp(BALAI - 1.1, BALAI, u), lerp(0.9, -1.05, u)];
  }
  if (k === "rina") {
    if (s === 0) { const u = seg(t, S[2], S[2] + 1.6); return [lerp(BALAI - 4.6, BALAI - 3.2, u), lerp(-0.4, 0.5, u)]; }
    if (s === 1) return [WARTEG + 1.5, 0.55];
    if (s === 2) { const u = seg(t, S[4], S[4] + 3.4); return [lerp(JALAN + 3.6, JALAN + 2.9, u), lerp(-1.9, -1.7, u)]; }
    if (s === 3) return [DAPUR - 3.4, -0.55];                    // mengaduk panci dapur
    if (s === 4) return [TERAS, 0.2];
    const u = seg(t, S[11], S[11] + 1.4);
    return [lerp(BALAI - 3.1, BALAI - 2.2, u), lerp(0.6, 0.2, u)];
  }
  if (k === "darma") {
    if (s === 0) return [BALAI + 5.4, 0.9];
    if (s === 1) return [WARTEG + 3.6, 0.7];                     // berdiri membawa teh
    if (s === 2) { const u = seg(t, S[4] - 0.4, S[4] + 3.2); return [lerp(JALAN - 5.2, JALAN + 0.9, u), 0.1]; } // naik sepeda
    if (s === 3) return [DAPUR + 4.6, 0.3];                      // duduk mencicipi masakan
    if (s === 4) return [TERAS + 1.7, 0.2];
    const u = seg(t, S[9], S[9] + 1.2);
    return [lerp(BALAI + 3.2, BALAI + 2.3, u), lerp(0.7, 0.2, u)]; // penengah maju
  }
  // bully
  if (s === 0) { const u = seg(t, S[1] - 0.6, S[1] + 0.8); return [lerp(BALAI + 2.9, BALAI + 1.55, u), lerp(-0.8, 0.35, u)]; }
  if (s === 1) return [WARTEG - 6.2, -1.6];
  if (s === 2) { const u = seg(t, S[4], S[4] + 3.2); return [lerp(JALAN + 5.6, JALAN + 4.4, u), lerp(-1.2, 0.4, u)]; }
  if (s === 3) return [DAPUR + 7.2, 1.2];
  if (s === 4) return [TERAS - 4.6, -1.4];
  // penebusan: membawa bantal ke kursi, memasang, mundur menunduk, hormat
  if (t < S[8] + 2.6) { const u = seg(t, S[8] - 0.8, S[8] + 2.6); return [lerp(BALAI + 3.4, BALAI + 1.35, u), lerp(1.6, -0.55, u)]; }
  const u = seg(t, S[8] + 3.2, S[9]);
  return [lerp(BALAI + 1.35, BALAI + 3.6, u), lerp(-0.55, 0.9, u)];
}
function yOffOf(t: number, k: string): number {
  const s = segIdx(t);
  if (k === "darma" && s === 2) return 0.62;                     // duduk di sadel sepeda
  if (k === "bimo" && s === 5) return seg(t, STARTS[9] + 0.6, STARTS[9] + 2.2) * 0.28;
  return 0;
}

// ---------- properti hidup + latar beraksi ----------
function applyProps(t: number, idx: number) {
  const S = STARTS; const s = segIdx(t);
  dyn.sun.visible = t > S[6] - 1.2 && t < S[7] + 0.4;            // senja sebentar saja
  dyn.sunRays.rotation.z = t * 0.05;
  const bp = birdPos(t); const birdOn = t > 29.1 && t < 31.2;
  [dyn.bird, dyn.bird2, dyn.bird3].forEach((b, bi) => {
    b.visible = birdOn; if (!birdOn) return;
    b.position.set(bp[0] - bi * 2.1, bp[1] + bi * 0.85, bp[2] - bi * 0.9);
    b.rotation.y = Math.PI / 2 - 0.18; b.rotation.z = Math.sin(t * 2.2 + bi) * 0.08;
    (b.userData.wings as THREE.Group[]).forEach((w, wi) => {
      w.rotation.x = (wi === 0 ? -1 : 1) * Math.sin(t * 11 + bi * 1.3) * 0.75;
    });
  });
  const cat = dyn.cat; cat.visible = t > 31.8 && t < S[7] + 0.2;
  if (cat.visible) {
    const cp = catPos(t), cp2 = catPos(Math.min(74.9, t + 0.12));
    catTx = cp[0]; catTz = cp[2];
    const dx = cp2[0] - cp[0], dz = cp2[2] - cp[2];
    cat.rotation.y = Math.hypot(dx, dz) > 0.001 ? Math.atan2(-dz, dx) : -2.4;
    const trot = t < 34.6 ? Math.sin(t * 10) * 0.55 : Math.sin(t * 1.6) * 0.05;
    (cat.userData.legs as THREE.Group[]).forEach((leg, li) => { leg.rotation.z = (li % 2 ? -trot : trot); });
    dyn.catTail.rotation.y = Math.sin(t * 2.6) * 0.45;
    dyn.catHead.rotation.z = Math.sin(t * 1.9) * 0.1;
  }
  // sepeda mengikuti Darma, roda+pedal berputar dari jarak tempuh
  const [dx2, dz2] = setPos(t, "darma");
  dyn.bike.visible = s === 2;
  if (dyn.bike.visible) {
    dyn.bike.position.set(dx2, 0, dz2 - 0.15);
    const travel = Math.max(0, dx2 - (JALAN - 5.2));
    (dyn.bike.userData.wheels as THREE.Group[]).forEach(w => { w.rotation.z = -travel / 0.74; });
    (dynParts.pedal as THREE.Group).rotation.z = -travel / 0.45;
    dyn.bike.rotation.z = Math.sin(t * 2.2) * 0.025;
  }
  // dapur: api menjilat, uap naik, sup berputar, bata tersusun bertahap
  (dynParts.flames as unknown as THREE.Mesh[]).forEach((f, i) => {
    const flick = 0.8 + 0.35 * Math.sin(t * 13 + i * 2.4) + 0.15 * Math.sin(t * 29 + i);
    f.scale.set(1, Math.max(0.35, flick), 1); f.rotation.y = t * 3 + i;
  });
  (dynParts.steams as unknown as THREE.Mesh[]).forEach((st, i) => {
    const u = (t * 0.32 + i * 0.15) % 1;
    st.position.set(DAPUR - 3.4 + Math.sin(t * 1.7 + i * 2.1) * 0.4 * u, 2.95 + u * 1.9, -2.2);
    st.scale.setScalar(0.6 + u * 1.5);
    (st.material as THREE.MeshBasicMaterial).opacity = 0.42 * (1 - u);
  });
  (dynParts.soup as THREE.Mesh).rotation.y = t * 0.9;
  const brickU = s === 3 ? seg(t, S[5], S[5] + 3.2) : s > 3 ? 1 : 0;
  dyn.bricks.children.forEach((b, i) => {
    const on = brickU * dyn.bricks.children.length > i;
    b.visible = on;
    if (on && i === Math.floor(brickU * dyn.bricks.children.length))
      b.position.y += Math.abs(Math.sin(t * 6)) * 0.05;
  });
  // warteg: nasi berkurang saat dimakan
  const eatU = s === 1 ? seg(t, S[3], S[4] - 0.4) : s > 1 ? 1 : 0;
  for (const nm of ["riceBimo", "riceRina"]) {
    const r = dynParts[nm] as THREE.Mesh; const sc = 1 - eatU * 0.55; r.scale.set(sc, 0.6 * sc, sc);
  }
  // TV menyala berubah warna + papan BERHAK terangkat + kelopak puncak
  (dynParts.tvScreen as THREE.Mesh).material = new THREE.MeshBasicMaterial({
    color: ["#7fc4e8", "#a8dcb0", "#f2d06b", "#e8a8c8"][Math.floor(t / 1.4) % 4], toneMapped: false });
  const board = dyn.boardBerhak;
  board.visible = t >= S[12] - 0.2;
  board.position.y = lerp(-3.4, 0, seg(t, S[12] - 0.1, S[12] + 1.7));
  const petalOn = t >= S[9] + 0.6;
  petals.forEach((p, i) => {
    p.visible = petalOn; if (!petalOn) return;
    const fall = (t * 0.3 + i * 0.29) % 1;
    p.position.set(BALAI - 7 + ((i * 1.53) % 14) + Math.sin(t * 1.6 + i) * 0.5, 8.6 - fall * 8.2, 0.8 + ((i * 0.71) % 3.2));
    p.rotation.set(t * 1.8 + i, t * 1.3 + i * 2, i);
  });
  // air mata hanya sebentar di puncak (wasiat -> maaf -> hormat)
  const cryAge = t >= S[8] + 0.8 && t < S[9] + 1.8 ? t - S[8] - 0.8 : -1;
  tears.update(cryAge >= 0 ? "cry" : "sad", Math.max(0, cryAge));

  // latar: tamu menertawakan -> kaget -> hormat/tepuk; kegiatan tempat
  bgs.forEach((st, i) => {
    const delay = (i % 7) * 0.13 + Math.floor(i / 7) * 0.07;
    let pose = stuIdle, emo: Emotion2 = "neutral", ox = 0, oz = 0, bob = 0;
    const laugh = seg(t, S[1] + 0.3 + delay, S[1] + 0.9 + delay) * (1 - seg(t, S[3] - 0.6 + delay, S[3] + 0.2 + delay));
    const honor = seg(t, S[9] + 0.3 + delay, S[9] + 1.1 + delay);
    if (st.role === "tamu") {
      pose = blendPoseOvershoot(stuIdle, stuLaugh, laugh);
      if (idx >= 4 && idx <= 6) pose = blendPoseOvershoot(pose, stuShock, seg(t, S[4] + delay, S[4] + 0.8 + delay) * 0.7);
      if (honor > 0) pose = blendPoseOvershoot(pose, t > S[10] ? stuClap : stuSalute, honor);
      emo = laugh > 0.5 ? "laugh" : honor > 0.5 ? "happy" : idx >= 7 ? "sad" : "neutral";
      bob = laugh * Math.abs(Math.sin(t * 6.5 + st.phase)) * 0.13
        + honor * Math.abs(Math.sin(t * 3.4 + st.phase)) * 0.04;
      oz = honor * 0.35;
    } else if (st.role === "papan") {
      const lift = seg(t, S[12] - 0.1, S[12] + 1.7);
      pose = blendPoseOvershoot(stuIdle, stuLift, lift);
      if (t > S[13]) pose = blendPoseOvershoot(pose, stuSalute, seg(t, S[13], S[13] + 0.9));
      emo = lift > 0.5 ? "happy" : "neutral"; oz = lift * 0.3;
    } else if (st.role === "pengawal" || st.role === "pengawal2") {
      // menghalangi Bimo -> kaget -> membuka jalan + hormat (ayah pembully = pengawal)
      const block = seg(t, S[1] - 0.8, S[1]) * (1 - seg(t, S[4], S[4] + 1.2));
      pose = blendPoseOvershoot(stuIdle, stuGuard, block);
      if (honor > 0) pose = blendPoseOvershoot(pose, stuSalute, honor);
      emo = block > 0.5 ? "strict" : honor > 0.5 ? "happy" : idx >= 6 ? "sad" : "neutral";
      ox = (st.role === "pengawal" ? -1 : 1) * (block * 0.5 + honor * 0.7);
    } else if (st.role === "nampan") {
      pose = stuTray; emo = laugh > 0.5 ? "surprise" : honor > 0.5 ? "happy" : "neutral";
      oz = Math.sin(t * 0.7 + st.phase) * 0.4; bob = Math.abs(Math.sin(t * 2.1 + st.phase)) * 0.03;
    } else if (st.role === "penjual") {
      const serve = 0.5 + 0.5 * Math.sin(t * 2.6 + st.phase);
      pose = blendPoseOvershoot(stuIdle, stuTray, s === 1 ? 0.85 : 0.25);
      emo = "happy"; bob = serve * 0.05; ox = Math.sin(t * 0.9 + st.phase) * 0.7;
    } else if (st.role === "makan" || st.role === "dudukjalan" || st.role === "nonton") {
      const cyc = 0.5 + 0.5 * Math.sin(t * 1.9 + st.phase * 2.3);
      pose = st.role === "makan" ? blendPoseOvershoot(stuSit, stuEat, cyc) : stuSit;
      emo = st.role === "nonton" && idx === 6 ? "sad" : "happy";
      bob = Math.sin(t * 2.2 + st.phase) * 0.02;
    } else if (st.role === "warga" || st.role === "tetangga" || st.role === "nonton2") {
      pose = blendPoseOvershoot(stuIdle, stuClap, honor);
      emo = honor > 0.5 ? "happy" : "neutral";
      ox = Math.sin(t * 0.55 + st.phase) * 0.55; bob = Math.abs(Math.sin(t * 3.0 + st.phase)) * 0.035;
    }
    st.tx = st.x + ox; st.tz = st.z + oz; st.bob = bob;
    const holdArm = st.role === "nampan" || st.role === "papan" ? "L" : null;
    const m = livingMotion(pose, t, { seed: st.seed, speaking: false,
      lineAge: Math.max(0, t - S[idx] - delay), lookYaw: 0.15, energy: 0.8, holdArm });
    const dp = m.pose; dp.hipY += bob;
    const fdt = 1 / 24;
    const vx = st.prevTx === undefined ? 0 : (st.tx - st.prevTx) / fdt;
    const vz = st.prevTz === undefined ? 0 : (st.tz - st.prevTz) / fdt;
    st.vx = vx; st.vz = vz;
    const spd = Math.hypot(vx, vz);
    if (spd > 0.32 && spd <= 6) {
      const ryMove = Math.max(-1.25, Math.min(1.25, Math.atan2(vx, vz)));
      const wp = updateWalk(st.walk, vx, vz, ryMove, fdt, st.scale, spd * fdt);
      dp.legL = wp.legL; dp.legR = wp.legR; dp.legLz = wp.legLz; dp.legRz = wp.legRz;
      dp.footL = wp.footL; dp.footR = wp.footR; dp.hipY = wp.hipY + bob * 0.4;
      st.ry = ryMove;
    } else { st.walk.amp *= 0.8; st.ry = Math.sin(t * 0.7 + st.phase) * 0.07; }
    st.prevTx = st.tx; st.prevTz = st.tz;
    st.c.setPose(dp); st.c.root.rotation.y = st.ry;
    st.c.root.scale.set(st.scale * m.squashX, st.scale * m.squashY, st.scale * m.squashX);
    if (st.lastEmo !== emo) { st.rig.setEmotion(emo, 200, t); st.lastEmo = emo; }
    const fr = st.rig.update(t, { gx: Math.sin(t * 0.8 + st.phase) * 0.35, gy: 0 }, false);
    st.c.drawFace(fr.face); st.c.setPuff(fr.cheek * 0.15); st.hairGroup.rotation.z = fr.hairSway;
  });
}

const LEAD = 17 / 90;
function place(a: Actor, x: number, z: number, ry: number, pose: Pose, yOff = 0) {
  const jump = Math.hypot(x - a.body.pos.x, z - a.body.pos.z);
  if (!a.placed || jump > 3.2) { a.body.pos.x = x; a.body.pos.z = z; a.body.vel.x = 0; a.body.vel.z = 0; }
  a.body.y = yOff; a.body.vy = 0;
  a.body.target = { x: x + a.vx * LEAD, z: z + a.vz * LEAD }; a.body.hopHeight = 0;
  a.ry = ry; a.pose = pose; a.placed = true; a.walking = false; a.c.root.visible = true; a.yOff = yOff;
}
function placeWalk(a: Actor, x: number, z: number, ry: number, arms: "swing" | "hold" = "swing") {
  place(a, x, z, ry, base()); a.walking = true; a.walk.arms = arms;
}
let prevT = -1; let worstPen = -Infinity;
function applyPhysics(t: number) {
  const frameDt = prevT < 0 || t <= prevT || t - prevT > 0.2 ? 1 / 24 : t - prevT; prevT = t;
  const snap = !simInit || t < simTime - 0.001;
  if (snap) { simTime = Math.max(0, t - 1 / 24); simInit = true; }
  for (const st of bgs) {
    const b = st.body!;
    const jump = Math.hypot(st.tx - b.pos.x, st.tz - b.pos.z);
    if (snap || jump > 1.6) { b.pos.x = st.tx; b.pos.z = st.tz; b.vel.x = 0; b.vel.z = 0; b.y = 0; b.vy = 0; }
    const lead = Math.hypot(st.vx, st.vz) > 6 ? 0 : LEAD;
    b.target = { x: st.tx + st.vx * lead, z: st.tz + st.vz * lead }; b.hopHeight = 0;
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
    ...bgs.map(st => st.body!), ...(catOn ? [catBody] : []),
  ];
  const dynStatics: StaticCollider[] = [...statics];
  if (dyn.boardBerhak.visible) {
    dynStatics.push({ kind: "circle", x: BALAI - 2.8, z: -4.6, radius: 0.2 });
    dynStatics.push({ kind: "circle", x: BALAI + 2.8, z: -4.6, radius: 0.2 });
  }
  if (dyn.bike.visible) {
    const bp = dyn.bike.position;
    dynStatics.push({ kind: "segment", ax: bp.x - 1.1, az: bp.z, bx: bp.x + 1.1, bz: bp.z, radius: 0.3, top: 0.5 });
  }
  world.setStatics(dynStatics);
  const dt = 1 / 120;
  while (simTime < t - 1e-9) { const h = Math.min(dt, t - simTime); world.step(h); simTime += h; }
  const penNow = world.maxPenetration();
  if (penNow > worstPen) {
    worstPen = penNow; let label = "";
    for (let i = 0; i < world.bodies.length; i++) for (let j = i + 1; j < world.bodies.length; j++) {
      const a = world.bodies[i], b = world.bodies[j];
      const pen = a.radius + b.radius - Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z);
      if (Math.abs(pen - penNow) < 1e-6) label = `${a.id} vs ${b.id}`;
    }
    (window as any).__physWorst = { t, pen: penNow, label: label || "vs statis" };
  }
  if (penNow > 0.05) {
    const det: string[] = [];
    for (const b of world.bodies) for (const st of world.statics) {
      if (st.top !== undefined && b.y >= st.top) continue;
      let pen = -9;
      if (st.kind === "circle") pen = b.radius + st.radius - Math.hypot(b.pos.x - st.x, b.pos.z - st.z);
      else if (st.kind === "box") {
        const cx = Math.max(st.minX, Math.min(st.maxX, b.pos.x));
        const cz = Math.max(st.minZ, Math.min(st.maxZ, b.pos.z));
        pen = b.radius - Math.hypot(b.pos.x - cx, b.pos.z - cz);
        if (b.pos.x > st.minX && b.pos.x < st.maxX && b.pos.z > st.minZ && b.pos.z < st.maxZ)
          pen = b.radius + Math.min(b.pos.x - st.minX, st.maxX - b.pos.x, b.pos.z - st.minZ, st.maxZ - b.pos.z);
      }
      if (pen > 0.05) det.push(`${b.id}@${b.pos.x.toFixed(2)},${b.pos.z.toFixed(2)} r${b.radius.toFixed(2)} pen${pen.toFixed(3)} ${JSON.stringify(st)}`);
    }
    (window as any).__penDetail = det;
  }
  (window as any).__physStats = { maxPenetration: worstPen, collisions: world.collisions,
    bodies: world.bodies.length, statics: world.statics.length, worst: (window as any).__physWorst };
  for (const st of bgs) st.c.root.position.set(st.body!.pos.x, st.body!.y + st.bob * 0.6, st.body!.pos.z);
  if (catOn) dyn.cat.position.set(catBody.pos.x, Math.abs(Math.sin(t * 9)) * (t < 34.6 ? 0.05 : 0.012), catBody.pos.z);
  for (const a of allActors) {
    if (!a.placed) { a.blob.visible = false; continue; }
    a.c.root.position.set(a.body.pos.x, a.yOff, a.body.pos.z);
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
    const m = livingMotion(a.dispPose, t, { seed: a.seed, speaking: a.speaking && !a.walking,
      lineAge: age, lookYaw: a.lookYaw, energy: a.walking ? 0.35 : a.energy, holdArm: a.holdArm });
    a.eyeYaw = m.eyeYaw;
    const dp = m.pose; dp.hipY += a.breath; dp.head[2] += a.headTilt;
    a.c.setPose(dp);
    a.c.root.scale.set(a.scale * m.squashX, a.scale * m.squashY, a.scale * m.squashX);
    a.c.setPuff(a.cheek * 0.18); a.hairGroup.rotation.z = a.hairSway;
    a.placed = false;
  }
}

// grip pass: benda mengikuti tangan asli sesudah pose+fisika
function applyGrips(t: number) {
  const S = STARTS; const s = segIdx(t);
  const fwdOf = (ry: number): [number, number] => [Math.sin(ry), Math.cos(ry)];
  { // nampan dua tangan
    const st = bgByRole("nampan");
    const hl = handWorld(st.c, "L"), hr = handWorld(st.c, "R");
    const [fx, fz] = fwdOf(st.ry);
    dyn.tray.position.set((hl.x + hr.x) / 2 - fx * 0.18, (hl.y + hr.y) / 2 + 0.2, (hl.z + hr.z) / 2 - fz * 0.18);
    dyn.tray.rotation.set(0, st.ry, Math.sin(t * 2.1 + st.phase) * 0.035);
  }
  { // undangan di tangan kiri Bimo; diserahkan/ditunjukkan Rina di warteg lalu kembali
    const ry = bimo.ryDisp ?? 0; const [fx, fz] = fwdOf(ry);
    const h = handWorld(bimo.c, "L");
    const held: [number, number, number] = [h.x + fx * 0.16, h.y + 0.42, h.z + fz * 0.16];
    let pos = held, rotY = ry;
    if (s === 1) { // Rina mengangkat undangan, cap kehormatan terlihat (match cut insert)
      const rh = handWorld(rina.c, "R"); const rry = rina.ryDisp ?? 0; const [rfx, rfz] = fwdOf(rry);
      const lift: [number, number, number] = [rh.x + rfx * 0.2, rh.y + 0.55, rh.z + rfz * 0.2];
      const u = seg(t, S[3] + 0.5, S[3] + 1.3) * (1 - seg(t, S[4] - 1.0, S[4] - 0.3));
      pos = [lerp(held[0], lift[0], u), lerp(held[1], lift[1], u), lerp(held[2], lift[2], u)];
      rotY = lerp(ry, rry, u);
    }
    invitation.visible = s <= 1 || (s === 5 && t >= STARTS[10]);
    invitation.position.set(pos[0], pos[1], pos[2]);
    invitation.rotation.set(-0.12, rotY, Math.sin(t * 2.4) * 0.05);
  }
  { // sendok makan Bimo warteg: piring -> mulut berulang
    spoon.visible = s === 1;
    if (spoon.visible) {
      const h = handWorld(bimo.c, "R"); const ry = bimo.ryDisp ?? 0; const [fx, fz] = fwdOf(ry);
      spoon.position.set(h.x + fx * 0.08, h.y - 0.05, h.z + fz * 0.08);
      spoon.rotation.set(-0.7 + Math.sin(t * 1.9) * 0.35, ry, 0.25);
    }
  }
  { // sendok sayur Rina dapur mengaduk panci
    ladle.visible = s === 3;
    if (ladle.visible) {
      const h = handWorld(rina.c, "R");
      ladle.position.set(h.x, h.y - 0.05, h.z);
      ladle.rotation.set(0.85 + Math.sin(t * 2.3) * 0.22, 0, Math.cos(t * 2.3) * 0.3);
    }
  }
  { // remote Darma teras
    remote.visible = s === 4;
    if (remote.visible) {
      const h = handWorld(darma.c, "R"); const ry = darma.ryDisp ?? 0; const [fx, fz] = fwdOf(ry);
      remote.position.set(h.x + fx * 0.1, h.y + 0.25, h.z + fz * 0.1);
      remote.rotation.set(-0.5, ry, 0.1);
    }
  }
  { // surat wasiat Rina, Darma saksi menyentuh tepi, lalu diberikan Bimo
    letter.visible = s === 5 && t < S[10];
    if (letter.visible) {
      const h = handWorld(rina.c, "R"); const ry = rina.ryDisp ?? 0; const [fx, fz] = fwdOf(ry);
      const held: [number, number, number] = [h.x + fx * 0.22, h.y + 0.55, h.z + fz * 0.22];
      const bh = handWorld(bimo.c, "L");
      const give: [number, number, number] = [bh.x + 0.15, bh.y + 0.5, bh.z + 0.15];
      const u = seg(t, S[8] - 1.2, S[8] - 0.2);
      letter.position.set(lerp(held[0], give[0], u), lerp(held[1], give[1], u) + Math.sin(u * Math.PI) * 0.25, lerp(held[2], give[2], u));
      letter.rotation.set(-0.1, lerp(ry, bimo.ryDisp ?? 0, u), Math.sin(t * 2.0) * 0.04);
    }
  }
  { // bantal: pembully membawa dua tangan -> memasang di kursi depan -> lepas
    cushion.visible = s === 5 && t >= S[7];
    if (cushion.visible) {
      const hl = handWorld(bully.c, "L"), hr = handWorld(bully.c, "R");
      const hold: [number, number, number] = [(hl.x + hr.x) / 2, (hl.y + hr.y) / 2 - 0.05, (hl.z + hr.z) / 2 + 0.25];
      const seat: [number, number, number] = [BALAI, 1.32, -1.9];
      const u = seg(t, S[8] + 2.2, S[8] + 3.1);
      cushion.position.set(lerp(hold[0], seat[0], u),
        lerp(hold[1], seat[1], u) + Math.sin(u * Math.PI) * 0.2, lerp(hold[2], seat[2], u));
      cushion.rotation.set(0, lerp(bully.ryDisp ?? 0, 0, u), Math.sin(t * 2.2) * 0.03 * (1 - u));
    }
  }
}

// pose baper ditahan, kecil, lega di puncak
const clutchPose = P({ armL: [-0.8, 0.35, -1.35], armR: [-0.55, 0.3, -1.1], torso: [0.1, 0, 0], head: [0.2, 0, 0.06] });
const bravePose = P({ armL: [-0.8, 0.35, -1.35], armR: [-0.25, 0.15, -0.4], torso: [-0.04, 0, 0], head: [-0.08, 0, 0] });
const cryPose = P({ armL: [-1.15, 0.45, -2.0], armR: [-1.0, 0.4, -1.7], torso: [0.24, 0, 0.05], head: [0.38, 0, 0.08] });
const askPose = P({ armR: [-0.95, 0.3, -0.85], armL: [-0.8, 0.35, -1.35], torso: [0.12, 0.08, 0.04], head: [0.12, 0.12, 0.14] });
const sternPose = P({ armL: [0.15, 0.85, -1.15], armR: [0.15, 0.85, -1.15], torso: [0.05, 0, 0], head: [0.1, 0, 0] });
const pointPose = P({ armR: [-1.4, 0.15, -0.3], armL: [0.15, 0.85, -1.15], torso: [0.1, -0.12, 0], head: [0.12, -0.15, 0] });
const softenPose = P({ armL: [-0.85, 0.3, -0.75], armR: [-0.85, 0.3, -0.75], torso: [0.14, 0, 0.05], head: [0.14, 0, 0.12] });
const bowPose = P({ armL: [-0.4, 0.25, -0.6], armR: [-0.4, 0.25, -0.6], torso: [0.42, 0, 0], head: [0.3, 0, 0] });
const honorPose = P({ armR: [-2.55, 0.25, -2.35], armL: [0.05, 0.1, -0.1], torso: [-0.03, 0, 0], head: [-0.06, 0, 0] });
const ctaPose = P({ armR: [-1.5, 0.1, -0.15], armL: [-0.8, 0.35, -1.2], torso: [0.06, -0.06, 0] });
const wavePose = P({ armR: [-2.5, 0.45, -1.9], armL: [-0.8, 0.35, -1.2], torso: [0.02, -0.05, 0], head: [-0.05, 0, 0.08] });
const shockPose = P({ armL: [-1.85, 0.55, -1.5], armR: [-1.85, 0.55, -1.5], torso: [-0.12, 0, 0], head: [-0.16, 0, 0] });
const supportPose = P({ armR: [-1.15, 0.35, -0.55], armL: [-0.7, 0.3, -1.15], torso: [0.12, 0.1, 0.06], head: [0.14, 0.1, 0.12] });
const mediatorPose = P({ armR: [-2.75, 0.35, -0.35], armL: [-1.05, 0.75, -0.55], torso: [-0.06, -0.14, 0], head: [-0.1, -0.18, 0], legL: [-0.3, 0.3], legR: [0.3, 0.12] });
const sitPose = P({ armL: [-0.75, 0.25, -0.75], armR: [-0.75, 0.25, -0.75], legL: [-1.3, 1.3], legR: [-1.3, 1.3], torso: [0.08, 0, 0.02], head: [0.05, 0, 0.03], hipY: 0.95 });
const eatPose = P({ armL: [-0.8, 0.3, -1.2], armR: [-1.45, 0.2, -2.05], legL: [-1.3, 1.3], legR: [-1.3, 1.3], torso: [0.14, 0, 0.02], head: [0.16, 0, 0.03], hipY: 0.95 });
const stirPose = P({ armL: [-0.6, 0.3, -0.9], armR: [-1.25, 0.25, -0.7], torso: [0.16, -0.08, 0.03], head: [0.2, -0.06, 0.04] });
const stackPose = P({ armL: [-1.1, 0.3, -0.7], armR: [-1.1, 0.3, -0.7], torso: [0.24, 0.06, 0.03], head: [0.24, 0.05, 0.04] });
const bikePose = P({ armL: [-1.15, 0.55, -0.45], armR: [-1.15, 0.55, -0.45], legL: [-0.9, 1.1], legR: [-0.35, 0.55], torso: [0.22, 0, 0.02], head: [-0.08, 0, 0.03], hipY: 1.05 });
const presentPose = P({ armL: [-1.25, 0.35, -0.45], armR: [-1.25, 0.35, -0.45], torso: [0.4, 0, 0.03], head: [0.36, 0, 0.05] });
const ctaSitPose = P({ armR: [-2.5, 0.45, -1.9], armL: [-0.8, 0.35, -1.2], legL: [-1.3, 1.3], legR: [-1.3, 1.3], torso: [0.04, -0.05, 0], head: [-0.05, 0, 0.08], hipY: 0.95 });
const laughPose = P({ armR: [-1.45, 0.2, -0.25], armL: [-0.85, 0.55, -0.9], torso: [0.16, -0.1, 0.06], head: [-0.2, 0, 0.12] });

// overlay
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
// shot variasi: ejekan/reaction/insert/selingan/burung/kucing/senja/wide
function shotOverride(t: number): [[number, number, number], [number, number, number]] | null {
  const S = STARTS; const bp = birdPos(t), cp = catPos(t);
  const shots: [number, number, [number, number, number], [number, number, number]][] = [
    [3.9, 5.1, [BALAI, 4.4, 11.5], [BALAI, 2.4, -1.6]],                 // wide balai + kursi depan emas
    [S[1] + 1.5, S[1] + 2.9, [BALAI - 1.2, 3.5, 5.2], [BALAI - 1.3, 2.9, 1.2]], // REACTION Bimo diejek
    [S[1] + 2.9, S[2] + 0.4, [BALAI - 4.2, 3.5, 5.6], [BALAI - 4.3, 2.6, 0.2]], // reaction Rina kaget
    [S[2] + 1.8, S[3] - 0.5, [BALAI - 0.6, 2.9, 5.4], [BALAI - 0.9, 2.1, 0.7]], // insert undangan digenggam
    [S[3] + 1.1, S[3] + 2.5, [WARTEG + 0.4, 3.0, 6.2], [WARTEG + 0.6, 2.0, 1.2]], // insert undangan kehormatan warteg
    [S[4] - 1.1, S[4] + 0.7, [JALAN - 1.5, 6.8, 12.5], [JALAN - 1.0, 2.2, 0.4]], // drone sebentar jalan+sepeda
    [S[5] + 0.9, S[5] + 2.3, [DAPUR - 1.6, 3.2, 6.4], [DAPUR - 1.8, 2.2, -0.4]], // dapur: panci+bata mini
    [29.35, 31.0, [bp[0] - 0.8, bp[1] - 1.6, bp[2] + 9.2], bp],          // burung disorot J-cut teras
    [S[6] + 0.7, S[6] + 2.1, [TERAS, 4.3, 11.2], [TERAS - 0.5, 2.9, -2]], // senja sebentar + atap teras
    [32.2, 33.6, [cp[0] + 2.4, 2.1, cp[2] + 5.0], [cp[0] - 0.4, 1.0, cp[2]]], // kucing masuk teras
    [S[7] + 1.2, S[7] + 2.7, [BALAI - 1.8, 3.1, 5.8], [BALAI - 2.0, 2.3, 0.5]], // insert surat wasiat
    [S[8] + 2.0, S[8] + 3.4, [BALAI + 0.7, 3.2, 5.6], [BALAI + 0.4, 2.0, -0.8]], // pembully memasang bantal kursi
    [S[9] + 1.6, S[10] - 0.3, [BALAI, 4.8, 13.2], [BALAI, 2.7, -1.2]],   // wide hormat + kursi depan
    [S[12] + 0.7, S[13] - 0.4, [BALAI, 4.1, 14.2], [BALAI, 2.7, -2.2]],  // wide papan TETAP BERHAK
  ];
  for (const [a, b, p, l] of shots) if (t >= a && t < b) return [p, l];
  return null;
}

function update(t: number) {
  const idx = Math.max(0, STARTS.findIndex((s, i) => t >= s && (i === STARTS.length - 1 || t < STARTS[i + 1])));
  const speaker = SPEAKER[idx]; const s = segIdx(t);
  applyProps(t, idx);
  const acts: Record<string, Actor> = { bimo, rina, darma, bully };
  for (const k of Object.keys(acts)) {
    const a = acts[k];
    const [x, z] = setPos(t, k);
    const [nx, nz] = setPos(Math.min(74.9, t + 0.15), k);
    const speed = Math.hypot(nx - x, nz - z) / 0.15;
    a.vx = (nx - x) / 0.15; a.vz = (nz - z) / 0.15;
    const other = k === "bimo" ? "rina" : "bimo";
    const [ox, oz] = setPos(t, other);
    const ryFace = faceTo(x, z, ox, oz);
    const riding = k === "darma" && s === 2;
    const walk = speed > 0.32 && !riding && !(k === "bimo" && s === 5 && idx >= 9);
    let ry = walk || riding
      ? Math.max(-1.35, Math.min(1.35, faceTo(x, z, nx, nz)))
      : ryFace * (k === speaker ? 0.18 : 0.3);
    if (riding) ry = 0.95; // menyamping sebentar saat bersepeda, lalu menghadap depan
    if (idx <= 2 && k === "bimo") ry = 0.04;
    if (k === "bimo" && idx === 13) ry = 0.04;
    let pose = clutchPose;
    if (k === "bimo") {
      if (s === 1) pose = t % 3.8 < 1.9 ? eatPose : sitPose;
      else if (s === 3) pose = stackPose;
      else if (s === 4) pose = sitPose;
      else if (idx <= 1) pose = clutchPose;
      else if (idx === 2) pose = clutchPose;
      else if (idx === 5) pose = bravePose;
      else if (idx === 8) pose = cryPose;
      else if (idx === 9) pose = cryPose;
      else if (idx === 10) pose = askPose;
      else if (idx === 13) pose = t < STARTS[13] + 4.2 ? ctaPose : wavePose;
      else pose = idx >= 11 ? sitPose : bravePose;
      if (s === 5 && idx >= 10 && idx <= 12) pose = sitPose;
      if (s === 5 && idx === 13) pose = ctaSitPose;
    } else if (k === "rina") {
      if (s === 1) pose = supportPose;
      else if (s === 3) pose = stirPose;
      else if (s === 4) pose = sitPose;
      else if (idx === 1) pose = shockPose;
      else if (idx === 7) pose = supportPose;
      else if (idx >= 9) pose = idx === 11 ? supportPose : honorPose;
      else pose = softenPose;
    } else if (k === "darma") {
      if (riding) {
        const pedalPh = Math.sin((x - (JALAN - 5.2)) * 2.4);
        pose = P({ ...bikePose, legL: [-0.65 + pedalPh * 0.4, 0.85 - pedalPh * 0.3],
          legR: [-0.65 - pedalPh * 0.4, 0.85 + pedalPh * 0.3] });
        if (t > STARTS[4] + 2.6) pose = mediatorPose;
      }
      else if (s === 3 || s === 4) pose = sitPose;
      else if (idx === 4) pose = mediatorPose;
      else if (idx === 9 || idx === 12) pose = honorPose;
      else if (idx === 7) pose = supportPose;
      else pose = sternPose;
    } else { // bully
      if (idx === 1) pose = t < STARTS[1] + 1.5 ? pointPose : laughPose;
      else if (idx === 2) pose = laughPose;
      else if (s === 5 && idx === 7) pose = presentPose;
      else if (s === 5 && idx === 8) pose = t < STARTS[8] + 3.1 ? presentPose : bowPose;
      else if (idx >= 9) pose = honorPose;
      else pose = idx >= 6 ? bowPose : sternPose;
    }
    const speaking = k === speaker && TALKING[idx];
    a.speaking = speaking; a.lineAge = t - STARTS[idx];
    a.lookYaw = Math.max(-0.7, Math.min(0.7, ryFace - ry));
    a.energy = idx === 1 || idx === 9 ? 1.2 : idx === 8 ? 0.75 : 0.85;
    const emo = EMO[idx][k];
    if (a.lastEmo !== emo) { a.rig.setEmotion(emo, 220, t); a.lastEmo = emo; }
    const gazeDown = k === "bimo" && (idx === 2 || idx === 8);
    const gz = gazeDown ? GAZE_OFFSET.down : GAZE_OFFSET.front;
    const bt = browTilt(emo);
    const fr = a.rig.update(t, { gx: Math.max(-1, Math.min(1, a.eyeYaw * 1.6 + gz.gx)), gy: gz.gy + bt.lift * 0.1 }, speaking);
    a.cheek = fr.cheek; a.breath = fr.breath; a.headTilt = fr.headTilt; a.hairSway = fr.hairSway;
    a.c.drawFace(fr.face);
    if (walk) placeWalk(a, x, z, ry, k === "bimo" ? "hold" : "swing");
    else place(a, x, z, ry, pose, yOffOf(t, k));
  }
  applyPhysics(t);
  applyGrips(t);
  const S = STARTS;
  const CIN: CamKey[] = [
    [0, [BALAI - 1.7, 3.6, 6.6], [BALAI - 1.8, 2.9, 2.2]],
    [2.4, [BALAI - 1.1, 3.7, 6.8], [BALAI - 1.0, 2.85, 1.1]],
    [4.4, [BALAI, 5.2, 13.6], [BALAI, 2.4, -0.8]],
    [S[1], [BALAI + 1.4, 3.6, 7.4], [BALAI + 1.5, 2.4, 0.4]],
    [S[3], [WARTEG, 4.6, 12.4], [WARTEG, 2.2, 0.6]],
    [S[4], [JALAN - 1, 5.2, 13.0], [JALAN, 2.2, 0.6]],
    [S[5], [DAPUR - 1, 4.8, 12.6], [DAPUR - 1, 2.2, 0.2]],
    [S[6], [TERAS, 4.8, 12.6], [TERAS, 2.3, 0.4]],
    [S[7], [BALAI - 2, 4.8, 12.6], [BALAI - 1.6, 2.3, 0.4]],
    [S[13] + 4.4, [BALAI, 4.4, 11.4], [BALAI, 2.5, -0.6]],
    [DUR, [BALAI, 4.2, 12.4], [BALAI, 2.6, -0.6]],
  ];
  const [cp, cl] = camPath(t, CIN);
  const [spx, spz] = setPos(t, speaker);
  const FACE_IDX = [2, 8, 10];
  const closeOf = (k: string, tt: number, lineIdx = idx): [[number, number, number], [number, number, number]] => {
    const [ax, az] = setPos(tt, k);
    if (FACE_IDX.includes(lineIdx)) return [[ax, 3.55, az + 4.7], [ax, 3.0, az]];
    return [[ax, 3.4, az + 6.7], [ax, 2.25, az]];
  };
  let camP: [number, number, number] = cp, camL: [number, number, number] = cl;
  if (t >= S[1] && t < S[13] + 4.4) {
    const [curP, curL] = closeOf(speaker, t);
    let fromP = cp, fromL = cl;
    const setChange = [3, 4, 5, 6, 7].includes(idx);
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
      const dist2 = Math.max(8.6, sep * 2.1 + 3.8);
      camP = [lerp(camP[0], mx, f), lerp(camP[1], 3.5, f), lerp(camP[2], mz + dist2, f)];
      camL = [lerp(camL[0], mx, f), lerp(camL[1], 2.3, f), lerp(camL[2], mz, f)];
    };
    if (idx === 3) twoShot("bimo", "rina", S[3] + 2.6, S[4]);       // berdua full body warteg
    if (idx === 7) twoShot("rina", "bimo", S[7] + 2.8, S[8]);       // wasiat berdua
    if (idx === 11) twoShot("rina", "bimo", S[11] + 1.0, S[12]);    // boleh duduk berdua
    if (idx === 5) { // samping sebentar dapur
      const f = seg(t, S[5] + 2.4, S[5] + 3.0) * (1 - seg(t, S[6] - 1.2, S[6] - 0.6));
      camP = [camP[0] + f * 2.3, camP[1], camP[2] - f * 1.0];
    }
  } else if (t >= S[13] + 4.4) {
    const [bp, bl] = closeOf("bimo", t);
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

// rack-focus + overlay judul/watermark/subtitle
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
  text("ANAK MISKIN INI DIUSIR", W / 2, 44, 34, "#ffd21f", "#c1121f", 10);
  text("DARI KURSI DEPAN!", W / 2, 94, 36, "#ffd21f", "#c1121f", 10);
  text("DUNIA BLOXE", W / 2, 144, 26, "#ffffff", "#111", 6);
  if (big) text(big, 322, 240, big.length > 19 ? 32 : big.length > 13 ? 42 : 56, "#ffffff", "#b3121b", 12);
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
