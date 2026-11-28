/**
 * High-Resolution Canvas Compositor & Live Transparent Frame Overlay Engine
 * Guarantees pixel-accurate matching between real-time camera preview and final export.
 */

import { getLayout } from './layouts.js';
import { getCollection } from './collections.js';
import {
  buildCssFilterString,
  applyPhotoFinishing,
  supportsCanvasFilter,
  applyFallbackPixelGrading,
} from '../js/filters.js';

/**
 * Loads decorative visual assets lazily and caches HTMLImageElement instances.
 */
const assetCache = {
  paper: null,
  decoCorner: null,
  goldenGlow: null,
};

function loadImageSafe(url) {
  return new Promise((resolve) => {
    if (!url) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

let assetsPromise = null;
export function ensureFrameAssets(branding) {
  if (assetsPromise) return assetsPromise;
  assetsPromise = Promise.all([
    loadImageSafe(branding?.paperTextureUrl),
    loadImageSafe(branding?.decoCornerUrl),
    loadImageSafe(branding?.goldenGlowUrl),
  ]).then(([paper, decoCorner, goldenGlow]) => {
    assetCache.paper = paper;
    assetCache.decoCorner = decoCorner;
    assetCache.goldenGlow = goldenGlow;
    return assetCache;
  });
  return assetsPromise;
}

/**
 * Computes cover placement with user zoom (1.0 = exact cover, >1 = zoomed in)
 * and normalized pan offsets (panX, panY in [-1, 1] relative to available overflow).
 */
export function computePhotoDrawRect(boxW, boxH, srcW, srcH, transform = {}) {
  const zoom = Math.max(1, transform.zoom || 1);
  const rotation = ((transform.rotation || 0) % 360 + 360) % 360;
  const swapped = rotation === 90 || rotation === 270;
  const effW = swapped ? srcH : srcW;
  const effH = swapped ? srcW : srcH;

  const baseScale = Math.max(boxW / effW, boxH / effH);
  const scale = baseScale * zoom;
  const drawW = effW * scale;
  const drawH = effH * scale;

  const maxOffsetX = Math.max(0, (drawW - boxW) / 2);
  const maxOffsetY = Math.max(0, (drawH - boxH) / 2);
  const panX = Math.max(-1, Math.min(1, transform.panX || 0));
  const panY = Math.max(-1, Math.min(1, transform.panY || 0));

  return {
    drawW,
    drawH,
    rawW: srcW * scale,
    rawH: srcH * scale,
    centerX: boxW / 2 + panX * maxOffsetX,
    centerY: boxH / 2 + panY * maxOffsetY,
    rotationRad: (rotation * Math.PI) / 180,
    maxOffsetX,
    maxOffsetY,
  };
}

/**
 * Renders ONLY the frame artwork, borders, textures, and typography onto a transparent
 * live overlay canvas with genuine 0-alpha cutouts punched cleanly over the photo slot(s).
 * Used on the live camera viewfinder so the video stream shines through seamlessly.
 */
export function renderLiveFrameOverlay(canvas, { collectionId, layoutId, event, activeSlotIndex = 0, capturedSlots = [] }) {
  const layout = getLayout(layoutId);
  const collection = getCollection(collectionId);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Target canvas size matched to stage aspect ratio at crisp retina resolution
  const rect = canvas.getBoundingClientRect();
  const W = Math.max(240, Math.round((rect.width || 360) * dpr));
  const H = Math.max(240, Math.round((rect.height || 450) * dpr));
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const slots = layout.getSlots(W, H, collection.id);

  // 1. Draw opaque frame surface
  collection.drawBackground(ctx, W, H, assetCache);

  // 2. For strip mode, draw already-captured slots so guest sees their live strip building up!
  if (layout.category === 'strip' && capturedSlots.length > 0) {
    slots.forEach((slot, idx) => {
      const cap = capturedSlots[idx];
      if (cap && cap.source && idx !== activeSlotIndex) {
        drawSlotPhoto(ctx, slot, cap.source, cap.transform, cap.filterId, cap.adjustments);
      }
    });
  }

  // 3. Punch genuine transparent aperture for the live camera slot(s)
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000';
  if (layout.category === 'strip') {
    const activeSlot = slots[activeSlotIndex] || slots[0];
    ctx.fillRect(activeSlot.x, activeSlot.y, activeSlot.w, activeSlot.h);
  } else {
    for (const s of slots) {
      ctx.fillRect(s.x, s.y, s.w, s.h);
    }
  }
  ctx.restore();

  // 4. Draw subtle dark placeholder for future uncaptured strip slots
  if (layout.category === 'strip') {
    slots.forEach((slot, idx) => {
      if (idx !== activeSlotIndex && !capturedSlots[idx]) {
        ctx.save();
        ctx.fillStyle = 'rgba(12, 13, 12, 0.72)';
        ctx.fillRect(slot.x, slot.y, slot.w, slot.h);
        ctx.fillStyle = 'rgba(217, 189, 140, 0.55)';
        ctx.font = `400 ${Math.max(12, Math.round(W * 0.045))}px 'Cormorant Garamond', serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`0${idx + 1}`, slot.x + slot.w / 2, slot.y + slot.h / 2);
        ctx.restore();
      }
    });
  }

  // 5. Draw precision borders, ornaments, perimeter glow, and typography over the cutout
  collection.drawOverlay(ctx, W, H, slots, event, layout, assetCache);
}

/**
 * Draws a single photo source cleanly inside a clipped frame slot with rotation, mirror,
 * zoom, pan, CSS/Canvas filter preset, and optical film finishing.
 */
function drawSlotPhoto(ctx, slot, source, transform = {}, filterId = 'original', adjustments = {}) {
  const srcW = source.naturalWidth || source.videoWidth || source.width;
  const srcH = source.naturalHeight || source.videoHeight || source.height;
  if (!srcW || !srcH) return;

  const placement = computePhotoDrawRect(slot.w, slot.h, srcW, srcH, transform);
  const useNativeFilter = supportsCanvasFilter();
  const filterStr = buildCssFilterString(filterId, adjustments);

  ctx.save();
  ctx.beginPath();
  ctx.rect(slot.x, slot.y, slot.w, slot.h);
  ctx.clip();

  // Subtle obsidian matte behind photo
  ctx.fillStyle = '#0B0B0B';
  ctx.fillRect(slot.x, slot.y, slot.w, slot.h);

  ctx.save();
  ctx.translate(slot.x + placement.centerX, slot.y + placement.centerY);
  if (transform.mirror) ctx.scale(-1, 1);
  if (placement.rotationRad) ctx.rotate(placement.rotationRad);

  if (useNativeFilter && filterStr) {
    ctx.filter = filterStr;
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, -placement.rawW / 2, -placement.rawH / 2, placement.rawW, placement.rawH);
  ctx.filter = 'none';
  ctx.restore();

  if (!useNativeFilter) {
    applyFallbackPixelGrading(ctx, slot.x, slot.y, slot.w, slot.h, filterId, adjustments);
  }

  // Subtle tone wash, warmth, edge vignette & analogue grain
  applyPhotoFinishing(ctx, slot.x, slot.y, slot.w, slot.h, filterId, adjustments);
  ctx.restore();
}

/**
 * Renders the complete final high-resolution composition into a dedicated HTMLCanvasElement.
 * Supports Standard (1x exact target specs, e.g. 1080x1350) and High-Res (1.5x–2x).
 */
export async function composeFinalCanvas({
  collectionId,
  layoutId,
  event,
  branding,
  shots, // Array<{ source, transform }>
  filterId = 'original',
  adjustments = {},
  highRes = false,
  targetScaleOverride = null,
}) {
  // Ensure fonts & decorative assets are ready so Canvas text renders with exact editorial serif
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready.catch(() => {});
  }
  await ensureFrameAssets(branding);

  const layout = getLayout(layoutId);
  const collection = getCollection(collectionId);
  const scale = targetScaleOverride || (highRes ? layout.hiResScale : 1);
  const W = Math.round(layout.width * scale);
  const H = Math.round(layout.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const slots = layout.getSlots(W, H, collection.id);

  // 1. Frame background surface
  collection.drawBackground(ctx, W, H, assetCache);

  // 2. Render each photographic slot
  slots.forEach((slot, idx) => {
    const shot = shots[idx] || shots[0];
    if (shot && shot.source) {
      drawSlotPhoto(ctx, slot, shot.source, shot.transform, filterId, adjustments);
    } else {
      ctx.fillStyle = '#141514';
      ctx.fillRect(slot.x, slot.y, slot.w, slot.h);
    }
  });

  // 3. Draw precision vector borders, Art Deco ornaments, subtle perimeter glow & typography
  collection.drawOverlay(ctx, W, H, slots, event, layout, assetCache);

  return { canvas, width: W, height: H, collection, layout };
}

/**
 * Generates lightweight miniature collection preview thumbnails lazily for the Frame Drawer.
 */
const thumbnailCache = new Map();

export async function renderCollectionThumbnail(collectionId, event, branding) {
  if (thumbnailCache.has(collectionId)) return thumbnailCache.get(collectionId);
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready.catch(() => {});
  }
  await ensureFrameAssets(branding);

  // Render at crisp half-resolution (540x675) so typography & borders maintain exact full-res proportions,
  // then downsample smoothly to 216x270 thumbnail for instant mobile shelf rendering.
  const W = 540;
  const H = 675;
  const hiCanvas = document.createElement('canvas');
  hiCanvas.width = W;
  hiCanvas.height = H;
  const ctx = hiCanvas.getContext('2d');
  const layout = getLayout('portrait-4-5');
  const collection = getCollection(collectionId);
  const slots = layout.getSlots(W, H, collection.id);

  collection.drawBackground(ctx, W, H, assetCache);

  // Elegant neutral studio portrait silhouette placeholder inside miniature card
  for (const s of slots) {
    const grad = ctx.createLinearGradient(s.x, s.y, s.x, s.y + s.h);
    grad.addColorStop(0, '#2B2926');
    grad.addColorStop(0.55, '#1D1B19');
    grad.addColorStop(1, '#121110');
    ctx.fillStyle = grad;
    ctx.fillRect(s.x, s.y, s.w, s.h);

    const light = ctx.createRadialGradient(
      s.x + s.w * 0.55,
      s.y + s.h * 0.32,
      8,
      s.x + s.w * 0.5,
      s.y + s.h * 0.45,
      s.w * 0.72
    );
    light.addColorStop(0, 'rgba(217, 189, 140, 0.24)');
    light.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = light;
    ctx.fillRect(s.x, s.y, s.w, s.h);
  }

  collection.drawOverlay(ctx, W, H, slots, event, layout, assetCache);

  const thumb = document.createElement('canvas');
  thumb.width = 216;
  thumb.height = 270;
  const tctx = thumb.getContext('2d');
  tctx.imageSmoothingEnabled = true;
  tctx.imageSmoothingQuality = 'high';
  tctx.drawImage(hiCanvas, 0, 0, 216, 270);

  const url = thumb.toDataURL('image/jpeg', 0.86);
  thumbnailCache.set(collectionId, url);
  return url;
}
