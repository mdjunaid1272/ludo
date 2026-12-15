import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PICK_BOARD, PICK_BOARD_MADE_WIDTH } from '../src/config/pickBoard.js';
import { decodePng } from '../tools/png.mjs';

describe('the colour step board of Player vs Computer', () => {
  const picture = decodePng(fs.readFileSync(new URL(`../img/elements/${PICK_BOARD.name}`, import.meta.url)));
  const original = decodePng(fs.readFileSync(new URL(`../img/UI boards/${PICK_BOARD.source.split('/').pop()}`, import.meta.url)));

  it('is cut from inside the original and made at the size the game expects', () => {
    const { x, y, w, h } = PICK_BOARD.crop;
    expect(x + w).toBeLessThanOrEqual(original.width);
    expect(y + h).toBeLessThanOrEqual(original.height);
    expect(picture.width).toBe(PICK_BOARD_MADE_WIDTH);
    expect(picture.height).toBe(PICK_BOARD.height);
    expect(PICK_BOARD.bodyWidth).toBeLessThan(PICK_BOARD_MADE_WIDTH);
  });

  it('has an empty middle for the colour buttons, and the number\'s place inside the picture', () => {
    const { row, digit } = PICK_BOARD;
    expect(row.x - row.w / 2).toBeGreaterThan(0);
    expect(row.x + row.w / 2).toBeLessThan(picture.width);
    expect(digit.y).toBeLessThan(row.y);
    expect(digit.x).toBeGreaterThan(0);
    // the middle of the row is plain board: blue, no text or pieces
    for (const dx of [-0.45, -0.2, 0, 0.2, 0.45]) {
      const i = (Math.round(row.y) * picture.width + Math.round(row.x + dx * row.w)) * 4;
      const [r, b] = [picture.pixels[i], picture.pixels[i + 2]];
      expect(b, `blue at ${dx}`).toBeGreaterThan(150);
      expect(r, `not light at ${dx}`).toBeLessThan(60);
    }
  });

  it('has no digit left where the artwork wrote "2" (that part of the line is blue, with no white)', () => {
    const { x, y } = PICK_BOARD.crop;
    const { digitBox: d } = PICK_BOARD;
    const scale = PICK_BOARD_MADE_WIDTH / PICK_BOARD.crop.w;
    for (let oy = d.y0 + 4; oy <= d.y1 - 4; oy += 4) {
      for (let ox = d.x0 + 4; ox <= d.x1 - 4; ox += 4) {
        const i = (Math.round((oy - y) * scale) * picture.width + Math.round((ox - x) * scale)) * 4;
        expect(picture.pixels[i], `${ox},${oy}`).toBeLessThan(120); // the digit was white
      }
    }
  });
});
