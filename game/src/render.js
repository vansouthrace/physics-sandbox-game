// Rubbleworks Yard — the renderer: sky, hills and crane on the horizon, the
// yard floor, every body drawn as its material (wood, steel, rubber, rope),
// the toolbar with its tool icons, and the score / banner / help HUD.

import { FIELD, PALETTE, FONT } from './config.js';
import { toolbarLayout } from './tools.js';
import { MODE_BRIDGE } from './world.js';

function starPath(ctx, x, y, r, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = this.canvas.clientWidth || FIELD.width;
    const h = this.canvas.clientHeight || FIELD.height;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.dpr = dpr;
  }

  /** Draw one frame. `view` carries yard, tool, paused, muted, preview, hover. */
  draw(view) {
    const { ctx } = this;
    const cw = this.canvas.width / this.dpr;
    const ch = this.canvas.height / this.dpr;
    const scale = Math.min(cw / FIELD.width, ch / FIELD.height);
    const ox = (cw - FIELD.width * scale) / 2;
    const oy = (ch - FIELD.height * scale) / 2;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = PALETTE.skyBottom;
    ctx.fillRect(0, 0, cw, ch);
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);
    const shake = view.yard.world.shake;
    if (shake > 0.3) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    this.drawSky(view);
    this.drawGround(view);
    for (const body of view.yard.world.bodies) this.drawBody(body, view);
    this.drawDebris(view);
    this.drawPins(view);
    this.drawPreview(view);
    this.drawFlag(view);
    this.drawToolbar(view);
    this.drawHud(view);
    ctx.restore();
    if (view.paused) {
      ctx.fillStyle = 'rgba(10, 16, 24, 0.45)';
      ctx.fillRect(0, 0, cw, ch);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `700 34px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', cw / 2, ch / 2 - 8);
      ctx.font = `16px ${FONT}`;
      ctx.fillText('press Space to keep building', cw / 2, ch / 2 + 24);
    }
  }

  drawSky(view) {
    const { ctx } = this;
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.75, PALETTE.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun.
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(1150, 110, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 217, 77, 0.25)';
    ctx.beginPath();
    ctx.arc(1150, 110, 62, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = PALETTE.cloud;
    const t = view.yard.world.time;
    const clouds = [
      [180 + ((t * 6) % 1400), 96, 90],
      [640 + ((t * 4) % 1400), 150, 70],
      [1020 + ((t * 8) % 1400), 70, 60],
    ];
    for (const [cx, cy, s] of clouds) {
      const x = ((cx % 1400) + 1400) % 1400 - 60;
      ctx.beginPath();
      ctx.ellipse(x, cy, s, s * 0.36, 0, 0, Math.PI * 2);
      ctx.ellipse(x + s * 0.55, cy + 6, s * 0.6, s * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Far hills and a yard crane on the horizon.
    const horizon = FIELD.height - FIELD.groundH;
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    ctx.quadraticCurveTo(320, horizon - 90, 640, horizon - 30);
    ctx.quadraticCurveTo(980, horizon - 80, 1280, horizon - 20);
    ctx.lineTo(1280, horizon);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    ctx.quadraticCurveTo(420, horizon - 46, 860, horizon - 12);
    ctx.quadraticCurveTo(1100, horizon - 40, 1280, horizon - 8);
    ctx.lineTo(1280, horizon);
    ctx.closePath();
    ctx.fill();
    // Crane silhouette: mast, jib, counter-jib and a hanging hook.
    ctx.strokeStyle = 'rgba(70, 90, 70, 0.55)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(1060, horizon);
    ctx.lineTo(1060, horizon - 150);
    ctx.moveTo(1000, horizon - 150);
    ctx.lineTo(1210, horizon - 150);
    ctx.moveTo(1180, horizon - 150);
    ctx.lineTo(1180, horizon - 118);
    ctx.stroke();
    ctx.fillStyle = 'rgba(70, 90, 70, 0.55)';
    ctx.fillRect(1174, horizon - 118, 12, 10);
  }

  drawGround(view) {
    const { ctx } = this;
    const top = FIELD.height - FIELD.groundH;
    for (const span of view.yard.world.floorSpans) {
      ctx.fillStyle = PALETTE.ground;
      ctx.fillRect(span.x0, top, span.x1 - span.x0, FIELD.groundH);
      ctx.fillStyle = PALETTE.groundTop;
      ctx.fillRect(span.x0, top, span.x1 - span.x0, 12);
      ctx.fillStyle = PALETTE.dirt;
      for (let x = span.x0 + 14; x < span.x1 - 10; x += 46) {
        ctx.fillRect(x, top + 26, 22, 5);
        ctx.fillRect(x + 8, top + 44, 14, 4);
      }
    }
    // The pit in bridge mode: dark hole between the floor spans.
    if (view.yard.mode === MODE_BRIDGE) {
      ctx.fillStyle = '#1d2733';
      ctx.fillRect(520, top, 240, FIELD.groundH);
      ctx.fillStyle = '#31465a';
      ctx.font = `700 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('THE PIT', 640, top + 24);
    }
  }

  drawBody(body, view) {
    const { ctx } = this;
    const pts = body.particles;
    if (body.kind === 'ball') {
      const p = pts[0];
      const r = body.data.r;
      const g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.1, p.x, p.y, r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.25, body.data.color);
      g.addColorStop(1, '#5a2b28');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 2;
      ctx.stroke();
      return;
    }
    if (body.kind === 'box' || body.kind === 'plank') {
      const d = body.data;
      // Box particles: corners at 0, 2, 4, 6 with a mid-edge particle between
      // each pair. Plank particles: top row 0..n, then bottom row n+1..2n+1.
      const corners = body.kind === 'box'
        ? [pts[0], pts[2], pts[4], pts[6]]
        : [...pts.slice(0, d.stations), ...pts.slice(d.stations).reverse()];
      ctx.beginPath();
      ctx.moveTo(corners[0].x, corners[0].y);
      for (let i = 1; i < corners.length; i += 1) ctx.lineTo(corners[i].x, corners[i].y);
      ctx.closePath();
      ctx.fillStyle = d.color;
      ctx.fill();
      ctx.strokeStyle = d.dark;
      ctx.lineWidth = 3;
      ctx.stroke();
      // Wood grain + cross brace so the piece reads as built, not dumped.
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (body.kind === 'box') {
        ctx.moveTo(corners[0].x, corners[0].y);
        ctx.lineTo(corners[2].x, corners[2].y);
        ctx.moveTo(corners[1].x, corners[1].y);
        ctx.lineTo(corners[3].x, corners[3].y);
      } else {
        const a = pts[0];
        const b = pts[d.stations - 1];
        const c2 = pts[d.stations];
        const d2 = pts[pts.length - 1];
        ctx.moveTo((a.x + c2.x) / 2, (a.y + c2.y) / 2);
        ctx.lineTo((b.x + d2.x) / 2, (b.y + d2.y) / 2);
      }
      ctx.stroke();
      if (body.kind === 'box') {
        ctx.fillStyle = d.dark;
        for (const p of corners) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      return;
    }
    if (body.kind === 'wheel') {
      const c = pts[0];
      const r = body.data.r;
      ctx.fillStyle = PALETTE.tire;
      ctx.beginPath();
      ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#17191d';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = PALETTE.hub;
      ctx.lineWidth = 3;
      for (let i = 1; i < pts.length; i += 1) {
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
      }
      ctx.fillStyle = PALETTE.hub;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.metalDark;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 3, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (body.kind === 'rope') {
      ctx.strokeStyle = PALETTE.rope;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
      ctx.fillStyle = '#8a6f3e';
      for (const p of [pts[0], pts[pts.length - 1]]) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    if (body.kind === 'spring') {
      const a = pts[0];
      const b = pts[1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      ctx.strokeStyle = PALETTE.spring;
      ctx.lineWidth = 3;
      ctx.beginPath();
      const coils = 7;
      for (let i = 0; i <= coils * 2; i += 1) {
        const t = i / (coils * 2);
        const off = i % 2 === 0 ? 0 : (i === coils * 2 ? 0 : 9);
        const x = a.x + dx * t + nx * off;
        const y = a.y + dy * t + ny * off;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = PALETTE.metalDark;
      for (const p of pts) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    if (body.kind === 'bomb') {
      const p = pts[0];
      const r = body.data.r;
      const urgent = body.data.fuse < 1;
      const pulse = urgent ? 1 + Math.sin(view.yard.world.time * 22) * 0.12 : 1;
      ctx.fillStyle = PALETTE.bomb;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(p.x - r * 0.3, p.y - r * 0.35, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      // Fuse + spark.
      ctx.strokeStyle = PALETTE.fuse;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(p.x + r * 0.5, p.y - r * 0.7);
      ctx.quadraticCurveTo(p.x + r * 0.9, p.y - r * 1.2, p.x + r * 0.6, p.y - r * 1.35);
      ctx.stroke();
      const sx = p.x + r * 0.6;
      const sy = p.y - r * 1.35;
      ctx.fillStyle = Math.random() < 0.5 ? '#ffd94d' : '#ff9d00';
      ctx.beginPath();
      ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (body.kind === 'star') {
      const p = pts[0];
      const bob = Math.sin(view.yard.world.time * 2 + body.id) * 3;
      const dim = body.data.down;
      ctx.save();
      if (dim) ctx.globalAlpha = 0.55;
      starPath(ctx, p.x, p.y + bob, body.data.r);
      ctx.fillStyle = PALETTE.star;
      ctx.fill();
      ctx.strokeStyle = PALETTE.starDark;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fff6c9';
      ctx.beginPath();
      ctx.arc(p.x - 4, p.y + bob - 5, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (dim) {
        ctx.fillStyle = '#37c978';
        ctx.beginPath();
        ctx.arc(p.x + 12, p.y + bob + 10, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(p.x + 8, p.y + bob + 10);
        ctx.lineTo(p.x + 11, p.y + bob + 13);
        ctx.lineTo(p.x + 16, p.y + bob + 6);
        ctx.stroke();
      }
    }
  }

  drawDebris(view) {
    const { ctx } = this;
    for (const d of view.yard.debris) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, d.life / d.maxLife);
      ctx.translate(d.x, d.y);
      ctx.rotate(d.angle);
      ctx.fillStyle = d.color;
      ctx.fillRect(-d.size / 2, -d.size / 2, d.size, d.size);
      ctx.restore();
    }
  }

  drawPins(view) {
    const { ctx } = this;
    for (const body of view.yard.world.bodies) {
      for (const p of body.particles) {
        if (!p.pinned) continue;
        ctx.fillStyle = '#ff5a5a';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ff5a5a';
        ctx.beginPath();
        ctx.moveTo(p.x - 3, p.y + 5);
        ctx.lineTo(p.x + 3, p.y + 5);
        ctx.lineTo(p.x, p.y + 13);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  drawPreview(view) {
    const pv = view.preview;
    if (!pv) return;
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha = 0.55;
    if (pv.tool === 'ball') {
      const r = Math.min(34, Math.max(12, 12 + Math.hypot(pv.x1 - pv.x0, pv.y1 - pv.y0) * 0.25));
      ctx.fillStyle = '#e5534b';
      ctx.beginPath();
      ctx.arc(pv.x0, pv.y0, r, 0, Math.PI * 2);
      ctx.fill();
    } else if (pv.tool === 'plank') {
      const len = Math.min(280, Math.max(60, Math.hypot(pv.x1 - pv.x0, pv.y1 - pv.y0)));
      const a = Math.atan2(pv.y1 - pv.y0, pv.x1 - pv.x0);
      ctx.translate((pv.x0 + pv.x1) / 2, (pv.y0 + pv.y1) / 2);
      ctx.rotate(a);
      ctx.fillStyle = '#c98f4e';
      ctx.fillRect(-len / 2, -7, len, 14);
    } else if (pv.tool === 'rope' || pv.tool === 'spring') {
      ctx.strokeStyle = pv.tool === 'rope' ? '#d9c08a' : '#c0c8d0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pv.x0, pv.y0);
      ctx.lineTo(pv.x1, pv.y1);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawFlag(view) {
    if (view.yard.mode !== MODE_BRIDGE) return;
    const { ctx } = this;
    const ground = FIELD.height - FIELD.groundH;
    const x = view.yard.flagX;
    ctx.strokeStyle = '#3c4856';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, ground);
    ctx.lineTo(x, ground - 110);
    ctx.stroke();
    const wave = Math.sin(view.yard.world.time * 5) * 4;
    ctx.fillStyle = PALETTE.flag;
    ctx.beginPath();
    ctx.moveTo(x, ground - 110);
    ctx.lineTo(x + 52, ground - 100 + wave);
    ctx.lineTo(x, ground - 88);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `700 12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('FLAG', x + 6, ground - 118);
  }

  drawToolbar(view) {
    const { ctx } = this;
    ctx.fillStyle = PALETTE.toolbar;
    ctx.fillRect(0, 0, FIELD.width, FIELD.toolbarH);
    ctx.fillStyle = PALETTE.toolbarEdge;
    ctx.fillRect(0, FIELD.toolbarH - 3, FIELD.width, 3);
    // Title.
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 17px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('RUBBLEWORKS', 12, 27);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `11px ${FONT}`;
    ctx.fillText('physics yard', 12, 45);
    // Buttons.
    for (const b of toolbarLayout()) {
      const active = (b.kind === 'tool' && view.tool === b.id)
        || (b.kind === 'mode' && view.yard.mode === b.id)
        || (b.kind === 'action' && b.id === 'pause' && view.paused)
        || (b.kind === 'action' && b.id === 'mute' && view.muted);
      const hovered = view.hover.inside && view.hover.x >= b.x && view.hover.x <= b.x + b.w
        && view.hover.y >= b.y && view.hover.y <= b.y + b.h;
      ctx.fillStyle = active ? PALETTE.toolActive : hovered ? PALETTE.toolHover : '#2c3d4f';
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 8);
      ctx.fill();
      ctx.strokeStyle = active ? '#d98a00' : '#43586e';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      this.drawToolIcon(b, active);
      if (b.kind === 'tool') {
        ctx.fillStyle = active ? '#221a05' : PALETTE.text;
        ctx.font = `600 10px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h - 6);
      }
      ctx.fillStyle = active ? 'rgba(34,26,5,0.6)' : PALETTE.muted;
      ctx.font = `9px ${FONT}`;
      ctx.fillText(`[${b.key === ' ' ? 'Space' : b.key}]`, b.x + b.w / 2, b.y + 12);
    }
  }

  drawToolIcon(b, active) {
    const { ctx } = this;
    const cx = b.x + b.w / 2;
    const cy = b.y + 24;
    const col = active ? '#221a05' : '#dbe4ec';
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const draw = {
      grab: () => {
        ctx.beginPath();
        ctx.moveTo(cx, cy - 8);
        ctx.lineTo(cx, cy + 8);
        ctx.moveTo(cx - 8, cy);
        ctx.lineTo(cx + 8, cy);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, 3, 0, Math.PI * 2);
        ctx.fill();
      },
      ball: () => {
        ctx.beginPath();
        ctx.arc(cx, cy, 8, 0, Math.PI * 2);
        ctx.fill();
      },
      box: () => {
        ctx.strokeRect(cx - 8, cy - 8, 16, 16);
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy - 8);
        ctx.lineTo(cx + 8, cy + 8);
        ctx.moveTo(cx + 8, cy - 8);
        ctx.lineTo(cx - 8, cy + 8);
        ctx.stroke();
      },
      plank: () => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.5);
        ctx.fillRect(-11, -3.5, 22, 7);
        ctx.restore();
      },
      wheel: () => {
        ctx.beginPath();
        ctx.arc(cx, cy, 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - 9, cy);
        ctx.lineTo(cx + 9, cy);
        ctx.moveTo(cx, cy - 9);
        ctx.lineTo(cx, cy + 9);
        ctx.stroke();
      },
      rope: () => {
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy - 5);
        ctx.quadraticCurveTo(cx - 3, cy + 7, cx + 3, cy - 3);
        ctx.quadraticCurveTo(cx + 8, cy - 8, cx + 10, cy + 2);
        ctx.stroke();
      },
      spring: () => {
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy);
        for (let i = 1; i <= 4; i += 1) ctx.lineTo(cx - 10 + i * 5, cy + (i % 2 === 0 ? -6 : 6));
        ctx.stroke();
      },
      bomb: () => {
        ctx.beginPath();
        ctx.arc(cx, cy + 2, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(cx + 4, cy - 4);
        ctx.quadraticCurveTo(cx + 9, cy - 9, cx + 6, cy - 11);
        ctx.stroke();
      },
      pin: () => {
        ctx.beginPath();
        ctx.moveTo(cx - 6, cy - 7);
        ctx.lineTo(cx + 6, cy - 7);
        ctx.lineTo(cx, cy + 8);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, cy - 8, 2.5, 0, Math.PI * 2);
        ctx.fill();
      },
      break: () => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(0.6);
        ctx.fillRect(-2, -2, 4, 12);
        ctx.fillRect(-7, -9, 14, 7);
        ctx.restore();
      },
      pause: () => {
        ctx.fillRect(cx - 6, cy - 8, 4, 16);
        ctx.fillRect(cx + 2, cy - 8, 4, 16);
      },
      clear: () => {
        ctx.strokeRect(cx - 8, cy - 7, 16, 14);
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy - 7);
        ctx.lineTo(cx + 8, cy + 7);
        ctx.stroke();
      },
      mute: () => {
        ctx.beginPath();
        ctx.moveTo(cx - 9, cy - 4);
        ctx.lineTo(cx - 3, cy - 4);
        ctx.lineTo(cx + 2, cy - 9);
        ctx.lineTo(cx + 2, cy + 9);
        ctx.lineTo(cx - 3, cy + 4);
        ctx.lineTo(cx - 9, cy + 4);
        ctx.closePath();
        ctx.fill();
      },
    };
    const fn = draw[b.id] ?? draw[b.label?.toLowerCase()] ?? null;
    // Only tool buttons carry an icon: mode and action buttons show their
    // label centred instead, so an icon can never sit on top of the text.
    if (b.kind === 'tool' && fn) fn();
    // Mode + action buttons carry no icon: their label sits centred instead.
    if (b.kind !== 'tool') {
      ctx.fillStyle = active ? '#221a05' : PALETTE.text;
      ctx.font = `700 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(b.id === 'pause' ? (b.label) : b.label, cx, cy + 4);
    }
  }

  drawHud(view) {
    const { ctx } = this;
    const y = FIELD.toolbarH + 22;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(20, 30, 40, 0.55)';
    ctx.beginPath();
    ctx.roundRect(10, FIELD.toolbarH + 6, 250, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `700 15px ${FONT}`;
    const stars = view.yard.mode === 'targets'
      ? `  ·  Stars ${view.yard.stars.filter((s) => s.data.down).length}/5`
      : '';
    ctx.fillText(`Score ${view.yard.score}   Best ${view.yard.best}${stars}`, 20, y + 5);
    // Selected tool hint, top right.
    const tool = view.toolDef;
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(20, 30, 40, 0.55)';
    ctx.beginPath();
    ctx.roundRect(FIELD.width - 330, FIELD.toolbarH + 6, 320, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `13px ${FONT}`;
    ctx.fillText(tool ? `${tool.label}: ${tool.hint}` : '', FIELD.width - 20, y + 4);
    // Banner, centre.
    if (view.yard.banner) {
      ctx.textAlign = 'center';
      const text = view.yard.banner;
      ctx.font = `800 24px ${FONT}`;
      const w = ctx.measureText(text).width + 36;
      ctx.fillStyle = 'rgba(20, 30, 40, 0.72)';
      ctx.beginPath();
      ctx.roundRect(FIELD.width / 2 - w / 2, 92, w, 44, 10);
      ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.fillText(text, FIELD.width / 2, 121);
    }
    // Help line at the bottom.
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = `12px ${FONT}`;
    const help = view.yard.mode === 'bridge'
      ? '1–0 tools · Space pause · C clear · R reset · B drop a ball · build across the pit!'
      : '1–0 tools · Space pause · C clear · R reset · drag to build, click to smash';
    ctx.fillText(help, FIELD.width / 2, FIELD.height - 10);
    // Screen-reader status (also a plain-text hook for automated checks).
    const status = document.getElementById('status');
    if (status) status.textContent = `Rubbleworks Yard. Score ${view.yard.score}. ${view.yard.mode} mode.`;
  }
}
