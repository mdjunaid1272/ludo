import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CODE_FRAME_FILE, codeGeometry } from '../src/config/codeBoard.js';
import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from '../src/online/protocol.js';
import { decodePng } from '../tools/png.mjs';

describe('the room code board', () => {
  const g = codeGeometry(ROOM_CODE_LENGTH, ROOM_CODE_ALPHABET.length);

  it('has a picture of the size the positions are worked out for', () => {
    const picture = decodePng(fs.readFileSync(new URL(`../img/elements/${CODE_FRAME_FILE}`, import.meta.url)));
    expect(picture.width).toBe(g.width);
    expect(Math.abs(picture.height - g.height)).toBeLessThanOrEqual(1);
  });

  it('gives every letter its own key, none over another, all inside the frame', () => {
    const all = [...g.slots, ...g.keys, ...g.actions];
    expect(g.keys).toHaveLength(ROOM_CODE_ALPHABET.length);
    for (const [i, a] of all.entries()) {
      expect(a.x - a.w / 2).toBeGreaterThan(50);
      expect(a.x + a.w / 2).toBeLessThan(g.width - 50);
      expect(a.y + a.h / 2).toBeLessThan(g.height - 50);
      for (const b of all.slice(i + 1)) expect(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2).toBe(true);
    }
  });
});
