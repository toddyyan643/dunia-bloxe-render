import * as THREE from "three";
import { Character } from "../../engine/app/src/anim/character";
import { buildHairStyle, hairStyleAt, FaceRig, SKIN_PEACH, type Emotion } from "../../modul/hairface";

// Lembar pratinjau: 12 gaya rambut + 4 ekspresi (baris bawah), latar putih terang.
const W = 1080, H = 1350;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color("#f7fafc");
scene.add(new THREE.HemisphereLight("#ffffff", "#dfe8ee", 2.1));
const sun = new THREE.DirectionalLight("#ffffff", 2.0); sun.position.set(-6, 10, 12); scene.add(sun);
const camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 100);
camera.position.set(0, 0, 31.5); camera.lookAt(0, 0, 0);

const shirts = ["#2a6fd1", "#e0242e", "#118a55", "#f0b928", "#6a2fb8", "#ff7a1a", "#27c9c0", "#c21f86"];
// 12 style pilihan: messy hitam, bob tembaga, quiff cokelat, dst (index katalog)
const picks = [0, 25, 44, 61, 82, 105, 126, 147, 168, 189, 36, 153];
const emotions: Emotion[] = ["happy", "surprise", "angry", "nervous"];
const labels: string[] = [];

function bust(styleIdx: number, col: number, row: number, emotion: Emotion, seed: number) {
  const s = hairStyleAt(styleIdx);
  const c = new Character("ours", {
    skin: SKIN_PEACH, shirt: shirts[(col + row * 4) % shirts.length], pants: "#3a3f4a",
    brow: s.brow, hair: (h) => buildHairStyle(h, s),
  });
  const x = -6.9 + col * 4.6, y = 5.9 - row * 4.9;
  c.root.position.set(x, y - 2.55, 0);
  c.root.scale.setScalar(0.94);
  scene.add(c.root);
  const rig = new FaceRig(seed);
  rig.setEmotion(emotion, 180, 0);
  c.drawFace(rig.update(1.0, { gx: col % 2 ? 0.35 : -0.35, gy: 0 }, emotion === "talk"));
  c.setPuff(rig.cheek * 0.42);
  return s;
}
picks.forEach((idx, i) => {
  const s = bust(idx, i % 4, Math.floor(i / 4), i % 3 === 0 ? "happy" : "neutral", i + 1);
  labels.push(`${s.code} ${s.shape.name}<br>${s.color.name}`);
});
emotions.forEach((e, i) => {
  bust(0, i, 3, e, 20 + i);
  labels.push(`Ekspresi: ${e}`);
});

// judul + label sel sebagai overlay DOM (ikut ter-screenshot)
const title = document.createElement("div");
title.textContent = "DUNIA BLOXE — 200 Gaya Rambut + Ekspresi Hidup";
title.style.cssText = "position:fixed;top:14px;left:0;width:1080px;text-align:center;font:900 40px Arial;color:#1c2f6b";
document.body.appendChild(title);
const grid = document.createElement("div");
grid.style.cssText = "position:fixed;inset:70px 0 0 0;display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(4,1fr)";
labels.forEach((t) => {
  const d = document.createElement("div");
  d.innerHTML = `<span style="background:rgba(255,255,255,.85);border-radius:10px;padding:2px 10px">${t}</span>`;
  d.style.cssText = "display:flex;align-items:flex-end;justify-content:center;padding-bottom:8px;font:700 23px Arial;color:#333;text-align:center;line-height:1.15";
  grid.appendChild(d);
});
document.body.appendChild(grid);

renderer.render(scene, camera);
(window as any).ready = true;
(window as any).renderFrame = () => { renderer.render(scene, camera); return renderer.domElement.toDataURL("image/jpeg", 0.95); };
