// The picture of the "Your profile" popup (img/UI boards), as made by tools/buildElements.mjs into img/elements/profile-board.png: the artwork
// cut to `crop` (pixels of the original) and scaled to MADE_WIDTH wide. The title, the pill for the name, the field, and the Cancel and Save buttons
// are part of the picture. What belongs to the player is taken out of it when it is made, and the game puts the real thing there:
//   - the giraffe: the round window of the picture is made see-through (`HOLE`) and the player's own avatar is drawn behind it
//   - the name in the pill, the typed text in the field and its "9/16" counter: painted over with the colour next to them (`ERASE`)
export const PROFILE_BOARD_MADE_WIDTH = 1000;

const CROP = { x: 26, y: 10, w: 1200, h: 1232 }; // the whole popup without the see-through margin round it (the picture is 1254 x 1254)
const SCALE = PROFILE_BOARD_MADE_WIDTH / CROP.w;

// Original-picture pixels to made-picture pixels.
const at = (x, y) => ({ x: (x - CROP.x) * SCALE, y: (y - CROP.y) * SCALE });
const box = (x, y, w, h) => ({ ...at(x, y), w: w * SCALE, h: h * SCALE }); // centre and size

// Boxes (original pixels) the builder paints over: every row of the box gets the colour of that row at column `from`, just outside the box.
export const PROFILE_ERASE = [
  { x0: 425, x1: 830, y0: 660, y1: 742, from: 410 }, // the name "USER973" in the pill
  { x0: 300, x1: 640, y0: 800, y1: 902, from: 296 }, // the typed name "User973" in the field
  { x0: 960, x1: 1075, y0: 845, y1: 900, from: 950 }, // its counter "9/16"
];

// The giraffe's window: the round part of the picture inside the gold ring, above the pill, becomes see-through (original pixels).
export const PROFILE_HOLE = { cx: 626.5, cy: 510, r: 168, bottom: 646 };

export const PROFILE_BOARD = {
  source: '../UI boards/Glossy Blue-Gold Profile Panel.png', // from img/elements
  name: 'profile-board.png', // the made file, in img/elements
  crop: CROP,
  height: Math.round(CROP.h * SCALE),
  // The player's picture: its middle and the radius of the window (it is drawn a little bigger than the window, behind the picture's ring).
  avatar: { ...at(PROFILE_HOLE.cx, PROFILE_HOLE.cy), r: PROFILE_HOLE.r * SCALE },
  // The name in the pill: its middle, and how wide it may be.
  nameText: { ...at(626.5, 703), maxW: 540 * SCALE, h: 70 * SCALE },
  // The text box laid over the field (it has no frame of its own), the counter's right end, and the line for the reason a name is refused.
  field: box(637.5, 850, 675, 100),
  counter: at(1065, 872),
  note: at(190, 931),
  noteMaxW: 880 * SCALE,
  buttons: {
    cancel: box(383, 1028, 440, 120),
    save: box(871, 1028, 440, 120),
  },
  // The whole of the picture's Save button: dimmed while the name is not allowed.
  saveShape: box(871, 1028, 461, 148),
};
