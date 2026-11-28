/**
 * Three Essential, Effortless Formats — Portrait, Group (Landscape), and 3-Shot Photo Strip
 * Exact pixel geometry shared between live camera overlay and high-resolution Canvas export.
 */

export const FRAME_LAYOUTS = {
  'portrait-4-5': {
    id: 'portrait-4-5',
    name: 'Portrait',
    shortName: 'Portrait',
    category: 'single',
    slotsCount: 1,
    width: 1080,
    height: 1350,
    getSlots(W, H, collectionId) {
      if (collectionId === 'timeless-ivory') {
        return [{ x: W * 0.082, y: H * 0.082, w: W * 0.836, h: H * 0.728 }];
      }
      return [{ x: W * 0.068, y: H * 0.082, w: W * 0.864, h: H * 0.742 }];
    },
  },

  'landscape-3-2': {
    id: 'landscape-3-2',
    name: 'Group Photo',
    shortName: 'Group',
    category: 'single',
    slotsCount: 1,
    width: 1800,
    height: 1200,
    getSlots(W, H, collectionId) {
      if (collectionId === 'timeless-ivory') {
        return [{ x: W * 0.06, y: H * 0.075, w: W * 0.88, h: H * 0.725 }];
      }
      return [{ x: W * 0.052, y: H * 0.074, w: W * 0.896, h: H * 0.742 }];
    },
  },

  'photostrip-3': {
    id: 'photostrip-3',
    name: '3-Shot Photo Strip',
    shortName: 'Photo Strip',
    category: 'strip',
    slotsCount: 3,
    width: 760,
    height: 2240,
    getSlots(W, H) {
      const padX = W * 0.085;
      const top = H * 0.064;
      const footerH = H * 0.145;
      const gap = H * 0.02;
      const slotW = W - padX * 2;
      const availH = H - top - footerH - gap * 2;
      const slotH = availH / 3;
      return [0, 1, 2].map((i) => ({
        x: padX,
        y: top + i * (slotH + gap),
        w: slotW,
        h: slotH,
      }));
    },
  },
};

export function getLayout(id) {
  return FRAME_LAYOUTS[id] || FRAME_LAYOUTS['portrait-4-5'];
}

export function isStripLayout(layoutId) {
  return getLayout(layoutId).category === 'strip';
}
