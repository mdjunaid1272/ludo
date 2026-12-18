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

  it('plays a recording instead of the notes once it has loaded', async () => {
    const made = { notes: 0, samples: 0 };
    class Context {
      state = 'running';
      currentTime = 0;
      destination = {};
      createOscillator() {
        return { frequency: {}, connect: () => {}, start: () => (made.notes += 1), stop: () => {} };
      }
      createGain() {
        return { gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {}, linearRampToValueAtTime: () => {} }, connect: () => {} };
      }
      createBufferSource() {
        return { connect: () => {}, start: () => (made.samples += 1), stop: () => {} };
      }
      decodeAudioData(data, ok) {
        ok({ decoded: true });
      }
      resume() {}
      suspend() {}
    }
    const fetchSpy = vi.fn(async () => ({ arrayBuffer: async () => new ArrayBuffer(8) }));
    vi.stubGlobal('fetch', fetchSpy);
    try {
      const audio = createAudio(() => Context, { roll: 'roll.mp3' });
      audio.configure({ sound: true, music: false });
      audio.unlock();
      audio.play('roll'); // not loaded yet: the notes
      expect(made.notes).toBe(EFFECTS.roll.length);
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(fetchSpy).toHaveBeenCalledWith('roll.mp3');
      audio.play('roll');
      expect(made.samples).toBe(1);
      expect(made.notes).toBe(EFFECTS.roll.length);
      audio.play('roll', { times: 3 }); // a recording is repeated like the notes are
      expect(made.samples).toBe(4);
      audio.play('click'); // an effect without a recording keeps its notes
      expect(made.notes).toBe(EFFECTS.roll.length + EFFECTS.click.length);
      audio.configure({ sound: false, music: false });
      audio.play('roll');
      expect(made.samples).toBe(4);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('loops the recorded tune in place of the notes once it has loaded, and stops it when Music goes off', async () => {
    vi.useFakeTimers();
    const made = { loops: 0, stops: 0, notes: 0 };
    class Context {
      state = 'running';
      currentTime = 0;
      destination = {};
      createOscillator() {
        return { frequency: {}, connect: () => {}, start: () => (made.notes += 1), stop: () => {} };
      }
      createGain() {
        return { gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {}, linearRampToValueAtTime: () => {} }, connect: () => {} };
      }
      createBufferSource() {
        const source = { connect: () => {}, start: () => { if (source.loop) made.loops += 1; }, stop: () => (made.stops += 1) };
        return source;
      }
      decodeAudioData(data, ok) {
        ok({ decoded: true });
      }
      resume() {}
      suspend() {}
    }
    vi.stubGlobal('fetch', vi.fn(async () => ({ arrayBuffer: async () => new ArrayBuffer(8) })));
    try {
      const audio = createAudio(() => Context, { music: 'bg.wav' });
      audio.configure({ sound: false, music: true });
      audio.unlock();
      expect(vi.getTimerCount()).toBe(1); // the notes, until the recording has loaded
      await vi.advanceTimersByTimeAsync(10);
      expect(vi.getTimerCount()).toBe(0);
      expect(made.loops).toBe(1);
      audio.configure({ sound: false, music: true }); // again: it does not start a second one
      expect(made.loops).toBe(1);
      audio.configure({ sound: false, music: false });
      expect(made.stops).toBe(1);
      audio.configure({ sound: false, music: true });
      expect(made.loops).toBe(2);
    } finally {
      vi.unstubAllGlobals();
    }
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
