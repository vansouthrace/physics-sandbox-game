// Rubbleworks Yard — the physics engine. Verlet integration: every solid is a
// cluster of particles held together by distance constraints, so balls, boxes,
// planks, wheels, ropes and springs are all the same machinery. A particle
// remembers where it was; velocity is implied, which makes stacking stable
// and joints (ropes, springs, pins) trivial to express.

import { GRAVITY, AIR_DRAG, BOUNCE, FRICTION, ITERATIONS, SUBSTEPS } from './config.js';

let nextParticleId = 1;
let nextBodyId = 1;

/** One simulated point: position, previous position, radius, inverse mass. */
export class Particle {
  constructor(x, y, radius, invMass) {
    this.id = nextParticleId++;
    this.x = x;
    this.y = y;
    this.px = x;
    this.py = y;
    this.r = radius;
    this.invMass = invMass;
    this.body = null;
    this.pinned = false;
    /** World point this particle is pinned to, when pinned. */
    this.pinX = 0;
    this.pinY = 0;
  }

  get vx() {
    return this.x - this.px;
  }

  get vy() {
    return this.y - this.py;
  }

  speed() {
    return Math.hypot(this.x - this.px, this.y - this.py);
  }

  pinTo(x, y) {
    this.pinned = true;
    this.pinX = x;
    this.pinY = y;
    this.x = x;
    this.y = y;
    this.px = x;
    this.py = y;
  }

  unpin() {
    this.pinned = false;
  }
}

/**
 * A link between two particles. stiffness 1 is a rigid rod (plank edge, box
 * side); below 1 it is a spring that stretches and pulls back.
 */
export class Constraint {
  constructor(a, b, stiffness = 1, restLength = null) {
    this.a = a;
    this.b = b;
    this.stiffness = stiffness;
    this.rest = restLength ?? Math.hypot(b.x - a.x, b.y - a.y);
  }

  solve() {
    const dx = this.b.x - this.a.x;
    const dy = this.b.y - this.a.y;
    const d = Math.hypot(dx, dy);
    if (d === 0) return;
    const diff = (d - this.rest) / d;
    const w = this.a.invMass + this.b.invMass;
    if (w === 0) return;
    const k = this.stiffness;
    const fa = (this.a.invMass / w) * diff * k;
    const fb = (this.b.invMass / w) * diff * k;
    this.a.x += dx * fa;
    this.a.y += dy * fa;
    this.b.x -= dx * fb;
    this.b.y -= dy * fb;
  }
}

/** A body is a named cluster of particles + constraints, drawn as one thing. */
export class Body {
  constructor(kind, particles, constraints, draw) {
    this.id = nextBodyId++;
    this.kind = kind;
    this.particles = particles;
    this.constraints = constraints;
    this.draw = draw;
    /** Extra data the game modes use (fuse, target state, ...). */
    this.data = {};
    this.dead = false;
    for (const p of particles) p.body = this;
  }

  centre() {
    let x = 0;
    let y = 0;
    for (const p of this.particles) {
      x += p.x;
      y += p.y;
    }
    return { x: x / this.particles.length, y: y / this.particles.length };
  }

  /** Mean velocity of the body, in px per step. */
  velocity() {
    let x = 0;
    let y = 0;
    for (const p of this.particles) {
      x += p.vx;
      y += p.vy;
    }
    return { x: x / this.particles.length, y: y / this.particles.length };
  }
}

/** The world: particles, constraints, bounds, and one fixed step. */
export class World {
  constructor(width, height, groundY) {
    this.width = width;
    this.height = height;
    this.groundY = groundY;
    this.particles = [];
    this.constraints = [];
    this.bodies = [];
    /** Floor segments: {x0, x1} spans of solid ground (a gap = bridge mode). */
    this.floorSpans = [{ x0: 0, x1: width }];
    this.time = 0;
    /** Callbacks the game wires up: onImpact(speed, x, y), onBodyRest(body). */
    this.onImpact = null;
    this.shake = 0;
  }

  addBody(body) {
    this.bodies.push(body);
    for (const p of body.particles) this.particles.push(p);
    for (const c of body.constraints) this.constraints.push(c);
    return body;
  }

  removeBody(body) {
    body.dead = true;
    this.bodies = this.bodies.filter((b) => b !== body);
    const keep = new Set();
    for (const b of this.bodies) for (const p of b.particles) keep.add(p);
    this.particles = this.particles.filter((p) => keep.has(p));
    this.constraints = this.constraints.filter((c) => keep.has(c.a) && keep.has(c.b));
  }

  /** A radial blast: shove every particle away from (x, y). */
  explode(x, y, radius, power) {
    for (const p of this.particles) {
      if (p.invMass === 0 || p.pinned) continue;
      const dx = p.x - x;
      const dy = p.y - y;
      const d = Math.hypot(dx, dy);
      if (d > radius || d === 0) continue;
      const fall = 1 - d / radius;
      const push = (power * fall) / 60;
      const nx = dx / d;
      const ny = dy / d;
      p.px -= nx * push;
      p.py -= ny * push - 6 * fall;
    }
    this.shake = Math.min(18, this.shake + 12);
  }

  step(dt) {
    const sub = dt / SUBSTEPS;
    for (let s = 0; s < SUBSTEPS; s += 1) this.substep(sub);
    this.time += dt;
    if (this.shake > 0) this.shake *= 0.88;
  }

  substep(dt) {
    const g = GRAVITY * dt * dt;
    for (const p of this.particles) {
      if (p.invMass === 0 || p.pinned) {
        if (p.pinned) {
          p.x = p.pinX;
          p.y = p.pinY;
          p.px = p.pinX;
          p.py = p.pinY;
        }
        continue;
      }
      const vx = (p.x - p.px) * AIR_DRAG;
      const vy = (p.y - p.py) * AIR_DRAG;
      p.px = p.x;
      p.py = p.y;
      p.x += vx;
      p.y += vy + g;
    }
    for (let i = 0; i < ITERATIONS; i += 1) {
      for (const c of this.constraints) c.solve();
      this.collide();
    }
    this.collide();
  }

  collide() {
    const floorY = this.groundY;
    for (const p of this.particles) {
      if (p.invMass === 0 || p.pinned) continue;
      // Walls.
      if (p.x < p.r) {
        p.x = p.r;
        p.px = p.x + (p.x - p.px) * -BOUNCE * 0.4;
      } else if (p.x > this.width - p.r) {
        p.x = this.width - p.r;
        p.px = p.x + (p.x - p.px) * -BOUNCE * 0.4;
      }
      if (p.y < p.r) {
        p.y = p.r;
        p.py = p.y + (p.y - p.py) * -BOUNCE * 0.4;
      }
      // Floor spans (a gap between spans is open air).
      for (const span of this.floorSpans) {
        if (p.x + p.r * 0.5 >= span.x0 && p.x - p.r * 0.5 <= span.x1 && p.y + p.r > floorY) {
          const impact = p.y - p.py;
          p.y = floorY - p.r;
          if (impact > 9 && this.onImpact) this.onImpact(impact, p.x, floorY);
          // Rolling friction along the floor, bounce for hard hits.
          p.px = p.x - (p.x - p.px) * FRICTION;
          p.py = p.y + (p.y - p.py) * (impact > 7 ? -BOUNCE : 0);
        }
      }
    }
    // Particle-particle: push overlapping circles apart, weighted by mass,
    // and rub off some of their relative sideways motion, so a stack of
    // crates stays a stack instead of sliding itself apart. Two flat bodies
    // (box/plank) never meet here: their edges handle their contact in
    // collideSegments, and the round-particle push would fight it and walk
    // the stack apart sideways.
    const FLAT = new Set(['box', 'plank']);
    const ps = this.particles;
    for (let i = 0; i < ps.length; i += 1) {
      const a = ps[i];
      for (let j = i + 1; j < ps.length; j += 1) {
        const b = ps[j];
        if (a.body === b.body) continue;
        if (a.body && b.body && FLAT.has(a.body.kind) && FLAT.has(b.body.kind)) continue;
        const w = a.invMass + b.invMass;
        if (w === 0) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const min = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const overlap = (min - d) / d;
        const fa = (a.invMass / w) * overlap;
        const fb = (b.invMass / w) * overlap;
        a.x -= dx * fa;
        a.y -= dy * fa;
        b.x += dx * fb;
        b.y += dy * fb;
        // Friction: damp the pair's relative motion along the contact tangent.
        const nx = dx / d;
        const ny = dy / d;
        const tx = -ny;
        const ty = nx;
        const rvx = (b.x - b.px) - (a.x - a.px);
        const rvy = (b.y - b.py) - (a.y - a.py);
        const vt = (rvx * tx + rvy * ty) * 0.3;
        a.px -= tx * vt * (a.invMass / w);
        a.py -= ty * vt * (a.invMass / w);
        b.px += tx * vt * (b.invMass / w);
        b.py += ty * vt * (b.invMass / w);
      }
    }
    // Segment contact: a particle resting on a box or plank edge is pushed out
    // of the whole edge, not only off the edge's end particles. Without this,
    // a crate balanced on a plank (or on another crate) meets only two points
    // and walks itself off sideways.
    this.collideSegments();
  }

  /** The outline edges of a box or plank, as pairs of its particles. */
  bodyEdges(body) {
    const pts = body.particles;
    if (body.kind === 'box') {
      return [[pts[0], pts[2]], [pts[2], pts[4]], [pts[4], pts[6]], [pts[6], pts[0]]];
    }
    if (body.kind === 'plank') {
      const n = body.data.stations - 1;
      return [
        [pts[0], pts[n]],
        [pts[n + 1], pts[2 * n + 1]],
        [pts[0], pts[n + 1]],
        [pts[n], pts[2 * n + 1]],
      ];
    }
    return [];
  }

  collideSegments() {
    const edges = [];
    for (const b of this.bodies) {
      for (const [a, c] of this.bodyEdges(b)) edges.push({ body: b, a, c });
    }
    if (edges.length === 0) return;
    for (const p of this.particles) {
      if (p.invMass === 0 || p.pinned) continue;
      for (const e of edges) {
        if (e.body === p.body) continue;
        const abx = e.c.x - e.a.x;
        const aby = e.c.y - e.a.y;
        const len2 = abx * abx + aby * aby;
        if (len2 === 0) continue;
        let t = ((p.x - e.a.x) * abx + (p.y - e.a.y) * aby) / len2;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const qx = e.a.x + abx * t;
        const qy = e.a.y + aby * t;
        let dx = p.x - qx;
        let dy = p.y - qy;
        const min = p.r + 0.5;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min) continue;
        // Unit push direction: away from the closest point on the edge. When
        // the particle sits dead on the line, push away from the edge owner's
        // centre instead — a crate resting on another must go up, never down
        // into the crate below it.
        let ux;
        let uy;
        let d;
        if (d2 > 0.01) {
          d = Math.sqrt(d2);
          ux = dx / d;
          uy = dy / d;
        } else {
          const c = e.body.centre();
          ux = p.x - c.x;
          uy = p.y - c.y;
          const len = Math.hypot(ux, uy) || 1;
          ux /= len;
          uy /= len;
          d = 0;
        }
        const push = min - d;
        // Two-sided: the guest particle goes up, the edge's two endpoints
        // share the rest of the push by their masses (the lower crate feels
        // the weight). A one-sided push lets the guest's own constraints drag
        // it back into the edge every iteration and ratchets energy into the
        // stack until it explodes apart.
        const wa = e.a.invMass * (1 - t);
        const wc = e.c.invMass * t;
        const w = p.invMass + wa + wc;
        let gp = 0;
        if (w > 0) {
          gp = (p.invMass / w) * push;
          const ap = (wa / w) * push;
          const cp = (wc / w) * push;
          p.x += ux * gp;
          p.y += uy * gp;
          e.a.x -= ux * ap;
          e.a.y -= uy * ap;
          e.c.x -= ux * cp;
          e.c.y -= uy * cp;
        }
        // A positional push in verlet IS velocity (x moved, px did not), so a
        // resting particle pushed out of an edge gains a kick every call and
        // the stack ratchets itself upward until it falls apart. Kill the
        // kick: keep 20% of the approach speed (a soft landing) and none of
        // the separation speed.
        const vnAfter = (p.x - p.px) * ux + (p.y - p.py) * uy;
        const vnBefore = vnAfter - gp;
        const want = vnBefore < 0 ? vnBefore * 0.2 : 0;
        const fix = vnAfter - want;
        p.px += ux * fix;
        p.py += uy * fix;
        // Rub off sideways slide along the edge, so stacks stay put.
        const tx = -uy;
        const ty = ux;
        const vt = ((p.x - p.px) * tx + (p.y - p.py) * ty) * 0.35;
        p.px += tx * vt;
        p.py += ty * vt;
      }
    }
  }
}
