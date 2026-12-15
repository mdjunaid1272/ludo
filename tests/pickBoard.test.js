import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PICK_BOARDS, PICK_BOARD_MADE_WIDTH } from '../src/config/pickBoard.js';
import { decodePng } from '../tools/png.mjs';

describe('the colour step boards', () => {
  it('exist for Player vs Computer and Local Multiplayer (Play Online has no board)', () => {
    expect(Object.keys(PICK_BOARDS)).toEqual(['computer', 'local']);
  });

  for (const [mode, board] of Object.entries(PICK_BOARDS)) {
    describe(mode, () => {
      const picture = decodePng(fs.readFileSync(new URL(`../img/elements/${board.name}`, import.meta.url)));
      const original = decodePng(fs.readFileSync(new URL(`../img/UI boards/${board.source.split('/').pop()}`, import.meta.url)));

      it('is cut from inside the original and made at the size the game expects', () => {
        const { x, y, w, h } = board.crop;
        expect(x + w).toBeLessThanOrEqual(original.width);
        expect(y + h).toBeLessThanOrEqual(original.height);
        expect(picture.width).toBe(PICK_BOARD_MADE_WIDTH);
        expect(picture.height).toBe(board.height);
        expect(board.bodyWidth).toBeLessThan(PICK_BOARD_MADE_WIDTH);
      });

      it('has an empty middle for the colour buttons and the status line', () => {
        const { row, status } = board;
        expect(row.x - row.w / 2).toBeGreaterThan(0);
        expect(row.x + row.w / 2).toBeLessThan(picture.width);
        expect(status.y).toBeGreaterThan(row.y);
        expect(status.y).toBeLessThan(picture.height);
        // plain board there: blue, no text or pieces
        const plain = (x, y, what) => {
          const i = (Math.round(y) * picture.width + Math.round(x)) * 4;
          expect(picture.pixels[i + 2], `blue ${what}`).toBeGreaterThan(150);
          expect(picture.pixels[i], `not light ${what}`).toBeLessThan(60);
        };
        for (const dx of [-0.45, -0.2, 0, 0.2, 0.45]) plain(row.x + dx * row.w, row.y, `in the row at ${dx}`);
        plain(status.x, status.y, 'where the status line goes');
      });

      if (board.digitBox) {
        it('has no digit left where the artwork wrote "2" (that part of the line is blue, with no white)', () => {
          const { x, y } = board.crop;
          const { digitBox: d, digit } = board;
          const scale = PICK_BOARD_MADE_WIDTH / board.crop.w;
          expect(digit.y).toBeLessThan(board.row.y);
          for (let oy = d.y0 + 4; oy <= d.y1 - 4; oy += 4) {
            for (let ox = d.x0 + 4; ox <= d.x1 - 4; ox += 4) {
              const i = (Math.round((oy - y) * scale) * picture.width + Math.round((ox - x) * scale)) * 4;
              expect(picture.pixels[i], `${ox},${oy}`).toBeLessThan(120); // the digit was white
            }
          }
        });
      }
    });
  }
});
