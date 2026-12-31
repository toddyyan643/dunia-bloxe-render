import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const matCache = new Map<string, THREE.MeshStandardMaterial>();
export function mat(color: string, rough = 0.65, emissive = 0) {
  const key = `${color}|${rough}|${emissive}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: rough });
    if (emissive) {
      m.emissive = new THREE.Color(color);
      m.emissiveIntensity = emissive;
    }
    matCache.set(key, m);
  }
  return m;
}

export function mesh(
  geo: THREE.BufferGeometry,
  material: THREE.Material | THREE.Material[],
  x = 0,
  y = 0,
  z = 0,
  parent?: THREE.Object3D,
) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent?.add(m);
  return m;
}

export function box(
  w: number,
  h: number,
  d: number,
  color: string | THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  parent?: THREE.Object3D,
  radius = 0,
) {
  const geo = radius
    ? new RoundedBoxGeometry(w, h, d, 3, radius)
    : new THREE.BoxGeometry(w, h, d);
  return mesh(geo, typeof color === "string" ? mat(color) : color, x, y, z, parent);
}

export function cyl(
  rt: number,
  rb: number,
  h: number,
  color: string | THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  parent?: THREE.Object3D,
  seg = 20,
) {
  return mesh(
    new THREE.CylinderGeometry(rt, rb, h, seg),
    typeof color === "string" ? mat(color) : color,
    x,
    y,
    z,
    parent,
  );
}

export function ball(
  r: number,
  color: string | THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  parent?: THREE.Object3D,
) {
  return mesh(
    new THREE.SphereGeometry(r, 18, 14),
    typeof color === "string" ? mat(color) : color,
    x,
    y,
    z,
    parent,
  );
}

export function tube(
  points: THREE.Vector3[],
  r: number,
  color: string,
  parent: THREE.Object3D,
  taper = false,
) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, 24, r, 8, false);
  if (taper) {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const rings = 25;
    const per = 9;
    for (let i = 0; i < rings; i++) {
      const c = curve.getPointAt(i / (rings - 1));
      const k = 1 - 0.85 * (i / (rings - 1)) ** 2;
      for (let j = 0; j < per; j++) {
        const idx = i * per + j;
        pos.setXYZ(
          idx,
          c.x + (pos.getX(idx) - c.x) * k,
          c.y + (pos.getY(idx) - c.y) * k,
          c.z + (pos.getZ(idx) - c.z) * k,
        );
      }
    }
  }
  return mesh(geo, mat(color, 0.55), 0, 0, 0, parent);
}

export function canvasTex(
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function sign(
  w: number,
  h: number,
  lines: { text: string; size: number; color: string; y: number; x?: number }[],
  bg: string,
  parent?: THREE.Object3D,
  x = 0,
  y = 0,
  z = 0,
) {
  const pw = 512;
  const ph = Math.round((512 * h) / w);
  const tex = canvasTex(pw, ph, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, pw, ph);
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (const l of lines) {
      g.fillStyle = l.color;
      g.font = `800 ${l.size}px Arial, sans-serif`;
      g.fillText(l.text, (l.x ?? 0.5) * pw, l.y * ph, pw * 0.95);
    }
  });
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 });
  const side = mat(bg);
  return mesh(new THREE.BoxGeometry(w, h, 0.12), [side, side, side, side, m, side], x, y, z, parent);
}

export function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (k: number) => {
  k = clamp01(k);
  return k * k * (3 - 2 * k);
};
