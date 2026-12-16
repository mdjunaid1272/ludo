import { tokenImageKey } from '../config/assets.js';
import { CELL, UI_DEPTH } from '../config/constants.js';
import { layout, MIN_TOUCH } from '../config/layout.js';
import { gridToPixel } from '../board/geometry.js';
import { IN_YARD, LAST_TRACK_STEP, positionFor } from '../game/path.js';
import { YARD_SCALE } from '../game/tokenLayout.js';
import { dropFootprints } from './footprints.js';

const RADIUS = CELL * 0.34;
const TALL = CELL * 1.28; // how high the piece's picture is drawn (the characters in img/elements, about one cell wide); the head reaches into the cell above
const FOOT = CELL * 0.38; // how far below the cell's centre the piece stands: its round base then sits in the cell
const DEPTH_PER_PIXEL = 0.0001; // pieces lower on the screen are drawn in front of those behind them
// A captured piece's run back: BACK_STEP_MS for each cell, and never more than BACK_MAX_MS in all.
const BACK_STEP_MS = 60;
const BACK_MAX_MS = 1200;

// A single game piece: shadow, the piece's picture (or, without it, a coloured body, ring and shine) and a "can move" halo, grouped in a
// container. All animation goes through the Animator so it is cancelled safely on shutdown.
export class Token {
  constructor(scene, animator, player, index) {
    this.scene = scene;
    this.animator = animator;
    this.player = player;
    this.index = index;
    this.baseScale = 1;
    this.pulse = null;
    this.haloTween = null;

    // The piece is drawn in the colour this screen paints the seat in (player.colorId; see config/palette.js).
    const key = tokenImageKey(player.colorId ?? player.id);
    let looks;
    let width = RADIUS * 2;
    let picture = null;
    if (scene.textures?.exists?.(key)) {
      picture = scene.add.image(0, FOOT, key).setOrigin(0.5, 1);
      width = (TALL * picture.width) / picture.height;
      looks = [picture.setDisplaySize(width, TALL)];
    } else {
      const body = scene.add.circle(0, 0, RADIUS, player.color).setStrokeStyle(4, 0x1b1f2a);
      const ring = scene.add.circle(0, 0, RADIUS * 0.62).setStrokeStyle(2, 0xffffff, 0.55);
      const shine = scene.add.circle(-RADIUS * 0.35, -RADIUS * 0.4, RADIUS * 0.22, 0xffffff, 0.45);
      looks = [body, ring, shine];
    }
    // The shadow lies on the board under the foot, a little wider than it. The "can move" halo is a ring round the foot (a picture
    // is too tall for a circle round it).
    const shadow = scene.add.ellipse(CELL * 0.03, picture ? FOOT - width * 0.16 : RADIUS * 0.8, width * 1.08, width * 0.45, 0x000000, 0.4);
    this.halo = scene.add.graphics().setVisible(false);
    this.ringShape = picture ? { cy: FOOT - width * 0.3, rx: width * 0.61, ry: width * 0.38 } : { cy: 0, rx: RADIUS * 1.3, ry: RADIUS * 1.3 };
    this.drawRing(0);

    // The container is the touch target: at least a cell wide, and large enough to tap comfortably when
    // the screen scales the board down (capped so neighbouring cells do not overlap too much).
    const hit = Math.min(CELL * 1.7, Math.max(CELL, MIN_TOUCH / layout.scale));
    this.view = scene.add.container(0, 0, [shadow, this.halo, ...looks]).setSize(hit, hit);
    this.placeAt(-1);
  }

  // The "can move" ring round the foot: a dark red ring with black dashes on its outer edge. `phase` (0 to 1) is how far the dashes have
  // turned round it; the ring is redrawn as it grows, so the dashes travel round the ellipse.
  drawRing(phase) {
    const { cy, rx, ry } = this.ringShape;
    const ring = this.halo.clear();
    ring.lineStyle(5, 0x7a0c10, 1).strokeEllipse(0, cy, rx * 2, ry * 2);
    const dashes = 16;
    const turn = phase * Math.PI * 2;
    ring.lineStyle(5, 0x000000, 1);
    for (let d = 0; d < dashes; d++) {
      const from = turn + (d / dashes) * Math.PI * 2;
      const points = [];
      for (let s = 0; s <= 4; s++) {
        const a = from + (s / 4) * ((Math.PI * 2) / dashes) * 0.5; // each dash covers half of its slot
        points.push({ x: Math.cos(a) * (rx + 4), y: cy + Math.sin(a) * (ry + 3) });
      }
      ring.strokePoints(points);
    }
  }

  pixelFor(progress) {
    const { gx, gy } = positionFor(this.player.id, progress, this.index);
    return gridToPixel(gx, gy);
  }

  placeAt(progress) {
    const { x, y } = this.pixelFor(progress);
    this.baseScale = progress === IN_YARD ? YARD_SCALE : 1;
    this.view.setPosition(x, y).setScale(this.baseScale);
    this.rest(y);
  }

  // Puts the piece in the drawing order of the place where it stands.
  rest(y) {
    this.view.setDepth(UI_DEPTH.token + y * DEPTH_PER_PIXEL);
  }

  // Hops through each progress value in turn.
  async moveAlong(progressSteps) {
    this.view.setDepth(UI_DEPTH.tokenMoving);
    let end = this.view.y;
    for (const progress of progressSteps) {
      const { x, y } = this.pixelFor(progress);
      end = y;
      // Stepping out of the yard, the piece also shrinks to its size on the track.
      if (this.baseScale === YARD_SCALE && progress !== IN_YARD) {
        this.baseScale = 1;
        await this.animator.tween(this.view, { x, y, scale: 1 }, 140);
        continue;
      }
      dropFootprints(this.scene, { x: this.view.x, y: this.view.y }, { x, y }, this.player.color);
      await Promise.all([
        this.animator.tween(this.view, { x, y }, 140),
        this.animator.tween(this.view, { scale: this.baseScale * 1.2, yoyo: true }, 70),
      ]);
    }
    this.rest(end);
  }

  // The track step whose cell is nearest to where the piece stands (it may be nudged aside when it shares the cell).
  trackStep() {
    let best = 0;
    let bestDistance = Infinity;
    for (let progress = 0; progress <= LAST_TRACK_STEP; progress++) {
      const { x, y } = this.pixelFor(progress);
      const distance = Math.hypot(x - this.view.x, y - this.view.y);
      if (distance < bestDistance) [best, bestDistance] = [progress, distance];
    }
    return best;
  }

  // Used when this token is captured: it runs back the way it came, cell by cell, to its start cell and then goes into its yard.
  async retrace() {
    const from = this.trackStep();
    this.view.setDepth(UI_DEPTH.tokenMoving);
    this.baseScale = 1;
    this.view.setScale(1);
    if (from > 0) {
      // one tween for the whole way, so it takes the same time on a slow device however many cells there are
      const run = { at: from };
      const follow = () => {
        const behind = this.pixelFor(Math.floor(run.at));
        const ahead = this.pixelFor(Math.ceil(run.at));
        const part = run.at - Math.floor(run.at);
        this.view.setPosition(behind.x + (ahead.x - behind.x) * part, behind.y + (ahead.y - behind.y) * part);
      };
      await this.animator.tween(run, { at: 0, onUpdate: follow }, Math.min(BACK_MAX_MS, from * BACK_STEP_MS), 'Linear');
      const start = this.pixelFor(0);
      this.view.setPosition(start.x, start.y);
    }
    const home = this.pixelFor(IN_YARD);
    this.baseScale = YARD_SCALE;
    await this.animator.tween(this.view, { x: home.x, y: home.y, scale: YARD_SCALE }, 220);
    this.rest(home.y);
  }

  // Quick blink, used when this token is captured.
  flash() {
    return this.animator.tween(this.view, { alpha: 0.15, yoyo: true, repeat: 1 }, 90);
  }

  // Moves to a final resting spot, shrunk and offset when sharing a cell with other tokens.
  settle(x, y, scale, animate = true) {
    this.baseScale = scale;
    this.rest(y);
    if (!animate) {
      this.view.setPosition(x, y).setScale(scale);
      return Promise.resolve();
    }
    return this.animator.tween(this.view, { x, y, scale }, 120);
  }

  // Makes the token clickable with a ring of turning dashes round its foot, or inert again.
  setMovable(movable, { onClick, onHover } = {}) {
    this.pulse?.stop();
    this.haloTween?.stop();
    this.pulse = this.haloTween = null;
    this.view.removeAllListeners('pointerdown').removeAllListeners('pointerover').removeAllListeners('pointerout');
    this.view.disableInteractive().setScale(this.baseScale);
    this.halo.setVisible(false);
    if (!movable) return;

    // Without a click handler (a computer's pick) the token is highlighted but not clickable.
    if (onClick) {
      this.view.setInteractive({ useHandCursor: true });
      this.view.on('pointerdown', () => onClick());
      this.view.on('pointerover', () => onHover?.(true));
      this.view.on('pointerout', () => onHover?.(false));
    }
    this.halo.setVisible(true).setAlpha(1);
    this.drawRing(0);
    // the dashes turn once round every 1.4 seconds, for as long as the token can be picked
    this.haloTween = this.scene.tweens.addCounter({ from: 0, to: 1, duration: 1400, repeat: -1, onUpdate: (tween) => this.drawRing(tween.getValue()) });
    this.pulse = this.scene.tweens.add({ targets: this.view, scale: this.baseScale * 1.15, duration: 450, yoyo: true, repeat: -1 });
  }
}

