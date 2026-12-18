import diceRollingUrl from '../../sound/dice-rolling.mp3';
import playerMoveUrl from '../../sound/player-move.wav';
import captureUrl from '../../sound/capture.wav';
import buttonTapUrl from '../../sound/button-tap.wav';
import bgMusicUrl from '../../sound/bg-music.wav';
import finalResultUrl from '../../sound/final-result-popup.wav';

// Sound effects and background music, made in the browser with Web Audio. Most effects are made of a few notes; the ones in SAMPLES are
// recordings (the sound folder) and are used instead once they have loaded (until then, or where they cannot load, the notes play).
// Browsers only let a page make noise after the person has touched it, so nothing is created until unlock() is called from a tap or key
// press. Where Web Audio is missing (tests, very old browsers) every call does nothing.
// A recording is played `times` times like the notes are (the move sound once for every cell a piece steps). When it repeats, each play is
// cut short and faded out when the next begins, because the recording is longer than one hop.
export const SAMPLES = Object.freeze({ roll: diceRollingUrl, move: playerMoveUrl, capture: captureUrl, click: buttonTapUrl, results: finalResultUrl, music: bgMusicUrl });
// `music` is not an effect but the background tune: it loops while Music is on, and replaces the little tune made of notes once it has
// loaded (that one plays meanwhile, and where the recording cannot load).
const SAMPLE_VOLUME = 0.9;
const BG_VOLUME = 0.4;
const FADE = 0.03; // seconds

// Each effect is a list of notes: [frequency in Hz, start in seconds, length in seconds, loudness, wave shape].
const rattle = Array.from({ length: 6 }, (_, i) => [180 + ((i * 137) % 260), i * 0.055, 0.04, 0.16, 'square']);
export const EFFECTS = Object.freeze({
  click: [[660, 0, 0.06, 0.18, 'triangle']],
  roll: rattle,
  move: [[520, 0, 0.07, 0.2, 'triangle']],
  capture: [[440, 0, 0.12, 0.22, 'sawtooth'], [220, 0.1, 0.22, 0.22, 'sawtooth']],
  results: [[392, 0, 0.12, 0.2, 'triangle'], [523, 0.12, 0.12, 0.2, 'triangle'], [659, 0.24, 0.3, 0.2, 'triangle']],
  win: [[523, 0, 0.14, 0.22, 'triangle'], [659, 0.13, 0.14, 0.22, 'triangle'], [784, 0.26, 0.14, 0.22, 'triangle'], [1047, 0.39, 0.4, 0.22, 'triangle']],
});

// The background tune: a gentle loop, one note per beat (0 is a rest), with a low note under every fourth.
const MELODY = [523, 0, 659, 784, 880, 0, 784, 659, 587, 0, 659, 784, 659, 0, 523, 0];
const BASS = [131, 175, 147, 131];
const BEAT = 0.32; // seconds
const MUSIC_VOLUME = 0.06;

export function createAudio(getContextClass = () => globalThis.AudioContext ?? globalThis.webkitAudioContext, samples = SAMPLES) {
  let context = null;
  const buffers = {}; // the recordings that have loaded: name -> decoded audio
  let sound = true;
  let music = true;
  let timer = null;
  let beat = 0;
  let nextAt = 0;
  let bgSource = null; // the recording of the tune, while it plays

  function note(frequency, at, length, volume, wave) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + length);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at + length);
  }

  // Fetches and decodes the recordings, once, after the audio output exists.
  let loading = false;
  function loadSamples() {
    if (loading || typeof fetch !== 'function') return;
    loading = true;
    for (const [name, url] of Object.entries(samples)) {
      fetch(url)
        .then((response) => response.arrayBuffer())
        .then((data) => new Promise((resolve, reject) => context.decodeAudioData(data, resolve, reject)))
        .then((buffer) => {
          buffers[name] = buffer;
          if (name === 'music') updateMusic(); // from the tune of notes to the recording
        })
        .catch(() => {}); // the notes are played instead
    }
  }

  // `until` (optional): the time it is faded out and stopped.
  function playSample(buffer, at, until = null) {
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    gain.gain.setValueAtTime(SAMPLE_VOLUME, at);
    if (until !== null) {
      gain.gain.setValueAtTime(SAMPLE_VOLUME, until - FADE);
      gain.gain.linearRampToValueAtTime(0, until);
    }
    source.connect(gain);
    gain.connect(context.destination);
    source.start(at);
    if (until !== null) source.stop?.(until);
  }

  // Queues the beats of the next half second; called often, so the tune has no gaps.
  function schedule() {
    if (context.state !== 'running') return;
    nextAt = Math.max(nextAt, context.currentTime + 0.05);
    while (nextAt < context.currentTime + 0.5) {
      const i = beat % MELODY.length;
      if (MELODY[i]) note(MELODY[i], nextAt, BEAT * 0.9, MUSIC_VOLUME, 'sine');
      if (i % 4 === 0) note(BASS[i / 4], nextAt, BEAT * 3, MUSIC_VOLUME, 'triangle');
      nextAt += BEAT;
      beat += 1;
    }
  }

  function startRecording() {
    if (bgSource) return;
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffers.music;
    source.loop = true;
    gain.gain.setValueAtTime(BG_VOLUME, context.currentTime);
    source.connect(gain);
    gain.connect(context.destination);
    source.start();
    bgSource = source;
  }

  function stopNotes() {
    if (!timer) return;
    clearInterval(timer);
    timer = null;
    beat = 0;
  }

  function updateMusic() {
    if (music && context && buffers.music) {
      stopNotes();
      startRecording();
    } else if (music && context && !timer) {
      timer = setInterval(schedule, 200);
      schedule();
    } else if (!music) {
      stopNotes();
      if (bgSource) {
        try {
          bgSource.stop();
        } catch {
          // already stopped
        }
        bgSource = null;
      }
    }
  }

  return {
    // Call from a tap or key press: creates the audio output the first time, and wakes it if the browser paused it.
    unlock() {
      try {
        if (!context) {
          const ContextClass = getContextClass();
          if (!ContextClass) return;
          context = new ContextClass();
        }
        if (context.state === 'suspended') context.resume()?.catch(() => {});
        loadSamples();
        updateMusic();
      } catch {
        context = null; // no audio on this device: the game carries on silently
      }
    },
    // Silences everything while the page is in the background.
    suspend() {
      context?.suspend()?.catch(() => {});
    },
    configure(settings) {
      sound = settings.sound;
      music = settings.music;
      updateMusic();
    },
    // `times` repeats the effect, `gap` seconds apart (a token hopping several cells).
    play(name, { times = 1, gap = 0.14 } = {}) {
      if (!sound || !context || context.state !== 'running') return;
      const start = context.currentTime;
      for (let i = 0; i < times; i++) {
        if (buffers[name]) {
          const at = start + i * gap;
          playSample(buffers[name], at, i < times - 1 ? at + gap + FADE : null); // the last one rings out
          continue;
        }
        for (const [frequency, at, length, volume, wave] of EFFECTS[name]) note(frequency, start + i * gap + at, length, volume, wave);
      }
    },
  };
}

export const audio = createAudio();
