import { describe, expect, it } from 'vitest';
import { dropFootprints } from '../src/objects/footprints.js';

function fakeScene() {
  const prints = [];
  const tweens = [];
  const graphics = () => {
    const g = {
      setPosition(x, y) { Object.assign(this, { x, y }); return this; },
      setDepth() { return this; },
      lineStyle() { return this; },
      strokeCircle() { return this; },
      fillStyle() { return this; },
      fillCircle() { return this; },
      destroy() { this.gone = true; },
    };
    prints.push(g);
    return g;
  };
  return { scene: { add: { graphics }, tweens: { add: (t) => tweens.push(t) } }, prints, tweens };
}

describe('the prints a walking piece leaves', () => {
  it('are one round mark where each step began, which fades out and is removed', () => {
    const { scene, prints, tweens } = fakeScene();
    dropFootprints(scene, { x: 10, y: 20 }, { x: 58, y: 20 }, 0xff0000);
    expect(prints.map(({ x, y }) => [x, y])).toEqual([[10, 20]]);
    expect(tweens[0].alpha).toBe(0);
    tweens[0].onComplete();
    expect(prints[0].gone).toBe(true);
  });

  it('are not left by a piece that does not move', () => {
    const { scene, prints } = fakeScene();
    dropFootprints(scene, { x: 5, y: 5 }, { x: 5, y: 5 }, 0xff0000);
    expect(prints).toHaveLength(0);
  });
});
