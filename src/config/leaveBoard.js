// The picture of the "Leave game?" question (img/UI boards), as made by tools/buildElements.mjs into img/elements/leave-board.png: the
// artwork cut to `crop` (pixels of the original) and scaled to MADE_WIDTH wide. The title, the message and both buttons (Keep playing, Leave)
// are part of the picture, so the dialog only lays tap areas over them.
export const LEAVE_BOARD_MADE_WIDTH = 1000;

const CROP = { x: 80, y: 0, w: 1412, h: 980 }; // the whole board without the see-through margin round it (the picture is 1568 x 1003)
const SCALE = LEAVE_BOARD_MADE_WIDTH / CROP.w;

// A button's rectangle in the original picture, as { x, y } centre and { w, h }, turned into made-picture pixels from its top left corner.
const button = (x, y, w, h) => ({ x: (x - CROP.x) * SCALE, y: (y - CROP.y) * SCALE, w: w * SCALE, h: h * SCALE });

export const LEAVE_BOARD = {
  source: '../UI boards/Colorful Leave Game Dialog UI .png', // from img/elements
  name: 'leave-board.png', // the made file, in img/elements
  crop: CROP,
  height: Math.round(CROP.h * SCALE),
  buttons: {
    keep: button(523.5, 631, 560, 165),
    leave: button(1089, 631, 475, 165),
  },
};
