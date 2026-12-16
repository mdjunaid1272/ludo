import { describe, expect, it } from 'vitest';
import { Token } from '../src/objects/Token.js';
import { IN_YARD } from '../src/game/path.js';

// A token with a stand-in picture: it records where it is put.
function token(progress, nudge = 0) {
  const tweens = [];
  const t = Object.create(Token.prototype);
  t.player = { id: 'red' };
  t.index = 0;
  t.view = { x: 0, y: 0, visited: [], setDepth() {}, setScale() {}, setPosition(x, y) { Object.assign(this, { x, y }); this.visited.push([x, y]); } };
  const at = t.pixelFor(progress);
  Object.assign(t.view, { x: at.x + nudge, y: at.y + nudge });
  t.animator = {
    async tween(target, props, ms) {
      tweens.push({ target, ms });
      if (props.onUpdate) {
        const from = target.at;
        for (let step = from; step >= 0; step -= 0.5) {
          target.at = step;
          props.onUpdate();
        }
      } else Object.assign(target, { x: props.x, y: props.y });
    },
  };
  return { t, tweens };
}

describe('a captured token', () => {
  it('knows which cell it stands on, also when it is nudged aside', () => {
    for (const progress of [0, 7, 30, 50]) expect(token(progress, 8).t.trackStep()).toBe(progress);
  });

  it('runs back through every cell to its start, then goes into its yard', async () => {
    const { t, tweens } = token(12);
    const cells = Array.from({ length: 13 }, (_, i) => t.pixelFor(12 - i));
    await t.retrace();
    for (const { x, y } of cells) expect(t.view.visited).toContainEqual([x, y]);
    expect([t.view.x, t.view.y]).toEqual([t.pixelFor(IN_YARD).x, t.pixelFor(IN_YARD).y]);
    expect(tweens[0].ms).toBe(12 * 60);
  });

  it('never takes more than 1.2 seconds over the track, and has no track to run from the start cell', async () => {
    const far = token(48);
    await far.t.retrace();
    expect(far.tweens[0].ms).toBe(1200);
    const start = token(0);
    await start.t.retrace();
    expect(start.tweens).toHaveLength(1);
  });
});
