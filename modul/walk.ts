// Sistem animasi jalan bersama DUNIA BLOXE (aturan user 2026-12-28, v5).
// Berlaku untuk SEMUA karakter yang berjalan di semua film.
//
// Langkah seperti manusia asli (v5), bukan ayunan sinus:
// - Siklus 2 langkah: tiap kaki MENAPAK (stance) 60% siklus dan MELAYANG
//   (swing) 40%, bergantian kiri-kanan berirama, ada fase tumpuan ganda
//   singkat; tidak pernah dua kaki melayang bersamaan saat berjalan.
// - Saat menapak, kaki bergerak LINEAR ke belakang relatif terhadap pinggul
//   dengan kecepatan persis kecepatan badan, jadi kaki diam terhadap tanah
//   (tidak skating/diseret). Fase dihitung dari JARAK nyata yang ditempuh
//   badan fisika (distDelta), bukan waktu.
// - Tumit menyentuh dulu (heel strike, ujung kaki terangkat), telapak rata
//   di tengah tumpuan, tumit terangkat lalu ujung kaki mendorong (toe-off).
// - Posisi kaki target diselesaikan dengan IK dua tulang (paha+betis),
//   lutut menekuk alami: hampir lurus saat menapak, menekuk saat melayang.
// - Pinggul naik-turun 2x per siklus (tertinggi di tengah tumpuan satu kaki,
//   terendah saat tumpuan ganda) dan bergoyang halus ke sisi kaki penapak;
//   tangan berayun berlawanan dengan kaki sesisi, torso berputar halus.
// Model menyamping (strafe) dan mundur memakai prinsip tumpuan yang sama
// dengan arah/model langkahnya sendiri.
import type { Pose } from "../engine/app/src/anim/character";

export type WalkArms = "swing" | "hold" | "none";
export type WalkMode = "forward" | "strafe" | "backward";

export interface WalkState {
  phase: number;   // fase siklus 2 langkah, radian (2PI = 1 siklus)
  amp: number;     // 0..1 campuran masuk/keluar jalan (tangan & torso)
  arms: WalkArms;
  mode: WalkMode;
  sideSign: number; // strafe: +1 gerak ke kiri tokoh, -1 ke kanan
}

export const newWalkState = (seed = 0): WalkState => ({
  phase: (seed % 1) * Math.PI * 2, amp: 0, arms: "swing",
  mode: "forward", sideSign: 1,
});

// Dimensi kaki tokoh (satuan lokal, sebelum skala): paha 0,72, betis sampai
// pergelangan 0,68; tinggi pergelangan saat telapak rata 0,10.
const THIGH = 0.72, SHIN = 0.68;
const STANCE = 0.6; // fraksi siklus kaki menapak

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const smooth = (x: number) => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };

// IK dua tulang bidang sagital: target pergelangan (fwd = ke depan tokoh,
// h = tinggi pergelangan dari tanah), pinggul setinggi hipY.
// Mengembalikan [rotasi paha, rotasi lutut] sesuai konvensi Pose:
// paha positif = kaki ke belakang, lutut positif = betis menekuk ke belakang.
function legIK(fwd: number, h: number, hipY: number): [number, number] {
  const down = Math.max(0.2, hipY - h);
  let r = Math.hypot(fwd, down);
  const maxR = THIGH + SHIN - 0.015;
  if (r > maxR) { const k = maxR / r; fwd *= k; r = maxR; }
  const alpha = Math.atan2(fwd, down); // arah pinggul->pergelangan dari vertikal
  const beta = Math.acos(clamp((THIGH * THIGH + r * r - SHIN * SHIN) / (2 * THIGH * r), -1, 1));
  const thighFwd = alpha + beta; // lutut di depan garis pinggul-pergelangan
  const knee = Math.PI - Math.acos(clamp(
    (THIGH * THIGH + SHIN * SHIN - r * r) / (2 * THIGH * SHIN), -1, 1));
  return [-thighFwd, knee];
}

interface FootState { fwd: number; h: number; pitch: number; stance: boolean }

// Posisi satu kaki pada fase siklus u (0..1) untuk kaki yang heel-strike di
// u=0. stepAmp = setengah jarak tempuh relatif pinggul selama menapak.
// Selama menapak fwd bergerak linear +stepAmp -> -stepAmp (diam thd tanah
// bila fase maju sebanding jarak badan); selama melayang kaki kembali ke
// depan dengan lintasan halus dan terangkat.
function footCycle(u: number, stepAmp: number, lift: number, backward = false): FootState {
  u = ((u % 1) + 1) % 1;
  if (u < STANCE) {
    const k = u / STANCE; // 0 heel-strike .. 1 toe-off
    const fwd = stepAmp * (1 - 2 * k);
    // pitch: tumit dulu (ujung naik) -> rata -> tumit naik, ujung mendorong
    let pitch: number, h: number;
    if (!backward) {
      pitch = k < 0.14 ? -0.38 * (1 - k / 0.14)
        : k > 0.72 ? 0.55 * smooth((k - 0.72) / 0.28) : 0;
      h = 0.10 + (k < 0.14 ? 0.07 * (1 - k / 0.14) : 0)
        + (k > 0.72 ? 0.09 * smooth((k - 0.72) / 0.28) : 0);
    } else { // mundur: ujung kaki menyentuh dulu
      pitch = k < 0.2 ? 0.5 * (1 - k / 0.2) : k > 0.8 ? -0.3 * smooth((k - 0.8) / 0.2) : 0.08;
      h = 0.12 + (k < 0.2 ? 0.06 * (1 - k / 0.2) : 0);
    }
    return { fwd, h, pitch, stance: true };
  }
  const k = (u - STANCE) / (1 - STANCE); // melayang ke depan
  const fwd = -stepAmp + 2 * stepAmp * smooth(k);
  const h = 0.12 + lift * Math.sin(Math.PI * Math.pow(k, 0.9));
  const pitch = backward ? 0.25 * Math.sin(Math.PI * k) : -0.18 * Math.sin(Math.PI * k) + 0.3 * (1 - k) * (1 - k);
  return { fwd, h, pitch, stance: false };
}

export function updateWalk(
  st: WalkState, velX: number, velZ: number, ry: number,
  dt: number, scale: number, distDelta?: number,
): Pose {
  const speed = Math.hypot(velX, velZ);
  const fx = Math.sin(ry), fz = Math.cos(ry);
  const rx = Math.cos(ry), rz = -Math.sin(ry);
  const fwd = velX * fx + velZ * fz;
  const side = velX * rx + velZ * rz;
  if (speed > 0.12) {
    if (Math.abs(side) > Math.abs(fwd) * 1.15) {
      st.mode = "strafe";
      st.sideSign = side > 0 ? -1 : 1;
    } else if (fwd < -0.18) st.mode = "backward";
    else st.mode = "forward";
  }
  // Panjang siklus 2 langkah (jarak badan per siklus). Langkah manusia
  // ~0,75 m; tokoh kartun tinggi ~4 satuan diskala 0,8-1,04, jadi siklus
  // 1,5 x skala memberi langkah 0,75 x skala yang proporsional.
  const cycle = (st.mode === "strafe" ? 0.95 : 1.5) * scale;
  const dist = distDelta !== undefined ? Math.abs(distDelta) : speed * dt;
  st.phase += (dist / cycle) * Math.PI * 2;
  const targetAmp = Math.min(1, speed / 0.9);
  st.amp += (targetAmp - st.amp) * Math.min(1, dt * 9);
  if (st.mode === "strafe") return strafePose(st.phase, st.amp, st.sideSign, st.arms);
  if (st.mode === "backward") return backwardPose(st.phase, st.amp, st.arms);
  return gaitPose(st.phase, st.amp, st.arms);
}

// Jalan maju manusia: kaki kiri heel-strike di u=0, kanan di u=0,5.
export function gaitPose(ph: number, amp: number, arms: WalkArms): Pose {
  const u = ((ph / (Math.PI * 2)) % 1 + 1) % 1;
  // setengah rentang relatif pinggul: badan menempuh 0,75 satuan per langkah,
  // kaki menapak 60% siklus (1,2 langkah) -> rentang 0,9, setengahnya 0,45.
  const stepAmp = 0.45;
  const hipY = 1.425 + 0.032 * amp * Math.cos(4 * Math.PI * (u - 0.3));
  const L = footCycle(u, stepAmp, 0.2);
  const R = footCycle(u + 0.5, stepAmp, 0.2);
  const sway = Math.sin(2 * Math.PI * u); // pinggul ke sisi penapak
  const armSwing = 0.48 * amp;
  // tangan berlawanan dengan kaki sesisi: tangan kiri maju saat kaki kanan maju
  const armPhase = Math.sin(2 * Math.PI * (u + 0.08));
  return {
    legL: legIK(L.fwd, L.h, hipY),
    legR: legIK(R.fwd, R.h, hipY),
    footL: L.pitch, footR: R.pitch,
    armL: arms === "swing" ? [-armSwing * armPhase, 0.1, -0.3 - 0.15 * amp * Math.max(0, armPhase)]
      : arms === "hold" ? [-0.85, 0.25, -0.75] : [0.04 * armPhase, 0.1, -0.12],
    armR: arms === "swing" ? [armSwing * armPhase, 0.1, -0.3 - 0.15 * amp * Math.max(0, -armPhase)]
      : arms === "hold" ? [-0.85, 0.25, -0.75] : [-0.04 * armPhase, 0.1, -0.12],
    torso: [0.06 * amp, 0.07 * amp * sway, 0.045 * amp * sway],
    head: [-0.03 * amp, -0.05 * amp * sway, -0.02 * amp * sway],
    hipY,
  };
}

// Jalan mundur: ujung kaki dulu, rentang langkah lebih pendek, badan
// condong ke belakang, kepala menoleh mengecek.
export function backwardPose(ph: number, amp: number, arms: WalkArms): Pose {
  const u = ((ph / (Math.PI * 2)) % 1 + 1) % 1;
  const stepAmp = 0.36;
  const hipY = 1.43 + 0.026 * amp * Math.cos(4 * Math.PI * (u - 0.3));
  // arah relatif terbalik: kaki menapak bergerak dari belakang ke depan
  const L0 = footCycle(u, stepAmp, 0.16, true);
  const R0 = footCycle(u + 0.5, stepAmp, 0.16, true);
  const L = { ...L0, fwd: -L0.fwd }, R = { ...R0, fwd: -R0.fwd };
  const sway = Math.sin(2 * Math.PI * u);
  const armSwing = 0.32 * amp;
  const armPhase = Math.sin(2 * Math.PI * (u + 0.08));
  return {
    legL: legIK(L.fwd, L.h, hipY),
    legR: legIK(R.fwd, R.h, hipY),
    footL: L.pitch, footR: R.pitch,
    armL: arms === "swing" ? [armSwing * armPhase, 0.1, -0.26]
      : arms === "hold" ? [-0.85, 0.25, -0.75] : [0, 0.1, -0.12],
    armR: arms === "swing" ? [-armSwing * armPhase, 0.1, -0.26]
      : arms === "hold" ? [-0.85, 0.25, -0.75] : [0, 0.1, -0.12],
    torso: [-0.07 * amp, 0.05 * amp * sway, 0.04 * amp * sway],
    head: [0.04 * amp, -0.35 * amp, 0],
    hipY,
  };
}

// Langkah menyamping: kaki arah gerak melangkah keluar dan menapak,
// kaki lain merapat; kaki penapak bergerak linear berlawanan arah gerak
// relatif pinggul (diam terhadap tanah), yang berpindah terangkat.
// Badan tetap menghadap arah pandang, pinggul bergeser/miring ke arah gerak.
export function strafePose(
  ph: number, amp: number, sideSign: number, arms: WalkArms,
): Pose {
  const u = ((ph / (Math.PI * 2)) % 1 + 1) % 1;
  const d = sideSign; // +1 gerak ke kiri tokoh (+x lokal kaki kiri)
  const hipY = 1.43 + 0.028 * amp * Math.cos(4 * Math.PI * (u - 0.3));
  // target lateral tiap kaki (positif = ke kiri tokoh). Kaki pemimpin
  // (sisi arah gerak) menapak lebih lama; di sini simetris bergantian.
  const lat = (uu: number) => {
    const f = footCycle(uu, 0.3, 0.16);
    // fwd siklus dipakai sebagai posisi lateral relatif arah gerak
    return { pos: d * f.fwd, h: f.h, pitch: f.pitch, stance: f.stance };
  };
  const L = lat(u), R = lat(u + 0.5);
  // abduksi: sudut kaki dari vertikal ke samping + tekukan lutut saat angkat
  const abd = (pos: number, base: number) =>
    clamp(Math.atan2(pos - base, hipY) * 1.15, -0.65, 0.65);
  const knee = (f: { h: number; stance: boolean }) =>
    f.stance ? 0.12 : 0.12 + clamp((f.h - 0.12) * 2.4, 0, 0.55);
  const sway = Math.sin(2 * Math.PI * u);
  return {
    legL: [0.04 * sway * amp, knee(L)],
    legR: [-0.04 * sway * amp, knee(R)],
    legLz: abd(L.pos, 0.27),
    legRz: abd(R.pos, -0.27),
    footL: L.pitch * 0.5, footR: R.pitch * 0.5,
    armL: arms === "hold" ? [-0.85, 0.25, -0.75] : [-0.12 * sway * amp, 0.55 * amp, -0.3],
    armR: arms === "hold" ? [-0.85, 0.25, -0.75] : [0.12 * sway * amp, 0.55 * amp, -0.3],
    torso: [0.03 * amp, 0, -0.08 * d * amp + 0.03 * sway * amp],
    head: [0, 0.06 * d * amp, 0.03 * d * amp],
    hipY,
  };
}
