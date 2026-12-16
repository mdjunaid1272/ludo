import { layout } from '../config/layout.js';

// How many canvas pixels the game draws for each layout pixel. The layout is about 720 wide; a phone screen usually has more real
// pixels than that, and a canvas stretched over them looks blurred. So the canvas is made bigger (never more than MAX, to spare
// weak devices) and every scene's camera zooms by the same amount: all the positions in the code stay as they are.
const MAX = 2;
let current = 1;

export const renderScale = () => current;

// Works it out for a game area of `w` x `h` CSS pixels on a screen with `ratio` device pixels to a CSS pixel, in steps of a half.
export function chooseRenderScale(w, h, ratio = globalThis.devicePixelRatio || 1) {
  const shownWidth = Math.min(w, (h * layout.width) / layout.height) * ratio; // the canvas is fitted into the area
  current = Math.min(MAX, Math.max(1, Math.ceil((shownWidth / layout.width) * 2 - 0.2) / 2));
  return current;
}

export const canvasSize = () => ({ width: Math.round(layout.width * current), height: Math.round(layout.height * current) });

// Called by every scene as it is created.
export function sharpCamera(scene) {
  scene.cameras?.main?.setOrigin(0, 0).setZoom(current);
}
