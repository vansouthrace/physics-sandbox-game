// Rubbleworks Yard — the toolbar: every tool, mode and action button, with
// one layout function both the renderer (to draw) and the input handler
// (to hit-test) share, so a button never drifts from where it is drawn.

import { FIELD } from './config.js';
import { MODE_FREE, MODE_TARGETS, MODE_BRIDGE } from './world.js';

export const TOOL_GRAB = 'grab';
export const TOOL_BALL = 'ball';
export const TOOL_BOX = 'box';
export const TOOL_PLANK = 'plank';
export const TOOL_WHEEL = 'wheel';
export const TOOL_ROPE = 'rope';
export const TOOL_SPRING = 'spring';
export const TOOL_BOMB = 'bomb';
export const TOOL_PIN = 'pin';
export const TOOL_BREAK = 'break';

/** The build/spawn tools, in toolbar order, with their shortcut keys. */
export const TOOLS = [
  { id: TOOL_GRAB, label: 'Grab', key: '1', hint: 'drag bodies' },
  { id: TOOL_BALL, label: 'Ball', key: '2', hint: 'click or drag to size' },
  { id: TOOL_BOX, label: 'Box', key: '3', hint: 'click to drop a crate' },
  { id: TOOL_PLANK, label: 'Plank', key: '4', hint: 'drag to size a plank' },
  { id: TOOL_WHEEL, label: 'Wheel', key: '5', hint: 'click to drop a wheel' },
  { id: TOOL_ROPE, label: 'Rope', key: '6', hint: 'drag between two points' },
  { id: TOOL_SPRING, label: 'Spring', key: '7', hint: 'drag to link a spring' },
  { id: TOOL_BOMB, label: 'Bomb', key: '8', hint: 'click, fuse burns 2.5s' },
  { id: TOOL_PIN, label: 'Pin', key: '9', hint: 'click a body to pin it' },
  { id: TOOL_BREAK, label: 'Break', key: '0', hint: 'click a body to smash it' },
];

/** The three play modes, in toolbar order. */
export const MODES = [
  { id: MODE_FREE, label: 'Free Play', key: 'f' },
  { id: MODE_TARGETS, label: 'Stars', key: 't' },
  { id: MODE_BRIDGE, label: 'Bridge', key: 'g' },
];

/** Pause, clear and mute live at the toolbar's right end. */
export const ACTIONS = [
  { id: 'pause', label: 'Pause', key: ' ' },
  { id: 'clear', label: 'Clear', key: 'c' },
  { id: 'mute', label: 'Sound', key: 'm' },
];

const TOOL_W = 56;
const TOOL_GAP = 4;
const MODE_W = 88;
const MODE_GAP = 6;

/**
 * Button rectangles in logical (1280x800) coordinates. Every button is
 * { kind: 'tool'|'mode'|'action', id, label, key, x, y, w, h }.
 */
export function toolbarLayout() {
  const y = 6;
  const h = FIELD.toolbarH - 12;
  const buttons = [];
  let x = 160;
  for (const t of TOOLS) {
    buttons.push({ kind: 'tool', id: t.id, label: t.label, key: t.key, x, y, w: TOOL_W, h });
    x += TOOL_W + TOOL_GAP;
  }
  x += 8;
  for (const m of MODES) {
    buttons.push({ kind: 'mode', id: m.id, label: m.label, key: m.key, x, y, w: MODE_W, h });
    x += MODE_W + MODE_GAP;
  }
  x += 4;
  const actionW = [58, 58, 46];
  ACTIONS.forEach((a, i) => {
    buttons.push({ kind: 'action', id: a.id, label: a.label, key: a.key, x, y, w: actionW[i], h });
    x += actionW[i] + 6;
  });
  return buttons;
}

/** The button under logical point (x, y), or null. */
export function buttonAt(x, y) {
  if (y > FIELD.toolbarH) return null;
  for (const b of toolbarLayout()) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}
