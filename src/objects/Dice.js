import Phaser from 'phaser';
import { DICE_SHEET } from '../config/assets.js';
import { layout, MIN_TOUCH } from '../config/layout.js';
import { drawCube, hopHeight, orientation } from './diceCube.js';

const SIZE = 72; // drawn at this size, then scaled to the size the layout asks for
const ROLL_MS = 650; // how long the die tumbles
const CUBE_HALF = SIZE * 0.42; // half an edge of the tumbling cube (about the size of the die in the face pictures)
// Pip positions per face, as fractions of the die size (from the die's top-left).
const PIPS = {
  1: [[0.5, 0.5]],
  2: [[0.28, 0.28], [0.72, 0.72]],
  3: [[0.28, 0.28], [0.5, 0.5], [0.72, 0.72]],
  4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
  5: [[0.28, 0.28], [0.72, 0.28], [0.5, 0.5], [0.28, 0.72], [0.72, 0.72]],
  6: [[0.28, 0.25], [0.72, 0.25], [0.28, 0.5], [0.72, 0.5], [0.28, 0.75], [0.72, 0.75]],
};

const HIDE_MS = 260; // how long the die takes to shrink away once the turn's move is played
const APPEAR_MS = 420; // how long the die takes to grow to its size at the start of a turn
const PICTURE = SIZE * 1.02; // the face picture's size (the die in it fills 118 of its 128 pixels, so the die is a little under SIZE)

// A clickable die, drawn around its centre so it can spin and bounce. Emits 'click'.
// The faces are the pictures in img/elements/dice-sheet.png (without them the die is drawn with shapes). A ring in the current player's
// colour stands round it (thicker while the die is waiting for a roll), and a pulse shows when it is waiting for a roll.
export class Dice extends Phaser.Events.EventEmitter {
  constructor(scene, animator, x, y, size = SIZE) {
    super();
    this.scene = scene;
    this.animator = animator;
    this.base = size / SIZE; // resting scale
    this.value = 6;
    this.ownerColor = 0x2b2f3a;
    this.ready = false;
    this.pulse = null;
    this.appearTween = null;
    this.appearing = false;
    // The drawing (the ring and shadow, or the whole die without the pictures) and the face picture move together in one container.
    this.art = scene.add.graphics();
    this.face = scene.textures?.exists?.(DICE_SHEET.key) ? scene.add.image(0, 0, DICE_SHEET.key, this.value - 1).setDisplaySize(PICTURE, PICTURE) : null;
    this.cube = scene.add.graphics(); // the tumbling die, drawn only while it rolls
    this.rolling = false;
    this.gfx = scene.add.container(x, y, this.face ? [this.art, this.face, this.cube] : [this.art, this.cube]).setDepth(6).setScale(this.base);
    const hitSize = Math.max(size + 12, MIN_TOUCH / layout.scale);
    this.hit = scene.add.rectangle(x, y, hitSize, hitSize, 0x000000, 0).setInteractive({ useHandCursor: true }).setDepth(7);
    this.hit.on('pointerdown', () => this.emit('click'));
    // The arrow that bobs towards the die while it waits for a tap. It is not part of the die, so the die's pulse does not move it.
    this.size = size;
    this.arrowSide = 1; // 1: to the right of the die, pointing left; -1: to the left, pointing right
    this.arrow = scene.add.graphics().setDepth(8).setVisible(false);
    this.arrowTween = null;
    this.drawArrow();
    this.draw();
  }

  drawArrow() {
    const s = this.size * 0.76; // the arrow's length; its tip is at (0, 0) and it points to the left
    const shape = [[0, 0], [0.55, -0.5], [0.55, -0.24], [1, -0.24], [1, 0.24], [0.55, 0.24], [0.55, 0.5]].map(([x, y]) => ({ x: x * s, y: y * s }));
    const inner = shape.map(({ x, y }) => ({ x: s * 0.52 + (x - s * 0.52) * 0.6, y: y * 0.6 }));
    const g = this.arrow.clear();
    g.fillStyle(0x000000, 0.3).fillPoints(shape.map(({ x, y }) => ({ x: x + 2, y: y + 4 })), true);
    g.fillStyle(0xff9800, 1).fillPoints(shape, true);
    g.fillStyle(0xffd21f, 1).fillPoints(inner, true);
    g.lineStyle(3, 0xffffff, 0.95).strokePoints(shape, true);
  }

  // Which side of the die the arrow comes from (1 the right, -1 the left).
  pointFrom(side) {
    this.arrowSide = side;
    if (this.arrowTween) this.showArrow();
  }

  showArrow() {
    this.hideArrow();
    const near = this.size * 0.64;
    const place = (out) => this.arrow.setPosition(this.gfx.x + this.arrowSide * (near + out), this.gfx.y);
    this.arrow.setScale(this.arrowSide, 1).setVisible(true);
    place(0);
    this.arrowTween = this.scene.tweens.addCounter?.({ from: 0, to: this.size * 0.3, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', onUpdate: (tween) => place(tween.getValue()) }) ?? true;
  }

  hideArrow() {
    this.arrowTween?.stop?.();
    this.arrowTween = null;
    this.arrow.setVisible(false);
  }

  draw() {
    const half = SIZE / 2;
    const g = this.art.clear();
    this.face?.setVisible(!this.rolling);
    if (this.rolling) {
      // only the ring stays where the die was; the cube tumbles over it (see roll frame)
      g.lineStyle(4, this.ownerColor, 1).strokeRoundedRect(-half - 3, -half - 3, SIZE + 6, SIZE + 6, 18);
      return;
    }
    if (this.face) {
      this.face.setFrame(this.value - 1);
      // a soft shadow under the die, and the ring in the player's colour round it
      g.fillStyle(0x000000, 0.3).fillRoundedRect(-half + 3, -half + 7, SIZE, SIZE, 16);
      g.lineStyle(this.ready ? 7 : 4, this.ownerColor, 1).strokeRoundedRect(-half - 3, -half - 3, SIZE + 6, SIZE + 6, 18);
      return;
    }
    g.fillStyle(0x000000, 0.35).fillRoundedRect(-half + 3, -half + 6, SIZE, SIZE, 14);
    g.fillStyle(0xffffff, 1).fillRoundedRect(-half, -half, SIZE, SIZE, 14);
    g.fillStyle(0xe3e8ef, 1).fillRoundedRect(-half + 4, half - 14, SIZE - 8, 10, 6); // soft underside
    // The frame is always the current player's colour; it is thicker (and the die pulses) while the die is waiting for a roll.
    g.lineStyle(this.ready ? 7 : 4, this.ownerColor, 1).strokeRoundedRect(-half, -half, SIZE, SIZE, 14);
    g.fillStyle(0x222222, 1);
    for (const [fx, fy] of PIPS[this.value]) g.fillCircle((fx - 0.5) * SIZE, (fy - 0.5) * SIZE, SIZE * 0.08);
  }

  // Shows a face immediately, without the roll animation.
  setValue(value) {
    this.value = value;
    this.draw();
  }

  setOwner(color) {
    this.ownerColor = color;
    this.draw();
  }

  // Tumbles as a cube (see diceCube.js), hopping and bouncing, and lands showing `value`.
  async showRoll(value) {
    this.hideArrow();
    this.appearTween?.stop(); // a roll right after the turn began cuts the growing short
    this.appearTween = null;
    this.appearing = false;
    this.gfx.setScale(this.base).setAngle(0);
    this.value = value;
    this.rolling = true;
    this.draw();
    // spins about a different tilted axis each time, so no two rolls look alike
    const side = () => (Math.random() < 0.5 ? -1 : 1);
    const axis = [side() * (0.6 + Math.random() * 0.4), side() * (0.5 + Math.random() * 0.5), (Math.random() - 0.5) * 0.7];
    const clock = { t: 0 };
    const frame = () => {
      const lift = hopHeight(clock.t) * SIZE;
      const small = 1 - lift / (SIZE * 2); // the shadow shrinks and fades as the die goes up
      this.cube.clear();
      this.cube.fillStyle(0x000000, 0.35 * small).fillEllipse(0, SIZE * 0.46, SIZE * 0.95 * small, SIZE * 0.26 * small);
      drawCube(this.cube, orientation(value, clock.t, axis), CUBE_HALF, lift);
    };
    frame();
    await this.animator.tween(clock, { t: 1, onUpdate: frame }, ROLL_MS, 'Linear');
    this.rolling = false;
    this.cube.clear();
    this.draw();
    await this.animator.tween(this.gfx, { scale: this.base * 1.14, yoyo: true }, 80);
    this.gfx.setScale(this.base);
  }

  // Moves the die (and its touch area) to (x, y): gliding there, or at once with glide = false.
  moveTo(x, y, glide = true) {
    if (this.gfx.x === x && this.gfx.y === y) return;
    this.moveTween?.stop();
    this.moveTween = null;
    if (!glide) {
      this.gfx.setPosition(x, y);
      this.hit.setPosition(x, y);
      return;
    }
    this.moveTween = this.scene.tweens.add({ targets: [this.gfx, this.hit], x, y, duration: 260, ease: 'Sine.easeInOut' });
  }

  // A new turn: the die appears at (x, y) growing from nothing to its size, with a little overshoot.
  appear(x, y) {
    this.hideArrow();
    this.moveTween?.stop();
    this.moveTween = null;
    this.appearTween?.stop();
    this.pulse?.stop();
    this.pulse = null;
    this.gfx.setPosition(x, y).setAngle(0).setScale(0);
    this.hit.setPosition(x, y);
    this.appearing = true;
    this.appearTween = this.scene.tweens.add({
      targets: this.gfx,
      scale: this.base,
      duration: APPEAR_MS,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.appearing = false;
        this.appearTween = null;
        if (this.ready) {
          this.startPulse(); // it was made ready while it was still growing
          this.showArrow();
        }
      },
    });
  }

  // Shrinks from its size to nothing. Resolves when it is gone.
  hide() {
    this.hideArrow();
    this.moveTween?.stop();
    this.moveTween = null;
    this.appearTween?.stop();
    this.appearTween = null;
    this.appearing = false;
    this.pulse?.stop();
    this.pulse = null;
    this.hit.disableInteractive();
    return this.animator.tween(this.gfx, { scale: 0 }, HIDE_MS, 'Back.easeIn');
  }

  startPulse() {
    this.pulse?.stop();
    this.pulse = this.scene.tweens.add({ targets: this.gfx, scale: this.base * 1.08, duration: 500, yoyo: true, repeat: -1 });
  }

  // Enables or disables clicking; while enabled the die glows and pulses (once it has finished appearing).
  setReady(ready) {
    this.ready = ready;
    this.pulse?.stop();
    this.pulse = null;
    if (ready) {
      this.hit.setInteractive({ useHandCursor: true });
      if (!this.appearing) {
        this.startPulse();
        this.showArrow();
      }
    } else {
      this.hideArrow();
      this.hit.disableInteractive();
      if (!this.appearing) this.gfx.setScale(this.base);
    }
    this.draw();
  }
}


