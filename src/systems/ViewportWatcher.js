import { applyViewport } from '../config/layout.js';
import { canvasSize, chooseRenderScale, renderScale } from './sharpness.js';

// Keeps the layout in step with the browser window. When the logical canvas size has to change
// (rotating the phone, a big window resize) the canvas is resized and the active scenes are
// rebuilt; a game in progress is carried over via the scene's getRestartData().
// Small resizes that do not change the layout cost nothing.
export function watchViewport(game, { debounceMs = 200, getSize = () => ({ w: window.innerWidth, h: window.innerHeight }) } = {}) {
  let timer = null;

  const refresh = () => {
    // A phone's keyboard can shrink the window while a field is being typed in; rebuilding then would throw the field away.
    // Closing the keyboard resizes again, and that one is handled.
    if (globalThis.document?.activeElement?.tagName === 'INPUT') return;
    const { w, h, allowLandscape = true } = getSize();
    game.scale.refresh?.(); // the container may have been resized by getSize(): fit the canvas into it again
    const changed = applyViewport(w, h, allowLandscape);
    const before = renderScale();
    if (chooseRenderScale(w, h) === before && !changed) return;
    const size = canvasSize();
    game.scale.setGameSize(size.width, size.height);
    for (const scene of game.scene.getScenes(true)) {
      scene.scene.restart(scene.getRestartData?.());
    }
  };
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(refresh, debounceMs);
  };

  window.addEventListener('resize', schedule);
  window.addEventListener('orientationchange', schedule);
  return () => {
    clearTimeout(timer);
    window.removeEventListener('resize', schedule);
    window.removeEventListener('orientationchange', schedule);
  };
}
