/**
 * Photographic Filter Presets & Real-Time + Canvas Color Grading Engine
 * Preserves natural skin tones while offering subtle editorial film aesthetics.
 */

export const PHOTO_FILTERS = [
  {
    id: 'original',
    name: 'Original',
    swatch: '#D9BD8C',
    css: { brightness: 1, contrast: 1, saturate: 1, sepia: 0, grayscale: 0, hueRotate: 0 },
    tint: null,
    vignette: 0,
    grain: 0,
  },
  {
    id: 'editorial-warm',
    name: 'Editorial Warm',
    swatch: '#C9A87C',
    css: { brightness: 1.03, contrast: 1.06, saturate: 0.96, sepia: 0.12, grayscale: 0, hueRotate: -3 },
    tint: { color: 'rgba(217, 189, 140, 0.07)', mode: 'soft-light' },
    vignette: 0.14,
    grain: 0.08,
  },
  {
    id: 'classic-noir',
    name: 'Classic Noir',
    swatch: '#6F6D69',
    css: { brightness: 1.02, contrast: 1.18, saturate: 0, sepia: 0.04, grayscale: 1, hueRotate: 0 },
    tint: { color: 'rgba(28, 29, 27, 0.08)', mode: 'multiply' },
    vignette: 0.24,
    grain: 0.14,
  },
  {
    id: 'vintage-film',
    name: 'Vintage Film',
    swatch: '#B99874',
    css: { brightness: 1.02, contrast: 0.96, saturate: 0.86, sepia: 0.18, grayscale: 0, hueRotate: -4 },
    tint: { color: 'rgba(232, 206, 168, 0.09)', mode: 'soft-light' },
    vignette: 0.2,
    grain: 0.18,
  },
  {
    id: 'soft-champagne',
    name: 'Soft Champagne',
    swatch: '#E5CFA7',
    css: { brightness: 1.05, contrast: 1.02, saturate: 0.92, sepia: 0.14, grayscale: 0, hueRotate: -2 },
    tint: { color: 'rgba(244, 232, 211, 0.10)', mode: 'soft-light' },
    vignette: 0.1,
    grain: 0.06,
  },
  {
    id: 'timeless-portrait',
    name: 'Timeless Portrait',
    swatch: '#C5B6A2',
    css: { brightness: 1.02, contrast: 1.08, saturate: 0.9, sepia: 0.06, grayscale: 0, hueRotate: 0 },
    tint: { color: 'rgba(18, 24, 30, 0.05)', mode: 'soft-light' },
    vignette: 0.16,
    grain: 0.06,
  },
  {
    id: 'cinematic-evening',
    name: 'Cinematic Evening',
    swatch: '#46585B',
    css: { brightness: 0.99, contrast: 1.12, saturate: 0.94, sepia: 0.06, grayscale: 0, hueRotate: -6 },
    tint: { color: 'rgba(18, 55, 43, 0.08)', mode: 'soft-light' },
    vignette: 0.24,
    grain: 0.12,
  },
];

export const DEFAULT_ADJUSTMENTS = {
  brightness: 0, // -25 to +25
  contrast: 0, // -25 to +25
  warmth: 0, // -25 to +25
  saturation: 0, // -30 to +30
  grain: 0, // 0 to 40
};

export function getFilterPreset(id) {
  return PHOTO_FILTERS.find((f) => f.id === id) || PHOTO_FILTERS[0];
}

/**
 * Builds an identical CSS/Canvas filter string combining preset + fine-tune adjustments
 * so live viewfinder preview and exported Canvas image match accurately.
 */
export function buildCssFilterString(filterId, adj = DEFAULT_ADJUSTMENTS) {
  const preset = getFilterPreset(filterId);
  const c = preset.css;

  const brightness = Math.max(0.5, c.brightness + (adj.brightness || 0) / 100);
  const contrast = Math.max(0.5, c.contrast + (adj.contrast || 0) / 100);
  const saturate =
    c.grayscale >= 1 ? 0 : Math.max(0, c.saturate + (adj.saturation || 0) / 100);
  const warmVal = adj.warmth || 0;
  const sepia = Math.min(0.65, Math.max(0, c.sepia + (warmVal > 0 ? warmVal / 120 : 0)));
  const hue = c.hueRotate + (warmVal < 0 ? warmVal * 0.45 : -warmVal * 0.18);

  const parts = [
    `brightness(${brightness.toFixed(3)})`,
    `contrast(${contrast.toFixed(3)})`,
    `saturate(${saturate.toFixed(3)})`,
  ];
  if (c.grayscale > 0) parts.push(`grayscale(${c.grayscale.toFixed(3)})`);
  if (sepia > 0.001) parts.push(`sepia(${sepia.toFixed(3)})`);
  if (Math.abs(hue) > 0.1) parts.push(`hue-rotate(${hue.toFixed(1)}deg)`);

  return parts.join(' ');
}

/**
 * Generates a subtle tileable monochrome film grain pattern canvas once and caches it.
 */
let cachedGrainCanvas = null;

function getGrainTile() {
  if (cachedGrainCanvas) return cachedGrainCanvas;
  const size = 180;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const imgData = ctx.createImageData(size, size);
  const d = imgData.data;

  // Deterministic PRNG for consistent natural silver-halide grain
  let seed = 20261129;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < d.length; i += 4) {
    // Soft Gaussian-like distribution around mid-grey 128
    const n = (rand() + rand() + rand()) / 3;
    const v = Math.round(n * 255);
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);
  cachedGrainCanvas = canvas;
  return canvas;
}

/**
 * Applies post-draw optical finishing touches inside a clipped photographic window:
 * subtle tone wash, warmth/cool bias, organic vignette, and medium-format film grain.
 */
export function applyPhotoFinishing(ctx, x, y, w, h, filterId, adj = DEFAULT_ADJUSTMENTS) {
  const preset = getFilterPreset(filterId);

  // Subtle preset color wash
  if (preset.tint) {
    ctx.save();
    ctx.globalCompositeOperation = preset.tint.mode;
    ctx.fillStyle = preset.tint.color;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  // Manual warmth / cool optical bias
  const warmth = adj.warmth || 0;
  if (Math.abs(warmth) >= 2) {
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    if (warmth > 0) {
      ctx.fillStyle = `rgba(232, 192, 132, ${(warmth / 140).toFixed(3)})`;
    } else {
      ctx.fillStyle = `rgba(148, 182, 218, ${(Math.abs(warmth) / 140).toFixed(3)})`;
    }
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  // Natural optical edge vignette (keeps center faces luminous)
  if (preset.vignette > 0) {
    ctx.save();
    const cx = x + w / 2;
    const cy = y + h / 2;
    const r0 = Math.min(w, h) * 0.38;
    const r1 = Math.max(w, h) * 0.78;
    const grad = ctx.createRadialGradient(cx, cy, r0, cx, cy, r1);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, `rgba(10, 10, 10, ${preset.vignette.toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  // Subtle silver-halide film grain
  const grainIntensity = Math.min(0.32, (preset.grain || 0) + (adj.grain || 0) / 160);
  if (grainIntensity > 0.005) {
    ctx.save();
    const pattern = ctx.createPattern(getGrainTile(), 'repeat');
    if (pattern) {
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = grainIntensity;
      ctx.fillStyle = pattern;
      ctx.fillRect(x, y, w, h);
    }
    ctx.restore();
  }
}

/**
 * Fallback pixel-level grading when Safari/older mobile browser lacks ctx.filter support.
 */
let _ctxFilterSupported = null;
export function supportsCanvasFilter() {
  if (_ctxFilterSupported !== null) return _ctxFilterSupported;
  try {
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 4;
    const ctx = c.getContext('2d');
    ctx.filter = 'grayscale(1)';
    ctx.fillStyle = '#ff0000';
    ctx.fillRect(0, 0, 4, 4);
    const px = ctx.getImageData(2, 2, 1, 1).data;
    _ctxFilterSupported = Math.abs(px[0] - px[1]) < 6 && Math.abs(px[1] - px[2]) < 6;
  } catch {
    _ctxFilterSupported = false;
  }
  return _ctxFilterSupported;
}

export function applyFallbackPixelGrading(ctx, x, y, w, h, filterId, adj = DEFAULT_ADJUSTMENTS) {
  const preset = getFilterPreset(filterId);
  const c = preset.css;
  const bright = Math.max(0.5, c.brightness + (adj.brightness || 0) / 100);
  const contr = Math.max(0.5, c.contrast + (adj.contrast || 0) / 100);
  const sat = c.grayscale >= 1 ? 0 : Math.max(0, c.saturate + (adj.saturation || 0) / 100);
  const sepia = Math.min(0.65, Math.max(0, c.sepia + (adj.warmth > 0 ? adj.warmth / 120 : 0)));

  if (
    Math.abs(bright - 1) < 0.01 &&
    Math.abs(contr - 1) < 0.01 &&
    Math.abs(sat - 1) < 0.01 &&
    sepia < 0.01 &&
    c.grayscale < 0.01
  ) {
    return;
  }

  const sx = Math.max(0, Math.floor(x));
  const sy = Math.max(0, Math.floor(y));
  const sw = Math.min(ctx.canvas.width - sx, Math.ceil(w));
  const sh = Math.min(ctx.canvas.height - sy, Math.ceil(h));
  if (sw <= 0 || sh <= 0) return;

  const img = ctx.getImageData(sx, sy, sw, sh);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i] * bright;
    let g = d[i + 1] * bright;
    let b = d[i + 2] * bright;

    // Contrast around 128
    r = (r - 128) * contr + 128;
    g = (g - 128) * contr + 128;
    b = (b - 128) * contr + 128;

    // Saturation / Grayscale
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    r = l + (r - l) * sat;
    g = l + (g - l) * sat;
    b = l + (b - l) * sat;

    // Subtle sepia
    if (sepia > 0.001) {
      const sr = r * 0.393 + g * 0.769 + b * 0.189;
      const sg = r * 0.349 + g * 0.686 + b * 0.168;
      const sb = r * 0.272 + g * 0.534 + b * 0.131;
      r = r + (sr - r) * sepia;
      g = g + (sg - g) * sepia;
      b = b + (sb - b) * sepia;
    }

    d[i] = r < 0 ? 0 : r > 255 ? 255 : r;
    d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
    d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
  }
  ctx.putImageData(img, sx, sy);
}
