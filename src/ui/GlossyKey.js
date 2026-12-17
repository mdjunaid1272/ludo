import { audio } from '../systems/audio.js';
import { addText } from './SpriteText.js';

const GOLD = 0xffcf33;
const RIM_DARK = 0x6b3200;

// A shiny gold-rimmed key, drawn to go with the picture boards. It is a container, so the whole key sinks when pressed.
export function glossyKey(scene, { x, y, w, h, label, color, fontSize, onClick }) {
  const bg = scene.add.graphics();
  const text = addText(scene, 0, -h * 0.02, label, { fontSize: `${fontSize}px`, color: '#ffffff' }).setOrigin(0.5);
  const key = scene.add.container(x, y, [bg, text]);
  const rim = Math.max(3, h * 0.06);
  const radius = h * 0.24;
  const round = (dx, dy, width, height, r) => bg.fillRoundedRect(-width / 2 + dx, -height / 2 + dy, width, height, Math.max(2, Math.min(r, height / 2)));
  const draw = (enabled) => {
    bg.clear();
    bg.fillStyle(0x000000, 0.35);
    round(0, rim * 1.3, w, h, radius);
    bg.fillStyle(RIM_DARK, 1);
    round(0, 0, w, h, radius);
    bg.fillStyle(enabled ? GOLD : 0xb9b2a0, 1);
    round(0, -1, w - 4, h - 4, radius - 2);
    bg.fillStyle(enabled ? color : 0x6f6a86, 1);
    round(0, 0, w - rim * 2, h - rim * 2, radius - rim);
    bg.fillStyle(0xffffff, enabled ? 0.2 : 0.1); // the shine on the upper half
    round(0, -h * 0.19, w - rim * 3.2, h * 0.34, radius - rim * 1.6);
    bg.fillStyle(0xffffff, 0.75).fillEllipse(-w / 2 + rim * 2 + h * 0.1, -h / 2 + rim * 2, h * 0.17, h * 0.085);
  };
  key.setEnabled = (enabled) => {
    key.enabled = enabled;
    draw(enabled);
    text.setAlpha(enabled ? 1 : 0.6);
    return key;
  };
  key.setSize(w, h);
  key.setInteractive({ useHandCursor: true });
  key.on('pointerdown', () => {
    if (!key.enabled) return;
    audio.play('click');
    scene.tweens.add({ targets: key, scale: 0.93, duration: 60, yoyo: true });
    onClick?.();
  });
  return key.setEnabled(true);
}
