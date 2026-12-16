import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CHAT_BOARD, CHAT_BOARD_MADE_WIDTH } from '../src/config/chatBoard.js';
import { REACTIONS } from '../src/online/reactions.js';
import { decodePng } from '../tools/png.mjs';

const rect = ({ x, y, w, h }) => ({ left: x - w / 2, right: x + w / 2, top: y - h / 2, bottom: y + h / 2 });
const overlap = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

describe('the quick chat board', () => {
  it('is made at the size the panel expects', () => {
    const made = decodePng(readFileSync(new URL(`../img/elements/${CHAT_BOARD.name}`, import.meta.url)));
    expect([made.width, made.height]).toEqual([CHAT_BOARD_MADE_WIDTH, CHAT_BOARD.height]);
  });

  it('has a tap area for everything that can be sent', () => {
    expect(Object.keys(CHAT_BOARD.buttons).sort()).toEqual(REACTIONS.map((r) => r.id).sort());
  });

  it('keeps its tap areas on the board and apart from each other', () => {
    const areas = [CHAT_BOARD.close, ...Object.values(CHAT_BOARD.buttons)].map(rect);
    for (const a of areas) {
      expect(a.left).toBeGreaterThanOrEqual(0);
      expect(a.top).toBeGreaterThanOrEqual(0);
      expect(a.right).toBeLessThanOrEqual(CHAT_BOARD_MADE_WIDTH);
      expect(a.bottom).toBeLessThanOrEqual(CHAT_BOARD.height);
    }
    areas.forEach((a, i) => areas.slice(i + 1).forEach((b) => expect(overlap(a, b)).toBe(false)));
  });
});
