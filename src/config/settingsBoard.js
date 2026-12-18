// The picture of the Settings screen (img/UI boards), as made by tools/buildElements.mjs into img/elements/settings-board.png: the artwork
// cut to `crop` (pixels of the original) and scaled to MADE_WIDTH wide. The title, the two row labels and their icons are part of the
// picture. The two controls in it only show one state (ON, ON), so the game draws its own controls over them. The artwork also has a
// Difficulty row; the computer always plays hard now, so the builder paints that row out (DIFFICULTY_ROW).
export const SETTINGS_BOARD_MADE_WIDTH = 1000;

const CROP = { x: 49, y: 6, w: 1352, h: 1035 }; // the whole board, without the empty margin round it (the picture is 1452 x 1083)
const SCALE = SETTINGS_BOARD_MADE_WIDTH / CROP.w;

// A control's rectangle in the original picture, as { x, y } centre and { w, h }, turned into made-picture pixels from its top left corner.
const control = (x, y, w, h) => ({ x: (x - CROP.x) * SCALE, y: (y - CROP.y) * SCALE, w: w * SCALE, h: h * SCALE });

// The right die of the artwork has four spots, the left one has five: the spot at the corner opposite its top one is missing. The picture
// builder paints it (in the original's pixels: centre, radius and colour, like the die's other spots), unless that place is no longer blank.
export const MISSING_DIE_PIP = { x: 794.4, y: 117, radius: 9.6, color: [5, 2, 2] };

// The Difficulty row of the artwork, in its pixels: painted over with the blue of the panel. The row's lower edge runs on behind the
// pawns' heads, so it is painted over in a second box that shades from the blue above to the blue below and stops short of the pawns.
export const DIFFICULTY_ROW = [
  { x0: 200, y0: 652, x1: 1252, y1: 782 },
  { x0: 247, y0: 783, x1: 1203, y1: 800, down: true },
];

export const SETTINGS_BOARD = {
  source: '../UI boards/Colorful Cartoon Settings Panel.png', // from img/elements
  name: 'settings-board.png', // the made file, in img/elements
  crop: CROP,
  height: Math.round(CROP.h * SCALE),
  // The ON / OFF buttons, one for each of the rows of settingsRows.js.
  controls: {
    sound: control(1018, 429.5, 366, 103),
    music: control(1018, 578.5, 366, 101),
  },
};
