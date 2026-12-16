// The pictures of the Final Results dialog, as made by tools/buildElements.mjs into img/elements:
//   results-frame-<2|3|4>.png  the empty frame ("Glossy Cartoon Final Result Frame.png"), made taller for that many players
//   results-row-<1..4>.png     one row per finishing position, cut from "Glossy Final Results Game Panel mockup.png" with the sample
//                              picture and name painted out (3rd and 4th are the 2nd row in other colours)
//   results-again.png, results-home.png   the two buttons of the mockup
//   results-blank.png          the green button without its words, for the online game's Rematch / Waiting for host
// All of them are made at the same scale, and the positions below are in made pixels.
export const RESULTS_MADE_WIDTH = 900;

export const RESULTS_FRAME_SOURCE = '../UI boards/Glossy Cartoon Final Result Frame.png'; // from img/elements
export const RESULTS_MOCKUP_SOURCE = '../UI boards/Glossy Final Results Game Panel mockup.png';
export const RESULTS_COUNTS = [2, 3, 4];

// The frame's picture without the see-through margin, in pixels of the original.
export const RESULTS_FRAME_CROP = { x: 57, y: 0, w: 1421, h: 1008 };
const SCALE = RESULTS_MADE_WIDTH / RESULTS_FRAME_CROP.w;

// Rectangles in the mockup: the two rows, the buttons.
export const RESULTS_ROW_CROPS = [
  { x: 97, y: 338, w: 1189, h: 207, radius: 52 },
  { x: 97, y: 569, w: 1189, h: 207, radius: 52 },
];
export const RESULTS_BUTTON_CROPS = {
  again: { x: 107, y: 813, w: 606, h: 173, radius: 75 },
  home: { x: 728, y: 813, w: 547, h: 173, radius: 72 },
};

// The stacking inside the frame, in the originals' pixels.
const CENTRE_X = 767;
const TOP = 345; // just under the ribbon
const ROOM = 570; // the height the frame has for rows and buttons as it is drawn
const ROW_H = 207;
const ROW_GAP = 22;
const BUTTONS_GAP = 34;
const BUTTON_H = 173;
const BUTTON_SPACE = 18;

const needed = (count) => count * ROW_H + (count - 1) * ROW_GAP + BUTTONS_GAP + BUTTON_H;

// How many rows of the original frame are added for `count` players.
export const resultsFrameExtra = (count) => Math.max(0, needed(count) - ROOM);

// Where everything goes on the made board for `count` players: centres from its top left corner.
export function resultsGeometry(count) {
  const extra = resultsFrameExtra(count);
  const top = TOP + (ROOM + extra - needed(count)) / 2;
  const x = (originalX) => (originalX - RESULTS_FRAME_CROP.x) * SCALE;
  const rowY = (i) => (top + i * (ROW_H + ROW_GAP) + ROW_H / 2) * SCALE;
  const buttonY = (top + needed(count) - BUTTON_H / 2) * SCALE;
  const { again, home } = RESULTS_BUTTON_CROPS;
  const pair = again.w + BUTTON_SPACE + home.w;
  const left = CENTRE_X - pair / 2;
  const rowLeft = CENTRE_X - RESULTS_ROW_CROPS[0].w / 2;
  // a point of the first mockup row, from the row's left edge
  const inRow = (mockupX) => x(rowLeft + mockupX - RESULTS_ROW_CROPS[0].x);
  return {
    width: RESULTS_MADE_WIDTH,
    height: Math.round((RESULTS_FRAME_CROP.h + extra) * SCALE),
    centreX: x(CENTRE_X),
    rowY,
    buttonY,
    buttons: {
      again: { x: x(left + again.w / 2), w: again.w * SCALE, h: again.h * SCALE },
      home: { x: x(left + pair - home.w / 2), w: home.w * SCALE, h: home.h * SCALE },
    },
    // inside a row; the y values are offsets from the row's centre
    medal: { x: inRow(218), y: -3 * SCALE, size: 80 * SCALE },
    avatar: { x: inRow(423), y: 0, size: 176 * SCALE },
    name: { x: inRow(545), y: -37 * SCALE, size: 52 * SCALE, maxWidth: 505 * SCALE },
    place: { x: inRow(628), y: 37 * SCALE, size: 44 * SCALE },
    // the words on the blank button, from its centre (right of the arrows)
    blankLabel: { x: 80 * SCALE, size: 52 * SCALE, maxWidth: 395 * SCALE },
  };
}

export const resultsFrameFile = (count) => `results-frame-${count}.png`;
export const resultsRowFile = (position) => `results-row-${position}.png`;
