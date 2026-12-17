// Screen transitions and entrance animations. Everything here is decoration: where a scene cannot animate (tests), objects stay as
// they are and screens change at once.

const FADE_OUT_MS = 160;
const FADE_IN_MS = 260;
const POPUP_OUT_MS = 220;
const FADE = [18, 14, 70]; // the deep blue of the backgrounds

// Fades the screen in. Call from a scene's create().
export function fadeIn(scene) {
  scene.cameras?.main?.fadeIn?.(FADE_IN_MS, ...FADE);
}

// Fades the screen out, then starts scene `key`. Taps during the fade are ignored, so nothing is chosen twice.
export function goTo(scene, key, data) {
  const camera = scene.cameras?.main;
  if (!camera?.fadeOut) {
    scene.scene.start(key, data);
    return;
  }
  if (scene.leaving) return;
  scene.leaving = true;
  if (scene.input) scene.input.enabled = false;
  scene.events.once('shutdown', () => {
    scene.leaving = false;
    if (scene.input) scene.input.enabled = true;
  });
  camera.once('camerafadeoutcomplete', () => scene.scene.start(key, data));
  camera.fadeOut(FADE_OUT_MS, ...FADE);
}

// Objects slide into their places while fading in, `stagger` ms one after the other. `dx` / `dy` is where they come from.
export function slideIn(scene, objects, { dx = 0, dy = 36, duration = 260, delay = 0, stagger = 0, ease = 'Back.easeOut' } = {}) {
  if (!scene.tweens?.add) return;
  objects.forEach((object, i) => {
    if (typeof object?.setAlpha !== 'function') return;
    const { x = 0, y = 0, alpha = 1 } = object;
    object.setAlpha(0);
    const props = { alpha: { from: 0, to: alpha } };
    if (dx) props.x = { from: x + dx, to: x };
    if (dy) props.y = { from: y + dy, to: y };
    scene.tweens.add({ targets: object, ...props, duration, delay: delay + i * stagger, ease });
  });
}

// A popup arriving: the dark cover behind it (the first object, when `cover` is true) fades in and the rest slides up.
export function popupIn(scene, objects, { cover = true } = {}) {
  if (cover) slideIn(scene, objects.slice(0, 1), { dy: 0, duration: 180, ease: 'Linear' });
  slideIn(scene, cover ? objects.slice(1) : objects);
}

// A popup leaving: the board dips and drops away while it fades, and the dark cover (the first object, when `cover` is true) fades
// out. The objects stop taking taps at once and are destroyed when the animation ends. `instant` skips the animation (the scene
// is shutting down).
export function popupOut(scene, objects, { cover = true, instant = false } = {}) {
  objects.forEach((object, i) => {
    if (instant || !scene.tweens?.add || typeof object?.setAlpha !== 'function') {
      object?.destroy();
      return;
    }
    object.disableInteractive?.();
    scene.tweens.killTweensOf?.(object); // it may still be arriving
    const isCover = cover && i === 0;
    scene.tweens.add({
      targets: object,
      alpha: 0,
      ...(isCover ? {} : { y: (object.y ?? 0) + 60 }),
      duration: POPUP_OUT_MS,
      ease: isCover ? 'Linear' : 'Back.easeIn',
      onComplete: () => object.destroy(),
    });
  });
}

// Objects grow from nothing with a little bounce, one after the other.
export function growIn(scene, objects, { delay = 0, stagger = 90, duration = 360 } = {}) {
  if (!scene.tweens?.add) return;
  objects.forEach((object, i) => {
    if (typeof object?.setScale !== 'function') return;
    const to = object.scale ?? 1;
    object.setScale(0);
    scene.tweens.add({ targets: object, scale: to, duration, delay: delay + i * stagger, ease: 'Back.easeOut' });
  });
}

// A slow endless swell and settle, to draw the eye to the button to press next.
export function pulse(scene, object, { by = 1.05, duration = 650, delay = 0 } = {}) {
  if (!scene.tweens?.add || typeof object?.setScale !== 'function') return;
  const { scaleX = 1, scaleY = 1 } = object;
  scene.tweens.add({ targets: object, scaleX: scaleX * by, scaleY: scaleY * by, duration, delay, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
}

// A slow endless up-and-down float.
export function float(scene, object, { distance = 8, duration = 1600, delay = 0 } = {}) {
  if (!scene.tweens?.add || !object) return;
  scene.tweens.add({ targets: object, y: object.y - distance, duration, delay, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
}
