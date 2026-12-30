import * as THREE from "three";

/* ============================================================
 * RESEP KAMERA — DUNIA BLOXE (9:16, latar putih terang)
 * Terinspirasi ritme kamera animasi blocky populer secara
 * original, digabung aturan user yang tidak boleh dilanggar:
 * - Zoom ke aktor yang bicara: SATU karakter UTUH full body
 *   memenuhi frame, bergantian tiap ganti bicara, halus pelan.
 * - Tanpa sorot belakang terhalang kepala; dialog dari depan,
 *   wajah kedua aktor terlihat pada two-shot.
 * - Latar putih terang bersih, bukan sore kuning/oranye.
 * - Awal dramatis: close-up emosi detik pertama, lalu
 *   pull-back naik ke wide lokasi.
 * - Tanpa gelombang pixel / kamera kejut: semua gerak kamera
 *   spline halus berkecepatan kontinu (C1), bukan smoothstep
 *   per segmen yang berhenti di tiap keyframe.
 *
 * Resep shot:
 * - medium close-up: subjek penuh frame, wajah upper-middle
 *   (pusat wajah ~62% tinggi frame), subtitle lower-third aman.
 * - cut 2-4 detik pada beat dialog/emosi, bukan di tengah kata.
 * - punch-in emosi: dolly cepat-halus 0,6 dtk saat reveal/kaget.
 * - push-in lambat: 8-12% jarak selama satu baris dialog.
 * - insert prop: 0,8-1,2 dtk benda penting (kunci, HP, uang).
 * - wide singkat: pembuka lokasi / keramaian, maks 2 dtk,
 *   tidak terlalu sering.
 * ============================================================ */

export type ShotKind =
  | "hook-closeup"    // pembuka dramatis, wajah emosi besar
  | "speaker-full"    // zoom pembicara satu karakter utuh full body
  | "medium-closeup"  // subjek penuh frame, wajah upper-middle
  | "two-shot"        // dua aktor dari depan, wajah keduanya terlihat
  | "punch-in"        // dorong masuk saat emosi/reveal
  | "push-in"         // dorong lambat selama dialog
  | "insert-prop"     // benda penting memenuhi frame
  | "wide"            // lokasi luas singkat
  | "reaction";       // zoom lawan bicara sebentar untuk reaksi

export interface ShotSpec {
  kind: ShotKind;
  durMin: number; durMax: number;   // detik, cut pada beat
  dist: number;                     // jarak kamera dari subjek (unit)
  height: number;                   // tinggi kamera relatif mata subjek
  fov: number;
  move: "static" | "push-in" | "pull-back" | "orbit" | "punch-in" | "pan";
  moveAmount: number;               // fraksi jarak / rad orbit
  note: string;
}

export const SHOT_RECIPES: Record<ShotKind, ShotSpec> = {
  "hook-closeup":   { kind: "hook-closeup",   durMin: 1.2, durMax: 2.0, dist: 4.6,  height: 0.15, fov: 42, move: "push-in",   moveAmount: 0.06, note: "Detik pertama: emosi + aksi mengejutkan jelas, lalu pull-back ke wide" },
  "speaker-full":   { kind: "speaker-full",   durMin: 2.0, durMax: 4.0, dist: 7.4,  height: 0.1,  fov: 40, move: "push-in",   moveAmount: 0.05, note: "Satu karakter utuh full body memenuhi frame; ganti tiap ganti bicara" },
  "medium-closeup": { kind: "medium-closeup", durMin: 2.0, durMax: 4.0, dist: 5.6,  height: 0.12, fov: 40, move: "push-in",   moveAmount: 0.08, note: "Subjek penuh frame, wajah upper-middle, subtitle lower-third tidak menutup wajah" },
  "two-shot":       { kind: "two-shot",       durMin: 2.5, durMax: 4.0, dist: 8.6,  height: 0.2,  fov: 42, move: "orbit",     moveAmount: 0.06, note: "Dari depan sudut bicara 2 aktor, wajah keduanya terlihat, tanpa kepala menghalangi" },
  "punch-in":       { kind: "punch-in",       durMin: 0.6, durMax: 1.4, dist: 5.0,  height: 0.1,  fov: 42, move: "punch-in",  moveAmount: 0.22, note: "Reveal/kaget: masuk 22% dalam 0,6 dtk, ease-out halus, bukan kejut" },
  "push-in":        { kind: "push-in",       durMin: 3.0, durMax: 5.0, dist: 7.0,  height: 0.12, fov: 40, move: "push-in",   moveAmount: 0.1,  note: "Selama satu baris dialog penting, 8-12% jarak" },
  "insert-prop":    { kind: "insert-prop",    durMin: 0.8, durMax: 1.2, dist: 2.6,  height: 0.05, fov: 38, move: "push-in",   moveAmount: 0.05, note: "Benda dipegang tangan, memenuhi frame, tangan terlihat" },
  "wide":           { kind: "wide",           durMin: 1.2, durMax: 2.0, dist: 14.5, height: 2.4,  fov: 46, move: "pull-back", moveAmount: 0.08, note: "Lokasi + latar berpindah; singkat, tidak terlalu sering" },
  "reaction":       { kind: "reaction",       durMin: 0.8, durMax: 1.6, dist: 5.2,  height: 0.12, fov: 40, move: "static",    moveAmount: 0,    note: "Wajah lawan bicara bereaksi, dari depan-samping, bukan belakang kepala" },
};

/** Latar putih terang bersih (aturan user, bukan sore kuning). */
export const WHITE_BG = {
  sky: "#f7fafc", fog: "#eef3f7",
  hemisphereSky: "#ffffff", hemisphereGround: "#dfe8ee", hemisphereIntensity: 2.1,
  sun: "#ffffff", sunIntensity: 2.0,
};
export function applyWhiteBackground(scene: THREE.Scene) {
  scene.background = new THREE.Color(WHITE_BG.sky);
  scene.fog = new THREE.Fog(WHITE_BG.fog, 40, 110);
  scene.add(new THREE.HemisphereLight(WHITE_BG.hemisphereSky, WHITE_BG.hemisphereGround, WHITE_BG.hemisphereIntensity));
  const sun = new THREE.DirectionalLight(WHITE_BG.sun, WHITE_BG.sunIntensity);
  sun.position.set(-6, 12, 10); sun.castShadow = true;
  scene.add(sun);
  return sun;
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const easeInOut = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);

/**
 * Posisi+target kamera untuk satu shot pada progres 0..1.
 * subject = posisi kaki subjek; faceY = tinggi wajah (~3,6 unit
 * untuk karakter engine); azimuth = sudut depan-samping (rad,
 * 0 = tepat depan). Wajah dijaga upper-middle: target sedikit
 * di bawah wajah sehingga wajah naik ke ~62% tinggi frame.
 */
export function shotCamera(
  spec: ShotSpec, subject: THREE.Vector3, progress: number,
  opts: { faceY?: number; azimuth?: number } = {},
): { pos: THREE.Vector3; look: THREE.Vector3; fov: number } {
  const faceY = opts.faceY ?? 3.6;
  const az = (opts.azimuth ?? 0.18) + (spec.move === "orbit" ? (progress - 0.5) * spec.moveAmount * 2 : 0);
  let dist = spec.dist;
  if (spec.move === "push-in") dist *= 1 - spec.moveAmount * easeInOut(progress);
  else if (spec.move === "punch-in") dist *= 1 - spec.moveAmount * easeOut(Math.min(1, progress * 2.2));
  else if (spec.move === "pull-back") dist *= 1 + spec.moveAmount * easeInOut(progress);
  const lookY = spec.kind === "speaker-full" || spec.kind === "wide"
    ? faceY * 0.52                       // full body utuh di tengah frame
    : faceY - 0.55;                      // wajah upper-middle
  const pos = new THREE.Vector3(
    subject.x + Math.sin(az) * dist,
    subject.y + lookY + spec.height + (spec.kind === "wide" ? progress * 1.2 : 0),
    subject.z + Math.cos(az) * dist,
  );
  const look = new THREE.Vector3(subject.x, subject.y + lookY, subject.z);
  return { pos, look, fov: spec.fov };
}

/**
 * Interpolasi antar keyframe kamera dengan spline Hermite
 * Catmull-Rom (kecepatan kontinu, anti gelombang pixel).
 * keys terurut waktu; kembalikan pos/look pada waktu t.
 */
export interface CamKey { t: number; pos: THREE.Vector3; look: THREE.Vector3 }
export function sampleCameraSpline(keys: CamKey[], t: number): { pos: THREE.Vector3; look: THREE.Vector3 } {
  if (keys.length === 0) return { pos: new THREE.Vector3(0, 3, 8), look: new THREE.Vector3(0, 2, 0) };
  if (t <= keys[0].t) return { pos: keys[0].pos.clone(), look: keys[0].look.clone() };
  const last = keys[keys.length - 1];
  if (t >= last.t) return { pos: last.pos.clone(), look: last.look.clone() };
  let i = 0;
  while (i < keys.length - 2 && keys[i + 1].t <= t) i++;
  const p1 = keys[i], p2 = keys[i + 1];
  const p0 = keys[Math.max(0, i - 1)], p3 = keys[Math.min(keys.length - 1, i + 2)];
  const u = (t - p1.t) / Math.max(1e-6, p2.t - p1.t);
  const hermite = (a0: THREE.Vector3, a1: THREE.Vector3, a2: THREE.Vector3, a3: THREE.Vector3) => {
    const m1 = a2.clone().sub(a0).multiplyScalar(0.5);
    const m2 = a3.clone().sub(a1).multiplyScalar(0.5);
    const u2 = u * u, u3 = u2 * u;
    return a1.clone().multiplyScalar(2 * u3 - 3 * u2 + 1)
      .add(m1.multiplyScalar(u3 - 2 * u2 + u))
      .add(a2.clone().multiplyScalar(-2 * u3 + 3 * u2))
      .add(m2.multiplyScalar(u3 - u2));
  };
  return { pos: hermite(p0.pos, p1.pos, p2.pos, p3.pos), look: hermite(p0.look, p1.look, p2.look, p3.look) };
}

/** Urutan shot dialog standar: hook -> wide -> speaker bergantian -> insert -> reaksi -> wide penutup. */
export const DIALOGUE_SHOT_FLOW: ShotKind[] = [
  "hook-closeup", "wide", "speaker-full", "two-shot", "speaker-full",
  "insert-prop", "reaction", "medium-closeup", "punch-in", "speaker-full", "wide",
];
