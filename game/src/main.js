// Rubbleworks Yard — boot and game loop: wire the yard, renderer, sounds and
// input together, run the fixed-step simulation, and stage the deterministic
// demo scenes (?shot=build|collapse|play&seed=N) for screenshots.

import { FIELD, STEP } from './config.js';
import { Yard, MODE_FREE, MODE_TARGETS, MODE_BRIDGE } from './world.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { TOOLS, TOOL_GRAB } from './tools.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const sounds = new SoundBank();
const yard = new Yard(sounds);
const renderer = new Renderer(canvas);

const game = {
  tool: TOOL_GRAB,
  paused: false,
  muted: false,
  shot: null,
  selectTool(id) {
    this.tool = id;
    sounds.click();
  },
  setMode(mode) {
    yard.setMode(mode);
    sounds.click();
  },
  togglePause() {
    this.paused = !this.paused;
    sounds.click();
  },
  clearAll() {
    yard.clearAll();
  },
  toggleMute() {
    this.muted = !this.muted;
    sounds.muted = this.muted;
    sounds.click();
  },
  dispenseBall() {
    yard.dispenseBall();
  },
};

const input = new Input(canvas, yard, sounds, game);

function toolDef() {
  return TOOLS.find((t) => t.id === game.tool) ?? null;
}

// ---- demo scenes: ?shot=build|collapse|play&seed=1 ----
// The scene is staged synchronously before the first paint, so a headless
// screenshot always catches the same frame for the same seed.
// Deep-link a mode: ?mode=targets|bridge opens straight into that mode.
// Demo scenes (?shot=...) run after this, so a shot always wins over a mode.
const params = new URLSearchParams(window.location.search);
const modeParam = params.get('mode');
if (modeParam === MODE_TARGETS || modeParam === MODE_BRIDGE) yard.setMode(modeParam);
const shotName = params.get('shot');
if (shotName) {
  const seed = Number(params.get('seed') ?? 1) || 1;
  stageShot(shotName, yard, seed);
  game.shot = shotName;
  document.title = 'Rubbleworks Yard — shot ready';
  document.documentElement.dataset.shotReady = 'true';
}

// ---- main loop: fixed steps, render every animation frame ----
let last = performance.now();
let accumulator = 0;

function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!game.paused && !game.shot) {
    accumulator += elapsed;
    while (accumulator >= STEP) {
      yard.update(STEP);
      accumulator -= STEP;
    }
  }
  renderer.draw({
    yard,
    tool: game.tool,
    toolDef: toolDef(),
    paused: game.paused,
    muted: game.muted,
    preview: input.preview,
    hover: input.hover,
  });
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
