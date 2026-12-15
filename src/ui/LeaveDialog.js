import { LEAVE_BOARD_IMAGE } from '../config/assets.js';
import { layout } from '../config/layout.js';
import { LEAVE_BOARD, LEAVE_BOARD_MADE_WIDTH } from '../config/leaveBoard.js';
import { popupIn, popupOut } from '../systems/transitions.js';

const DEPTH = 1000;

// The "Leave game?" question: the picture (img/UI boards) with the title, the message and both buttons in it, and a tap area over each
// button. Keep playing, the Escape key and `close()` leave things as they are (`onKeep`); Leave calls `onLeave`. Same interface as Modal:
// `close()` removes it.
export class LeaveDialog {
  constructor(scene, { onKeep, onLeave }) {
    this.scene = scene;
    this.closed = false;
    this.items = [];
    const add = (object) => {
      object.setDepth(DEPTH + this.items.length);
      this.items.push(object);
      return object;
    };

    // Full-screen blocker, so nothing behind the question can be tapped.
    add(scene.add.rectangle(layout.width / 2, layout.height / 2, layout.width, layout.height, 0x000000, 0.65).setInteractive());
    const k = Math.min((layout.width - 30) / LEAVE_BOARD_MADE_WIDTH, (layout.height - 40) / LEAVE_BOARD.height);
    const width = LEAVE_BOARD_MADE_WIDTH * k;
    const height = LEAVE_BOARD.height * k;
    const left = (layout.width - width) / 2;
    const top = (layout.height - height) / 2;
    add(scene.add.image(layout.width / 2, top, LEAVE_BOARD_IMAGE).setOrigin(0.5, 0).setDisplaySize(width, height));

    const area = ({ x, y, w, h }, action) => {
      const cx = left + x * k;
      const cy = top + y * k;
      const glow = add(scene.add.rectangle(cx, cy, w * k, h * k, 0xffffff, 0));
      const zone = add(scene.add.rectangle(cx, cy, w * k, h * k, 0xffffff, 0.001).setInteractive({ useHandCursor: true }));
      zone.on('pointerover', () => glow.setFillStyle(0xffffff, 0.12));
      zone.on('pointerout', () => glow.setFillStyle(0xffffff, 0));
      zone.on('pointerdown', () => !this.closed && action());
    };
    area(LEAVE_BOARD.buttons.keep, () => onKeep());
    area(LEAVE_BOARD.buttons.leave, () => onLeave());

    this.escape = () => onKeep();
    scene.input.keyboard?.on('keydown-ESC', this.escape);
    popupIn(scene, this.items);
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.scene.input.keyboard?.off('keydown-ESC', this.escape);
    popupOut(this.scene, this.items);
    this.items = [];
  }
}
