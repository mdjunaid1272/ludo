import { CELL, PLAYERS, UI_DEPTH } from '../config/constants.js';
import { layout } from '../config/layout.js';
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
    this.palette = palette;
    this.notes = [];
    this.tokens = {};
    for (const player of PLAYERS.filter((p) => playerIds.includes(p.id))) {
      this.tokens[player.id] = [0, 1, 2, 3].map((i) => new Token(scene, animator, palette.entry(player.id), i));
    }
  }

  // Moves every token to its slot in `slots` (Map from computeTokenSlots). `stacks` (from stackBadges) are the counts for
  // the cells with several tokens: once everything has settled they are drawn on the pieces.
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

  // Where cells hold several tokens, a small badge in each colour's own colour sits on that colour's piece, saying how many pieces of that
  // colour are in the cell.
  showStacks(stacks, animate = true) {
    this.hideStacks();
    const { scene } = this;
    if (!scene?.add?.container) return;
    const size = CELL * 0.42;
    for (const { colour, count, gx, gy, scale } of stacks) {
      const { x, y } = gridToPixel(gx, gy);
      const fill = this.palette.entry(colour)?.color ?? 0x444444;
      const badge = scene.add.graphics();
      badge.fillStyle(fill, 1).fillRoundedRect(-size / 2, -size / 2, size, size, size * 0.28);
      badge.lineStyle(2, 0xffffff, 1).strokeRoundedRect(-size / 2, -size / 2, size, size, size * 0.28);
      const label = addText(scene, 0, 0, String(count), { fontSize: `${size * 0.8}px`, color: '#ffffff' }).setOrigin(0.5);
      // at the top left of the piece's head (the piece is drawn about 0.77 of a cell above its middle, a little narrower than a cell)
      const left = Math.max(size / 2 + 1, Math.min(layout.width - size / 2 - 1, x - CELL * 0.3 * scale)); // never off the screen
      const note = scene.add.container(left, y - CELL * 0.7 * scale, [badge, label]).setDepth(NOTE_DEPTH);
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
