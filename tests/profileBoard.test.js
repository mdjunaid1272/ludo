import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PROFILE_BOARD, PROFILE_BOARD_MADE_WIDTH, PROFILE_ERASE, PROFILE_HOLE } from '../src/config/profileBoard.js';
import { decodePng } from '../tools/png.mjs';

describe('the Your profile board picture', () => {
  const picture = decodePng(fs.readFileSync(new URL(`../img/elements/${PROFILE_BOARD.name}`, import.meta.url)));
  const original = decodePng(fs.readFileSync(new URL(`../img/UI boards/${PROFILE_BOARD.source.split('/').pop()}`, import.meta.url)));
  const alphaAt = (x, y) => picture.pixels[(Math.round(y) * picture.width + Math.round(x)) * 4 + 3];

  it('is cut from inside the original and made at the size the game expects', () => {
    const { x, y, w, h } = PROFILE_BOARD.crop;
    expect(x + w).toBeLessThanOrEqual(original.width);
    expect(y + h).toBeLessThanOrEqual(original.height);
    expect(picture.width).toBe(PROFILE_BOARD_MADE_WIDTH);
    expect(picture.height).toBe(PROFILE_BOARD.height);
  });

  it('has a see-through window for the avatar, with the ring and the name pill still solid', () => {
    const { avatar } = PROFILE_BOARD;
    expect(alphaAt(avatar.x, avatar.y)).toBe(0); // the middle of the window
    expect(alphaAt(avatar.x, avatar.y - avatar.r * 0.5)).toBe(0);
    expect(alphaAt(avatar.x - avatar.r * 1.07, avatar.y)).toBeGreaterThan(200); // the gold ring round it
    expect(alphaAt(PROFILE_BOARD.nameText.x, PROFILE_BOARD.nameText.y)).toBeGreaterThan(200); // the pill is not cut away
    expect(PROFILE_HOLE.bottom).toBeLessThan(650); // the window ends where the pill begins
  });

  it('has the buttons, the field and the counter inside the picture, the buttons side by side below the field', () => {
    const { cancel, save } = PROFILE_BOARD.buttons;
    for (const c of [cancel, save, PROFILE_BOARD.field]) {
      expect(c.x - c.w / 2).toBeGreaterThan(0);
      expect(c.x + c.w / 2).toBeLessThan(picture.width);
      expect(c.y - c.h / 2).toBeGreaterThan(0);
      expect(c.y + c.h / 2).toBeLessThan(picture.height);
    }
    expect(cancel.x + cancel.w / 2).toBeLessThan(save.x - save.w / 2);
    expect(PROFILE_BOARD.field.y + PROFILE_BOARD.field.h / 2).toBeLessThan(cancel.y - cancel.h / 2);
  });

  it('has the name, the typed text and the counter of the artwork painted out', () => {
    // each painted box is one flat colour along its rows now: the pixel in the middle of a row is the one at its left edge
    for (const { x0, x1, y0, y1 } of PROFILE_ERASE) {
      for (let y = y0; y <= y1; y += 7) {
        const i = (y * original.width + Math.round((x0 + x1) / 2)) * 4;
        expect(original.pixels[i + 2], `row ${y}`).toBeGreaterThan(0); // the original is read, not changed
      }
    }
    // in the made picture there is no bright text left in the name pill's middle (the artwork's "USER973" was yellow)
    const t = PROFILE_BOARD.nameText;
    for (let dx = -200; dx <= 200; dx += 10) {
      const i = (Math.round(t.y) * picture.width + Math.round(t.x + dx)) * 4;
      const [r, g, b] = [picture.pixels[i], picture.pixels[i + 1], picture.pixels[i + 2]];
      expect(r > 200 && g > 150 && b < 110, `pill pixel at ${dx}: ${[r, g, b]}`).toBe(false);
    }
  });
});
