// Lapisan fisika anti-tembus untuk pipeline render Three.js RPL STUDIO.
// Aturan user (2026-12-27): karakter/objek dilarang tembus satu sama lain,
// termasuk pagar dan semua properti. Tabrakan = mental/memantul (restitusi)
// dengan gesekan tangensial. Gravitasi -9,8 m/s^2 berlaku, kecuali adegan
// luar angkasa: set gravity = 0, objek melayang kecepatan konstan dan
// tetap memantul saat tabrakan.
//
// Model: karakter = kapsul vertikal (lingkaran XZ radius badan + tinggi),
// properti statis = AABB / lingkaran / segmen (pagar, panel gerbang berayun).
// Resolusi: dorong keluar sepanjang sumbu penetrasi terkecil, pantulkan
// komponen kecepatan normal dengan restitusi, redam komponen tangensial.

export interface Vec2 { x: number; z: number }

export interface Body {
  id: string;
  pos: Vec2;          // posisi XZ (meter)
  vel: Vec2;          // kecepatan XZ (m/s)
  y: number;          // ketinggian alas (meter)
  vy: number;         // kecepatan vertikal (m/s)
  radius: number;     // radius kapsul badan
  height: number;     // tinggi kapsul
  mass: number;
  target?: Vec2;      // target koreografi (pegas menuju titik adegan)
  hopHeight?: number; // tinggi lompatan kecil (mis. murid bersorak)
  grounded: boolean;
}

export type StaticCollider =
  | { kind: "box"; minX: number; maxX: number; minZ: number; maxZ: number; top?: number }
  | { kind: "circle"; x: number; z: number; radius: number; top?: number }
  | { kind: "segment"; ax: number; az: number; bx: number; bz: number; radius: number; top?: number };

export interface PhysicsOptions {
  gravity?: number;     // m/s^2, negatif ke bawah; 0 = luar angkasa
  restitution?: number; // 0..1 pantulan tabrakan
  friction?: number;    // 0..1 sisa kecepatan tangensial setelah tabrakan
  floorY?: number;
  springK?: number;     // kekakuan pegas menuju target koreografi
  springC?: number;     // redaman pegas
  maxSpeed?: number;
}

export class PhysicsWorld {
  gravity: number;
  restitution: number;
  friction: number;
  floorY: number;
  springK: number;
  springC: number;
  maxSpeed: number;
  bodies: Body[] = [];
  statics: StaticCollider[] = [];
  collisions = 0; // penghitung tabrakan teratasi (untuk verifikasi)

  constructor(opts: PhysicsOptions = {}) {
    this.gravity = opts.gravity ?? -9.8;
    this.restitution = opts.restitution ?? 0.35;
    this.friction = opts.friction ?? 0.82;
    this.floorY = opts.floorY ?? 0;
    this.springK = opts.springK ?? 26;
    this.springC = opts.springC ?? 9.5;
    this.maxSpeed = opts.maxSpeed ?? 7;
  }

  addBody(b: Partial<Body> & { id: string; pos: Vec2 }): Body {
    const body: Body = {
      vel: { x: 0, z: 0 }, y: this.floorY, vy: 0, radius: 0.4, height: 1.7,
      mass: 1, grounded: true, ...b,
    };
    this.bodies.push(body);
    return body;
  }

  setStatics(list: StaticCollider[]) { this.statics = list; }

  step(dt: number) {
    // --- integrasi: pegas koreografi + gravitasi ---
    for (const b of this.bodies) {
      if (b.target) {
        const ax = (b.target.x - b.pos.x) * this.springK - b.vel.x * this.springC;
        const az = (b.target.z - b.pos.z) * this.springK - b.vel.z * this.springC;
        b.vel.x += ax * dt; b.vel.z += az * dt;
      }
      const sp = Math.hypot(b.vel.x, b.vel.z);
      if (sp > this.maxSpeed) { b.vel.x *= this.maxSpeed / sp; b.vel.z *= this.maxSpeed / sp; }
      b.pos.x += b.vel.x * dt; b.pos.z += b.vel.z * dt;

      // vertikal: gravitasi nyata; lompatan kecil = impuls saat menyentuh tanah
      if (this.gravity !== 0) {
        b.vy += this.gravity * dt;
        b.y += b.vy * dt;
        if (b.y <= this.floorY) {
          b.y = this.floorY;
          if (b.vy < -0.6) b.vy = -b.vy * 0.25; // pantulan kecil di tanah
          else b.vy = 0;
          b.grounded = true;
          if (b.hopHeight && b.hopHeight > 0.005) {
            b.vy = Math.sqrt(2 * Math.abs(this.gravity) * b.hopHeight);
            b.grounded = false;
          }
        } else b.grounded = false;
      } else {
        // luar angkasa: melayang kecepatan konstan, tanpa gravitasi
        b.y += b.vy * dt;
        b.grounded = false;
      }
    }
    // --- resolusi tabrakan (beberapa iterasi agar kerumunan stabil) ---
    for (let iter = 0; iter < 4; iter++) {
      for (let i = 0; i < this.bodies.length; i++)
        for (let j = i + 1; j < this.bodies.length; j++)
          this.resolvePair(this.bodies[i], this.bodies[j]);
      for (const b of this.bodies)
        for (const s of this.statics) this.resolveStatic(b, s);
    }
  }

  private bounce(b: Body, nx: number, nz: number) {
    const vn = b.vel.x * nx + b.vel.z * nz;
    if (vn < 0) {
      // pantulkan komponen normal (mental), redam tangensial (gesekan)
      const tx = b.vel.x - vn * nx, tz = b.vel.z - vn * nz;
      b.vel.x = tx * this.friction - vn * this.restitution * nx;
      b.vel.z = tz * this.friction - vn * this.restitution * nz;
      this.collisions++;
    }
  }

  private resolvePair(a: Body, b: Body) {
    // kapsul vertikal: hanya bertabrakan bila rentang ketinggiannya tumpang tindih
    if (a.y > b.y + b.height || b.y > a.y + a.height) return;
    let dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z;
    const min = a.radius + b.radius;
    let d = Math.hypot(dx, dz);
    if (d >= min) return;
    if (d < 1e-6) { dx = 1; dz = 0; d = 1; }
    const nx = dx / d, nz = dz / d, pen = min - d;
    const total = a.mass + b.mass;
    a.pos.x -= nx * pen * (b.mass / total); a.pos.z -= nz * pen * (b.mass / total);
    b.pos.x += nx * pen * (a.mass / total); b.pos.z += nz * pen * (a.mass / total);
    // kecepatan relatif sepanjang normal -> impuls pantul dua arah
    const rvx = b.vel.x - a.vel.x, rvz = b.vel.z - a.vel.z;
    const vn = rvx * nx + rvz * nz;
    if (vn < 0) {
      const jimp = -(1 + this.restitution) * vn / (1 / a.mass + 1 / b.mass);
      a.vel.x -= (jimp / a.mass) * nx; a.vel.z -= (jimp / a.mass) * nz;
      b.vel.x += (jimp / b.mass) * nx; b.vel.z += (jimp / b.mass) * nz;
      // gesekan tangensial
      for (const bdy of [a, b]) {
        const vnn = bdy.vel.x * nx + bdy.vel.z * nz;
        const tx = bdy.vel.x - vnn * nx, tz = bdy.vel.z - vnn * nz;
        bdy.vel.x = vnn * nx + tx * this.friction;
        bdy.vel.z = vnn * nz + tz * this.friction;
      }
      this.collisions++;
    }
  }

  private resolveStatic(b: Body, s: StaticCollider) {
    if (s.top !== undefined && b.y >= s.top) return; // sudah di atas properti
    if (s.kind === "circle") {
      this.pushOut(b, s.x, s.z, s.radius);
    } else if (s.kind === "segment") {
      const abx = s.bx - s.ax, abz = s.bz - s.az;
      const len2 = abx * abx + abz * abz || 1;
      let u = ((b.pos.x - s.ax) * abx + (b.pos.z - s.az) * abz) / len2;
      u = Math.max(0, Math.min(1, u));
      this.pushOut(b, s.ax + abx * u, s.az + abz * u, s.radius);
    } else {
      // AABB: titik terdekat; bila pusat di dalam kotak, keluar lewat sisi terdekat
      const cx = Math.max(s.minX, Math.min(s.maxX, b.pos.x));
      const cz = Math.max(s.minZ, Math.min(s.maxZ, b.pos.z));
      const dx = b.pos.x - cx, dz = b.pos.z - cz;
      const d = Math.hypot(dx, dz);
      if (d > 1e-9) { if (d < b.radius) this.pushOut(b, cx, cz, 0); return; }
      const exits = [
        { pen: b.pos.x - s.minX + b.radius, nx: -1, nz: 0 },
        { pen: s.maxX - b.pos.x + b.radius, nx: 1, nz: 0 },
        { pen: b.pos.z - s.minZ + b.radius, nx: 0, nz: -1 },
        { pen: s.maxZ - b.pos.z + b.radius, nx: 0, nz: 1 },
      ].sort((p, q) => p.pen - q.pen)[0];
      b.pos.x += exits.nx * exits.pen; b.pos.z += exits.nz * exits.pen;
      this.bounce(b, exits.nx, exits.nz);
    }
  }

  private pushOut(b: Body, cx: number, cz: number, cr: number) {
    let dx = b.pos.x - cx, dz = b.pos.z - cz;
    const min = b.radius + cr;
    let d = Math.hypot(dx, dz);
    if (d >= min) return;
    if (d < 1e-6) { dx = 1; dz = 0; d = 1; }
    const nx = dx / d, nz = dz / d;
    b.pos.x = cx + nx * min; b.pos.z = cz + nz * min;
    this.bounce(b, nx, nz);
  }

  // penetrasi maksimum tersisa antar kapsul DAN vs properti statis
  // (untuk verifikasi anti-tembus; target <= 0, toleransi solver 1e-3)
  maxPenetration(): number {
    let worst = 0;
    for (let i = 0; i < this.bodies.length; i++)
      for (let j = i + 1; j < this.bodies.length; j++) {
        const a = this.bodies[i], b = this.bodies[j];
        if (a.y > b.y + b.height || b.y > a.y + a.height) continue;
        const d = Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z);
        worst = Math.max(worst, a.radius + b.radius - d);
      }
    for (const b of this.bodies)
      for (const s of this.statics) {
        if (s.top !== undefined && b.y >= s.top) continue;
        if (s.kind === "circle") {
          worst = Math.max(worst, b.radius + s.radius - Math.hypot(b.pos.x - s.x, b.pos.z - s.z));
        } else if (s.kind === "segment") {
          const abx = s.bx - s.ax, abz = s.bz - s.az;
          const len2 = abx * abx + abz * abz || 1;
          let u = ((b.pos.x - s.ax) * abx + (b.pos.z - s.az) * abz) / len2;
          u = Math.max(0, Math.min(1, u));
          worst = Math.max(worst, b.radius + s.radius -
            Math.hypot(b.pos.x - (s.ax + abx * u), b.pos.z - (s.az + abz * u)));
        } else {
          const cx = Math.max(s.minX, Math.min(s.maxX, b.pos.x));
          const cz = Math.max(s.minZ, Math.min(s.maxZ, b.pos.z));
          const d = Math.hypot(b.pos.x - cx, b.pos.z - cz);
          // pusat di dalam kotak: penetrasi = radius + jarak ke sisi terdekat
          const inside = d < 1e-9
            ? b.radius + Math.min(b.pos.x - s.minX, s.maxX - b.pos.x, b.pos.z - s.minZ, s.maxZ - b.pos.z)
            : b.radius - d;
          worst = Math.max(worst, inside);
        }
      }
    return worst;
  }
}

// Objek dinamis kecil (kelopak bunga, bola, map jatuh): gravitasi + drag +
// pantulan lantai + mental bila menabrak kapsul karakter.
export interface FallingProp {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  radius: number; restY: number; settled: boolean;
}

export function stepFallingProp(
  p: FallingProp, dt: number, gravity: number, bodies: Body[], drag = 2.2,
) {
  if (p.settled && gravity !== 0) return;
  p.vy += gravity * dt;
  const damp = Math.exp(-drag * dt); // hambatan udara: kelopak melayang turun pelan
  p.vx *= damp; p.vz *= damp; if (gravity !== 0) p.vy *= Math.exp(-drag * 0.55 * dt);
  p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
  // tabrak kapsul karakter -> mental menyamping
  for (const b of bodies) {
    if (p.y < b.y || p.y > b.y + b.height) continue;
    const dx = p.x - b.pos.x, dz = p.z - b.pos.z;
    const min = b.radius + p.radius, d = Math.hypot(dx, dz);
    if (d < min && d > 1e-6) {
      const nx = dx / d, nz = dz / d;
      p.x = b.pos.x + nx * min; p.z = b.pos.z + nz * min;
      const vn = p.vx * nx + p.vz * nz;
      if (vn < 0) { p.vx -= (1 + 0.35) * vn * nx; p.vz -= (1 + 0.35) * vn * nz; }
    }
  }
  if (gravity !== 0 && p.y <= p.restY) {
    p.y = p.restY;
    if (p.vy < -0.8) p.vy = -p.vy * 0.25; // pantulan kecil
    else { p.vy = 0; p.vx = 0; p.vz = 0; p.settled = true; }
  }
}
