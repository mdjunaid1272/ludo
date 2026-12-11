import fs from 'node:fs';
import { describe, it, expect, afterEach } from 'vitest';
import { drawBoard } from '../src/board/drawBoard.js';
import { rotatePoint, setBoardRotation, turnsToBottomLeft } from '../src/board/geometry.js';
import { BOARD_IMAGES } from '../src/config/assets.js';
import { BOARD_MARGIN_CELLS, BOARD_YARDS, PICTURE_CELLS, pictureStarCells } from '../src/config/boardPicture.js';
import { BOARD, layout } from '../src/config/layout.js';
import { makePalette } from '../src/config/palette.js';
import { HOME_LANE_CELLS, IN_YARD, PLAYER_IDS, START_INDEX, TRACK_CELLS, YARD_CORNER, YARD_SLOTS, positionFor } from '../src/game/path.js';
import { localSeating, perspectiveColors } from '../src/game/perspective.js';
import { decodePng } from '../tools/png.mjs';

const HUE = { red: 2, yellow: 50, green: 113, blue: 215 };
const hueOf = ([r, g, b]) => {
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (d === 0) return 0;
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return h * 60;
};
const hueApart = (rgb, color) => {
  const apart = Math.abs(hueOf(rgb) - HUE[color]);
  return Math.min(apart, 360 - apart);
};
const chroma = (rgb) => Math.max(...rgb) - Math.min(...rgb);

afterEach(() => setBoardRotation(0));

describe.each(Object.keys(BOARD_YARDS))('the %s board picture and the game\'s grid', (colour) => {
  const picture = decodePng(fs.readFileSync(new URL(`../img/elements/board-${colour}.png`, import.meta.url)));
  const cell = picture.width / PICTURE_CELLS; // the picture has a margin of BOARD_MARGIN_CELLS round the 15 x 15 cells
  const at = (gx, gy) => {
    const i = (Math.round((gy + BOARD_MARGIN_CELLS) * cell) * picture.width + Math.round((gx + BOARD_MARGIN_CELLS) * cell)) * 4;
    return [picture.pixels[i], picture.pixels[i + 1], picture.pixels[i + 2]];
  };
  // Nine points spread over a cell (the artwork has icons, stars and glints on its cells, so no single point will do).
  const samples = (c, r) => [0.2, 0.5, 0.8].flatMap((oy) => [0.2, 0.5, 0.8].map((ox) => at(c + ox, r + oy)));
  // The board's yard colours by the seat that is there on an unturned board (red top left, then clockwise).
  const [bottomLeft, topLeft, topRight, bottomRight] = BOARD_YARDS[colour];
  const shown = { red: topLeft, green: topRight, yellow: bottomRight, blue: bottomLeft };

  it('is a square with whole pixels per cell (15 cells and the margin)', () => {
    expect(picture.width).toBe(picture.height);
    expect(Number.isInteger(cell)).toBe(true);
    expect(Number.isInteger(BOARD_MARGIN_CELLS * cell)).toBe(true);
  });

  it('has each path (start cell and home column) in the colour of the yard it comes out of', () => {
    for (const seat of PLAYER_IDS) {
      for (const [c, r] of [...HOME_LANE_CELLS[seat], TRACK_CELLS[START_INDEX[seat]]]) {
        const mine = samples(c, r).filter((rgb) => chroma(rgb) > 50 && hueApart(rgb, shown[seat]) <= 40);
        expect(mine.length, `${seat} cell ${c},${r}`).toBeGreaterThanOrEqual(1); // a no-entry cell is mostly icon
      }
    }
  });

  it('has that colour inside each yard, between the four holes', () => {
    for (const seat of PLAYER_IDS) {
      const [corner, row] = YARD_CORNER[seat];
      const [a, , , d] = YARD_SLOTS[seat];
      const middle = [corner + (a[0] + d[0]) / 2, row + (a[1] + d[1]) / 2];
      const around = [[0.15, 0.15], [-0.15, 0.15], [0.15, -0.15], [-0.15, -0.15]].map(([x, y]) => at(middle[0] + x, middle[1] + y));
      expect(around.some((rgb) => hueApart(rgb, shown[seat]) <= 25), `${seat} yard`).toBe(true);
    }
  });

  it('has plain stone on the other track cells (the star cells aside)', () => {
    const coloured = new Set(PLAYER_IDS.flatMap((c) => [...HOME_LANE_CELLS[c], TRACK_CELLS[START_INDEX[c]]].map(String)));
    const stars = new Set(pictureStarCells(colour).map(String));
    for (const [c, r] of TRACK_CELLS) {
      if (coloured.has(String([c, r])) || stars.has(String([c, r]))) continue;
      const rgb = at(c + 0.5, r + 0.5);
      expect(chroma(rgb), `cell ${c},${r} is stone`).toBeLessThan(140);
      expect(Math.min(...rgb), `cell ${c},${r} is light`).toBeGreaterThan(90);
    }
  });
});

describe('which colours a screen shows', () => {
  it('puts your own colour bottom left, and every seat in the colour of that board\'s yard', () => {
    for (const mine of PLAYER_IDS) {
      for (const seat of PLAYER_IDS) {
        const map = perspectiveColors({ seat, preferred: mine, seats: PLAYER_IDS });
        expect(map[seat]).toBe(mine);
        expect(new Set(Object.values(map)).size).toBe(4);
        const start = PLAYER_IDS.indexOf(seat);
        expect([0, 1, 2, 3].map((k) => map[PLAYER_IDS[(start + k) % 4]])).toEqual(BOARD_YARDS[mine]);
      }
    }
  });

  it('seats a local game so that exactly the chosen colours are on the board, the first one first', () => {
    const choices = [['red', 'green'], ['red', 'yellow'], ['green', 'yellow'], ['green', 'blue'], ['yellow', 'blue'], ['green', 'yellow', 'blue'], ['red', 'green', 'blue'], PLAYER_IDS];
    for (const colors of choices) {
      const seats = localSeating(colors);
      const map = perspectiveColors({ seat: seats[0], seats: PLAYER_IDS });
      expect(seats[0]).toBe(colors[0]);
      expect(seats.map((s) => map[s]).sort(), String(colors)).toEqual([...colors].sort());
    }
  });
});

describe('tokens in the yards of the picture', () => {
  it('sit in the holes on screen however the board is turned', () => {
    const holes = Object.entries(YARD_SLOTS).flatMap(([place, slots]) => slots.map(([x, y]) => `${(YARD_CORNER[place][0] + x).toFixed(2)},${(YARD_CORNER[place][1] + y).toFixed(2)}`));
    for (const turns of [0, 1, 2, 3]) {
      setBoardRotation(turns);
      const used = PLAYER_IDS.flatMap((color) => [0, 1, 2, 3].map((i) => {
        const { gx, gy } = positionFor(color, IN_YARD, i);
        const p = rotatePoint(gx, gy);
        return `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
      }));
      expect(used.sort(), `turned ${turns}`).toEqual([...holes].sort());
    }
  });
});

// A recording stand-in for a scene that has the board pictures loaded.
function pictureScene({ withPicture = true } = {}) {
  const images = [];
  const labels = [];
  const g = new Proxy({}, { get: () => () => g });
  const scene = {
    textures: { exists: (key) => withPicture && Object.values(BOARD_IMAGES).includes(key) },
    add: {
      graphics: () => g,
      image: (x, y, key) => {
        const image = { x, y, key, size: null, setDisplaySize(w, h) { this.size = [w, h]; return this; } };
        images.push(image);
        return image;
      },
    },
  };
  return { scene, images, labels, makeText: (_s, _x, _y, label) => (labels.push(label), { setOrigin() { return this; } }) };
}

describe('drawBoard with the picture', () => {
  it('puts the picture on the board, a little bigger than the grid and in the middle', () => {
    const { scene, images, makeText } = pictureScene();
    drawBoard(scene, { makeText });
    expect(images).toHaveLength(1);
    const shown = (BOARD * PICTURE_CELLS) / 15;
    expect(images[0].size).toEqual([shown, shown]);
    expect(images[0].x).toBe(layout.boardX + BOARD / 2);
    expect(images[0].y).toBe(layout.boardY + BOARD / 2);
  });

  it('shows the board of your colour, whichever seat you have', () => {
    for (const seat of PLAYER_IDS) {
      for (const mine of PLAYER_IDS) {
        setBoardRotation(turnsToBottomLeft(seat));
        const { scene, images, makeText } = pictureScene();
        drawBoard(scene, { makeText, palette: makePalette(perspectiveColors({ seat, preferred: mine, seats: PLAYER_IDS })) });
        expect(images[0].key).toBe(BOARD_IMAGES[mine]);
      }
    }
  });

  it('still writes each yard\'s name (in the colour this screen paints the seat in)', () => {
    const { scene, labels, makeText } = pictureScene();
    drawBoard(scene, { makeText, palette: makePalette({ red: 'blue', blue: 'red' }) });
    expect(labels).toEqual(['BLUE', 'GREEN', 'YELLOW', 'RED']);
  });

  it('falls back to drawing the board with shapes when the picture is not loaded', () => {
    const { scene, images, makeText } = pictureScene({ withPicture: false });
    drawBoard(scene, { makeText });
    expect(images).toHaveLength(0);
  });
});
