import Phaser from 'phaser';
import { applyViewport, layout } from './config/layout.js';
import { createGameConfig } from './config/gameConfig.js';
import { settingsStore } from './config/settingsStore.js';
import { onlineSession } from './online/session.js';
import { audio } from './systems/audio.js';
import { chooseRenderScale } from './systems/sharpness.js';
import { watchViewport } from './systems/ViewportWatcher.js';
import { readGameArea } from './systems/viewport.js';

// Lay out for the screen we are on before creating the game, then keep it in step on resize/rotate.
const area = readGameArea();
applyViewport(area.w, area.h, area.allowLandscape);
chooseRenderScale(area.w, area.h);
const game = new Phaser.Game(createGameConfig());
watchViewport(game, { getSize: readGameArea });

// Sound and music. Browsers allow them only after a tap or key press, and they stop while the page is in the background.
audio.configure(settingsStore.load());
for (const type of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(type, () => audio.unlock(), { capture: true });
document.addEventListener('visibilitychange', () => (document.hidden ? audio.suspend() : audio.unlock()));

// Development only: lets browser tests read the layout and inspect scenes. Removed from production builds.
if (import.meta.env.DEV) {
  window.__ludoLayout = layout;
  window.__ludoGame = game;
  window.__ludoSession = onlineSession;
}

