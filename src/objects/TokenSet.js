import { CELL, PLAYERS, UI_DEPTH } from '../config/constants.js';
import { IDENTITY_PALETTE } from '../config/palette.js';
import { gridToPixel } from '../board/geometry.js';
import { tokenKey } from '../game/tokenLayout.js';
import { addText } from '../ui/SpriteText.js';
import { Token } from './Token.js';

const NOTE_DEPTH = UI_DEPTH.effect - 1; // above every piece, below the effects
const NOTE_MS = 180;

// The tokens of the players in this game, with helpers to place them from a computed layout
// and to mark movable ones.
export class TokenSet {
  constructor(scene, animator, playerIds, palette = IDENTITY_PALETTE) {
    this.scene = scene;
    this.notes = [];
    this.tokens = {};
    for (const player of PLAYERS.filter((p) => playerIds.includes(p.id))) {
      this.tokens[player.id] = [0, 1, 2, 3].map((i) => new Token(scene, animator, palette.entry(player.id), i));
    }
  }

  // Moves every token to its slot in `slots` (Map from computeTokenSlots). `stacks` ([{ gx, gy, count }], from stackedCells) are the
  // cells with several tokens: once everything has settled, each gets a small bubble saying how many are there.
  settle(slots, animate = true, stacks = []) {
    this.hideStacks();
    const jobs = [];
    for (const [id, list] of Object.entries(this.tokens)) {
      list.forEach((token, i) => {
        const { gx, gy, scale } = slots.get(tokenKey(id, i));
        const { x, y } = gridToPixel(gx, gy);
        jobs.push(token.settle(x, y, scale, animate));
      });
    }
    return Promise.all(jobs).then(() => this.showStacks(stacks, animate));
  }

  hideStacks() {
    for (const note of this.notes) note.destroy();
    this.notes = [];
  }

  // A little speech bubble above each stacked cell: "3 tokens" (or 4), with a point down at the stack.
  showStacks(stacks, animate = true) {
    this.hideStacks();
    const { scene } = this;
    if (!scene?.add?.container) return;
    for (const { gx, gy, count } of stacks) {
      const { x, y } = gridToPixel(gx, gy);
      const w = CELL * 1.7;
      const h = CELL * 0.62;
      const bubble = scene.add.graphics();
      bubble.fillStyle(0x0b1b4a, 0.95).fillRoundedRect(-w / 2, -h, w, h, h / 2);
      bubble.lineStyle(3, 0xffd54f, 1).strokeRoundedRect(-w / 2, -h, w, h, h / 2);
      bubble.fillStyle(0x0b1b4a, 0.95).fillTriangle(-h * 0.22, -2, h * 0.22, -2, 0, h * 0.3);
      bubble.lineStyle(3, 0xffd54f, 1).strokePoints([{ x: -h * 0.22, y: -1 }, { x: 0, y: h * 0.3 }, { x: h * 0.22, y: -1 }]);
      const label = addText(scene, 0, -h / 2, `${count} tokens`, { fontSize: `${h * 0.5}px`, color: '#ffffff' }).setOrigin(0.5);
      const note = scene.add.container(x, y - CELL * 0.42, [bubble, label]).setDepth(NOTE_DEPTH);
      this.notes.push(note);
      if (animate && scene.tweens?.add) {
        note.setScale(0);
        scene.tweens.add({ targets: note, scale: 1, duration: NOTE_MS, ease: 'Back.easeOut' });
      }
    }
  }

  moveAlong(color, index, progressSteps) {
    this.hideStacks(); // the count would be wrong, and in the way, while a token moves
    return this.tokens[color][index].moveAlong(progressSteps);
  }

  get(color, index) {
    return this.tokens[color][index];
  }

  // Makes exactly the tokens in `indexes` of `color` clickable; everything else is inert.
  setMovable(color, indexes, { onPick, onHover }) {
    for (const list of Object.values(this.tokens)) list.forEach((t) => t.setMovable(false));
    for (const i of indexes) {
      this.tokens[color][i].setMovable(true, {
        onClick: onPick ? () => onPick(i) : undefined,
        onHover: onHover ? (on) => onHover(i, on) : undefined,
      });
    }
  }
}
