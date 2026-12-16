import { CELL, UI_DEPTH } from '../config/constants.js';

// The footprints a piece leaves behind as it walks: a left and a right print on each cell it steps off, pointing the way it went,
// in a dark shade of its colour with a light rim (so they show on white tiles and coloured lanes alike). They fade away by themselves.

const LENGTH = CELL * 0.44; // one print, heel to toes
const APART = CELL * 0.19; // how far each foot is from the line walked
const STAGGER = CELL * 0.22; // the right foot is this much ahead of the left
export const HOLD_MS = 450; // a print stays clear this long
export const FADE_MS = 900; // then fades out over this long

const darker = (color) => {
  const part = (shift) => Math.round(((color >> shift) & 255) * 0.5);
  return (part(16) << 16) | (part(8) << 8) | part(0);
};

// Where the two prints go for a step from `from` to `to` ({x, y}), and which way they point (radians, 0 = to the right).
export function printSpots(from, to) {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const along = { x: Math.cos(angle), y: Math.sin(angle) };
  const spot = (side, ahead) => ({ x: from.x - along.y * side * APART + along.x * ahead, y: from.y + along.x * side * APART + along.y * ahead, angle });
  return [spot(-1, -STAGGER / 2), spot(1, STAGGER / 2)];
}

// One sole pointing to the right from the graphics' own middle: the ball of the foot, the heel behind it, three toes in front.
function drawFoot(g, color) {
  const shapes = [
    [LENGTH * 0.08, 0, LENGTH * 0.5, LENGTH * 0.42],
    [-LENGTH * 0.32, 0, LENGTH * 0.32, LENGTH * 0.34],
    [LENGTH * 0.42, -LENGTH * 0.16, LENGTH * 0.17, LENGTH * 0.15],
    [LENGTH * 0.47, 0, LENGTH * 0.18, LENGTH * 0.16],
    [LENGTH * 0.42, LENGTH * 0.16, LENGTH * 0.17, LENGTH * 0.15],
  ];
  g.fillStyle(0xffffff, 0.9);
  for (const [x, y, w, h] of shapes) g.fillEllipse(x, y, w + 4, h + 4);
  g.fillStyle(darker(color), 1);
  for (const [x, y, w, h] of shapes) g.fillEllipse(x, y, w, h);
}

export function dropFootprints(scene, from, to, color) {
  if (Math.hypot(to.x - from.x, to.y - from.y) < 1) return;
  for (const { x, y, angle } of printSpots(from, to)) {
    const g = scene.add.graphics().setPosition(x, y).setRotation(angle).setDepth(UI_DEPTH.marker);
    drawFoot(g, color);
    scene.tweens.add({ targets: g, alpha: 0, delay: HOLD_MS, duration: FADE_MS, onComplete: () => g.destroy() });
  }
}
