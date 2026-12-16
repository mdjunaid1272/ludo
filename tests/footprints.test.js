import { describe, expect, it } from 'vitest';
import { dropFootprints, printSpots } from '../src/objects/footprints.js';

function fakeScene() {
  const prints = [];
  const tweens = [];
  const graphics = () => {
    const g = {
      setPosition(x, y) { Object.assign(this, { x, y }); return this; },
      setRotation(r) { this.rotation = r; return this; },
      setDepth() { return this; },
      fillStyle() { return this; },
      fillEllipse() { return this; },
      destroy() { this.gone = true; },
    };
    prints.push(g);
    return g;
  };
  return { scene: { add: { graphics }, tweens: { add: (t) => tweens.push(t) } }, prints, tweens };
}

describe('footprints', () => {
  it('are a pair, one each side of the line walked, pointing the way the piece went', () => {
    const [left, right] = printSpots({ x: 100, y: 100 }, { x: 100, y: 52 }); // walking up
    expect(left.angle).toBeCloseTo(-Math.PI / 2, 9);
    expect(left.x).toBeLessThan(100);
    expect(right.x).toBeGreaterThan(100);
    expect(right.y).toBeLessThan(left.y); // one foot ahead of the other
  });

  it('fade out and are then removed', () => {
    const { scene, prints, tweens } = fakeScene();
    dropFootprints(scene, { x: 0, y: 0 }, { x: 48, y: 0 }, 0xff0000);
    expect(prints).toHaveLength(2);
    expect(tweens).toHaveLength(2);
    for (const t of tweens) {
      expect(t.alpha).toBe(0);
      t.onComplete();
    }
    expect(prints.every((p) => p.gone)).toBe(true);
  });

  it('are not left by a piece that does not move', () => {
    const { scene, prints } = fakeScene();
    dropFootprints(scene, { x: 5, y: 5 }, { x: 5, y: 5 }, 0xff0000);
    expect(prints).toHaveLength(0);
  });
});
