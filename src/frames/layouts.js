/**
 * Frame Format Definitions — Exact Pixel Geometry & Photographic Window Coordinates
 * Every single layout computes exact normalized photo slot boxes so the live viewfinder
 * and final high-resolution exported Canvas match to the pixel.
 */

export const FRAME_LAYOUTS = {
  'portrait-4-5': {
    id: 'portrait-4-5',
    name: 'Portrait 4:5',
    shortName: '4:5',
    category: 'single',
    slotsCount: 1,
    width: 1080,
    height: 1350,
    hiResScale: 2, // 2160 x 2700
    ratioPreview: { w: 16, h: 20 },
    desc: 'Instagram Portrait',
    getSlots(W, H, collectionId) {
      if (collectionId === 'the-editorial') {
        // Asymmetric fashion magazine layout: expansive photograph pushed cleanly with dramatic right/bottom editorial folio
        return [{ x: W * 0.055, y: H * 0.088, w: W * 0.89, h: H * 0.755 }];
      }
      if (collectionId === 'timeless-ivory') {
        // Wide fine-art gallery matte border
        return [{ x: W * 0.085, y: H * 0.085, w: W * 0.83, h: H * 0.725 }];
      }
      return [{ x: W * 0.068, y: H * 0.082, w: W * 0.864, h: H * 0.742 }];
    },
  },

  'story-9-16': {
    id: 'story-9-16',
    name: 'Story 9:16',
    shortName: '9:16',
    category: 'single',
    slotsCount: 1,
    width: 1080,
    height: 1920,
    hiResScale: 1.5, // 1620 x 2880
    ratioPreview: { w: 12, h: 22 },
    desc: 'Instagram & WhatsApp Story',
    getSlots(W, H, collectionId) {
      if (collectionId === 'the-editorial') {
        return [{ x: W * 0.055, y: H * 0.11, w: W * 0.89, h: H * 0.73 }];
      }
      return [{ x: W * 0.065, y: H * 0.105, w: W * 0.87, h: H * 0.725 }];
    },
  },

  'square-1-1': {
    id: 'square-1-1',
    name: 'Square 1:1',
    shortName: '1:1',
    category: 'single',
    slotsCount: 1,
    width: 1080,
    height: 1080,
    hiResScale: 2, // 2160 x 2160
    ratioPreview: { w: 18, h: 18 },
    desc: 'Classic Square',
    getSlots(W, H, collectionId) {
      if (collectionId === 'timeless-ivory') {
        return [{ x: W * 0.095, y: H * 0.085, w: W * 0.81, h: H * 0.715 }];
      }
      return [{ x: W * 0.072, y: H * 0.082, w: W * 0.856, h: H * 0.73 }];
    },
  },

  'landscape-3-2': {
    id: 'landscape-3-2',
    name: 'Landscape 3:2',
    shortName: '3:2',
    category: 'single',
    slotsCount: 1,
    width: 1800,
    height: 1200,
    hiResScale: 1.5, // 2700 x 1800
    ratioPreview: { w: 24, h: 16 },
    desc: 'Group Gala Portrait',
    getSlots(W, H, collectionId) {
      if (collectionId === 'the-editorial') {
        // Editorial spread: dramatic left photography panel + refined right masthead margin
        return [{ x: W * 0.045, y: H * 0.07, w: W * 0.695, h: H * 0.86 }];
      }
      return [{ x: W * 0.052, y: H * 0.075, w: W * 0.896, h: H * 0.745 }];
    },
  },

  polaroid: {
    id: 'polaroid',
    name: 'Polaroid',
    shortName: 'Polaroid',
    category: 'single',
    slotsCount: 1,
    width: 1080,
    height: 1320,
    hiResScale: 2, // 2160 x 2640
    ratioPreview: { w: 16, h: 20 },
    desc: 'Instant Keepsake Print',
    getSlots(W, H) {
      // Classic Polaroid optical proportion: crisp uniform side/top border + generous signature chin
      const pad = W * 0.072;
      const top = W * 0.078;
      const photoW = W - pad * 2;
      const photoH = photoW * 0.96;
      return [{ x: pad, y: top, w: photoW, h: Math.min(photoH, H * 0.71) }];
    },
  },

  'photostrip-3': {
    id: 'photostrip-3',
    name: '3-Shot Strip',
    shortName: '3-Strip',
    category: 'strip',
    slotsCount: 3,
    width: 720,
    height: 2160,
    hiResScale: 1.5, // 1080 x 3240
    ratioPreview: { w: 9, h: 24 },
    desc: 'Classic 3-Frame Strip',
    getSlots(W, H) {
      const padX = W * 0.088;
      const top = H * 0.068;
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

  'photostrip-4': {
    id: 'photostrip-4',
    name: '4-Shot Strip',
    shortName: '4-Strip',
    category: 'strip',
    slotsCount: 4,
    width: 720,
    height: 2400,
    hiResScale: 1.5, // 1080 x 3600
    ratioPreview: { w: 8, h: 24 },
    desc: 'Classic 4-Frame Strip',
    getSlots(W, H) {
      const padX = W * 0.088;
      const top = H * 0.056;
      const footerH = H * 0.125;
      const gap = H * 0.017;
      const slotW = W - padX * 2;
      const availH = H - top - footerH - gap * 3;
      const slotH = availH / 4;
      return [0, 1, 2, 3].map((i) => ({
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

export function getLayoutsByIds(ids) {
  return ids.map((id) => FRAME_LAYOUTS[id]).filter(Boolean);
}

export function isStripLayout(layoutId) {
  return getLayout(layoutId).category === 'strip';
}
