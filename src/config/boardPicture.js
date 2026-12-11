// Facts about the board pictures (img/elements/board-<colour>.png) that both the picture builder (tools/buildElements.mjs) and the game share.

// The picture shows the 15 x 15 cells and a little more round them (the artwork's yards and track ends reach a bit outside the grid).
// This is how much more, in cells, on every side. The picture is drawn that much bigger than the board, so the cells still line up.
export const BOARD_MARGIN_CELLS = 0.3125;

// How many cells wide and high the whole picture is.
export const PICTURE_CELLS = 15 + 2 * BOARD_MARGIN_CELLS;


// There is one board picture for each colour a person can have, with that colour's yard bottom left. These are the yard colours of each,
// clockwise from the bottom left: bottom left, top left, top right, bottom right.
export const BOARD_YARDS = {
  red: ['red', 'green', 'yellow', 'blue'],
  blue: ['blue', 'yellow', 'green', 'red'],
  yellow: ['yellow', 'blue', 'red', 'green'],
  green: ['green', 'red', 'blue', 'yellow'],
};

// Cells whose safe-cell star is already part of the artwork, so the game does not draw its own star on top: the four star cells, and
// the start cell of the yellow path (wherever the board of `colour` has it). [column, row] as on screen (the picture is never turned).
const START_ON_SCREEN = [[6, 13], [1, 6], [8, 1], [13, 8]]; // bottom left, top left, top right, bottom right, like BOARD_YARDS
export const pictureStarCells = (colour) => [[6, 2], [12, 6], [2, 8], [8, 12], START_ON_SCREEN[BOARD_YARDS[colour].indexOf('yellow')]];
