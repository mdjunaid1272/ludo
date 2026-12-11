import { BOARD_YARDS } from '../config/boardPicture.js';
import { PLAYER_IDS } from './path.js';

// Seats and colours are two different things.
//
// A SEAT (one of PLAYER_IDS: 'red', 'green', 'yellow', 'blue') is who plays where on the board: it decides the yard,
// the track, the turn order and who owns which token. Seats are unique, the server decides them, and nothing here changes them.
//
// A DISPLAY COLOUR is only how one screen paints a seat. Each screen shows the board picture that has its own player's colour
// bottom left, and paints every seat in the colour that picture has in the seat's yard. Two screens may paint the same seat differently.

// Returns { [seat]: displayColour } for the screen of the person sitting at `seat` who asked for `preferred` (their own seat's
// colour when nothing was asked for). `seats` lists the seats wanted in the result. Every seat gets a different colour.
export function perspectiveColors({ seat, preferred = null, seats }) {
  const mine = PLAYER_IDS.includes(preferred) ? preferred : seat;
  const own = PLAYER_IDS.indexOf(seat);
  return Object.fromEntries(seats.map((s) => [s, BOARD_YARDS[mine][(PLAYER_IDS.indexOf(s) - own + 4) % 4]]));
}

// Local Multiplayer: the people choose colours, and this gives the seats that are painted in those colours on the board of the first
// one, in turn order (clockwise) starting with that first player.
export function localSeating(colors) {
  const first = colors[0];
  const shown = perspectiveColors({ seat: first, seats: PLAYER_IDS });
  const start = PLAYER_IDS.indexOf(first);
  const clockwise = PLAYER_IDS.map((_, i) => PLAYER_IDS[(start + i) % 4]);
  return clockwise.filter((s) => colors.includes(shown[s]));
}

// The same colours for every seat: how local games and games against the computer are shown.
export const identityColors = (seats = PLAYER_IDS) => Object.fromEntries(seats.map((s) => [s, s]));
