import computerUrl from '../../img/buttons/player-Vs-computer.png';
import friendsUrl from '../../img/buttons/with-friends.png';
import localUrl from '../../img/buttons/Local-multiplayer.png';
import onlineUrl from '../../img/buttons/play-online.png';
import menuButtonUrl from '../../img/buttons/menu-button-small.png'; // 256 px copies of menu-button.png and restart-button.png (tools/shrinkImage.mjs)
import restartButtonUrl from '../../img/buttons/restart-button-small.png';
import createRoomUrl from '../../img/buttons/create-room-button-small.png'; // the two buttons of img/UI boards/Glossy Game Room Buttons.png, cut apart, 880 px wide
import joinCodeUrl from '../../img/buttons/join-code-button-small.png';
import friends1Url from '../../img/buttons/friends-1-button-small.png'; // img/buttons/1.png to 3.png with the empty margin cut off
import friends2Url from '../../img/buttons/friends-2-button-small.png';
import friends3Url from '../../img/buttons/friends-3-button-small.png';
import chatButtonUrl from '../../img/buttons/chat-button-small.png'; // chat-button.png with its empty margin cut off, 480 px wide
import backButtonUrl from '../../img/buttons/back-button-small.png'; // 640 px copies of back-button.png, cancel-button.png and reset-button.png
import cancelButtonUrl from '../../img/buttons/cancel-button-small.png';
import resetButtonUrl from '../../img/buttons/reset-button-small.png';
import redColorUrl from '../../img/buttons/Red.png'; // the colour buttons of the setup popup (the label is in the picture)
import greenColorUrl from '../../img/buttons/Green.png';
import yellowColorUrl from '../../img/buttons/Yellow.png';
import blueColorUrl from '../../img/buttons/Blue.png';
import saveButtonUrl from '../../img/buttons/save-button-small.png'; // 640 px copies of save-button.png and start-button.png
import startButtonUrl from '../../img/buttons/start-button-small.png';
import settingsUrl from '../../img/buttons/setting-button-small.png'; // a 320 px copy of setting-button.png (tools/shrinkImage.mjs)
import backgroundUrl from '../../img/elements/bg-small.png';
import boardBlueUrl from '../../img/elements/board-blue.png';
import boardGreenUrl from '../../img/elements/board-green.png';
import boardRedUrl from '../../img/elements/board-red.png';
import boardYellowUrl from '../../img/elements/board-yellow.png';
import leaveBoardUrl from '../../img/elements/leave-board.png';
import chatBoardUrl from '../../img/elements/chat-board.png';
import roomRowRedUrl from '../../img/elements/room-row-red.png';
import roomRowRedTakenUrl from '../../img/elements/room-row-red-taken.png';
import roomRowGreenUrl from '../../img/elements/room-row-green.png';
import roomRowGreenTakenUrl from '../../img/elements/room-row-green-taken.png';
import roomRowYellowUrl from '../../img/elements/room-row-yellow.png';
import roomRowYellowTakenUrl from '../../img/elements/room-row-yellow-taken.png';
import roomRowBlueUrl from '../../img/elements/room-row-blue.png';
import roomRowBlueTakenUrl from '../../img/elements/room-row-blue-taken.png';
import roomAddUrl from '../../img/elements/room-add.png';
import roomStartUrl from '../../img/elements/room-start.png';
import roomLeaveUrl from '../../img/elements/room-leave.png';
import codeFrameUrl from '../../img/elements/code-frame.png';
import resultsFrame2Url from '../../img/elements/results-frame-2.png';
import resultsFrame3Url from '../../img/elements/results-frame-3.png';
import resultsFrame4Url from '../../img/elements/results-frame-4.png';
import resultsRow1Url from '../../img/elements/results-row-1.png';
import resultsRow2Url from '../../img/elements/results-row-2.png';
import resultsRow3Url from '../../img/elements/results-row-3.png';
import resultsRow4Url from '../../img/elements/results-row-4.png';
import resultsAgainUrl from '../../img/elements/results-again.png';
import resultsHomeUrl from '../../img/elements/results-home.png';
import resultsBlankUrl from '../../img/elements/results-blank.png';
import pickBoardLocalUrl from '../../img/elements/pick-board-local.png';
import pickBoardOnlineUrl from '../../img/elements/pick-board-online.png';
import pickBoardUrl from '../../img/elements/pick-board.png';
import lobbyBlueUrl from '../../img/elements/lobby-row-blue.png';
import lobbyGreenUrl from '../../img/elements/lobby-row-green.png';
import lobbyRedUrl from '../../img/elements/lobby-row-red.png';
import lobbySearchUrl from '../../img/elements/lobby-row-search.png';
import lobbyYellowUrl from '../../img/elements/lobby-row-yellow.png';
import lobbyYouUrl from '../../img/elements/lobby-you.png';
import profileBoardUrl from '../../img/elements/profile-board.png';
import settingsBoardUrl from '../../img/elements/settings-board.png';
import setupPopupLocalUrl from '../../img/elements/setup-popup-local.png';
import setupPopupUrl from '../../img/elements/setup-popup.png';
import diceUrl from '../../img/elements/dice.png';
import boardBottomUrl from '../../img/elements/board-bottom.png';
import boardTopUrl from '../../img/elements/board-top.png';
import blueTokenUrl from '../../img/tokens/token-blue.png';
import greenTokenUrl from '../../img/tokens/token-green.png';
import redTokenUrl from '../../img/tokens/token-red.png';
import yellowTokenUrl from '../../img/tokens/token-yellow.png';
import largeFontPng from '../../img/spritefont/font-lg.png';
import largeFontXml from '../../img/spritefont/font-lg.xml?url';
import smallFontPng from '../../img/spritefont/font-sm.png';
import smallFontXml from '../../img/spritefont/font-sm.xml?url';

// Vite gives each file a URL that works in development and in the built game (relative to the page, so the game
// can be hosted in any folder).

// The avatars: every picture in img/avatars-small/ (small copies made by tools/shrinkAvatars.mjs from img/avatars/).
// A picture added to that folder becomes one more avatar, with no change to the code. Sorted by name so every device
// lists them in the same order.
const avatarFiles = import.meta.glob('../../img/avatars-small/*.png', { eager: true, query: '?url', import: 'default' });
export const AVATARS = Object.entries(avatarFiles)
  .map(([path, url]) => ({ key: `avatar-${path.split('/').pop().replace(/\.png$/i, '').toLowerCase()}`, url }))
  .sort((a, b) => a.key.localeCompare(b.key));
export const AVATAR_KEYS = AVATARS.map((a) => a.key);

// The pictures on the splash-page buttons.
export const MENU_BUTTON_IMAGES = [
  { key: 'btn-computer', url: computerUrl },
  { key: 'btn-local', url: localUrl },
  { key: 'btn-online', url: onlineUrl },
  { key: 'btn-friends', url: friendsUrl },
  { key: 'btn-settings', url: settingsUrl },
  { key: 'btn-menu', url: menuButtonUrl }, // the Menu and Restart buttons of the game screen
  { key: 'btn-restart', url: restartButtonUrl },
  { key: 'btn-chat', url: chatButtonUrl }, // the Chat button of an online game
  { key: 'btn-friends-1', url: friends1Url }, // "How many friends?" of a private room
  { key: 'btn-friends-2', url: friends2Url },
  { key: 'btn-friends-3', url: friends3Url },
  { key: 'btn-back', url: backButtonUrl }, // the Back, Cancel and Reset defaults buttons (see BUTTON_PICTURES)
  { key: 'btn-cancel', url: cancelButtonUrl },
  { key: 'btn-reset', url: resetButtonUrl },
  { key: 'btn-save', url: saveButtonUrl },
  { key: 'btn-start', url: startButtonUrl },
  { key: 'btn-create-room', url: createRoomUrl }, // the With Friends screen
  { key: 'btn-join-code', url: joinCodeUrl },
  { key: 'btn-color-red', url: redColorUrl },
  { key: 'btn-color-green', url: greenColorUrl },
  { key: 'btn-color-yellow', url: yellowColorUrl },
  { key: 'btn-color-blue', url: blueColorUrl },
];

// A text button whose label is one of these shows the picture instead (the label, lower-cased, is the key).
export const BUTTON_PICTURES = { '1 friend': 'btn-friends-1', '2 friends': 'btn-friends-2', '3 friends': 'btn-friends-3', back: 'btn-back', cancel: 'btn-cancel', 'reset defaults': 'btn-reset', save: 'btn-save', start: 'btn-start',
  'create a room': 'btn-create-room', 'join with a code': 'btn-join-code',
  red: 'btn-color-red', green: 'btn-color-green', yellow: 'btn-color-yellow', blue: 'btn-color-blue' };

// The board, the four pieces and the wooden background (img/elements, made by tools/buildElements.mjs). If one is missing the
// game falls back to drawing it with shapes.
// One board for each colour, with that colour's yard bottom left (see BOARD_YARDS in boardPicture.js).
// They are big, so they are not loaded with the rest: the game screen loads the one it needs (GameScene.preload).
export const BOARD_IMAGES = { red: 'board-red', green: 'board-green', yellow: 'board-yellow', blue: 'board-blue' };
export const BOARD_URLS = { red: boardRedUrl, green: boardGreenUrl, yellow: boardYellowUrl, blue: boardBlueUrl };
export const BACKGROUND_IMAGE = 'bg-img';
export const BOARD_TOP_IMAGE = 'board-top'; // the water of the board artwork above and below the board
export const BOARD_BOTTOM_IMAGE = 'board-bottom';
// The six faces of the die: one picture of 3 x 2 cells, the cells numbered from 0 (face 1 is frame 0, face 6 is frame 5).
export const DICE_SHEET = { key: 'dice-faces', url: diceUrl, frameWidth: 128, frameHeight: 128 };
// The "how many players?" popups, by game mode (src/config/setupPopup.js).
export const SETUP_POPUP_IMAGES = { computer: 'setup-popup', local: 'setup-popup-local' };
export const SETTINGS_BOARD_IMAGE = 'settings-board'; // the Settings popup (src/config/settingsBoard.js)
// The rows of the Play Online search screen (src/config/lobbyBoard.js).
export const LOBBY_ROW_IMAGES = { red: 'lobby-row-red', green: 'lobby-row-green', yellow: 'lobby-row-yellow', blue: 'lobby-row-blue' };
export const LOBBY_SEARCH_IMAGE = 'lobby-row-search';
export const LOBBY_YOU_IMAGE = 'lobby-you';
export const PROFILE_BOARD_IMAGE = 'profile-board'; // the Your profile popup (src/config/profileBoard.js)
export const LEAVE_BOARD_IMAGE = 'leave-board';
export const CHAT_BOARD_IMAGE = 'chat-board'; // the "Leave game?" question (src/config/leaveBoard.js)
// The Final Results dialog (src/config/resultsBoard.js): the frame by number of players, the rows by finishing position, the buttons.
export const RESULTS_FRAME_IMAGES = { 2: 'results-frame-2', 3: 'results-frame-3', 4: 'results-frame-4' };
export const RESULTS_ROW_IMAGES = ['results-row-1', 'results-row-2', 'results-row-3', 'results-row-4'];
export const RESULTS_BUTTON_IMAGES = { again: 'results-again', home: 'results-home', blank: 'results-blank' };
export const CODE_BOARD_IMAGE = 'code-frame'; // the room code screen (src/config/codeBoard.js)
// The private room's lobby (src/config/roomLobby.js).
export const ROOM_ROW_IMAGES = {
  red: { free: 'room-row-red', taken: 'room-row-red-taken' },
  green: { free: 'room-row-green', taken: 'room-row-green-taken' },
  yellow: { free: 'room-row-yellow', taken: 'room-row-yellow-taken' },
  blue: { free: 'room-row-blue', taken: 'room-row-blue-taken' },
};
export const ROOM_BUTTON_IMAGES = { add: 'room-add', start: 'room-start', leave: 'room-leave' };
export const PICK_BOARD_IMAGES = { computer: 'pick-board', local: 'pick-board-local', online: 'pick-board-online' }; // the colour steps (src/config/pickBoard.js)
export const tokenImageKey = (colorId) => `token-${colorId}`;
export const ELEMENT_IMAGES = [
  { key: BACKGROUND_IMAGE, url: backgroundUrl },
  { key: SETUP_POPUP_IMAGES.computer, url: setupPopupUrl },
  { key: SETUP_POPUP_IMAGES.local, url: setupPopupLocalUrl },
  { key: SETTINGS_BOARD_IMAGE, url: settingsBoardUrl },
  { key: LEAVE_BOARD_IMAGE, url: leaveBoardUrl },
  { key: CHAT_BOARD_IMAGE, url: chatBoardUrl },
  { key: PROFILE_BOARD_IMAGE, url: profileBoardUrl },
  { key: ROOM_ROW_IMAGES.red.free, url: roomRowRedUrl },
  { key: ROOM_ROW_IMAGES.red.taken, url: roomRowRedTakenUrl },
  { key: ROOM_ROW_IMAGES.green.free, url: roomRowGreenUrl },
  { key: ROOM_ROW_IMAGES.green.taken, url: roomRowGreenTakenUrl },
  { key: ROOM_ROW_IMAGES.yellow.free, url: roomRowYellowUrl },
  { key: ROOM_ROW_IMAGES.yellow.taken, url: roomRowYellowTakenUrl },
  { key: ROOM_ROW_IMAGES.blue.free, url: roomRowBlueUrl },
  { key: ROOM_ROW_IMAGES.blue.taken, url: roomRowBlueTakenUrl },
  { key: ROOM_BUTTON_IMAGES.add, url: roomAddUrl },
  { key: ROOM_BUTTON_IMAGES.start, url: roomStartUrl },
  { key: ROOM_BUTTON_IMAGES.leave, url: roomLeaveUrl },
  { key: CODE_BOARD_IMAGE, url: codeFrameUrl },
  { key: RESULTS_FRAME_IMAGES[2], url: resultsFrame2Url },
  { key: RESULTS_FRAME_IMAGES[3], url: resultsFrame3Url },
  { key: RESULTS_FRAME_IMAGES[4], url: resultsFrame4Url },
  ...[resultsRow1Url, resultsRow2Url, resultsRow3Url, resultsRow4Url].map((url, i) => ({ key: RESULTS_ROW_IMAGES[i], url })),
  { key: RESULTS_BUTTON_IMAGES.again, url: resultsAgainUrl },
  { key: RESULTS_BUTTON_IMAGES.home, url: resultsHomeUrl },
  { key: RESULTS_BUTTON_IMAGES.blank, url: resultsBlankUrl },
  { key: LOBBY_ROW_IMAGES.red, url: lobbyRedUrl },
  { key: LOBBY_ROW_IMAGES.green, url: lobbyGreenUrl },
  { key: LOBBY_ROW_IMAGES.yellow, url: lobbyYellowUrl },
  { key: LOBBY_ROW_IMAGES.blue, url: lobbyBlueUrl },
  { key: LOBBY_SEARCH_IMAGE, url: lobbySearchUrl },
  { key: LOBBY_YOU_IMAGE, url: lobbyYouUrl },
  { key: PICK_BOARD_IMAGES.computer, url: pickBoardUrl },
  { key: PICK_BOARD_IMAGES.local, url: pickBoardLocalUrl },
  { key: PICK_BOARD_IMAGES.online, url: pickBoardOnlineUrl },
  { key: BOARD_TOP_IMAGE, url: boardTopUrl },
  { key: BOARD_BOTTOM_IMAGE, url: boardBottomUrl },
  { key: tokenImageKey('red'), url: redTokenUrl },
  { key: tokenImageKey('green'), url: greenTokenUrl },
  { key: tokenImageKey('yellow'), url: yellowTokenUrl },
  { key: tokenImageKey('blue'), url: blueTokenUrl },
];

// The picture font, in two sizes (made from img/spritefont/spritefont-sheet-1.png by tools/buildSpriteFont.mjs).
export const FONT_LARGE = 'font-lg';
export const FONT_SMALL = 'font-sm';
export const SPRITE_FONTS = [
  { key: FONT_LARGE, png: largeFontPng, xml: largeFontXml },
  { key: FONT_SMALL, png: smallFontPng, xml: smallFontXml },
];
