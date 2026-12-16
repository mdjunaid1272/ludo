import { CHAT_BOARD_IMAGE } from '../config/assets.js';
import { CHAT_BOARD, CHAT_BOARD_MADE_WIDTH } from '../config/chatBoard.js';
import { layout, reactionPanelLayout } from '../config/layout.js';
import { Button } from '../objects/Button.js';
import { REACTIONS } from '../online/reactions.js';
import { audio } from '../systems/audio.js';
import { popupIn, popupOut } from '../systems/transitions.js';
import { EMOJI_FONT } from './emojiFont.js';
import { addText } from './SpriteText.js';
import { UI } from './theme.js';

const DEPTH = 950;

// The panel opened by the Chat button in an online game: Quick chat (4 messages), Reactions (Laugh, Celebrate) and Emojis
// (5), as the picture of img/UI boards (or, without it, as drawn buttons). Tapping one sends it and closes the panel; tapping outside, Escape or the Chat button again closes it, and so does the picture's X. A group still
// cooling down (see reactions.js) is shown greyed out.
//   onPick(reaction)       a reaction from REACTIONS was chosen
//   cooldownLeft(kind)     milliseconds until a reaction of that kind may be sent again (0 = now)
//   onClose()              the panel went away
export class ReactionPanel {
  constructor(scene, { onPick, cooldownLeft = () => 0, onClose }) {
    this.scene = scene;
    this.onPick = onPick;
    this.onClose = onClose;
    this.closed = false;
    this.items = [];

    // A see-through blocker: a tap anywhere outside the panel closes it (and does not reach the board).
    this.add(scene.add.rectangle(layout.width / 2, layout.height / 2, layout.width, layout.height, 0x000000, 0.35).setInteractive()).on('pointerdown', () => this.close());
    if (scene.textures?.exists?.(CHAT_BOARD_IMAGE)) {
      this.drawPicture(cooldownLeft);
      popupIn(scene, this.items);
    } else {
      this.drawPlain(cooldownLeft);
    }
    this.escape = () => this.close();
    scene.input.keyboard?.on('keydown-ESC', this.escape);
    scene.events.once('shutdown', () => this.close({ instant: true }));
  }

  // The board picture, with a tap area over its X and over each thing that can be sent.
  drawPicture(cooldownLeft) {
    const { scene } = this;
    const k = Math.min((layout.width - 20) / CHAT_BOARD_MADE_WIDTH, (layout.height - 40) / CHAT_BOARD.height);
    const width = CHAT_BOARD_MADE_WIDTH * k;
    const height = CHAT_BOARD.height * k;
    const left = (layout.width - width) / 2;
    const top = (layout.height - height) / 2;
    this.add(scene.add.image(layout.width / 2, top, CHAT_BOARD_IMAGE).setOrigin(0.5, 0).setDisplaySize(width, height));
    // The board itself swallows taps between its buttons (so they do not count as "outside").
    this.add(scene.add.rectangle(layout.width / 2, top + height / 2, width, height, 0x000000, 0).setInteractive());

    const area = ({ x, y, w, h }, enabled, action) => {
      const cx = left + x * k;
      const cy = top + y * k;
      const shade = this.add(scene.add.graphics());
      const paint = (color, alpha) => shade.clear().fillStyle(color, alpha).fillRoundedRect(cx - (w * k) / 2, cy - (h * k) / 2, w * k, h * k, 30 * k);
      if (!enabled) paint(0x000000, 0.55); // cooling down
      const zone = this.add(scene.add.rectangle(cx, cy, w * k, h * k, 0xffffff, 0.001).setInteractive({ useHandCursor: enabled }));
      if (!enabled) return;
      zone.on('pointerover', () => paint(0xffffff, 0.14));
      zone.on('pointerout', () => shade.clear());
      zone.on('pointerdown', () => {
        audio.play('click');
        action();
      });
    };
    area(CHAT_BOARD.close, true, () => this.close());
    for (const r of REACTIONS) area(CHAT_BOARD.buttons[r.id], cooldownLeft(r.kind) <= 0, () => this.pick(r));
  }

  drawPlain(cooldownLeft) {
    const { scene } = this;
    const p = reactionPanelLayout(layout);
    const panel = scene.add.graphics();
    panel.fillStyle(UI.panel, 0.98).fillRoundedRect(p.cx - p.w / 2, p.top, p.w, p.h, 22);
    panel.lineStyle(3, UI.border, 1).strokeRoundedRect(p.cx - p.w / 2, p.top, p.w, p.h, 22);
    // The panel itself swallows taps between its buttons (so they do not count as "outside").
    this.add(panel);
    this.add(scene.add.rectangle(p.cx, p.top + p.h / 2, p.w, p.h, 0x000000, 0).setInteractive());
    ['Quick chat', 'Reactions', 'Emojis'].forEach((title, i) => this.add(addText(scene, p.left, p.titleYs[i], title, { fontSize: `${p.titleFont}px`, color: UI.muted }).setOrigin(0, 0.5)));

    const button = (r, at, w, h, label) => {
      const b = new Button(scene, at.x, at.y, { label, color: r.kind === 'chat' ? UI.info : r.kind === 'reaction' ? 0x8e44ad : UI.panelLight, width: w, height: h, fontSize: p.btnFont, onClick: () => this.pick(r) });
      b.setEnabled(cooldownLeft(r.kind) <= 0);
      return this.add(b);
    };
    REACTIONS.filter((r) => r.kind === 'chat').forEach((r, i) => button(r, p.chatAt(i), p.colW, p.btnH, r.text));
    REACTIONS.filter((r) => r.kind === 'reaction').forEach((r, i) => button(r, p.reactAt(i), p.colW, p.btnH, r.id === 'laugh' ? 'Laugh' : 'Celebrate'));
    REACTIONS.filter((r) => r.kind === 'emoji').forEach((r, i) => {
      const at = p.emojiAt(i);
      const b = button(r, at, p.emojiW, p.emojiH, '');
      // The picture font has no emojis: they are drawn with the system's emoji font, inside the button so they press with it.
      b.add(scene.add.text(0, 0, r.emoji, { fontFamily: EMOJI_FONT, fontSize: `${Math.round(p.emojiFont)}px` }).setOrigin(0.5));
    });

    // Opening: a quick pop, not a slide, so it feels instant.
    for (const item of this.items.slice(1)) {
      item.setAlpha(0);
      scene.tweens.add({ targets: item, alpha: 1, duration: 120 });
    }
  }

  add(object) {
    object.setDepth(DEPTH + this.items.length);
    this.items.push(object);
    return object;
  }

  pick(reaction) {
    if (this.closed) return;
    this.close();
    this.onPick(reaction);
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
