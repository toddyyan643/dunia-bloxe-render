import type { Actor, Expr } from "./actors";
import type { Stage, ActorName } from "./engine";
import { lerp, smooth } from "./kit";

export type Ctx = {
  s: Stage;
  t: number; // waktu global
  l: number; // waktu di dalam shot
  k: number; // progres 0..1
  talk: boolean;
  who: string; // warna pembicara
};
export type Hud = { label: string; value: string; bar: number; color: string } | null;
export type Shot = { t: number; run: (c: Ctx) => void; hud?: (c: Ctx) => Hud; badge?: (c: Ctx) => string };

const SPEED = 14;
const PINK = "#ff6fc0", BLUE = "#9fd8ff", ORANGE = "#ffbb4d";
const talks = (c: Ctx, color: string) => c.talk && c.who === color;

/* ---------- pose ---------- */
function sit(a: Actor, bend = -1.35) {
  a.legs[0].rotation.set(bend, 0, -0.06);
  a.legs[1].rotation.set(bend, 0, 0.06);
}
function arms(a: Actor, x: number, z = 0) {
  a.arms[0].rotation.set(x, 0, -z);
  a.arms[1].rotation.set(x, 0, z);
}
/** kedua tangan bertemu di depan dada */
function hold(a: Actor, x = -1.15, inward = 0.55) {
  a.arms[0].rotation.set(x, 0, inward);
  a.arms[1].rotation.set(x, 0, -inward);
}
function breathe(c: Ctx, a: Actor, phase = 0) {
  a.body.position.y = Math.sin(c.t * 2.6 + phase) * 0.03;
  a.head.rotation.z = Math.sin(c.t * 1.7 + phase) * 0.04;
}

type RideOpt = {
  rider?: ActorName;
  pass?: ActorName | null;
  coat?: "sail" | "cover" | "solo" | null;
  dimasFace?: Expr;
  dindaFace?: Expr;
  x?: number;
  z?: number;
  turn?: number; // kepala Dimas
  dturn?: number;
  still?: boolean;
  lean?: number;
  side?: number;
  drop?: number;
};

/** motor + penumpang, menghadap +z */
function ride(c: Ctx, o: RideOpt = {}) {
  const { s, t } = c;
  const x = o.x ?? 0, z = o.z ?? 0;
  const bob = o.still ? 0 : Math.sin(t * 11) * 0.035;
  s.show(s.scooter.group, x, bob, z);
  s.scooter.wheels.forEach((w) => (w.rotation.x = o.still ? 0 : t * SPEED * 1.1));
  const d = s.actor(o.rider ?? "dimas", x, 0.35 + bob * 1.4, z + 0.05);
  d.helmet.visible = true;
  sit(d);
  hold(d, -1.2, 0.05);
  d.arms[0].rotation.z = -0.12;
  d.arms[1].rotation.z = 0.12;
  d.head.rotation.y = o.turn ?? Math.sin(t * 0.9) * 0.06;
  d.face(o.dimasFace ?? "normal", talks(c, BLUE));
  const pass = o.pass === undefined ? "dinda" : o.pass;
  let p: Actor | undefined;
  if (pass) {
    p = s.actor(pass, x + (o.side ?? 0), 0.35 + bob * 1.2 - (o.drop ?? 0), z - 1.12);
    p.helmet.visible = true;
    sit(p, -1.25);
    hold(p, -1.45, 0.28);
    p.head.rotation.y = o.dturn ?? -0.25;
    p.head.rotation.z = -0.12;
    p.body.rotation.x = o.lean ?? 0.04;
    p.face(o.dindaFace ?? "normal", talks(c, PINK));
  }
  const coat = o.coat === undefined ? "sail" : o.coat;
  if (coat) {
    s.show(s.coat.group, x, 0.35 + bob * 1.4, z);
    s.coat.update(o.still ? t * 0.3 : t, coat);
  }
  return { d, p };
}

function road(c: Ctx, mood: "rain" | "night" | "sunny" = "rain", speed = SPEED) {
  c.s.mood(mood);
  c.s.set("street", c.t, c.t * speed);
}
const wet = (c: Ctx) => c.s.rainOn(c.t);

/* ---------- jenis shot berulang ---------- */
/** dua orang dilihat dari depan */
const front2 = (dimasFace: Expr, dindaFace: Expr, o: RideOpt = {}, mood: "rain" | "night" = "rain") => (c: Ctx) => {
  road(c, mood);
  ride(c, { dimasFace, dindaFace, side: -0.55, dturn: -0.45, ...o });
  const z = c.k * 0.6;
  c.s.look(-5.4, 5.5, 9.4 - z, -0.3, 4.0, -0.5, 36);
  wet(c);
};
const dimasClose = (face: Expr, o: RideOpt = {}, mood: "rain" | "night" = "rain", side = 1) => (c: Ctx) => {
  road(c, mood);
  ride(c, { dimasFace: face, ...o });
  c.s.look(side * 1.9, 5.3, 7.8 - c.k * 0.9, 0, 4.35, 0, 36);
  wet(c);
};
/** wajah Dinda di balik jas hujan */
const dindaClose = (face: Expr, o: { night?: boolean; outfit?: ActorName; rider?: ActorName; cap?: boolean; lean?: number } = {}) => (c: Ctx) => {
  road(c, o.night ? "night" : "rain");
  const { p } = ride(c, { pass: o.outfit ?? "dinda", rider: o.rider, coat: null, dindaFace: face, dturn: -1.6, lean: o.lean ?? 0.1, drop: 0.3, side: -0.2, dimasFace: "normal", turn: 0.1 });
  if (p) {
    p.head.rotation.z = face === "closed" ? -0.24 : -0.1;
    p.head.rotation.x = face === "closed" ? 0.12 : 0;
    p.head.position.x = 0;
    p.cap.visible = !!o.cap;
  }
  c.s.show(c.s.hood, 3.4, 5.2 + Math.sin(c.t * 3) * 0.05, -0.5, -Math.PI / 2);
  c.s.look(-6.9 + c.k * 0.7, 5.2, -2.6, -0.1, 4.25, -0.95, 34);
};

/** rumah + bapak menunggu di pagar */
function gate(c: Ctx, face: Expr, camZ: number, camY = 4.6, pass = false, night = false) {
  const { s, t } = c;
  s.mood(night ? "night" : "rain");
  s.set("home", t);
  const b = s.actor("bapak", -0.2, 0.55, -3.9);
  hold(b, -1.25, 0.75);
  b.face(face, talks(c, ORANGE));
  breathe(c, b);
  if (pass) {
    const x = lerp(-10, 12, c.k);
    s.show(s.scooter.group, x, 0, 1.6, Math.PI / 2);
    s.scooter.wheels.forEach((w) => (w.rotation.x = t * 14));
    const d = s.actor("dimasOjek", x, 0.35, 1.6, Math.PI / 2);
    d.helmet.visible = true;
    sit(d);
    hold(d, -1.2, 0);
    s.show(s.coat.group, x, 0.35, 1.6, Math.PI / 2);
    s.coat.update(t, "cover");
  }
  s.look(0.6, camY, camZ, 0, 4.4, -4, 38);
  wet(c);
}

/** motor lewat di depan gerobak sate */
function cartShot(c: Ctx, o: { mood?: "rain" | "night"; pass?: boolean; zoom?: number; face?: Expr } = {}) {
  const { s, t } = c;
  s.mood(o.mood ?? "rain");
  s.set("home", t);
  s.show(s.cart.group, 0, 0, -1.2);
  s.cart.update(t);
  s.cart.vendor.face(o.face ?? "closed", false);
  s.cart.vendor.head.rotation.y = o.face === "smile" ? 0 : Math.sin(t * 6) * 0.3;
  if (o.pass) ride(c, { x: lerp(-9, 9, c.k), z: 6, coat: "cover", pass: null });
  if (o.pass) {
    const x = lerp(-9, 9, c.k);
    [s.scooter.group, s.coat.group].forEach((g) => (g.rotation.y = Math.PI / 2, g.position.set(x, 0, 3.2)));
    const d = s.actor("dimas", x, 0.35, 3.2, Math.PI / 2);
    d.helmet.visible = true;
    sit(d);
    hold(d, -1.2, 0);
  }
  const zm = o.zoom ?? 1;
  s.look(1.0, 5.0, (14.5 - c.k * 1.2) * zm, 0, 4.3, -1, 40);
  wet(c);
}

/** dua anak sekolah berdiri */
function couple(c: Ctx, a: ActorName, b: ActorName, x = 1.45) {
  const d = c.s.actor(a, -x, 0, 0, 0.18);
  const m = c.s.actor(b, x, 0, 0, -0.18);
  breathe(c, d);
  breathe(c, m, 2);
  return [d, m] as const;
}

function ojek(pass: ActorName | null, km: number) {
  return {
    run: (c: Ctx) => {
      road(c, "sunny", 12);
      const { p, d } = ride(c, { rider: "dimasOjek", pass, coat: null, dimasFace: "smile", turn: 0.5 });
      if (p) {
        p.head.rotation.y = 0.85;
        p.face(pass === "penumpang1" ? "surprised" : "happy", talks(c, "#8dff6a"));
        if (pass === "penumpang3") arms(p, -2.6, 0.5);
      }
      d.face("smile");
      c.s.look(11.5, 5.4, 4.2 - c.k, 0, 3.6, -0.3, 40);
    },
    hud: () => ({ label: "JARAK ANTAR", value: `${km} KM`, bar: 0.22, color: "#5cff6a" }),
  };
}

function muter(from: number, to: number) {
  return {
    run: (c: Ctx) => {
      road(c, "rain");
      ride(c, { rider: "dimasOjek", pass: null, coat: "cover", turn: 0.35 });
      c.s.look(11, 6, 5 - c.k * 2, 0, 3.6, -0.5, 40);
      wet(c);
    },
    hud: (c: Ctx) => {
      const v = Math.round(lerp(from, to, c.k));
      return { label: "JARAK PULANG", value: `${v} KM`, bar: v / 15, color: "#ffd21f" };
    },
  };
}

function platformShot(c: Ctx) {
  c.s.mood("sunny");
  c.s.set("platform", c.t);
}

function lobbyShot(c: Ctx) {
  c.s.mood("indoor");
  c.s.set("lobby", c.t);
}

function phoneUp(c: Ctx, a: Actor, idx: number) {
  a.arms[1].rotation.set(-2.2, 0, -0.45);
  const g = a.group;
  c.s.show(c.s.phone[idx], g.position.x + Math.cos(g.rotation.y) * 0.95, 4.6, g.position.z - Math.sin(g.rotation.y) * 0.95 + 0.8, g.rotation.y - 0.4);
}

function gangShot(c: Ctx, mood: "rain" | "night") {
  c.s.mood(mood);
  c.s.set("gang", c.t);
}

/** lorong rumah sakit */
function corridor(c: Ctx, dimasFace: Expr, withBapak: boolean, box: "closed" | "none" | "bapak" = "closed") {
  const { s, t } = c;
  s.mood("indoor");
  s.set("hospital", t);
  const d = s.actor("dimasBatik", 1.0, -0.15, -3.1);
  sit(d, -1.5);
  hold(d, -0.95, 0.4);
  d.face(dimasFace, talks(c, BLUE));
  breathe(c, d);
  s.show(s.lapSheet, 1.0, 1.55, -0.95).rotation.x = -0.15;
  if (box === "closed") {
    s.show(s.ring.group, 1.0, 2.95, -1.1);
    s.ring.open(false);
  }
  let b: Actor | undefined;
  if (withBapak) {
    b = s.actor("bapak", -1.8, -0.15, -3.1, 0.12);
    sit(b, -1.5);
    hold(b, -0.8, 0.15);
    b.face("normal", talks(c, ORANGE));
    breathe(c, b, 1);
  }
  return { d, b };
}

function wardShot(c: Ctx, face: Expr, dface: Expr) {
  const { s, t } = c;
  s.mood("indoor");
  s.set("ward", t);
  const p = s.actor("dindaGown", 1.36, 1.44, -0.6, 0);
  // bersandar di bantal, kaki lurus ke +x
  p.group.rotation.set(0, 0, 0.75);
  p.legs.forEach((leg) => leg.rotation.set(0, 0, 0.82));
  p.head.rotation.set(0, 0.2, -0.4);
  arms(p, -0.9);
  p.face(face, talks(c, PINK));
  const d = s.actor("dimasBatik", 2.6, -0.1, 1.1, -0.85);
  sit(d, -1.4);
  hold(d, -1.3, 0.35);
  d.body.rotation.x = 0.1;
  d.face(dface, talks(c, BLUE));
}

function wedShot(c: Ctx) {
  const { s, t } = c;
  s.mood("dusk");
  s.set("wedding", t);
  const a = s.actor("bapakWed", 0, 0.45, -2.5);
  hold(a, -1.2, 0.7);
  a.face("happy");
  const b = s.actor("ibuWed", -3.4, 0.45, -3.2, 0.15);
  b.face("smile");
  const d = s.actor("oom", 3.4, 0.45, -3.2, -0.15);
  d.face("smile");
  breathe(c, a);
  breathe(c, b, 1);
  breathe(c, d, 2);
}

function brokenCar(c: Ctx, holding: boolean) {
  const { s } = c;
  gangShot(c, "rain");
  s.show(s.car, 0, 0.4, -3);
  s.car.scale.setScalar(1.05);
  const p = s.actor("dindaWed", -3.4, 0, 0.5, 0.2);
  const d = s.actor("dimasWed", 3.4, 0, 0.5, -0.2);
  p.face(holding ? "smile" : "surprised");
  d.face(holding ? "smile" : "sad");
  if (holding) {
    s.show(s.scooter.group, 4.6, 0, 1.4, -0.9);
    s.show(s.holdSheet, 2.7, 2.9, 1.9, -0.2);
    hold(d, -1.5, -0.1);
  } else {
    d.arms[0].rotation.set(-1.8, 0, 0.7);
    breathe(c, p);
  }
  s.look(0, 7, 22 - c.k * 3, 0, 4.4, -2, 40);
  wet(c);
}

/* ---------- daftar adegan (detik mulai) ---------- */
export const SHOTS: Shot[] = [
  { t: 0, run: front2("smile", "happy") },
  { t: 1, run: dindaClose("happy") },
  { t: 2, run: dindaClose("side") },
  { t: 3, run: (c) => {
      // lewat warung Bu Tini
      c.s.mood("rain");
      c.s.set("street", c.t, c.t * 7 + 47);
      ride(c, { coat: "cover" });
      c.s.look(-8.2 + c.k * 0.6, 4.6, -2 + c.k * 2, 0, 3.7, -0.3, 54);
      wet(c);
    } },
  { t: 5, run: (c) => {
      road(c);
      ride(c, { coat: "cover", turn: 0.55, dimasFace: "normal" });
      c.s.look(8 - c.k, 4.8, 7, 0, 3.8, 0, 38);
      wet(c);
    } },
  { t: 6, run: dindaClose("normal") },
  { t: 8.4, run: dindaClose("happy", { lean: 0.14 }) },
  { t: 9.8, run: front2("normal", "normal") },
  { t: 11, run: dimasClose("normal") },
  { t: 12, run: dimasClose("smile", {}, "rain", -1) },
  { t: 12.75, run: (c) => gate(c, "angry", 11, 5, true) },
  { t: 14.1, run: (c) => gate(c, "angry", 8.5 - c.k) },
  { t: 15, run: front2("normal", "smile") },
  { t: 16.6, run: front2("surprised", "happy", { lean: 0.14 }) },
  { t: 18, run: dimasClose("surprised", {}, "rain", -0.6) },
  { t: 19, run: (c) => {
      road(c);
      ride(c, { coat: null, pass: null });
      c.s.look(0.9, 6.2 - c.k, -4.4, 0, 4.2, 0, 36);
    } },
  { t: 20.2, run: (c) => {
      road(c);
      ride(c, { coat: null });
      c.s.show(c.s.hood, 3.0, 4, -0.5, -Math.PI / 2);
      c.s.look(-4, 3.2 - c.k, -3.4, 0, 2.4, 0, 40);
    } },
  { t: 20.9, run: dindaClose("up") },
  { t: 22.2, run: dindaClose("closed") },
  { t: 24.3, run: dindaClose("surprised", { lean: -0.02 }) },
  { t: 25, run: (c) => {
      road(c, "rain", 8);
      ride(c, { dindaFace: "happy", dimasFace: "normal" });
      c.s.show(c.s.cart.group, -7.5, 0, lerp(2, -14, c.k), Math.PI / 2 - 0.4);
      c.s.cart.update(c.t);
      c.s.look(4.5 - c.k, 5.8, 17 - c.k * 5, -1, 3.8, -1, 38);
      wet(c);
    } },
  { t: 27.2, run: front2("normal", "smile") },
  { t: 28.6, run: (c) => cartShot(c, { zoom: 1.05 }) },
  { t: 30.2, run: (c) => {
      road(c, "rain", 8);
      ride(c, { x: 1, coat: "sail", pass: null });
      c.s.show(c.s.cart.group, -6.5, 0, lerp(-3, -13, c.k), 0.7);
      c.s.cart.update(c.t);
      c.s.look(2.5, 5.6, 14, -1, 3.8, -2, 38);
      wet(c);
    } },
  { t: 31.6, run: (c) => cartShot(c, { zoom: 0.82 }), badge: (c) => (c.l > 0.8 ? "3x" : "") },
  { t: 33.5, run: (c) => gate(c, "angry", 6.8 - c.k * 0.5) },
  { t: 34.8, run: (c) => gate(c, "angry", 2.6 - c.k * 0.4, 5.1) },
  { t: 35.8, run: (c) => {
      gate(c, "angry", 7.5);
      const [a, b] = couple(c, "dinda", "dimas", 2.4);
      a.group.position.z = b.group.position.z = -0.4;
      a.group.rotation.y = Math.PI - 0.3;
      b.group.rotation.y = Math.PI + 0.3;
      a.helmet.visible = b.helmet.visible = true;
      c.s.look(0.4, 5.4, 8.5, 0, 4.2, -4, 40);
    } },
  { t: 36.8, run: (c) => {
      c.s.mood("rain");
      c.s.set("paddy", c.t);
      const [p, d] = couple(c, "dinda", "dimas");
      p.helmet.visible = d.helmet.visible = true;
      d.face(c.t < 38.9 ? "side" : "surprised");
      p.face(c.t < 38.9 ? "normal" : "smile", talks(c, PINK));
      hold(p, -0.7, 0.3);
      arms(d, c.t > 38.9 ? -0.2 : -0.9, 0.25);
      if (c.t > 38.6) c.s.show(c.s.chicken, lerp(3, 0.3, c.k), 0, 2.4, -1.2);
      c.s.look(0, 5, 16.5 - c.k, 0, 3.3, 0, 38);
      wet(c);
    } },
  { t: 40, run: (c) => {
      c.s.mood("sunny");
      c.s.set("home", c.t);
      const [p, d] = couple(c, "dinda", "dimas");
      const given = c.t > 42;
      arms(p, -1.35);
      arms(d, -1.35);
      p.face(given ? "happy" : "smile");
      d.face(given ? "happy" : "smile");
      if (given) {
        c.s.show(c.s.holdSheet, 0.2, 3.3 + Math.sin(c.t * 6) * 0.05, 1.2).scale.setScalar(0.5);
        c.s.confettiOn(c.t);
      } else c.s.show(c.s.gift, 0, 3.0, 1.7);
      c.s.look(0, 4.8, 15 - c.k * 1.5, 0, 3.4, 0, 38);
    } },
  { t: 43.2, run: (c) => {
      c.s.mood("sunny");
      c.s.set("home", c.t);
      const [p, d] = couple(c, "dinda", "dimas", 1.9);
      hold(d, -1.55, -0.12);
      p.face(c.t > 45 ? "side" : "normal");
      d.face("surprised", false);
      c.s.show(c.s.holdSheet, 1.5, 2.95, 1.45, -0.18);
      c.s.look(-0.3, 4.8, 14.5 - c.k, 0.1, 3.4, 0, 38);
    } },
  { t: 46.2, run: (c) => {
      c.s.mood("sunny");
      c.s.set("home", c.t);
      const [p, d] = couple(c, "dinda", "dimas");
      p.head.rotation.y = 0.55;
      p.face(c.t > 47 ? "happy" : "smile", talks(c, PINK));
      d.face("surprised");
      arms(p, -1.1, 0.2);
      c.s.look(-1.6, 5, 8.2 - c.k, -0.6, 4.1, 0, 38);
    } },
  { t: 48, run: (c) => {
      c.s.mood("sunny");
      c.s.set("home", c.t);
      const [p, d] = couple(c, "dinda", "dimas", 1.35);
      p.face("happy", talks(c, PINK));
      d.face("smile");
      arms(p, -2.9, -0.1);
      arms(d, -2.9, -0.1);
      c.s.show(c.s.holdSheet, 0, 6.5 + Math.sin(c.t * 4) * 0.1, 0.2).rotation.x = -1.15;
      c.s.holdSheet.scale.set(1.9, 1.3, 1.5);
      c.s.look(0, 4.6, 11 - c.k, 0, 4.4, 0, 38);
    } },
  { t: 50, run: (c) => {
      lobbyShot(c);
      const [p, d] = couple(c, "dindaPink", "dimasDenim");
      c.s.show(c.s.suitcase, -3.4, 0, 0.3);
      p.face("sad");
      d.face("sad");
      hold(d, -1.25, 0.45);
      c.s.show(c.s.heldHelmet, 1.3, -1.6, 1.4, -0.3);
      c.s.look(0, 5.2, 15 - c.k, 0, 3.8, -1, 40);
    } },
  { t: 51.4, run: (c) => {
      platformShot(c);
      const d = c.s.actor("dimasDenim", -0.6, 0, -4, Math.PI);
      d.arms[1].rotation.set(0, 0, 2.6 + Math.sin(c.t * 9) * 0.25);
      c.s.look(0, 7, 8 - c.k * 2, -1.5, 3.6, -8, 42);
    } },
  { t: 52.4, run: (c) => {
      platformShot(c);
      const d = c.s.actor("dimasDenim", -0.5, 0, -3);
      d.face("sad");
      hold(d, -0.8, 0.2);
      c.s.show(c.s.heldHelmet, 0.4, -2.0, -1.7);
      c.s.look(0, 6, 7 + c.k * 5, -0.8, 3.8, -4, 42);
    } },
  { t: 53.6, run: (c) => {
      c.s.mood("dusk");
      c.s.set("train", c.t);
      const p = c.s.actor("dindaPink", -0.6 + Math.sin(c.t * 7) * 0.02, 0.45, -2.4, 0.12);
      sit(p, -1.5);
      hold(p, -0.8, 0.5);
      p.face("sad");
      p.head.rotation.z = 0.14;
      c.s.show(c.s.phone[0], -0.5, 2.9, -0.7).rotation.x = -0.9;
      c.s.look(0.5, 5.2, 9.5 - c.k, -0.3, 4, -2, 40);
    } },
  { t: 55.4, run: (c) => {
      road(c, "sunny", 12);
      const { d } = ride(c, { rider: "dimasOjek", pass: null, coat: null, turn: 0.45 });
      d.face("smile");
      c.s.look(10, 5.4, 8 - c.k * 2, 0, 3.4, 0, 40);
    } },
  { t: 58, ...ojek("penumpang1", 2) },
  { t: 60, ...ojek("penumpang2", 2) },
  { t: 61, ...ojek("penumpang3", 2) },
  { t: 62.8, ...muter(5, 9) },
  { t: 64.2, run: (c) => {
      gate(c, "normal", 9, 5);
      const x = lerp(-3, 5, c.k);
      ride(c, { x, z: 2, pass: null, coat: "cover", rider: "dimasOjek" });
      [c.s.scooter.group, c.s.coat.group].forEach((g) => (g.rotation.y = Math.PI / 2, g.position.set(x, 0, 2)));
      const d = c.s.actor("dimasOjek", x, 0.35, 2, Math.PI / 2);
      d.helmet.visible = true;
      sit(d);
      c.s.look(1.4, 5.6, 12.5, 0, 4, -3, 38);
    } },
  { t: 66, run: (c) => gate(c, "smile", 4.6 - c.k * 0.6, 5) },
  { t: 68, run: (c) => {
      c.s.mood("rain");
      c.s.set("paddy", c.t);
      ride(c, { rider: "dimasOjek", pass: null, coat: "solo", dimasFace: "normal", turn: 0.1 });
      const b = c.s.actor("bapak", -3.4, 0, -10);
      b.arms[1].rotation.set(-2.8, 0, 0);
      c.s.show(c.s.hood, -3, 7.2, -9.8).scale.set(0.2, 0.08, 1);
      c.s.look(4.5, 6, 12 - c.k, -0.5, 3.6, -1, 38);
      wet(c);
    } },
  { t: 69.6, run: (c) => {
      c.s.mood("rain");
      c.s.set("paddy", c.t);
      ride(c, { rider: "dimasOjek", pass: null, coat: "solo", dimasFace: "smile", turn: 0.3 });
      c.s.look(3.2, 5.6, 7.4 - c.k * 0.8, 0, 4.1, 0, 36);
      wet(c);
    } },
  { t: 71.6, run: (c) => {
      platformShot(c);
      const d = c.s.actor("dimasDenim", -1.4, 0, -2, Math.PI);
      d.arms[1].rotation.set(0, 0, 2.6 + Math.sin(c.t * 8) * 0.25);
      c.s.look(1.2, 6.4, 7 - c.k, -2.6, 4, -6, 42);
    } },
  { t: 73.4, run: (c) => {
      lobbyShot(c);
      const d = c.s.actor("dimasDenim", 0.2, 0, 0.5);
      phoneUp(c, d, 0);
      d.face(c.t > 74.8 ? "smile" : "normal", talks(c, BLUE));
      const p = c.s.actor("dindaPink", -3.4, 0, -4, 0.3);
      phoneUp(c, p, 1);
      c.s.look(0.4, 5.3, 10.5 - c.k, 0.1, 4.6, 0, 38);
    } },
  { t: 76.3, run: (c) => {
      lobbyShot(c);
      const p = c.s.actor("dindaPink", 0, 0, 0, 0.1);
      phoneUp(c, p, 1);
      p.face(c.t > 77.4 ? "happy" : "smile", talks(c, PINK));
      breathe(c, p);
      c.s.look(-0.6, 5, 7.6 - c.k, 0.2, 4.3, 0, 38);
    } },
  { t: 78.1, run: (c) => {
      lobbyShot(c);
      const p = c.s.actor("dindaPink", -2.3, 0, -2, 0.5);
      phoneUp(c, p, 1);
      p.face("happy");
      const d = c.s.actor("dimasDenim", 1.4, 0, 0.6, -0.5);
      d.face("smile");
      c.s.look(0, 5.3, 12, 0, 4.2, -1, 40);
    } },
  { t: 79, run: (c) => {
      c.s.mood("sunny");
      c.s.set("stall", c.t);
      const d = c.s.actor("dimasOjek", 0, 0, -1.7);
      d.arms[0].rotation.set(-1.6 - Math.abs(Math.sin(c.t * 5)) * 0.4, 0, 0.3);
      d.face("smile");
      d.head.rotation.x = 0.15;
      c.s.show(c.s.jars);
      c.s.look(0.6, 6.4, 10 - c.k, 0, 3.8, -0.5, 40);
    },
    hud: (c) => ({ label: `TAHUN ${Math.min(4, 1 + Math.floor(c.k * 4.2))}`, value: `Rp ${(Math.round(lerp(9, 34, c.k)) * 100000).toLocaleString("id-ID")}`, bar: lerp(0.15, 0.7, c.k), color: "#5cff6a" }) },
  { t: 81.3, run: (c) => {
      c.s.mood("indoor");
      c.s.set("lobby", c.t);
      const d = c.s.actor("dimasOjek", 0, 0, 0);
      hold(d, -1.35, 0.5);
      const open = c.t > 82.2;
      d.face(open ? "up" : "normal");
      c.s.show(c.s.ring.group, 0, 3.25, 1.55).rotation.x = 0.25;
      c.s.ring.open(open);
      c.s.look(0, 4.9, 8 - c.k * 0.8, 0, 3.9, 0, 38);
    } },
  { t: 83.4, run: (c) => {
      lobbyShot(c);
      const [p, d] = couple(c, "dindaGrad", "dimasBatik");
      p.cap.visible = true;
      p.face("happy");
      d.face("happy");
      arms(p, -0.2, 2.4 + Math.sin(c.t * 8) * 0.2);
      hold(d, -1.3, 0.45);
      p.body.position.y = Math.abs(Math.sin(c.t * 6)) * 0.3;
      c.s.show(c.s.heldHelmet, 1.3, -1.6, 1.4, -0.3);
      c.s.confettiOn(c.t);
      c.s.look(0, 5.2, 15 - c.k, 0, 4.0, -1, 40);
    } },
  { t: 85, run: (c) => {
      gangShot(c, "rain");
      const [p, d] = couple(c, "dindaGrad", "dimasBatik");
      p.cap.visible = true;
      p.face(c.t > 85.5 ? "happy" : "surprised");
      d.face("smile");
      hold(p, -1.2, 0.5);
      c.s.show(c.s.heldHelmet, -1.3, -1.7, 1.4, 0.2);
      c.s.look(0, 5.2, 15 - c.k, 0, 4.2, -1, 40);
      wet(c);
    } },
  { t: 86.4, run: (c) => {
      gangShot(c, "night");
      const [p, d] = couple(c, "dindaGrad", "dimasBatik", 1.1);
      p.helmet.visible = d.helmet.visible = true;
      p.face("closed", false);
      d.face("surprised");
      p.head.rotation.z = c.t > 87.4 ? -0.28 : -0.08;
      p.group.position.z = 0.5;
      c.s.look(-0.8, 5.2, 8.5 - c.k * 1.2, -0.2, 4.3, 0, 38);
      wet(c);
    } },
  { t: 88.8, run: (c) => {
      gangShot(c, "night");
      const d = c.s.actor("dimasBatik", 0, 0, 0);
      d.helmet.visible = true;
      hold(d, -1.35, 0.5);
      const open = c.t > 89.5 && c.t < 90.3;
      d.face(c.t < 89.5 ? "up" : open ? "smile" : "sad");
      c.s.show(c.s.ring.group, 0, 3.25, 1.55).rotation.x = 0.25;
      c.s.ring.open(open);
      if (c.t > 90.2) {
        const p = c.s.actor("dindaGrad", -2.6, 0, -5, 0.2);
        p.helmet.visible = true;
        c.s.show(c.s.scooter.group, -3.2, 0, -5.5, 0.2);
      }
      c.s.look(0, 5.2, 8.2 + (c.t > 90.2 ? 2.5 : 0), 0, 4.1, 0, 38);
      wet(c);
    } },
  { t: 91.4, run: dimasClose("side", { rider: "dimasBatik", pass: null, coat: "cover", turn: -0.7 }, "night", 0.6) },
  { t: 92.3, run: (c) => {
      road(c, "night", 10);
      ride(c, { rider: "dimasBatik", pass: "dindaGrad", coat: "cover" });
      c.s.look(1.5, 24 + c.k * 3, -12, 0, 0, 3, 36);
      wet(c);
    },
    hud: (c) => (c.t > 93 ? { label: "JARAK PULANG", value: `${Math.round(lerp(11, 14, c.k))} KM`, bar: 0.93, color: "#ffd21f" } : null) },
  { t: 94.2, run: (c) => cartShot(c, { mood: "night", zoom: 0.95 }) },
  { t: 95.6, run: (c) => cartShot(c, { mood: "night", zoom: 0.84 }), badge: () => "2x" },
  { t: 97, run: dindaClose("side", { night: true, outfit: "dindaGrad", rider: "dimasBatik", cap: true }) },
  { t: 98, run: dindaClose("closed", { night: true, outfit: "dindaGrad", rider: "dimasBatik", cap: true }) },
  { t: 98.9, run: dimasClose("smile", { rider: "dimasBatik", pass: null, coat: "cover" }, "night", -1) },
  { t: 100, run: (c) => dimasClose(c.t > 100.7 ? "normal" : "side", { rider: "dimasBatik", pass: null, coat: "cover", turn: -0.45 }, "night")(c) },
  { t: 101.9, run: (c) => {
      road(c, "night", 8);
      const { p, d } = ride(c, { rider: "dimasBatik", pass: "dindaGrad", coat: null, turn: -1.1, dimasFace: "surprised", dindaFace: "closed", dturn: -0.8, lean: 0.14 });
      if (c.t > 104.6) p!.face("sad");
      if (c.t > 105.8) d.face("cry");
      c.s.show(c.s.hood, 4, 7.5, -3.5, -Math.PI / 2).scale.set(0.45, 0.45, 1);
      const zm = c.t > 104.6 ? 0.8 : 1;
      c.s.look(-7.8 * zm, 5.6, -1.8 * zm, 0, 4.2, -0.6, 36);
      wet(c);
    } },
  { t: 106.7, run: (c) => {
      road(c, "night", 9);
      ride(c, { rider: "dimasBatik", pass: "dindaGrad", coat: "solo", dindaFace: "closed", dimasFace: "sad", lean: 0.18 });
      c.s.show(c.s.basket, 0, 3.3, 2.1);
      c.s.look(10.5 - c.k, 5, 6, 0, 3.6, -0.3, 40);
      wet(c);
    } },
  { t: 108.5, run: (c) => cartShot(c, { mood: "night", zoom: 1.1, face: "surprised" }) },
  { t: 109.2, run: (c) => {
      road(c, "night", 30);
      ride(c, { rider: "dimasBatik", pass: "dindaGrad", coat: "cover" });
      c.s.look(8, 3 + c.k, 8, 0, 3.6, -0.3, 42);
      c.s.camera.rotateZ(-0.09);
      wet(c);
    } },
  { t: 111, run: dimasClose("cry", { rider: "dimasBatik", pass: null, coat: "cover" }, "night", 0.4) },
  { t: 113, run: (c) => {
      c.s.mood("night");
      c.s.set("clinic", c.t);
      const z = lerp(3, -3, c.k);
      const d = c.s.actor("dimasBatik", 0, 0, z, Math.PI);
      d.legs[0].rotation.x = Math.sin(c.t * 9) * 0.6;
      d.legs[1].rotation.x = -Math.sin(c.t * 9) * 0.6;
      const p = c.s.actor("dindaGrad", 0.2, 1.2, z + 0.9, Math.PI);
      sit(p, -1.1);
      arms(p, -1.5);
      p.head.rotation.z = 0.3;
      c.s.look(2.5, 6, 14, 0, 3.6, -3, 40);
      wet(c);
    } },
  { t: 114.2, run: (c) => {
      gangShot(c, "night");
      const d = c.s.actor("dimasBatik", 0.5, 0, 1, -0.12);
      d.face(c.t > 115.2 ? "closed" : "cry", talks(c, BLUE));
      arms(d, -0.55, 0.35);
      d.body.position.y = Math.abs(Math.sin(c.t * 7)) * 0.12;
      const p = c.s.actor("dindaGrad", -0.55, 0.9, -0.1, 0.1);
      p.face("closed");
      p.head.rotation.z = -0.3;
      arms(p, -1.4);
      sit(p, -0.9);
      c.s.look(0, 5.2, 9.2 - c.k, 0, 4.3, 0, 38);
      wet(c);
    } },
  { t: 116.2, run: (c) => { c.s.mood("black"); c.s.look(0, 0, 5, 0, 0, 0); } },
  { t: 118.2, run: (c) => {
      corridor(c, "closed", false);
      c.s.look(0.2, 6.5, 14.5 - c.k * 2.5, 0.8, 4.2, -3, 40);
    } },
  { t: 121, run: (c) => {
      corridor(c, "sad", false);
      c.s.look(2.0, 6, 6.2 - c.k, 1, 3.8, -2.5, 40);
    } },
  { t: 121.9, run: (c) => {
      corridor(c, "sad", false);
      c.s.look(2.2 - c.k * 0.5, 6.2, 4.6 - c.k * 0.6, 1, 2.7, -1.6, 40);
    } },
  { t: 123.6, run: (c) => {
      corridor(c, "sad", true);
      c.s.look(0, 6.2, 12 - c.k, -0.3, 3.6, -3, 40);
    } },
  { t: 125.5, run: (c) => {
      const { b } = corridor(c, "sad", true);
      b!.head.rotation.y = 0.45;
      c.s.look(-1.4, 5, 5.4 - c.k * 0.5, -1.6, 4.0, -3, 40);
    } },
  { t: 127.9, run: (c) => {
      const { d } = corridor(c, "sad", true);
      d.head.rotation.y = -0.3;
      c.s.look(0.6, 5.2, 4.8, 0.9, 4.1, -3, 40);
    } },
  { t: 129, run: (c) => {
      const { b } = corridor(c, "sad", true);
      b!.head.rotation.y = 0.5;
      b!.face(c.t > 130 ? "normal" : "side");
      c.s.look(-1.2, 5.3, 5.6 - c.k, -1.6, 4.1, -3, 40);
    } },
  { t: 130.8, run: (c) => {
      const { d } = corridor(c, "cry", true);
      d.head.rotation.y = -0.25;
      c.s.look(0.6, 5.3, 4.6 - c.k * 0.4, 1, 4.3, -3, 40);
    } },
  { t: 132, run: (c) => {
      const { d, b } = corridor(c, "closed", true, "none");
      b!.arms[1].rotation.set(-1.8, 0, -0.1);
      b!.face("smile", talks(c, ORANGE));
      d.head.rotation.z = 0.18;
      c.s.show(c.s.ring.group, -0.4, 3.5, -1.4);
      c.s.ring.open(true);
      c.s.look(0, 6, 10.5 - c.k, -0.4, 3.8, -3, 40);
    } },
  { t: 134, run: (c) => {
      const { b } = corridor(c, "sad", true);
      b!.head.rotation.y = 0.35;
      b!.face("side", talks(c, ORANGE));
      c.s.look(-1.2, 5.1, 4.8, -1.55, 4.1, -3, 40);
    } },
  { t: 135.4, run: (c) => {
      const { d } = corridor(c, c.t > 136.3 ? "cry" : "sad", true);
      d.head.rotation.y = -0.2;
      if (c.t > 137) d.face("cry", false);
      c.s.look(0.7, 5.4, 5 - c.k * 0.5, 1, 4.3, -3, 40);
    } },
  { t: 138, run: (c) => {
      const { d, b } = corridor(c, "cry", true, c.t < 138.6 ? "none" : "closed");
      b!.face("happy", talks(c, ORANGE));
      b!.arms[1].rotation.set(-2.1, 0, -0.9);
      d.face(c.t > 139.3 ? "sad" : "cry");
      c.s.look(-0.3, 5.6, 9.5 - c.k, -0.4, 4, -3, 40);
    } },
  { t: 140.8, run: (c) => {
      c.s.mood("indoor");
      c.s.set("hospital", c.t);
      const i = c.s.actor("ibu", 5, 0, lerp(-3.8, -2.6, smooth(c.k)));
      i.face(c.t > 141.7 ? "smile" : "normal");
      breathe(c, i);
      c.s.look(5, 5.3, 7 - c.k, 5, 4.6, -4, 40);
    } },
  { t: 142.6, run: (c) => {
      wardShot(c, "smile", "cry");
      c.s.look(-0.4, 5.6, 6.4 - c.k * 0.6, -1.7, 4.6, -0.6, 40);
    } },
  { t: 144.8, run: (c) => {
      wardShot(c, "smile", "cry");
      c.s.look(0.2, 5.6, 6.8 - c.k * 0.5, 2.6, 4.2, 1.1, 38);
    } },
  { t: 146, run: (c) => {
      wardShot(c, c.t > 147 ? "closed" : "smile", c.t > 147 ? "happy" : "cry");
      c.s.look(0.5, 7, 15 - c.k, 0, 3.4, 0, 40);
    } },
  { t: 148, run: (c) => {
      wedShot(c);
      c.s.look(-6 + c.k * 4, 6.2, 19, -2, 4.6, -2, 40);
      wet(c);
    } },
  { t: 149.5, run: (c) => {
      wedShot(c);
      c.s.look(0, 5.5, 9.5 - c.k, 0, 3.8, -2.5, 40);
      wet(c);
    } },
  { t: 151, run: (c) => brokenCar(c, false) },
  { t: 153.3, run: (c) => brokenCar(c, true) },
  { t: 154.8, run: (c) => {
      wedShot(c);
      c.s.look(0, 5.5, 8 + c.k, 0, 3.8, -2.5, 40);
      wet(c);
    } },
  { t: 156, run: (c) => dindaClose("happy", { outfit: "dindaWed", rider: "dimasWed", lean: 0.02 })(c), badge: (c) => (c.t > 157.3 && c.t < 158.6 ? "3x" : "") },
  { t: 158.6, run: dimasClose("surprised", { rider: "dimasWed", pass: "dindaWed", turn: -0.25 }, "rain", -0.8) },
  { t: 160, run: front2("side", "happy", { rider: "dimasWed", pass: "dindaWed" }) },
  { t: 161.6, run: (c) => cartShot(c, { zoom: 0.8, face: "smile" }) },
  { t: 162.8, run: dindaClose("smile", { outfit: "dindaWed", rider: "dimasWed" }) },
];

export const DURATION = 165;
