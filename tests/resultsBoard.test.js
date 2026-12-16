import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RESULTS_BUTTON_IMAGES, RESULTS_FRAME_IMAGES, RESULTS_ROW_IMAGES, ELEMENT_IMAGES } from '../src/config/assets.js';
import { RESULTS_COUNTS, resultsFrameFile, resultsGeometry, resultsRowFile } from '../src/config/resultsBoard.js';
import { decodePng } from '../tools/png.mjs';

const picture = (file) => decodePng(fs.readFileSync(new URL(`../img/elements/${file}`, import.meta.url)));

describe('the Final Results pictures', () => {
  it('are all loaded by the game', () => {
    const loaded = new Set(ELEMENT_IMAGES.map((i) => i.key));
    for (const key of [...Object.values(RESULTS_FRAME_IMAGES), ...RESULTS_ROW_IMAGES, ...Object.values(RESULTS_BUTTON_IMAGES)]) {
      expect(loaded.has(key)).toBe(true);
    }
    for (let position = 1; position <= 4; position++) expect(picture(resultsRowFile(position)).width).toBeGreaterThan(700);
  });

  it('have a frame of the size the positions are worked out for', () => {
    for (const count of RESULTS_COUNTS) {
      const frame = picture(resultsFrameFile(count));
      const g = resultsGeometry(count);
      expect(frame.width).toBe(g.width);
      expect(Math.abs(frame.height - g.height)).toBeLessThanOrEqual(1);
    }
  });

  it('keep the rows and the buttons apart and inside the frame', () => {
    const rowHeight = picture(resultsRowFile(1)).height;
    for (const count of RESULTS_COUNTS) {
      const g = resultsGeometry(count);
      for (let i = 1; i < count; i++) expect(g.rowY(i) - g.rowY(i - 1)).toBeGreaterThan(rowHeight);
      expect(g.rowY(0) - rowHeight / 2).toBeGreaterThan(200); // under the ribbon
      const buttonTop = g.buttonY - g.buttons.again.h / 2;
      expect(buttonTop).toBeGreaterThan(g.rowY(count - 1) + rowHeight / 2);
      expect(g.buttonY + g.buttons.again.h / 2).toBeLessThan(g.height - 45); // above the bottom border
      expect(g.buttons.again.x + g.buttons.again.w / 2).toBeLessThan(g.buttons.home.x - g.buttons.home.w / 2);
    }
  });
});
