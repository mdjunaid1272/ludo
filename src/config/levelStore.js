// The player's level: 1 to start with, and one more for every game won against the computer or online. Only the number of
// wins is kept, in localStorage on this device. (Local multiplayer does not count: everybody plays on the one device.)
const KEY = 'ludo.level.v1';

// Storage can be missing, blocked or full, so every access is guarded; without it the level lasts as long as the page.
export function createLevelStore(getStorage = () => globalThis.localStorage) {
  let wins = 0;
  const read = () => {
    try {
      const saved = JSON.parse(getStorage()?.getItem(KEY) ?? 'null')?.wins;
      if (Number.isInteger(saved) && saved >= 0) wins = Math.max(wins, saved);
    } catch {
      // not readable: keep what this page knows
    }
    return wins;
  };

  return {
    level: () => read() + 1,
    // Counts a win and returns the new level.
    addWin() {
      wins = read() + 1;
      try {
        getStorage()?.setItem(KEY, JSON.stringify({ wins }));
      } catch {
        // not remembered; the game still works
      }
      return wins + 1;
    },
  };
}

export const levelStore = createLevelStore();
