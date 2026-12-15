import Phaser from 'phaser';
import { SETTINGS_BOARD_IMAGE } from '../config/assets.js';
import { layout } from '../config/layout.js';
import { SETTING_ROWS } from '../config/settingsRows.js';
import { SETTINGS_BOARD, SETTINGS_BOARD_MADE_WIDTH } from '../config/settingsBoard.js';
import { settingsStore } from '../config/settingsStore.js';
import { cycleOption, stepOption } from '../game/settings.js';
import { Button } from '../objects/Button.js';
import { audio } from '../systems/audio.js';
import { fadeIn, goTo, slideIn } from '../systems/transitions.js';
import { addBackground } from '../ui/background.js';
import { addText } from '../ui/SpriteText.js';
import { UI } from '../ui/theme.js';

// How the controls drawn over the picture look (the picture's own ON / NORMAL buttons only show one state).
const LOOK = {
  on: { fill: 0x1fb300, edge: 0x7cef10, shine: 0x6ee802 },
  off: { fill: 0x5d6f94, edge: 0xb4c3e0, shine: 0x9fb0d0 },
  choice: { fill: 0x0a64f0, edge: 0x10d9fd, shine: 0x4aa3ff },
};
const NOTE_H = 36; // room for the "could not save" note between the picture and Back

// Game options. Each row changes on click and is saved immediately. The screen is a picture (img/UI boards) with the title and the three
// rows in it, and our own controls drawn over its buttons; without the picture, the rows are drawn and placed by layout.settings
// (one column in portrait, two in landscape).
export class SettingsScene extends Phaser.Scene {
  constructor() {
    super('SettingsScene');
  }

  create() {
    this.settings = settingsStore.load();
    this.controls = new Map();
    addBackground(this);
    fadeIn(this);

    if (this.textures?.exists?.(SETTINGS_BOARD_IMAGE)) this.buildPicture();
    else this.buildDrawn();

    this.input.keyboard?.on('keydown-ESC', () => goTo(this, 'MenuScene'));
    this.refresh();
  }

  // The picture, our controls over its three buttons, the note and Back, centred on the screen.
  buildPicture() {
    const s = layout.settings;
    const gap = 16;
    const k = Math.min((layout.width - 30) / SETTINGS_BOARD_MADE_WIDTH, (layout.height - 40 - gap - NOTE_H - s.footerH) / SETTINGS_BOARD.height);
    const width = SETTINGS_BOARD_MADE_WIDTH * k;
    const height = SETTINGS_BOARD.height * k;
    const top = (layout.height - (height + gap + NOTE_H + s.footerH)) / 2;
    const left = (layout.width - width) / 2;

    const first = this.children?.list.length;
    this.add.image(layout.width / 2, top, SETTINGS_BOARD_IMAGE).setOrigin(0.5, 0).setDisplaySize(width, height);
    for (const row of SETTING_ROWS) {
      const c = SETTINGS_BOARD.controls[row.id];
      const box = { x: left + c.x * k, y: top + c.y * k, w: c.w * k, h: c.h * k };
      this.controls.set(row.id, { row, ...this.buildControl(row, box) });
    }
    slideIn(this, this.children?.list.slice(first) ?? [], { dy: 40, duration: 320 });

    this.note = addText(this, layout.width / 2, top + height + gap + NOTE_H / 2, '', { fontSize: `${s.descFont}px`, color: UI.muted, align: 'center', wordWrap: { width: layout.width - 60 } }).setOrigin(0.5);
    this.addBack(top + height + gap + NOTE_H + s.footerH / 2);
  }

  // The control of a row over its button in the picture: a drawn pill that hides the one in the picture, its label, and tap areas.
  // Sound and Music switch on a tap; Difficulty has an arrow on each side, and a tap on the left half goes back, on the right half on.
  buildControl(row, { x, y, w, h }) {
    const pad = 6; // the pill is a little bigger than the picture's, so no edge of it shows
    const pill = this.add.graphics();
    const pillW = w + pad * 2;
    const pillH = h + pad * 2;
    const label = addText(this, x, y, '', { fontSize: `${Math.round(h * 0.5)}px`, color: '#ffffff' }).setOrigin(0.5);
    const arrows = this.add.graphics();
    const cycles = row.options.length > 2;
    const area = (cx, cw, direction) => {
      const glow = this.add.rectangle(cx, y, cw, h, 0xffffff, 0);
      const zone = this.add.rectangle(cx, y, cw, h, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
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
    return {
      draw: (value) => {
        const look = typeof value === 'boolean' ? (value ? LOOK.on : LOOK.off) : LOOK.choice;
        pill.clear();
        pill.fillStyle(look.fill, 1).fillRoundedRect(x - pillW / 2, y - pillH / 2, pillW, pillH, pillH / 2);
        pill.fillStyle(look.shine, 0.45).fillRoundedRect(x - pillW / 2 + 10, y - pillH / 2 + 5, pillW - 20, pillH * 0.34, pillH * 0.17);
        pill.lineStyle(4, look.edge, 1).strokeRoundedRect(x - pillW / 2, y - pillH / 2, pillW, pillH, pillH / 2);
        label.setText(row.format(value).toUpperCase());
        if (!cycles) return;
        const t = h * 0.17;
        arrows.clear().fillStyle(0xffffff, 1);
        const ax = w * 0.4;
        arrows.fillTriangle(x - ax - t, y, x - ax + t, y - t * 1.4, x - ax + t, y + t * 1.4);
        arrows.fillTriangle(x + ax + t, y, x + ax - t, y - t * 1.4, x + ax - t, y + t * 1.4);
      },
    };
  }

  // Applies a tap on a row: `direction` 1 for the next value, -1 for the one before.
  change(row, direction) {
    const next = stepOption(row.options, row.read(this.settings), direction);
    this.settings = row.write(this.settings, next);
    audio.configure(this.settings);
    this.persist();
    this.refresh();
  }

  addBack(y) {
    const s = layout.settings;
    new Button(this, layout.width / 2, y, { color: UI.info, label: 'Back', width: s.backW, height: s.footerH, fontSize: s.footerFont, onClick: () => goTo(this, 'MenuScene') });
  }

  // Without the picture: the title and one drawn panel for each row.
  buildDrawn() {
    const s = layout.settings;
    addText(this, layout.width / 2, s.titleY, 'Settings', { fontSize: `${s.titleFont}px`, color: '#ffffff' }).setOrigin(0.5);

    SETTING_ROWS.forEach((row, i) => {
      const from = this.children?.list.length;
      this.addRow(row, s.rowRect(i));
      slideIn(this, this.children?.list.slice(from) ?? [], { dx: layout.width * 0.5, dy: 0, delay: 80 + i * 90, duration: 340 });
    });

    this.note = addText(this, layout.width / 2, s.footerY - s.footerH / 2 - 14, '', { fontSize: `${s.descFont}px`, color: UI.muted, align: 'center', wordWrap: { width: layout.width - 60 } }).setOrigin(0.5);
    this.addBack(s.footerY);
  }

  addRow(row, rect) {
    const s = layout.settings;
    const panel = this.add.graphics();
    panel.fillStyle(UI.panel, 1).fillRoundedRect(rect.x, rect.y, rect.w, rect.h, 14);
    const cy = rect.y + rect.h / 2;
    const left = rect.x + 24;
    addText(this, left, s.showDesc ? cy - s.labelFont * 0.45 : cy, row.label, { fontSize: `${s.labelFont}px`, color: UI.text }).setOrigin(0, 0.5);
    if (s.showDesc) {
      addText(this, left, cy + s.descFont * 1.05, row.desc, { fontSize: `${s.descFont}px`, color: UI.muted }).setOrigin(0, 0.5);
    }

    const button = new Button(this, rect.x + rect.w - 24 - s.btnW / 2, cy, {
      label: '',
      color: UI.info,
      width: s.btnW,
      height: s.btnH,
      fontSize: s.btnFont,
      onClick: () => {
        this.settings = row.write(this.settings, cycleOption(row.options, row.read(this.settings)));
        audio.configure(this.settings);
        this.persist();
        this.refresh();
      },
    });
    this.controls.set(row.id, {
      row,
      draw: (value) => {
        button.setLabel(row.format(value));
        button.setColor(typeof value === 'boolean' ? (value ? UI.ok : UI.neutral) : UI.info);
      },
    });
  }

  persist() {
    const saved = settingsStore.save(this.settings);
    this.note.setText(saved ? '' : 'Could not save settings in this browser; they apply until you leave this screen.');
  }

  refresh() {
    for (const { row, draw } of this.controls.values()) draw(row.read(this.settings));
  }
}
