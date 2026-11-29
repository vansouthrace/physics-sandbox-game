// Rubbleworks Yard — the screenshot scenes behind ?shot=build|collapse|play.
// Each one plays the real rules forward from a fresh yard for a fixed number
// of steps, steered by a small scripted builder, so the frame is what a short
// game really looks like and the same seed always gives the same frame.
// Spawns and steps are interleaved: structures settle first, then balls are
// dropped late, so the shot catches them still in the air.

import { FIELD, STEP } from './config.js';
import { makeRng } from './random.js';
import { MODE_TARGETS } from './world.js';

/** Step the yard `n` fixed steps. */
function run(yard, n) {
  for (let i = 0; i < n; i += 1) yard.update(STEP);
}

/** A tower standing proud, balls dropping onto it, a rope line and a wheel. */
function buildScene(yard, rng) {
  const ground = FIELD.height - FIELD.groundH;
  yard.clearScene();
  // A two-wide tower: crates, plank, crates, plank, with a ball cradled on top.
  yard.spawnBox(400, ground - 27, 56, 0);
  yard.spawnBox(460, ground - 27, 56, 0);
  yard.spawnPlank(430, ground - 62, 190, 0);
  yard.spawnBox(405, ground - 97, 52, 0.03);
  yard.spawnBox(455, ground - 97, 52, -0.03);
  yard.spawnPlank(430, ground - 132, 210, 0);
  yard.spawnBox(430, ground - 168, 50, 0.02);
  run(yard, 90);
  // A ball resting in the cradle on top, and two more dropped late: mid-air.
  yard.spawnBall(430, ground - 215, 20);
  yard.spawnBall(300, ground - 260, 22);
  yard.spawnBall(560, ground - 300, 18);
  // A rope line from the tower to a mast plank, and a wheel rolling in.
  yard.spawnRope(540, ground - 250, 720, ground - 210);
  yard.spawnPlank(1010, ground - 130, 170, 0);
  yard.spawnBall(1010, ground - 165, 18);
  yard.spawnWheel(880, ground - 26);
  yard.spawnBox(1010, ground - 27, 58, 0);
  yard.spawnBox(1010, ground - 85, 54, -0.04);
  run(yard, 22);
  return 'play';
}

/** A tall tower with a bomb in its heart, caught mid-collapse. */
function collapseScene(yard, rng) {
  const ground = FIELD.height - FIELD.groundH;
  yard.clearScene();
  // Six crates in three floors, nothing tying them together: no planks, so
  // the blast scatters them instead of lifting the stack as one clump.
  // Straight stacks: the tower must stand until the bomb goes off.
  yard.spawnBox(575, ground - 27, 56, 0);
  yard.spawnBox(631, ground - 27, 56, 0);
  yard.spawnBox(575, ground - 83, 54, 0);
  yard.spawnBox(631, ground - 83, 54, 0);
  yard.spawnBox(575, ground - 139, 52, 0);
  yard.spawnBox(631, ground - 139, 52, 0);
  yard.spawnBall(603, ground - 195, 24);
  yard.spawnWheel(470, ground - 26);
  yard.spawnWheel(740, ground - 26);
  yard.spawnBox(410, ground - 27, 52, 0.05);
  yard.spawnBox(800, ground - 27, 52, -0.05);
  // Settle the tower first so it stands on its own.
  run(yard, 150);
  // Plant the bomb at the base and let the blast throw it apart.
  const bomb = yard.spawnBomb(603, ground - 60);
  bomb.data.fuse = 0.01;
  run(yard, 32);
  return 'play';
}

/** Stars mode mid-game: a ball flying at a star, one star already down. */
function playScene(yard, rng) {
  const ground = FIELD.height - FIELD.groundH;
  yard.setMode(MODE_TARGETS);
  run(yard, 60);
  // Hurl a ball at the middle tower and let it fly.
  const ball = yard.spawnBall(180, ground - 320, 22);
  ball.particles[0].px -= 14;
  ball.particles[0].py += 3;
  const ball2 = yard.spawnBall(240, ground - 200, 18);
  ball2.particles[0].px -= 11;
  // A plank ramp on the left and a rope swing for good measure.
  yard.spawnPlank(300, ground - 120, 200, -0.35);
  yard.spawnRope(430, ground - 300, 560, ground - 230);
  yard.spawnWheel(880, ground - 26);
  run(yard, 30);
  return 'play';
}

/** Stage the named scene (build, collapse or play) and return the screen. */
export function stageShot(name, yard, seed) {
  const rng = makeRng(seed);
  if (name === 'collapse') return collapseScene(yard, rng);
  if (name === 'play') return playScene(yard, rng);
  return buildScene(yard, rng);
}
