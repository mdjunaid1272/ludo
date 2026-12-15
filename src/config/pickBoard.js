// The picture of the colour step of Player vs Computer (img/UI boards), as made by tools/buildElements.mjs into img/elements/pick-board.png:
// the artwork cut to `crop` (pixels of the original) and scaled to MADE_WIDTH wide. The title and the line "N players: pick your colour" are
// part of the picture, and its middle is empty for the four colour buttons. The line says "2 players" in the artwork, but the number of
// players is chosen in the step before, so the builder erases that digit and the game writes the right one in its place.
export const PICK_BOARD_MADE_WIDTH = 1000;

const CROP = { x: 77, y: 0, w: 1473, h: 948 }; // the whole board, without the empty margin round it (the picture is 1627 x 967)
const SCALE = PICK_BOARD_MADE_WIDTH / CROP.w;
const at = (x, y) => ({ x: (x - CROP.x) * SCALE, y: (y - CROP.y) * SCALE });

export const PICK_BOARD = {
  source: '../UI boards/Colorful Ludo Player Selection Board.png', // from img/elements
  name: 'pick-board.png', // the made file, in img/elements
  crop: CROP,
  height: Math.round(CROP.h * SCALE),
  // the board itself, without the leaves and the crown round it: the game draws that as wide as its ordinary panel
  bodyWidth: Math.round(1455 * SCALE),
  // The digit of the line under the title, in the original's pixels: the box the builder erases (every row of it gets the colour of the
  // ribbon just left of it), and where the game writes the number (its middle and the height of the artwork's digit).
  digitBox: { x0: 405, y0: 350, x1: 450, y1: 400 },
  digit: { ...at(426, 376), h: 40 * SCALE },
  // The empty middle of the board: the colour buttons go in a row of this width, at this height (made-picture pixels).
  row: { ...at(812, 560), w: 1190 * SCALE },
};
