// Rubbleworks Yard — every tuning number and colour in one place.
// The playfield is a fixed 1280x800 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 800, toolbarH: 64, groundH: 64 };

export const STEP = 1 / 60;
export const SUBSTEPS = 2;
export const ITERATIONS = 4;

export const GRAVITY = 1500;
export const AIR_DRAG = 0.999;
export const BOUNCE = 0.45;
export const FRICTION = 0.985;

export const BALL = { minR: 12, maxR: 34, density: 1.0 };
export const BOX = { min: 34, max: 72, density: 1.2 };
export const PLANK = { minLen: 60, maxLen: 280, thick: 14, density: 0.9 };
export const WHEEL = { radius: 26, density: 1.1 };
export const ROPE = { spacing: 14, maxLen: 420 };
export const SPRING = { minLen: 40, maxLen: 320, stiffness: 0.12 };
export const BOMB = { radius: 16, fuse: 2.5, blastR: 300, blastPower: 4200 };

export const TARGET_POINTS = 100;
export const BRIDGE_POINTS = 250;
export const CLEAR_BONUS = 500;

export const PALETTE = {
  skyTop: '#7ec8f7',
  skyBottom: '#dceffb',
  sun: '#ffd94d',
  cloud: '#ffffff',
  hillFar: '#9ccb8e',
  hillNear: '#79b264',
  ground: '#8a6a44',
  groundTop: '#6fae4e',
  dirt: '#7a5a38',
  toolbar: '#22303e',
  toolbarEdge: '#16202b',
  toolActive: '#ffb020',
  toolHover: '#31465a',
  text: '#f4f7fa',
  muted: '#aeb9c6',
  wood: '#c98f4e',
  woodDark: '#a06c33',
  woodLight: '#e0aa68',
  crate: '#d8a05a',
  crateDark: '#9c6b2e',
  metal: '#5b6b7c',
  metalDark: '#3c4856',
  tire: '#2b2f36',
  hub: '#e8ecf0',
  ball: '#e5534b',
  ball2: '#4fc3f7',
  bomb: '#22262c',
  fuse: '#ffb020',
  rope: '#d9c08a',
  spring: '#c0c8d0',
  star: '#ffd94d',
  starDark: '#d9a400',
  pin: '#ff5a5a',
  flag: '#37c978',
  danger: '#ff5a5a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'rubbleworks-yard.best';
