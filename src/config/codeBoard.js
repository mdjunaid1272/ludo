// The "Join room" board of the room code screen: the Final Result frame made taller, with the ribbon's words painted out
// (tools/buildElements.mjs makes img/elements/code-frame.png). The game writes its own words and draws the slots and keys on it.
import { RESULTS_FRAME_CROP, RESULTS_MADE_WIDTH } from './resultsBoard.js';

export const CODE_FRAME_FILE = 'code-frame.png';
export const CODE_FRAME_EXTRA = 690; // rows of the original frame added
export const CODE_RIBBON_WORDS = { x0: 402, y0: 128, x1: 1142, y1: 243 }; // "Final Result", in the original picture

const SCALE = RESULTS_MADE_WIDTH / RESULTS_FRAME_CROP.w;
const CENTRE_X = 767;
const COLUMNS = 5;
const KEY = { w: 218, h: 165, gapX: 22, gapY: 20, firstY: 720 };
const SLOT = { w: 180, h: 180, gap: 40, y: 505 };
const ACTION = { w: 370, h: 165, gap: 34, y: 1480 };

// Where everything goes, in made pixels from the board's top left corner: centres, and w / h.
export function codeGeometry(slots, keys) {
  const x = (originalX) => (originalX - RESULTS_FRAME_CROP.x) * SCALE;
  const spread = (i, count, w, gap) => x(CENTRE_X + (i - (count - 1) / 2) * (w + gap));
  const sized = (cx, cy, w, h) => ({ x: cx, y: cy * SCALE, w: w * SCALE, h: h * SCALE });
  return {
    width: RESULTS_MADE_WIDTH,
    height: Math.round((RESULTS_FRAME_CROP.h + CODE_FRAME_EXTRA) * SCALE),
    title: { x: x(CENTRE_X), y: 184 * SCALE, size: 88 * SCALE },
    caption: { x: x(CENTRE_X), y: 368 * SCALE, size: 56 * SCALE },
    slots: Array.from({ length: slots }, (_, i) => sized(spread(i, slots, SLOT.w, SLOT.gap), SLOT.y, SLOT.w, SLOT.h)),
    keys: Array.from({ length: keys }, (_, i) => sized(spread(i % COLUMNS, COLUMNS, KEY.w, KEY.gapX), KEY.firstY + Math.floor(i / COLUMNS) * (KEY.h + KEY.gapY), KEY.w, KEY.h)),
    actions: [0, 1, 2].map((i) => sized(spread(i, 3, ACTION.w, ACTION.gap), ACTION.y, ACTION.w, ACTION.h)),
    keyFont: 90 * SCALE,
    actionFont: 66 * SCALE,
    slotFont: 110 * SCALE,
  };
}
