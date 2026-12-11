import { describe, it, expect } from 'vitest';
import { BOARD_IMAGES, BOARD_URLS, ELEMENT_IMAGES } from '../src/config/assets.js';
import { onlineSession } from '../src/online/session.js';
import { GameScene } from '../src/scenes/GameScene.js';

// Runs GameScene.preload on a stand-in scene and returns the pictures it asked to load.
function loadedBy(sceneData, { resumeState = null, have = [] } = {}) {
  const loaded = [];
  const scene = Object.assign(Object.create(GameScene.prototype), {
    sceneData,
    resumeState,
    textures: { exists: (key) => have.includes(key) },
    load: { image: (key, url) => loaded.push([key, url]) },
  });
  scene.preload();
  return loaded;
}
const only = (colour) => [[BOARD_IMAGES[colour], BOARD_URLS[colour]]];

describe('loading the board picture', () => {
  it('is not part of the first load', () => {
    expect(ELEMENT_IMAGES.filter((i) => Object.values(BOARD_IMAGES).includes(i.key))).toEqual([]);
  });

  it('loads just the board of the first player\'s colour', () => {
    expect(loadedBy({ mode: 'computer', players: ['blue', 'green'] })).toEqual(only('blue'));
    expect(loadedBy({ mode: 'local', players: ['green', 'yellow', 'blue'] })).toEqual(only('green'));
    expect(loadedBy({ mode: 'local' }, { resumeState: { players: ['yellow', 'blue'] } })).toEqual(only('yellow'));
    expect(loadedBy({ mode: 'computer', settings: { humanColor: 'red', localColors: ['blue'] } })).toEqual(only('red'));
  });

  it('online, loads the board of the colour you asked for', () => {
    Object.assign(onlineSession, { color: 'green', preferred: 'yellow' });
    expect(loadedBy({ mode: 'online' })).toEqual(only('yellow'));
    onlineSession.preferred = null;
    expect(loadedBy({ mode: 'online' })).toEqual(only('green'));
    Object.assign(onlineSession, { color: null, preferred: null });
  });

  it('does not load it again', () => {
    expect(loadedBy({ mode: 'computer', players: ['red', 'yellow'] }, { have: [BOARD_IMAGES.red] })).toEqual([]);
  });
});
