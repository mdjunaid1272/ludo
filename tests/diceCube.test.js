import { describe, expect, it } from 'vitest';
import { FACES, PIP_SPOTS, hopHeight, orientation } from '../src/objects/diceCube.js';

const axis = [0.8, -0.7, 0.2];

describe('the tumbling die', () => {
  it('has the six numbers, each with that many pips, opposite faces adding to seven', () => {
    expect(FACES.map((f) => f.value).sort()).toEqual([1, 2, 3, 4, 5, 6]);
    for (let v = 1; v <= 6; v++) expect(PIP_SPOTS[v]).toHaveLength(v);
    for (const a of FACES) {
      const opposite = FACES.find((b) => a.n.every((x, i) => x + b.n[i] === 0));
      expect(a.value + opposite.value).toBe(7);
    }
  });

  it('comes to rest with the rolled number flat to the viewer and upright', () => {
    for (const face of FACES) {
      const rotate = orientation(face.value, 1, axis);
      for (const [vector, shown] of [[face.n, [0, 0, 1]], [face.u, [1, 0, 0]], [face.v, [0, 1, 0]]]) {
        rotate(vector).forEach((x, i) => expect(x).toBeCloseTo(shown[i], 9));
      }
    }
  });

  it('keeps its shape while it spins', () => {
    const rotate = orientation(4, 0.3, axis);
    expect(Math.hypot(...rotate([1, 1, 1]))).toBeCloseTo(Math.sqrt(3), 9);
  });

  it('starts and ends on the ground, and hops in between', () => {
    expect(hopHeight(0)).toBe(0);
    expect(hopHeight(1)).toBe(0);
    expect(hopHeight(0.28)).toBeGreaterThan(hopHeight(0.69));
    expect(hopHeight(0.69)).toBeGreaterThan(0);
  });
});
