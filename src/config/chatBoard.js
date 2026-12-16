// The picture of the quick chat panel (img/UI boards), as made by tools/buildElements.mjs into img/elements/chat-board.png: the artwork cut
// to `crop` (pixels of the original) and scaled to CHAT_BOARD_MADE_WIDTH wide. The titles, the messages, the reactions, the emojis and the
// close button are all part of the picture, so the panel only lays tap areas over them.
export const CHAT_BOARD_MADE_WIDTH = 900;

const CROP = { x: 6, y: 3, w: 1242, h: 1230 }; // the whole board without the see-through margin round it (the picture is 1254 x 1254)
const SCALE = CHAT_BOARD_MADE_WIDTH / CROP.w;

// A button given by its edges in the original picture, as its centre { x, y } and size { w, h } in made-picture pixels from the top left.
const box = (x0, y0, x1, y1) => ({ x: ((x0 + x1) / 2 - CROP.x) * SCALE, y: ((y0 + y1) / 2 - CROP.y) * SCALE, w: (x1 - x0) * SCALE, h: (y1 - y0) * SCALE });

export const CHAT_BOARD = {
  source: '../UI boards/Colorful Quick Chat Game Panel .png', // from img/elements
  name: 'chat-board.png', // the made file, in img/elements
  crop: CROP,
  height: Math.round(CROP.h * SCALE),
  close: box(1083, 72, 1193, 182),
  // one for each entry of REACTIONS, by id
  buttons: {
    gg: box(101, 290, 615, 426),
    nice: box(638, 290, 1147, 426),
    wp: box(98, 443, 615, 584),
    hello: box(638, 443, 1147, 584),
    laugh: box(90, 690, 613, 828),
    celebrate: box(640, 690, 1160, 828),
    joy: box(108, 936, 300, 1110),
    love: box(322, 936, 505, 1110),
    cool: box(532, 936, 722, 1110),
    cry: box(742, 936, 930, 1110),
    party: box(955, 936, 1140, 1110),
  },
};
