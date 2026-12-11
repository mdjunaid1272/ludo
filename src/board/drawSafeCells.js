import { BOARD_IMAGES } from '../config/assets.js';
import { pictureStarCells } from '../config/boardPicture.js';
import { CELL, COLORS, PLAYERS } from '../config/constants.js';
import { IDENTITY_PALETTE } from '../config/palette.js';
import { getBoardRotation, gridToPixel, rotatePoint, turnsToBottomLeft } from './geometry.js';
import { PLAYER_IDS, START_INDEX, STAR_INDICES, trackCellCentre } from '../game/path.js';

// Marks the eight safe cells: a white star on each start cell, a dark star on each star cell. The board picture already has a star on
// some of them (pictureStarCells); those are left as they are when the picture is shown. `palette` is the one the board was drawn with.
export function drawSafeCells(scene, palette = IDENTITY_PALETTE) {
  const shown = palette.colorId(PLAYER_IDS.find((id) => turnsToBottomLeft(id) === getBoardRotation())); // the bottom left colour
  const painted = pictureStarCells(shown);
  const hasStar = scene.textures?.exists?.(BOARD_IMAGES[shown])
    ? ({ gx, gy }) => {
        const p = rotatePoint(gx, gy); // where the cell is on screen: the picture is never turned
        return painted.some(([c, r]) => c === Math.floor(p.x) && r === Math.floor(p.y));
      }
    : () => false;
  const mark = (abs, color) => {
    const cell = trackCellCentre(abs);
    if (hasStar(cell)) return;
    const { x, y } = gridToPixel(cell.gx, cell.gy);
    scene.add.star(x, y, 5, CELL * 0.13, CELL * 0.32, color).setDepth(1);
  };
  for (const p of PLAYERS) mark(START_INDEX[p.id], 0xffffff);
  for (const abs of STAR_INDICES) mark(abs, COLORS.line);
}
