"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OutlineEffect } from "three/examples/jsm/effects/OutlineEffect.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Character, type Face, type Pose } from "@/anim/character";
import { addAccessory, BODY_TYPES, buildHair, EYE_COLORS, hairAt, hairBrowColor, SKIN_TONES } from "./hair";
import { buildLocation, type LocResult } from "./locations";
import { dressCharacter, PROFESSIONS } from "./professions";
import { buildProp, holdProp } from "./props";
import { EXPRESSIONS, POSES, type StudioState } from "./types";

export type CamPreset = "wide" | "medium" | "close" | "low" | "top";
export interface StageApi {
  capture: (w?: number) => string;
  camPreset: (k: CamPreset) => void;
}

type V3 = [number, number, number];
const P = (p: Partial<Pose>): Pose => ({ armL: [0, 0.08, -0.05], armR: [0, 0.08, -0.05], legL: [0, 0], legR: [0, 0], torso: [0, 0, 0], head: [0, 0, 0], hipY: 1.5, ...p });
const POSE_LIST: Pose[] = [
  P({}),
  P({ armR: [-0.75, -0.15, -0.85], armL: [-0.85, -0.55, -0.9], legL: [-0.08, 0.05], legR: [0.1, 0] }),
  P({ armL: [0.25, 0.75, -1.95], armR: [0.25, 0.75, -1.95], legL: [0, 0.02], legR: [0, 0.02] }),
  P({ armR: [-2.6, 0.35, -0.4], armL: [0, 0.08, -0.1] }),
  P({ armL: [-0.9, 0.15, -1.7], armR: [-0.6, 0.15, -2.0], legL: [-0.45, 0.35], legR: [0.35, 0.35], torso: [0.12, -0.35, 0], hipY: 1.35 }),
  P({}),
  P({ armR: [-1.15, -0.2, -2.35], armL: [0.1, 0.4, -1.5], head: [0.1, 0.25, 0.1], torso: [0, 0.1, 0] }),
];
const FACES: Face[] = [
  { mouth: "flat", open: 0, brow: 0, lid: 1, gx: 0, gy: 0, sweat: false, veins: false },
  { mouth: "smile", open: 0, brow: -0.1, lid: 1, gx: 0, gy: 0, sweat: false, veins: false },
  { mouth: "grin", open: 0.5, brow: -0.2, lid: 1, gx: 0, gy: 0, sweat: false, veins: false },
  { mouth: "shout", open: 0.4, brow: 1, lid: 1, gx: 0, gy: 0, sweat: false, veins: true },
  { mouth: "o", open: 1, brow: -0.6, lid: 1, gx: 0, gy: -0.1, sweat: false, veins: false },
  { mouth: "wavy", open: 0, brow: -1, lid: 1, gx: 0.3, gy: 0, sweat: true, veins: false },
  { mouth: "flat", open: 0, brow: 0.45, lid: 0.85, gx: 0, gy: 0, sweat: false, veins: false },
  { mouth: "smirk", open: 0, brow: 0.5, lid: 0.9, gx: 0.4, gy: 0, sweat: false, veins: false },
  { mouth: "talk", open: 0.5, brow: 0, lid: 1, gx: 0, gy: 0, sweat: false, veins: false },
];

interface Actor {
  c: Character;
  x: number;
  z: number;
  ry: number;
  phase: number;
}
interface Rt {
  renderer: THREE.WebGLRenderer;
  effect: OutlineEffect;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  hemi: THREE.HemisphereLight;
  sun: THREE.DirectionalLight;
  locGroup: THREE.Group | null;
  loc: LocResult | null;
  chars: THREE.Group;
  actors: Actor[];
  goal: { pos: THREE.Vector3; target: THREE.Vector3 } | null;
  st: StudioState;
}

function disposeTree(o: THREE.Object3D) {
  o.traverse((m) => {
    const mesh = m as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
  });
}

function makeCharacter(st: StudioState, variant = 0): Character {
  if (st.orig && variant === 0) return new Character(st.orig); // karakter asli: model TIDAK diubah
  const hv = hairAt(variant === 0 ? st.hair : st.hair * 37 + variant * 211 + 5);
  const prof = st.prof >= 0 ? PROFESSIONS[st.prof] : null;
  const skin = SKIN_TONES[variant === 0 ? st.skin : (st.skin + variant * 3) % SKIN_TONES.length].hex;
  const c = new Character("hero", {
    hair: (head) => {
      buildHair(head, hv.style, hv.color);
      if (variant === 0) addAccessory(head, st.acc, hv.color);
    },
    skin,
    iris: EYE_COLORS[variant === 0 ? st.eye : (st.eye + variant * 2) % EYE_COLORS.length].hex,
    brow: hairBrowColor(hv.color),
    shirt: prof?.shirt ?? "#f1eee6",
    pants: prof?.pants ?? "#8b8886",
  });
  const bt = BODY_TYPES[variant === 0 ? st.body : 0].s;
  c.root.scale.set(bt[0], bt[1], bt[0]);
  if (prof) dressCharacter(c, prof, st.hat);
  return c;
}

export default function Stage({ state, onReady, onLoc }: { state: StudioState; onReady: (api: StageApi) => void; onLoc: (props: string[], lights: string) => void }) {
  const mount = useRef<HTMLDivElement>(null);
  const rt = useRef<Rt | null>(null);
  const cb = useRef({ onReady, onLoc });
  cb.current = { onReady, onLoc };

  /* ---- inisialisasi renderer ---- */
  useEffect(() => {
    const el = mount.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    } catch {
      el.textContent = "Browser tidak mendukung WebGL.";
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    el.appendChild(renderer.domElement);
    renderer.domElement.style.touchAction = "none";
    const effect = new OutlineEffect(renderer, { defaultThickness: 0.0032 });
    const scene = new THREE.Scene();
    const hemi = new THREE.HemisphereLight("#eaf2ff", "#8d8172", 1.5);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight("#fff0d8", 1.8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 140 });
    scene.add(sun, sun.target);
    const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 500);
    camera.position.set(0, 6, 22);
    const fill = new THREE.DirectionalLight("#ffffff", 0.7);
    fill.position.set(1, 1, 2);
    camera.add(fill, fill.target);
    fill.target.position.set(0, 0, -5);
    scene.add(camera);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI / 2 - 0.01;
    controls.minDistance = 2;
    controls.autoRotateSpeed = 1.4;
    const chars = new THREE.Group();
    scene.add(chars);
    const r: Rt = { renderer, effect, scene, camera, controls, hemi, sun, locGroup: null, loc: null, chars, actors: [], goal: null, st: state };
    rt.current = r;
    controls.addEventListener("start", () => (r.goal = null));

    const resize = () => {
      const w = el.clientWidth;
      const h = Math.max(1, el.clientHeight);
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    const t0 = performance.now();
    let raf = 0;
    const loop = () => {
      const t = (performance.now() - t0) / 1000;
      const st = r.st;
      r.loc?.update(t);
      if (r.goal) {
        camera.position.lerp(r.goal.pos, 0.1);
        controls.target.lerp(r.goal.target, 0.1);
        if (camera.position.distanceTo(r.goal.pos) < 0.05) r.goal = null;
      }
      controls.autoRotate = st.rotate;
      controls.update();
      for (const a of r.actors) {
        const base = POSE_LIST[st.pose];
        const ph = a.phase;
        const pose: Pose = { ...base, armL: [...base.armL], armR: [...base.armR], legL: [...base.legL], legR: [...base.legR], torso: [...base.torso], head: [...base.head] };
        const br = Math.sin(t * 1.7 + ph);
        pose.hipY = base.hipY + br * 0.012;
        pose.torso[0] += br * 0.012;
        pose.head[1] += Math.sin(t * 0.6 + ph) * 0.1;
        if (st.pose === 5) {
          const w = t * 5 + ph;
          const s = Math.sin(w);
          pose.legL = [s * 0.55, Math.max(0, -Math.cos(w)) * 0.7];
          pose.legR = [-s * 0.55, Math.max(0, Math.cos(w)) * 0.7];
          pose.armL = [-s * 0.5, 0.08, -0.25];
          pose.armR = [s * 0.5, 0.08, -0.25];
          pose.hipY = 1.47 + Math.abs(Math.cos(w)) * 0.06;
          a.c.root.position.x = a.x + Math.sin(t * 0.6 + ph) * 1.5;
          a.c.root.rotation.y = a.ry + Math.cos(t * 0.6 + ph) * 0.6 + Math.PI / 2 * 0;
        } else {
          a.c.root.position.x = a.x;
          a.c.root.rotation.y = a.ry;
        }
        if (st.pose === 3) pose.armR[2] = -0.4 + Math.sin(t * 7) * 0.45;
        a.c.setPose(pose);
        const f = { ...FACES[st.expr] };
        if (EXPRESSIONS[st.expr] === "Bicara") f.open = (Math.sin(t * 11 + ph) + 1) / 2;
        if (Math.sin(t * 0.9 + ph * 3) > 0.985) f.lid = 0.05;
        a.c.drawFace(f);
      }
      effect.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    cb.current.onReady({
      capture: (w = 960) => {
        const src = renderer.domElement;
        effect.render(scene, camera);
        const cv = document.createElement("canvas");
        cv.width = w;
        cv.height = Math.round((w * src.height) / src.width);
        cv.getContext("2d")!.drawImage(src, 0, 0, cv.width, cv.height);
        return cv.toDataURL("image/jpeg", 0.85);
      },
      camPreset: (k) => {
        const loc = r.loc;
        const cz = loc?.charZ ?? 4;
        const presets: Record<CamPreset, [V3, V3]> = {
          wide: loc ? [loc.cam.pos, loc.cam.target] : [[0, 6, 22], [0, 3, 0]],
          medium: [[0, 3.6, cz + 9], [0, 2.5, cz]],
          close: [[0.8, 4.0, cz + 4.8], [0, 3.6, cz]],
          low: [[3, 0.9, cz + 7.5], [0, 3, cz]],
          top: [[0, 26, cz + 8], [0, 0, cz]],
        };
        const [p, tg] = presets[k];
        r.goal = { pos: new THREE.Vector3(...p), target: new THREE.Vector3(...tg) };
      },
    });

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
      rt.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---- latar ---- */
  const { type, theme, view } = state.loc;
  useEffect(() => {
    const r = rt.current;
    if (!r) return;
    if (r.locGroup) {
      r.scene.remove(r.locGroup);
      disposeTree(r.locGroup);
    }
    const loc = buildLocation({ type, theme, view });
    r.loc = loc;
    r.locGroup = loc.group;
    r.scene.add(loc.group);
    r.scene.background = loc.background;
    r.scene.fog = loc.fog;
    r.hemi.intensity = loc.hemi;
    r.sun.color.set(loc.sun.color);
    r.sun.intensity = loc.sun.intensity;
    r.sun.position.set(loc.sun.pos[0], loc.sun.pos[1], loc.sun.pos[2] + loc.charZ);
    r.sun.target.position.set(0, 0, loc.charZ);
    const area = view === "ext" ? 34 : 24;
    Object.assign(r.sun.shadow.camera, { left: -area, right: area, top: area, bottom: -area });
    r.sun.shadow.camera.updateProjectionMatrix();
    r.camera.position.set(...loc.cam.pos);
    r.controls.target.set(...loc.cam.target);
    r.controls.maxDistance = loc.cam.max;
    r.goal = null;
    cb.current.onLoc(loc.props, loc.info.lights);
    for (const a of r.actors) a.z = loc.charZ + (a.c === r.actors[0]?.c ? 0 : 0.7);
    placeActors(r);
  }, [type, theme, view]);

  /* ---- karakter & set dressing ---- */
  const s = state;
  const dressKey = JSON.stringify(s.dress) + (s.showProfProps ? s.prof : "n");
  useEffect(() => {
    const r = rt.current;
    if (!r) return;
    r.st = s;
    for (const ch of [...r.chars.children]) {
      r.chars.remove(ch);
      disposeTree(ch);
    }
    r.actors = [];
    const cz = r.loc?.charZ ?? 4;
    const prof = s.prof >= 0 ? PROFESSIONS[s.prof] : null;
    const spots: [number, number, number][] = [[0, cz, 0]];
    if (s.extras) spots.push([-3.6, cz + 0.8, 0.45], [3.6, cz + 0.8, -0.45]);
    spots.forEach(([x, z, ry], i) => {
      const c = makeCharacter(s, i);
      c.root.position.set(x, 0, z);
      c.root.rotation.y = ry;
      r.chars.add(c.root);
      r.actors.push({ c, x, z, ry, phase: i * 1.7 });
      if (i === 0 && !s.orig) {
        const hold = s.hold || prof?.hold || "";
        if (hold && s.pose === 1) holdProp(c.hand, hold, 0.95);
      } else if (i > 0 && prof && s.pose === 1) holdProp(c.hand, prof.hold, 0.95);
    });
    // set dressing di sekitar karakter
    const slots: [number, number, number][] = [[-5.8, -1.5, 0.4], [5.8, -1.5, -0.4], [-8.6, 0.6, 0.7], [8.6, 0.6, -0.7], [-4.2, 4.2, 0.3], [4.2, 4.2, -0.3], [-10.5, -2, 0.5], [10.5, -2, -0.5]];
    const items: { id: string; finish: number }[] = [];
    if (prof && s.showProfProps) for (const id of prof.props.slice(0, 4)) items.push({ id, finish: 0 });
    for (const d of s.dress) items.push(d);
    items.slice(0, slots.length).forEach((it, i) => {
      const p = buildProp(it.id, it.finish);
      const [sx, sz, ry] = slots[i];
      p.position.set(sx, 0, cz + sz);
      p.rotation.y = ry;
      r.chars.add(p);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.orig, s.hair, s.skin, s.eye, s.body, s.acc, s.prof, s.hat, s.pose, s.expr, s.extras, s.hold, dressKey, type, theme, view]);

  useEffect(() => {
    if (rt.current) rt.current.st = state;
  });

  return <div ref={mount} className="absolute inset-0 touch-none" />;
}

function placeActors(r: Rt) {
  const cz = r.loc?.charZ ?? 4;
  r.actors.forEach((a, i) => {
    a.z = cz + (i === 0 ? 0 : 0.8);
    a.c.root.position.z = a.z;
  });
}
