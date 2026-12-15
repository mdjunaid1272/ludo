import { SETTINGS_BOARD_IMAGE } from '../config/assets.js';
import { layout } from '../config/layout.js';
import { SETTING_ROWS } from '../config/settingsRows.js';
import { SETTINGS_BOARD, SETTINGS_BOARD_MADE_WIDTH } from '../config/settingsBoard.js';
import { settingsStore } from '../config/settingsStore.js';
import { stepOption } from '../game/settings.js';
import { Button } from '../objects/Button.js';
import { audio } from '../systems/audio.js';
import { popupIn, popupOut } from '../systems/transitions.js';
import { addText } from './SpriteText.js';
import { UI } from './theme.js';

const DEPTH = 1000;
const GAP = 16;
const NOTE_H = 36; // room for the "could not save" note between the picture and Back

// How the controls drawn over the picture look (the picture's own ON / NORMAL buttons only show one state).
const LOOK = {
  on: { fill: 0x1fb300, edge: 0x7cef10, shine: 0x6ee802 },
  off: { fill: 0x5d6f94, edge: 0xb4c3e0, shine: 0x9fb0d0 },
  choice: { fill: 0x0a64f0, edge: 0x10d9fd, shine: 0x4aa3ff },
};

// The Settings popup on the splash page: the picture (img/UI boards) with the title and the three rows in it, and our own controls drawn
// over its three buttons. Sound and Music switch on a tap; Difficulty has an arrow on each side, and a tap on the left half goes back a
// level, on the right half on. Every change is saved at once. Back and the Escape key close it; `onClose()` is called when it is closed.
export class SettingsDialog {
  constructor(scene, { onClose } = {}) {
    this.scene = scene;
    this.onClose = onClose;
    this.closed = false;
    this.settings = settingsStore.load();
    this.items = [];
    this.draws = [];

    const s = layout.setup;
    // Full-screen blocker, so nothing behind the popup can be tapped.
    this.add(scene.add.rectangle(layout.width / 2, layout.height / 2, layout.width, layout.height, 0x000000, 0.65).setInteractive());

    const k = Math.min((layout.width - 30) / SETTINGS_BOARD_MADE_WIDTH, (layout.height - 40 - GAP - NOTE_H - s.backH) / SETTINGS_BOARD.height);
    const width = SETTINGS_BOARD_MADE_WIDTH * k;
    const height = SETTINGS_BOARD.height * k;
    const top = (layout.height - (height + GAP + NOTE_H + s.backH)) / 2;
    const left = (layout.width - width) / 2;
    this.add(scene.add.image(layout.width / 2, top, SETTINGS_BOARD_IMAGE).setOrigin(0.5, 0).setDisplaySize(width, height));
    for (const row of SETTING_ROWS) {
      const c = SETTINGS_BOARD.controls[row.id];
      this.buildControl(row, { x: left + c.x * k, y: top + c.y * k, w: c.w * k, h: c.h * k });
    }
    this.note = this.add(addText(scene, layout.width / 2, top + height + GAP + NOTE_H / 2, '', { fontSize: `${Math.round(s.backFont * 0.7)}px`, color: UI.muted, align: 'center', wordWrap: { width: layout.width - 60 } }).setOrigin(0.5));
    this.add(new Button(scene, layout.width / 2, top + height + GAP + NOTE_H + s.backH / 2, { color: UI.neutral, label: 'Back', width: s.backW, height: s.backH, fontSize: s.backFont, onClick: () => this.close() }));

    this.escape = () => this.close();
    scene.input.keyboard?.on('keydown-ESC', this.escape);
    scene.events.once('shutdown', () => this.close({ instant: true }));
    this.refresh();
    popupIn(scene, this.items);
  }

  add(object) {
    object.setDepth(DEPTH + this.items.length);
    this.items.push(object);
    return object;
  }

  // The control of a row over its button in the picture: a drawn pill that hides the one in the picture, its label, and tap areas.
  buildControl(row, { x, y, w, h }) {
    const pad = 6; // the pill is a little bigger than the picture's, so no edge of it shows
    const pillW = w + pad * 2;
    const pillH = h + pad * 2;
    const { scene } = this;
    const pill = this.add(scene.add.graphics());
    const label = this.add(addText(scene, x, y, '', { fontSize: `${Math.round(h * 0.5)}px`, color: '#ffffff' }).setOrigin(0.5));
    const arrows = this.add(scene.add.graphics());
    const cycles = row.options.length > 2;
    const area = (cx, cw, direction) => {
      const glow = this.add(scene.add.rectangle(cx, y, cw, h, 0xffffff, 0));
      const zone = this.add(scene.add.rectangle(cx, y, cw, h, 0xffffff, 0.001).setInteractive({ useHandCursor: true }));
      zone.on('pointerover', () => glow.setFillStyle(0xffffff, 0.12));
      zone.on('pointerout', () => glow.setFillStyle(0xffffff, 0));
      zone.on('pointerdown', () => this.change(row, direction));
    };
    if (cycles) {
      area(x - w / 4, w / 2, -1);
      area(x + w / 4, w / 2, 1);
    } else {
      area(x, w, 1);
    }
    this.draws.push(() => {
      const value = row.read(this.settings);
      const look = typeof value === 'boolean' ? (value ? LOOK.on : LOOK.off) : LOOK.choice;
      pill.clear();
      pill.fillStyle(look.fill, 1).fillRoundedRect(x - pillW / 2, y - pillH / 2, pillW, pillH, pillH / 2);
      pill.fillStyle(look.shine, 0.45).fillRoundedRect(x - pillW / 2 + 10, y - pillH / 2 + 5, pillW - 20, pillH * 0.34, pillH * 0.17);
      pill.lineStyle(4, look.edge, 1).strokeRoundedRect(x - pillW / 2, y - pillH / 2, pillW, pillH, pillH / 2);
      label.setText(row.format(value).toUpperCase());
      if (!cycles) return;
      const t = h * 0.17;
      const ax = w * 0.4;
      arrows.clear().fillStyle(0xffffff, 1);
      arrows.fillTriangle(x - ax - t, y, x - ax + t, y - t * 1.4, x - ax + t, y + t * 1.4);
      arrows.fillTriangle(x + ax + t, y, x + ax - t, y - t * 1.4, x + ax - t, y + t * 1.4);
    });
  }

  // Applies a tap on a row: `direction` 1 for the next value, -1 for the one before.
  change(row, direction) {
    if (this.closed) return;
    this.settings = row.write(this.settings, stepOption(row.options, row.read(this.settings), direction));
    audio.configure(this.settings);
    const saved = settingsStore.save(this.settings);
    this.note.setText(saved ? '' : 'Could not save settings in this browser; they apply until you leave this screen.');
    this.refresh();
  }

  refresh() {
    for (const draw of this.draws) draw();
  }

  close({ instant = false } = {}) {
    if (this.closed) return;
    this.closed = true;
    this.scene.input.keyboard?.off('keydown-ESC', this.escape);
    popupOut(this.scene, this.items, { instant });
    this.items = [];
    this.onClose?.();
  }
}
