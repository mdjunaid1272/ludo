import { describe, it, expect } from 'vitest';
import { goTo, growIn, popupIn, popupOut, slideIn } from '../src/systems/transitions.js';

const thing = (over = {}) => ({
  x: 10, y: 20, alpha: 1, scale: 1, ...over,
  setAlpha(a) { this.alpha = a; return this; },
  setScale(s) { this.scale = s; return this; },
});

function fakeScene() {
  const tweens = [];
  const started = [];
  const events = {};
  const camera = { once: (name, fn) => (events[name] = fn), fadeOut: () => {} };
  return {
    tweens: { add: (t) => tweens.push(t) },
    cameras: { main: camera },
    input: { enabled: true },
    events: { once: (name, fn) => (events[name] = fn) },
    scene: { start: (key, data) => started.push([key, data]) },
    log: { tweens, started, events },
  };
}

describe('goTo', () => {
  it('changes screen after the fade, once, ignoring taps meanwhile', () => {
    const s = fakeScene();
    goTo(s, 'SettingsScene');
    goTo(s, 'GameScene');
    expect(s.log.started).toEqual([]);
    expect(s.input.enabled).toBe(false);
    s.log.events.camerafadeoutcomplete();
    expect(s.log.started).toEqual([['SettingsScene', undefined]]);
    s.log.events.shutdown();
    expect(s.input.enabled).toBe(true);
    expect(s.leaving).toBe(false);
  });

  it('changes screen at once where there is no camera to fade', () => {
    const started = [];
    goTo({ scene: { start: (key, data) => started.push([key, data]) } }, 'MenuScene', { a: 1 });
    expect(started).toEqual([['MenuScene', { a: 1 }]]);
  });
});

describe('entrance animations', () => {
  it('slide objects back to exactly where they were, keeping their own transparency', () => {
    const s = fakeScene();
    slideIn(s, [thing(), thing({ y: 100, alpha: 0.4 })], { dy: 30, stagger: 50 });
    expect(s.log.tweens.map((t) => [t.y, t.alpha, t.delay])).toEqual([
      [{ from: 50, to: 20 }, { from: 0, to: 1 }, 0],
      [{ from: 130, to: 100 }, { from: 0, to: 0.4 }, 50],
    ]);
  });

  it('only fade a popup\'s dark cover, and slide the rest', () => {
    const s = fakeScene();
    popupIn(s, [thing(), thing()]);
    expect(s.log.tweens[0].y).toBeUndefined();
    expect(s.log.tweens[1].y).toBeDefined();
  });

  it('close a popup: taps stop at once, and each object is destroyed when its animation ends', () => {
    const s = fakeScene();
    const log = [];
    const item = (name) => thing({ disableInteractive: () => log.push(`off ${name}`), destroy: () => log.push(`gone ${name}`) });
    popupOut(s, [item('cover'), item('board')]);
    expect(log).toEqual(['off cover', 'off board']);
    expect(s.log.tweens[0].y).toBeUndefined();
    expect(s.log.tweens[1].y).toBe(80);
    s.log.tweens.forEach((t) => t.onComplete());
    expect(log.slice(2)).toEqual(['gone cover', 'gone board']);
  });

  it('remove a popup at once when asked to, or where nothing can animate', () => {
    let gone = 0;
    const item = () => thing({ destroy: () => gone++ });
    const s = fakeScene();
    popupOut(s, [item()], { instant: true });
    popupOut({}, [item()]);
    expect(gone).toBe(2);
    expect(s.log.tweens).toEqual([]);
  });

  it('grow objects to their own size', () => {
    const s = fakeScene();
    const object = thing({ scale: 0.8 });
    growIn(s, [object]);
    expect(object.scale).toBe(0);
    expect(s.log.tweens[0].scale).toBe(0.8);
  });

  it('leave everything alone where nothing can animate', () => {
    const object = thing();
    slideIn({}, [object]);
    growIn({}, [object]);
    expect([object.alpha, object.scale]).toEqual([1, 1]);
  });
});
