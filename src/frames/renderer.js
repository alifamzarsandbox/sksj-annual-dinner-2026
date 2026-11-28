/**
 * Clean High-Resolution Canvas Compositor & Live Transparent Frame Overlay Engine
 * Preserves natural original photographic quality and authentic smiles with zero filters.
 */

import { getLayout } from './layouts.js';
import { getCollection } from './collections.js';

const assetCache = {
  paper: null,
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
  assetsPromise = loadImageSafe(branding?.paperTextureUrl).then((paper) => {
    assetCache.paper = paper;
    return assetCache;
  });
  return assetsPromise;
}

export function computePhotoDrawRect(boxW, boxH, srcW, srcH, transform = {}) {
  const zoom = Math.max(1, transform.zoom || 1);
  const baseScale = Math.max(boxW / srcW, boxH / srcH);
  const scale = baseScale * zoom;
  const drawW = srcW * scale;
  const drawH = srcH * scale;

  const maxOffsetX = Math.max(0, (drawW - boxW) / 2);
  const maxOffsetY = Math.max(0, (drawH - boxH) / 2);
  const panX = Math.max(-1, Math.min(1, transform.panX || 0));
  const panY = Math.max(-1, Math.min(1, transform.panY || 0));

  return {
    drawW,
    drawH,
    rawW: drawW,
    rawH: drawH,
    centerX: boxW / 2 + panX * maxOffsetX,
    centerY: boxH / 2 + panY * maxOffsetY,
  };
}

function drawSlotPhoto(ctx, slot, source, transform = {}) {
  const srcW = source.naturalWidth || source.videoWidth || source.width;
  const srcH = source.naturalHeight || source.videoHeight || source.height;
  if (!srcW || !srcH) return;

  const placement = computePhotoDrawRect(slot.w, slot.h, srcW, srcH, transform);

  ctx.save();
  ctx.beginPath();
  ctx.rect(slot.x, slot.y, slot.w, slot.h);
  ctx.clip();

  ctx.fillStyle = '#0B0B0B';
  ctx.fillRect(slot.x, slot.y, slot.w, slot.h);

  ctx.save();
  ctx.translate(slot.x + placement.centerX, slot.y + placement.centerY);
  if (transform.mirror) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, -placement.rawW / 2, -placement.rawH / 2, placement.rawW, placement.rawH);
  ctx.restore();

  ctx.restore();
}

export function renderLiveFrameOverlay(
  canvas,
  { collectionId, layoutId, event, activeSlotIndex = 0, capturedSlots = [] }
) {
  const layout = getLayout(layoutId);
  const collection = getCollection(collectionId);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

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

  // 1. Frame backdrop surface
  collection.drawBackground(ctx, W, H, assetCache);

  // 2. Render already-captured strip shots directly on the live strip
  if (layout.category === 'strip' && capturedSlots.length > 0) {
    slots.forEach((slot, idx) => {
      const cap = capturedSlots[idx];
      if (cap && cap.source && idx !== activeSlotIndex) {
        drawSlotPhoto(ctx, slot, cap.source, cap.transform);
      }
    });
  }

  // 3. Punch genuine transparent aperture for the live camera feed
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

  // 4. Subtle numbered placeholders for upcoming strip frames
  if (layout.category === 'strip') {
    slots.forEach((slot, idx) => {
      if (idx !== activeSlotIndex && !capturedSlots[idx]) {
        ctx.save();
        ctx.fillStyle = collection.id === 'timeless-ivory' ? 'rgba(30, 28, 25, 0.10)' : 'rgba(12, 13, 12, 0.72)';
        ctx.fillRect(slot.x, slot.y, slot.w, slot.h);
        ctx.fillStyle = collection.id === 'timeless-ivory' ? 'rgba(127, 104, 70, 0.7)' : 'rgba(217, 189, 140, 0.6)';
        ctx.font = `400 ${Math.max(14, Math.round(W * 0.055))}px 'Cormorant Garamond', serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`Photo ${idx + 1}`, slot.x + slot.w / 2, slot.y + slot.h / 2);
        ctx.restore();
      }
    });
  }

  // 5. Crisp borders & event typography
  collection.drawOverlay(ctx, W, H, slots, event, layout, assetCache);
}

export async function composeFinalCanvas({ collectionId, layoutId, event, branding, shots }) {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready.catch(() => {});
  }
  await ensureFrameAssets(branding);

  const layout = getLayout(layoutId);
  const collection = getCollection(collectionId);
  const W = layout.width;
  const H = layout.height;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const slots = layout.getSlots(W, H, collection.id);
  collection.drawBackground(ctx, W, H, assetCache);

  slots.forEach((slot, idx) => {
    const shot = shots[idx] || shots[0];
    if (shot && shot.source) {
      drawSlotPhoto(ctx, slot, shot.source, shot.transform);
    } else {
      ctx.fillStyle = '#141514';
      ctx.fillRect(slot.x, slot.y, slot.w, slot.h);
    }
  });

  collection.drawOverlay(ctx, W, H, slots, event, layout, assetCache);
  return { canvas, width: W, height: H, collection, layout };
}
