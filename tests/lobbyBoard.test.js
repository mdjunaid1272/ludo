import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LOBBY_MADE_WIDTH, LOBBY_PILL, LOBBY_PLAYER_ROW, LOBBY_ROW_COLOURS, LOBBY_SEARCH_ROW, lobbyRowFile } from '../src/config/lobbyBoard.js';
import { PLAYERS } from '../src/config/constants.js';
import { decodePng } from '../tools/png.mjs';

const load = (name) => decodePng(readFileSync(new URL(`../img/elements/${name}`, import.meta.url)));
const alphaAt = (image, x, y) => image.pixels[(Math.round(y) * image.width + Math.round(x)) * 4 + 3];

describe('the rows of the search screen', () => {
  it('has a row in every seat colour, with a see-through window for the avatar', () => {
    const { avatar, height } = LOBBY_PLAYER_ROW;
    for (const { id } of PLAYERS) {
      expect(LOBBY_ROW_COLOURS).toHaveProperty(id);
      const row = load(lobbyRowFile(id));
      expect([row.width, row.height]).toEqual([LOBBY_MADE_WIDTH, height]);
      expect(alphaAt(row, avatar.x, avatar.y)).toBe(0);
      expect(alphaAt(row, row.width / 2, row.height / 2)).toBeGreaterThan(240); // the panel itself is solid
    }
  });

  it('has the empty seat and the "You" tag', () => {
    const search = load(LOBBY_SEARCH_ROW.name);
    expect([search.width, search.height]).toEqual([LOBBY_MADE_WIDTH, LOBBY_SEARCH_ROW.height]);
    expect(existsSync(new URL(`../img/elements/${LOBBY_PILL.name}`, import.meta.url))).toBe(true);
  });

  it('keeps everything that is written or drawn inside its row', () => {
    const { avatar, name, subtitle, pill, height } = LOBBY_PLAYER_ROW;
    expect(name.x + name.maxW).toBeLessThan(LOBBY_MADE_WIDTH);
    expect(name.x).toBeGreaterThan(avatar.x + avatar.r);
    for (const y of [name.y, subtitle.y, pill.y + pill.h]) expect(y).toBeLessThan(height);
    const { spinner } = LOBBY_SEARCH_ROW;
    expect(spinner.y + spinner.r).toBeLessThan(LOBBY_SEARCH_ROW.height);
  });
});
