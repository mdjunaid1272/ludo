import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SETTING_ROWS } from '../src/config/settingsRows.js';
import { SETTINGS_BOARD, SETTINGS_BOARD_MADE_WIDTH } from '../src/config/settingsBoard.js';
import { stepOption } from '../src/game/settings.js';
import { decodePng } from '../tools/png.mjs';

describe('the Settings board picture', () => {
  const picture = decodePng(fs.readFileSync(new URL(`../img/elements/${SETTINGS_BOARD.name}`, import.meta.url)));
  const original = decodePng(fs.readFileSync(new URL(`../img/UI boards/${SETTINGS_BOARD.source.split('/').pop()}`, import.meta.url)));

  it('is cut from inside the original and made at the size the game expects', () => {
    const { x, y, w, h } = SETTINGS_BOARD.crop;
    expect(x + w).toBeLessThanOrEqual(original.width);
    expect(y + h).toBeLessThanOrEqual(original.height);
    expect(picture.width).toBe(SETTINGS_BOARD_MADE_WIDTH);
    expect(picture.height).toBe(SETTINGS_BOARD.height);
  });

  it('has a control for each setting, one below the other and inside the picture', () => {
    const ids = SETTING_ROWS.map((row) => row.id);
    expect(Object.keys(SETTINGS_BOARD.controls)).toEqual(ids);
    let bottom = 0;
    for (const id of ids) {
      const c = SETTINGS_BOARD.controls[id];
      expect(c.x - c.w / 2).toBeGreaterThan(0);
      expect(c.x + c.w / 2).toBeLessThan(picture.width);
      expect(c.y - c.h / 2).toBeGreaterThan(bottom);
      expect(c.y + c.h / 2).toBeLessThan(picture.height);
      bottom = c.y + c.h / 2;
    }
  });

  it('shows a button (not the plain board) where each control is', () => {
    for (const [id, c] of Object.entries(SETTINGS_BOARD.controls)) {
      const x = Math.round(c.x - c.w * 0.4);
      const y = Math.round(c.y);
      const i = (y * picture.width + x) * 4;
      const [r, g, b] = [picture.pixels[i], picture.pixels[i + 1], picture.pixels[i + 2]];
      const plainBoard = r < 10 && g < 100 && b > 200;
      expect(plainBoard, `${id}: ${[r, g, b]}`).toBe(false);
    }
  });
});

describe('stepOption', () => {
  it('goes to the next or the previous value, wrapping round', () => {
    expect(stepOption(['easy', 'normal', 'hard'], 'normal', 1)).toBe('hard');
    expect(stepOption(['easy', 'normal', 'hard'], 'hard', 1)).toBe('easy');
    expect(stepOption(['easy', 'normal', 'hard'], 'normal', -1)).toBe('easy');
    expect(stepOption(['easy', 'normal', 'hard'], 'easy', -1)).toBe('hard');
    expect(stepOption([true, false], true, 1)).toBe(false);
    expect(stepOption([true, false], true, -1)).toBe(false);
  });
});
