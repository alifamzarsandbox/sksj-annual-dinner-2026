/**
 * Three Essential Formats — Exact 1:1 Geometry Synchronised with ArtCraft VectorCraft Masters
 * Portrait (1080x1350), Group Photo (1800x1200), and 3-Shot Photo Strip (760x2240).
 */

function scaleSlots(baseW, baseH, W, H, rawSlots) {
  const sx = W / baseW;
  const sy = H / baseH;
  const sr = Math.min(sx, sy);
  return rawSlots.map((s) => ({
    x: s.x * sx,
    y: s.y * sy,
    w: s.w * sx,
    h: s.h * sy,
    r: s.r * sr,
  }));
}

export const FRAME_LAYOUTS = {
  'portrait-4-5': {
    id: 'portrait-4-5',
    artKey: 'portrait',
    name: 'Portrait',
    shortName: 'Portrait',
    category: 'single',
    slotsCount: 1,
    width: 1080,
    height: 1350,
    getSlots(W, H) {
      return scaleSlots(1080, 1350, W, H, [{ x: 66, y: 192, w: 948, h: 798, r: 26 }]);
    },
  },

  'landscape-3-2': {
    id: 'landscape-3-2',
    artKey: 'group',
    name: 'Group Photo',
    shortName: 'Group',
    category: 'single',
    slotsCount: 1,
    width: 1800,
    height: 1200,
    getSlots(W, H) {
      return scaleSlots(1800, 1200, W, H, [{ x: 76, y: 154, w: 1648, h: 776, r: 24 }]);
    },
  },

  'photostrip-3': {
    id: 'photostrip-3',
    artKey: 'strip',
    name: '3-Shot Photo Strip',
    shortName: 'Photo Strip',
    category: 'strip',
    slotsCount: 3,
    width: 760,
    height: 2240,
    getSlots(W, H) {
      return scaleSlots(760, 2240, W, H, [
        { x: 58, y: 274, w: 644, h: 428, r: 24 },
        { x: 58, y: 740, w: 644, h: 428, r: 24 },
        { x: 58, y: 1206, w: 644, h: 428, r: 24 },
      ]);
    },
  },
};

export function getLayout(id) {
  return FRAME_LAYOUTS[id] || FRAME_LAYOUTS['portrait-4-5'];
}

export function isStripLayout(layoutId) {
  return getLayout(layoutId).category === 'strip';
}
