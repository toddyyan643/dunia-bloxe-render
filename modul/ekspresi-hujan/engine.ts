import * as THREE from "three";
import { makeActor, setHelmet, type Actor, type Spec } from "./actors";
import { makeChicken, makeRaincoat, makeRingBox, makeSateCart, makeScooter, makeYellowSheet } from "./props";
import { builders, type SetName, type World } from "./sets";
import { box, mat, mesh, rng, V } from "./kit";

export type Mood = "rain" | "sunny" | "night" | "indoor" | "dusk" | "black";

const dimas: Spec = { outfit: "school", hair: "messy", name: "DIMAS" };
const dinda: Spec = { outfit: "school", hair: "long", female: true, skirt: "#858c99", name: "DINDA", skin: "#f2bd98" };
export const SPECS = {
  dimas,
  dimasOjek: { outfit: "ojek", hair: "messy", pants: "#141a2c" },
  dimasDenim: { outfit: "denim", hair: "messy", pants: "#141a2c" },
  dimasBatik: { outfit: "batik", hair: "messy", pants: "#14121c" },
  dimasWed: { outfit: "wedM", hair: "messy", pants: "#6a4310" },
  dinda,
  dindaPink: { outfit: "pink", hair: "long", female: true, skirt: "#4a72b8", skin: "#f2bd98" },
  dindaGrad: { outfit: "grad", hair: "long", female: true, pants: "#111118", skin: "#f2bd98" },
  dindaGown: { outfit: "gown", hair: "long", female: true, pants: "#7fc3dc", skin: "#f2bd98" },
  dindaWed: { outfit: "wedF", hair: "long", female: true, pants: "#6a4310", skin: "#f2bd98" },
  bapak: { outfit: "khaki", hair: "messy", mustache: true, skin: "#d39a6c", pants: "#1c1a1e" },
  bapakWed: { outfit: "wedM", hair: "songkok", mustache: true, skin: "#d39a6c", pants: "#6a4310" },
  ibu: { outfit: "floral", hair: "bob", female: true, skirt: "#3a2a70", skin: "#e8ae86" },
  ibuWed: { outfit: "purple", hair: "bob", female: true, pants: "#6a4310" },
  oom: { outfit: "green", hair: "peci", pants: "#6a4310", skin: "#d8a070" },
  penumpang1: { outfit: "star", hair: "bob", female: true, skirt: "#c4282c" },
  penumpang2: { outfit: "white", hair: "short", pants: "#2c2c34" },
  penumpang3: { outfit: "purple", hair: "bob", female: true, hairColor: "#d9d9df", skirt: "#5a2a80" },
} satisfies Record<string, Spec>;
export type ActorName = keyof typeof SPECS;

const MOODS: Record<Mood, { top: string; bottom: string; sun: number; hemi: number; sunColor: string; sky: string; ground: string; exposure: number }> = {
  rain: { top: "#46587f", bottom: "#aab6cc", sun: 2.0, hemi: 2.1, sunColor: "#fff0dc", sky: "#dce6ff", ground: "#8a7060", exposure: 1 },
  sunny: { top: "#3f86d8", bottom: "#d4ecff", sun: 2.3, hemi: 1.6, sunColor: "#fff1d4", sky: "#eaf4ff", ground: "#b08a68", exposure: 1 },
  night: { top: "#070b24", bottom: "#27386e", sun: 1.4, hemi: 1.25, sunColor: "#b8c8ff", sky: "#7d96e8", ground: "#3a2c40", exposure: 1.05 },
  indoor: { top: "#cfd8dc", bottom: "#eef0ea", sun: 1.2, hemi: 1.9, sunColor: "#ffffff", sky: "#ffffff", ground: "#a89c8c", exposure: 0.95 },
  dusk: { top: "#6a78b0", bottom: "#ffcfa8", sun: 1.7, hemi: 1.5, sunColor: "#ffd0a0", sky: "#ffe4d4", ground: "#8a5a60", exposure: 1 },
  black: { top: "#000000", bottom: "#000000", sun: 0, hemi: 0, sunColor: "#000000", sky: "#000000", ground: "#000000", exposure: 1 },
};

export class Stage {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(40, 9 / 16, 0.1, 400);
  private sun = new THREE.DirectionalLight("#fff", 2);
  private hemi = new THREE.HemisphereLight("#fff", "#888", 1.5);
  private fill = new THREE.DirectionalLight("#fff", 0.5);
  private sky: THREE.ShaderMaterial;
  private skyMesh: THREE.Mesh;
  private worlds = new Map<SetName, World>();
  private actors = new Map<string, Actor>();
  private rain: THREE.LineSegments;
  private rainSeeds: Float32Array;
  private confetti: THREE.InstancedMesh;

  scooter = makeScooter();
  coat = makeRaincoat();
  cart = makeSateCart();
  ring = makeRingBox();
  chicken = makeChicken();
  lapSheet = makeYellowSheet(2.5, 2.6, false);
  holdSheet = makeYellowSheet(3.0, 2.7);
  hood: THREE.Mesh;
  gift = new THREE.Group();
  car = new THREE.Group();
  phone = [new THREE.Group(), new THREE.Group()];
  jars = new THREE.Group();
  basket = new THREE.Group();
  suitcase = new THREE.Group();
  heldHelmet = new THREE.Group();
  private props: THREE.Object3D[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(720, 1280, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.sun.position.set(7, 18, 12);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    const c = this.sun.shadow.camera;
    c.left = c.bottom = -16;
    c.right = c.top = 16;
    this.sun.shadow.normalBias = 0.05;
    this.fill.position.set(-8, 5, 6);
    this.scene.add(this.sun, this.hemi, this.fill);

    this.sky = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() }, cloud: { value: 0 } },
      vertexShader: `varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `uniform vec3 top; uniform vec3 bottom; uniform float cloud; varying vec3 p;
        float h(vec2 v){return fract(sin(dot(v,vec2(12.9,78.2)))*43758.5);}
        float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
        void main(){ vec3 d=normalize(p); float k=clamp(d.y*2.2,0.,1.); vec3 c=mix(bottom,top,k);
          vec2 uv=vec2(atan(d.x,d.z)*4.,d.y*11.); float m=n(uv)*.6+n(uv*2.3)*.3+n(uv*5.)*.1;
          c=mix(c,vec3(.93,.95,1.)*(bottom+.25),smoothstep(.5,.85,m)*cloud);
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    });
    this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 20), this.sky);
    this.scene.add(this.skyMesh);

    const N = 1300;
    const R = rng(42);
    this.rainSeeds = new Float32Array(N * 3).map(() => R());
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 6), 3));
    this.rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: "#dbe8ff", transparent: true, opacity: 0.42 }));
    this.rain.frustumCulled = false;
    this.scene.add(this.rain);

    this.confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.14, 0.2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 140);
    this.confetti.frustumCulled = false;
    const col = new THREE.Color();
    for (let i = 0; i < 140; i++) this.confetti.setColorAt(i, col.set(["#ff4d8d", "#ffd21f", "#35c4ff", "#6fe05a"][i % 4]));
    this.scene.add(this.confetti);

    // tudung kuning di balik Dinda (tampak dari dalam jas hujan)
    const hoodGeo = new THREE.PlaneGeometry(16, 14, 60, 40);
    const p = hoodGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      p.setZ(i, Math.sin(x * 1.7 + y * 0.5) * 0.28 + Math.sin(y * 2.3 - x) * 0.12 - x * x * 0.035);
    }
    hoodGeo.computeVertexNormals();
    this.hood = mesh(hoodGeo, new THREE.MeshStandardMaterial({ color: "#ffbf00", roughness: 0.55, side: THREE.DoubleSide, emissive: "#e89a00", emissiveIntensity: 0.28 }));
    this.hood.castShadow = false;

    // hadiah
    box(0.9, 0.75, 0.75, "#2f9be8", 0, 0, 0, this.gift, 0.05);
    box(0.18, 0.78, 0.78, "#ffd21f", 0, 0, 0, this.gift);
    box(0.93, 0.78, 0.18, "#ffd21f", 0, 0, 0, this.gift);
    // mobil pengantin
    box(5.0, 0.16, 3.4, "#d9dde4", 0, 4.92, -0.3, this.car);
    box(6.5, 0.2, 4.1, "#d9dde4", 0, 1.1, 0, this.car);
    box(6.4, 2.4, 4, mat("#101116", 0.3), 0, 1.9, 0, this.car, 0.5);
    box(4.8, 1.9, 3.2, mat("#101116", 0.3), 0, 3.9, -0.3, this.car, 0.5);
    box(4.2, 1.3, 0.1, mat("#9fc4e0", 0.1), 0, 3.95, 1.34, this.car);
    for (const x of [-2.4, 2.4]) {
      box(0.9, 0.45, 0.1, mat("#fff6c0", 0.2, 1), x, 2.2, 2.03, this.car);
      box(1, 1.4, 1, "#08080a", x * 1.15, 0.7, 1.4, this.car, 0.4);
    }
    for (let i = 0; i < 12; i++) mesh(new THREE.SphereGeometry(0.3, 10, 8), mat(["#fff", "#ff8fc0", "#ffe04a"][i % 3]), Math.sin(i * 2.4) * 0.7, 2.5 + Math.cos(i * 1.7) * 0.4, 2.1, this.car);
    for (let i = 0; i < 6; i++) {
      const s = mesh(new THREE.SphereGeometry(0.4 + i * 0.12, 10, 8), new THREE.MeshStandardMaterial({ color: "#e8e8ee", transparent: true, opacity: 0.35, depthWrite: false }), 0, 3.3 + i * 0.6, 2.2, this.car);
      s.castShadow = false;
    }
    // ponsel
    for (const ph of this.phone) {
      box(0.5, 0.95, 0.12, "#e8eef4", 0, 0, 0, ph, 0.05);
      box(0.42, 0.82, 0.13, "#2a3a55", 0, 0, 0, ph, 0.03);
    }
    // toples tabungan
    box(9, 0.5, 2.6, "#8a4a22", 0, 2.35, 0, this.jars);
    for (const [x, c] of [[-1.7, "#b58ae8"], [0, "#cfe8ff"], [1.7, "#ff8fc0"]] as const) {
      const glass = new THREE.MeshStandardMaterial({ color: "#dff4ff", transparent: true, opacity: 0.45, roughness: 0.05, depthWrite: false });
      mesh(new THREE.CylinderGeometry(0.68, 0.68, 1.45, 24), glass, x, 3.33, 0, this.jars);
      mesh(new THREE.CylinderGeometry(0.6, 0.6, x ? 0.9 : 0.55, 20), mat(c), x, x ? 3.08 : 2.9, 0, this.jars);
      mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.3, 24), mat(x ? "#d81e28" : "#9fd0f0"), x, 4.2, 0, this.jars);
    }
    const tag = document.createElement("canvas");
    tag.width = 128; tag.height = 96;
    const tg = tag.getContext("2d")!;
    tg.fillStyle = "#fff8e4"; tg.fillRect(0, 0, 128, 96);
    tg.fillStyle = "#222"; tg.textAlign = "center"; tg.font = "bold 28px Arial";
    tg.fillText("BUAT", 64, 40); tg.fillText("DINDA", 64, 74);
    const tt = new THREE.CanvasTexture(tag);
    tt.colorSpace = THREE.SRGBColorSpace;
    mesh(new THREE.PlaneGeometry(0.95, 0.7), new THREE.MeshStandardMaterial({ map: tt }), 0, 3.3, 0.72, this.jars);
    // keranjang
    box(1.5, 0.9, 1.1, "#b9844a", 0, 0, 0, this.basket, 0.15);
    for (let i = -3; i <= 3; i++) box(0.08, 0.92, 1.13, "#8a5a2a", i * 0.22, 0, 0, this.basket);
    box(1.6, 0.15, 1.2, "#8a5a2a", 0, 0.45, 0, this.basket);
    // koper
    box(1.4, 2.0, 0.8, "#2a7fd8", 0, 1.1, 0, this.suitcase, 0.2);
    box(0.1, 1.0, 0.1, "#999", -0.35, 2.5, 0, this.suitcase);
    box(0.1, 1.0, 0.1, "#999", 0.35, 2.5, 0, this.suitcase);
    box(0.9, 0.18, 0.18, "#222", 0, 3.0, 0, this.suitcase);
    // helm di tangan
    const hm = makeActor({ outfit: "white", hair: "none" });
    setHelmet(hm, "#f28ab4", "#fff");
    hm.helmet.visible = true;
    this.heldHelmet.add(hm.helmet);

    this.props = [this.scooter.group, this.coat.group, this.cart.group, this.ring.group, this.chicken, this.lapSheet, this.holdSheet, this.hood, this.gift, this.car, ...this.phone, this.jars, this.basket, this.suitcase, this.heldHelmet];
    this.props.forEach((o) => this.scene.add(o));
  }

  private world(name: SetName) {
    let w = this.worlds.get(name);
    if (!w) {
      w = builders[name]();
      this.worlds.set(name, w);
      this.scene.add(w.group);
    }
    return w;
  }

  /** Bangun semua set di awal agar pergantian adegan tidak tersendat */
  prewarm() {
    (Object.keys(builders) as SetName[]).forEach((n) => this.world(n));
    this.renderer.compile(this.scene, this.camera);
  }

  /** Kosongkan panggung sebelum tiap frame */
  reset() {
    this.worlds.forEach((w) => (w.group.visible = false));
    this.actors.forEach((a) => (a.group.visible = false));
    for (const p of this.props) {
      p.visible = false;
      p.position.set(0, 0, 0);
      p.rotation.set(0, 0, 0);
      p.scale.setScalar(1);
    }
    this.rain.visible = false;
    this.confetti.visible = false;
    this.camera.up.set(0, 1, 0);
  }

  set(name: SetName, t: number, dist = 0) {
    const w = this.world(name);
    w.group.visible = true;
    w.update?.(t, dist);
  }

  mood(name: Mood) {
    const m = MOODS[name];
    this.sky.uniforms.top.value.set(m.top);
    this.sky.uniforms.bottom.value.set(m.bottom);
    this.sky.uniforms.cloud.value = name === "rain" ? 0.55 : name === "sunny" ? 0.8 : name === "night" ? 0.12 : 0;
    this.sun.intensity = m.sun;
    this.sun.color.set(m.sunColor);
    this.hemi.intensity = m.hemi;
    this.hemi.color.set(m.sky);
    this.hemi.groundColor.set(m.ground);
    this.fill.intensity = m.sun * 0.3;
    this.renderer.toneMappingExposure = m.exposure;
  }

  /** Ambil aktor dengan pose netral */
  actor(name: ActorName, x = 0, y = 0, z = 0, ry = 0) {
    let a = this.actors.get(name);
    if (!a) {
      a = makeActor(SPECS[name]);
      const color = name.startsWith("dindaPink") ? "#f28ab4" : name.startsWith("dinda") ? "#f28ab4" : name.startsWith("penumpang") ? "#1f9a5a" : "#161d3a";
      setHelmet(a, color);
      this.actors.set(name, a);
      this.scene.add(a.group);
    }
    a.group.visible = true;
    a.group.position.set(x, y, z);
    a.group.rotation.set(0, ry, 0);
    a.group.scale.setScalar(1);
    a.body.position.set(0, 0, 0);
    a.body.rotation.set(0, 0, 0);
    a.head.rotation.set(0, 0, 0);
    a.head.position.set(0, 4.72, 0);
    a.arms.forEach((l) => l.rotation.set(0, 0, 0));
    a.legs.forEach((l) => l.rotation.set(0, 0, 0));
    a.helmet.visible = false;
    a.cap.visible = false;
    a.face("normal");
    return a;
  }

  show<T extends THREE.Object3D>(o: T, x = 0, y = 0, z = 0, ry = 0) {
    o.visible = true;
    o.position.set(x, y, z);
    o.rotation.y = ry;
    return o;
  }

  look(px: number, py: number, pz: number, tx: number, ty: number, tz: number, fov = 40) {
    this.camera.position.set(px, py, pz);
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(V(tx, ty, tz));
    this.sun.target.position.set(tx, 0, tz);
    this.sun.position.set(tx + 7, 18, tz + 12);
    this.sun.target.updateMatrixWorld();
    this.skyMesh.position.set(px, 0, pz);
  }

  rainOn(t: number) {
    this.rain.visible = true;
    const pos = this.rain.geometry.attributes.position as THREE.BufferAttribute;
    const fwd = new THREE.Vector3();
    this.camera.getWorldDirection(fwd);
    const c = this.camera.position.clone().addScaledVector(fwd, 11);
    const s = this.rainSeeds;
    for (let i = 0; i < s.length / 3; i++) {
      const x = c.x + (s[i * 3] - 0.5) * 22;
      const z = c.z + (s[i * 3 + 2] - 0.5) * 22;
      const y = (((s[i * 3 + 1] * 18 - t * 22) % 18) + 18) % 18;
      pos.setXYZ(i * 2, x, y, z);
      pos.setXYZ(i * 2 + 1, x + 0.04, y + 0.55, z);
    }
    pos.needsUpdate = true;
  }

  confettiOn(t: number) {
    this.confetti.visible = true;
    const d = new THREE.Object3D();
    const R = rng(77);
    for (let i = 0; i < 140; i++) {
      d.position.set((R() - 0.5) * 12, (((R() * 12 - t * 2.4) % 12) + 12) % 12, (R() - 0.5) * 7);
      d.rotation.set(t * 3 + i, t * 2 + i * 2, i);
      d.updateMatrix();
      this.confetti.setMatrixAt(i, d.matrix);
    }
    this.confetti.instanceMatrix.needsUpdate = true;
  }

  render() {
    this.actors.forEach((a) => {
      const under = a.helmet.visible;
      a.hair.visible = !under || a.fringe.children.length === 0;
      a.fringe.visible = under;
    });
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.renderer.dispose();
  }
}
