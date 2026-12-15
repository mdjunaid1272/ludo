import { PROFILE_BOARD_IMAGE } from '../config/assets.js';
import { layout } from '../config/layout.js';
import { PROFILE_BOARD, PROFILE_BOARD_MADE_WIDTH } from '../config/profileBoard.js';
import { NAME_MAX, validateName } from '../game/playerName.js';
import { avatarForName } from './profileAvatar.js';
import { addText } from './SpriteText.js';
import { popupIn, popupOut } from '../systems/transitions.js';

const DEPTH = 1000;
const PURPLE = 0x8c02f8; // the colour of the picture's round window, behind the avatar

// The "Your profile" popup: the picture (img/UI boards) with the title, the name pill, the field and the Cancel and Save buttons in it, and
// on it the player's avatar (seen through the round window of the picture), their current name, a character counter, and a message when the
// name is not allowed. The field is a real text box laid over the picture, so phones bring up their keyboard and people can paste; Cancel and
// Save have tap areas over the picture's buttons, and Save is dimmed for a name that is not allowed.
//   `name`      the current name
//   `onSave(name)` called with the cleaned, valid name when Save is pressed
//   `onCancel()`  when the popup is dismissed without saving (Cancel, Escape)
export class ProfileDialog {
  constructor(scene, { name, onSave, onCancel }) {
    this.scene = scene;
    this.name = name;
    this.onSave = onSave;
    this.onCancel = onCancel;
    this.closed = false;
    this.items = [];

    const b = PROFILE_BOARD;
    const k = Math.min((layout.width - 30) / PROFILE_BOARD_MADE_WIDTH, (layout.height - 40) / b.height);
    const left = (layout.width - PROFILE_BOARD_MADE_WIDTH * k) / 2;
    const top = (layout.height - b.height * k) / 2;
    this.geom = { k, left, top };
    const X = (x) => left + x * k;
    const Y = (y) => top + y * k;

    this.add(scene.add.rectangle(layout.width / 2, layout.height / 2, layout.width, layout.height, 0x000000, 0.65).setInteractive()); // blocks what is behind
    // The avatar goes behind the picture, whose round window is see-through: a purple disc under it, then the avatar a little bigger than the window.
    this.add(scene.add.circle(X(b.avatar.x), Y(b.avatar.y), b.avatar.r * k * 1.04, PURPLE));
    const key = avatarForName(name);
    if (key && scene.textures.exists(key)) {
      const picture = scene.add.image(X(b.avatar.x), Y(b.avatar.y), key);
      picture.setScale((b.avatar.r * 2 * k * 1.06) / Math.min(picture.width, picture.height));
      this.add(picture);
    }
    this.add(scene.add.image(layout.width / 2, top, PROFILE_BOARD_IMAGE).setOrigin(0.5, 0).setDisplaySize(PROFILE_BOARD_MADE_WIDTH * k, b.height * k));

    const t = b.nameText;
    const label = this.add(addText(scene, X(t.x), Y(t.y), name, { fontSize: `${t.h * k}px`, color: '#ffd54f' }).setOrigin(0.5));
    if (label.width > t.maxW * k) label.setScale((t.maxW * k) / label.width); // a long name shrinks to fit the pill
    this.counter = this.add(addText(scene, X(b.counter.x), Y(b.counter.y), '', { fontSize: `${28 * k * 1.2}px`, color: '#ffffff' }).setOrigin(1, 0.5));
    this.message = this.add(addText(scene, X(b.note.x), Y(b.note.y), '', { fontSize: `${26 * k * 1.2}px`, color: '#ef9a9a' }).setOrigin(0, 0.5));

    // Cancel and Save: tap areas over the picture's buttons. Save is dimmed (and does nothing) while the name is not allowed.
    this.dim = this.add(scene.add.graphics());
    this.area(b.buttons.cancel, () => this.cancel());
    this.area(b.buttons.save, () => this.trySave());

    this.escape = () => this.cancel();
    scene.input.keyboard?.on('keydown-ESC', this.escape);
    scene.events.once('shutdown', () => this.close({ instant: true }));
    this.buildInput();
    this.refresh();
    popupIn(scene, this.items);
  }

  add(object) {
    object.setDepth(DEPTH + this.items.length);
    this.items.push(object);
    return object;
  }

  area({ x, y, w, h }, action) {
    const { k, left, top } = this.geom;
    const cx = left + x * k;
    const cy = top + y * k;
    const glow = this.add(this.scene.add.rectangle(cx, cy, w * k, h * k, 0xffffff, 0));
    const zone = this.add(this.scene.add.rectangle(cx, cy, w * k, h * k, 0xffffff, 0.001).setInteractive({ useHandCursor: true }));
    zone.on('pointerover', () => glow.setFillStyle(0xffffff, 0.12));
    zone.on('pointerout', () => glow.setFillStyle(0xffffff, 0));
    zone.on('pointerdown', () => action());
  }

  // The text box, placed over the picture's field. The page's coordinates are the canvas's scaled by (shown width / layout width).
  buildInput() {
    const doc = globalThis.document;
    if (!doc) return;
    const input = doc.createElement('input');
    input.type = 'text';
    input.value = this.name;
    input.maxLength = NAME_MAX * 2; // typing more is allowed so the message can explain; the counter turns red
    input.autocomplete = 'off';
    input.autocapitalize = 'off';
    input.spellcheck = false;
    input.setAttribute('aria-label', 'Your name');
    input.setAttribute('enterkeyhint', 'done');
    input.id = 'ludo-name-input';
    Object.assign(input.style, {
      position: 'fixed', boxSizing: 'border-box', margin: '0', padding: '0 4px', border: '0', outline: 'none', background: 'transparent',
      color: '#ffffff', fontFamily: 'Arial, sans-serif', fontWeight: '700', zIndex: '10',
    });
    input.addEventListener('input', () => this.refresh());
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); this.trySave(); }
      if (e.key === 'Escape') { e.preventDefault(); this.cancel(); }
      e.stopPropagation(); // typing must not reach the game's own key handlers
    });
    doc.body.appendChild(input);
    this.input = input;
    this.place();
    this.onResize = () => this.place();
    globalThis.addEventListener?.('resize', this.onResize);
    input.focus({ preventScroll: true });
    input.select();
  }

  place() {
    const canvas = this.scene.sys.game.canvas;
    const rect = canvas?.getBoundingClientRect?.();
    if (!rect || !this.input) return;
    const f = PROFILE_BOARD.field;
    const { k, left, top } = this.geom;
    const scale = rect.width / layout.width; // page pixels per game pixel
    Object.assign(this.input.style, {
      left: `${rect.left + (left + (f.x - f.w / 2) * k) * scale}px`,
      top: `${rect.top + (top + (f.y - f.h / 2) * k) * scale}px`,
      width: `${f.w * k * scale}px`,
      height: `${f.h * k * scale}px`,
      fontSize: `${f.h * 0.5 * k * scale}px`,
    });
  }

  typed() {
    return this.input ? this.input.value : this.name;
  }

  // Shows the character counter and, when the name is not allowed, why; Save only works for a valid name.
  refresh() {
    const text = this.typed();
    const result = validateName(text);
    const length = text.trim().length;
    this.counter.setText(`${length}/${NAME_MAX}`);
    this.counter.setColor(length > NAME_MAX ? '#ef9a9a' : '#ffffff');
    this.message.setText(result.ok ? '' : result.error).setScale(1);
    const maxW = PROFILE_BOARD.noteMaxW * this.geom.k; // one line only: a long reason shrinks to fit between the field and the buttons
    if (this.message.width > maxW) this.message.setScale(maxW / this.message.width);
    this.valid = result.ok;
    const s = PROFILE_BOARD.saveShape;
    const { k, left, top } = this.geom;
    this.dim.clear();
    if (!result.ok) this.dim.fillStyle(0x0a1a40, 0.6).fillRoundedRect(left + (s.x - s.w / 2) * k, top + (s.y - s.h / 2) * k, s.w * k, s.h * k, (s.h / 2) * k);
  }

  trySave() {
    if (this.closed) return;
    const result = validateName(this.typed());
    if (!result.ok) {
      this.refresh(); // shows the reason; nothing is saved
      return;
    }
    this.close();
    this.onSave(result.name);
  }

  cancel() {
    if (this.closed) return;
    this.close();
    this.onCancel?.();
  }

  close({ instant = false } = {}) {
    if (this.closed) return;
    this.closed = true;
    this.scene.input.keyboard?.off('keydown-ESC', this.escape);
    globalThis.removeEventListener?.('resize', this.onResize);
    this.input?.remove();
    this.input = null;
    popupOut(this.scene, this.items, { instant });
    this.items = [];
  }
}
