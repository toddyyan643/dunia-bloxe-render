import * as THREE from "three";
import { Character, box, mat, type Pose } from "../../engine/app/src/anim/character";
import { PhysicsWorld, type Body, type StaticCollider } from "../../modul/physics";
import { newWalkState, updateWalk, type WalkState } from "../../modul/walk";
import { buildHairStyle, hairStyleByCode, SKIN_PEACH } from "../../modul/hairface";
import { applyOutfit, outfitByCode } from "../../modul/outfit";
import { ExpressionRig, type Emotion2 } from "../../modul/expression";
import { livingMotion, blendPoseOvershoot, reactionDelay } from "../../modul/motion";
import { GAZE_OFFSET, browTilt } from "../../modul/rain";
import { sign as kitSign } from "../../modul/ekspresi-hujan/kit";

/* KARAKTER INI JOGET KOPLO 95 DETIK!
 * Genre: lucu + joget koplo original (SOUL: ekspresi heboh dibesarkan
 * cepat, mata berbinar, mulut seruan, alis naik, kepala angguk beat,
 * pinggul/tangan lentur overshoot-settle, reaksi teman bertahap).
 * Musik koplo+DJ original sintetis, bukan lagu/melodi/lirik artis.
 * 5 tempat: pasar joget di lapak -> warung duduk makan/minum ->
 * jalan kampung tracking joget sambil jalan + burung -> teras duduk
 * nonton TV + kucing + senja sebentar -> panggung kampung DJ
 * turntable/lampu, DJ singlet + kalung emas besar disorot insert
 * punch-in, teman-teman joget bersama baju beda semua finale.
 * Tokoh BARU: Joko H149/B052, Wulan H131/B183, Bagas DJ H138 +
 * singlet custom tanpa lengan + kalung emas besar mengikuti badan.
 * Fisika anti-tembus semua kapsul+collider, grip dari tangan asli,
 * jalan manusia, latar putih lembut tidak silau. Khusus episode ini tanpa watermark
overlay; mural RPL STUDIO di tembok pasar/teras/panggung saja. */

const W = 720, H = 1280, DUR = 95;
const BPM = 140, BEAT = BPM / 60; // ketukan per detik
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setSize(720, 1280); renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
const MAX_ANISO = renderer.capabilities.getMaxAnisotropy();
const scene = new THREE.Scene();
scene.background = new THREE.Color("#e9eff3");
scene.fog = new THREE.Fog("#e9eff3", 130, 300);
scene.add(new THREE.HemisphereLight("#f4f7f9", "#c9d4dc", 1.2));
const sun = new THREE.DirectionalLight("#fff6e8", 1.3); sun.position.set(-18, 24, 16); scene.add(sun);
const camera = new THREE.PerspectiveCamera(64, 9 / 16, 0.1, 360);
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


// mural warna-warni koplo di tembok: tulisan RPL STUDIO bagian mural
// (khusus episode joget ini: tanpa watermark overlay, mural hanya
// awal pasar, tengah teras, akhir panggung, disorot sebentar)
function muralSign(w: number) {
  const sc = document.createElement("canvas"); sc.width = 1024; sc.height = 384;
  const c = sc.getContext("2d")!;
  const grad = c.createLinearGradient(0, 0, 1024, 384);
  grad.addColorStop(0, "#6a2fb8"); grad.addColorStop(0.55, "#2563d8"); grad.addColorStop(1, "#17a398");
  c.fillStyle = grad; c.fillRect(0, 0, 1024, 384);
  const cols = ["#e5488c", "#f2c14e", "#ff7a1a", "#7fb069", "#ffffff"];
  for (let i = 0; i < 26; i++) { // lingkaran + bintang mural
    c.fillStyle = cols[i % 5]; c.globalAlpha = 0.5;
    c.beginPath(); c.arc((i * 173) % 1024, (i * 97) % 384, 16 + (i % 4) * 12, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 0.85;
  for (let i = 0; i < 18; i++) { // bar equalizer koplo di bawah
    c.fillStyle = cols[i % 5];
    const bh = 40 + Math.abs(Math.sin(i * 1.7)) * 90;
    c.fillRect(28 + i * 55, 384 - bh, 34, bh);
  }
  c.globalAlpha = 1;
  // nada musik mural
  c.fillStyle = "#ffffff"; c.font = "900 92px Arial"; c.textAlign = "center";
  c.fillText("\u266A", 92, 128); c.fillText("\u266B", 932, 128);
  c.font = "900 118px 'Arial Black', Arial, sans-serif"; c.textBaseline = "middle"; c.lineJoin = "round";
  c.strokeStyle = "#c1121f"; c.lineWidth = 18; c.strokeText("RPL STUDIO", 512, 168);
  c.fillStyle = "#ffd21f"; c.fillText("RPL STUDIO", 512, 168);
  const tex = new THREE.CanvasTexture(sc); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = MAX_ANISO;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.375), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
}
function muralWall(x: number, y: number, z: number, w: number, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
  put(g, box(w + 0.35, w * 0.375 + 0.35, 0.22, "#f0ede2"), 0, 0, -0.13);
  put(g, muralSign(w), 0, 0, 0.02);
  return g;
}

// dialog persis + timing audio final (narator + 3 suara generik berbeda)
const LINES: [string, string][] = [
  ["Narator", "Karakter ini joget koplo sembilan puluh lima detik!"],
  ["Joko", "Ayo goyang! Pasar ikut joget!"],
  ["Wulan", "Pinggul ke kiri, tangan ke atas!"],
  ["Bagas", "Kendangnya masuk, jangan berhenti!"],
  ["Joko", "Pembeli sampai ikut tepuk tangan!"],
  ["Wulan", "Lapar? Makan dulu, tetap goyang!"],
  ["Bagas", "Nasi habis, tenaga joget nambah!"],
  ["Joko", "Minum dulu, seger lagi!"],
  ["Wulan", "Perut kenyang, kaki makin lincah!"],
  ["Joko", "Jalan kampung jadi panggung kita!"],
  ["Wulan", "Tetangga keluar, semua ikut joget!"],
  ["Bagas", "Burung lewat saja ikut berputar!"],
  ["Joko", "Langkah kiri, langkah kanan, putar!"],
  ["Wulan", "Istirahat sebentar, nonton dulu ya."],
  ["Bagas", "Eh, kucingnya ikut joget juga!"],
  ["Joko", "Senja datang, goyangnya makin seru!"],
  ["Wulan", "Ayo ke panggung, DJ sudah siap!"],
  ["Bagas", "Selamat datang di panggung kampung!"],
  ["Joko", "DJ-nya joget, penonton makin heboh!"],
  ["Wulan", "Semua teman, goyang bersama!"],
  ["Bagas", "Drop terakhir, tangan ke atas!"],
  ["Joko", "Kalau kalian suka animasi seperti ini, jangan lupa like, comment, dan share ya. Terima kasih."],
];
const STARTS = [0.3, 3.8, 7.4, 11.0, 14.4, 18.2, 22.7, 26.2, 29.8, 34.2, 38.4, 42.6, 46.8, 52.2, 56.4, 60.6, 64.8, 69.2, 73.4, 77.6, 81.8, 86.0];
const DURS = [3.264, 3.312, 3.216, 2.664, 2.064, 4.176, 2.808, 2.352, 3.144, 2.208, 3.24, 2.376, 3.048, 3.432, 2.688, 2.664, 3.168, 2.4, 2.76, 3.096, 2.592, 6.336];
const SPEAKER = ["joko", "joko", "wulan", "bagas", "joko", "wulan", "bagas", "joko", "wulan", "joko", "wulan", "bagas", "joko", "wulan", "bagas", "joko", "wulan", "bagas", "joko", "wulan", "bagas", "joko"];
const TALKING = [false, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true];
const BIG = ["JOGET KOPLO 95 DETIK!", "AYO GOYANG!", "TANGAN KE ATAS!", "KENDANG MASUK!", "SEMUA TEPUK TANGAN!", "MAKAN DULU, GOYANG!", "TENAGA JOGET NAMBAH!", "SEGER LAGI!", "KAKI MAKIN LINCAH!", "JALAN JADI PANGGUNG!", "TETANGGA IKUT JOGET!", "BURUNG IKUT BERPUTAR!", "KIRI, KANAN, PUTAR!", "NONTON DULU YA", "KUCING IKUT JOGET!", "SENJA MAKIN SERU!", "KE PANGGUNG, AYO!", "DJ PANGGUNG KAMPUNG!", "DJ-NYA IKUT JOGET!", "GOYANG BERSAMA!", "DROP! TANGAN KE ATAS!", "LIKE, COMMENT, SHARE!"];
const EMO_CYCLE: Emotion2[] = ["laugh", "happy", "surprise", "laugh", "happy", "laugh", "surprise"];
const EMO: Record<string, Emotion2>[] = STARTS.map((_, i) => ({
  joko: EMO_CYCLE[i % 7], wulan: EMO_CYCLE[(i + 2) % 7], bagas: EMO_CYCLE[(i + 4) % 7],
}));

// ---------- collider registry anti-tembus ----------
const statics: StaticCollider[] = [];
const boxC = (cx: number, cz: number, w: number, d: number, top?: number) =>
  statics.push({ kind: "box", minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, top });
const circC = (x: number, z: number, radius: number, top?: number) =>
  statics.push({ kind: "circle", x, z, radius, top });
const segC = (ax: number, az: number, bx: number, bz: number, radius: number, top?: number) =>
  statics.push({ kind: "segment", ax, az, bx, bz, radius, top });

// ---------- dunia dasar ----------
const ground = new THREE.Mesh(new THREE.PlaneGeometry(360, 280), mat("#a4c294", 0.95));
ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.06, 0); scene.add(ground);
flatBox(300, 0.04, 5.5, "#8b939c", 0, 0.0, 9.5);
for (let x = -140; x < 145; x += 5) flatBox(1.6, 0.02, 0.2, "#ffd23a", x, 0.03, 9.5);
flatBox(300, 0.05, 1.9, "#d5cdbb", 0, 0.02, 6.2);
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
hill(-85, -100, 34, 34, "#8fbc8a"); hill(88, -102, 36, 38, "#84b184"); hill(0, -150, 56, 60, "#a8bfd4", true);
function tree(s: number) {
  const g = new THREE.Group(); put(g, box(0.46, 2.8, 0.46, "#6b4a33"), 0, 1.4, 0);
  const gr = ["#4f8f3a", "#5da443", "#3f7c33"];
  for (let i = 0; i < 15; i++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 0), mat(gr[i % 3], 0.9));
    put(g, m, Math.sin(i * 2.4) * 1.35 * ((i % 4) / 3), 3.0 + (i % 5) * 0.45, Math.cos(i * 2.4) * ((i % 3) / 2));
  }
  g.scale.setScalar(s); return g;
}
for (const [x, z, s] of [[-60, -4.2, 1.2], [-36, -4.0, 1.05], [-12, -4.2, 1.1], [12, -4.0, 1.15], [36, -4.2, 1.1], [60, -3, 1.25]] as const) {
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

// ---------- pose joget lentur mengikuti irama koplo ----------
const sBase = (): Pose => ({ armL: [0, 0.08, -0.05], armR: [0, 0.08, -0.05], legL: [0, 0], legR: [0, 0], torso: [0, 0, 0], head: [0, 0, 0], hipY: 1.5 });
const sP = (p: Partial<Pose>): Pose => ({ ...sBase(), ...p });
// pinggul goyang tiap 2 ketukan, tangan melengkung bergantian,
// kepala angguk beat, overshoot lewat sin pangkat; phase beda tiap penari
function dancePose(t: number, phase: number, amp = 1): Pose {
  const b = t * BEAT * Math.PI * 2 + phase;         // fase ketukan
  const sway = Math.sin(b / 2);                      // pinggul kiri-kanan
  const bounce = Math.abs(Math.sin(b / 2));
  const armWave = Math.sin(b / 2 + 0.6);
  const over = Math.sin(b / 2) + 0.22 * Math.sin(b * 1.5); // overshoot-settle rasa pegas
  return {
    armL: [-2.15 + armWave * 0.55 * amp, 0.55 + sway * 0.3, -0.55 - bounce * 0.5 * amp],
    armR: [-2.15 - armWave * 0.55 * amp, 0.55 - sway * 0.3, -0.55 - (1 - bounce) * 0.5 * amp],
    legL: [-0.32 * Math.max(0, sway) * amp, 0.42 * Math.max(0, sway) * amp],
    legR: [-0.32 * Math.max(0, -sway) * amp, 0.42 * Math.max(0, -sway) * amp],
    torso: [0.1 + Math.sin(b) * 0.07 * amp, sway * 0.22 * amp, over * 0.16 * amp],
    head: [Math.sin(b + 0.5) * 0.14 * amp, sway * 0.18, over * 0.12 * amp],
    hipY: 1.5 - 0.1 * amp + bounce * 0.17 * amp,
  };
}
function djPose(t: number, phase: number): Pose {
  const b = t * BEAT * Math.PI * 2 + phase;
  const sway = Math.sin(b / 2), bounce = Math.abs(Math.sin(b / 2));
  return { // tangan kiri di turntable, tangan kanan ke atas joget
    armL: [-1.05 + Math.sin(b) * 0.16, 0.3, -0.35 + Math.cos(b) * 0.2],
    armR: [-2.5 + Math.sin(b / 2 + 0.6) * 0.5, 0.5 - sway * 0.25, -0.7 - bounce * 0.45],
    legL: [-0.25 * Math.max(0, sway), 0.35 * Math.max(0, sway)],
    legR: [-0.25 * Math.max(0, -sway), 0.35 * Math.max(0, -sway)],
    torso: [0.14 + Math.sin(b) * 0.07, sway * 0.2, sway * 0.15],
    head: [Math.sin(b + 0.5) * 0.15, sway * 0.16, sway * 0.11],
    hipY: 1.5 - 0.08 + bounce * 0.16,
  };
}
const sitPose = sP({ armL: [-0.75, 0.25, -0.75], armR: [-0.75, 0.25, -0.75], legL: [-1.3, 1.3], legR: [-1.3, 1.3], torso: [0.08, 0, 0.02], head: [0.05, 0, 0.03], hipY: 0.95 });
const eatPose = sP({ armL: [-0.8, 0.3, -1.2], armR: [-1.45, 0.2, -2.05], legL: [-1.3, 1.3], legR: [-1.3, 1.3], torso: [0.14, 0, 0.02], head: [0.16, 0, 0.03], hipY: 0.95 });
const drinkPose = sP({ armL: [-0.75, 0.25, -0.75], armR: [-1.7, 0.15, -2.25], legL: [-1.3, 1.3], legR: [-1.3, 1.3], torso: [0.02, 0, 0.05], head: [-0.18, 0, 0.08], hipY: 0.95 });
const clapPose = sP({ armL: [-1.15, 0.15, -0.5], armR: [-1.15, 0.15, -0.5], torso: [0.04, 0, 0.03], head: [-0.05, 0, 0.04] });
const idlePose = sP({ armL: [-0.3, 0.2, -0.6], armR: [-0.3, 0.2, -0.6], torso: [0.05, 0, 0.03], head: [0.06, 0, 0.05] });
const trayPose = sP({ armL: [-1.05, 0.35, -0.55], armR: [-1.05, 0.35, -0.55], torso: [0.06, 0, 0.03], head: [0.08, 0, 0.05] });
const pointPose = sP({ armR: [-1.5, 0.15, -0.25], armL: [-0.4, 0.4, -0.8], torso: [0.08, -0.1, 0.06], head: [-0.1, -0.12, 0.1] });

// ---------- latar/teman katalog beragam, baju beda semua ----------
interface Bg {
  c: Character; rig: ExpressionRig; hairGroup: THREE.Group;
  x: number; z: number; phase: number; scale: number; seed: number;
  lastEmo: Emotion2 | ""; role: string; skin: string; body?: Body;
  tx: number; tz: number; bob: number; prevTx?: number; prevTz?: number;
  walk: WalkState; ry: number; vx: number; vz: number;
}
const bgs: Bg[] = [];
const BG_HAIR = ["H003","H009","H019","H031","H044","H052","H063","H071","H082","H093","H104","H115","H126","H137","H148","H159","H170","H181","H192","H007","H023","H036","H058","H079","H098","H121","H144","H167","H188","H013","H026","H047","H066"];
const BG_SKIN = ["#f6c39a","#e8a878","#c97e52","#a8663c","#f2b98c","#d99a68","#8a5636","#f8d0ac","#e0a070","#b87a4e","#f0bc90","#cc8a5a","#9c6a42","#f4c8a2","#dda276","#c08254","#eab088","#a87048","#f6cdaa","#d29462","#b47c50","#e6ac7e","#e2a87c","#c48a5e","#f0c49c","#b07a52","#daa06e","#9a6c46","#f4caa6","#ca9064","#e4b184","#ba8456","#dca87a"];
// semua kode unik, tidak memakai B052/B183 aktor utama dan tidak
// memakai 8 kode eksplisit teman finale di bawah
const BG_OUTFIT = ["B112","B128","B145","B167","B189","B204","B226","B241","B259","B274","B291","B306","B322","B339","B351","B382","B397","B121","B153","B176","B198","B218","B236","B285","B313","B331","B359","B374","B016","B073","B106","B159","B193"];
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

// ---------- matahari senja sebentar + burung + kucing ----------
{
  const sunG = new THREE.Group(); sunG.position.set(31.5, 12.8, -18); sunG.scale.setScalar(0.9); scene.add(sunG); dyn.sun = sunG;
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
  const u = seg(t, 42.8, 45.6); // burung lewat di jalan, tokoh mendongak
  return [lerp(-7, 9, u), 8.6 + Math.sin(u * Math.PI) * 2.0, lerp(-5.5, -7.0, u)];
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
  if (t < 57.8) { const u = seg(t, 56.2, 57.8); return [lerp(32.5, 28.6, u), 0, lerp(3.6, 2.7, u)]; }
  const u = seg(t, 57.8, 59.2); return [lerp(28.6, 27.9, u), 0, lerp(2.7, 2.5, u)];
}

// ---------- tempat 1: pasar joget di lapak (x=-48) ----------
const PASAR = -48, WARUNG = -24, JALAN = 0, TERAS = 24, PANGGUNG = 48;
{
  flatBox(23, 0.06, 15, "#e8dcc4", PASAR, 0.03, -0.6);
  building(PASAR, -13.5, 21, 13, "#e6ecef", "#b3262e", "PASAR KAMPUNG", "#1e9e5a");
  building(PASAR - 16, -11, 9, 10, "#e0e8eb", "#2563d8");
  building(PASAR + 16, -11, 9, 10, "#eadfc9", "#f0b928");
  // 3 lapak: meja + payung tenda + peti sayur/buah + timbangan + karung
  const stallCols = ["#d8232a", "#17a398", "#f0b928"];
  const vegCols = ["#7fb069", "#d94f30", "#f2c14e", "#e86a9a", "#ff7a1a", "#6a2fb8"];
  [-6.8, 0, 6.8].forEach((dx, si) => {
    mejaKayu(PASAR + dx, -3.4, 5.2, 1.6, 1.45);
    for (const sx of [-2.4, 2.4]) { put(scene, box(0.16, 5.2, 0.16, "#6b4a33"), PASAR + dx + sx, 2.6, -4.3); circC(PASAR + dx + sx, -4.3, 0.16); }
    const canopy = put(scene, box(6.2, 0.16, 3.4, stallCols[si]), PASAR + dx, 5.35, -3.7);
    canopy.rotation.x = 0.18;
    for (let i = 0; i < 6; i++) {
      put(scene, box(0.78, 0.5, 0.78, "#c97e2e"), PASAR + dx - 2.1 + i * 0.85, 1.78, -3.55 + (i % 2) * 0.35);
      const veg = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), mat(vegCols[(i + si * 2) % 6], 0.8));
      veg.scale.y = 0.7; put(scene, veg, PASAR + dx - 2.1 + i * 0.85, 2.15, -3.55 + (i % 2) * 0.35);
    }
    // timbangan + karung + keranjang di samping lapak
    put(scene, box(0.5, 0.9, 0.5, "#3a3f4a"), PASAR + dx + 2.9, 1.95, -3.2);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.1, 18), mat("#ffffff", 0.4));
    dial.rotation.x = Math.PI / 2; put(scene, dial, PASAR + dx + 2.9, 2.55, -3.2);
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), mat("#c9b18a", 0.9));
    sack.scale.set(1, 1.15, 1); put(scene, sack, PASAR + dx - 3.1, 0.66, -2.2); circC(PASAR + dx - 3.1, -2.2, 0.62, 1.3);
  });
  // bunting + lampu gantung pasar
  for (let i = 0; i < 12; i++) {
    const flag = put(scene, box(0.45, 0.58, 0.05, ["#e86a9a", "#f2c14e", "#17a398", "#2563d8"][i % 4]),
      PASAR - 7.7 + i * 1.4, 7.0 - Math.sin(i / 11 * Math.PI) * 0.45, -6.3);
    flag.rotation.z = Math.sin(i * 2.1) * 0.18;
  }
  potFlowers(PASAR - 9.6, 2.0); potFlowers(PASAR + 9.6, 2.0);
  // MURAL RPL STUDIO awal: dinding gedung pasar di atas lapak
  muralWall(PASAR - 5.2, 8.7, -9.42, 7.6);
  // penjual di balik lapak + teman/pembeli ikut joget baju beda semua
  bg(PASAR - 6.8, -5.3, "penjual", true); bg(PASAR + 6.8, -5.3, "penjual", false);
  bg(PASAR - 7.6, 0.8, "joget"); bg(PASAR - 4.9, 2.6, "joget");
  bg(PASAR + 4.9, 2.6, "joget"); bg(PASAR + 7.6, 0.8, "joget");
  bg(PASAR - 2.6, 4.3, "joget"); bg(PASAR + 2.6, 4.3, "joget");
}
// ---------- tempat 2: warung makan duduk makan/minum (x=-24) ----------
{
  flatBox(20, 0.06, 13, "#e3d7bf", WARUNG, 0.03, -0.6);
  put(scene, box(17, 10, 0.4, "#eadfc9"), WARUNG, 5, -6.2); boxC(WARUNG, -6.2, 17, 0.5, 10);
  put(scene, signBoard("WARUNG MAKAN", 7, "#1e9e5a"), WARUNG, 8.6, -5.9);
  put(scene, box(7.5, 2.2, 1.4, "#8a5a2b"), WARUNG - 2.5, 1.1, -4.6); boxC(WARUNG - 2.5, -4.6, 7.5, 1.4, 2.2);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(7.5, 1.7, 1.3),
    new THREE.MeshStandardMaterial({ color: "#bfe3f2", transparent: true, opacity: 0.35, roughness: 0.15 }));
  put(scene, glass, WARUNG - 2.5, 3.1, -4.6);
  for (let i = 0; i < 6; i++) {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.12, 14), mat("#ffffff", 0.5));
    put(scene, plate, WARUNG - 5.6 + i * 1.25, 2.5, -4.6);
    const food = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), mat(["#d94f30", "#f2c14e", "#7fb069", "#e86a9a", "#c97e52", "#17a398"][i], 0.8));
    food.scale.y = 0.55; put(scene, food, WARUNG - 5.6 + i * 1.25, 2.66, -4.6);
  }
  // meja utama trio + bangku panjang + piring nasi berkurang + gelas + kerupuk
  mejaKayu(WARUNG, 2.0, 5.4, 1.5, 1.25);
  put(scene, box(5.4, 0.16, 0.9, "#7a4a22"), WARUNG, 0.92, 0.55);
  boxC(WARUNG, -0.38, 5.4, 0.24, 1.05);
  for (const dx of [-1.7, 0, 1.7]) {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.38, 0.12, 16), mat("#ffffff", 0.5));
    put(scene, plate, WARUNG + dx, 1.4, 1.85);
    const rice = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 9), mat("#fffaf0", 0.9));
    rice.scale.y = 0.6; rice.name = `rice${dx}`; put(scene, rice, WARUNG + dx, 1.52, 1.85);
    dynParts[rice.name] = rice;
    put(scene, box(0.34, 0.55, 0.34, "#c97e2e"), WARUNG + dx + 0.8, 1.6, 2.3);
  }
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.9, 14),
    new THREE.MeshStandardMaterial({ color: "#dfe9ee", transparent: true, opacity: 0.55, roughness: 0.2 }));
  put(scene, jar, WARUNG + 3.4, 1.8, 2.1); circC(WARUNG + 3.4, 2.1, 0.45, 2.3);
  for (let i = 0; i < 4; i++) put(scene, box(0.4, 0.08, 0.4, "#f2d06b"), WARUNG + 3.25 + (i % 2) * 0.3, 1.65 + i * 0.14, 2.1);
  // kipas angin berputar + papan menu + meja latar
  put(scene, box(0.16, 3.4, 0.16, "#3a3f4a"), WARUNG + 6.8, 1.7, -4.8); circC(WARUNG + 6.8, -4.8, 0.18);
  const fan = new THREE.Group(); fan.position.set(WARUNG + 6.8, 3.7, -4.8); scene.add(fan); dyn.fan = fan;
  for (let i = 0; i < 3; i++) { const bl = put(fan, box(0.5, 1.15, 0.06, "#bfe3f2"), 0, 0.62, 0); const holder = new THREE.Group(); holder.rotation.z = i * Math.PI * 2 / 3; fan.add(holder); holder.add(bl); bl.position.set(0, 0.62, 0); }
  kitSign(3.6, 1.6, [
    { text: "MENU HARI INI", size: 56, color: "#1e7a3c", y: 0.3 },
    { text: "nasi ayam + es teh", size: 44, color: "#444444", y: 0.68 },
  ], "#f0ede2", scene, WARUNG + 5.6, 4.6, -5.95);
  mejaKayu(WARUNG - 6.6, 1.7, 3.0, 1.3, 1.25); mejaKayu(WARUNG + 6.6, 1.7, 3.0, 1.3, 1.25);
  kursi(WARUNG - 7.3, 0.3); kursi(WARUNG - 5.9, 0.3); kursi(WARUNG + 5.9, 0.3); kursi(WARUNG + 7.3, 0.3);
  potFlowers(WARUNG - 8.8, 1.8); potFlowers(WARUNG + 8.8, 1.8);
  bg(WARUNG - 2.5, -3.2, "penjual", true);
  bg(WARUNG - 7.3, 0.3, "makan"); bg(WARUNG - 5.9, 0.3, "makan");
  bg(WARUNG + 5.9, 0.3, "makan"); bg(WARUNG + 7.3, 0.3, "makan");
}
// ---------- tempat 3: jalan kampung tracking joget (x=0) ----------
{
  flatBox(24, 0.06, 13, "#cbd9cb", JALAN, 0.03, -0.6);
  building(JALAN - 7.5, -11, 10, 11, "#e0e8eb", "#2563d8", "TOKO", "#1e9e5a");
  building(JALAN + 7.5, -11, 10, 12, "#eadfc9", "#b3262e", "KOPERASI", "#2563d8");
  // gerobak bakso + bangku + lampu jalan + pot + sepeda parkir
  mejaKayu(JALAN - 8.2, -2.6, 3.0, 1.5, 1.5);
  put(scene, box(3.2, 0.14, 1.9, "#d8232a"), JALAN - 8.2, 3.1, -2.6);
  for (const sx of [-1.4, 1.4]) put(scene, box(0.13, 1.7, 0.13, "#6b4a33"), JALAN - 8.2 + sx, 2.3, -3.3);
  const potBakso = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.6, 0.85, 16), mat("#9aa7b1", 0.35));
  put(scene, potBakso, JALAN - 8.7, 2.0, -2.6);
  for (let i = 0; i < 4; i++) put(scene, box(0.4, 0.5, 0.4, ["#e86a9a", "#f2c14e", "#17a398", "#d94f30"][i]), JALAN - 7.6 + (i % 2) * 0.55, 1.85, -2.9 + Math.floor(i / 2) * 0.6);
  kursi(JALAN + 8.2, -3.4); mejaKayu(JALAN + 8.2, -2.0, 2.4, 1.2, 1.3);
  for (const lx of [-5.5, 5.5]) {
    put(scene, box(0.18, 5.4, 0.18, "#3a3f4a"), JALAN + lx, 2.7, -4.2); circC(JALAN + lx, -4.2, 0.18);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), mat("#ffe9b0", 0.4));
    put(scene, lamp, JALAN + lx, 5.6, -4.2);
  }
  potFlowers(JALAN - 10.4, 1.6); potFlowers(JALAN + 10.4, 1.6);
  // sepeda parkir (roda, rangka, keranjang) collider segment
  const bike = new THREE.Group(); bike.position.set(JALAN + 6.4, 0, 3.9); scene.add(bike); dyn.bike = bike;
  for (const wx of [-1.05, 1.05]) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.09, 10, 28), mat("#23262e", 0.7));
    put(bike, tire, wx, 0.78, 0);
    for (let i = 0; i < 3; i++) { const sp = put(bike, box(0.05, 1.4, 0.05, "#c8d2da"), wx, 0.78, 0); sp.rotation.z = i * Math.PI / 3; }
  }
  const bar1 = put(bike, box(2.0, 0.11, 0.11, "#2563d8"), 0, 1.55, 0); bar1.rotation.z = 0.1;
  put(bike, box(0.75, 0.16, 0.5, "#6b4a33"), -0.55, 1.95, 0);
  put(bike, box(0.11, 0.11, 1.15, "#3a3f4a"), 1.12, 2.28, 0);
  put(bike, box(0.85, 0.6, 0.85, "#c97e2e"), 1.55, 1.75, 0);
  segC(JALAN + 5.3, 3.9, JALAN + 7.5, 3.9, 0.3, 1.2);
  // tetangga pinggir jalan ikut joget baju beda semua
  bg(JALAN - 8.2, -0.6, "joget"); bg(JALAN - 3.4, -3.2, "joget");
  bg(JALAN + 3.4, -3.2, "joget"); bg(JALAN + 8.6, -0.4, "joget");
  bg(JALAN + 8.2, -3.4, "dudukjalan");
}
// ---------- tempat 4: teras duduk nonton TV (x=24) ----------
{
  flatBox(20, 0.06, 13, "#d5cdbb", TERAS, 0.03, -0.6);
  put(scene, box(17, 10, 0.4, "#eadfc9"), TERAS, 5, -6.2); boxC(TERAS, -6.2, 17, 0.5, 10);
  for (const sx of [-7.5, 7.5]) { put(scene, box(0.35, 6.8, 0.35, "#6b4a33"), TERAS + sx, 3.4, 3.4); circC(TERAS + sx, 3.4, 0.3); }
  const roof = put(scene, box(17, 0.25, 5.2, "#b3262e"), TERAS, 7.1, 1.2); roof.rotation.x = 0.16;
  put(scene, box(6.4, 0.18, 1.25, "#7a4a22"), TERAS, 0.95, 0.2); boxC(TERAS, -0.68, 6.4, 0.24, 1.05);
  put(scene, box(6.4, 1.5, 0.16, "#8a5a2b"), TERAS, 1.8, -0.45);
  for (const sx of [-2.9, 2.9]) put(scene, box(0.18, 0.95, 1.1, "#6b4a33"), TERAS + sx, 0.48, 0.2);
  mejaKayu(TERAS, 2.1, 3.6, 1.2, 1.05);
  for (let i = 0; i < 3; i++) put(scene, box(0.34, 0.5, 0.34, ["#c97e2e", "#e86a9a", "#17a398"][i]), TERAS - 1.1 + i * 1.1, 1.38, 2.1);
  // TV menyala: layar joget berubah warna + siluet penari di layar
  put(scene, box(4.6, 2.9, 0.35, "#23262e"), TERAS + 6.4, 3.1, 3.4).rotation.y = -0.9; boxC(TERAS + 6.4, 3.4, 4.2, 0.6, 4.6);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 2.4),
    new THREE.MeshBasicMaterial({ color: "#7fc4e8", toneMapped: false }));
  screen.position.set(TERAS + 6.24, 3.1, 3.53); screen.rotation.y = -0.9; scene.add(screen); dynParts.tvScreen = screen;
  const sil1 = put(scene, box(0.8, 1.7, 0.06, "#2a3a5e"), TERAS + 5.64, 2.85, 2.86); sil1.rotation.y = -0.9; dynParts.tvSil1 = sil1;
  const sil2 = put(scene, box(0.55, 1.05, 0.06, "#5e2a3a"), TERAS + 6.54, 2.55, 3.99); sil2.rotation.y = -0.9; dynParts.tvSil2 = sil2;
  const silH1 = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), mat("#2a3a5e", 0.8));
  put(scene, silH1, TERAS + 5.64, 3.95, 2.86); dynParts.tvSilH1 = silH1;
  const silH2 = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), mat("#5e2a3a", 0.8));
  put(scene, silH2, TERAS + 6.54, 3.3, 3.99); dynParts.tvSilH2 = silH2;
  put(scene, box(0.5, 1.6, 0.5, "#6b4a33"), TERAS + 5.2, 0.8, 3.9); put(scene, box(0.5, 1.6, 0.5, "#6b4a33"), TERAS + 7.6, 0.8, 2.9);
  kursi(TERAS - 5.6, 0.6); kursi(TERAS - 7.2, 2.4);
  potFlowers(TERAS - 8.2, 1.8); potFlowers(TERAS + 8.6, -1.6);
  // jemuran + sapu + ember (benda harian teras)
  segC(TERAS - 8.4, -3.6, TERAS - 4.6, -3.6, 0.08, 4.4);
  put(scene, box(3.8, 0.06, 0.06, "#8a5a2b"), TERAS - 6.5, 4.35, -3.6);
  for (let i = 0; i < 3; i++) put(scene, box(0.95, 1.25, 0.07, ["#17a398", "#e86a9a", "#f2c14e"][i]), TERAS - 7.7 + i * 1.25, 3.68, -3.6);
  const broom = put(scene, box(0.09, 2.6, 0.09, "#8a5a2b"), TERAS + 4.4, 1.3, -3.4); broom.rotation.z = 0.22; circC(TERAS + 4.4, -3.4, 0.16);
  put(scene, box(0.55, 0.7, 0.35, "#d9b45a"), TERAS + 4.75, 0.35, -3.4);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.4, 0.75, 14), mat("#2563d8", 0.7));
  put(scene, bucket, TERAS - 4.2, 0.38, 3.2); circC(TERAS - 4.2, 3.2, 0.5, 0.8);
  // MURAL RPL STUDIO tengah: tembok teras kanan atas
  muralWall(TERAS + 4.9, 6.4, -5.92, 6.2);
  bg(TERAS - 5.6, 0.6, "nonton"); bg(TERAS - 7.2, 2.4, "nonton", true);
  bg(TERAS + 4.6, -1.6, "nonton2");
}
// ---------- tempat 5: panggung kampung DJ finale (x=48) ----------
{
  flatBox(24, 0.06, 16, "#e8dcc4", PANGGUNG, 0.03, -0.4);
  building(PANGGUNG - 13, -11, 9, 10, "#e0e8eb", "#2563d8");
  building(PANGGUNG + 13, -11, 9, 10, "#eadfc9", "#1e9e5a");
  // panggung rendah + backdrop + banner
  put(scene, box(13, 0.55, 5.2, "#8a5a2b"), PANGGUNG, 0.28, -2.6); boxC(PANGGUNG, -2.6, 13, 5.2, 0.5);
  put(scene, box(14, 7.6, 0.4, "#2e3a52"), PANGGUNG, 4.35, -5.6); boxC(PANGGUNG, -5.6, 14, 0.5, 8.2);
  put(scene, signBoard("PANGGUNG KAMPUNG", 10, "#6a2fb8"), PANGGUNG, 7.3, -5.35);
  for (const sx of [-6.6, 6.6]) { put(scene, box(0.24, 7.6, 0.24, "#6b4a33"), PANGGUNG + sx, 3.8, -5.2); circC(PANGGUNG + sx, -5.2, 0.22); }
  for (let i = 0; i < 14; i++) {
    const flag = put(scene, box(0.55, 0.7, 0.05, ["#e86a9a", "#f2c14e", "#17a398", "#2563d8"][i % 4]),
      PANGGUNG - 6.5 + i * 1.0, 6.35 - Math.sin(i / 13 * Math.PI) * 0.45, -5.25);
    flag.rotation.z = Math.sin(i * 2.1) * 0.18;
  }
  // speaker stack kiri-kanan + lampu panggung berputar (kerucut cahaya)
  for (const sx of [-5.6, 5.6]) {
    put(scene, box(1.7, 2.1, 1.4, "#23262e"), PANGGUNG + sx, 1.6, -3.6);
    put(scene, box(1.45, 1.7, 1.25, "#2e333d"), PANGGUNG + sx, 3.5, -3.6);
    boxC(PANGGUNG + sx, -3.6, 1.7, 1.4, 4.4);
    for (const wy of [1.6, 3.5]) {
      const coneSp = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.3, 0.18, 20), mat("#4a5568", 0.5));
      coneSp.rotation.x = Math.PI / 2; put(scene, coneSp, PANGGUNG + sx, wy, -2.85);
    }
  }
  const beams: THREE.Mesh[] = [];
  const beamCols = ["#e5488c", "#17a398", "#f2c14e", "#2563d8"];
  [-4.6, -1.6, 1.6, 4.6].forEach((dx, i) => {
    put(scene, box(0.55, 0.55, 0.55, "#23262e"), PANGGUNG + dx, 6.55, -4.9);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.7, 7.5, 18, 1, true),
      new THREE.MeshBasicMaterial({ color: beamCols[i], transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    beam.position.set(PANGGUNG + dx, 3.4, -3.2); scene.add(beam); beams.push(beam);
  });
  dynParts.beams = beams as unknown as THREE.Object3D;
  // meja turntable DJ: 2 piringan berputar + mixer + laptop + mikrofon stand
  mejaKayu(PANGGUNG, -1.7, 4.6, 1.15, 1.5);
  const discs: THREE.Group[] = [];
  for (const dx of [-1.35, 1.35]) {
    put(scene, box(1.55, 0.22, 1.0, "#2e333d"), PANGGUNG + dx, 1.68, -1.7);
    const disc = new THREE.Group(); disc.position.set(PANGGUNG + dx, 1.84, -1.7); scene.add(disc);
    const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.07, 28), mat("#17161a", 0.35));
    disc.add(platter);
    const label = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.09, 20), mat(dx < 0 ? "#e5488c" : "#17a398", 0.5));
    disc.add(label);
    put(disc, box(0.1, 0.1, 0.1, "#ffffff"), 0.4, 0.05, 0);
    discs.push(disc);
  }
  dynParts.discs = discs as unknown as THREE.Object3D;
  put(scene, box(1.1, 0.2, 0.95, "#3a3f4a"), PANGGUNG, 1.68, -1.7); // mixer
  for (let i = 0; i < 4; i++) put(scene, box(0.14, 0.1, 0.3, ["#e5488c", "#f2c14e", "#17a398", "#2563d8"][i]), PANGGUNG - 0.36 + i * 0.24, 1.82, -1.7);
  const laptopBase = put(scene, box(1.05, 0.09, 0.8, "#c8d2da"), PANGGUNG + 2.55, 1.62, -2.15);
  laptopBase.rotation.y = -0.4;
  const laptopScreen = put(scene, box(1.05, 0.78, 0.07, "#7fc4e8"), PANGGUNG + 2.7, 2.02, -2.42);
  laptopScreen.rotation.set(-0.25, -0.4, 0);
  potFlowers(PANGGUNG - 8.6, 2.2); potFlowers(PANGGUNG + 8.6, 2.2);
  // MURAL RPL STUDIO akhir: backdrop panggung kanan atas
  muralWall(PANGGUNG + 4.6, 5.15, -5.32, 5.6);
  // teman-teman finale ikut joget: baju model/warna/corak beda semua
  const FRIEND_OUTFITS = ["B014", "B067", "B098", "B137", "B172", "B221", "B254", "B368"];
  const friendPos: [number, number][] = [
    [-8.2, 0.8], [-6.2, 2.8], [-4.2, 0.6], [4.2, 0.6],
    [6.2, 2.8], [8.2, 0.8], [-8.6, 3.6], [8.6, 3.6],
  ];
  friendPos.forEach(([dx, z], i) => bg(PANGGUNG + dx, z, "teman", i % 2 === 1, FRIEND_OUTFITS[i], 1.02));
}

// ---------- tokoh: 3 aktor main (Bagas = DJ) ----------
interface Actor {
  c: Character; seed: number; body: Body; ry: number; pose: Pose; placed: boolean;
  blob: THREE.Mesh; scale: number; walking: boolean; walk: WalkState;
  rig: ExpressionRig; hairGroup: THREE.Group; lastEmo: Emotion2 | "";
  cheek: number; breath: number; headTilt: number; hairSway: number;
  holdArm: "L" | "R" | null; rank: number;
  speaking: boolean; lineAge: number; lookYaw: number; energy: number; eyeYaw: number;
  dispPose?: Pose; poseFrom?: Pose; poseTarget?: Pose; poseT: number;
  vx: number; vz: number; ryDisp?: number; prevPos?: { x: number; z: number };
  yOff: number; dancing: boolean; dancePhase: number;
}
const world = new PhysicsWorld({ gravity: -9.8, restitution: 0.38, friction: 0.8, springK: 90, springC: 17, maxSpeed: 8 });
let simTime = 0, simInit = false;
const allActors: Actor[] = [];
function actor(kind: "ours" | "girl", hairCode: string, outfitCode: string | null, scale: number, skin = SKIN_PEACH, shirtCol = "#f1eee6"): Actor {
  const style = hairStyleByCode(hairCode);
  const hairGroup = new THREE.Group();
  const c = new Character(kind, {
    skin, shirt: shirtCol, pants: "#3a3f4a", brow: style.brow,
    hair: (h) => { buildHairStyle(hairGroup, style); h.add(hairGroup); },
  });
  if (outfitCode) applyOutfit(c, outfitByCode(outfitCode));
  c.root.scale.setScalar(scale); scene.add(c.root);
  const seed = allActors.length * 1.7 + 0.3;
  const rig = new ExpressionRig(Math.round(seed * 10) + 3); rig.attach(c.head);
  const body = world.addBody({ id: `a${allActors.length}`, pos: { x: 0, z: 99 }, radius: 0.6 * scale, height: 3.6 * scale, mass: scale });
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.6 * scale, 18),
    new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.18, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.22; scene.add(blob);
  const a: Actor = { c, seed, body, ry: 0, pose: sBase(), placed: false, blob, scale,
    walking: false, walk: newWalkState(allActors.length), rig, hairGroup, lastEmo: "",
    cheek: 0.25, breath: 0, headTilt: 0, hairSway: 0, holdArm: null, rank: allActors.length,
    poseT: 1, speaking: false, lineAge: 0, lookYaw: 0, energy: 1, eyeYaw: 0, vx: 0, vz: 0, yOff: 0,
    dancing: false, dancePhase: allActors.length * 1.05 };
  allActors.push(a); return a;
}
const joko = actor("ours", "H149", "B052", 0.98, "#d99a68");
const wulan = actor("girl", "H131", "B183", 0.94, "#f2b98c");
const bagas = actor("ours", "H138", null, 1.06, "#c97e52", "#c97e52"); // shirt=kulit: bahu singlet telanjang // DJ singlet custom di bawah
joko.holdArm = null; wulan.holdArm = "L"; bagas.holdArm = "L";

// DJ Bagas: singlet tanpa lengan (lengan kulit telanjang) + celana +
// sepatu + KALUNG EMAS BESAR di dada mengikuti badan (grup torso),
// rantai di depan permukaan dada, liontin besar berkilau, tidak
// menembus dada/tangan. Kilau bintang hanya sebentar di puncak/insert.
const necklaceSparkles: THREE.Mesh[] = [];
{
  const c = bagas.c;
  // singlet: badan ungu motif bintang sederhana + lis emas, bahu terbuka
  put(c.torso, box(1.3, 1.24, 0.84, "#6a2fb8", 0.15), 0, 0.64, 0);
  put(c.torso, box(1.32, 0.16, 0.86, "#f2c14e", 0.04), 0, 0.1, 0);       // lis bawah
  put(c.torso, box(0.62, 0.12, 0.06, "#f2c14e", 0.02), 0, 1.22, 0.43);  // kerah singlet
  for (const [sx, sy] of [[-0.38, 0.95], [0.34, 0.78], [-0.2, 0.45], [0.42, 0.32]] as const)
    put(c.torso, box(0.2, 0.2, 0.05, "#f2c14e", 0.02), sx, sy, 0.44).rotation.z = 0.6; // bintang
  for (const sd of [-1, 1]) // tali bahu singlet sempit, lengan bebas
    put(c.torso, box(0.3, 0.34, 0.6, "#6a2fb8", 0.08), sd * 0.5, 1.22, 0);
  // celana + sepatu
  put(c.hips, box(1.1, 0.4, 0.68, "#23262e", 0.08), 0, 0.02, 0);
  for (const leg of c.legs) {
    put(leg.s, box(0.52, 0.8, 0.58, "#23262e", 0.08), 0, -0.36, 0);
    put(leg.e, box(0.51, 0.7, 0.56, "#2e333d", 0.08), 0, -0.34, 0);
    put(leg.a, box(0.54, 0.22, 0.76, "#f2c14e", 0.07), 0, 0.01, 0.09);
  }
  // kalung emas besar: rantai torus tebal + liontin cakram + permata
  const gold = new THREE.MeshStandardMaterial({ color: "#f5c542", metalness: 0.85, roughness: 0.22, emissive: "#7a5200", emissiveIntensity: 0.35 });
  const chain = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.075, 12, 36), gold);
  chain.position.set(0, 1.02, 0.42); chain.rotation.x = 0.38; c.torso.add(chain);
  for (let i = 0; i < 9; i++) { // mata rantai besar mengelilingi leher-dada
    const a = (i / 9) * Math.PI * 2;
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.04, 8, 16), gold);
    link.position.set(Math.cos(a) * 0.46, 1.02 + Math.sin(a) * 0.44, 0.42 + Math.sin(a) * 0.17);
    link.rotation.set(0.38, a, 0); c.torso.add(link);
  }
  const pendant = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 24), gold);
  pendant.rotation.x = Math.PI / 2 - 0.38; pendant.position.set(0, 0.52, 0.62); c.torso.add(pendant);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.17),
    new THREE.MeshStandardMaterial({ color: "#e5488c", metalness: 0.3, roughness: 0.15, emissive: "#8e1d4e", emissiveIntensity: 0.7 }));
  gem.position.set(0, 0.52, 0.72); c.torso.add(gem);
  dynParts.pendantGem = gem;
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.09),
      new THREE.MeshBasicMaterial({ color: "#fff3b0", transparent: true, opacity: 0, toneMapped: false }));
    const a = i / 6 * Math.PI * 2;
    sp.position.set(Math.cos(a) * 0.55, 0.72 + Math.sin(a) * 0.5, 0.78);
    c.torso.add(sp); necklaceSparkles.push(sp);
  }
}
for (const [i, st] of bgs.entries())
  st.body = world.addBody({ id: `bg${i}`, pos: { x: st.x, z: st.z }, radius: 0.6 * st.scale, height: 3.5 * st.scale, mass: 0.9 });
const catBody = world.addBody({ id: "cat", pos: { x: 32.5, z: 3.6 }, radius: 0.55, height: 1.25, mass: 0.45 });
let catTx = 32.5, catTz = 3.6, catPrevTx = 32.5, catPrevTz = 3.6;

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
// keranjang belanja Wulan di pasar (sayur di dalam, gagang di tangan)
const basket = new THREE.Group(); scene.add(basket);
put(basket, box(0.95, 0.62, 0.7, "#c97e2e"), 0, -0.45, 0);
put(basket, box(1.02, 0.12, 0.76, "#a8663c"), 0, -0.12, 0);
for (let i = 0; i < 4; i++) {
  const veg = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mat(["#7fb069", "#d94f30", "#f2c14e", "#e86a9a"][i], 0.8));
  put(basket, veg, -0.32 + i * 0.22, 0.02, (i % 2) * 0.24 - 0.12);
}
put(basket, box(0.08, 0.55, 0.08, "#8a5a2b"), -0.42, 0.16, 0); put(basket, box(0.08, 0.55, 0.08, "#8a5a2b"), 0.42, 0.16, 0);
put(basket, box(0.92, 0.08, 0.08, "#8a5a2b"), 0, 0.44, 0);
addFingers(basket, 0, 0.44, 0.09, "#f2b98c", 0.09);
// sendok makan Joko + gelas teh Wulan di warung
function spoonProp(len: number, col: string) {
  const g = new THREE.Group(); scene.add(g);
  put(g, box(0.07, len, 0.07, col), 0, len / 2, 0);
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 9), mat(col, 0.35));
  bowl.scale.set(1, 1.35, 0.45); put(g, bowl, 0, len + 0.14, 0);
  return g;
}
const spoon = spoonProp(0.62, "#c8d2da"); addFingers(spoon, 0, 0.05, 0.08, "#d99a68", 0.07);
const glassTea = new THREE.Group(); scene.add(glassTea);
const glassMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.52, 14),
  new THREE.MeshStandardMaterial({ color: "#dfe9ee", transparent: true, opacity: 0.5, roughness: 0.2 }));
put(glassTea, glassMesh, 0, 0.1, 0);
const teaMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.18, 0.4, 14), mat("#c97e2e", 0.5));
put(glassTea, teaMesh, 0, 0.06, 0); dynParts.tea = teaMesh;
addFingers(glassTea, 0, -0.12, 0.24, "#f2b98c", 0.09);
// remote Bagas di teras
const remote = new THREE.Group(); scene.add(remote);
put(remote, box(0.34, 0.85, 0.1, "#23262e"), 0, 0, 0);
put(remote, box(0.16, 0.16, 0.05, "#d8232a"), 0, 0.28, 0.07);
for (let i = 0; i < 3; i++) put(remote, box(0.2, 0.09, 0.05, "#c8d2da"), 0, 0.02 - i * 0.18, 0.07);
addFingers(remote, 0, -0.32, 0.1, "#c97e52", 0.08);
// mikrofon DJ Bagas di panggung
const mic = new THREE.Group(); scene.add(mic);
put(mic, box(0.13, 0.72, 0.13, "#23262e"), 0, 0.1, 0);
const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), mat("#4a5568", 0.45));
put(mic, micHead, 0, 0.58, 0);
put(mic, box(0.3, 0.12, 0.3, "#e5488c"), 0, 0.38, 0);
addFingers(mic, 0, -0.12, 0.11, "#c97e52", 0.08);
// confetti puncak drop/hook saja sebentar
const confetti: THREE.Mesh[] = [];
for (let i = 0; i < 80; i++) {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.11),
    new THREE.MeshBasicMaterial({ color: ["#e86a9a", "#f2c14e", "#17a398", "#2563d8"][i % 4], side: THREE.DoubleSide, transparent: true, opacity: 0.95 }));
  p.visible = false; scene.add(p); confetti.push(p);
}

// ---------- posisi aktor per tempat ----------
function segIdx(t: number): number {
  if (t < 18) return 0; if (t < 34) return 1; if (t < 52) return 2;
  if (t < 68) return 3; return 4;
}
function setPos(t: number, k: string): [number, number] {
  const s = segIdx(t);
  const sway = Math.sin(t * BEAT * Math.PI + (k === "wulan" ? 1.05 : k === "bagas" ? 2.1 : 0)) * 0.16;
  if (k === "joko") {
    if (s === 0) return [PASAR + sway, 1.1];
    if (s === 1) return [WARUNG - 1.7, 0.55];
    if (s === 2) { const u = seg(t, 34.2, 51.4); return [lerp(JALAN - 6.2, JALAN + 5.6, u), 1.5]; }
    if (s === 3) return [TERAS - 1.7, 0.2];
    const u = seg(t, 85.2, 86.2); // CTA maju ke tengah depan panggung
    return [lerp(PANGGUNG - 2.7, PANGGUNG, u), lerp(1.7, 2.4, u)];
  }
  if (k === "wulan") {
    if (s === 0) return [PASAR - 2.5 + sway, 0.5];
    if (s === 1) return [WARUNG, 0.55];
    if (s === 2) { const u = seg(t, 34.2, 51.4); return [lerp(JALAN - 8.4, JALAN + 3.4, u), 0.5]; }
    if (s === 3) return [TERAS, 0.2];
    const u = seg(t, 85.2, 86.2);
    return [lerp(PANGGUNG + 2.7, PANGGUNG + 2.9, u), lerp(1.7, 1.9, u)];
  }
  // bagas DJ
  if (s === 0) return [PASAR + 2.5 + sway, 0.5];
  if (s === 1) return [WARUNG + 1.7, 0.55];
  if (s === 2) { const u = seg(t, 34.2, 51.4); return [lerp(JALAN - 4.0, JALAN + 7.8, u), 2.5]; }
  if (s === 3) return [TERAS + 1.7, 0.2];
  return [PANGGUNG, -3.05]; // di balik turntable, di atas panggung
}
function yOffOf(t: number, k: string): number {
  return k === "bagas" && segIdx(t) === 4 ? 0.55 : 0;
}

// ---------- properti hidup + latar/teman beraksi ----------
function applyProps(t: number, idx: number) {
  const S = STARTS; const s = segIdx(t);
  dyn.sun.visible = t > 60.4 && t < 64.6;              // senja sebentar saja
  dyn.sunRays.rotation.z = t * 0.05;
  const bp = birdPos(t); const birdOn = t > 42.6 && t < 45.8;
  [dyn.bird, dyn.bird2, dyn.bird3].forEach((b, bi) => {
    b.visible = birdOn; if (!birdOn) return;
    b.position.set(bp[0] - bi * 2.1, bp[1] + bi * 0.85, bp[2] - bi * 0.9);
    b.rotation.y = Math.PI / 2 - 0.18; b.rotation.z = Math.sin(t * 2.2 + bi) * 0.08;
    (b.userData.wings as THREE.Group[]).forEach((w, wi) => {
      w.rotation.x = (wi === 0 ? -1 : 1) * Math.sin(t * 11 + bi * 1.3) * 0.75;
    });
  });
  const cat = dyn.cat; cat.visible = t > 56.0 && t < 67.8;
  if (cat.visible) {
    const cp = catPos(t), cp2 = catPos(Math.min(94.9, t + 0.12));
    catTx = cp[0]; catTz = cp[2];
    const dx = cp2[0] - cp[0], dz = cp2[2] - cp[2];
    // sesudah tiba kucing ikut goyang kecil mengikuti irama
    cat.rotation.y = Math.hypot(dx, dz) > 0.001 ? Math.atan2(-dz, dx) : -2.2 + Math.sin(t * BEAT * Math.PI) * 0.18;
    const trot = t < 59.2 ? Math.sin(t * 10) * 0.55 : Math.sin(t * BEAT * Math.PI * 2) * 0.22;
    (cat.userData.legs as THREE.Group[]).forEach((leg, li) => { leg.rotation.z = (li % 2 ? -trot : trot); });
    dyn.catTail.rotation.y = Math.sin(t * BEAT * Math.PI) * 0.55;
    dyn.catHead.rotation.z = Math.sin(t * BEAT * Math.PI + 0.5) * 0.16;
  }
  // warung: nasi berkurang, teh berkurang, kipas berputar
  const eatU = s === 1 ? seg(t, S[5], S[8] + 2.6) : s > 1 ? 1 : 0;
  for (const nm of ["rice-1.7", "rice0", "rice1.7"]) {
    const r = dynParts[nm] as THREE.Mesh; const sc = 1 - eatU * 0.6; r.scale.set(sc, 0.6 * sc, sc);
  }
  const tea = dynParts.tea as THREE.Mesh; tea.scale.y = 1 - eatU * 0.55; tea.position.y = 0.06 - eatU * 0.1;
  dyn.fan.rotation.z = t * 9;
  // TV menyala berubah + siluet penari di layar ikut goyang
  (dynParts.tvScreen as THREE.Mesh).material = new THREE.MeshBasicMaterial({
    color: ["#7fc4e8", "#a8dcb0", "#f2d06b", "#e8a8c8"][Math.floor(t / 1.1) % 4], toneMapped: false });
  const tvBounce = Math.abs(Math.sin(t * BEAT * Math.PI)) * 0.22;
  (dynParts.tvSil1 as THREE.Mesh).position.y = 2.85 + tvBounce;
  (dynParts.tvSilH1 as THREE.Mesh).position.y = 3.95 + tvBounce;
  (dynParts.tvSil2 as THREE.Mesh).position.y = 2.55 + Math.abs(Math.cos(t * BEAT * Math.PI)) * 0.18;
  (dynParts.tvSilH2 as THREE.Mesh).position.y = 3.3 + Math.abs(Math.cos(t * BEAT * Math.PI)) * 0.18;
  // panggung: piringan turntable berputar, lampu beam menyapu irama
  (dynParts.discs as unknown as THREE.Group[]).forEach((d, i) => { d.rotation.y = t * (i ? -7.5 : 7.5); });
  (dynParts.beams as unknown as THREE.Mesh[]).forEach((beam, i) => {
    beam.rotation.z = Math.sin(t * BEAT * Math.PI + i * 1.57) * 0.42;
    beam.rotation.x = Math.cos(t * BEAT * Math.PI * 0.5 + i) * 0.2;
    (beam.material as THREE.MeshBasicMaterial).opacity = s === 4 ? 0.13 + Math.abs(Math.sin(t * BEAT * Math.PI + i)) * 0.12 : 0.05;
  });
  // kilau kalung emas: insert + drop + CTA saja sebentar
  const sparkleOn = (t > 70.4 && t < 72.6) || (t > 81.8 && t < 83.6) || (t > 91.5 && t < 93.5);
  necklaceSparkles.forEach((sp, i) => {
    const pulse = sparkleOn ? Math.max(0, Math.sin(t * 9 + i * 1.7)) : 0;
    (sp.material as THREE.MeshBasicMaterial).opacity = pulse * 0.95;
    sp.scale.setScalar(0.6 + pulse * 1.5); sp.rotation.y = t * 6 + i;
  });
  (dynParts.pendantGem as THREE.Mesh).rotation.y = t * 2.2;
  // confetti hook + drop terakhir + penutup
  const confettiOn = t < 3.6 || (t > 81.8 && t < 85.6) || t > 92.2;
  confetti.forEach((p, i) => {
    p.visible = confettiOn; if (!confettiOn) return;
    const cx = s === 4 ? PANGGUNG : PASAR;
    const fall = (t * 0.32 + i * 0.29) % 1;
    p.position.set(cx - 7 + ((i * 1.53) % 14) + Math.sin(t * 1.6 + i) * 0.5, 8.8 - fall * 8.4, 1.2 + ((i * 0.71) % 3.4));
    p.rotation.set(t * 1.8 + i, t * 1.3 + i * 2, i);
  });

  // latar/teman: joget heboh mengikuti irama, reaksi bertahap
  bgs.forEach((st, i) => {
    const delay = (i % 7) * 0.11 + Math.floor(i / 7) * 0.06;
    let pose: Pose, emo: Emotion2 = "happy", ox = 0, oz = 0, bob = 0;
    const danceAmp = st.role === "teman" ? 1.05 : 0.9;
    if (st.role === "joget" || st.role === "teman") {
      // teman ikut joget bersama, fase bergeser bertahap antar teman
      pose = dancePose(t - delay * 0.35, st.phase, danceAmp);
      emo = EMO_CYCLE[(idx + i) % 7];
      ox = Math.sin(t * BEAT * Math.PI + st.phase) * 0.14;
      bob = 0;
    } else if (st.role === "penjual") {
      const serve = 0.5 + 0.5 * Math.sin(t * 2.6 + st.phase);
      pose = blendPoseOvershoot(idlePose, trayPose, 0.8);
      // penjual ikut goyang bahu mengikuti irama
      pose.torso = [pose.torso[0], Math.sin(t * BEAT * Math.PI + st.phase) * 0.16, Math.sin(t * BEAT * Math.PI + st.phase) * 0.1];
      pose.head = [Math.sin(t * BEAT * Math.PI * 2 + st.phase) * 0.1, 0, 0.05];
      emo = "laugh"; bob = serve * 0.05; ox = Math.sin(t * 0.9 + st.phase) * 0.55;
    } else if (st.role === "makan" || st.role === "nonton" || st.role === "dudukjalan") {
      const cyc = 0.5 + 0.5 * Math.sin(t * 1.9 + st.phase * 2.3);
      pose = st.role === "makan" ? blendPoseOvershoot(sitPose, eatPose, cyc) : sitPose;
      // duduk tetap goyang kecil mengikuti irama (selingan hidup)
      pose.torso = [pose.torso[0], Math.sin(t * BEAT * Math.PI + st.phase) * 0.13, Math.sin(t * BEAT * Math.PI + st.phase) * 0.09];
      pose.head = [Math.sin(t * BEAT * Math.PI * 2 + st.phase) * 0.09, Math.sin(t * 0.8 + st.phase) * 0.2, 0.04];
      emo = EMO_CYCLE[(idx + i + 1) % 7];
      bob = Math.abs(Math.sin(t * BEAT * Math.PI + st.phase)) * 0.035;
    } else { // nonton2 berdiri tepuk + goyang
      pose = clapPose;
      pose.torso = [pose.torso[0], Math.sin(t * BEAT * Math.PI + st.phase) * 0.15, Math.sin(t * BEAT * Math.PI + st.phase) * 0.1];
      emo = "laugh"; ox = Math.sin(t * 0.55 + st.phase) * 0.4;
      bob = Math.abs(Math.sin(t * BEAT * Math.PI + st.phase)) * 0.05;
    }
    st.tx = st.x + ox; st.tz = st.z + oz; st.bob = bob;
    const m = livingMotion(pose, t, { seed: st.seed, speaking: false,
      lineAge: Math.max(0, t - S[idx] - delay), lookYaw: 0.15, energy: 0.95, holdArm: null });
    const dp = m.pose; dp.hipY += bob;
    const fdt = 1 / 24;
    const vx = st.prevTx === undefined ? 0 : (st.tx - st.prevTx) / fdt;
    const vz = st.prevTz === undefined ? 0 : (st.tz - st.prevTz) / fdt;
    st.vx = vx; st.vz = vz;
    st.prevTx = st.tx; st.prevTz = st.tz;
    st.c.setPose(dp); st.c.root.rotation.y = Math.sin(t * BEAT * Math.PI + st.phase) * 0.1;
    st.c.root.scale.set(st.scale * m.squashX, st.scale * m.squashY, st.scale * m.squashX);
    if (st.lastEmo !== emo) { st.rig.setEmotion(emo, 180, t); st.lastEmo = emo; }
    const fr = st.rig.update(t, { gx: Math.sin(t * 0.9 + st.phase) * 0.35, gy: -0.08 }, false);
    st.c.drawFace(fr.face); st.c.setPuff(fr.cheek * 0.16); st.hairGroup.rotation.z = fr.hairSway;
  });
}

const LEAD = 17 / 90;
function place(a: Actor, x: number, z: number, ry: number, pose: Pose, yOff = 0, dancing = false) {
  const jump = Math.hypot(x - a.body.pos.x, z - a.body.pos.z);
  if (!a.placed || jump > 3.2) { a.body.pos.x = x; a.body.pos.z = z; a.body.vel.x = 0; a.body.vel.z = 0; }
  a.body.y = yOff + 0.03; a.body.vy = 0;
  a.body.target = { x: x + a.vx * LEAD, z: z + a.vz * LEAD }; a.body.hopHeight = 0;
  a.ry = ry; a.pose = pose; a.placed = true; a.walking = false; a.c.root.visible = true; a.yOff = yOff;
  a.dancing = dancing;
}
function placeWalk(a: Actor, x: number, z: number, ry: number) {
  place(a, x, z, ry, dancePose(0, a.dancePhase, 0.85), 0, true);
  a.walking = true; a.walk.arms = "swing";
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
  world.setStatics(statics);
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
  if (penNow > 0.02) {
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
      } else if (st.kind === "segment") {
        const vx2 = st.bx - st.ax, vz2 = st.bz - st.az;
        const u = Math.max(0, Math.min(1, ((b.pos.x - st.ax) * vx2 + (b.pos.z - st.az) * vz2) / (vx2 * vx2 + vz2 * vz2 || 1)));
        pen = b.radius + st.radius - Math.hypot(b.pos.x - (st.ax + vx2 * u), b.pos.z - (st.az + vz2 * u));
      }
      if (pen > 0.02) det.push(`${b.id}@${b.pos.x.toFixed(2)},${b.pos.z.toFixed(2)} r${b.radius.toFixed(2)} pen${pen.toFixed(3)} ${JSON.stringify(st)}`);
    }
    // pasangan kapsul juga
    for (let i = 0; i < world.bodies.length; i++) for (let j = i + 1; j < world.bodies.length; j++) {
      const a = world.bodies[i], b = world.bodies[j];
      const pen = a.radius + b.radius - Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z);
      if (pen > 0.02) det.push(`${a.id}@${a.pos.x.toFixed(2)},${a.pos.z.toFixed(2)} vs ${b.id}@${b.pos.x.toFixed(2)},${b.pos.z.toFixed(2)} pen${pen.toFixed(3)}`);
    }
    (window as any).__penDetail = det;
  }
  (window as any).__physStats = { maxPenetration: worstPen, collisions: world.collisions,
    bodies: world.bodies.length, statics: world.statics.length, worst: (window as any).__physWorst };
  for (const st of bgs) st.c.root.position.set(st.body!.pos.x, st.body!.y + st.bob * 0.6, st.body!.pos.z);
  if (catOn) dyn.cat.position.set(catBody.pos.x, Math.abs(Math.sin(t * 9)) * (t < 59.2 ? 0.05 : 0.03), catBody.pos.z);
  for (const a of allActors) {
    if (!a.placed) { a.blob.visible = false; continue; }
    a.c.root.position.set(a.body.pos.x, a.yOff, a.body.pos.z);
    a.blob.visible = a.c.root.visible;
    a.blob.position.set(a.body.pos.x, a.yOff + 0.22, a.body.pos.z);
    if (a.walking) {
      // joget sambil jalan: kaki jalan manusia dari jarak asli,
      // badan atas joget lentur mengikuti irama
      let dd = a.prevPos ? Math.hypot(a.body.pos.x - a.prevPos.x, a.body.pos.z - a.prevPos.z) : 0;
      if (dd > 0.6) dd = 0;
      const wp = updateWalk(a.walk, a.body.vel.x, a.body.vel.z, a.ry, frameDt, a.scale, dd);
      const dp0 = dancePose(t, a.dancePhase, 0.85);
      dp0.legL = wp.legL; dp0.legR = wp.legR; dp0.legLz = wp.legLz; dp0.legRz = wp.legRz;
      dp0.footL = wp.footL; dp0.footR = wp.footR;
      dp0.hipY = wp.hipY + Math.abs(Math.sin(t * BEAT * Math.PI + a.dancePhase)) * 0.08;
      a.pose = dp0;
    } else a.walk.amp *= 0.8;
    a.prevPos = { x: a.body.pos.x, z: a.body.pos.z };
    if (!a.dispPose || a.walking || a.dancing) { a.dispPose = a.pose; a.poseFrom = a.pose; a.poseTarget = a.pose; a.poseT = 1; }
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
      lineAge: age, lookYaw: a.lookYaw, energy: a.dancing ? 0.55 : 1.1, holdArm: a.holdArm });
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
  const s = segIdx(t);
  const fwdOf = (ry: number): [number, number] => [Math.sin(ry), Math.cos(ry)];
  { // keranjang belanja di tangan kiri Wulan, pasar saja
    basket.visible = s === 0;
    if (basket.visible) {
      const h = handWorld(wulan.c, "L"); const ry = wulan.ryDisp ?? 0; const [fx, fz] = fwdOf(ry);
      basket.position.set(h.x + fx * 0.15, h.y - 0.42, h.z + fz * 0.15);
      basket.rotation.set(Math.sin(t * BEAT * Math.PI) * 0.08, ry, Math.cos(t * BEAT * Math.PI) * 0.08);
    }
  }
  { // sendok Joko warung: piring -> mulut berulang
    spoon.visible = s === 1;
    if (spoon.visible) {
      const h = handWorld(joko.c, "R"); const ry = joko.ryDisp ?? 0; const [fx, fz] = fwdOf(ry);
      spoon.position.set(h.x + fx * 0.08, h.y - 0.05, h.z + fz * 0.08);
      spoon.rotation.set(-0.7 + Math.sin(t * 1.9) * 0.35, ry, 0.25);
    }
  }
  { // gelas teh Wulan warung, diangkat minum
    glassTea.visible = s === 1;
    if (glassTea.visible) {
      const h = handWorld(wulan.c, "R"); const ry = wulan.ryDisp ?? 0; const [fx, fz] = fwdOf(ry);
      glassTea.position.set(h.x + fx * 0.1, h.y + 0.02, h.z + fz * 0.1);
      glassTea.rotation.set(-0.15, ry, Math.sin(t * BEAT * Math.PI) * 0.06);
    }
  }
  { // remote Bagas teras
    remote.visible = s === 3;
    if (remote.visible) {
      const h = handWorld(bagas.c, "R"); const ry = bagas.ryDisp ?? 0; const [fx, fz] = fwdOf(ry);
      remote.position.set(h.x + fx * 0.1, h.y + 0.25, h.z + fz * 0.1);
      remote.rotation.set(-0.5, ry, 0.1);
    }
  }
  { // mikrofon DJ di tangan kanan Bagas saat seruan panggung
    mic.visible = s === 4 && t < 85.6;
    if (mic.visible) {
      const h = handWorld(bagas.c, "R"); const ry = bagas.ryDisp ?? 0; const [fx, fz] = fwdOf(ry);
      mic.position.set(h.x + fx * 0.12, h.y + 0.05, h.z + fz * 0.12);
      mic.rotation.set(-0.35 + Math.sin(t * BEAT * Math.PI) * 0.15, ry, 0.2);
    }
  }
}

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
// shot variasi: hook/teman joget/insert piring/tracking/drone/burung/
// kucing/senja/TV/DJ/kalung emas insert/teman finale/drop/CTA wide
function shotOverride(t: number): [[number, number, number], [number, number, number]] | null {
  const bp = birdPos(t), cp = catPos(t);
  const [jx, jz] = setPos(t, "joko");
  const shots: [number, number, [number, number, number], [number, number, number]][] = [
    [0, 1.6, [PASAR, 3.8, 9.2], [PASAR, 2.5, 0.8]],                       // hook close joget langsung
    [1.6, 3.6, [PASAR, 4.8, 13.4], [PASAR, 2.3, 0.2]],                   // pull-back wide pasar+teman joget
    [5.6, 6.9, [PASAR - 5.2, 7.4, 2.2], [PASAR - 5.2, 8.55, -9.4]],       // sorot mural RPL STUDIO tembok pasar (awal)
    [14.6, 17.8, [PASAR, 4.6, 12.6], [PASAR, 2.3, 0.6]],                 // pembeli/teman joget bersama
    [20.4, 22.4, [WARUNG, 3.1, 6.6], [WARUNG, 1.9, 1.2]],                // insert makan piring+sendok+gelas
    [34.2, 38.2, [jx + 1.2, 3.7, jz + 8.6], [jx, 2.3, jz]],              // tracking joget sambil jalan
    [38.4, 40.2, [JALAN - 1, 9.5, 15.5], [JALAN, 1.8, 0.4]],             // drone sebentar jalan kampung
    [42.9, 44.6, [bp[0] - 1.2, bp[1] - 2.6, bp[2] + 13.5], bp],           // burung disorot, tokoh mendongak
    [46.8, 49.6, [jx + 2.6, 3.9, jz + 8.2], [jx, 2.3, jz]],              // tracking samping sebentar
    [53.4, 55.2, [TERAS + 0.8, 3.7, 10.2], [TERAS + 2.4, 2.6, 1.2]],      // insert TV joget + trio nonton
    [56.9, 58.7, [cp[0] - 2.8, 2.3, cp[2] + 5.6], [cp[0] - 0.2, 1.0, cp[2]]], // kucing masuk disorot
    [58.9, 60.3, [TERAS + 4.7, 5.2, 3.6], [TERAS + 4.9, 6.3, -5.9]],      // sorot mural RPL STUDIO tembok teras (tengah)
    [61.4, 63.3, [TERAS + 1.5, 4.6, 12.4], [TERAS + 1.0, 3.4, -3]],      // senja sebentar + teras
    [69.2, 70.5, [PANGGUNG, 4.4, 10.8], [PANGGUNG, 2.9, -2.2]],          // DJ wide turntable+lampu
    [70.5, 72.3, [PANGGUNG + 0.25, 3.35, 0.55], [PANGGUNG, 2.95, -3.05]], // INSERT kalung emas besar di dada DJ singlet
    [77.6, 80.4, [PANGGUNG, 5.0, 14.6], [PANGGUNG, 2.4, 0.6]],           // teman-teman joget bersama baju beda
    [81.8, 84.8, [PANGGUNG, 4.7, 13.2], [PANGGUNG, 2.7, -1.2]],          // drop DJ + semua tangan ke atas
    [84.9, 86.0, [PANGGUNG + 4.4, 4.6, 3.4], [PANGGUNG + 4.6, 5.1, -5.3]], // sorot mural RPL STUDIO backdrop panggung (akhir)
    [90.6, 95, [PANGGUNG, 4.9, 14.8], [PANGGUNG, 2.5, 0.2]],             // finale wide joget terus
  ];
  for (const [a, b, p, l] of shots) if (t >= a && t < b) return [p, l];
  return null;
}

function seatedSway(basePose: Pose, t: number, phase: number, amp = 1): Pose {
  const p: Pose = { ...basePose, armL: [...basePose.armL] as Pose["armL"], armR: [...basePose.armR] as Pose["armR"],
    legL: [...basePose.legL] as Pose["legL"], legR: [...basePose.legR] as Pose["legR"],
    torso: [...basePose.torso] as Pose["torso"], head: [...basePose.head] as Pose["head"] };
  const sway = Math.sin(t * BEAT * Math.PI + phase);
  p.torso[1] += sway * 0.14 * amp; p.torso[2] += sway * 0.1 * amp;
  p.head[0] += Math.sin(t * BEAT * Math.PI * 2 + phase) * 0.09 * amp;
  p.head[2] += sway * 0.08 * amp;
  p.hipY += Math.abs(Math.sin(t * BEAT * Math.PI + phase)) * 0.05 * amp;
  return p;
}

function update(t: number) {
  const idx = Math.max(0, STARTS.findIndex((s, i) => t >= s && (i === STARTS.length - 1 || t < STARTS[i + 1])));
  const speaker = SPEAKER[idx]; const s = segIdx(t);
  applyProps(t, idx);
  const acts: Record<string, Actor> = { joko, wulan, bagas };
  for (const k of Object.keys(acts)) {
    const a = acts[k];
    const [x, z] = setPos(t, k);
    const [nx, nz] = setPos(Math.min(94.9, t + 0.15), k);
    a.vx = (nx - x) / 0.15; a.vz = (nz - z) / 0.15;
    const lead = k === speaker;
    let pose: Pose, dancing = false, ry = Math.sin(t * BEAT * Math.PI + a.dancePhase) * 0.12;
    if (s === 0) { // pasar joget bergantian, pembicara paling heboh
      pose = dancePose(t, a.dancePhase, lead ? 1.18 : 0.88); dancing = true;
      if (k === "wulan") pose.armL = [-0.55 + Math.sin(t * BEAT * Math.PI) * 0.2, 0.45, -0.45]; // tangan keranjang
    } else if (s === 1) { // warung duduk makan/minum tetap goyang
      if (k === "joko") pose = seatedSway(t % 3.6 < 1.8 ? eatPose : sitPose, t, a.dancePhase, 0.9);
      else if (k === "wulan") pose = seatedSway(t % 4.2 < 2.0 ? drinkPose : eatPose, t, a.dancePhase, 0.9);
      else pose = seatedSway(t % 3.2 < 1.6 ? eatPose : clapPose, t, a.dancePhase, 0.8);
      // clapPose berdiri -> paksa duduk
      pose.legL = [-1.3, 1.3]; pose.legR = [-1.3, 1.3]; if (pose.hipY > 1.0) pose.hipY = 0.95;
      dancing = true; ry = 0.05;
    } else if (s === 2) { // jalan: joget sambil jalan (placeWalk di bawah)
      pose = dancePose(t, a.dancePhase, 0.85); dancing = true; ry = 0.32;
    } else if (s === 3) { // teras duduk nonton, reaksi kucing/senja
      pose = seatedSway(sitPose, t, a.dancePhase, idx === 15 ? 1.1 : 0.55);
      if (k === "bagas" && idx === 14) { pose.armR = pointPose.armR; }       // menunjuk kucing
      if (k === "joko" && idx === 15) { pose.armR = [-2.3, 0.3, -0.4]; }     // tangan ke senja
      if (k === "wulan" && idx === 16) { pose.armR = [-2.2, 0.35, -0.5]; }   // ayo ke panggung
      dancing = true; ry = idx === 14 && k === "bagas" ? 0.65 : 0.28;
    } else { // panggung finale
      if (k === "bagas") { pose = djPose(t, a.dancePhase); dancing = true; ry = Math.sin(t * BEAT * Math.PI + a.dancePhase) * 0.1; }
      else { pose = dancePose(t, a.dancePhase, idx === 21 && k === "joko" ? 0.72 : lead ? 1.15 : 0.95); dancing = true; }
    }
    const speaking = k === speaker && TALKING[idx];
    a.speaking = speaking; a.lineAge = t - STARTS[idx];
    a.lookYaw = Math.sin(t * BEAT * Math.PI + a.dancePhase) * 0.18;
    a.energy = lead ? 1.25 : 1.0;
    const emo = EMO[idx][k];
    if (a.lastEmo !== emo) { a.rig.setEmotion(emo, 180, t); a.lastEmo = emo; }
    // tatapan: mendongak burung/senja, menunduk ke kucing, selain itu berbinar ke depan
    let gz = GAZE_OFFSET.front;
    if (idx === 11 || idx === 15) gz = GAZE_OFFSET.up;
    if (idx === 14) gz = GAZE_OFFSET.down;
    const bt = browTilt(emo);
    const fr = a.rig.update(t, { gx: Math.max(-1, Math.min(1, a.eyeYaw * 1.6 + gz.gx)), gy: gz.gy + bt.lift * 0.1 }, speaking);
    a.cheek = fr.cheek; a.breath = fr.breath; a.headTilt = fr.headTilt; a.hairSway = fr.hairSway;
    a.c.drawFace(fr.face);
    if (s === 2) placeWalk(a, x, z, ry);
    else place(a, x, z, ry, pose, yOffOf(t, k), dancing);
  }
  applyPhysics(t);
  applyGrips(t);
  const S = STARTS;
  const CIN: CamKey[] = [
    [0, [PASAR, 3.6, 7.4], [PASAR, 2.5, 0.8]],
    [3.6, [PASAR, 4.4, 11.6], [PASAR, 2.3, 0.4]],
    [S[5], [WARUNG, 4.4, 12.0], [WARUNG, 2.2, 0.6]],
    [S[9], [JALAN - 4, 4.8, 12.6], [JALAN - 3, 2.2, 0.8]],
    [S[13], [TERAS, 4.6, 12.2], [TERAS, 2.3, 0.4]],
    [S[17], [PANGGUNG, 4.8, 13.0], [PANGGUNG, 2.6, -0.8]],
    [DUR, [PANGGUNG, 4.9, 14.8], [PANGGUNG, 2.5, 0.2]],
  ];
  const [cp, cl] = camPath(t, CIN);
  const closeOf = (k: string, tt: number): [[number, number, number], [number, number, number]] => {
    const [ax, az] = setPos(tt, k);
    const yBase = k === "bagas" && segIdx(tt) === 4 ? 0.55 : 0;
    return [[ax, 3.45 + yBase, az + 6.9], [ax, 2.3 + yBase, az]];
  };
  let camP: [number, number, number] = cp, camL: [number, number, number] = cl;
  if (t >= S[1] && t < 90.6) {
    const [curP, curL] = closeOf(speaker, t);
    let fromP = cp, fromL = cl;
    const setChange = [5, 9, 13, 17].includes(idx);
    if (idx > 1 && !setChange) { const [pp, pl] = closeOf(SPEAKER[idx - 1], S[idx] - 0.01); fromP = pp; fromL = pl; }
    if (setChange) { fromP = curP; fromL = curL; }
    const kk = seg(t - S[idx], 0, 0.85);
    const mix3 = (a: number[], b: number[]): [number, number, number] =>
      [lerp(a[0], b[0], kk), lerp(a[1], b[1], kk), lerp(a[2], b[2], kk)];
    camP = mix3(fromP, curP); camL = mix3(fromL, curL);
    // berdua/bertiga full body joget bersama di sela baris
    const groupShot = (cx: number, cz: number, dist: number, start: number, end: number) => {
      const f = seg(t, start, start + 0.8) * (1 - seg(t, end - 0.8, end));
      if (f <= 0) return;
      camP = [lerp(camP[0], cx, f), lerp(camP[1], 4.1, f), lerp(camP[2], cz + dist, f)];
      camL = [lerp(camL[0], cx, f), lerp(camL[1], 2.35, f), lerp(camL[2], cz, f)];
    };
    if (idx === 4) groupShot(PASAR, 0.8, 11.5, S[4] + 0.9, S[5]);
    if (idx === 8) groupShot(WARUNG, 0.7, 10.5, S[8] + 1.2, 34);
    if (idx === 12) groupShot(setPos(t, "joko")[0] - 1, 1.2, 11, S[12] + 1.1, 52);
    if (idx === 16) groupShot(TERAS, 0.4, 10.5, S[16] + 1.3, 68);
    if (idx === 19) groupShot(PANGGUNG, 0.8, 13.5, S[19] + 0.4, S[20]);
  }
  const shot = shotOverride(t);
  if (shot) { camP = shot[0]; camL = shot[1]; }
  camera.position.set(camP[0], camP[1], camP[2]);
  camera.lookAt(camL[0], camL[1], camL[2]);
  const [spx, spz] = setPos(t, speaker);
  (window as any).focusPoint = shot ? camL : [spx, 2.3, spz];
  (window as any).__actors = allActors.map(a => ({
    x: a.c.root.position.x, y: a.c.root.position.y, z: a.c.root.position.z,
    sx: a.c.root.scale.x, sy: a.c.root.scale.y, ry: a.c.root.rotation.y,
    hipY: a.c.hips.position.y, torso: [...a.c.torso.rotation.toArray()],
    head: [...a.c.head.rotation.toArray()], bodyY: a.body.y,
  }));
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
  text("KARAKTER INI JOGET", W / 2, 44, 36, "#ffd21f", "#c1121f", 10);
  text("KOPLO 95 DETIK!", W / 2, 94, 38, "#ffd21f", "#c1121f", 10);
  // khusus episode ini: TANPA watermark overlay (mural tembok saja)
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
