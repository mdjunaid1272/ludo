import fs from 'node:fs';
import { BOARD_MARGIN_CELLS, BOARD_YARDS } from '../src/config/boardPicture.js';
import { HOME_LANE_CELLS, PLAYER_IDS, START_INDEX, TRACK_CELLS } from '../src/game/path.js';
import { POPUPS, POPUP_MADE_WIDTH } from '../src/config/setupPopup.js';
import { PICK_BOARDS, PICK_BOARD_MADE_WIDTH } from '../src/config/pickBoard.js';
import { LEAVE_BOARD, LEAVE_BOARD_MADE_WIDTH } from '../src/config/leaveBoard.js';
import { CHAT_BOARD, CHAT_BOARD_MADE_WIDTH } from '../src/config/chatBoard.js';
import { PROFILE_BOARD, PROFILE_BOARD_MADE_WIDTH, PROFILE_ERASE, PROFILE_HOLE } from '../src/config/profileBoard.js';
import { LOBBY_MADE_WIDTH, LOBBY_PILL, LOBBY_PLAYER_ROW, LOBBY_ROW_COLOURS, LOBBY_SEARCH_ROW, LOBBY_SOURCE, lobbyRowFile } from '../src/config/lobbyBoard.js';
import { DIFFICULTY_ROW, MISSING_DIE_PIP, SETTINGS_BOARD, SETTINGS_BOARD_MADE_WIDTH } from '../src/config/settingsBoard.js';
import {
  RESULTS_BUTTON_CROPS, RESULTS_COUNTS, RESULTS_FRAME_CROP, RESULTS_FRAME_SOURCE, RESULTS_MADE_WIDTH, RESULTS_MOCKUP_SOURCE, RESULTS_ROW_CROPS,
  resultsFrameExtra, resultsFrameFile, resultsRowFile,
} from '../src/config/resultsBoard.js';
import { CODE_FRAME_EXTRA, CODE_FRAME_FILE, CODE_RIBBON_WORDS } from '../src/config/codeBoard.js';
import {
  ROOM_BUTTON_CROPS, ROOM_CHAIR, ROOM_ROW_CROPS, ROOM_ROW_MADE_WIDTH, ROOM_SOURCE, ROOM_WINDOW, roomButtonFile, roomRowFile,
} from '../src/config/roomLobby.js';
import { decodePng, downscale, encodePng } from './png.mjs';

// Prepares the pictures in img/elements for the game (npm run build:elements). The originals stay as they are; the game loads
// the files made here:
//   board-<colour>.png   the four boards (from "Numberless-Ludo-Board-Sprite-Sheet11, 22, 33, 44.png"), one with each colour's yard bottom left,
//                    warped so that every cell is exactly the same size and the 15 x 15 cells fill the picture (the artwork's cells
//                    vary a little in size). A small margin of the artwork round the grid is kept (BOARD_MARGIN_CELLS), so the yards'
//                    rims are not cut off. The four originals all have the same path colours, so each path (and its part of the
//                    middle) is repainted where it is in the right colour, to match the yards.
//   board-top.png, board-bottom.png   the water of ludo-board3.png above and below the board, as it is in the artwork (not turned or
//                    warped), as wide as board.png; the edge next to the board fades out, over the margin, into board.png
//   setup-popup.png, setup-popup-local.png   the "How many players?" popups of Player vs Computer and Local Multiplayer from img/UI boards,
//                    cut to a fixed rectangle and scaled (src/config/setupPopup.js)
//   settings-board.png   the Settings screen's board from img/UI boards, cut and scaled (src/config/settingsBoard.js), with the right die's missing fifth spot painted in
//   pick-board.png, pick-board-local.png   the colour step's boards of Player vs Computer and Local Multiplayer from img/UI boards, cut and
//                    scaled; Player vs Computer's without the digit of "2 players" (src/config/pickBoard.js)
//   results-*.png    the Final Results dialog: the frame at three heights, the rows and the buttons (src/config/resultsBoard.js)
//   dice.png         the six faces of the die from dice-sheet.png, in a sheet of 3 x 2 cells of 128 px (faces 1 2 3 on the top row, 4 5 6 below),
//                    each cropped to the die and made the same size, centred in its cell
//   ../tokens/token-<colour>.png   the four pieces (from Red, Yellow, Blue, Green in img/tokens), cropped to the piece and made small, keeping their shape
//   bg-small.png     the background (from bg2.png) at half size
const DIR = new URL('../img/elements/', import.meta.url);
const read = (name) => decodePng(fs.readFileSync(new URL(name, DIR)));
const write = (name, image) => {
  fs.writeFileSync(new URL(name, DIR), encodePng(image));
  console.log(`${name}: ${image.width} x ${image.height}, ${Math.round(fs.statSync(new URL(name, DIR)).size / 1024)} KB`);
};

// --- the board -----------------------------------------------------------------------------------------------------------
// Which original has which colour's yard bottom left.
const SHEETS = { red: 11, blue: 22, yellow: 33, green: 44 };
// Where the 16 grid lines are in the originals (812 x 816), in their pixels, measured from the stone tiles (see docs/ASSETS.md).
const XS = [130, 172, 209, 245, 280, 315, 347, 385, 423, 459, 495, 531, 567, 604, 642, 683];
const YS = [128, 165, 201, 237, 274, 310, 346, 383, 419, 453, 488, 523, 559, 596, 632, 680];
const CELL_PX = 64; // pixels per cell in the made picture (the originals have about 37)
const SHARPEN = 0.5; // how much the edges of the enlarged artwork are brought out

// ludo-board3.png (1226 x 2212) is a board (1226 x 1283) standing on a taller canvas of water: the board starts BOARD3_TOP rows down.
// The board is cut out of it for board.png; the water above and below it becomes the two strips.
const BOARD3_TOP = 468;
const BOARD3_ROWS = 1283;
const EDGE_ROWS = 4; // the artwork's outermost rows are partly see-through, they are left out
function cropRows(src, top, rows) {
  return { width: src.width, height: rows, pixels: Buffer.from(src.pixels.subarray(top * src.width * 4, (top + rows) * src.width * 4)) };
}

// Enlarging with a curve through the 4 x 4 pixels round the spot (Catmull-Rom) keeps edges much crisper than a straight blend.
function bicubic(src, x, y) {
  const weights = (t) => [((-t + 2) * t - 1) * t / 2, (((3 * t - 5) * t) * t + 2) / 2, ((-3 * t + 4) * t + 1) * t / 2, ((t - 1) * t * t) / 2];
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const wx = weights(x - x0);
  const wy = weights(y - y0);
  const out = [0, 0, 0, 0];
  for (let j = 0; j < 4; j++) {
    const yy = Math.max(0, Math.min(src.height - 1, y0 + j - 1));
    for (let i = 0; i < 4; i++) {
      const at = (yy * src.width + Math.max(0, Math.min(src.width - 1, x0 + i - 1))) * 4;
      for (let c = 0; c < 4; c++) out[c] += src.pixels[at + c] * wx[i] * wy[j];
    }
  }
  return out.map((v) => Math.max(0, Math.min(255, v)));
}

// Brings out the edges: each pixel moves away from the average of the nine round it (an unsharp mask).
function sharpen({ width, height, pixels }, amount) {
  const source = Buffer.from(pixels);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const at = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) {
        let sum = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) sum += source[at + (dy * width + dx) * 4 + c];
        pixels[at + c] = Math.max(0, Math.min(255, Math.round(source[at + c] + amount * (source[at + c] - sum / 9))));
      }
    }
  }
}

// The artwork's paths, clockwise from the left one: their colours, and their coloured cells (the start cell and the home column).
const ART_PATHS = ['green', 'yellow', 'blue', 'red'];
const PATH_EDGE = 5; // the paint reaches just past its cells in the artwork
const PATH_CELLS = PLAYER_IDS.map((seat) => [...HOME_LANE_CELLS[seat], TRACK_CELLS[START_INDEX[seat]]]);
const HUE_REACH = 22; // degrees round a path's own colour that count as its paint (the wooden gates' brown stays outside)

function toHsv(r, g, b) {
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  const sixth = !d ? 0 : max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(sixth * 60 + 360) % 360, max ? d / max : 0, max];
}

function toRgb(h, s, v) {
  const channel = (n) => {
    const k = (n + h / 60) % 6;
    return Math.round(v - v * s * Math.max(0, Math.min(k, 4 - k, 1)));
  };
  return [channel(5), channel(3), channel(1)];
}

// Calls `visit` with the pixel offset of everything belonging to `path`: its cells and its triangle of the middle square.
function eachPathPixel(n, path, visit) {
  const margin = (n - CELL_PX * 15) / 2;
  for (const [c, r] of PATH_CELLS[path]) {
    for (let y = margin + r * CELL_PX - PATH_EDGE; y < margin + (r + 1) * CELL_PX + PATH_EDGE; y++) {
      for (let x = margin + c * CELL_PX - PATH_EDGE; x < margin + (c + 1) * CELL_PX + PATH_EDGE; x++) visit((y * n + x) * 4);
    }
  }
  for (let y = margin + 6 * CELL_PX; y < margin + 9 * CELL_PX; y++) {
    for (let x = margin + 6 * CELL_PX; x < margin + 9 * CELL_PX; x++) {
      const dx = x + 0.5 - n / 2;
      const dy = y + 0.5 - n / 2;
      const side = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 2) : dy < 0 ? 1 : 3;
      if (side === path) visit((y * n + x) * 4);
    }
  }
}

// The usual hue, strength and brightness of a path's paint, from the middle of its home column.
function paintOf({ width: n, pixels }, path) {
  const margin = (n - CELL_PX * 15) / 2;
  const samples = [[], [], []];
  for (const [c, r] of PATH_CELLS[path].slice(0, -1)) {
    for (let y = margin + r * CELL_PX + 12; y < margin + (r + 1) * CELL_PX - 12; y += 3) {
      for (let x = margin + c * CELL_PX + 12; x < margin + (c + 1) * CELL_PX - 12; x += 3) {
        const at = (y * n + x) * 4;
        toHsv(pixels[at], pixels[at + 1], pixels[at + 2]).forEach((v, i) => samples[i].push(v));
      }
    }
  }
  return samples.map((list) => {
    if (samples[0] === list) list = list.map((h) => (h > 300 ? h - 360 : h)); // reds lie on both sides of 0
    list.sort((p, q) => p - q);
    return list[Math.floor(list.length / 2)];
  });
}

// The paint that hangs together with the middles of the path's cells and its triangle. A yellowish screw head on a wooden gate next
// to the path has the gate's outline round it, so it is not reached.
function connectedPaint(n, path, weights) {
  const margin = (n - CELL_PX * 15) / 2;
  const found = new Set();
  const queue = [];
  const reach = (at) => {
    if (found.has(at) || !(weights.get(at) > 0)) return;
    found.add(at);
    queue.push(at);
  };
  for (const [c, r] of PATH_CELLS[path]) {
    for (let y = margin + r * CELL_PX + 16; y < margin + (r + 1) * CELL_PX - 16; y++) {
      for (let x = margin + c * CELL_PX + 16; x < margin + (c + 1) * CELL_PX - 16; x++) reach((y * n + x) * 4);
    }
  }
  const inMiddle = (at) => {
    const x = (at / 4) % n;
    const y = Math.floor(at / 4 / n);
    return x >= margin + 6 * CELL_PX && x < margin + 9 * CELL_PX && y >= margin + 6 * CELL_PX && y < margin + 9 * CELL_PX;
  };
  for (const at of weights.keys()) if (inMiddle(at)) reach(at);
  while (queue.length) {
    const at = queue.pop();
    for (const step of [-4, 4, -n * 4, n * 4]) reach(at + step);
  }
  return found;
}

// Paints each path of `board` in the colour its yard has, where it is: only the path's own paint changes, so the cells, stars and
// gates stay exactly as the artwork draws them.
function matchPaths(board, colour) {
  const { width: n, pixels } = board;
  const paints = ART_PATHS.map((_, path) => paintOf(board, path));
  const [bottomLeft, topLeft, topRight, bottomRight] = BOARD_YARDS[colour];
  [topLeft, topRight, bottomRight, bottomLeft].forEach((wanted, path) => {
    const to = ART_PATHS.indexOf(wanted);
    if (to === path) return;
    const [fromHue, fromSat, fromVal] = paints[path];
    const [toHue, toSat, toVal] = paints[to];
    const weights = new Map(); // how much of each of the path's pixels is its paint
    eachPathPixel(n, path, (at) => {
      const [h, s] = toHsv(pixels[at], pixels[at + 1], pixels[at + 2]);
      const off = ((h - fromHue + 540) % 360) - 180;
      // soft at the ends of the range, so the edge between paint and white stays smooth
      weights.set(at, Math.max(0, Math.min(1, (HUE_REACH - Math.abs(off)) / 6)) * Math.max(0, Math.min(1, (s - 0.12) / 0.2)));
    });
    for (const at of connectedPaint(n, path, weights)) {
      const weight = weights.get(at);
      const [h, s, v] = toHsv(pixels[at], pixels[at + 1], pixels[at + 2]);
      const off = ((h - fromHue + 540) % 360) - 180;
      const rgb = toRgb((toHue + off * 0.5 + 360) % 360, Math.min(1, (s * toSat) / fromSat), Math.min(255, (v * toVal) / fromVal));
      for (let c = 0; c < 3; c++) pixels[at + c] = Math.round(pixels[at + c] * (1 - weight) + rgb[c] * weight);
    }
  });
}

function buildBoard(colour, sheet) {
  const src = read(`Numberless-Ludo-Board-Sprite-Sheet${sheet}.png`);
  const margin = Math.round(BOARD_MARGIN_CELLS * CELL_PX);
  const size = CELL_PX * 15 + 2 * margin;
  const pixels = Buffer.alloc(size * size * 4);
  // Each output cell is filled from the matching cell of the artwork (stretched a little to fit). The margin continues the first and
  // last cell's size outwards.
  const mapAxis = (v, L) => {
    const g = v - margin; // position on the grid, in output pixels
    if (g < 0) return L[0] + ((g + 0.5) / CELL_PX) * (L[1] - L[0]);
    if (g >= CELL_PX * 15) return L[15] + ((g - CELL_PX * 15 + 0.5) / CELL_PX) * (L[15] - L[14]);
    const cell = Math.min(14, Math.floor(g / CELL_PX));
    const t = (g - cell * CELL_PX + 0.5) / CELL_PX;
    return L[cell] + (L[cell + 1] - L[cell]) * t;
  };
  const sx = Array.from({ length: size }, (_, v) => mapAxis(v, XS));
  const sy = Array.from({ length: size }, (_, v) => mapAxis(v, YS));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = bicubic(src, sx[x], sy[y]);
      const i = (y * size + x) * 4;
      pixels[i] = r; pixels[i + 1] = g; pixels[i + 2] = b; pixels[i + 3] = a;
    }
  }
  for (let i = 3; i < pixels.length; i += 4) pixels[i] = 255; // (the artwork has a few see-through pixels at its very edges)
  matchPaths({ width: size, pixels }, colour);
  sharpen({ width: size, height: size, pixels }, SHARPEN);
  write(`board-${colour}.png`, { width: size, height: size, pixels });
}

// The water above and below the board: cut from the artwork, made as wide as board.png, and faded out at the edge next to the board
// (over the margin of board.png) so it joins the picture without a seam.
function buildStrips() {
  const full = read('ludo-board3.png');
  const size = CELL_PX * 15 + 2 * Math.round(BOARD_MARGIN_CELLS * CELL_PX);
  const fade = Math.round(BOARD_MARGIN_CELLS * CELL_PX);
  const scale = size / full.width;
  const make = (name, top, rows, fadeAtBottom) => {
    const strip = downscale(cropRows(full, top, rows), scale);
    for (let y = 0; y < strip.height; y++) {
      const distance = fadeAtBottom ? strip.height - 1 - y : y; // rows from the edge next to the board
      const alpha = distance < fade ? (distance + 0.5) / fade : 1;
      for (let x = 0; x < strip.width; x++) strip.pixels[(y * strip.width + x) * 4 + 3] = Math.round(255 * alpha);
    }
    write(name, strip);
  };
  make('board-top.png', EDGE_ROWS, BOARD3_TOP - EDGE_ROWS, true);
  make('board-bottom.png', BOARD3_TOP + BOARD3_ROWS, full.height - EDGE_ROWS - (BOARD3_TOP + BOARD3_ROWS), false);
}

// --- the setup popup ---------------------------------------------------------------------------------------------------
function buildSetupPopups() {
  for (const { source, name, crop: { x, y, w, h } } of Object.values(POPUPS)) {
    const src = read(source);
    const crop = Buffer.alloc(w * h * 4);
    for (let row = 0; row < h; row++) src.pixels.copy(crop, row * w * 4, ((y + row) * src.width + x) * 4, ((y + row) * src.width + x + w) * 4);
    write(name, downscale({ width: w, height: h, pixels: crop }, POPUP_MADE_WIDTH / w));
  }
}

// Paints the fifth spot on the right die of the Settings board (see MISSING_DIE_PIP), as an anti-aliased disc. Nothing is painted if the
// place is not the die's light face (the artwork was replaced by one that has the spot, or the die moved).
function paintMissingDiePip({ width, pixels }) {
  const { x: cx, y: cy, radius, color } = MISSING_DIE_PIP;
  const centre = (Math.round(cy) * width + Math.round(cx)) * 4;
  if (pixels[centre] < 180 || pixels[centre + 1] < 170 || pixels[centre + 2] < 170) return;
  for (let y = Math.floor(cy - radius - 1); y <= Math.ceil(cy + radius + 1); y++) {
    for (let x = Math.floor(cx - radius - 1); x <= Math.ceil(cx + radius + 1); x++) {
      const cover = Math.max(0, Math.min(1, radius + 0.5 - Math.hypot(x + 0.5 - cx, y + 0.5 - cy)));
      const i = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) pixels[i + c] = Math.round(pixels[i + c] * (1 - cover) + color[c] * cover);
    }
  }
}

function buildSettingsBoard() {
  const { source, name, crop: { x, y, w, h } } = SETTINGS_BOARD;
  const src = read(source);
  paintMissingDiePip(src);
  for (const box of DIFFICULTY_ROW) (box.down ? paintDown : paintOut)(src, box);
  const crop = Buffer.alloc(w * h * 4);
  for (let row = 0; row < h; row++) src.pixels.copy(crop, row * w * 4, ((y + row) * src.width + x) * 4, ((y + row) * src.width + x + w) * 4);
  write(name, downscale({ width: w, height: h, pixels: crop }, SETTINGS_BOARD_MADE_WIDTH / w));
}

// The Your profile popup: the name, the typed text and its counter painted out, the avatar's window made see-through (profileBoard.js).
function buildProfileBoard() {
  const { source, name, crop: { x, y, w, h } } = PROFILE_BOARD;
  const src = read(source);
  const { pixels, width } = src;
  for (const { x0, x1, y0, y1, from } of PROFILE_ERASE) {
    for (let row = y0; row <= y1; row++) {
      const f = (row * width + from) * 4;
      for (let col = x0; col <= x1; col++) pixels.copy(pixels, (row * width + col) * 4, f, f + 4);
    }
  }
  const { cx, cy, r, bottom } = PROFILE_HOLE;
  for (let row = Math.floor(cy - r); row < bottom; row++) {
    for (let col = Math.floor(cx - r); col <= Math.ceil(cx + r); col++) {
      if (Math.hypot(col + 0.5 - cx, row + 0.5 - cy) <= r) pixels[(row * width + col) * 4 + 3] = 0;
    }
  }
  const crop = Buffer.alloc(w * h * 4);
  for (let row = 0; row < h; row++) pixels.copy(crop, row * w * 4, ((y + row) * width + x) * 4, ((y + row) * width + x + w) * 4);
  write(name, downscale({ width: w, height: h, pixels: crop }, PROFILE_BOARD_MADE_WIDTH / w));
}

// --- the rows of the Play Online search screen (src/config/lobbyBoard.js) --------------------------------------------------
const cut = ({ pixels, width }, { x, y, w, h }) => {
  const out = Buffer.alloc(w * h * 4);
  for (let row = 0; row < h; row++) pixels.copy(out, row * w * 4, ((y + row) * width + x) * 4, ((y + row) * width + x + w) * 4);
  return { width: w, height: h, pixels: out };
};
const paintOver = ({ pixels, width }, boxes) => {
  for (const { x0, x1, y0, y1, from } of boxes) {
    for (let row = y0; row <= y1; row++) {
      const f = (row * width + from) * 4;
      for (let col = x0; col <= x1; col++) pixels.copy(pixels, (row * width + col) * 4, f, f + 4);
    }
  }
};

// Turns the reds of a picture to `hue` (0-360), their brightness times `value`; every other colour (the gold border) stays.
function turnReds({ width, height, pixels }, { hue, value }) {
  const out = Buffer.from(pixels);
  for (let i = 0; i < width * height * 4; i += 4) {
    const r = out[i], g = out[i + 1], b = out[i + 2];
    const max = Math.max(r, g, b);
    const d = max - Math.min(r, g, b);
    if (!max || d / max < 0.45) continue;
    let h = max === r ? ((g - b) / d) * 60 : max === g ? ((b - r) / d) * 60 + 120 : ((r - g) / d) * 60 + 240;
    if (h < 0) h += 360;
    if (h > 16 && h < 335) continue;
    const s = d / max;
    const v = max * value;
    const channel = (n) => { const k = (n + hue / 60) % 6; return Math.round(v - v * s * Math.max(0, Math.min(k, 4 - k, 1))); };
    out[i] = channel(5);
    out[i + 1] = channel(3);
    out[i + 2] = channel(1);
  }
  return { width, height, pixels: out };
}

function buildLobbyRows() {
  const src = read(LOBBY_SOURCE);
  // the "YOU" tag, rounded at its ends so none of the red round it comes along
  const pill = cut(src, LOBBY_PILL.crop);
  const radius = pill.height / 2;
  for (let y = 0; y < pill.height; y++) {
    for (let x = 0; x < pill.width; x++) {
      const nearest = Math.max(radius, Math.min(pill.width - radius, x + 0.5));
      const cover = Math.max(0, Math.min(1, radius - Math.hypot(x + 0.5 - nearest, y + 0.5 - radius)));
      pill.pixels[(y * pill.width + x) * 4 + 3] = Math.round(cover * 255);
    }
  }
  const scale = LOBBY_MADE_WIDTH / LOBBY_PLAYER_ROW.crop.w;
  write(LOBBY_PILL.name, downscale(pill, scale));

  paintOver(src, [...LOBBY_SEARCH_ROW.erase, ...LOBBY_PLAYER_ROW.erase]);
  write(LOBBY_SEARCH_ROW.name, downscale(cut(src, LOBBY_SEARCH_ROW.crop), LOBBY_MADE_WIDTH / LOBBY_SEARCH_ROW.crop.w));

  const { cx, cy, r } = LOBBY_PLAYER_ROW.hole;
  for (const [colour, turn] of Object.entries(LOBBY_ROW_COLOURS)) {
    const whole = turn ? turnReds(src, turn) : src;
    const row = cut(whole, LOBBY_PLAYER_ROW.crop);
    const { x: left, y: top } = LOBBY_PLAYER_ROW.crop;
    for (let y = 0; y < row.height; y++) {
      for (let x = 0; x < row.width; x++) {
        if (Math.hypot(left + x + 0.5 - cx, top + y + 0.5 - cy) <= r) row.pixels[(y * row.width + x) * 4 + 3] = 0;
      }
    }
    write(lobbyRowFile(colour), downscale(row, scale));
  }
}

// A dialog picture that only needs cutting to its board and scaling: Leave game, Quick chat.
function buildCutBoard({ source, name, crop: { x, y, w, h } }, width, repair) {
  const src = read(source);
  repair?.(src);
  const crop = Buffer.alloc(w * h * 4);
  for (let row = 0; row < h; row++) src.pixels.copy(crop, row * w * 4, ((y + row) * src.width + x) * 4, ((y + row) * src.width + x + w) * 4);
  write(name, downscale({ width: w, height: h, pixels: crop }, width / w));
}

// The colour steps' boards of img/UI boards, cut and scaled, Player vs Computer's without the digit of "2 players" (see pickBoard.js).
function buildPickBoards() {
  for (const board of Object.values(PICK_BOARDS)) buildPickBoard(board);
}

function buildPickBoard({ source, name, crop: { x, y, w, h }, digitBox }) {
  const src = read(source);
  for (let row = digitBox?.y0 ?? 0; digitBox && row <= digitBox.y1; row++) {
    const from = (row * src.width + digitBox.x0 - 4) * 4; // the ribbon, just left of the digit
    for (let col = digitBox.x0; col <= digitBox.x1; col++) src.pixels.copy(src.pixels, (row * src.width + col) * 4, from, from + 4);
  }
  const crop = Buffer.alloc(w * h * 4);
  for (let row = 0; row < h; row++) src.pixels.copy(crop, row * w * 4, ((y + row) * src.width + x) * 4, ((y + row) * src.width + x + w) * 4);
  write(name, downscale({ width: w, height: h, pixels: crop }, PICK_BOARD_MADE_WIDTH / w));
}

// --- the final results -------------------------------------------------------------------------------------------------
const RESULTS_SCALE = RESULTS_MADE_WIDTH / RESULTS_FRAME_CROP.w;
const BEADS = { y0: 301, y1: 727, count: 4 }; // four whole beads of the frame's sides, in the original
const MIDDLE = { y0: 330, y1: 800 }; // the plain purple between the ribbon and the bottom corners' leaves
const SIDE_WIDTH = 140; // the border's columns, from either edge of the original

// The frame made `extra` rows taller: the sides get more beads (squeezed a little to come out whole) and the purple is stretched.
function tallFrame(src, extra) {
  const { w, h } = RESULTS_FRAME_CROP;
  const pixels = Buffer.alloc(w * (h + extra) * 4);
  const bead = (BEADS.y1 - BEADS.y0) / BEADS.count;
  const beads = BEADS.count + Math.round(extra / bead);
  const newBead = (BEADS.y1 - BEADS.y0 + extra) / beads;
  const fromSide = (y) => {
    if (y < BEADS.y0) return y;
    if (y >= BEADS.y1 + extra) return y - extra;
    const along = (y - BEADS.y0) / newBead;
    return BEADS.y0 + ((Math.floor(along) % BEADS.count) + (along % 1)) * bead;
  };
  const fromMiddle = (y) => {
    if (y < MIDDLE.y0) return y;
    if (y >= MIDDLE.y1 + extra) return y - extra;
    return MIDDLE.y0 + ((y - MIDDLE.y0) * (MIDDLE.y1 - MIDDLE.y0)) / (MIDDLE.y1 - MIDDLE.y0 + extra);
  };
  for (let y = 0; y < h + extra; y++) {
    for (let col = 0; col < w; col++) {
      const x = RESULTS_FRAME_CROP.x + col;
      const side = x < SIDE_WIDTH || x >= src.width - SIDE_WIDTH;
      const from = Math.min(h - 1, Math.floor(extra ? (side ? fromSide : fromMiddle)(y) : y));
      src.pixels.copy(pixels, (y * w + col) * 4, (from * src.width + x) * 4, (from * src.width + x) * 4 + 4);
    }
  }
  return { width: w, height: h + extra, pixels };
}

function cutRect(src, { x, y, w, h }) {
  const pixels = Buffer.alloc(w * h * 4);
  for (let row = 0; row < h; row++) src.pixels.copy(pixels, row * w * 4, ((y + row) * src.width + x) * 4, ((y + row) * src.width + x + w) * 4);
  return { width: w, height: h, pixels };
}

// Makes everything outside the rounded rectangle see-through (the mockup's purple round a row or button).
function roundCorners({ width, height, pixels }, radius) {
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = Math.max(radius - x - 0.5, 0, x + 0.5 - (width - radius));
      const dy = Math.max(radius - y - 0.5, 0, y + 0.5 - (height - radius));
      const cover = Math.max(0, Math.min(1, radius - Math.hypot(dx, dy) + 0.5));
      pixels[(y * width + x) * 4 + 3] = Math.round(pixels[(y * width + x) * 4 + 3] * cover);
    }
  }
}

// Paints a box over with its own background: each row runs from the colour just left of it to the colour just right of it.
function paintOut({ width, pixels }, { x0, y0, x1, y1 }) {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const t = (x - x0 + 1) / (x1 - x0 + 2);
      for (let c = 0; c < 3; c++) {
        pixels[(y * width + x) * 4 + c] = Math.round(pixels[(y * width + x0 - 1) * 4 + c] * (1 - t) + pixels[(y * width + x1 + 1) * 4 + c] * t);
      }
    }
  }
}

// Paints a box over with the colours just above and below it: each column runs from the colour over the box to the one under it.
function paintDown({ width, pixels }, { x0, y0, x1, y1 }) {
  for (let x = x0; x <= x1; x++) {
    for (let y = y0; y <= y1; y++) {
      const t = (y - y0 + 1) / (y1 - y0 + 2);
      for (let c = 0; c < 3; c++) {
        pixels[(y * width + x) * 4 + c] = Math.round(pixels[((y0 - 1) * width + x) * 4 + c] * (1 - t) + pixels[((y1 + 1) * width + x) * 4 + c] * t);
      }
    }
  }
}

// Covers the digit on a coin with a plain disc that shades from the coin's colour above the digit to its colour below.
function blankCoin({ width, pixels }, { x, y, r }) {
  const above = [...pixels.subarray(((y - r) * width + x) * 4, ((y - r) * width + x) * 4 + 3)];
  const below = [...pixels.subarray(((y + r) * width + x) * 4, ((y + r) * width + x) * 4 + 3)];
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const cover = Math.max(0, Math.min(1, r - Math.hypot(dx, dy)));
      const at = ((y + dy) * width + x + dx) * 4;
      const t = (dy + r) / (2 * r);
      for (let c = 0; c < 3; c++) pixels[at + c] = Math.round(pixels[at + c] * (1 - cover) + (above[c] * (1 - t) + below[c] * t) * cover);
    }
  }
}

// The little cup beside the place, lifted off the blue row: everything in its box that is not the panel's blue.
function liftCup(row, { x0, y0, x1, y1 }) {
  const cup = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const at = (y * row.width + x) * 4;
      const cover = Math.max(0, Math.min(1, (row.pixels[at] - row.pixels[at + 2] + 40) / 40));
      if (cover) cup.push({ x, y, cover, rgb: [row.pixels[at], row.pixels[at + 1], row.pixels[at + 2]] });
    }
  }
  return cup;
}

function stamp({ width, pixels }, cup) {
  for (const { x, y, cover, rgb } of cup) {
    const at = (y * width + x) * 4;
    for (let c = 0; c < 3; c++) pixels[at + c] = Math.round(pixels[at + c] * (1 - cover) + rgb[c] * cover);
  }
}

// Blends each pixel of a box with those above and below it, which takes out thin level streaks and keeps the button's shading.
function smoothDown({ width, pixels }, { x0, y0, x1, y1 }) {
  for (let pass = 0; pass < 4; pass++) {
    const before = Buffer.from(pixels);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        for (let c = 0; c < 3; c++) {
          let sum = 0;
          for (let dy = -3; dy <= 3; dy++) sum += before[((y + dy) * width + x) * 4 + c];
          pixels[(y * width + x) * 4 + c] = Math.round(sum / 7);
        }
      }
    }
  }
}

// Turns the colours round the colour circle; with `tint`, the pale pixels (the silver medal) inside `medal` become bronze or pewter.
function recolour({ width, pixels }, degrees, medal, tint) {
  for (let at = 0; at < pixels.length; at += 4) {
    const [r, g, b] = [pixels[at], pixels[at + 1], pixels[at + 2]];
    const max = Math.max(r, g, b);
    const d = max - Math.min(r, g, b);
    const x = (at / 4) % width;
    const y = Math.floor(at / 4 / width);
    if (x >= medal.x0 && x <= medal.x1 && y >= medal.y0 && y <= medal.y1 && d < max * 0.45 && max > 90) {
      for (let c = 0; c < 3; c++) pixels[at + c] = Math.min(255, Math.round(pixels[at + c] * tint[c]));
      continue;
    }
    if (!d) continue;
    let hue = max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    hue = (((hue * 60 + degrees) % 360) + 360) % 360;
    const channel = (n) => {
      const k = (n + hue / 60) % 6;
      return Math.round(max - d * Math.max(0, Math.min(k, 4 - k, 1)));
    };
    pixels[at] = channel(5);
    pixels[at + 1] = channel(3);
    pixels[at + 2] = channel(1);
  }
}

function buildResults() {
  const frame = read(RESULTS_FRAME_SOURCE);
  for (const count of RESULTS_COUNTS) {
    const tall = tallFrame(frame, resultsFrameExtra(count));
    for (let at = 3; at < tall.pixels.length; at += 4) if (tall.pixels[at] < 64) tall.pixels[at] = 0; // faint specks in the margin
    write(resultsFrameFile(count), downscale(tall, RESULTS_SCALE));
  }

  const mockup = read(RESULTS_MOCKUP_SOURCE);
  // the sample picture, name and place are painted out (boxes in pixels of a row), and the cup put back
  const sample = { x0: 222, y0: 4, x1: 943, y1: 203 };
  const cup = liftCup(cutRect(mockup, RESULTS_ROW_CROPS[1]), { x0: 438, y0: 102, x1: 515, y1: 170 });
  const rows = RESULTS_ROW_CROPS.map((crop) => {
    const row = cutRect(mockup, crop);
    paintOut(row, sample);
    return row;
  });
  const medal = { x0: 120 - 97, y0: 595 - 569, x1: 312 - 97, y1: 750 - 569 };
  const extra = [[-80, [1.0, 0.68, 0.42]], [125, [0.72, 0.68, 0.66]]].map(([degrees, tint]) => {
    const row = { ...rows[1], pixels: Buffer.from(rows[1].pixels) };
    blankCoin(row, { x: 217 - 97, y: 668 - 569, r: 45 }); // the "2"; the game writes the place's number there
    recolour(row, degrees, medal, tint);
    return row;
  });
  for (const row of [...rows, ...extra]) stamp(row, cup);
  [...rows, ...extra].forEach((row, i) => {
    roundCorners(row, RESULTS_ROW_CROPS[0].radius);
    write(resultsRowFile(i + 1), downscale(row, RESULTS_SCALE));
  });

  const { again, home } = RESULTS_BUTTON_CROPS;
  const button = (name, crop, image) => {
    roundCorners(image, crop.radius);
    write(name, downscale(image, RESULTS_SCALE));
  };
  button('results-again.png', again, cutRect(mockup, again));
  button('results-home.png', home, cutRect(mockup, home));
  const blank = cutRect(mockup, again);
  paintOut(blank, { x0: 282 - again.x, y0: 859 - again.y, x1: 682 - again.x, y1: 936 - again.y });
  smoothDown(blank, { x0: 282 - again.x, y0: 852 - again.y, x1: 690 - again.x, y1: 942 - again.y }); // no streaks left by the words
  button('results-blank.png', again, blank);
}

// --- the room code board -----------------------------------------------------------------------------------------------
function buildCodeBoard() {
  const frame = read(RESULTS_FRAME_SOURCE);
  paintOut(frame, CODE_RIBBON_WORDS);
  const tall = tallFrame(frame, CODE_FRAME_EXTRA);
  for (let at = 3; at < tall.pixels.length; at += 4) if (tall.pixels[at] < 64) tall.pixels[at] = 0;
  write(CODE_FRAME_FILE, downscale(tall, RESULTS_SCALE));
}

// --- the dice on the Leave game board --------------------------------------------------------------------------------------
// The artwork's two dice are painted unevenly (the right one is not a possible die at all), so two of the game's own dice are laid over
// them, tilted the same way. Positions are in pixels of the board's original picture; the second is in front, as the artwork has it.
const LEAVE_DICE = [
  { face: 6, x: 845, y: 99, size: 114, degrees: 19 },
  { face: 5, x: 740, y: 103, size: 114, degrees: -18 },
];
const OUTLINE = [74, 22, 8]; // the dark line round everything in the artwork
const OUTLINE_PX = 2.6;

// One face of dice-sheet.png, cut to the die.
function sheetDie(face) {
  const sheet = read('dice-sheet.png');
  const cellW = sheet.width / 3;
  const cellH = sheet.height / 2;
  const col = (face - 1) % 3;
  const row = Math.floor((face - 1) / 3);
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (let y = Math.floor(row * cellH); y < Math.floor((row + 1) * cellH); y++) {
    for (let x = Math.floor(col * cellW); x < Math.floor((col + 1) * cellW); x++) {
      if (sheet.pixels[(y * sheet.width + x) * 4 + 3] > 128) {
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
    }
  }
  return cutRect(sheet, { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
}

// Draws a die over `board`, turned and with a dark outline; each pixel is the average of 4 x 4 spots, so the edges stay smooth.
function layDie({ width, pixels }, { face, x, y, size, degrees }) {
  const die = downscale(sheetDie(face), (size * 2) / sheetDie(face).width);
  const scale = die.width / size;
  const cos = Math.cos((degrees * Math.PI) / 180);
  const sin = Math.sin((degrees * Math.PI) / 180);
  const sample = (px, py) => {
    // a spot of the board, as a spot of the die picture
    const dx = px - x;
    const dy = py - y;
    const u = Math.floor((dx * cos + dy * sin) * scale + die.width / 2);
    const v = Math.floor((dy * cos - dx * sin) * scale + die.height / 2);
    if (u < 0 || v < 0 || u >= die.width || v >= die.height) return null;
    const at = (v * die.width + u) * 4;
    return die.pixels[at + 3] > 128 ? at : null;
  };
  const ring = Array.from({ length: 12 }, (_, i) => [Math.cos((i * Math.PI) / 6) * OUTLINE_PX, Math.sin((i * Math.PI) / 6) * OUTLINE_PX]);
  const reach = Math.ceil(size * 0.75);
  for (let py = y - reach; py <= y + reach; py++) {
    for (let px = x - reach; px <= x + reach; px++) {
      if (py < 0 || px < 0 || px >= width) continue;
      const sum = [0, 0, 0];
      let covered = 0;
      for (let sy = 0; sy < 4; sy++) {
        for (let sx = 0; sx < 4; sx++) {
          const qx = px + (sx + 0.5) / 4 - 0.5;
          const qy = py + (sy + 0.5) / 4 - 0.5;
          const at = sample(qx, qy);
          if (at === null && !ring.some(([ox, oy]) => sample(qx + ox, qy + oy) !== null)) continue;
          covered++;
          for (let c = 0; c < 3; c++) sum[c] += at === null ? OUTLINE[c] : die.pixels[at + c];
        }
      }
      if (!covered) continue;
      const i = (py * width + px) * 4;
      for (let c = 0; c < 3; c++) pixels[i + c] = Math.round((pixels[i + c] * (16 - covered) + sum[c]) / 16);
      pixels[i + 3] = Math.max(pixels[i + 3], Math.round((covered / 16) * 255));
    }
  }
}

function repairLeaveDice(board) {
  for (const die of LEAVE_DICE) layDie(board, die);
}

// --- the two faint dice of the background ----------------------------------------------------------------------------------
// The artwork's pips are jumbled (the left die has eight, the right one a stray sixth), so they are painted out and evenly spaced ones
// painted in: a 4 on the left, a 5 on the right. Positions are measured on a five times enlargement of bg2.png from `origin`;
// `centre` is the face's middle and `up` / `side` lead from it to the pips in the face's corners.
const BACKGROUND_DICE = [
  {
    origin: [105, 135], centre: [430, 360], up: [30, -200], side: [200, 30], middle: false, radius: 45,
    holes: [[475, 163], [635, 362], [397, 585], [220, 347], [345, 347], [470, 300], [498, 367], [343, 472]],
  },
  {
    origin: [805, 150], centre: [376, 333], up: [-19, -173], side: [173, -19], middle: true, radius: 45,
    holes: [[355, 160], [210, 330], [545, 335], [393, 507], [377, 330], [333, 627]],
  },
];
const FAINT_PIP = [0.43, 0.48, 0.69]; // a pip is the face's own colour, this much darker

function repairBackgroundDice({ width, pixels }) {
  for (const die of BACKGROUND_DICE) {
    const spot = ([x, y]) => [die.origin[0] + x / 5, die.origin[1] + y / 5];
    const radius = die.radius / 5;
    // close the face over the old pips: each pixel takes the average of its neighbours, over and over
    const hole = new Set();
    for (const old of die.holes) {
      const [cx, cy] = spot(old);
      const reach = radius + 2.5;
      for (let y = Math.floor(cy - reach); y <= cy + reach; y++) {
        for (let x = Math.floor(cx - reach); x <= cx + reach; x++) if (Math.hypot(x - cx, y - cy) <= reach) hole.add((y * width + x) * 4);
      }
    }
    for (let pass = 0; pass < 700; pass++) {
      for (const i of hole) {
        for (let c = 0; c < 3; c++) pixels[i + c] = Math.round((pixels[i - 4 + c] + pixels[i + 4 + c] + pixels[i - width * 4 + c] + pixels[i + width * 4 + c]) / 4);
      }
    }
    const [cx, cy] = die.centre;
    const [ux, uy] = die.up;
    const [sx, sy] = die.side;
    const pips = [[cx + ux, cy + uy], [cx - ux, cy - uy], [cx + sx, cy + sy], [cx - sx, cy - sy], ...(die.middle ? [die.centre] : [])];
    for (const pip of pips) {
      const [px, py] = spot(pip);
      for (let y = Math.floor(py - radius - 1); y <= py + radius + 1; y++) {
        for (let x = Math.floor(px - radius - 1); x <= px + radius + 1; x++) {
          const cover = Math.max(0, Math.min(1, radius + 0.5 - Math.hypot(x - px, y - py)));
          const i = (y * width + x) * 4;
          for (let c = 0; c < 3; c++) pixels[i + c] = Math.round(pixels[i + c] * (1 - cover * (1 - FAINT_PIP[c])));
        }
      }
    }
  }
}

// --- the private room's lobby --------------------------------------------------------------------------------------------
function buildRoomLobby() {
  const source = read(ROOM_SOURCE);
  const scale = ROOM_ROW_MADE_WIDTH / ROOM_ROW_CROPS.green.w;
  for (const [colour, crop] of Object.entries(ROOM_ROW_CROPS)) {
    const row = cutRect(source, crop);
    write(roomRowFile(colour), downscale(row, scale));
    paintOut(row, ROOM_CHAIR);
    const { x: cx, y: cy, r } = ROOM_WINDOW;
    for (let y = cy - r; y <= cy + r; y++) {
      for (let x = cx - r; x <= cx + r; x++) {
        const at = (y * row.width + x) * 4 + 3;
        row.pixels[at] = Math.round(row.pixels[at] * Math.max(0, Math.min(1, Math.hypot(x - cx, y - cy) - r + 0.5)));
      }
    }
    write(roomRowFile(colour, true), downscale(row, scale));
  }
  for (const [name, crop] of Object.entries(ROOM_BUTTON_CROPS)) write(roomButtonFile(name), downscale(cutRect(source, crop), scale));
}

// --- the die ------------------------------------------------------------------------------------------------------------
const DIE_CELL = 128; // the size of one face's cell in the made sheet
const DIE_PX = 118; // the width the die is made, inside its cell

function buildDice() {
  const sheet = read('dice-sheet.png'); // six dice in two rows of three, on a see-through background
  const cellW = sheet.width / 3;
  const cellH = sheet.height / 2;
  const out = Buffer.alloc(DIE_CELL * 3 * DIE_CELL * 2 * 4);
  for (let face = 0; face < 6; face++) {
    const col = face % 3;
    const row = Math.floor(face / 3);
    // the box round what is not see-through, in this die's cell of the sheet
    let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
    for (let y = Math.floor(row * cellH); y < Math.floor((row + 1) * cellH); y++) {
      for (let x = Math.floor(col * cellW); x < Math.floor((col + 1) * cellW); x++) {
        if (sheet.pixels[(y * sheet.width + x) * 4 + 3] > 40) {
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
      }
    }
    const w = x1 - x0 + 1;
    const h = y1 - y0 + 1;
    const crop = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++) sheet.pixels.copy(crop, y * w * 4, ((y0 + y) * sheet.width + x0) * 4, ((y0 + y) * sheet.width + x0 + w) * 4);
    const small = downscale({ width: w, height: h, pixels: crop }, DIE_PX / w); // every die the same width
    const left = col * DIE_CELL + Math.floor((DIE_CELL - small.width) / 2);
    const top = row * DIE_CELL + Math.floor((DIE_CELL - small.height) / 2);
    for (let y = 0; y < small.height; y++) {
      for (let x = 0; x < small.width; x++) {
        const from = (y * small.width + x) * 4;
        const to = ((top + y) * DIE_CELL * 3 + left + x) * 4;
        for (let c = 0; c < 4; c++) out[to + c] = small.pixels[from + c];
      }
    }
  }
  write('dice.png', { width: DIE_CELL * 3, height: DIE_CELL * 2, pixels: out });
}

// --- the pieces ----------------------------------------------------------------------------------------------------------
const TOKENS = { red: 'Red.png', green: 'Green.png', yellow: 'Yellow.png', blue: 'Blue.png' };
const TOKEN_PX = 192; // the piece's height in the made picture (the pieces are characters on round bases, drawn about 60 px high)

function buildToken(colour, file) {
  const src = read(`../tokens/${file}`);
  // crop to what is not transparent (the pictures have a lot of empty margin)
  let x0 = src.width, y0 = src.height, x1 = 0, y1 = 0;
  for (let y = 0; y < src.height; y++) {
    for (let x = 0; x < src.width; x++) {
      if (src.pixels[(y * src.width + x) * 4 + 3] > 20) {
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
    }
  }
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  const crop = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) src.pixels.copy(crop, y * w * 4, ((y0 + y) * src.width + x0) * 4, ((y0 + y) * src.width + x0 + w) * 4);
  write(`../tokens/token-${colour}.png`, downscale({ width: w, height: h, pixels: crop }, TOKEN_PX / h));
}

for (const [colour, sheet] of Object.entries(SHEETS)) buildBoard(colour, sheet);
buildStrips();
buildSetupPopups();
buildSettingsBoard();
buildCutBoard(LEAVE_BOARD, LEAVE_BOARD_MADE_WIDTH, repairLeaveDice);
buildCutBoard(CHAT_BOARD, CHAT_BOARD_MADE_WIDTH);
buildProfileBoard();
buildResults();
buildCodeBoard();
buildLobbyRows();
buildRoomLobby();
buildPickBoards();
buildDice();
for (const [colour, file] of Object.entries(TOKENS)) buildToken(colour, file);
const bg = read('bg2.png');
repairBackgroundDice(bg);
write('bg-small.png', downscale(bg, 0.5));
