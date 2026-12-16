import Phaser from 'phaser';
import { COLORS } from './constants.js';
import { canvasSize } from '../systems/sharpness.js';
import { BootScene } from '../scenes/BootScene.js';
import { MenuScene } from '../scenes/MenuScene.js';
import { GameScene } from '../scenes/GameScene.js';
import { OnlineScene } from '../scenes/OnlineScene.js';

// Built after the layout has been computed for the current screen (see main.js).
export const createGameConfig = () => ({
  type: Phaser.AUTO,
  parent: 'game',
  ...canvasSize(), // the layout's size times the render scale (see systems/sharpness.js)
  backgroundColor: COLORS.background,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, MenuScene, OnlineScene, GameScene],
});
