import { describe, expect, it } from 'vitest';
import { canvasSize, chooseRenderScale, sharpCamera } from '../src/systems/sharpness.js';
import { layout } from '../src/config/layout.js';

describe('how sharply the game is drawn', () => {
  const area = (width) => [width, (width * layout.height) / layout.width];

  it('draws at the layout size on a screen with no more pixels than that', () => {
    expect(chooseRenderScale(...area(layout.width), 1)).toBe(1);
    expect(chooseRenderScale(...area(layout.width / 2), 1)).toBe(1);
  });

  it('draws more pixels for a dense screen, in halves, never more than twice', () => {
    expect(chooseRenderScale(...area(layout.width / 2), 3)).toBe(1.5);
    expect(chooseRenderScale(...area(layout.width / 2), 4)).toBe(2);
    expect(chooseRenderScale(...area(layout.width * 3), 2)).toBe(2);
    expect(canvasSize()).toEqual({ width: layout.width * 2, height: layout.height * 2 });
  });

  it('zooms a scene camera from its top left corner by the same amount', () => {
    chooseRenderScale(...area(layout.width), 2);
    const camera = { setOrigin(x, y) { this.origin = [x, y]; return this; }, setZoom(z) { this.zoom = z; return this; } };
    sharpCamera({ cameras: { main: camera } });
    expect([camera.origin, camera.zoom]).toEqual([[0, 0], 2]);
    chooseRenderScale(...area(layout.width), 1);
  });
});
