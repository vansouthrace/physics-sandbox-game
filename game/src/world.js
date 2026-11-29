// Rubbleworks Yard — the world: body factories (ball, box, plank, wheel, rope,
// spring, bomb, target star), the three play modes (Free Play, Knock the
// Stars, Bridge the Gap), demolition, scoring and flying debris.

import { World, Particle, Constraint, Body } from './physics.js';
import { FIELD, BALL, BOX, PLANK, WHEEL, ROPE, SPRING, BOMB, TARGET_POINTS, BRIDGE_POINTS, CLEAR_BONUS, BEST_KEY } from './config.js';
import { clamp, makeRng } from './random.js';

export const MODE_FREE = 'free';
export const MODE_TARGETS = 'targets';
export const MODE_BRIDGE = 'bridge';

/** A speck of flying debris: visual only, never simulated as a body. */
function makeDebris(x, y, color, rng) {
  const a = rng.range(0, Math.PI * 2);
  const sp = rng.range(60, 420);
  return {
    x, y,
    vx: Math.cos(a) * sp,
    vy: Math.sin(a) * sp - 120,
    life: rng.range(0.4, 0.9),
    maxLife: 0.9,
    size: rng.range(2, 6),
    color,
    spin: rng.range(-8, 8),
    angle: rng.range(0, Math.PI * 2),
  };
}

export class Yard {
  constructor(sounds) {
    this.sounds = sounds;
    this.world = new World(FIELD.width, FIELD.height, FIELD.height - FIELD.groundH);
    this.world.onImpact = (speed, x, y) => {
      if (speed > 8) this.sounds.thud(speed);
    };
    this.mode = MODE_FREE;
    this.score = 0;
    this.best = 0;
    try {
      this.best = Number(window.localStorage.getItem(BEST_KEY) ?? 0) || 0;
    } catch {
      this.best = 0;
    }
    this.banner = null;
    this.bannerUntil = 0;
    this.debris = [];
    this.rng = makeRng(20261129);
    this.flagX = FIELD.width - 170;
    this.stars = [];
    this.bridged = false;
    this.setMode(MODE_FREE);
  }

  // ---- body factories ----

  spawnBall(x, y, r = 20) {
    r = clamp(r, BALL.minR, BALL.maxR);
    const p = new Particle(x, y, r, 1 / (r * r * BALL.density));
    const body = new Body('ball', [p], [], null);
    body.data = { r, color: this.rng.pick(['#e5534b', '#4fc3f7', '#f2c94c', '#7ed957']) };
    return this.world.addBody(body);
  }

  spawnBox(x, y, size = 52, angle = 0) {
    size = clamp(size, BOX.min, BOX.max);
    const h = size / 2;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    // Eight particles: four corners plus one mid-edge each side, so a box
    // resting on another (or on a plank) meets real contact points along its
    // whole edge instead of balancing on two corners.
    const at = (dx, dy) => new Particle(x + dx * c - dy * s, y + dx * s + dy * c, 4, 1 / (size * size * BOX.density));
    const pts = [
      at(-h, -h), at(0, -h), at(h, -h), at(h, 0),
      at(h, h), at(0, h), at(-h, h), at(-h, 0),
    ];
    const link = (a, b, k = 1) => new Constraint(pts[a], pts[b], k);
    const cons = [
      link(0, 1), link(1, 2), link(2, 3), link(3, 4),
      link(4, 5), link(5, 6), link(6, 7), link(7, 0),
      link(0, 4), link(2, 6), link(1, 5), link(3, 7),
    ];
    const body = new Body('box', pts, cons, null);
    body.data = { size, color: '#d8a05a', dark: '#9c6b2e' };
    return this.world.addBody(body);
  }

  spawnPlank(x, y, len = 150, angle = 0) {
    len = clamp(len, PLANK.minLen, PLANK.maxLen);
    const t = PLANK.thick / 2;
    const hl = len / 2;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    // A ladder of stations along the plank (top row, then bottom row), so
    // things can rest anywhere on it, not only on its two ends.
    const n = clamp(Math.round(len / 28), 2, 10);
    const at = (dx, dy) => new Particle(x + dx * c - dy * s, y + dx * s + dy * c, 4, 1 / (len * PLANK.thick * PLANK.density));
    const pts = [];
    for (let i = 0; i <= n; i += 1) pts.push(at(-hl + (len * i) / n, -t));
    for (let i = 0; i <= n; i += 1) pts.push(at(-hl + (len * i) / n, t));
    const cons = [];
    for (let i = 0; i < n; i += 1) {
      cons.push(new Constraint(pts[i], pts[i + 1], 1));
      cons.push(new Constraint(pts[n + 1 + i], pts[n + 2 + i], 1));
      cons.push(new Constraint(pts[i], pts[n + 1 + i], 1));
      cons.push(new Constraint(pts[i], pts[n + 2 + i], 1));
    }
    cons.push(new Constraint(pts[n], pts[2 * n + 1], 1));
    const body = new Body('plank', pts, cons, null);
    body.data = { len, thick: PLANK.thick, stations: n + 1, color: '#c98f4e', dark: '#a06c33' };
    return this.world.addBody(body);
  }

  spawnWheel(x, y) {
    const r = WHEEL.radius;
    const centre = new Particle(x, y, 6, 1 / (r * r * WHEEL.density));
    const rim = [];
    const cons = [];
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const p = new Particle(x + Math.cos(a) * r, y + Math.sin(a) * r, 6, 1 / (r * r * WHEEL.density * 0.4));
      rim.push(p);
      cons.push(new Constraint(centre, p, 1));
    }
    for (let i = 0; i < 8; i += 1) cons.push(new Constraint(rim[i], rim[(i + 1) % 8], 1));
    const body = new Body('wheel', [centre, ...rim], cons, null);
    body.data = { r };
    return this.world.addBody(body);
  }

  /** A rope chain from (ax, ay) to (bx, by): ends pin to the world or latch onto a body. */
  spawnRope(ax, ay, bx, by) {
    const len = Math.hypot(bx - ax, by - ay);
    const n = clamp(Math.round(len / ROPE.spacing), 2, Math.floor(ROPE.maxLen / ROPE.spacing));
    const pts = [];
    for (let i = 0; i <= n; i += 1) {
      const t = i / n;
      const p = new Particle(ax + (bx - ax) * t, ay + (by - ay) * t, 3, 1);
      pts.push(p);
    }
    const cons = [];
    for (let i = 0; i < n; i += 1) cons.push(new Constraint(pts[i], pts[i + 1], 1));
    const body = new Body('rope', pts, cons, null);
    body.data = {};
    this.world.addBody(body);
    this.attachEnd(pts[0], ax, ay);
    this.attachEnd(pts[n], bx, by);
    return body;
  }

  /** A spring between two points: ends latch onto bodies or pin to the world. */
  spawnSpring(ax, ay, bx, by) {
    const a = new Particle(ax, ay, 4, 1);
    const b = new Particle(bx, by, 4, 1);
    const rest = Math.hypot(bx - ax, by - ay) * 0.72;
    const body = new Body('spring', [a, b], [new Constraint(a, b, SPRING.stiffness, rest)], null);
    body.data = { rest };
    this.world.addBody(body);
    this.attachEnd(a, ax, ay);
    this.attachEnd(b, bx, by);
    return body;
  }

  /** Latch a rope/spring end onto the nearest body particle, or pin it in place. */
  attachEnd(p, x, y) {
    const near = this.nearestParticle(x, y, 26, p.body);
    if (near) {
      this.world.constraints.push(new Constraint(p, near, 1, 0));
    } else {
      p.pinTo(x, y);
    }
  }

  spawnBomb(x, y) {
    const p = new Particle(x, y, BOMB.radius, 1 / (BOMB.radius * BOMB.radius));
    const body = new Body('bomb', [p], [], null);
    body.data = { r: BOMB.radius, fuse: BOMB.fuse, lit: true };
    this.sounds.fuse();
    return this.world.addBody(body);
  }

  /** A golden target star that sits on a perch until something knocks it off. */
  spawnStar(x, y) {
    const p = new Particle(x, y, 14, 1 / 90);
    const body = new Body('star', [p], [], null);
    body.data = { r: 16, homeX: x, homeY: y, down: false };
    this.stars.push(body);
    return this.world.addBody(body);
  }

  // ---- queries ----

  nearestParticle(x, y, maxDist, excludeBody = null) {
    let best = null;
    let bestD = maxDist;
    for (const p of this.world.particles) {
      if (p.body === excludeBody || p.pinned) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  bodyAt(x, y, maxDist = 30) {
    let best = null;
    let bestD = maxDist;
    for (const b of this.world.bodies) {
      const c = b.centre();
      const d = Math.hypot(c.x - x, c.y - y);
      if (d < bestD) {
        bestD = d;
        best = b;
      }
    }
    return best;
  }

  /** Pin or unpin the body nearest (x, y): a pinned body hangs in mid-air. */
  togglePin(x, y) {
    const body = this.bodyAt(x, y, 60);
    if (!body || body.kind === 'rope' || body.kind === 'spring') return false;
    let pinned = false;
    for (const p of body.particles) {
      if (p.pinned) {
        p.unpin();
      } else {
        p.pinTo(p.x, p.y);
        pinned = true;
      }
    }
    return pinned;
  }

  /** Smash the body nearest (x, y) into chips. */
  breakAt(x, y) {
    const body = this.bodyAt(x, y, 46);
    if (!body) return false;
    if (body.kind === 'bomb') {
      this.detonate(body);
      return true;
    }
    for (const p of body.particles) {
      for (let i = 0; i < 2; i += 1) this.debris.push(makeDebris(p.x, p.y, body.data.color ?? '#c98f4e', this.rng));
    }
    this.world.removeBody(body);
    this.stars = this.stars.filter((s) => s !== body);
    this.sounds.crunch();
    return true;
  }

  detonate(bomb) {
    const c = bomb.centre();
    this.world.explode(c.x, c.y, BOMB.blastR, BOMB.blastPower);
    for (let i = 0; i < 26; i += 1) {
      this.debris.push(makeDebris(c.x, c.y, this.rng.pick(['#ff9d00', '#ff5a5a', '#3a3f46', '#ffd94d']), this.rng));
    }
    this.world.removeBody(bomb);
    this.sounds.boom();
  }

  // ---- modes & goals ----

  /** Empty the yard completely, without building a mode's starter props. */
  clearScene() {
    this.score = 0;
    this.stars = [];
    this.bridged = false;
    this.cleared = false;
    this.banner = null;
    this.debris = [];
    this.world.bodies.slice().forEach((b) => this.world.removeBody(b));
    this.world.floorSpans = [{ x0: 0, x1: FIELD.width }];
  }

  setMode(mode) {
    this.mode = mode;
    this.score = 0;
    this.stars = [];
    this.bridged = false;
    this.cleared = false;
    this.banner = null;
    this.world.bodies.slice().forEach((b) => this.world.removeBody(b));
    this.debris = [];
    if (mode === MODE_TARGETS) {
      this.world.floorSpans = [{ x0: 0, x1: FIELD.width }];
      this.buildTargetYard();
    } else if (mode === MODE_BRIDGE) {
      this.world.floorSpans = [
        { x0: 0, x1: 520 },
        { x0: 760, x1: FIELD.width },
      ];
      this.buildBridgeYard();
    } else {
      this.world.floorSpans = [{ x0: 0, x1: FIELD.width }];
      this.buildFreeYard();
    }
  }

  buildFreeYard() {
    // A starter pile to play with right away: a little tower and a ball.
    this.spawnBox(220, FIELD.height - FIELD.groundH - 28, 56, 0);
    this.spawnBox(220, FIELD.height - FIELD.groundH - 84, 52, 0);
    this.spawnPlank(220, FIELD.height - FIELD.groundH - 118, 170, 0);
    this.spawnBall(330, FIELD.height - FIELD.groundH - 120, 22);
    this.spawnWheel(430, FIELD.height - FIELD.groundH - 26);
    this.spawnBox(1020, FIELD.height - FIELD.groundH - 28, 60, 0);
    this.spawnBox(1020, FIELD.height - FIELD.groundH - 88, 56, 0);
  }

  buildTargetYard() {
    // Five stars on towers of crates: knock every star off its perch.
    const towers = [
      { x: 300, boxes: 2 },
      { x: 520, boxes: 3 },
      { x: 740, boxes: 2 },
      { x: 950, boxes: 3 },
      { x: 1130, boxes: 2 },
    ];
    const ground = FIELD.height - FIELD.groundH;
    for (const t of towers) {
      let y = ground;
      for (let i = 0; i < t.boxes; i += 1) {
        // Straight stacks (angle 0) and a star dropped gently: the towers
        // must stand on their own until the player knocks them down.
        y -= 27;
        this.spawnBox(t.x, y, 54, 0);
        y -= 27;
      }
      this.spawnStar(t.x, y - 16);
    }
    // Ammo: a few balls and planks on the left, ready to throw.
    this.spawnBall(120, ground - 20, 20);
    this.spawnBall(170, ground - 20, 24);
    this.spawnPlank(150, ground - 90, 160, 0.1);
    this.showBanner('Knock all 5 stars off their towers!', 4);
  }

  buildBridgeYard() {
    // A pit in the floor with a flag on the far side: bridge it, roll a ball over.
    const ground = FIELD.height - FIELD.groundH;
    this.spawnBox(180, ground - 28, 56, 0);
    this.spawnBox(180, ground - 84, 52, 0);
    this.spawnPlank(180, ground - 118, 170, 0);
    this.spawnBall(300, ground - 20, 20);
    this.spawnBall(350, ground - 20, 24);
    this.spawnWheel(430, ground - 26);
    this.showBanner('Bridge the gap — roll a ball past the flag!', 4);
  }

  /** The bridge ball dispenser: drop a fresh ball on the near side. */
  dispenseBall() {
    this.spawnBall(300, FIELD.height - FIELD.groundH - 160, 20);
    this.sounds.knock();
  }

  showBanner(text, seconds = 3) {
    this.banner = text;
    this.bannerUntil = this.world.time + seconds;
  }

  addScore(points, text) {
    this.score += points;
    if (this.score > this.best) {
      this.best = this.score;
      try {
        window.localStorage.setItem(BEST_KEY, String(this.best));
      } catch {
        // Best score is a nicety; a blocked store must never break the game.
      }
    }
    if (text) this.showBanner(text, 2.5);
  }

  /** Per-frame goal checks: fallen stars, a ball past the flag, bomb fuses. */
  update(dt) {
    this.world.step(dt);
    // Bomb fuses.
    for (const b of this.world.bodies.slice()) {
      if (b.kind !== 'bomb') continue;
      b.data.fuse -= dt;
      if (b.data.fuse <= 0) this.detonate(b);
    }
    // Stars knocked off their perches.
    if (this.mode === MODE_TARGETS) {
      for (const star of this.stars) {
        if (star.data.down) continue;
        const c = star.centre();
        const moved = Math.hypot(c.x - star.data.homeX, c.y - star.data.homeY);
        if (moved > 70 || c.y > FIELD.height - FIELD.groundH - 18) {
          star.data.down = true;
          this.addScore(TARGET_POINTS, `Star down! +${TARGET_POINTS}`);
          this.sounds.ding();
        }
      }
      const down = this.stars.filter((s) => s.data.down).length;
      if (this.stars.length === 5 && down === 5 && !this.cleared) {
        this.cleared = true;
        this.addScore(CLEAR_BONUS, `YARD CLEARED! +${CLEAR_BONUS} bonus`);
        this.sounds.fanfare();
      }
    }
    // Bridge: a ball rolling past the flag.
    if (this.mode === MODE_BRIDGE && !this.bridged) {
      for (const b of this.world.bodies) {
        if (b.kind !== 'ball') continue;
        const c = b.centre();
        if (c.x > this.flagX && c.y > FIELD.height - FIELD.groundH - 90) {
          this.bridged = true;
          this.addScore(BRIDGE_POINTS, `Bridge crossed! +${BRIDGE_POINTS}`);
          this.sounds.fanfare();
          break;
        }
      }
    }
    // Debris flies, fades, and is gone.
    for (const d of this.debris) {
      d.vy += 900 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.angle += d.spin * dt;
      d.life -= dt;
    }
    this.debris = this.debris.filter((d) => d.life > 0 && d.y < FIELD.height + 40);
    if (this.banner && this.world.time > this.bannerUntil) this.banner = null;
  }

  clearAll() {
    this.setMode(this.mode);
    this.sounds.click();
  }
}
