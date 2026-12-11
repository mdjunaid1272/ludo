import { LEVELS } from '../game/ai.js';

const onOff = (v) => (v ? 'ON' : 'OFF');

// What the Settings screen shows. Each row edits one value of the settings object.
// `options` are cycled through on click; `write` returns new settings (never mutates).
export const SETTING_ROWS = [
  ...[
    ['sound', 'Sound', 'Dice, moves and buttons'],
    ['music', 'Music', 'Background tune'],
  ].map(([id, label, desc]) => ({
    id,
    label,
    desc,
    options: [true, false],
    format: onOff,
    read: (s) => s[id],
    write: (s, v) => ({ ...s, [id]: v }),
  })),
  {
    id: 'difficulty',
    label: 'Difficulty',
    desc: 'How well computer players play',
    options: LEVELS,
    format: (v) => v[0].toUpperCase() + v.slice(1),
    read: (s) => s.difficulty,
    write: (s, v) => ({ ...s, difficulty: v }),
  },
];
