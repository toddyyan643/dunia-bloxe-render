import * as THREE from "three";
import { box, mat } from "./character";

function put<T extends THREE.Object3D>(p: THREE.Object3D, o: T, x: number, y: number, z: number): T {
  o.position.set(x, y, z);
  p.add(o);
  return o;
}

function building(width: number) {
  const g = new THREE.Group();
  put(g, box(width, 9, 3, "#8f877b"), 0, 4.5, -1.2);
  for (let f = 0; f < 3; f++) {
    const y = f * 3;
    put(g, box(width + 0.6, 0.55, 4.4, "#d9cbb0"), 0, y + 2.9, 0);
    put(g, box(width, 0.7, 0.2, "#e8ddc6"), 0, y + 0.45, 1.8);
    for (let x = -width / 2 + 1; x < width / 2; x += 2.4) {
      put(g, box(1.3, 1.5, 0.1, "#5b6c78"), x, y + 1.6, 0.35);
      put(g, box(0.08, 1.5, 0.14, "#e8ddc6"), x, y + 1.6, 0.4);
    }
  }
  for (let x = -width / 2; x <= width / 2 + 0.1; x += width / 5) put(g, box(0.45, 9.2, 0.45, "#efe6d2"), x, 4.6, 1.9);
  // pagar kawat di atap
  for (let x = -width / 2; x <= width / 2; x += 0.8) put(g, box(0.07, 1.3, 0.07, "#6f747a"), x, 9.8, 1.8);
  for (const y of [9.7, 10.1, 10.45]) put(g, box(width, 0.05, 0.05, "#6f747a"), 0, y, 1.8);
  return g;
}

function tree(s: number) {
  const g = new THREE.Group();
  put(g, box(0.4, 2.6, 0.4, "#6b4a33"), 0, 1.3, 0);
  const greens = ["#4f8f3a", "#5da443", "#3f7c33"];
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 0), mat(greens[i % 3], 0.9));
    m.castShadow = true;
    put(g, m, Math.sin(i * 2.4) * 1.1 * ((i % 4) / 3), 2.7 + (i % 5) * 0.34, Math.cos(i * 2.4) * ((i % 3) / 2));
  }
  g.scale.setScalar(s);
  return g;
}

function gatePanel() {
  const g = new THREE.Group();
  const c = "#1f6b4f";
  for (let i = 0; i <= 10; i++) {
    put(g, box(0.11, 3.2, 0.11, c), -2 + i * 0.4, 1.7, 0);
    put(g, box(0.2, 0.2, 0.2, c, 0.1), -2 + i * 0.4, 3.35, 0);
  }
  for (const y of [0.25, 1.0, 2.7]) put(g, box(4.2, 0.16, 0.16, c), 0, y, 0);
  return g;
}

export function makeFlag() {
  const g = new THREE.Group();
  put(g, box(0.13, 6.2, 0.13, "#191512"), 0, 1.4, 0);
  put(g, box(0.24, 0.3, 0.24, "#c9a24a", 0.1), 0, 4.6, 0);
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 384;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#141012";
  c.fillRect(0, 0, 256, 384);
  c.strokeStyle = "#c0202b";
  c.lineCap = "round";
  c.lineWidth = 34;
  c.beginPath();
  c.arc(140, 190, 82, -0.4, 4.3);
  c.stroke();
  c.lineWidth = 24;
  c.beginPath();
  c.arc(128, 204, 32, 2.6, 7.4);
  c.stroke();
  c.lineWidth = 10;
  c.strokeRect(8, 8, 240, 368);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(2.2, 3, 16, 4);
  const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.8 }));
  cloth.material.userData.outlineParameters = { visible: false };
  cloth.castShadow = true;
  put(g, cloth, -1.17, 2.9, 0);
  const base = Float32Array.from(geo.attributes.position.array);
  const wave = (t: number) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3];
      const k = (1.1 - x) / 2.2;
      p.setZ(i, Math.sin(k * 7 - t * 5) * 0.22 * k);
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  };
  return { group: g, wave };
}

export function buildWorld(scene: THREE.Scene) {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), mat("#b9b5ac", 0.95));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.material.userData.outlineParameters = { visible: false };
  scene.add(ground);
  for (let i = -8; i <= 8; i++) {
    put(scene, box(0.04, 0.01, 60, "#9d998f"), i * 3, 0.004, 0).castShadow = false;
    put(scene, box(60, 0.01, 0.04, "#9d998f"), 0, 0.005, i * 3).castShadow = false;
  }

  for (const [x, z, ry, w] of [
    [-9, -27, 0, 14],
    [10, -25, 0, 12],
    [-17, -4, Math.PI / 2, 22],
    [17, -2, -Math.PI / 2, 22],
    [-8, 24, Math.PI, 15],
    [9, 23, Math.PI, 13],
  ]) {
    put(scene, building(w), x, 0, z).rotation.y = ry;
  }

  for (const [x, z, s] of [[-12, -18, 1.3], [1, -24, 1.5], [12.5, -17, 1.1], [-12.5, 8, 1.1], [12.5, 10, 1.3], [-1, 20, 1.4], [13, -8, 1], [-13, -9, 1.1]]) {
    put(scene, tree(s), x, 0, z);
  }
  for (const x of [-12.5, 12.5]) {
    put(scene, box(1.2, 0.6, 26, "#a4533a"), x, 0.3, 0);
    for (let z = -12; z <= 12; z += 1.2) put(scene, box(1, 0.8, 1.1, "#4c9239", 0.4), x, 0.9, z);
  }

  // tembok & gerbang
  for (const s of [-1, 1]) {
    put(scene, box(9, 2, 0.6, "#ddd3c0"), s * 8.9, 1, -14);
    put(scene, box(0.9, 3.8, 0.9, "#c9bca4"), s * 4.4, 1.9, -14);
  }
  const gates = [-1, 1].map((s) => {
    const pivot = put(scene, new THREE.Group(), s * 2.05, 0.1, -14);
    pivot.add(gatePanel());
    return pivot;
  });
  // pagar tambahan yang tergeletak
  const debris = put(scene, new THREE.Group(), -3.6, 0.1, -0.6);
  debris.add(gatePanel());
  debris.rotation.set(-Math.PI / 2, 0, 0.5);

  return { gates };
}
