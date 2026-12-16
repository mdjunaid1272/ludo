import { CELL, UI_DEPTH } from '../config/constants.js';

// The prints a piece leaves behind as it walks: a round mark on each cell it steps off, a ring with a dot in the middle in its
// colour, with a light rim (so it shows on white tiles and coloured lanes alike). They fade away by themselves.

const RADIUS = CELL * 0.2;
export const HOLD_MS = 450; // a print stays clear this long
export const FADE_MS = 900; // then fades out over this long

const darker = (color) => {
  const part = (shift) => Math.round(((color >> shift) & 255) * 0.7);
  return (part(16) << 16) | (part(8) << 8) | part(0);
};

function drawPrint(g, color) {
  g.lineStyle(7, 0xffffff, 0.9).strokeCircle(0, 0, RADIUS);
  g.lineStyle(4, darker(color), 1).strokeCircle(0, 0, RADIUS);
  g.fillStyle(0xffffff, 0.9).fillCircle(0, 0, RADIUS * 0.5);
  g.fillStyle(darker(color), 1).fillCircle(0, 0, RADIUS * 0.34);
}

// One print where the step from `from` to `to` ({x, y}) began.
export function dropFootprints(scene, from, to, color) {
  if (Math.hypot(to.x - from.x, to.y - from.y) < 1) return;
  const g = scene.add.graphics().setPosition(from.x, from.y).setDepth(UI_DEPTH.marker);
  drawPrint(g, color);
  scene.tweens.add({ targets: g, alpha: 0, delay: HOLD_MS, duration: FADE_MS, onComplete: () => g.destroy() });
}
