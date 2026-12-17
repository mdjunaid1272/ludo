// A see-through text field laid over the code boxes, so tapping them opens the device's own keyboard (a canvas cannot do that).
// The game draws what is typed; the field only collects it.

// The letters of `text` that a room code can have, in capitals, at most `length` of them.
export const codeLetters = (text, alphabet, length) => [...String(text).toUpperCase()].filter((ch) => alphabet.includes(ch)).join('').slice(0, length);

// `area` is { left, top, width, height } in layout pixels. Returns { element, set(value), remove() }, or null without a page.
export function codeInput(scene, { area, alphabet, length, onChange, onEnter }) {
  const canvas = scene.game?.canvas;
  if (!canvas?.getBoundingClientRect || !globalThis.document?.body) return null;
  const input = document.createElement('input');
  Object.assign(input, { type: 'text', autocomplete: 'off', spellcheck: false, enterKeyHint: 'go' });
  input.setAttribute('autocapitalize', 'characters');
  input.setAttribute('autocorrect', 'off');
  input.setAttribute('aria-label', 'Room code');
  const rect = canvas.getBoundingClientRect();
  const k = rect.width / scene.scale.width;
  Object.assign(input.style, {
    position: 'fixed',
    left: `${rect.left + area.left * k}px`,
    top: `${rect.top + area.top * k}px`,
    width: `${area.width * k}px`,
    height: `${area.height * k}px`,
    opacity: '0',
    border: '0',
    padding: '0',
    fontSize: '16px', // smaller text makes iPhones zoom in on the field
    userSelect: 'text',
    zIndex: '10',
  });
  input.addEventListener('input', () => {
    input.value = codeLetters(input.value, alphabet, length);
    onChange(input.value);
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') onEnter();
  });
  document.body.appendChild(input);
  return {
    element: input,
    set: (value) => {
      input.value = value;
    },
    remove: () => input.remove(),
  };
}
