import { FINISHED, positionFor, IN_YARD } from './path.js';

export const tokenKey = (color, index) => `${color}-${index}`;

const STACK_RADIUS = 0.26; // grid units: how far stacked tokens fan out from the cell centre

// Pure layout: where each token sits, in grid units, and at what scale.
// Tokens sharing a track cell (any colour) are shrunk and fanned out so none is hidden.
// `tokens` is { color: [progress x4] }. Returns Map<tokenKey, { gx, gy, scale }>.
// A piece waiting in its yard is drawn this much bigger, to cover the piece-shaped shadow in the board picture.
export const YARD_SCALE = 1.45;

// The tokens grouped by the cell they share: yard and finished tokens each stand alone.
function groupTokens(tokens) {
  const groups = new Map();
  for (const [color, list] of Object.entries(tokens)) {
    list.forEach((progress, index) => {
      const { gx, gy } = positionFor(color, progress, index);
      const shareable = progress >= 0 && progress < FINISHED;
      const groupKey = shareable ? `${gx},${gy}` : tokenKey(color, index);
      if (!groups.has(groupKey)) groups.set(groupKey, []);
      groups.get(groupKey).push({ key: tokenKey(color, index), gx, gy, inYard: progress === IN_YARD });
    });
  }
  return [...groups.values()];
}

// Cells with this many tokens or more get a small count above them.
export const STACK_NOTE_FROM = 2;

// The cells holding STACK_NOTE_FROM or more tokens: [{ gx, gy, count }], so the game can say how many are stacked there.
export function stackedCells(tokens) {
  return groupTokens(tokens)
    .filter((group) => group.length >= STACK_NOTE_FROM)
    .map((group) => ({ gx: group[0].gx, gy: group[0].gy, count: group.length }));
}

export function computeTokenSlots(tokens) {
  const slots = new Map();
  for (const group of groupTokens(tokens)) {
    const n = group.length;
    const scale = group[0].inYard ? YARD_SCALE : n === 1 ? 1 : n === 2 ? 0.7 : 0.55;
    group.forEach(({ key, gx, gy }, k) => {
      const angle = (2 * Math.PI * k) / n - Math.PI / 2;
      const r = n > 1 ? STACK_RADIUS : 0;
      slots.set(key, { gx: gx + Math.cos(angle) * r, gy: gy + Math.sin(angle) * r, scale });
    });
  }
  return slots;
}
