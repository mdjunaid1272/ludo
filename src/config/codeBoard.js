// The "Join room" board of the room code screen: the Final Result frame made taller, with the ribbon's words painted out
// (tools/buildElements.mjs makes img/elements/code-frame.png). The game writes its own words and draws the code boxes and buttons on it.
import { RESULTS_FRAME_CROP, RESULTS_MADE_WIDTH } from './resultsBoard.js';

export const CODE_FRAME_FILE = 'code-frame.png';
export const CODE_FRAME_EXTRA = 0; // rows of the original frame added
export const CODE_RIBBON_WORDS = { x0: 402, y0: 128, x1: 1142, y1: 243 }; // "Final Result", in the original picture

const SCALE = RESULTS_MADE_WIDTH / RESULTS_FRAME_CROP.w;
const CENTRE_X = 767;
const SLOT = { w: 180, h: 180, gap: 40, y: 525 };
const ACTION = { w: 370, h: 150, gap: 60, y: 790 };
const HINT_Y = 665;

// Where everything goes, in made pixels from the board's top left corner: centres, and w / h.
export function codeGeometry(slots) {
  const x = (originalX) => (originalX - RESULTS_FRAME_CROP.x) * SCALE;
  const spread = (i, count, w, gap) => x(CENTRE_X + (i - (count - 1) / 2) * (w + gap));
  const sized = (cx, cy, w, h) => ({ x: cx, y: cy * SCALE, w: w * SCALE, h: h * SCALE });
  return {
    width: RESULTS_MADE_WIDTH,
    height: Math.round((RESULTS_FRAME_CROP.h + CODE_FRAME_EXTRA) * SCALE),
    title: { x: x(CENTRE_X), y: 184 * SCALE, size: 88 * SCALE },
    caption: { x: x(CENTRE_X), y: 368 * SCALE, size: 56 * SCALE },
    slots: Array.from({ length: slots }, (_, i) => sized(spread(i, slots, SLOT.w, SLOT.gap), SLOT.y, SLOT.w, SLOT.h)),
    hint: { x: x(CENTRE_X), y: HINT_Y * SCALE, size: 40 * SCALE },
    actions: [0, 1].map((i) => sized(spread(i, 2, ACTION.w, ACTION.gap), ACTION.y, ACTION.w, ACTION.h)),
    actionFont: 66 * SCALE,
    slotFont: 110 * SCALE,
  };
}
