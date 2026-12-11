import { describe, it, expect, vi, afterEach } from 'vitest';
import { createAudio, EFFECTS } from '../src/systems/audio.js';

// A stand-in for the browser's AudioContext that counts the notes started.
function fakeContext() {
  const made = { notes: 0 };
  class Context {
    state = 'running';
    currentTime = 0;
    destination = {};
    createOscillator() {
      return { frequency: {}, connect: () => {}, start: () => (made.notes += 1), stop: () => {} };
    }
    createGain() {
      return { gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: () => {} };
    }
    resume() {}
    suspend() {}
  }
  return { made, audio: createAudio(() => Context) };
}

describe('audio', () => {
  afterEach(() => vi.useRealTimers());

  it('is silent before the first tap', () => {
    const { made, audio } = fakeContext();
    audio.play('click');
    expect(made.notes).toBe(0);
  });

  it('plays effects only while Sound is on', () => {
    const { made, audio } = fakeContext();
    audio.configure({ sound: true, music: false });
    audio.unlock();
    audio.play('move', { times: 3 });
    expect(made.notes).toBe(3 * EFFECTS.move.length);
    audio.configure({ sound: false, music: false });
    audio.play('win');
    expect(made.notes).toBe(3 * EFFECTS.move.length);
  });

  it('plays music only while Music is on', () => {
    vi.useFakeTimers();
    const { made, audio } = fakeContext();
    audio.configure({ sound: false, music: true });
    audio.unlock();
    expect(made.notes).toBeGreaterThan(0);
    expect(vi.getTimerCount()).toBe(1);
    audio.configure({ sound: false, music: false });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('does nothing on a device without audio', () => {
    const audio = createAudio(() => undefined);
    expect(() => {
      audio.unlock();
      audio.play('click');
      audio.suspend();
    }).not.toThrow();
  });
});
