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
export interface MotionFrame { pose: Pose; squashX: number; squashY: number }

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const smooth = (x: number) => { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u); };
/** Damped settle: mulai tanpa sentakan, overshoot kecil, diam. */
export const settle = (u: number, k = 6, w = 14) =>
  u <= 0 ? 0 : 1 - Math.exp(-k * u) * (Math.cos(w * u) + (k / w) * Math.sin(w * u));
/** Anticipation: gerak berlawanan kecil sebelum aksi utama. */
export const anticipation = (u: number) =>
  u < 0 || u > 1 ? 0 : -Math.sin(u * Math.PI) * (1 - u);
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
  p.torso[1] += yaw * 0.14 + Math.sin(t * 0.53 + seed) * 0.02;
  p.head[1] += yaw * 0.5 + Math.sin(t * 0.67 + seed * 1.3) * 0.045;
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
    p.armR[0] += gR * amp * holdR; p.armR[2] += gR2 * amp * 0.8 * holdR;
    p.armR[1] += Math.sin(t * 3.05 + seed) * 0.055 * energy * holdR;
    p.armL[0] += gL * amp * 0.78 * holdL; p.armL[2] += gL2 * amp * 0.62 * holdL;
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
    const react = settle(age / 0.7, 5.8, 13) - smooth(age / 1.1);
    p.torso[0] -= react * 0.075 * energy; p.hipY -= react * 0.022;
    p.head[0] -= (settle(Math.max(0, age - 0.083) / 0.7, 5.8, 13) - smooth(age / 1.1)) * 0.055 * energy;
    squash -= react * 0.025 * energy;
  }
  const sy = 1 + clamp(squash, -0.035, 0.035);
  return { pose: p, squashY: sy, squashX: 1 / Math.sqrt(sy) }; // volume terjaga
}
