import { PICK_BOARD_IMAGES, SETUP_POPUP_IMAGES } from '../config/assets.js';
import { PLAYERS } from '../config/constants.js';
import { layout } from '../config/layout.js';
import { PICK_BOARDS, PICK_BOARD_MADE_WIDTH } from '../config/pickBoard.js';
import { POPUPS, POPUP_MADE_WIDTH } from '../config/setupPopup.js';
import { PLAYER_COUNTS, isValidColorSet, playersFor } from '../game/settings.js';
import { PLAY_ONLINE_SIZE } from '../online/protocol.js';
import { Button } from '../objects/Button.js';
import { audio } from '../systems/audio.js';
import { addText } from './SpriteText.js';
import { growIn, popupIn, popupOut, slideIn } from '../systems/transitions.js';
import { UI } from './theme.js';

const DEPTH = 1000;
const LEAVE_MS = 200; // how long a step takes to drop away before the one before it comes back

export const SETUP_TITLES = { computer: 'Player vs Computer', local: 'Local Multiplayer', online: 'Play Online' };

// The game setup popup, in two steps (Play Online has only the colour step):
//   1. "How many players?"  -> 2, 3 or 4
//   2. colours:
//        mode 'computer' - "pick your colour": tapping one starts the game
//        mode 'local'    - "choose N colours": tap to toggle exactly N colours, then Start
//                          (with 4 players every colour plays, so the game starts straight away)
//        mode 'online'   - "pick your colour": the only step; tapping one starts the search for a match
// The first step of Player vs Computer and of Local Multiplayer is a picture (img/UI boards) with the title, the question and the
// three buttons in it; invisible tap areas lie over its buttons. The colour steps of Player vs Computer and of Local Multiplayer are pictures too (the title and the line
// above the buttons are in them; the game adds the four colour buttons and, in Player vs Computer, the number of players). Everything else uses the drawn panel.
// Cancel (step 1) / Back (step 2) and the Escape key step backwards. The previous choices are pre-selected
// or outlined in gold. `onStart({ count, colors })` is called when the game should begin; `onCancel()` when
// the popup is dismissed.
export class SetupDialog {
  constructor(scene, { mode = 'computer', lastCount, lastColor, lastColors, onStart, onCancel }) {
    this.scene = scene;
    this.mode = mode;
    this.lastCount = lastCount;
    this.lastColor = lastColor;
    this.lastColors = lastColors;
    this.onStart = onStart;
    this.onCancel = onCancel;
    this.closed = false;
    this.step = 1;
    this.count = null;
    this.picked = [];
    this.frame = [];
    this.content = [];

    const s = layout.setup;
    // Full-screen blocker, so nothing behind the popup can be tapped.
    this.add(this.frame, scene.add.rectangle(layout.width / 2, layout.height / 2, layout.width, layout.height, 0x000000, 0.65).setInteractive());
    const panel = scene.add.graphics();
    panel.fillStyle(UI.panel, 1).fillRoundedRect(s.cx - s.w / 2, s.top, s.w, s.h, 24);
    panel.lineStyle(3, UI.border, 1).strokeRoundedRect(s.cx - s.w / 2, s.top, s.w, s.h, 24);
    this.add(this.frame, panel);
    const title = this.add(this.frame, addText(scene, s.cx, s.titleY, SETUP_TITLES[mode], { fontSize: `${s.titleFont}px`, color: '#ffffff' }).setOrigin(0.5));
    this.plain = [panel, title]; // the drawn panel and title: hidden while the picture of the first step is shown

    this.escape = () => this.back();
    scene.input.keyboard?.on('keydown-ESC', this.escape);
    if (mode === 'online') this.count = PLAY_ONLINE_SIZE; // no question about the number of players
    this.showStep(mode === 'online' ? 2 : 1);
    // Play Online opens straight on its colour step, which animates itself (board, colours, footer one after another, as when it is
    // reached from the player count): then only the dark cover and the frame arrive here, so the two animations do not fight.
    popupIn(scene, this.entranceDone ? this.frame : [...this.frame, ...this.content]);
  }

  add(list, object) {
    object.setDepth(DEPTH + this.frame.length + this.content.length);
    list.push(object);
    return object;
  }

  // Rebuilds the prompt, the row of choices and the footer buttons for a step.
  showStep(step, { animate = true } = {}) {
    this.step = step;
    for (const item of this.content) item.destroy();
    this.content = [];
    const s = layout.setup;

    const exists = (key) => Boolean(this.scene.textures?.exists?.(key));
    const pictured = step === 1 && Boolean(POPUPS[this.mode]) && exists(SETUP_POPUP_IMAGES[this.mode]);
    const picturedColours = step === 2 && Boolean(PICK_BOARDS[this.mode]) && exists(PICK_BOARD_IMAGES[this.mode]);
    for (const object of this.plain) object.setVisible(!pictured && !picturedColours);
    if (pictured) {
      this.buildPicturedStep1();
      return;
    }
    if (picturedColours) {
      this.buildPicturedColours({ animate });
      return;
    }

    let prompt = 'How many players?';
    if (step === 2) {
      if (this.mode === 'online') prompt = 'Pick your colour';
      else prompt = this.mode === 'local' ? `Choose ${this.count} colours (${this.picked.length}/${this.count})` : `${this.count} players: pick your colour`;
    }
    this.add(this.content, addText(this.scene, s.cx, s.promptY, prompt, { fontSize: `${s.promptFont}px`, color: UI.muted }).setOrigin(0.5));

    if (step === 1) this.buildCountRow();
    else if (this.mode === 'local') this.buildColourToggles();
    else this.buildColourChoices();
    this.buildFooter();
  }

  // The first step of Player vs Computer / Local Multiplayer: the picture, with a tap area over each of its three buttons, and Cancel under it.
  buildPicturedStep1() {
    const { scene } = this;
    const s = layout.setup;
    const gap = 16;
    // The board of the picture is as wide as the ordinary panel, unless the screen is too short for it.
    const popup = POPUPS[this.mode];
    const k = Math.min(s.w / popup.bodyWidth, (layout.height - 40 - s.backH - gap) / popup.height);
    const width = POPUP_MADE_WIDTH * k;
    const height = popup.height * k;
    const top = (layout.height - (height + gap + s.backH)) / 2;
    const left = s.cx - width / 2;
    this.add(this.content, scene.add.image(s.cx, top, SETUP_POPUP_IMAGES[this.mode]).setOrigin(0.5, 0).setDisplaySize(width, height));
    for (const n of PLAYER_COUNTS) {
      const b = popup.buttons[n];
      const x = left + b.x * k;
      const y = top + b.y * k;
      const w = b.w * k;
      const h = b.h * k;
      if (n === this.lastCount) {
        // the choice made last time is outlined in gold, as on the drawn buttons
        this.add(this.content, scene.add.graphics().lineStyle(4, UI.accent, 1).strokeRoundedRect(x - w / 2 - 2, y - h / 2 - 2, w + 4, h + 4, 24));
      }
      const glow = this.add(this.content, scene.add.rectangle(x, y, w, h, 0xffffff, 0).setStrokeStyle(0));
      const area = this.add(this.content, scene.add.rectangle(x, y, w, h, 0xffffff, 0.001).setInteractive({ useHandCursor: true }));
      area.on('pointerover', () => glow.setFillStyle(0xffffff, 0.12));
      area.on('pointerout', () => glow.setFillStyle(0xffffff, 0));
      area.on('pointerdown', () => {
        audio.play('click'); // these buttons are part of the picture, so they make the tap sound themselves
        glow.setFillStyle(0xffffff, 0.35);
        this.chooseCount(n);
      });
    }
    this.buildFooter(top + height + gap + s.backH / 2);
  }

  // The colour step of Player vs Computer / Local Multiplayer: the picture and a row of colour buttons in its empty middle, with Back (and
  // Start, in Local Multiplayer) under it. Player vs Computer has the number of players written into the picture's line; Local Multiplayer
  // has a line under the buttons saying how many colours are chosen. Tapping a colour there rebuilds the step, without the animation.
  buildPicturedColours({ animate = true } = {}) {
    const picture = PICK_BOARDS[this.mode];
    const local = this.mode === 'local';
    const { scene } = this;
    const s = layout.setup;
    const gap = 16;
    const k = Math.min(s.w / picture.bodyWidth, (layout.height - 40 - s.backH - gap) / picture.height);
    const width = PICK_BOARD_MADE_WIDTH * k;
    const height = picture.height * k;
    const top = (layout.height - (height + gap + s.backH)) / 2;
    const left = s.cx - width / 2;
    const board = this.add(this.content, scene.add.image(s.cx, top, PICK_BOARD_IMAGES[this.mode]).setOrigin(0.5, 0).setDisplaySize(width, height));
    const { digit, row, status } = picture;
    let note = null; // the number of players (Player vs Computer) or the count chosen (Local); Play Online has none
    if (local) {
      note = addText(scene, left + status.x * k, top + status.y * k, `${this.picked.length} of ${this.count} chosen`, { fontSize: `${s.promptFont}px`, color: '#ffffff' }).setOrigin(0.5);
    } else if (digit) {
      note = addText(scene, left + digit.x * k, top + digit.y * k, String(this.count), { fontSize: `${Math.round(digit.h * k * 1.35)}px`, color: '#ffffff' }).setOrigin(0.5);
    }
    if (note) this.add(this.content, note);
    const buttonGap = 10;
    const colorW = Math.min(s.colorW, (row.w * k - buttonGap * 3) / PLAYERS.length);
    const rowStart = this.content.length;
    this.colourRow(
      local
        ? (p) => ({
          outlineColor: this.picked.includes(p.id) ? UI.accent : 0xffffff,
          alpha: this.picked.includes(p.id) ? 1 : 0.4,
          onClick: () => this.toggle(p.id),
        })
        : (p) => ({
          outlineColor: p.id === this.lastColor ? UI.accent : 0xffffff,
          onClick: () => this.start([p.id]),
        }),
      { cx: left + row.x * k, y: top + row.y * k, colorW, gap: buttonGap },
    );
    const buttons = this.content.slice(rowStart);
    this.buildFooter(top + height + gap + s.backH / 2);
    if (!animate) return;
    const footer = this.content.slice(rowStart + buttons.length);
    this.entranceDone = Boolean(scene.tweens?.add);
    // The board rises into place, then the number (or count) and the four colours pop in one after the other, and the footer arrives last.
    slideIn(scene, [board], { dy: 40, duration: 300 });
    if (note) growIn(scene, [note], { delay: 220, duration: 300 });
    growIn(scene, buttons, { delay: 280, stagger: 90 });
    slideIn(scene, footer, { dy: 30, delay: 450, duration: 280 });
  }

  buildCountRow() {
    const s = layout.setup;
    const total = s.countW * PLAYER_COUNTS.length + s.countGap * (PLAYER_COUNTS.length - 1);
    PLAYER_COUNTS.forEach((n, i) => {
      const x = s.cx - total / 2 + s.countW / 2 + i * (s.countW + s.countGap);
      this.add(
        this.content,
        new Button(this.scene, x, s.rowY, {
          label: String(n),
          sublabel: 'players',
          color: UI.info,
          width: s.countW,
          height: s.btnH,
          fontSize: s.countFont,
          outlineColor: n === this.lastCount ? UI.accent : 0xffffff,
          onClick: () => this.chooseCount(n),
        }),
      );
    });
  }

  chooseCount(n) {
    this.count = n;
    if (this.mode === 'local') {
      if (n === PLAYER_COUNTS[PLAYER_COUNTS.length - 1]) {
        // Everyone plays: nothing to choose.
        this.start(PLAYERS.map((p) => p.id));
        return;
      }
      // Start from the last selection if it matches this count, otherwise the usual colours for it.
      this.picked = isValidColorSet(this.lastColors) && this.lastColors.length === n ? [...this.lastColors] : playersFor(n);
    }
    this.showStep(2);
  }

  // Computer mode: one colour for the person; tapping it starts the game.
  buildColourChoices() {
    this.colourRow((p) => ({
      outlineColor: p.id === this.lastColor ? UI.accent : 0xffffff,
      onClick: () => this.start([p.id]),
    }));
  }

  // Local mode: toggle which colours play.
  buildColourToggles() {
    this.colourRow((p) => ({
      outlineColor: this.picked.includes(p.id) ? UI.accent : 0xffffff,
      alpha: this.picked.includes(p.id) ? 1 : 0.4,
      onClick: () => this.toggle(p.id),
    }));
  }

  colourRow(optionsFor, { cx = layout.setup.cx, y = layout.setup.rowY, colorW = layout.setup.colorW, gap = layout.setup.colorGap } = {}) {
    const s = layout.setup;
    const total = colorW * PLAYERS.length + gap * (PLAYERS.length - 1);
    PLAYERS.forEach((p, i) => {
      const x = cx - total / 2 + colorW / 2 + i * (colorW + gap);
      const { alpha = 1, ...options } = optionsFor(p);
      const button = new Button(this.scene, x, y, {
        label: p.label,
        color: p.color,
        textColor: p.id === 'yellow' ? '#222222' : '#ffffff', // yellow is too light for white text
        width: colorW,
        height: s.btnH,
        fontSize: Math.min(s.colorFont, (colorW - 16) / (s.colorW - 16) * s.colorFont),
        ...options,
      });
      button.setAlpha(alpha);
      this.add(this.content, button);
    });
  }

  // Selecting beyond the limit drops the oldest pick, so the player is never stuck.
  toggle(id) {
    if (this.picked.includes(id)) this.picked = this.picked.filter((c) => c !== id);
    else this.picked = [...this.picked, id].slice(-this.count);
    this.showStep(2, { animate: false });
  }

  buildFooter(y = layout.setup.backY) {
    const s = layout.setup;
    const common = { color: UI.neutral, width: s.backW, height: s.backH, fontSize: s.backFont };
    const label = this.step === 1 || this.mode === 'online' ? 'Cancel' : 'Back';
    if (this.step === 2 && this.mode === 'local') {
      const half = s.backW / 2 + s.footGap / 2;
      this.add(this.content, new Button(this.scene, s.cx - half, y, { ...common, label, onClick: () => this.back() }));
      const ready = this.picked.length === this.count;
      this.add(this.content, new Button(this.scene, s.cx + half, y, { ...common, label: 'Start', color: UI.ok, onClick: () => this.start([...this.picked]) }).setEnabled(ready));
    } else {
      this.add(this.content, new Button(this.scene, s.cx, y, { ...common, label, onClick: () => this.back() }));
    }
  }

  start(colors) {
    if (this.closed) return;
    const count = this.count;
    this.close();
    this.onStart({ count, colors });
  }

  // Back from the colour step to the player count, or out of the popup from the first step.
  // The colour step drops away, then the player count rises into its place.
  back() {
    if (this.closed || this.leaving) return;
    if (this.step === 2 && this.mode !== 'online') {
      const { scene } = this;
      if (!scene.time?.delayedCall || !scene.tweens?.add) {
        this.showStep(1);
        return;
      }
      this.leaving = true; // taps and Escape are ignored until the count step is there
      popupOut(scene, this.content, { cover: false });
      this.content = [];
      scene.time.delayedCall(LEAVE_MS, () => {
        this.leaving = false;
        if (this.closed) return;
        this.showStep(1);
        slideIn(scene, this.content, { dy: 40, duration: 260 });
      });
      return;
    }
    this.close();
    this.onCancel?.();
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.scene.input.keyboard?.off('keydown-ESC', this.escape);
    popupOut(this.scene, [...this.frame, ...this.content]);
    this.frame = [];
    this.content = [];
  }
}
