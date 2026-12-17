import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CODE_FRAME_FILE, codeGeometry } from '../src/config/codeBoard.js';
import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from '../src/online/protocol.js';
import { codeLetters } from '../src/ui/codeInput.js';
import { decodePng } from '../tools/png.mjs';

describe('what is typed into the code field', () => {
  it('keeps only code letters, in capitals, at most a code long', () => {
    expect(codeLetters('b a-c1dfg', ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH)).toBe('BCDF');
    expect(codeLetters('aeiou', ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH)).toBe('');
  });
});

describe('the room code board', () => {
  const g = codeGeometry(ROOM_CODE_LENGTH);

  it('has a picture of the size the positions are worked out for', () => {
    const picture = decodePng(fs.readFileSync(new URL(`../img/elements/${CODE_FRAME_FILE}`, import.meta.url)));
    expect(picture.width).toBe(g.width);
    expect(Math.abs(picture.height - g.height)).toBeLessThanOrEqual(1);
  });

  it('keeps the boxes and buttons apart and inside the frame', () => {
    const all = [...g.slots, ...g.actions];
    for (const [i, a] of all.entries()) {
      expect(a.x - a.w / 2).toBeGreaterThan(50);
      expect(a.x + a.w / 2).toBeLessThan(g.width - 50);
      expect(a.y + a.h / 2).toBeLessThan(g.height - 50);
      for (const b of all.slice(i + 1)) expect(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2).toBe(true);
    }
  });
});
