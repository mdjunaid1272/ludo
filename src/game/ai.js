import { FINISHED, IN_YARD, LAST_TRACK_STEP, SAFE_INDICES, START_INDEX, TRACK_LENGTH, absIndexFor } from './path.js';

// Computer players. Pure functions over a GameState: they only read it, never change it.
//
// Every move is judged by what it does to the position: how far the tokens get, what is captured, and the chance that each of
// the computer's tokens is captured before its next turn. The levels differ in how much of that they look at and how often
// they slip:
//
//   easy   - mostly moves at random; it takes a capture now and then, and never thinks about safety.
//   normal - takes every capture and every token it can bring home, and keeps an eye on danger, but now and then
//            just plays any move.
//   hard   - always the best-scoring move: captures, keeps its tokens out of reach, and follows yours to strike next turn.
//
// Measured win rates are asserted in tests/ai.test.js.

export const LEVELS = ['easy', 'normal', 'hard'];

const WEIGHTS = {
  // risk: how much a token's chance of being captured counts (1 = fully). chase: points for ending up behind an opponent's
  // token. slip: the chance of playing any move when there is nothing to capture or bring home.
  normal: { risk: 0.65, chase: 0, slip: 0.22 },
  hard: { risk: 1, chase: 3, slip: 0 },
};
const EASY_CAPTURES = 0.35; // how often easy notices that it can capture

const OUT_BONUS = 14; // what being out of the yard is worth, on top of the steps walked
const LANE_BONUS = 10; // in the home column nothing can reach a token
const HOME_BONUS = 25;
const CAPTURE = 1.3; // a captured token's worth, to the capturer
const EXTRA_ROLL = 10;

// Picks which token to move for the current roll. Returns a token index, or null if there is no legal move.
// `rng` returns a number in [0, 1); inject one for repeatable choices.
// level is a level name, or a weights object (used to tune the AI).
export function chooseMove(state, level = 'normal', rng = Math.random) {
  const moves = state.legalMoves();
  if (moves.length === 0) return null;
  if (moves.length === 1) return moves[0];
  const any = () => moves[Math.floor(rng() * moves.length)];

  if (level === 'easy') {
    const captures = moves.filter((index) => outcome(state, index).captured.length > 0);
    return captures.length > 0 && rng() < EASY_CAPTURES ? captures[0] : any();
  }

  const weights = typeof level === 'object' ? level : (WEIGHTS[level] ?? WEIGHTS.normal);
  const me = state.currentPlayer;
  const options = moves.map((index) => ({ index, ...outcome(state, index) }));
  const obvious = options.some((o) => o.captured.length > 0 || o.to === FINISHED);
  if (!obvious && weights.slip && rng() < weights.slip) return any();

  const before = worth(state, me, state.tokens, weights);
  let best = options[0];
  let bestScore = -Infinity;
  for (const option of options) {
    let score = worth(state, me, option.tokens, weights) - before;
    for (const { progress } of option.captured) score += (progress + OUT_BONUS) * CAPTURE;
    if (option.captured.length > 0 || option.to === FINISHED) score += EXTRA_ROLL;
    score += weights.chase * preyAhead(state, me, option.tokens, option.to);
    if (score > bestScore) {
      best = option;
      bestScore = score;
    }
  }
  return best.index;
}

// The tokens of everybody as they would be after moving `index`, and what that captures.
function outcome(state, index) {
  const me = state.currentPlayer;
  const from = state.tokens[me][index];
  const to = from === IN_YARD ? 0 : from + state.roll;
  const tokens = Object.fromEntries(state.players.map((p) => [p, [...state.tokens[p]]]));
  tokens[me][index] = to;
  const captured = [];
  const abs = absIndexFor(me, to);
  if (abs !== null && !SAFE_INDICES.has(abs)) {
    for (const other of state.players) {
      if (other === me) continue;
      tokens[other].forEach((progress, i) => {
        if (absIndexFor(other, progress) !== abs) return;
        captured.push({ player: other, progress });
        tokens[other][i] = IN_YARD;
      });
    }
  }
  return { to, tokens, captured };
}

// How good `me`'s tokens stand: the way walked, less what may be lost to capture.
function worth(state, me, tokens, weights) {
  let sum = 0;
  for (const progress of tokens[me]) {
    if (progress === IN_YARD) continue;
    const value = progress + OUT_BONUS;
    sum += value;
    if (progress > LAST_TRACK_STEP) sum += LANE_BONUS;
    if (progress === FINISHED) sum += HOME_BONUS;
    sum -= weights.risk * captureChance(state, me, tokens, progress) * value;
  }
  return sum;
}

// The chance (0 to 1) that some opponent can capture the token of `me` at `progress` with their next roll.
function captureChance(state, me, tokens, progress) {
  const abs = absIndexFor(me, progress);
  if (abs === null || SAFE_INDICES.has(abs)) return 0;
  // with blockades on, two tokens together cannot be landed on
  if (state.rules?.blockades && tokens[me].filter((p) => absIndexFor(me, p) === abs).length >= 2) return 0;
  let escape = 1;
  for (const other of state.players) {
    if (other === me || state.isOut?.(other)) continue;
    const rolls = new Set(); // the die values that would let this opponent hit the token
    let fromYard = false;
    for (const p of tokens[other]) {
      if (p === IN_YARD) {
        // a 6 to come out, then the right number with the extra roll
        const ahead = (abs - START_INDEX[other] + TRACK_LENGTH) % TRACK_LENGTH;
        if (ahead >= 1 && ahead <= 6) fromYard = true;
        continue;
      }
      const theirAbs = absIndexFor(other, p);
      if (theirAbs === null) continue;
      const distance = (abs - theirAbs + TRACK_LENGTH) % TRACK_LENGTH;
      if (distance >= 1 && distance <= 6 && p + distance <= LAST_TRACK_STEP) rolls.add(distance);
    }
    const hit = Math.min(1, rolls.size / 6 + (fromYard ? 1 / 36 : 0));
    escape *= 1 - hit;
  }
  return 1 - escape;
}

// How many opponent tokens the token that has just moved to `to` could hit with a single roll next time.
function preyAhead(state, me, tokens, to) {
  const abs = absIndexFor(me, to);
  if (abs === null) return 0;
  let count = 0;
  for (const other of state.players) {
    if (other === me) continue;
    for (const p of tokens[other]) {
      const theirAbs = absIndexFor(other, p);
      if (theirAbs === null || SAFE_INDICES.has(theirAbs)) continue;
      const distance = (theirAbs - abs + TRACK_LENGTH) % TRACK_LENGTH;
      if (distance >= 1 && distance <= 6 && to + distance <= LAST_TRACK_STEP) count++;
    }
  }
  return count;
}
