// The rows of the "Looking for players" screen of Play Online, cut from one picture of img/UI boards ("Glossy Game Lobby Player Panels") by
// tools/buildElements.mjs:
//   lobby-row-<colour>.png  a filled seat: the picture's red row with its avatar window see-through and its name and "YOU" tag painted out,
//                           in each seat colour. The game draws the player's avatar behind the window and writes the name.
//   lobby-you.png           the picture's "YOU" tag on its own, put on your own row only
//   lobby-row-search.png    an empty seat: the "SEARCHING..." row with its spinner painted out (the game draws one that turns)
export const LOBBY_SOURCE = '../UI boards/Glossy Game Lobby Player Panels.png'; // from img/elements
export const LOBBY_MADE_WIDTH = 900;

const PLAYER_CROP = { x: 56, y: 103, w: 1300, h: 257 };
const SEARCH_CROP = { x: 49, y: 370, w: 1319, h: 213 };
const PILL_CROP = { x: 371, y: 238, w: 188, h: 66 };

// Original-picture pixels to made-picture pixels (from the made picture's top left corner).
const placer = (crop) => {
  const scale = LOBBY_MADE_WIDTH / crop.w;
  return { scale, at: (x, y) => ({ x: (x - crop.x) * scale, y: (y - crop.y) * scale }), height: Math.round(crop.h * scale) };
};
const player = placer(PLAYER_CROP);
const search = placer(SEARCH_CROP);

const AVATAR = { cx: 221.5, cy: 227, r: 98 }; // the inside of the gold ring round the avatar (original pixels)

export const LOBBY_PLAYER_ROW = {
  crop: PLAYER_CROP,
  height: player.height,
  // Boxes (original pixels) painted over: every row of the box gets the colour of that row at column `from`.
  erase: [{ x0: 338, x1: 640, y0: 135, y1: 325, from: 660 }], // the name "JUNA" and the "YOU" tag
  hole: AVATAR, // made see-through
  avatar: { ...player.at(AVATAR.cx, AVATAR.cy), r: AVATAR.r * player.scale },
  // where the name is written (left end, middle), and how wide and tall it may be; with the tag it stands higher
  name: { ...player.at(352, 190), maxW: 620 * player.scale, h: 76 * player.scale },
  nameAlone: { ...player.at(352, 229) },
  subtitle: { ...player.at(352, 268), h: 46 * player.scale },
  pill: { ...player.at(PILL_CROP.x, PILL_CROP.y), w: PILL_CROP.w * player.scale, h: PILL_CROP.h * player.scale },
};

export const LOBBY_PILL = { crop: PILL_CROP, name: 'lobby-you.png' };

export const LOBBY_SEARCH_ROW = {
  crop: SEARCH_CROP,
  height: search.height,
  name: 'lobby-row-search.png',
  erase: [{ x0: 140, x1: 265, y0: 405, y1: 545, from: 285 }], // the spinner
  spinner: { ...search.at(203, 476), r: 44 * search.scale, dot: 9.5 * search.scale },
};

// The seat colours' rows: the red of the picture is turned to each colour's hue (value scaled so white text stays readable).
export const LOBBY_ROW_COLOURS = {
  red: null, // as drawn
  green: { hue: 128, value: 0.82 },
  yellow: { hue: 46, value: 0.94 },
  blue: { hue: 218, value: 1 },
};
export const lobbyRowFile = (colour) => `lobby-row-${colour}.png`;
