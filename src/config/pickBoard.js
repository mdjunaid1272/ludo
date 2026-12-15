// The pictures of the colour step of Player vs Computer and of Local Multiplayer (img/UI boards), as made by tools/buildElements.mjs into
// img/elements/<name>: the artwork cut to `crop` (pixels of the original) and scaled to MADE_WIDTH wide. The title and the line under it are
// part of each picture, and its middle is empty for the four colour buttons.
// Player vs Computer's line says "N players: pick your colour" but the artwork has "2 players" in it, and the number of players is chosen
// in the step before: the builder erases that digit (`digitBox`) and the game writes the right one in its place (`digit`).
export const PICK_BOARD_MADE_WIDTH = 1000;

function pickBoard({ source, name, crop, body, middle, digitBox = null, digit = null }) {
  const scale = PICK_BOARD_MADE_WIDTH / crop.w;
  const at = (x, y) => ({ x: (x - crop.x) * scale, y: (y - crop.y) * scale });
  return {
    source: `../UI boards/${source}`, // from img/elements
    name, // the made file, in img/elements
    crop,
    height: Math.round(crop.h * scale),
    // the board itself, without the leaves and the crown round it: the game draws that as wide as its ordinary panel
    bodyWidth: Math.round(body * scale),
    // The box (original pixels) the builder erases: every row of it gets the colour of the ribbon just left of it.
    digitBox,
    // where the game writes the number: its middle and the height of the artwork's digit (made-picture pixels)
    digit: digit && { ...at(digit.x, digit.y), h: digit.h * scale },
    // The empty middle of the board: the colour buttons go in a row of this width, at this height (made-picture pixels), and a line of
    // status text (how many colours are chosen) goes under them.
    row: { ...at(middle, 560), w: 1190 * scale },
    status: at(middle, 725),
  };
}

export const PICK_BOARDS = {
  computer: pickBoard({
    source: 'Colorful Ludo Player Selection Board.png', // 1627 x 967
    name: 'pick-board.png',
    crop: { x: 77, y: 0, w: 1473, h: 948 }, // without the empty margin round the board
    body: 1455,
    middle: 812,
    digitBox: { x0: 405, y0: 350, x1: 450, y1: 400 },
    digit: { x: 426, y: 376, h: 40 },
  }),
  local: pickBoard({
    source: 'Colorful Local Multiplayer Game Board.png', // 1628 x 966
    name: 'pick-board-local.png',
    crop: { x: 71, y: 0, w: 1486, h: 950 },
    body: 1468,
    middle: 813,
  }),
  // Play Online's board says "Play Online / Pick your colour": nothing to write on it, the four colours go in the middle.
  online: pickBoard({
    source: 'Play Online Color Game Board.png', // 1568 x 1003
    name: 'pick-board-online.png',
    crop: { x: 90, y: 0, w: 1388, h: 972 },
    body: 1372,
    middle: 783,
  }),
};
