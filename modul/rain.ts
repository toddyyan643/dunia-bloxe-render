import * as THREE from "three";

/* ============================================================
 * EKSPRESI + HUJAN — DUNIA BLOXE
 * Prinsip dipelajari 31 Desember 2026 dari skill ekspresi-hujan
 * kiriman user (proyek film Three.js, tanpa berkas lisensi di
 * dalam zip): kode di bawah ditulis sendiri, tidak menyalin
 * kode/aset/stok cerita dari paket itu.
 *
 * Yang diadaptasi:
 * 1. Wajah decal di-cache per kunci ekspresi+talk+gaya, tatapan
 *    punya arah (side/up/down), alis miring dari sisi dalam
 *    (marah turun, sedih naik), mulut talk terbuka lebar,
 *    air mata kapsul+bola hanya saat cry.
 * 2. Hujan = LineSegments deterministik dari seed, berpusat di
 *    depan kamera, jatuh dengan kecepatan tetap + miring angin,
 *    murni fungsi waktu t (aman shard GitHub).
 * 3. Tanah basah = bidang sheen terang + cincin ripple yang
 *    membesar berfase; reflektor penuh hanya bila perlu karena
 *    mahal di CPU runner. Latar tetap putih terang sesuai
 *    standar user, bukan biru gelap sore.
 * 4. Jas hujan = lembaran grid yang dideformasi fungsi (u,v,t):
 *    ponco depan melengkung + lipatan, sayap belakang berkibar
 *    (sail), menutup penumpang (cover), atau solo.
 * ============================================================ */

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const frac = (x: number) => x - Math.floor(x);

/** RNG deterministik (mulberry-ish) untuk seed hujan/ripple. */
export function rainSeeds(count: number, seed = 42): Float32Array {
  let s = (seed * 2654435761) >>> 0 || 1;
  const out = new Float32Array(count * 3);
  for (let i = 0; i < out.length; i++) {
    s = (s + 0x6d2b79f5) >>> 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    out[i] = ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  }
  return out;
}

export interface RainOpts {
  count?: number;      // default 1300 garis
  width?: number;      // lebar kotak hujan di sekitar pusat (22)
  height?: number;     // tinggi siklus jatuh (18)
  fallSpeed?: number;  // unit/detik (22)
  streak?: number;     // panjang garis (0.55)
  windX?: number;      // miring angin per garis (0.04..0.18)
  opacity?: number;    // 0.42
}

/**
 * Posisi garis hujan murni fungsi t. Pusat (cx,cz) biasanya titik
 * 11 unit di depan kamera agar hujan selalu mengisi frame.
 * Mengembalikan Float32Array count*6 (dua titik per garis).
 */
export function rainPositions(
  t: number,
  seeds: Float32Array,
  cx = 0,
  cz = 0,
  o: RainOpts = {},
): Float32Array {
  const width = o.width ?? 22;
  const height = o.height ?? 18;
  const fall = o.fallSpeed ?? 22;
  const streak = o.streak ?? 0.55;
  const windX = o.windX ?? 0.06;
  const n = Math.floor(seeds.length / 3);
  const pos = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    const x = cx + (seeds[i * 3] - 0.5) * width;
    const z = cz + (seeds[i * 3 + 2] - 0.5) * width;
    const y = frac(seeds[i * 3 + 1] - (t * fall) / height) * height;
    pos[i * 6] = x;
    pos[i * 6 + 1] = y;
    pos[i * 6 + 2] = z;
    pos[i * 6 + 3] = x + windX;
    pos[i * 6 + 4] = y + streak;
    pos[i * 6 + 5] = z;
  }
  return pos;
}

/** Lapisan hujan siap pakai: LineSegments, frustumCulled mati. */
export class RainLayer {
  readonly lines: THREE.LineSegments;
  private seeds: Float32Array;
  private opts: RainOpts;
  constructor(o: RainOpts = {}) {
    this.opts = o;
    this.seeds = rainSeeds(o.count ?? 1300);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(this.seeds.length * 2), 3),
    );
    this.lines = new THREE.LineSegments(
      geo,
      new THREE.LineBasicMaterial({
        color: "#dbe8ff",
        transparent: true,
        opacity: o.opacity ?? 0.42,
      }),
    );
    this.lines.frustumCulled = false;
    this.lines.visible = false;
  }
  /** Panggil tiap frame hujan: pusat mengikuti arah kamera. */
  update(t: number, camera: THREE.Camera) {
    this.lines.visible = true;
    const fwd = new THREE.Vector3();
    camera.getWorldDirection(fwd);
    const c = camera.position.clone().addScaledVector(fwd, 11);
    const pos = rainPositions(t, this.seeds, c.x, c.z, this.opts);
    const attr = this.lines.geometry.attributes.position as THREE.BufferAttribute;
    (attr.array as Float32Array).set(pos);
    attr.needsUpdate = true;
  }
  hide() {
    this.lines.visible = false;
  }
}

/** Skala cincin ripple tanah basah: membesar lalu ulang, berfase. */
export function rippleScale(t: number, i: number): number {
  return 0.04 + frac(t * 1.4 + i * 0.37) * 0.35;
}
export function rippleOpacity(t: number, i: number): number {
  return 0.35 * (1 - frac(t * 1.4 + i * 0.37));
}

/**
 * Tanah basah terang: sheen tipis + ripple. Tanpa Reflector penuh
 * (mahal di CPU GitHub); kilau cukup dari sheen roughness rendah.
 */
export function makeWetGround(size = 60, color = "#c9d4e2") {
  const group = new THREE.Group();
  const sheen = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.25,
      transparent: true,
      opacity: 0.55,
    }),
  );
  sheen.rotation.x = -Math.PI / 2;
  sheen.position.y = 0.01;
  sheen.receiveShadow = true;
  group.add(sheen);
  const seeds = rainSeeds(70, 5);
  const ripples: THREE.Mesh[] = [];
  for (let i = 0; i < 70; i++) {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1, 20),
      new THREE.MeshBasicMaterial({
        color: "#eaf2ff",
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
      }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set((seeds[i * 3] - 0.5) * 9, 0.03, (seeds[i * 3 + 2] - 0.3) * 18);
    group.add(m);
    ripples.push(m);
  }
  return {
    group,
    update(t: number) {
      ripples.forEach((r, i) => {
        r.scale.setScalar(rippleScale(t, i));
        (r.material as THREE.MeshBasicMaterial).opacity = rippleOpacity(t, i);
      });
    },
  };
}

export type RaincoatMode = "sail" | "cover" | "solo";

/**
 * Titik lembaran jas hujan belakang sebagai fungsi (u,v,t,mode).
 * sail: berkibar ke atas-belakang; cover: melengkung menutup
 * penumpang di belakang; solo: jatuh mengikuti punggung.
 * Murni fungsi t, deterministik per frame.
 */
export function raincoatFlapPoint(
  u: number,
  v: number,
  t: number,
  mode: RaincoatMode,
): [number, number, number] {
  const x = u - 0.5;
  const wave = Math.sin(t * 9 - v * 6 + x * 3) * 0.22 * v;
  if (mode === "cover") {
    const width = 2.6 + 1.6 * Math.sin(v * Math.PI * 0.8);
    const arch = Math.cos(x * Math.PI * 0.95);
    const y = 4.3 + Math.sin(Math.min(v * 1.5, 1) * Math.PI * 0.62) * 2.3 - v * v * 3.7;
    return [x * width + wave * 0.3, y - (1 - arch) * 2.4 + wave, -0.35 - v * 3.4];
  }
  if (mode === "solo") {
    const width = 2.4 + v * 1.2;
    return [x * width, 4.2 - v * 2.3 + wave * 0.6 - Math.abs(x), -0.6 - Math.sin(v * 2.4) * 1.9];
  }
  const width = 2.2 + Math.sin(v * Math.PI * 0.7) * 3.2;
  return [
    x * width + wave * 0.4,
    4.0 + v * 3.1 - x * x * 3 + wave,
    -0.6 - v * 2.6 - Math.cos(x * 3) * v * 0.5,
  ];
}

/** Titik ponco depan: melengkung mengelilingi badan + lipatan. */
export function raincoatFrontPoint(
  u: number,
  v: number,
  t: number,
): [number, number, number] {
  const a = (u - 0.5) * Math.PI * 1.4;
  const e = Math.pow(v, 0.55);
  const fold =
    1 + Math.sin(a * 9 + v * 3) * 0.05 * v + Math.sin(t * 7 + a * 4) * 0.035 * v * v;
  const rx = (0.85 + 1.6 * e) * fold;
  const rz = (0.82 + 1.3 * e + 0.5 * v * v + 0.4 * Math.sin(Math.PI * v)) * fold;
  return [
    Math.sin(a) * rx,
    4.05 - 2.05 * v - (v > 0.95 ? Math.abs(Math.sin(a * 6)) * 0.12 : 0),
    Math.cos(a) * rz,
  ];
}

/* ---------- ekspresi: arah tatapan + alis + air mata ---------- */

export type GazeDir = "front" | "side" | "up" | "down";
/** Offset pupil per arah tatapan (satuan relatif mata). */
export const GAZE_OFFSET: Record<GazeDir, { gx: number; gy: number }> = {
  front: { gx: 0, gy: 0 },
  side: { gx: 0.45, gy: 0 },
  up: { gx: 0, gy: -0.5 },
  down: { gx: 0, gy: 0.3 },
};

/**
 * Kemiringan alis dari sisi dalam: marah sisi dalam turun,
 * sedih/menangis sisi dalam naik, kaget alis terangkat rata.
 * Nilai rad untuk rotasi z alis kiri; kanan cermin.
 */
export function browTilt(emotion: string): { tilt: number; lift: number } {
  if (emotion === "angry" || emotion === "strict") return { tilt: -0.38, lift: 0 };
  if (emotion === "cry" || emotion === "sad" || emotion === "grief")
    return { tilt: 0.32, lift: 0.15 };
  if (emotion === "surprise") return { tilt: 0, lift: 0.55 };
  if (emotion === "nervous") return { tilt: 0.22, lift: 0.35 };
  return { tilt: 0, lift: 0 };
}

/**
 * Air mata kapsul+bola di pipi, hanya terlihat saat cry dan
 * hanya sebentar di puncak emosi (envelope 1,2 detik), sesuai
 * standar ekspresi natural user.
 */
export function makeTearStreams() {
  const group = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({
    color: "#bfe9ff",
    transparent: true,
    opacity: 0.85,
    roughness: 0.1,
    emissive: "#6fc8ff",
    emissiveIntensity: 0.5,
  });
  for (const s of [-1, 1]) {
    const cap = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.48, 4, 8), m);
    cap.position.set(s * 0.36, -0.32, 0.7);
    group.add(cap);
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), m);
    drop.position.set(s * 0.38, -0.62, 0.7);
    group.add(drop);
  }
  group.visible = false;
  return {
    group,
    /** age = detik sejak emosi cry mulai. */
    update(emotion: string, age: number) {
      const env =
        clamp01(age / 0.15) * (1 - clamp01((age - 0.8) / 0.4));
      group.visible = emotion === "cry" && env > 0.01;
      group.scale.setScalar(Math.max(0.001, env));
    },
  };
}

/**
 * Kunci cache tekstur wajah: ekspresi+talk+gaya. Wajah decal
 * digambar sekali per kunci, lalu dipakai ulang semua frame.
 */
export function faceCacheKey(
  expr: string,
  talk: boolean,
  female = false,
  mustache = false,
): string {
  return `${expr}|${talk ? 1 : 0}|${female ? 1 : 0}|${mustache ? 1 : 0}`;
}
