// The private room's lobby pictures, cut from img/elements/"Glossy Multiplayer Lobby UI Assets .png" by tools/buildElements.mjs:
//   room-row-<colour>.png        a free seat (with the empty chair)
//   room-row-<colour>-taken.png  a taken seat: the chair painted out and the round window cut through, for the avatar behind it
//   room-add.png, room-start.png, room-leave.png   the buttons
export const ROOM_SOURCE = 'Glossy Multiplayer Lobby UI Assets .png'; // in img/elements
export const ROOM_ROW_MADE_WIDTH = 900;

// Rectangles in the source picture.
export const ROOM_ROW_CROPS = {
  green: { x: 25, y: 64, w: 1051, h: 212 },
  yellow: { x: 1095, y: 64, w: 1051, h: 212 },
  red: { x: 25, y: 293, w: 1051, h: 212 },
  blue: { x: 1095, y: 293, w: 1051, h: 212 },
};
export const ROOM_BUTTON_CROPS = {
  add: { x: 28, y: 529, w: 719, h: 180 },
  start: { x: 761, y: 529, w: 670, h: 180 },
  leave: { x: 1442, y: 529, w: 701, h: 180 },
};
// In a row's own pixels of the source.
export const ROOM_WINDOW = { x: 232, y: 108, r: 67 };
export const ROOM_CHAIR = { x0: 828, y0: 34, x1: 982, y1: 182 };

const SCALE = ROOM_ROW_MADE_WIDTH / ROOM_ROW_CROPS.green.w;
// The same places in made pixels, from a row's top left corner.
export const ROOM_ROW = {
  height: Math.round(ROOM_ROW_CROPS.green.h * SCALE),
  window: { x: ROOM_WINDOW.x * SCALE, y: ROOM_WINDOW.y * SCALE, r: ROOM_WINDOW.r * SCALE },
  text: { x: 388 * SCALE, middle: 106 * SCALE, name: 62 * SCALE, status: 40 * SCALE, apart: 34 * SCALE, freeWidth: 430 * SCALE, takenWidth: 600 * SCALE },
};

export const roomRowFile = (colour, taken) => `room-row-${colour}${taken ? '-taken' : ''}.png`;
export const roomButtonFile = (name) => `room-${name}.png`;
