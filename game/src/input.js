// Rubbleworks Yard — mouse + keyboard: toolbar clicks, tool drags, the grab
// joint that lets the player pick bodies up, and every shortcut key.

import { FIELD, BALL, BOX, PLANK, ROPE, SPRING } from './config.js';
import { Particle, Constraint } from './physics.js';
import { TOOLS, MODES, ACTIONS, buttonAt } from './tools.js';
import { clamp } from './random.js';

/**
 * Pointer and keyboard controls. `actions` is the game controller's wiring:
 * selectTool(id), setMode(mode), togglePause(), clearAll(), toggleMute(),
 * dispenseBall(), and the live flags paused / muted / tool.
 */
export class Input {
  constructor(canvas, yard, sounds, actions) {
    this.canvas = canvas;
    this.yard = yard;
    this.sounds = sounds;
    this.actions = actions;
    this.drag = null;
    this.grab = null;
    this.hover = { x: 0, y: 0, inside: false };
    this.preview = null;

    canvas.addEventListener('pointerdown', (e) => this.onDown(e));
    canvas.addEventListener('pointermove', (e) => this.onMove(e));
    canvas.addEventListener('pointerup', (e) => this.onUp(e));
    canvas.addEventListener('pointerleave', () => {
      this.hover.inside = false;
      this.cancelDrag();
    });
    window.addEventListener('keydown', (e) => this.onKey(e));
    window.addEventListener('blur', () => this.cancelDrag());
  }

  /** Canvas pixels -> logical (1280x800) coordinates. */
  toLogical(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const ox = (rect.width - FIELD.width * scale) / 2;
    const oy = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (e.clientX - rect.left - ox) / scale,
      y: (e.clientY - rect.top - oy) / scale,
    };
  }

  onDown(e) {
    this.sounds.ensure();
    const p = this.toLogical(e);
    const button = buttonAt(p.x, p.y);
    if (button) {
      this.pressButton(button);
      return;
    }
    if (p.y < FIELD.toolbarH) return;
    e.preventDefault();
    const tool = this.actions.tool;
    this.drag = { tool, x0: p.x, y0: p.y, x1: p.x, y1: p.y };
    if (tool === 'grab') this.grabStart(p.x, p.y);
    if (tool === 'pin') this.yard.togglePin(p.x, p.y);
    if (tool === 'break') this.yard.breakAt(p.x, p.y);
    if (tool === 'bomb') this.yard.spawnBomb(p.x, p.y);
    if (tool === 'box') this.yard.spawnBox(p.x, p.y, BOX.min + 18, 0);
    if (tool === 'wheel') this.yard.spawnWheel(p.x, p.y);
    if (tool === 'ball') this.preview = { tool, x0: p.x, y0: p.y, x1: p.x, y1: p.y };
    if (tool === 'plank' || tool === 'rope' || tool === 'spring') {
      this.preview = { tool, x0: p.x, y0: p.y, x1: p.x, y1: p.y };
    }
  }

  onMove(e) {
    const p = this.toLogical(e);
    this.hover = { x: p.x, y: p.y, inside: true };
    if (this.grab) {
      this.grab.anchor.pinTo(p.x, p.y);
      return;
    }
    if (this.drag) {
      this.drag.x1 = p.x;
      this.drag.y1 = p.y;
      if (this.preview) {
        this.preview.x1 = p.x;
        this.preview.y1 = p.y;
      }
      if (this.drag.tool === 'break') this.yard.breakAt(p.x, p.y);
      return;
    }
  }

  onUp(e) {
    const p = this.toLogical(e);
    if (this.grab) this.grabEnd();
    if (this.drag) {
      const d = this.drag;
      const len = Math.hypot(d.x1 - d.x0, d.y1 - d.y0);
      if (d.tool === 'ball') {
        this.yard.spawnBall(d.x0, d.y0, clamp(12 + len * 0.25, BALL.minR, BALL.maxR));
        this.sounds.knock();
      } else if (d.tool === 'plank' && len > 12) {
        const angle = Math.atan2(d.y1 - d.y0, d.x1 - d.x0);
        this.yard.spawnPlank((d.x0 + d.x1) / 2, (d.y0 + d.y1) / 2, clamp(len, PLANK.minLen, PLANK.maxLen), angle);
        this.sounds.knock();
      } else if (d.tool === 'rope' && len > 12) {
        this.yard.spawnRope(d.x0, d.y0, d.x1, d.y1);
        this.sounds.knock();
      } else if (d.tool === 'spring' && len > 12) {
        this.yard.spawnSpring(d.x0, d.y0, d.x1, d.y1);
        this.sounds.boing();
      }
    }
    this.drag = null;
    this.preview = null;
  }

  cancelDrag() {
    if (this.grab) this.grabEnd();
    this.drag = null;
    this.preview = null;
  }

  /** Pick up the nearest body particle and hang it from the cursor. */
  grabStart(x, y) {
    const p = this.yard.nearestParticle(x, y, 46);
    if (!p) return;
    const anchor = new Particle(x, y, 4, 0);
    anchor.pinTo(x, y);
    this.yard.world.particles.push(anchor);
    const joint = new Constraint(anchor, p, 0.35, 0);
    this.yard.world.constraints.push(joint);
    this.grab = { particle: p, anchor, joint };
  }

  grabEnd() {
    if (!this.grab) return;
    const { anchor, joint } = this.grab;
    this.yard.world.constraints = this.yard.world.constraints.filter((c) => c !== joint);
    this.yard.world.particles = this.yard.world.particles.filter((p) => p !== anchor);
    this.grab = null;
  }

  pressButton(button) {
    this.sounds.ensure();
    this.sounds.click();
    if (button.kind === 'tool') this.actions.selectTool(button.id);
    else if (button.kind === 'mode') this.actions.setMode(button.id);
    else if (button.id === 'pause') this.actions.togglePause();
    else if (button.id === 'clear') this.actions.clearAll();
    else if (button.id === 'mute') this.actions.toggleMute();
  }

  onKey(e) {
    if (e.repeat) return;
    const key = e.key.toLowerCase();
    for (const t of TOOLS) {
      if (key === t.key) {
        this.actions.selectTool(t.id);
        return;
      }
    }
    for (const m of MODES) {
      if (key === m.key) {
        this.actions.setMode(m.id);
        return;
      }
    }
    for (const a of ACTIONS) {
      if (key === a.key || (a.id === 'pause' && key === ' ')) {
        if (a.id === 'pause') this.actions.togglePause();
        else if (a.id === 'clear') this.actions.clearAll();
        else if (a.id === 'mute') this.actions.toggleMute();
        if (key === ' ') e.preventDefault();
        return;
      }
    }
    if (key === 'r') this.actions.clearAll();
    if (key === 'b' && this.yard.mode === 'bridge') this.actions.dispenseBall();
  }
}
