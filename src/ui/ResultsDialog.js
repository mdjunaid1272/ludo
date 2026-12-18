import { RESULTS_BUTTON_IMAGES, RESULTS_FRAME_IMAGES, RESULTS_ROW_IMAGES } from '../config/assets.js';
import { AVATAR_ACTIVE_SCALE, layout, resultsLayout } from '../config/layout.js';
import { resultsGeometry } from '../config/resultsBoard.js';
import { Avatar } from '../objects/Avatar.js';
import { Button } from '../objects/Button.js';
import { audio } from '../systems/audio.js';
import { medalColor, ordinal } from './ranking.js';
import { addText } from './SpriteText.js';
import { popupIn, popupOut } from '../systems/transitions.js';
import { UI } from './theme.js';

const DEPTH = 1000;
const YOU = ' (you)';
// the buttons that are whole pictures; any other label is written on the blank green button
const PICTURE_LABELS = { 'play again': RESULTS_BUTTON_IMAGES.again, home: RESULTS_BUTTON_IMAGES.home };

// The final results, when every position is decided: one row per player in finishing order with the medal, the avatar and
// the name, then the buttons (Play again / Home, or Rematch / Home online). It is built from the Final Result pictures (img/UI boards);
// without them (or for another number of players) a plain panel is drawn instead.
//   rows:    [{ name, avatarKey, color, position }] in finishing order
//   buttons: [{ label, color, onClick, enabled }]
export class ResultsDialog {
  constructor(scene, { rows, buttons }) {
    this.scene = scene;
    this.closed = false;
    this.items = [];
    this.add(scene.add.rectangle(layout.width / 2, layout.height / 2, layout.width, layout.height, 0x000000, 0.7).setInteractive());
    if (scene.textures?.exists?.(RESULTS_FRAME_IMAGES[rows.length])) this.showPictures(rows, buttons);
    else this.drawPanel(rows, buttons);
    popupIn(scene, this.items);
    scene.events.once('shutdown', () => this.close({ instant: true }));
  }

  showPictures(rows, buttons) {
    const { scene } = this;
    const g = resultsGeometry(rows.length);
    const k = Math.min((layout.width - 12) / g.width, (layout.height - 16) / g.height);
    const left = (layout.width - g.width * k) / 2;
    const top = (layout.height - g.height * k) / 2;
    const X = (x) => left + x * k;
    const Y = (y) => top + y * k;
    const picture = (x, y, key, w, h) => {
      const image = this.add(scene.add.image(x, y, key));
      if (w) image.setDisplaySize(w, h);
      else image.setScale(k);
      return image;
    };
    const write = (x, y, text, size, color, originX = 0.5) =>
      this.add(addText(scene, x, y, text, { fontSize: `${size * k}px`, color }).setOrigin(originX, 0.5));
    const fit = (maxWidth, ...texts) => {
      const width = texts.reduce((sum, t) => sum + t.width, 0); // a text's width already includes its scale
      const s = Math.min(1, (maxWidth * k) / width);
      if (s < 1) texts.forEach((t) => t.setScale(t.scaleX * s));
    };
    picture(layout.width / 2, layout.height / 2, RESULTS_FRAME_IMAGES[rows.length], g.width * k, g.height * k);

    rows.forEach((row, i) => {
      const y = g.rowY(i);
      picture(X(g.centreX), Y(y), RESULTS_ROW_IMAGES[row.position - 1]);
      // the pictures of 1st and 2nd have their number; the others get it written on the blank coin
      if (row.position > 2) write(X(g.medal.x), Y(y + g.medal.y), String(row.position), g.medal.size, '#ffffff');
      if (row.avatarKey && scene.textures.exists(row.avatarKey)) {
        const size = (g.avatar.size * k) / AVATAR_ACTIVE_SCALE - 6;
        this.add(new Avatar(scene, X(g.avatar.x), Y(y + g.avatar.y), { textureKey: row.avatarKey, size, color: row.color }).setTurn(true));
      }
      const [before, after] = row.name.split(YOU);
      const name = write(X(g.name.x), Y(y + g.name.y), before, g.name.size, '#ffffff', 0);
      if (after === undefined) fit(g.name.maxWidth, name);
      else {
        const you = write(0, Y(y + g.name.y), `${YOU}${after}`.trim(), g.name.size, '#ffe23a', 0);
        const space = g.name.size * 0.6; // the font gives a leading space no width
        fit(g.name.maxWidth - space, name, you);
        you.setX(name.x + name.width + space * k * name.scaleX);
      }
      write(X(g.place.x), Y(y + g.place.y), ordinal(row.position), g.place.size, '#ffe66a', 0);
    });

    buttons.forEach((b, i) => {
      const own = PICTURE_LABELS[b.label.toLowerCase()];
      const spot = own === RESULTS_BUTTON_IMAGES.home ? g.buttons.home : g.buttons.again;
      const x = X(buttons.length === 1 ? g.centreX : (i === 0 ? g.buttons.again : g.buttons.home).x);
      const y = Y(g.buttonY);
      const image = picture(x, y, own ?? RESULTS_BUTTON_IMAGES.blank, spot.w * k, spot.h * k);
      const label = own ? null : write(x + g.blankLabel.x * k, y, b.label, g.blankLabel.size, '#ffffff');
      if (label) fit(g.blankLabel.maxWidth, label);
      if (b.enabled === false) {
        image.setTint(0x8a8a8a);
        label?.setAlpha(0.7);
        return;
      }
      image.setInteractive({ useHandCursor: true });
      image.on('pointerover', () => image.setTint(0xe8e8e8));
      image.on('pointerout', () => image.clearTint());
      image.on('pointerdown', () => {
        if (this.closed) return;
        audio.play('click');
        b.onClick?.();
      });
    });
  }

  drawPanel(rows, buttons) {
    const { scene } = this;
    const r = resultsLayout(layout, rows.length);
    const panel = scene.add.graphics();
    panel.fillStyle(UI.panel, 1).fillRoundedRect(r.cx - r.w / 2, r.top, r.w, r.h, 24);
    panel.lineStyle(3, UI.border, 1).strokeRoundedRect(r.cx - r.w / 2, r.top, r.w, r.h, 24);
    this.add(panel);
    this.add(addText(scene, r.cx, r.titleY, 'Final results', { fontSize: `${r.titleFont}px`, color: '#ffffff' }).setOrigin(0.5));

    const left = r.cx - r.inner / 2;
    rows.forEach((row, i) => {
      const y = r.rowY(i);
      const medal = medalColor(row.position);
      const bg = scene.add.graphics();
      bg.fillStyle(row.position === 1 ? 0x3a3420 : UI.panelLight, 1).fillRoundedRect(left, y - r.rowH / 2, r.inner, r.rowH, 14);
      bg.lineStyle(row.position === 1 ? 3 : 2, row.position === 1 ? medal : UI.border, 1).strokeRoundedRect(left, y - r.rowH / 2, r.inner, r.rowH, 14);
      this.add(bg);
      this.add(scene.add.circle(left + 12 + r.badge / 2, y, r.badge / 2, medal).setStrokeStyle(2, 0x1b1f2a));
      this.add(addText(scene, left + 12 + r.badge / 2, y, String(row.position), { fontSize: `${r.badge * 0.6}px`, color: '#ffffff' }).setOrigin(0.5));
      if (row.avatarKey && scene.textures.exists(row.avatarKey)) this.add(new Avatar(scene, left + 12 + r.badge + 12 + r.avatar / 2, y, { textureKey: row.avatarKey, size: r.avatar - 8, color: row.color }).setTurn(true));
      this.add(addText(scene, r.nameX, y - r.nameFont * 0.4, row.name, { fontSize: `${r.nameFont}px`, color: '#ffffff' }).setOrigin(0, 0.5));
      this.add(addText(scene, r.nameX, y + r.nameFont * 0.75, ordinal(row.position), { fontSize: `${Math.max(r.nameFont * 0.7, 10)}px`, color: `#${medal.toString(16).padStart(6, '0')}` }).setOrigin(0, 0.5));
    });

    const half = r.footW / 2 + r.footGap / 2;
    buttons.forEach((b, i) => {
      const x = buttons.length === 1 ? r.cx : r.cx + (i === 0 ? -half : half);
      this.add(new Button(scene, x, r.footY, { label: b.label, color: b.color, width: r.footW, height: r.footH, fontSize: r.footFont, onClick: () => b.onClick?.() }).setEnabled(b.enabled !== false));
    });
  }

  add(object) {
    object.setDepth(DEPTH + this.items.length);
    this.items.push(object);
    return object;
  }

  close({ instant = false } = {}) {
    if (this.closed) return;
    this.closed = true;
    popupOut(this.scene, this.items, { instant });
    this.items = [];
  }
}
