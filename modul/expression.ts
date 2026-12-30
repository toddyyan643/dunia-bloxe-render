import * as THREE from "three";
import { mat, type Face, type Mouth } from "../engine/app/src/anim/character";

/* ============================================================
 * PRESET EKSPRESI LENGKAP + MIMIK HIDUP — DUNIA BLOXE
 * Terinspirasi sistem ekspresi animasi blocky populer secara
 * original: wajah decal besar, alis/mulut/pipi berubah,
 * partikel hati/keringat/air mata, rambut bergoyang.
 *
 * Preset: neutral, happy, talk, surprise, angry, nervous, sad
 * (dari hairface.ts) DITAMBAH shy, sleep, love, strict, laugh,
 * cry, determined, smug, grief.
 *
 * Hidup: blink 2,4-4,5 dtk, pupil mengikuti lawan bicara,
 * breathing (badan naik-turun halus), hair sway (rotasi rambut
 * mengikuti gerak kepala), partikel emosi.
 *
 * Pakai:
 *   const rig = new ExpressionRig(7);
 *   rig.attach(char.head);            // partikel hati dll
 *   rig.setEmotion("love", 200, t);
 *   const f = rig.update(t, { gx: .4, gy: 0 }, talking);
 *   char.drawFace(f.face); char.setPuff(f.cheek * .5);
 *   char.torso.position.y = .18 + f.breath;
 *   hairGroup.rotation.z = f.hairSway;
 * ============================================================ */

export type Emotion2 =
  | "neutral" | "happy" | "talk" | "surprise" | "angry" | "nervous" | "sad"
  | "shy" | "sleep" | "love" | "strict" | "laugh" | "cry"
  | "determined" | "smug" | "grief";

export type ParticleKind = "none" | "hearts" | "sweat" | "tears" | "zzz" | "sparkle";

interface Preset2 {
  mouth: Mouth; open: number; brow: number; lid: number; cheek: number;
  sweat: boolean; veins: boolean; particle: ParticleKind;
  headTilt: number; // rad, miring kepala khas emosi
  breathRate: number; // Hz napas
}
export const EXPRESSION_PRESETS: Record<Emotion2, Preset2> = {
  neutral:    { mouth: "flat",  open: 0,    brow: 0,     lid: 1,    cheek: 0.25, sweat: false, veins: false, particle: "none",    headTilt: 0,     breathRate: 0.25 },
  happy:      { mouth: "grin",  open: 0.55, brow: -0.25, lid: 0.82, cheek: 1,    sweat: false, veins: false, particle: "sparkle", headTilt: 0.06,  breathRate: 0.3 },
  talk:       { mouth: "talk",  open: 0.5,  brow: -0.1,  lid: 1,    cheek: 0.45, sweat: false, veins: false, particle: "none",    headTilt: 0.02,  breathRate: 0.3 },
  surprise:   { mouth: "o",     open: 0.8,  brow: -0.85, lid: 1.18, cheek: 0.35, sweat: false, veins: false, particle: "sparkle", headTilt: -0.05, breathRate: 0.45 },
  angry:      { mouth: "shout", open: 0.65, brow: 1,     lid: 0.78, cheek: 0.15, sweat: false, veins: true,  particle: "none",    headTilt: 0.04,  breathRate: 0.5 },
  nervous:    { mouth: "wavy",  open: 0.2,  brow: -0.7,  lid: 0.92, cheek: 0.55, sweat: true,  veins: false, particle: "sweat",   headTilt: 0.08,  breathRate: 0.55 },
  sad:        { mouth: "wavy",  open: 0.08, brow: -0.55, lid: 0.62, cheek: 0.2,  sweat: false, veins: false, particle: "tears",   headTilt: 0.1,   breathRate: 0.2 },
  shy:        { mouth: "smile", open: 0.12, brow: -0.45, lid: 0.7,  cheek: 1,    sweat: false, veins: false, particle: "hearts",  headTilt: 0.14,  breathRate: 0.35 },
  sleep:      { mouth: "o",     open: 0.18, brow: 0.05,  lid: 0.04, cheek: 0.3,  sweat: false, veins: false, particle: "zzz",     headTilt: 0.16,  breathRate: 0.14 },
  love:       { mouth: "grin",  open: 0.5,  brow: -0.5,  lid: 0.75, cheek: 1,    sweat: false, veins: false, particle: "hearts",  headTilt: 0.1,   breathRate: 0.32 },
  strict:     { mouth: "flat",  open: 0,    brow: 0.75,  lid: 0.85, cheek: 0.1,  sweat: false, veins: false, particle: "none",    headTilt: -0.03, breathRate: 0.22 },
  laugh:      { mouth: "grin",  open: 0.9,  brow: -0.4,  lid: 0.35, cheek: 1,    sweat: false, veins: false, particle: "sparkle", headTilt: -0.08, breathRate: 0.7 },
  cry:        { mouth: "shout", open: 0.55, brow: -0.8,  lid: 0.5,  cheek: 0.45, sweat: false, veins: false, particle: "tears",   headTilt: 0.12,  breathRate: 0.6 },
  determined: { mouth: "smirk", open: 0.1,  brow: 0.55,  lid: 0.9,  cheek: 0.3,  sweat: false, veins: false, particle: "sparkle", headTilt: -0.04, breathRate: 0.3 },
  smug:       { mouth: "smirk", open: 0.15, brow: -0.2,  lid: 0.68, cheek: 0.6,  sweat: false, veins: false, particle: "sparkle", headTilt: 0.09,  breathRate: 0.26 },
  grief:      { mouth: "wavy",  open: 0.05, brow: -0.65, lid: 0.42, cheek: 0.15, sweat: false, veins: false, particle: "tears",   headTilt: 0.18,  breathRate: 0.16 },
};
export const EXPRESSION_NAMES = Object.keys(EXPRESSION_PRESETS) as Emotion2[];

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };

export interface ExpressionFrame {
  face: Face; cheek: number;
  breath: number;    // offset y torso (napas)
  headTilt: number;  // rad tambahan rotasi z kepala
  hairSway: number;  // rad rotasi rambut mengikuti gerak
  particle: ParticleKind;
}

export class ExpressionRig {
  private from: Preset2 = { ...EXPRESSION_PRESETS.neutral };
  private to: Preset2 = { ...EXPRESSION_PRESETS.neutral };
  private cur: Preset2 = { ...EXPRESSION_PRESETS.neutral };
  private blendStart = -10; private blendDur = 0.18;
  private rngState: number;
  private nextBlink: number; private blinkStart = -10;
  private gx = 0; private gy = 0; private lastT = 0;
  private sway = 0; private lastTilt = 0;
  private particles = new THREE.Group();
  private particleKind: ParticleKind = "none";
  emotion: Emotion2 = "neutral";

  constructor(seed = 1) {
    this.rngState = (seed * 2654435761) >>> 0 || 1;
    this.nextBlink = 1 + this.rand() * 2;
  }
  private rand() {
    this.rngState = (this.rngState + 0x6d2b79f5) >>> 0;
    let z = this.rngState;
    z = Math.imul(z ^ (z >>> 15), z | 1); z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  }
  /** Pasang grup partikel ke kepala karakter (hati/keringat/air mata/Zzz). */
  attach(head: THREE.Group) { head.add(this.particles); }
  setEmotion(e: Emotion2, blendMs = 180, t = this.lastT) {
    this.emotion = e;
    this.from = { ...this.cur };
    this.to = { ...EXPRESSION_PRESETS[e] };
    this.blendDur = Math.max(0.12, Math.min(0.25, blendMs / 1000));
    this.blendStart = t;
  }

  private buildParticles(kind: ParticleKind) {
    this.particles.clear();
    this.particleKind = kind;
    if (kind === "none") return;
    const heart = (x: number, y: number, s: number) => {
      const g = new THREE.Group();
      const m = mat("#e5488c", 0.4);
      for (const sd of [1, -1]) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), m);
        b.position.set(sd * 0.09, 0.06, 0); g.add(b);
      }
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.26, 4), m);
      tip.rotation.set(0, Math.PI / 4, Math.PI); tip.position.y = -0.1; g.add(tip);
      g.position.set(x, y, 0.55); g.scale.setScalar(s);
      g.userData.phase = this.rand() * 6.28;
      this.particles.add(g);
    };
    const drop = (x: number, y: number, col: string, s = 1) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), mat(col, 0.25));
      body.scale.y = 1.25; g.add(body);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 10), mat(col, 0.25));
      tip.position.y = 0.16; g.add(tip);
      g.position.set(x, y, 0.58); g.scale.setScalar(s);
      g.userData.phase = this.rand() * 6.28;
      this.particles.add(g);
    };
    const zzz = (x: number, y: number, s: number) => {
      const g = new THREE.Group(); const m = mat("#7a9cc6", 0.5);
      for (const [w, dy] of [[0.24, 0.12], [0.24, -0.12]] as const) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, 0.04), m);
        bar.position.y = dy; g.add(bar);
      }
      const diag = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.04), m);
      diag.rotation.z = -0.85; g.add(diag);
      g.position.set(x, y, 0.55); g.scale.setScalar(s);
      g.userData.phase = this.rand() * 6.28;
      this.particles.add(g);
    };
    const spark = (x: number, y: number, s: number) => {
      const g = new THREE.Group(); const m = mat("#f0b928", 0.35);
      for (const rz of [0, Math.PI / 2]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.04), m);
        bar.rotation.z = rz; g.add(bar);
      }
      g.position.set(x, y, 0.55); g.scale.setScalar(s);
      g.userData.phase = this.rand() * 6.28;
      this.particles.add(g);
    };
    if (kind === "hearts") { heart(-0.85, 1.15, 1); heart(0.9, 1.35, 0.8); heart(0.72, 0.75, 0.62); }
    else if (kind === "sweat") { drop(-0.82, 1.0, "#bfe6ff"); drop(0.85, 1.2, "#bfe6ff", 0.85); drop(0.78, 0.62, "#bfe6ff", 0.7); }
    else if (kind === "tears") { drop(-0.34, 0.42, "#8fd0f5", 1.1); drop(0.34, 0.42, "#8fd0f5", 1.1); drop(-0.5, 0.1, "#8fd0f5", 0.8); drop(0.5, 0.1, "#8fd0f5", 0.8); }
    else if (kind === "zzz") { zzz(0.85, 1.3, 0.8); zzz(1.1, 1.62, 1.05); zzz(1.4, 2.0, 1.35); }
    else if (kind === "sparkle") { spark(-0.88, 1.2, 1); spark(0.92, 1.0, 0.8); spark(0.8, 1.55, 0.65); }
  }

  update(t: number, gaze: { gx: number; gy: number } = { gx: 0, gy: 0 }, talking = false): ExpressionFrame {
    const dt = Math.max(0, Math.min(0.1, t - this.lastT)); this.lastT = t;
    const k = smooth((t - this.blendStart) / this.blendDur);
    const L = (a: number, b: number) => a + (b - a) * k;
    this.cur = {
      mouth: k < 0.5 ? this.from.mouth : this.to.mouth,
      open: L(this.from.open, this.to.open), brow: L(this.from.brow, this.to.brow),
      lid: L(this.from.lid, this.to.lid), cheek: L(this.from.cheek, this.to.cheek),
      sweat: k < 0.5 ? this.from.sweat : this.to.sweat,
      veins: k < 0.5 ? this.from.veins : this.to.veins,
      particle: k < 0.5 ? this.from.particle : this.to.particle,
      headTilt: L(this.from.headTilt, this.to.headTilt),
      breathRate: L(this.from.breathRate, this.to.breathRate),
    };
    // blink 2,4-4,5 dtk (tidak saat tidur: kelopak sudah tertutup)
    if (t >= this.nextBlink) { this.blinkStart = t; this.nextBlink = t + 2.4 + this.rand() * 2.1; }
    const bp = (t - this.blinkStart) / 0.14;
    const blinkLid = bp >= 0 && bp <= 1 ? Math.abs(bp * 2 - 1) : 1;
    // pupil mengikuti lawan bicara
    const ease = 1 - Math.exp(-dt * 10);
    this.gx += (Math.max(-1, Math.min(1, gaze.gx)) - this.gx) * ease;
    this.gy += (Math.max(-1, Math.min(1, gaze.gy)) - this.gy) * ease;
    const open = talking
      ? 0.25 + 0.55 * Math.abs(Math.sin(t * 11) * 0.7 + Math.sin(t * 23.7) * 0.3)
      : this.cur.open;
    // napas + goyang rambut (spring mengikuti perubahan tilt)
    const breath = Math.sin(t * this.cur.breathRate * Math.PI * 2) * 0.018;
    const tiltVel = dt > 0 ? (this.cur.headTilt - this.lastTilt) / dt : 0;
    this.lastTilt = this.cur.headTilt;
    this.sway += (-this.sway * 14 - tiltVel * 0.55) * dt;
    const hairSway = this.sway * 0.12 + Math.sin(t * 1.9) * 0.012;
    // Partikel emosi (hati/keringat/air mata) HANYA sebentar di momen
    // puncak: muncul 1,2 detik pertama sejak emosi berganti, memudar
    // keluar, lalu hilang. Ekspresi wajah tetap natural sesudahnya,
    // partikel tidak muncul terus-menerus sepanjang baris.
    if (this.cur.particle !== this.particleKind) this.buildParticles(this.cur.particle);
    const pAge = t - this.blendStart;
    const pEnv = smooth(pAge / 0.15) * (1 - smooth((pAge - 0.8) / 0.4));
    this.particles.visible = pEnv > 0.01 && this.cur.particle !== "none";
    for (const p of this.particles.children) {
      const ph = (p.userData.phase as number) ?? 0;
      p.position.y += Math.sin(t * 2.4 + ph) * 0.0009;
      p.rotation.z = Math.sin(t * 2 + ph) * 0.18;
      const s = (1 + Math.sin(t * 3.1 + ph) * 0.1) * pEnv;
      p.scale.setScalar(Math.max(0.001, s) * (p.userData.baseScale ?? (p.userData.baseScale = p.scale.x)));
    }
    return {
      face: {
        mouth: talking && this.cur.mouth !== "shout" ? "talk" : this.cur.mouth,
        open, brow: this.cur.brow,
        lid: Math.max(0.02, this.cur.lid * blinkLid),
        gx: this.gx + Math.sin(t * 1.7) * 0.03, gy: this.gy,
        sweat: this.cur.sweat, veins: this.cur.veins,
      },
      cheek: this.cur.cheek, breath,
      headTilt: this.cur.headTilt + Math.sin(t * 0.9) * 0.015,
      hairSway, particle: this.cur.particle,
    };
  }
}
