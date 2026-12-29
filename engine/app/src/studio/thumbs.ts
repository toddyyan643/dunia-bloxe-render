"use client";

import * as THREE from "three";
import { OutlineEffect } from "three/examples/jsm/effects/OutlineEffect.js";
import { Character } from "@/anim/character";
import { addAccessory, buildHair, EYE_COLORS, hairAt, hairBrowColor, SKIN_TONES } from "./hair";
import { buildLocation, type LocSpec } from "./locations";
import { dressCharacter, PROFESSIONS } from "./professions";
import { buildProp, holdProp } from "./props";

/* Perender thumbnail bersama (satu konteks WebGL) dengan antrean agar UI tetap mulus. */
let renderer: THREE.WebGLRenderer | null = null;
let effect: OutlineEffect | null = null;
const cache = new Map<string, string>();
const queue: { key: string; job: () => string; done: (u: string) => void }[] = [];
let running = false;

function ensure() {
  if (renderer) return true;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  } catch {
    return false;
  }
  renderer.setSize(200, 200, false);
  renderer.setPixelRatio(1);
  effect = new OutlineEffect(renderer, { defaultThickness: 0.004 });
  return true;
}

function pump() {
  if (running) return;
  running = true;
  const step = () => {
    const j = queue.shift();
    if (!j) {
      running = false;
      return;
    }
    const hit = cache.get(j.key);
    if (hit) j.done(hit);
    else if (ensure()) {
      try {
        const url = j.job();
        cache.set(j.key, url);
        j.done(url);
      } catch {
        /* abaikan */
      }
    }
    setTimeout(step, 8);
  };
  setTimeout(step, 0);
}

export function requestThumb(key: string, job: () => string, done: (u: string) => void) {
  const hit = cache.get(key);
  if (hit) {
    done(hit);
    return () => {};
  }
  const item = { key, job, done };
  queue.push(item);
  pump();
  return () => {
    const i = queue.indexOf(item);
    if (i >= 0) queue.splice(i, 1);
  };
}

function snap(scene: THREE.Scene, cam: THREE.PerspectiveCamera) {
  renderer!.setSize(200, 200, false);
  effect!.render(scene, cam);
  const url = renderer!.domElement.toDataURL("image/jpeg", 0.8);
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
  });
  return url;
}

function lights(scene: THREE.Scene, k = 1.6) {
  scene.add(new THREE.HemisphereLight("#eaf2ff", "#8d8172", k));
  const d = new THREE.DirectionalLight("#fff0d8", 1.6);
  d.position.set(4, 8, 10);
  scene.add(d);
}

export function hairThumb(hair: number, skin = 1, eye = 0): string {
  const hv = hairAt(hair);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#2a2f45");
  lights(scene);
  const c = new Character("hero", {
    hair: (h) => {
      buildHair(h, hv.style, hv.color);
    },
    skin: SKIN_TONES[skin].hex,
    iris: EYE_COLORS[eye].hex,
    brow: hairBrowColor(hv.color),
  });
  c.drawFace({ mouth: "smile", open: 0, brow: 0, lid: 1, gx: 0, gy: 0, sweat: false, veins: false });
  c.root.rotation.y = -0.45;
  scene.add(c.root);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  cam.position.set(0, 3.75, 6.6);
  cam.lookAt(0, 3.3, 0);
  void addAccessory;
  return snap(scene, cam);
}

export function profThumb(idx: number, hair: number): string {
  const p = PROFESSIONS[idx];
  const hv = hairAt(hair);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#2a2f45");
  lights(scene);
  const c = new Character("hero", {
    hair: (h) => buildHair(h, hv.style, hv.color),
    brow: hairBrowColor(hv.color),
    shirt: p.shirt,
    pants: p.pants,
  });
  dressCharacter(c, p, true);
  c.drawFace({ mouth: "smile", open: 0, brow: 0, lid: 1, gx: 0, gy: 0, sweat: false, veins: false });
  c.setPose({ armL: [-0.85, -0.55, -0.9], armR: [-0.75, -0.15, -0.85], legL: [-0.08, 0.05], legR: [0.1, 0], torso: [0, 0, 0], head: [0, 0, 0], hipY: 1.5 });
  holdProp(c.hand, p.hold, 0.95);
  c.root.rotation.y = -0.35;
  scene.add(c.root);
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  cam.position.set(0, 3.4, 13.5);
  cam.lookAt(0, 2.4, 0);
  return snap(scene, cam);
}

export function locThumb(spec: LocSpec): string {
  const loc = buildLocation(spec);
  const scene = new THREE.Scene();
  scene.background = loc.background;
  scene.fog = loc.fog;
  scene.add(loc.group);
  scene.add(new THREE.HemisphereLight("#eaf2ff", "#8d8172", loc.hemi));
  const d = new THREE.DirectionalLight(loc.sun.color, loc.sun.intensity);
  d.position.set(...loc.sun.pos);
  scene.add(d);
  loc.update(1);
  const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 500);
  cam.position.set(...loc.cam.pos);
  cam.lookAt(...loc.cam.target);
  return snap(scene, cam);
}

export function propThumb(id: string, finish: number): string {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#2a2f45");
  lights(scene);
  const p = buildProp(id, finish);
  const box = new THREE.Box3().setFromObject(p);
  const size = box.getSize(new THREE.Vector3());
  const ctr = box.getCenter(new THREE.Vector3());
  p.position.sub(ctr);
  const g = new THREE.Group();
  g.add(p);
  g.rotation.y = -0.6;
  scene.add(g);
  const r = Math.max(size.x, size.y, size.z) || 1;
  const cam = new THREE.PerspectiveCamera(35, 1, 0.1, 200);
  cam.position.set(0, r * 0.35, r * 2.3);
  cam.lookAt(0, 0, 0);
  return snap(scene, cam);
}
