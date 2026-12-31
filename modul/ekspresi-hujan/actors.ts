import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { ball, box, canvasTex, cyl, mat, mesh, rng, tube, V } from "./kit";

export type Expr = "normal" | "happy" | "closed" | "surprised" | "cry" | "angry" | "side" | "smile" | "sad" | "up";

type FaceStyle = { female?: boolean; mustache?: boolean };

const faceCache = new Map<string, THREE.Texture>();
function faceTex(expr: Expr, talk: boolean, style: FaceStyle) {
  const key = `${expr}|${talk}|${!!style.female}|${!!style.mustache}`;
  let t = faceCache.get(key);
  if (t) return t;
  t = canvasTex(256, 256, (g) => {
    g.lineCap = "round";
    const eyeY = 112;
    const f = !!style.female;
    const eye = (x: number, dir: number) => {
      g.strokeStyle = "#2a1510";
      g.lineWidth = 9;
      if (expr === "happy") {
        g.beginPath();
        g.arc(x, eyeY + 10, 25, Math.PI * 1.15, Math.PI * 1.85);
        g.stroke();
      } else if (expr === "closed") {
        g.beginPath();
        g.arc(x, eyeY - 14, 25, Math.PI * 0.2, Math.PI * 0.8);
        g.stroke();
      } else {
        const big = expr === "surprised";
        const h = big ? 32 : expr === "angry" ? 17 : f ? 28 : 23;
        const w = big ? 25 : f ? 23 : 20;
        g.fillStyle = "#fff";
        g.beginPath();
        g.ellipse(x, eyeY, w, h, 0, 0, Math.PI * 2);
        g.fill();
        const px = expr === "side" ? 8 : 0;
        const py = expr === "up" ? -9 : expr === "sad" ? 4 : 0;
        const pr = big ? 11 : f ? 19 : 16;
        g.save();
        g.clip();
        g.fillStyle = f ? "#6b2e14" : "#24120c";
        g.beginPath();
        g.ellipse(x + px, eyeY + py, pr, pr * 1.25, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#120806";
        g.beginPath();
        g.arc(x + px, eyeY + py, pr * 0.55, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#fff";
        g.beginPath();
        g.arc(x + px - 6, eyeY + py - 9, 6, 0, Math.PI * 2);
        g.arc(x + px + 6, eyeY + py + 8, 3, 0, Math.PI * 2);
        g.fill();
        g.restore();
        g.beginPath();
        g.moveTo(x - w - 2, eyeY - h * 0.55);
        g.quadraticCurveTo(x, eyeY - h - 9, x + w + 2, eyeY - h * 0.55);
        g.stroke();
        if (f) {
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(x + dir * w, eyeY - h * 0.6);
          g.lineTo(x + dir * (w + 13), eyeY - h * 0.85);
          g.stroke();
        }
      }
      g.lineWidth = f ? 6 : 10;
      g.beginPath();
      const tilt = expr === "angry" ? -13 : expr === "cry" || expr === "sad" ? 11 : 0;
      const by = expr === "surprised" ? 56 : 68;
      g.moveTo(x - 22, by - (tilt * dir) / 1);
      g.lineTo(x + 22, by + (tilt * dir) / 1);
      g.stroke();
    };
    // alis miring: sisi dalam turun saat marah
    eye(76, -1);
    eye(180, 1);
    if (f || expr === "happy" || expr === "cry") {
      g.fillStyle = "rgba(235,80,90,0.35)";
      g.beginPath();
      g.ellipse(52, 158, 22, 12, 0, 0, Math.PI * 2);
      g.ellipse(204, 158, 22, 12, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = "#5a1f18";
    g.fillStyle = "#7a2320";
    g.lineWidth = 7;
    const my = style.mustache ? 194 : 176;
    if (talk || expr === "surprised") {
      g.beginPath();
      if (expr === "surprised" && !talk) g.ellipse(128, my + 6, 11, 14, 0, 0, Math.PI * 2);
      else {
        g.moveTo(104, my - 3);
        g.quadraticCurveTo(128, my + 40, 152, my - 3);
        g.closePath();
      }
      g.fill();
    } else {
      g.beginPath();
      if (expr === "happy" || expr === "smile") {
        g.moveTo(102, my - 2);
        g.quadraticCurveTo(128, my + 22, 154, my - 2);
      } else if (expr === "cry" || expr === "sad" || expr === "angry") {
        g.moveTo(108, my + 8);
        g.quadraticCurveTo(128, my - 6, 148, my + 8);
      } else {
        g.moveTo(112, my + 2);
        g.quadraticCurveTo(128, my + 8, 144, my + 2);
      }
      g.stroke();
    }
    if (style.mustache) {
      g.fillStyle = "#14100e";
      g.beginPath();
      g.moveTo(128, 158);
      g.quadraticCurveTo(70, 156, 62, 190);
      g.quadraticCurveTo(100, 184, 128, 178);
      g.quadraticCurveTo(156, 184, 194, 190);
      g.quadraticCurveTo(186, 156, 128, 158);
      g.fill();
    }
  });
  faceCache.set(key, t);
  return t;
}

export type Outfit = "school" | "ojek" | "denim" | "batik" | "khaki" | "pink" | "grad" | "gown" | "wedM" | "wedF" | "floral" | "star" | "vendor" | "white" | "purple" | "green";

function pattern(g: CanvasRenderingContext2D, outfit: Outfit) {
  const bg: Record<Outfit, string> = {
    school: "#f4f4f1", ojek: "#1f63d6", denim: "#2874c9", batik: "#2e1560", khaki: "#7d6a35",
    pink: "#f28ab4", grad: "#15151d", gown: "#bfe3ee", wedM: "#6e1326", wedF: "#f6efdd",
    floral: "#2f9c7c", star: "#e8508a", vendor: "#f2b01e", white: "#eef0f2", purple: "#8a4fc4", green: "#1d7a4c",
  };
  g.fillStyle = bg[outfit];
  g.fillRect(0, 0, 256, 256);
  if (outfit === "batik") {
    g.strokeStyle = "#e0a92a";
    g.lineWidth = 7;
    for (let x = -256; x < 512; x += 34) {
      g.beginPath();
      for (let y = 0; y <= 256; y += 22) g.lineTo(x + y * 0.35 + (y % 44 === 0 ? 0 : 17), y);
      g.stroke();
    }
  }
  if (outfit === "floral" || outfit === "star" || outfit === "wedF" || outfit === "purple") {
    const c = outfit === "wedF" ? "#d9bd6a" : "#fff";
    for (let y = 20; y < 256; y += 48)
      for (let x = 20 + ((y / 48) % 2) * 24; x < 256; x += 52) {
        g.fillStyle = c;
        for (let k = 0; k < 5; k++) {
          g.beginPath();
          g.arc(x + Math.cos(k * 1.256) * 7, y + Math.sin(k * 1.256) * 7, 4.5, 0, 7);
          g.fill();
        }
      }
  }
  if (outfit === "pink") {
    g.fillStyle = "#e0719f";
    for (let x = 10; x < 256; x += 22) g.fillRect(x, 0, 6, 256);
  }
}

const texCache = new Map<string, THREE.Texture>();
function torsoTex(outfit: Outfit, name: string) {
  const key = outfit + name;
  let t = texCache.get(key);
  if (t) return t;
  t = canvasTex(256, 256, (g) => {
    pattern(g, outfit);
    const buttons = (c: string) => {
      g.fillStyle = c;
      for (let y = 50; y < 250; y += 40) {
        g.beginPath();
        g.arc(128, y, 5, 0, 7);
        g.fill();
      }
    };
    const collar = (c: string) => {
      g.fillStyle = c;
      g.strokeStyle = "rgba(0,0,0,.25)";
      g.lineWidth = 3;
      for (const d of [-1, 1]) {
        g.beginPath();
        g.moveTo(128, 34);
        g.lineTo(128 + d * 62, 0);
        g.lineTo(128 + d * 40, 56);
        g.closePath();
        g.fill();
        g.stroke();
      }
    };
    if (outfit === "school") {
      collar("#fff");
      g.fillStyle = "#8b93a0";
      g.beginPath();
      g.moveTo(115, 34); g.lineTo(141, 34); g.lineTo(148, 180); g.lineTo(128, 205); g.lineTo(108, 180);
      g.fill();
      // nama & lencana
      g.fillStyle = "#c82333";
      g.fillRect(28, 66, 46, 9);
      g.fillStyle = "#fff";
      g.fillRect(28, 75, 46, 9);
      g.fillStyle = "#111";
      g.fillRect(16, 96, 78, 24);
      g.fillStyle = "#fff";
      g.font = "bold 18px Arial";
      g.textAlign = "center";
      g.fillText(name, 55, 114);
      g.fillStyle = "#d9a520";
      g.beginPath();
      g.moveTo(198, 66); g.lineTo(220, 80); g.lineTo(214, 112); g.lineTo(198, 122); g.lineTo(182, 112); g.lineTo(176, 80);
      g.fill();
      g.fillStyle = "#222";
      g.fillRect(0, 236, 256, 20);
      g.fillStyle = "#d9b23c";
      g.fillRect(112, 236, 32, 20);
    } else if (outfit === "ojek") {
      g.fillStyle = "#f5c928";
      g.fillRect(0, 92, 256, 14);
      g.fillStyle = "#fff";
      g.fillRect(0, 110, 256, 7);
      g.fillStyle = "#dfe3ea";
      g.fillRect(124, 0, 8, 256);
      collar("#1a50b0");
    } else if (outfit === "denim") {
      g.fillStyle = "#f4f4f4";
      g.beginPath();
      g.moveTo(80, 0); g.lineTo(176, 0); g.lineTo(150, 256); g.lineTo(106, 256);
      g.fill();
      collar("#1f62ad");
      g.strokeStyle = "#f0c070";
      g.lineWidth = 2;
      g.strokeRect(20, 70, 60, 50);
      g.strokeRect(176, 70, 60, 50);
    } else if (outfit === "khaki") {
      collar("#8d7a42");
      buttons("#3d3318");
      g.strokeStyle = "#5c4e27";
      g.lineWidth = 3;
      g.strokeRect(24, 70, 60, 55);
      g.strokeRect(172, 70, 60, 55);
    } else if (outfit === "batik" || outfit === "floral") {
      collar(outfit === "batik" ? "#4a2390" : "#fff");
      buttons("#eee");
    } else if (outfit === "grad") {
      g.fillStyle = "#c4162a";
      g.beginPath();
      g.moveTo(62, 0); g.lineTo(194, 0); g.lineTo(150, 256); g.lineTo(106, 256);
      g.fill();
      g.fillStyle = "#fff";
      g.beginPath();
      g.moveTo(96, 0); g.lineTo(160, 0); g.lineTo(128, 70);
      g.fill();
    } else if (outfit === "pink") {
      collar("#fff");
      buttons("#fff");
    } else if (outfit === "wedM" || outfit === "wedF") {
      g.strokeStyle = "#d9a520";
      g.lineWidth = 8;
      g.beginPath();
      g.moveTo(80, 0); g.lineTo(128, 80); g.lineTo(176, 0);
      g.stroke();
      buttons("#d9a520");
    } else {
      collar("#fff");
    }
  });
  texCache.set(key, t);
  return t;
}

function sleeveMat(outfit: Outfit) {
  const key = "sleeve" + outfit;
  let t = texCache.get(key);
  if (!t) {
    t = canvasTex(256, 256, (g) => {
      pattern(g, outfit);
      if (outfit === "ojek") {
        g.fillStyle = "#f5c928";
        g.fillRect(0, 150, 256, 20);
      }
    });
    texCache.set(key, t);
  }
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 });
}

export type Hair = "messy" | "long" | "bob" | "short" | "peci" | "grey" | "none" | "songkok";
export type Spec = {
  outfit: Outfit;
  pants?: string;
  skirt?: string;
  skin?: string;
  hair: Hair;
  hairColor?: string;
  female?: boolean;
  mustache?: boolean;
  name?: string;
  longSleeve?: boolean;
};

export type Actor = {
  group: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  arms: [THREE.Group, THREE.Group];
  legs: [THREE.Group, THREE.Group];
  helmet: THREE.Group;
  face: (e: Expr, talk?: boolean) => void;
  tears: THREE.Group;
  cap: THREE.Group;
  hair: THREE.Group;
  fringe: THREE.Group;
};

function makeHair(kind: Hair, color: string, parent: THREE.Group) {
  const head = new THREE.Group();
  parent.add(head);
  const R = rng(kind.length * 977 + 13);
  if (kind === "none") return head;
  if (kind === "peci" || kind === "songkok") {
    cyl(0.68, 0.72, 0.5, kind === "peci" ? "#17171c" : "#8a5a20", 0, 0.78, 0, head);
    box(1.4, 0.45, 0.4, color, 0, 0.3, -0.52, head, 0.15);
    return head;
  }
  const cap = mesh(
    new THREE.SphereGeometry(0.86, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.46),
    mat(color, 0.55), 0, 0.14, -0.05, head,
  );
  cap.scale.set(1.0, 0.95, 1);
  box(1.42, 0.9, 0.45, mat(color, 0.55), 0, 0.12, -0.55, head, 0.2);
  if (kind === "messy") {
    for (let i = 0; i < 100; i++) {
      const a = R() * Math.PI * 2;
      const u = R();
      const y = 0.4 + u * 0.55;
      const r = 0.82 * (1 - u * 0.55);
      let x = Math.cos(a) * r;
      let z = Math.sin(a) * r;
      const front = z > 0.35;
      if (front) z = 0.58 + R() * 0.14;
      const p = V(x, front ? Math.max(y, 0.55) : y, z);
      x *= 1.3;
      const end = V(x + (R() - 0.5) * 0.5, front ? 0.34 + R() * 0.3 : y - 0.25 + R() * 0.55, front ? 0.72 : z * 1.3);
      tube([p, p.clone().lerp(end, 0.5).add(V(0, 0.08, front ? 0.05 : 0)), end], 0.125, color, head, true);
    }
  } else if (kind === "long" || kind === "bob") {
    const len = kind === "long" ? -1.55 : -0.65;
    for (const s of [-1, 1]) {
      // poni
      tube([V(0.05 * s, 0.82, 0.45), V(0.42 * s, 0.66, 0.73), V(0.72 * s, 0.18, 0.66)], 0.17, color, head, true);
      tube([V(0, 0.82, 0.45), V(0.2 * s, 0.58, 0.74), V(0.3 * s, 0.3, 0.72)], 0.11, color, head, true);
      tube([V(0.6 * s, 0.55, 0.3), V(0.8 * s, -0.1, 0.35), V(0.66 * s, len, 0.55)], 0.17, color, head, true);
      tube([V(0.6 * s, 0.5, 0), V(0.82 * s, -0.2, -0.1), V(0.7 * s, len, 0.05)], 0.22, color, head, true);
    }
    for (let i = -3; i <= 3; i++)
      tube([V(i * 0.18, 0.6, -0.6), V(i * 0.23, -0.1, -0.78), V(i * 0.2, len - 0.1, -0.66)], 0.2, color, head, true);
    if (kind === "long") {
      tube([V(0, 0.55, -0.75), V(0.1, 0.5, -1.35), V(0.2, -0.5, -1.35), V(0.05, -1.4, -1.1)], 0.3, color, head, true);
      ball(0.16, "#d9365e", 0, 0.55, -0.85, head);
    }
  } else {
    for (let i = 0; i < 18; i++) {
      const a = R() * Math.PI * 2;
      ball(0.22, color, Math.cos(a) * 0.5, 0.65 + R() * 0.22, Math.sin(a) * 0.45 - 0.08, head);
    }
  }
  return head;
}

export function makeActor(spec: Spec): Actor {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const skin = spec.skin ?? "#eab28a";
  const torsoM = new THREE.MeshStandardMaterial({ map: torsoTex(spec.outfit, spec.name ?? ""), roughness: 0.75 });
  const sm = sleeveMat(spec.outfit);
  mesh(new THREE.BoxGeometry(2, 2, 1), [sm, sm, sm, sm, torsoM, sm], 0, 3, 0, body);

  const long = spec.longSleeve ?? ["ojek", "denim", "batik", "grad", "pink", "wedM", "wedF", "gown"].includes(spec.outfit);
  const arms = [-1, 1].map((s) => {
    const a = new THREE.Group();
    a.position.set(s * 1.5, 3.7, 0);
    mesh(new RoundedBoxGeometry(0.96, long ? 1.6 : 1.05, 0.98, 2, 0.08), sm, 0, long ? -0.52 : -0.24, 0, a);
    box(0.92, long ? 0.42 : 0.98, 0.94, skin, 0, long ? -1.5 : -1.24, 0, a, 0.08);
    body.add(a);
    return a;
  }) as [THREE.Group, THREE.Group];

  const pants = spec.pants ?? "#777f8b";
  const legs = [-1, 1].map((s) => {
    const l = new THREE.Group();
    l.position.set(s * 0.5, 2, 0);
    if (spec.skirt) {
      box(0.94, 0.95, 0.94, skin, 0, -1.3, 0, l);
      box(0.98, 0.32, 1.08, "#22222a", 0, -1.85, 0.05, l, 0.08);
      box(0.96, 0.35, 0.96, "#f4f4f4", 0, -1.55, 0, l);
    } else {
      box(0.97, 1.7, 0.97, pants, 0, -0.85, 0, l, 0.04);
      box(0.99, 0.34, 1.12, "#201c1c", 0, -1.83, 0.07, l, 0.08);
    }
    body.add(l);
    return l;
  }) as [THREE.Group, THREE.Group];
  if (spec.skirt) {
    // rok lipit
    for (let i = 0; i < 9; i++) {
      const x = -0.92 + i * 0.23;
      for (const z of [-0.45, 0.45]) {
        const p = box(0.24, 1.35, 0.24, spec.skirt, x, 1.42, z, body);
        p.rotation.y = Math.PI / 4;
      }
    }
    box(2.02, 1.35, 0.9, spec.skirt, 0, 1.42, 0, body);
  }

  const head = new THREE.Group();
  head.position.set(0, 4.72, 0);
  body.add(head);
  mesh(new RoundedBoxGeometry(1.45, 1.36, 1.34, 5, 0.4), mat(skin, 0.6), 0, 0, 0, head);
  const style = { female: spec.female, mustache: spec.mustache };
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex("normal", false, style), transparent: true, roughness: 0.8,
    polygonOffset: true, polygonOffsetFactor: -2,
  });
  const fp = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.26), faceMat);
  fp.position.set(0, -0.02, 0.676);
  head.add(fp);

  const tears = new THREE.Group();
  const tm = new THREE.MeshStandardMaterial({ color: "#bfe9ff", transparent: true, opacity: 0.85, roughness: 0.1, emissive: "#6fc8ff", emissiveIntensity: 0.5 });
  for (const s of [-1, 1]) {
    mesh(new THREE.CapsuleGeometry(0.06, 0.48, 4, 8), tm, s * 0.36, -0.32, 0.7, tears);
    mesh(new THREE.SphereGeometry(0.09, 10, 8), tm, s * 0.38, -0.62, 0.7, tears);
  }
  tears.visible = false;
  head.add(tears);

  const hairColor = spec.hairColor ?? (spec.female ? "#5a2c18" : "#121014");
  const hair = makeHair(spec.hair, hairColor, head);
  // di balik helm, rambut pendek diganti poni tipis
  const fringe = new THREE.Group();
  if (!spec.female && spec.hair !== "none") {
    for (let i = -3; i <= 3; i++)
      tube([V(i * 0.17, 0.62, 0.55), V(i * 0.2, 0.5, 0.74), V(i * 0.2 + 0.1, 0.3 + Math.abs(i) * 0.02, 0.7)], 0.1, hairColor, fringe, true);
    box(1.4, 0.7, 0.3, hairColor, 0, 0.05, -0.6, fringe, 0.12);
  }
  fringe.visible = false;
  head.add(fringe);

  const helmet = new THREE.Group();
  helmet.visible = false;
  head.add(helmet);

  const cap = new THREE.Group();
  box(1.75, 0.1, 1.75, "#14141a", 0, 1.12, 0, cap).rotation.y = 0.2;
  cyl(0.7, 0.75, 0.3, "#14141a", 0, 0.98, 0, cap);
  tube([V(0, 1.18, 0), V(0.75, 1.18, 0.4), V(0.88, 0.55, 0.5)], 0.035, "#f2c230", cap);
  cyl(0.05, 0.12, 0.3, "#f2c230", 0.88, 0.42, 0.5, cap);
  cap.visible = false;
  head.add(cap);

  return {
    group, body, head, arms, legs, helmet, tears, cap, hair, fringe,
    face: (e, talk = false) => {
      faceMat.map = faceTex(e, talk, style);
      tears.visible = e === "cry";
    },
  };
}

export function setHelmet(a: Actor, color: string, stripe = "#e8e8ee") {
  const tex = canvasTex(256, 128, (g) => {
    g.fillStyle = color;
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = stripe;
    // garis di atas depan-belakang (u=0.25 depan, 0.75 belakang)
    for (const c of [64, 192]) {
      g.fillRect(c - 16, 0, 9, 100);
      g.fillRect(c + 7, 0, 9, 100);
    }
  });
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.25, side: THREE.DoubleSide });
  const shell = mesh(new THREE.SphereGeometry(1.0, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.4), m, 0, 0.12, -0.02, a.helmet);
  shell.scale.set(0.99, 1.08, 1.0);
  const back = mesh(new THREE.SphereGeometry(0.99, 32, 16, Math.PI * 0.9, Math.PI * 1.2, Math.PI * 0.38, Math.PI * 0.28), m, 0, 0.12, -0.02, a.helmet);
  back.scale.set(0.99, 1.08, 1.0);
  const rim = mesh(new THREE.TorusGeometry(0.935, 0.06, 8, 40), mat("#15151a", 0.3), 0, 0.45, -0.02, a.helmet);
  rim.rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) tube([V(s * 0.85, 0.2, 0.15), V(s * 0.75, -0.5, 0.25), V(s * 0.25, -0.72, 0.55)], 0.035, "#1b1b20", a.helmet);
  return a;
}
