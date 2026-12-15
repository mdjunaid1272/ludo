import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LEAVE_BOARD, LEAVE_BOARD_MADE_WIDTH } from '../src/config/leaveBoard.js';
import { decodePng } from '../tools/png.mjs';

describe('the Leave game board picture', () => {
  const picture = decodePng(fs.readFileSync(new URL(`../img/elements/${LEAVE_BOARD.name}`, import.meta.url)));
  const original = decodePng(fs.readFileSync(new URL(`../img/UI boards/${LEAVE_BOARD.source.split('/').pop()}`, import.meta.url)));

  it('is cut from inside the original and made at the size the game expects', () => {
    const { x, y, w, h } = LEAVE_BOARD.crop;
    expect(x + w).toBeLessThanOrEqual(original.width);
    expect(y + h).toBeLessThanOrEqual(original.height);
    expect(picture.width).toBe(LEAVE_BOARD_MADE_WIDTH);
    expect(picture.height).toBe(LEAVE_BOARD.height);
  });

  it('has both buttons inside the picture, Keep playing on the left of Leave', () => {
    const { keep, leave } = LEAVE_BOARD.buttons;
    for (const c of [keep, leave]) {
      expect(c.x - c.w / 2).toBeGreaterThan(0);
      expect(c.x + c.w / 2).toBeLessThan(picture.width);
      expect(c.y - c.h / 2).toBeGreaterThan(0);
      expect(c.y + c.h / 2).toBeLessThan(picture.height);
    }
    expect(keep.x + keep.w / 2).toBeLessThan(leave.x - leave.w / 2);
  });

  it('shows a solid button (not see-through) in the middle of each', () => {
    for (const [id, c] of Object.entries(LEAVE_BOARD.buttons)) {
      const i = (Math.round(c.y) * picture.width + Math.round(c.x)) * 4;
      expect(picture.pixels[i + 3], id).toBeGreaterThan(200);
    }
  });
});
