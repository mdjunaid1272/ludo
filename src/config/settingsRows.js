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
];
