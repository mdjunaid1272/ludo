import { afterEach, describe, expect, it } from 'vitest';
import { Room } from '../server/Room.js';
import { FakeClock, FakeConn } from './fakes.js';
import { rngFor } from './helpers.js';

// A started room of two people where the server's own dice would roll a 1.
function game() {
  const clock = new FakeClock();
  let n = 0;
  const room = new Room({ code: 'BCDF', seats: 2, clock, rng: rngFor(1), makeToken: () => `token-${++n}-`.padEnd(24, 'x') });
  const red = { conn: new FakeConn() };
  red.token = room.join(red.conn).token;
  room.join(new FakeConn());
  room.handle(red.token, { t: 'start' });
  return { room, red };
}

describe('test dice (LUDO_TEST_DICE)', () => {
  const before = process.env.LUDO_TEST_DICE;
  afterEach(() => {
    if (before === undefined) delete process.env.LUDO_TEST_DICE;
    else process.env.LUDO_TEST_DICE = before;
  });

  it('ignores a requested number on a normal server', () => {
    delete process.env.LUDO_TEST_DICE;
    const { room, red } = game();
    room.handle(red.token, { t: 'roll', value: 6 });
    expect(red.conn.last('rolled').value).toBe(1);
  });

  it('rolls the requested number when the server was started for testing', () => {
    process.env.LUDO_TEST_DICE = '1';
    const { room, red } = game();
    room.handle(red.token, { t: 'roll', value: 6 });
    expect(red.conn.last('rolled').value).toBe(6);
  });

  it('still rolls normally when no number is asked for, or a bad one', () => {
    process.env.LUDO_TEST_DICE = '1';
    const { room, red } = game();
    room.handle(red.token, { t: 'roll', value: 9 });
    expect(red.conn.last('rolled').value).toBe(1);
  });
});
