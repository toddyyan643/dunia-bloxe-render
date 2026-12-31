import type { Pose } from "../engine/app/src/anim/character";

/* ============================================================
 * MOTION TIDAK KAKU — DUNIA BLOXE (standar episode berikutnya)
 * Referensi parameter (diunduh/dipelajari 31 Des 2026):
 * - 3D Toy Character skill (MIT): anticipation -> move ->
 *   overshoot -> settle; gesture 0,5-1,2 dtk, lengan memimpin,
 *   badan menyusul 2-3 frame; napas idle ±2% siklus 2-3 dtk;
 *   offset antar bagian 2-4 frame (anti twinning/mirror).
 * - Prinsip overlap/follow-through: rantai pinggul->dada->
 *   kepala->lengan tertinggal 1-3 frame per sendi, overshoot
 *   5-15% lalu settle 6-12 frame; idle = tumpukan siklus
 *   berperiode tidak sama (napas, geser berat, angguk).
 * - Look-at terdistribusi: dada 15% / leher-kepala 55%,
 *   sisanya mata (expression.ts), bukan kepala saja.
 * - bang-motion (MIT, github.com/bangtutorial/bang-motion,
 *   dipelajari 31 Des 2026; prinsip diadaptasi, bukan kode
 *   disalin): mata mendahului kepala ~0,1 dtk, kepala
 *   mendahului badan 0,05-0,08 dtk; tiap kanal pegas
 *   2,4-6 Hz redaman 0,4-0,6; jalur tangan melengkung
 *   (Y berangkat dulu, X menyusul 0,03 dtk); reaksi antar
 *   tokoh bertahap 0,1-0,2 dtk; sesudah kejadian besar
 *   tahan 0,3-0,6 dtk; ledakan cepat 0,05-0,07 dtk lalu
 *   pulih 0,3-0,4 dtk; kedip tak teratur deterministik.
 * Semua fungsi murni terhadap waktu t (deterministik per
 * frame, aman render shard GitHub mulai frame mana pun).
 *
 * Pakai per aktor sesudah pose blend, sebelum setPose:
 *   const m = livingMotion(dispPose, t, { seed, speaking,
 *     lineAge, lookYaw, energy, holdArm:"R" });
 *   char.setPose(m.pose);
 *   char.root.scale.set(s*m.squashX, s*m.squashY, s*m.squashX);
 * holdArm: lengan pemegang properti dikurangi gesturnya
 * supaya benda tetap dipegang stabil.
 * ============================================================ */

export interface MotionOpts {
  seed: number;
  speaking: boolean;
  /** detik sejak baris dialog aktif mulai (reaksi/anticipation) */
  lineAge: number;
  /** arah menoleh ke lawan bicara, -1..1 */
  lookYaw: number;
  /** 0..1.5 intensitas emosi baris */
  energy?: number;
  holdArm?: "L" | "R" | null;
}
export interface MotionFrame {
  pose: Pose; squashX: number; squashY: number;
  /** arah lirikan mata -1..1, mendahului kepala ~0,1 dtk */
  eyeYaw: number;
  /** 0..1 alis mendahului ekspresi ~0,1 dtk */
  browLead: number;
  /** squash kepala terpisah, jaga volume */
  headSquashY: number;
}

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const smooth = (x: number) => { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u); };
/** Damped settle: mulai tanpa sentakan, overshoot kecil, diam. */
export const settle = (u: number, k = 6, w = 14) =>
  u <= 0 ? 0 : 1 - Math.exp(-k * u) * (Math.cos(w * u) + (k / w) * Math.sin(w * u));
/** Anticipation: gerak berlawanan kecil sebelum aksi utama. */
export const anticipation = (u: number) =>
  u < 0 || u > 1 ? 0 : -Math.sin(u * Math.PI) * (1 - u);
/** Pegas teredam kurang: respons langkah tertutup, lewat target lalu tenang.
 *  f 2,4-6 Hz, zeta 0,4-0,6 (prinsip bang-motion, rumus sendiri). */
export function springStep(u: number, f = 3.2, zeta = 0.5): number {
  if (u <= 0) return 0;
  const w = 2 * Math.PI * f, wd = w * Math.sqrt(1 - zeta * zeta);
  return 1 - Math.exp(-zeta * w * u) *
    (Math.cos(wd * u) + (zeta * w / wd) * Math.sin(wd * u));
}
/** Hash deterministik 0..1 (tanpa Math.random: shard harus sama). */
export const hash01 = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** Jeda reaksi antar tokoh 0,1-0,2 dtk, yang dekat kejadian lebih dulu. */
export const reactionDelay = (seed: number, rank = 0) =>
  rank * 0.07 + 0.1 + hash01(seed * 7.3) * 0.1;
/** Kedip tak teratur deterministik: kelopak 1 terbuka -> 0 tertutup.
 *  Interval ~2,8-4,2 dtk beda tiap tokoh, durasi ~0,13 dtk. */
export function blinkLid(t: number, seed: number): number {
  const period = 2.8 + hash01(seed * 3.1) * 1.4;
  const ph = (t + hash01(seed * 5.7) * period) % period;
  const u = ph / 0.13;
  return u >= 1 ? 1 : Math.abs(u * 2 - 1);
}
/** Batas sendi: siku tidak melewati lurus ke sisi lain, pergelangan +-45deg. */
export const clampJoint = (angle: number, min: number, max: number) =>
  clamp(angle, min, max);
export const clonePose = (p: Pose): Pose => ({
  armL: [...p.armL] as Pose["armL"], armR: [...p.armR] as Pose["armR"],
  legL: [...p.legL] as Pose["legL"], legR: [...p.legR] as Pose["legR"],
  legLz: p.legLz, legRz: p.legRz, footL: p.footL, footR: p.footR,
  torso: [...p.torso] as Pose["torso"], head: [...p.head] as Pose["head"], hipY: p.hipY,
});
/** Blend pose dengan overshoot 8% (bukan smoothstep datar). */
export function blendPoseOvershoot(a: Pose, b: Pose, u: number): Pose {
  const k = settle(clamp(u, 0, 1.4), 7, 9); // lewat target lalu kembali
  const o = clonePose(a);
  const bl = (x: number[], y: number[]) => x.map((v, j) => v + (y[j] - v) * k);
  o.armL = bl(a.armL, b.armL) as Pose["armL"]; o.armR = bl(a.armR, b.armR) as Pose["armR"];
  o.legL = bl(a.legL, b.legL) as Pose["legL"]; o.legR = bl(a.legR, b.legR) as Pose["legR"];
  o.torso = bl(a.torso, b.torso) as Pose["torso"]; o.head = bl(a.head, b.head) as Pose["head"];
  o.hipY = a.hipY + (b.hipY - a.hipY) * k;
  return o;
}

export function livingMotion(base: Pose, t: number, o: MotionOpts): MotionFrame {
  const p = clonePose(base), seed = o.seed, energy = clamp(o.energy ?? 1, 0, 1.5);
  const age = Math.max(0, o.lineAge);
  // --- idle hidup: siklus berperiode tidak sama, kecil & tidak teratur
  const breath = Math.sin(t * 2.35 + seed * 2.1) * 0.6 + Math.sin(t * 0.83 + seed) * 0.4; // ~2,7 dtk
  const sway = Math.sin(t * 0.71 + seed * 3.7) + Math.sin(t * 1.93 + seed) * 0.35;          // geser berat
  p.torso[0] += breath * 0.02; p.torso[2] += sway * 0.026; p.hipY += breath * 0.014;
  p.legL[0] += sway * 0.028; p.legR[0] -= sway * 0.028;              // berat pindah kaki
  // --- menoleh terdistribusi: dada 15%, kepala 55% (mata di expression)
  const yaw = clamp(o.lookYaw, -1, 1);
  // mata mendahului kepala 0,1 dtk, kepala mendahului badan 0,06 dtk:
  // onset menoleh per kanal lewat pegas, bukan serentak (anti kaku)
  const headOn = springStep(age, 3.4, 0.5);
  const bodyOn = springStep(Math.max(0, age - 0.06), 2.6, 0.55);
  p.torso[1] += yaw * 0.14 * bodyOn + Math.sin(t * 0.53 + seed) * 0.02;
  p.head[1] += yaw * 0.5 * headOn + Math.sin(t * 0.67 + seed * 1.3) * 0.045;
  p.head[2] += sway * 0.022 + breath * 0.012;
  // squash kecil menjaga volume: napas + reaksi, maks ~3%
  let squash = breath * 0.012;
  if (o.speaking) {
    // anticipation 0,18 dtk di awal baris: badan mundur sedikit, lalu maju
    const anti = anticipation(age / 0.18) * 0.05 * energy;
    const onset = settle(age / 0.55, 5.5, 12);                        // overshoot masuk gestur
    // gestur mengikuti irama bicara, lengan kanan memimpin, kiri tertinggal
    // ~3 frame (0,125 dtk), dada tertinggal lagi: anti twinning
    const beat = Math.pow(Math.max(0, Math.sin(t * 2.45 + seed * 4)), 1.5);
    const amp = (0.13 + 0.16 * beat) * energy * onset;
    const gR = Math.sin(t * 4.7 + seed * 5), gR2 = Math.sin(t * 7.1 + seed * 2);
    const gL = Math.sin((t - 0.125) * 4.15 + seed * 3 + 1.4), gL2 = Math.cos((t - 0.125) * 6.0 + seed);
    const holdR = o.holdArm === "R" ? 0.18 : 1, holdL = o.holdArm === "L" ? 0.18 : 1;
    p.armR[0] += gR * amp * holdR; p.armR[2] += Math.sin((t - 0.03) * 7.1 + seed * 2) * amp * 0.8 * holdR; // jalur melengkung
    p.armR[1] += Math.sin(t * 3.05 + seed) * 0.055 * energy * holdR;
    p.armL[0] += gL * amp * 0.78 * holdL; p.armL[2] += Math.cos((t - 0.155) * 6.0 + seed) * amp * 0.62 * holdL;
    p.armL[1] += Math.cos(t * 2.7 + seed * 2) * 0.045 * energy * holdL;
    // kepala mengangguk mengikuti penekanan, dada menyusul tertinggal
    p.head[0] += (Math.sin(t * 3.35 + seed * 2) * 0.05 + beat * 0.035) * energy * onset;
    p.torso[0] += anti + beat * 0.04 * energy * onset;
    p.torso[1] += Math.sin((t - 0.08) * 2.2 + seed) * 0.055 * energy;
    p.hipY += Math.abs(Math.sin(t * 4.7 + seed * 5)) * 0.018 * energy * onset;
    squash += beat * 0.02 * energy * onset;                            // squash penekanan
  } else {
    // --- pendengar bereaksi: tidak membeku
    p.armL[0] += Math.sin(t * 1.55 + seed * 2) * 0.055;
    p.armR[0] += Math.cos(t * 1.38 + seed * 3) * 0.055;
    p.armL[2] += Math.sin(t * 1.07 + seed) * 0.045;
    p.armR[2] += Math.cos(t * 1.21 + seed * 2) * 0.045;
    const nod = Math.pow(Math.max(0, Math.sin(t * 1.28 + seed * 6)), 6); // angguk berkala
    p.head[0] += nod * 0.1;
    // reaksi awal baris lawan: mundur (anticipation) -> overshoot -> settle,
    // kepala tertinggal ~2 frame dari dada
    const rAge = Math.max(0, age - reactionDelay(seed)); // reaksi bertahap antar tokoh
    const react = settle(rAge / 0.7, 5.8, 13) - smooth(rAge / 1.1);
    p.torso[0] -= react * 0.075 * energy; p.hipY -= react * 0.022;
    p.head[0] -= (settle(Math.max(0, rAge - 0.083) / 0.7, 5.8, 13) - smooth(rAge / 1.1)) * 0.055 * energy;
    squash -= react * 0.025 * energy;
  }
  // kejadian besar (energy tinggi): tahan 0,3-0,6 dtk sesudah ledakan
  const hold = energy > 1.15 && age > 0.35 && age < 0.85 ? 0.55 : 1;
  const sy = 1 + clamp(squash * hold, -0.05, 0.05);
  return {
    pose: p, squashY: sy, squashX: 1 / Math.sqrt(sy), // volume terjaga
    eyeYaw: yaw * springStep(age + 0.1, 4.2, 0.5),   // mata duluan
    browLead: springStep(age + 0.1, 4.5, 0.5),       // alis duluan
    headSquashY: 1 + clamp(squash * 1.6, -0.07, 0.07),
  };
}
