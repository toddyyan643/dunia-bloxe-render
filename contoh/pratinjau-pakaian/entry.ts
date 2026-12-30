import * as THREE from "three";
import { Character } from "../../engine/app/src/anim/character";
import { buildHairStyle, hairStyleAt, SKIN_PEACH } from "../../modul/hairface";
import { applyOutfit, outfitsOfModel, OUTFIT_COUNT, type OutfitKind } from "../../modul/outfit";
import { ExpressionRig, type Emotion2 } from "../../modul/expression";
import { applyWhiteBackground } from "../../modul/camera";

// Lembar pratinjau: 12 model pakaian + 8 ekspresi (2 baris bawah), latar putih terang.
const W = 1080, H = 1620;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
applyWhiteBackground(scene);
const camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 100);
camera.position.set(0, 0, 38); camera.lookAt(0, 0, 0);

const labels: string[] = [];
const hairPicks = [0, 25, 44, 61, 82, 105, 126, 147, 168, 36, 153, 189];

function figure(col: number, row: number, outfit: OutfitKind, outfitIdx: number,
  emotion: Emotion2, seed: number, hairIdx: number) {
  const s = hairStyleAt(hairIdx);
  const c = new Character("ours", {
    skin: SKIN_PEACH, shirt: "#f1eee6", pants: "#3a3f4a",
    brow: s.brow, hair: (h) => buildHairStyle(h, s),
  });
  const o = outfitsOfModel(outfit)[outfitIdx % outfitsOfModel(outfit).length];
  applyOutfit(c, o);
  const x = -6.9 + col * 4.6, y = 10.3 - row * 5.0;
  c.root.position.set(x, y - 2.6, 0);
  c.root.scale.setScalar(0.92);
  scene.add(c.root);
  const rig = new ExpressionRig(seed);
  rig.attach(c.head);
  rig.setEmotion(emotion, 180, 0);
  const f = rig.update(1.2, { gx: col % 2 ? 0.35 : -0.35, gy: 0 }, emotion === "talk");
  c.drawFace(f.face);
  c.setPuff(f.cheek * 0.42);
  c.head.rotation.z = f.headTilt;
  return o;
}

// 12 model pakaian (motif batik/fashion; seragam polos)
const outfitPicks: [OutfitKind, number, Emotion2][] = [
  ["hoodie", 3, "happy"], ["batik", 12, "determined"], ["cardigan", 22, "shy"], ["sweater-vest", 7, "smug"],
  ["jaket-denim", 17, "surprise"], ["gamis", 27, "love"], ["blazer", 2, "strict"], ["jas", 5, "neutral"],
  ["kemeja", 33, "talk"], ["baju-pasar", 14, "laugh"], ["seragam-sekolah", 2, "happy"], ["seragam-dinas", 0, "strict"],
];
outfitPicks.forEach(([model, idx, emo], i) => {
  const o = figure(i % 4, Math.floor(i / 4), model, idx, emo, i + 1, hairPicks[i]);
  labels.push(`${o.code} ${o.model.name}<br>${o.motif === "polos" ? "Polos" : "Motif " + o.motif}`);
});
// toga + kaos + baju kerja di baris ekspresi awal? -> 8 ekspresi baris 4-5
const emotions: Emotion2[] = ["shy", "sleep", "love", "strict", "laugh", "cry", "determined", "grief"];
emotions.forEach((e, i) => {
  figure(i % 4, 3 + Math.floor(i / 4), i % 2 ? "kaos" : "hoodie", i * 5 + 1, e, 30 + i, hairPicks[i % hairPicks.length]);
  labels.push(`Ekspresi: ${e}`);
});

const title = document.createElement("div");
title.textContent = `DUNIA BLOXE — ${OUTFIT_COUNT} Pakaian Bercorak + Ekspresi Hidup`;
title.style.cssText = "position:fixed;top:14px;left:0;width:1080px;text-align:center;font:900 38px Arial;color:#1c2f6b";
document.body.appendChild(title);
const grid = document.createElement("div");
grid.style.cssText = "position:fixed;inset:70px 0 0 0;display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(5,1fr)";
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
