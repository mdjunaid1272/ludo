import Phaser from 'phaser';
import { CODE_BOARD_IMAGE, ROOM_BUTTON_IMAGES, ROOM_ROW_IMAGES, AVATAR_KEYS, LOBBY_ROW_IMAGES, LOBBY_SEARCH_IMAGE, LOBBY_YOU_IMAGE } from '../config/assets.js';
import { COLORS, PLAYERS } from '../config/constants.js';
import { LOBBY_MADE_WIDTH, LOBBY_PLAYER_ROW, LOBBY_SEARCH_ROW } from '../config/lobbyBoard.js';
import { assignAvatars } from '../game/avatars.js';
import { makePalette } from '../config/palette.js';
import { perspectiveColors } from '../game/perspective.js';
import { estimateTextWidth, layout } from '../config/layout.js';
import { settingsStore } from '../config/settingsStore.js';
import { Button } from '../objects/Button.js';
import { addBackground } from '../ui/background.js';
import { PLAY_ONLINE_SIZE, ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from '../online/protocol.js';
import { onlineSession } from '../online/session.js';
import { fadeIn, float, goTo, pulse, slideIn } from '../systems/transitions.js';
import { Toast } from '../ui/Toast.js';
import { addText } from '../ui/SpriteText.js';
import { UI } from '../ui/theme.js';
import { sharpCamera } from '../systems/sharpness.js';
import { codeGeometry } from '../config/codeBoard.js';
import { glossyKey } from '../ui/GlossyKey.js';
import { ROOM_BUTTON_CROPS, ROOM_ROW, ROOM_ROW_MADE_WIDTH } from '../config/roomLobby.js';
import { audio } from '../systems/audio.js';
import { codeInput } from '../ui/codeInput.js';

// What to tell people when the server says no (the server's own wording is used for anything not listed).
const FRIENDLY = {
  no_such_room: 'No room with that code.',
  room_full: 'That room is full.',
  in_progress: 'That game has already started.',
  bad_token: 'You were away too long, so you left the game.',
  not_enough_players: 'At least two players are needed.',
  busy: 'The server is busy. Try again later.',
  replaced: 'You joined from another window.',
};

// Everything between the main menu and the game for online play: connecting, create / join, the code
// keypad, and the lobby where seats are taken and the host starts the game. One scene, several screens;
// each screen is rebuilt from the shared online session, so rotating the device (which rebuilds scenes) keeps
// the person where they were.
export class OnlineScene extends Phaser.Scene {
  constructor() {
    super('OnlineScene');
  }

  // `data.intent` says which splash button opened this scene: 'play' (search for a match at once) or 'friends'.
  create(data) {
    sharpCamera(this);
    addBackground(this);
    fadeIn(this);
    this.intent = data?.intent ?? null;
    this.wantedColor = data?.color ?? null; // the colour chosen in the Play Online popup
    this.session = onlineSession;
    this.layer = [];
    this.screen = null;
    this.entry = '';
    this.busy = false;
    this.alive = true;
    this.seen = new Set(); // seats already shown on the search screen (a new one slides in)
    this.toast = new Toast(this);
    this.keyHandler = null;

    const s = this.session;
    const offs = [
      s.on('joined', () => {
        this.busy = false;
        this.show('lobby');
      }),
      s.on('room', () => {
        if (this.screen === 'lobby') this.show('lobby');
      }),
      s.on('lobby', () => this.show('lobby')),
      s.on('started', () => goTo(this, 'GameScene', { mode: 'online' })),
      s.on('status', ({ status }) => this.onStatus(status)),
      s.on('error', (error) => this.onError(error)),
    ];
    this.onEsc = () => this.back();
    this.input.keyboard?.on('keydown-ESC', this.onEsc);
    this.events.once('shutdown', () => {
      this.alive = false;
      offs.forEach((off) => off());
      this.input.keyboard?.off('keydown-ESC', this.onEsc);
      this.removeKeys();
    });

    if (s.game) goTo(this, 'GameScene', { mode: 'online' });
    else if (s.client?.connected) this.landing();
    else this.startConnecting();
  }

  // --- navigation --------------------------------------------------------------------------------

  // Where to go once connected: back into the room you are in, or straight to what the splash button asked for. There is no screen of
  // choices in between, also when this browser still remembers a room from an earlier game.
  landing() {
    if (this.session.inRoom) return this.show('lobby');
    if (this.intent === 'friends') return this.show('friends');
    if (this.intent === 'play') {
      this.show('finding');
      return this.findMatch();
    }
    return this.goMenu();
  }
  startConnecting() {
    this.show('connecting');
    this.session
      .connect()
      .then(() => {
        if (this.alive && this.screen === 'connecting') this.landing();
      })
      .catch((error) => {
        console.warn('Online connection failed:', error?.message ?? error);
        if (this.alive) this.show('failed');
      });
  }

  goMenu() {
    this.session.disconnect();
    goTo(this, 'MenuScene');
  }

  back() {
    switch (this.screen) {
      case 'friends':
        return this.goMenu();
      case 'create':
      case 'join':
        return this.show('friends');
      case 'lobby':
        this.session.leave();
        return this.goMenu();
      default:
        return this.goMenu();
    }
  }

  onStatus(status) {
    if (status === 'reconnecting') this.toast.hold('Connection lost. Reconnecting...');
    else if (status === 'connected' && this.wasReconnecting) {
      this.toast.show('Reconnected');
      if (this.screen === 'connecting') this.landing();
    } else if (status === 'failed' && this.screen !== 'connecting' && this.screen !== 'failed') {
      this.toast.clear();
      this.show('failed');
    }
    this.wasReconnecting = status === 'reconnecting';
  }

  onError({ code, message }) {
    this.busy = false;
    this.toast.show(FRIENDLY[code] ?? message ?? 'Something went wrong.');
    if (code === 'bad_token' || code === 'replaced' || this.screen === 'finding') this.show('stopped');
  }

  // --- building screens --------------------------------------------------------------------------

  own(object) {
    this.layer.push(object);
    return object;
  }

  clearLayer() {
    this.removeKeys();
    for (const item of this.layer) {
      this.tweens?.killTweensOf?.(item); // the endless ones would otherwise run on
      item.destroy();
    }
    this.pulsing = null;
    this.layer = [];
  }

  show(screen) {
    if (!this.alive) return;
    // A screen that is new slides in. One rebuilt because the room changed stays put, except in the first moment, when the server's
    // first messages arrive together and would cut the entrance off.
    const now = this.time?.now ?? 0;
    if (screen !== this.screen) this.enteredAt = now;
    this.arriving = screen !== this.screen || now - this.enteredAt < 150;
    this.clearLayer();
    this.screen = screen;
    this[`build_${screen}`]();
  }

  header(info) {
    const o = layout.online;
    // the With Friends screens (and a private room you come back to) say so; Play Online keeps its own title
    const { room } = this.session;
    const friends = this.intent === 'friends' || Boolean(room && !room.matchmaking);
    const title = this.own(addText(this, layout.width / 2, o.titleY, friends ? 'With Friends' : 'Online Multiplayer',{ fontSize: `${o.titleFont}px`, color: '#ffffff' }).setOrigin(0.5));
    if (this.arriving) slideIn(this, [title], { dy: -60, duration: 380 });
    float(this, title, { distance: 4, duration: 1500, delay: 500 });
    if (info) {
      const line = this.own(addText(this, layout.width / 2, o.infoY, info, { fontSize: `${o.infoFont}px`, color: UI.muted, align: 'center' }).setOrigin(0.5));
      if (this.arriving) slideIn(this, [line], { dy: 0, duration: 300, delay: 150, ease: 'Linear' });
    }
  }

  // A centred stack of buttons under the header: [{ label, color, onClick, enabled }].
  stack(items) {
    const { stack } = layout.online;
    items.forEach((item, i) => {
      const button = this.own(new Button(this, layout.width / 2, stack.ys[i] + (item.lower ?? 0) * stack.h, { label: item.label, color: item.color, width: stack.w, height: stack.h, fontSize: stack.font, onClick: item.onClick }).setEnabled(item.enabled !== false));
      // from left and right in turn, then the choices keep bobbing
      if (this.arriving) slideIn(this, [button], { dx: i % 2 ? 280 : -280, dy: 0, duration: 380, delay: 80 + i * 90 });
      if (item.label !== 'Back' && item.label !== 'Cancel') float(this, button, { distance: 5, duration: 1100, delay: 700 + i * 220 });
    });
  }

  build_connecting() {
    this.header('Connecting to the server...');
    this.stack([{ label: 'Cancel', color: UI.neutral, onClick: () => this.goMenu() }]);
  }

  build_failed() {
    this.header('Could not connect');
    this.stack([
      { label: 'Try again', color: UI.ok, onClick: () => this.startConnecting() },
      { label: 'Back', color: UI.neutral, onClick: () => this.goMenu() },
    ]);
    // Say where it tried, so a wrong or unreachable server address is obvious (the browser gives no other detail).
    let url;
    try {
      url = this.session.getUrl();
    } catch {
      url = '';
    }
    const lines = ['The game server did not answer at', url, 'Check that it is running'].filter(Boolean);
    const { stack } = layout.online;
    const font = Math.min(layout.online.infoFont * 0.85, ...lines.map((l) => (layout.width - 40) / estimateTextWidth(l.length, 1)));
    lines.forEach((line, i) => this.own(addText(this, layout.width / 2, stack.ys[1] + stack.h / 2 + 30 + font * 1.4 * (i + 0.5), line, { fontSize: `${font}px`, color: UI.muted, align: 'center' }).setOrigin(0.5)));
  }

  // Shown while the search request is on its way (before the server puts you in a match).
  build_finding() {
    this.header('Looking for players...');
    this.stack([{ label: 'Cancel', color: UI.neutral, onClick: () => this.goMenu() }]);
  }

  // The server ended it (the search was refused, or the seat is gone); the message is in the toast.
  build_stopped() {
    this.header('Could not continue');
    this.stack([{ label: 'Back', color: UI.neutral, onClick: () => this.goMenu() }]);
  }
  // "Play online": starts searching at once for a 4-player match with other people; computers fill the empty seats
  // after 20 seconds.
  findMatch() {
    if (this.busy) return;
    this.busy = true;
    // The colour from the popup; if there is none, the colour used last time.
    this.session.quick(PLAY_ONLINE_SIZE, this.wantedColor ?? settingsStore.load().humanColor);
  }

  build_friends() {
    this.header('Create a room or join one');
    this.stack([
      { label: 'Create a room', color: COLORS.green, onClick: () => this.show('create') },
      { label: 'Join with a code', color: COLORS.blue, onClick: () => this.openJoin() },
      { label: 'Back', color: UI.neutral, lower: 0.35, onClick: () => this.goMenu() },
    ]);
  }

  build_create() {
    this.header('How many friends?');
    const make = (friends) => () => {
      if (this.busy) return;
      this.busy = true;
      const settings = settingsStore.load();
      this.session.create({ seats: friends + 1, rules: settings.rules, difficulty: settings.difficulty });
    };
    this.stack([
      ...[1, 2, 3].map((n) => ({ label: n === 1 ? '1 friend' : `${n} friends`, color: UI.info, onClick: make(n) })),
      { label: 'Back', color: UI.neutral, lower: 0.35, onClick: () => this.show('friends') },
    ]);
  }

  // --- room code keypad --------------------------------------------------------------------------

  openJoin() {
    this.entry = '';
    this.show('join');
  }

  build_join() {
    // Desktop: type the letters, Backspace to delete, Enter to join.
    this.keyHandler = (event) => {
      if (this.codeField && event.target === this.codeField.element) return; // the field reports what it gets itself
      const key = event.key?.toUpperCase();
      if (event.key === 'Backspace') this.deleteLetter();
      else if (event.key === 'Enter') this.submitCode();
      else if (key?.length === 1 && ROOM_CODE_ALPHABET.includes(key)) this.typeLetter(key);
    };
    this.input.keyboard?.on('keydown', this.keyHandler);
    if (this.textures?.exists?.(CODE_BOARD_IMAGE)) this.buildCodeBoard();
    else this.buildPlainKeypad();
    this.refreshCode();
  }

  // The "Join room" board (src/config/codeBoard.js), scaled to the screen, with the slots and glossy keys on it.
  buildCodeBoard() {
    const g = codeGeometry(ROOM_CODE_LENGTH);
    const k = Math.min((layout.width - 12) / g.width, (layout.height - 24) / g.height);
    const left = (layout.width - g.width * k) / 2;
    const top = Math.min((layout.height - g.height * k) / 2, layout.height * 0.07); // high up, clear of the phone's keyboard
    const at = ({ x, y, w, h }) => ({ x: left + x * k, y: top + y * k, w: w * k, h: h * k });
    const write = ({ x, y, size }, words, color) => this.own(addText(this, left + x * k, top + y * k, words, { fontSize: `${size * k}px`, color }).setOrigin(0.5));

    this.own(this.add.image(layout.width / 2, top + (g.height * k) / 2, CODE_BOARD_IMAGE)).setDisplaySize(g.width * k, g.height * k);
    write(g.title, 'Join room', '#ffffff');
    write(g.caption, 'Enter the room code', '#ffe66a');
    this.boxes = g.slots.map((slot) => {
      const r = at(slot);
      const bg = this.own(this.add.graphics());
      const text = this.own(addText(this, r.x, r.y, '', { fontSize: `${g.slotFont * k}px`, color: '#ffffff' }).setOrigin(0.5));
      return { r, bg, text, glossy: true };
    });
    write(g.hint, 'Tap the boxes to type', '#d9ccff');
    const action = (i, label, color, onClick) => this.own(glossyKey(this, { ...at(g.actions[i]), label, color, fontSize: g.actionFont * k, onClick }));
    action(0, 'Back', 0x8e44ec, () => this.show('friends'));
    this.joinButton = action(1, 'Join', 0x22a83a, () => this.submitCode());

    const [first] = this.boxes;
    const last = this.boxes[this.boxes.length - 1];
    this.codeField = codeInput(this, {
      area: { left: first.r.x - first.r.w / 2, top: first.r.y - first.r.h / 2, width: last.r.x - first.r.x + first.r.w, height: first.r.h },
      alphabet: ROOM_CODE_ALPHABET,
      length: ROOM_CODE_LENGTH,
      onChange: (value) => {
        this.entry = value;
        this.refreshCode();
      },
      onEnter: () => this.submitCode(),
    });
    this.codeField?.set(this.entry);
    if (this.arriving) slideIn(this, this.layer, { dy: -70, duration: 420 }); // the board and all on it drop in together
  }

  // Drawn without pictures.
  buildPlainKeypad() {
    const k = layout.online.keypad;
    this.header('Enter the room code');
    this.boxes = [];
    for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
      const r = k.boxRect(i);
      const bg = this.own(this.add.graphics());
      const text = this.own(addText(this, r.x, r.y, '', { fontSize: `${k.codeFont}px`, color: '#ffffff' }).setOrigin(0.5));
      this.boxes.push({ r, bg, text });
    }
    [...ROOM_CODE_ALPHABET].forEach((letter, i) => {
      const r = k.keyRect(i);
      this.own(new Button(this, r.x, r.y, { label: letter, color: UI.info, width: r.w, height: r.h, fontSize: k.keyFont, onClick: () => this.typeLetter(letter) }));
    });
    const bottom = (j, label, color, onClick) => {
      const r = k.bottomRect(j);
      return this.own(new Button(this, r.x, r.y, { label, color, width: r.w, height: r.h, fontSize: k.bottomFont, onClick }));
    };
    bottom(0, 'Back', UI.neutral, () => this.show('friends'));
    bottom(1, 'Delete', UI.neutral, () => this.deleteLetter());
    this.joinButton = bottom(2, 'Join', UI.ok, () => this.submitCode());
  }

  removeKeys() {
    if (this.keyHandler) this.input?.keyboard?.off('keydown', this.keyHandler);
    this.keyHandler = null;
    this.codeField?.remove();
    this.codeField = null;
  }

  typeLetter(letter) {
    if (this.screen !== 'join' || this.entry.length >= ROOM_CODE_LENGTH) return;
    this.entry += letter;
    this.codeField?.set(this.entry);
    this.refreshCode();
  }

  deleteLetter() {
    if (this.screen !== 'join') return;
    this.entry = this.entry.slice(0, -1);
    this.codeField?.set(this.entry);
    this.refreshCode();
  }

  refreshCode() {
    this.boxes.forEach((box, i) => {
      const { r, bg, text, glossy } = box;
      const letter = this.entry[i] ?? '';
      text.setText(letter);
      if (letter && letter !== box.letter && this.tweens?.add) {
        // a typed letter pops into its box
        text.setScale(1.8);
        this.tweens.add({ targets: text, scale: 1, duration: 220, ease: 'Back.easeOut' });
      }
      box.letter = letter;
      const active = i === this.entry.length;
      if (glossy) {
        const radius = r.w * 0.18;
        const rim = active ? r.w * 0.09 : r.w * 0.055;
        bg.clear()
          .fillStyle(active ? 0xfff27a : 0xffcf33, 1)
          .fillRoundedRect(r.x - r.w / 2, r.y - r.h / 2, r.w, r.h, radius)
          .fillStyle(active ? 0x3d1a9e : 0x1c0a5c, 1)
          .fillRoundedRect(r.x - r.w / 2 + rim, r.y - r.h / 2 + rim, r.w - rim * 2, r.h - rim * 2, radius - rim / 2);
        return;
      }
      bg.clear()
        .fillStyle(UI.panel, 1)
        .fillRoundedRect(r.x - r.w / 2, r.y - r.h / 2, r.w, r.h, 14)
        .lineStyle(active ? 4 : 2, active ? UI.accent : UI.border, 1)
        .strokeRoundedRect(r.x - r.w / 2, r.y - r.h / 2, r.w, r.h, 14);
    });
    const ready = this.entry.length === ROOM_CODE_LENGTH;
    this.joinButton.setEnabled(ready);
    if (ready && this.pulsing !== this.joinButton) {
      this.pulsing = this.joinButton;
      pulse(this, this.joinButton, { by: 1.07, duration: 450 });
    } else if (!ready && this.pulsing === this.joinButton) {
      this.pulsing = null;
      this.tweens?.killTweensOf?.(this.joinButton);
      this.joinButton.setScale?.(1);
    }
  }

  submitCode() {
    if (this.screen !== 'join' || this.entry.length !== ROOM_CODE_LENGTH || this.busy) return;
    this.busy = true;
    this.session.join(this.entry);
  }

  // --- lobby -------------------------------------------------------------------------------------

  build_lobby() {
    const { session } = this;
    const { room } = session;
    const lb = layout.online.lobby;
    if (!room) {
      this.header('Joining...');
      return;
    }
    if (room.matchmaking) return this.buildSearching(room);
    const host = session.isHost;
    this.header(host ? 'Share this code with friends' : 'Waiting for the host...');

    this.own(addText(this, lb.label.x, lb.label.y, 'Room code (tap to copy)', { fontSize: `${lb.label.font}px`, color: UI.muted }).setOrigin(0.5));
    const code = this.own(
      addText(this, lb.code.x, lb.code.y, room.code, { fontSize: `${lb.code.font}px`, color: '#ffd54f' })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true }),
    );
    code.on('pointerdown', () => this.copyCode(room.code));
    if (this.arriving) slideIn(this, [code], { dy: -40, duration: 360, delay: 200 });
    pulse(this, code, { by: 1.08, duration: 800, delay: 700 });

    if (this.textures?.exists?.(ROOM_BUTTON_IMAGES.leave)) return this.pictureSeats(room, host);

    const free = room.maxSeats - room.seats.length;
    const palette = this.roomPalette(room);
    PLAYERS.forEach((p, i) => this.seatRow(palette.entry(p.id), room.seats.find((s) => s.color === p.id), lb.seats[i], host, free));

    const [a0, a1, a2] = lb.actions;
    const action = (r, label, color, onClick, enabled = true) =>
      this.own(new Button(this, r.x, r.y, { label, color, width: r.w, height: r.h, fontSize: lb.actionFont, onClick }).setEnabled(enabled));
    if (host) {
      action(a0, 'Add computer', UI.info, () => session.send({ t: 'addAi' }), free > 0);
      action(a1, 'Start game', UI.ok, () => session.send({ t: 'start' }), room.seats.length >= 2);
    }
    action(a2, 'Leave', UI.danger, () => this.back());
  }

  // The lobby's four seat rows and its buttons from the pictures (src/config/roomLobby.js). In portrait the buttons stand under the
  // rows; in landscape the rows are on the right and the buttons stay in the left column.
  pictureSeats(room, host) {
    const lb = layout.online.lobby;
    const portrait = layout.orientation === 'portrait';
    const first = lb.seats[0];
    const top = first.y - first.h / 2;
    const gap = 8;
    const ratio = ROOM_ROW.height / ROOM_ROW_MADE_WIDTH;
    // Add computer and Start game stand side by side, together as wide as a row: this is their height for each unit of that width
    const tall = ROOM_BUTTON_CROPS.add.h / (ROOM_BUTTON_CROPS.add.w + ROOM_BUTTON_CROPS.start.w);
    const under = portrait ? (host ? 2 : 1) * tall : 0;
    const spare = layout.height - 16 - top - gap * (PLAYERS.length + 2);
    const w = Math.min(portrait ? layout.width - 20 : first.w, spare / (PLAYERS.length * ratio + under));
    const h = w * ratio;

    const palette = this.roomPalette(room);
    const avatars = assignAvatars(PLAYERS.map((p) => p.id), room.code, AVATAR_KEYS);
    PLAYERS.forEach((p, i) => {
      const player = palette.entry(p.id);
      const seat = room.seats.find((s) => s.color === p.id);
      const parts = this.pictureSeat(first.x, top + h / 2 + i * (h + gap), w, player, seat, host, seat && avatars[seat.color]);
      const taken = seat ? seat.color : null;
      if (this.arriving) slideIn(this, parts, { dx: i % 2 ? 320 : -320, dy: 0, duration: 420, delay: 150 + i * 90 });
      else if (taken && !this.seen.has(taken)) slideIn(this, parts, { dx: -60, dy: 0, duration: 320 }); // someone has just sat down
      if (taken) this.seen.add(taken);
      else this.seen.delete(p.id);
    });

    const free = room.maxSeats - room.seats.length;
    const rowsEnd = top + PLAYERS.length * (h + gap);
    let order = 0;
    const button = (x, y, name, width, onClick, enabled = true) => {
      const crop = ROOM_BUTTON_CROPS[name];
      const image = this.own(this.add.image(x, y, ROOM_BUTTON_IMAGES[name])).setDisplaySize(width, (width * crop.h) / crop.w);
      if (this.arriving) slideIn(this, [image], { dy: 90, duration: 380, delay: 500 + order++ * 90 });
      if (!enabled) return image.setTint(0x777777);
      const { scaleX, scaleY } = image;
      if (name === 'start') pulse(this, image, { delay: 1000 });
      image.setInteractive({ useHandCursor: true });
      image.on('pointerover', () => image.setTint(0xe4e4e4));
      image.on('pointerout', () => image.clearTint());
      image.on('pointerdown', () => {
        audio.play('click');
        this.tweens?.add({ targets: image, scaleX: scaleX * 0.93, scaleY: scaleY * 0.93, duration: 70, yoyo: true });
        onClick();
      });
      return image;
    };
    const [a0, a1, a2] = lb.actions;
    const { add, start, leave } = ROOM_BUTTON_CROPS;
    const across = (crop, height) => (crop.w * height) / crop.h;
    const height = portrait ? (w - gap) * tall : (a0.w * add.h) / add.w;
    const firstY = portrait ? rowsEnd + gap + height / 2 : a0.y;
    if (host) {
      const x0 = portrait ? first.x - w / 2 + across(add, height) / 2 : a0.x;
      const x1 = portrait ? first.x + w / 2 - across(start, height) / 2 : a1.x;
      button(x0, firstY, 'add', across(add, height), () => this.session.send({ t: 'addAi' }), free > 0);
      button(x1, firstY, 'start', portrait ? across(start, height) : a1.w, () => this.session.send({ t: 'start' }), room.seats.length >= 2);
    }
    button(a2.x, portrait ? firstY + (host ? height + gap : 0) : a2.y, 'leave', across(leave, height), () => this.back());
  }

  // One seat's row: who sits there, and what tapping it does. Returns what it is made of, to be animated together.
  pictureSeat(cx, cy, w, player, seat, host, avatar) {
    const { session } = this;
    const from = this.layer.length;
    const { status, tap } = this.seatState(player, seat, host);
    const k = w / ROOM_ROW_MADE_WIDTH;
    const left = cx - w / 2;
    const top = cy - (ROOM_ROW.height * k) / 2;
    const images = ROOM_ROW_IMAGES[player.colorId ?? player.id];
    if (seat) {
      const { window } = ROOM_ROW;
      this.own(this.add.circle(left + window.x * k, top + window.y * k, window.r * k * 1.04, 0x1a0b3d));
      if (avatar && this.textures.exists(avatar)) {
        const face = this.own(this.add.image(left + window.x * k, top + window.y * k, avatar));
        face.setScale((window.r * 2 * k * 1.04) / Math.min(face.width, face.height));
      }
    }
    const row = this.own(this.add.image(cx, cy, seat ? images.taken : images.free)).setDisplaySize(w, ROOM_ROW.height * k);

    const { text } = ROOM_ROW;
    const widest = (seat ? text.takenWidth : text.freeWidth) * k;
    const write = (dy, words, size, color) => {
      const label = this.own(addText(this, left + text.x * k, top + (text.middle + dy) * k, words, { fontSize: `${size * k}px`, color }).setOrigin(0, 0.5));
      if (label.width > widest) label.setScale(widest / label.width);
    };
    write(-text.apart, seat ? seat.name : player.label, text.name, '#ffffff');
    write(text.apart, status, text.status, seat && seat.color === session.color ? '#ffe23a' : '#e8e0ff');
    if (tap) {
      row.setInteractive({ useHandCursor: true });
      row.on('pointerdown', tap);
    }
    return this.layer.slice(from);
  }

  // "Play online": waiting to be matched. Shows who has been found and a countdown; when it reaches zero the
  // server fills the empty seats with computers and starts the game.
  buildSearching(room) {
    const lb = layout.online.lobby;
    const full = room.seats.length >= room.maxSeats;
    this.header(full ? 'Match found!' : 'Looking for players...');
    if (full) this.own(addText(this, lb.label.x, lb.label.y, 'Starting the game', { fontSize: `${lb.label.font}px`, color: UI.muted }).setOrigin(0.5));

    const counter = this.own(
      addText(this, lb.code.x, lb.code.y, '', { fontSize: `${lb.code.font}px`, color: '#ffd54f' }).setOrigin(0.5),
    );
    const endsAt = Date.now() + (room.matchMsLeft ?? 0);
    let shown = null;
    const tick = () => {
      const value = full ? '...' : `${Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))}`;
      if (value === shown) return;
      const first = shown === null;
      shown = value;
      counter.setText(value);
      if (!first && this.tweens?.add) {
        // each second of the countdown lands with a bounce
        counter.setScale(1.45);
        this.tweens.add({ targets: counter, scale: 1, duration: 280, ease: 'Back.easeOut' });
      }
    };
    tick();
    if (this.arriving) slideIn(this, [counter], { dy: -40, duration: 360, delay: 200 });
    if (full) pulse(this, counter, { by: 1.25, duration: 300 });
    const timer = this.time.addEvent({ delay: 250, loop: true, callback: tick });
    this.own({ destroy: () => timer.remove(false) });

    this.searchRows(room);
  }

  // The four rows of the search screen (the picture's panels, see config/lobbyBoard.js) and Cancel under them. They are as wide as
  // the screen allows without pushing Cancel off the bottom.
  searchRows(room) {
    const lb = layout.online.lobby;
    const portrait = layout.orientation === 'portrait';
    const first = lb.seats[0];
    const cancel = lb.actions[2];
    const top = first.y - first.h / 2;
    const gap = 8;
    const room4 = layout.height - 16 - top - (portrait ? cancel.h + 16 : 0) - gap * (room.maxSeats - 1);
    const ratio = LOBBY_PLAYER_ROW.height / LOBBY_MADE_WIDTH;
    const w = Math.min(portrait ? layout.width - 30 : first.w, room4 / (room.maxSeats * ratio));
    const h = w * ratio;

    const palette = this.roomPalette(room);
    // the same faces the players will have on the board: there they are also picked from the room code
    const avatars = assignAvatars(PLAYERS.map((p) => p.id), room.code, AVATAR_KEYS);
    const spinners = [];
    for (let i = 0; i < room.maxSeats; i++) {
      const y = top + h / 2 + i * (h + gap);
      const seat = room.seats[i];
      const from = this.layer.length;
      if (this.arriving && seat) this.seen.add(seat.color); // it comes in with the other rows
      if (seat) this.foundRow(first.x, y, w, seat, palette.entry(seat.color), avatars[seat.color]);
      else spinners.push(this.emptyRow(first.x, y, w));
      if (this.arriving) slideIn(this, this.layer.slice(from), { dx: i % 2 ? 320 : -320, dy: 0, duration: 420, delay: 150 + i * 90 });
    }
    if (spinners.length) this.turnSpinners(spinners);

    const rowsEnd = top + room.maxSeats * (h + gap);
    const cancelY = portrait ? rowsEnd + 8 + cancel.h / 2 : cancel.y;
    const button = this.own(new Button(this, cancel.x, cancelY, { label: 'Cancel', color: UI.danger, width: cancel.w, height: cancel.h, fontSize: lb.actionFont, onClick: () => this.back() }));
    if (this.arriving) slideIn(this, [button], { dy: 90, duration: 380, delay: 550 });
    float(this, button, { distance: 4, duration: 1100, delay: 1000 });
  }

  // A person (or computer) who is in: the row in their seat's colour, their avatar in its window, their name, and "YOU" on yours.
  foundRow(cx, cy, w, seat, player, avatar) {
    const k = w / LOBBY_MADE_WIDTH;
    const row = LOBBY_PLAYER_ROW;
    const left = cx - w / 2;
    const top = cy - (row.height * k) / 2;
    const mine = seat.color === this.session.color;
    const parts = [];
    const add = (object) => {
      parts.push(this.own(object));
      return object;
    };

    const ax = left + row.avatar.x * k;
    const ay = top + row.avatar.y * k;
    add(this.add.circle(ax, ay, row.avatar.r * k * 1.04, 0x8c02f8));
    if (avatar && this.textures.exists(avatar)) {
      const face = add(this.add.image(ax, ay, avatar));
      face.setScale((row.avatar.r * 2 * k * 1.06) / Math.min(face.width, face.height));
    }
    add(this.add.image(cx, cy, LOBBY_ROW_IMAGES[player.colorId ?? player.id]).setDisplaySize(w, row.height * k));

    const write = (at, text, height, color) => {
      const label = add(addText(this, left + at.x * k, top + at.y * k, text, { fontSize: `${height * k}px`, color }).setOrigin(0, 0.5));
      if (label.width > row.name.maxW * k) label.setScale((row.name.maxW * k) / label.width); // a long name shrinks to fit
    };
    write(row.name, seat.name, row.name.h, '#ffffff');
    if (mine) {
      const p = row.pill;
      add(this.add.image(left + p.x * k, top + p.y * k, LOBBY_YOU_IMAGE).setOrigin(0).setDisplaySize(p.w * k, p.h * k));
    } else {
      write(row.subtitle, 'Player found', row.subtitle.h, '#ffd54f'); // computers that fill a public match arrive like people
    }

    // a seat that has just been taken slides in; the ones already there stay put when the screen is rebuilt
    if (!this.seen.has(seat.color)) {
      this.seen.add(seat.color);
      slideIn(this, parts, { dx: -40, dy: 0, duration: 280 });
    }
  }

  // An empty seat: the "Searching..." row. Returns where its turning spinner is drawn.
  emptyRow(cx, cy, w) {
    const k = w / LOBBY_MADE_WIDTH;
    const row = LOBBY_SEARCH_ROW;
    this.own(this.add.image(cx, cy, LOBBY_SEARCH_IMAGE).setDisplaySize(w, row.height * k));
    const { spinner } = row;
    return { g: this.own(this.add.graphics()), x: cx - w / 2 + spinner.x * k, y: cy - (row.height * k) / 2 + spinner.y * k, r: spinner.r * k, dot: spinner.dot * k };
  }

  // The dots of the empty rows chase each other round, for as long as the screen is up.
  turnSpinners(spinners) {
    const dots = 12;
    let head = 0;
    const draw = () => {
      head = (head + 1) % dots;
      for (const { g, x, y, r, dot } of spinners) {
        g.clear();
        for (let i = 0; i < dots; i++) {
          const a = (i / dots) * Math.PI * 2;
          const behind = (head - i + dots) % dots; // 0 = the brightest dot, the others fade behind it
          g.fillStyle(0xffffff, Math.max(0.25, 1 - behind * 0.075)).fillCircle(x + Math.cos(a) * r, y + Math.sin(a) * r, dot);
        }
      }
    };
    draw();
    const timer = this.time.addEvent({ delay: 80, loop: true, callback: draw });
    this.own({ destroy: () => timer.remove(false) });
  }
  // How this screen paints the seats of a room: your own seat in the colour you asked for, the others in different colours
  // (the same map the game uses, see game/perspective.js). Seats nobody has taken keep their own colour.
  roomPalette(room) {
    const { session } = this;
    const taken = room.seats.map((s) => s.color);
    return makePalette(session.color ? perspectiveColors({ seat: session.color, preferred: session.preferred, seats: taken }) : {});
  }

  // The two lines of a lobby row: a name (or a colour, for a free seat) and, smaller under it, what that seat is.
  rowText(r, title, subtitle, taken) {
    const font = layout.online.lobby.seatFont;
    const small = Math.max(font * 0.72, 10);
    const x = r.x - r.w / 2 + 56;
    const color = taken ? '#ffffff' : UI.muted;
    this.own(addText(this, x, subtitle ? r.y - font * 0.45 : r.y, title, { fontSize: `${font}px`, color }).setOrigin(0, 0.5));
    if (subtitle) this.own(addText(this, x, r.y + font * 0.62, subtitle, { fontSize: `${small}px`, color: UI.muted }).setOrigin(0, 0.5));
  }

  // What a seat's row says, and what tapping it does (null: nothing).
  seatState(player, seat, host) {
    const { session } = this;
    const mine = player.id === session.color;
    let status = 'Empty (tap to sit)';
    let tap = () => session.send({ t: 'color', color: player.id });
    if (seat?.kind === 'ai') {
      status = host ? 'Computer - tap to remove' : 'Computer';
      tap = host ? () => session.send({ t: 'removeAi', color: player.id }) : null;
    } else if (seat) {
      status = `${mine ? 'You' : 'Player'}${seat.host ? ' - host' : ''}${seat.connected ? '' : ' - offline'}`;
      tap = null;
    }
    return { status, tap };
  }

  // One of the four colour rows: who sits there, and what tapping it does.
  seatRow(player, seat, r, host) {
    const { session } = this;
    const mine = player.id === session.color;
    const { status, tap } = this.seatState(player, seat, host);

    const bg = this.own(this.add.graphics());
    bg.fillStyle(seat ? UI.panelLight : UI.panel, 1).fillRoundedRect(r.x - r.w / 2, r.y - r.h / 2, r.w, r.h, 12);
    bg.lineStyle(mine ? 4 : 2, mine ? player.color : UI.border, 1).strokeRoundedRect(r.x - r.w / 2, r.y - r.h / 2, r.w, r.h, 12);
    this.own(this.add.circle(r.x - r.w / 2 + 28, r.y, Math.min(r.h * 0.3, 18), player.color).setStrokeStyle(2, 0xffffff).setAlpha(seat ? 1 : 0.45));
    this.rowText(r, seat ? seat.name : player.label, status, Boolean(seat));
    if (tap) {
      const hit = this.own(this.add.rectangle(r.x, r.y, r.w, r.h, 0x000000, 0).setInteractive({ useHandCursor: true }));
      hit.on('pointerdown', tap);
    }
  }

  copyCode(code) {
    const done = () => this.toast.show('Room code copied');
    try {
      const copied = navigator.clipboard?.writeText(code);
      if (copied) copied.then(done, () => this.toast.show(`Room code: ${code}`));
      else this.toast.show(`Room code: ${code}`);
    } catch {
      this.toast.show(`Room code: ${code}`);
    }
  }
}
