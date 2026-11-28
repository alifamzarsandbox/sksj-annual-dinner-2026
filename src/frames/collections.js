/**
 * Two Signature Luxury Frame Collections — SKSJ Annual Dinner 2026
 * 01 — Midnight Noir (Obsidian Black & Champagne Gold)
 * 02 — Timeless Ivory (Archival Cotton Paper & Warm Bronze)
 */

const SERIF = "'Cormorant Garamond', Georgia, serif";
const SANS = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";

export function drawTrackedText(ctx, text, x, y, trackingPx = 0, align = 'center') {
  const str = String(text || '');
  if (!str) return;
  if (Math.abs(trackingPx) < 0.05) {
    ctx.textAlign = align;
    ctx.fillText(str, x, y);
    return;
  }

  const chars = [...str];
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + trackingPx * Math.max(0, chars.length - 1);

  let cursorX = x;
  if (align === 'center') cursorX = x - totalW / 2;
  else if (align === 'right') cursorX = x - totalW;

  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursorX, y);
    cursorX += widths[i] + trackingPx;
  }
}

function drawDiamond(ctx, cx, cy, r, fill, stroke, lineWidth = 1) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r, cy);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  ctx.restore();
}

function drawHorizontalRule(ctx, x1, x2, y, color, width = 1) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.restore();
}

function getFooterMetrics(W, H, slots) {
  const last = slots[slots.length - 1];
  const first = slots[0];
  const topSpace = first.y;
  const bottomStart = last.y + last.h;
  const bottomSpace = H - bottomStart;
  const u = Math.min(W, H) / 1080;
  return { topSpace, bottomStart, bottomSpace, u };
}

export const FRAME_COLLECTIONS = [
  /* ==========================================================================
     01 — MIDNIGHT NOIR
     Obsidian black, champagne-gold hairline architecture, black-tie editorial
     ========================================================================== */
  {
    id: 'midnight-noir',
    number: '01',
    name: 'Midnight Noir',
    shortName: 'Midnight Noir',
    subtitle: 'Obsidian & Gold',
    fileSlug: 'Midnight-Noir',
    swatchBg: '#101110',
    swatchAccent: '#D9BD8C',
    drawBackground(ctx, W, H) {
      ctx.fillStyle = '#101110';
      ctx.fillRect(0, 0, W, H);
      const grad = ctx.createRadialGradient(
        W * 0.5,
        H * 0.35,
        W * 0.1,
        W * 0.5,
        H * 0.5,
        Math.max(W, H) * 0.85
      );
      grad.addColorStop(0, 'rgba(34, 35, 32, 0.38)');
      grad.addColorStop(1, 'rgba(10, 10, 10, 0.72)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    },
    drawOverlay(ctx, W, H, slots, event, layout) {
      const { topSpace, bottomStart, bottomSpace, u } = getFooterMetrics(W, H, slots);
      const isStrip = layout.category === 'strip';
      const gold = '#D9BD8C';
      const goldSoft = 'rgba(217, 189, 140, 0.42)';
      const ivory = '#F4E8D3';
      const stone = '#A39B8D';

      // Outer architectural hairline border
      const outerPad = Math.max(18 * u, Math.min(W, H) * 0.025);
      ctx.save();
      ctx.strokeStyle = goldSoft;
      ctx.lineWidth = Math.max(1, 1.4 * u);
      ctx.strokeRect(outerPad, outerPad, W - outerPad * 2, H - outerPad * 2);

      // Crisp corner L-accents on outer hairline
      const tick = 16 * u;
      ctx.strokeStyle = gold;
      ctx.lineWidth = Math.max(1.2, 2 * u);
      const corners = [
        [outerPad, outerPad, 1, 1],
        [W - outerPad, outerPad, -1, 1],
        [outerPad, H - outerPad, 1, -1],
        [W - outerPad, H - outerPad, -1, -1],
      ];
      for (const [cx, cy, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(cx + dx * tick, cy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx, cy + dy * tick);
        ctx.stroke();
      }
      ctx.restore();

      // Inner razor-thin champagne-gold frame around each photographic slot
      for (const s of slots) {
        ctx.save();
        ctx.strokeStyle = 'rgba(217, 189, 140, 0.74)';
        ctx.lineWidth = Math.max(1, 1.5 * u);
        ctx.strokeRect(s.x - 1, s.y - 1, s.w + 2, s.h + 2);
        ctx.strokeStyle = 'rgba(217, 189, 140, 0.18)';
        ctx.lineWidth = Math.max(0.8, 1 * u);
        const gap = 7 * u;
        ctx.strokeRect(s.x - gap, s.y - gap, s.w + gap * 2, s.h + gap * 2);
        ctx.restore();
      }

      // Top Editorial Masthead
      const topCenterY = outerPad + (topSpace - outerPad) * 0.54;
      ctx.save();
      ctx.textBaseline = 'middle';
      ctx.fillStyle = gold;
      const topSize = Math.max(11, (isStrip ? 15 : 16.5) * u);
      ctx.font = `500 ${topSize}px ${SANS}`;
      drawTrackedText(
        ctx,
        `${event.shortName.toUpperCase()}   ·   ${event.galaLabel}`,
        W / 2,
        topCenterY,
        4.2 * u,
        'center'
      );
      ctx.restore();

      // Bottom Couture Plinth Typography
      const headlineSize = Math.min(bottomSpace * 0.32, (isStrip ? 44 : 50) * u);
      const metaSize = Math.min(bottomSpace * 0.105, (isStrip ? 13 : 14.5) * u);

      ctx.save();
      ctx.textBaseline = 'middle';

      const ruleY = bottomStart + bottomSpace * 0.17;
      const ruleHalf = Math.min(W * 0.26, 180 * u);
      drawHorizontalRule(ctx, W / 2 - ruleHalf, W / 2 - 14 * u, ruleY, goldSoft, 1 * u);
      drawHorizontalRule(ctx, W / 2 + 14 * u, W / 2 + ruleHalf, ruleY, goldSoft, 1 * u);
      drawDiamond(ctx, W / 2, ruleY, 3.8 * u, null, gold, 1.2 * u);

      ctx.fillStyle = ivory;
      ctx.font = `italic 300 ${headlineSize}px ${SERIF}`;
      drawTrackedText(ctx, event.headline, W / 2, bottomStart + bottomSpace * 0.42, 0.6 * u, 'center');

      ctx.fillStyle = gold;
      ctx.font = `500 ${metaSize}px ${SANS}`;
      const line1 = isStrip
        ? `ANNUAL DINNER  ·  ${event.shortName.toUpperCase()}`
        : `ANNUAL DINNER  ·  ${event.shortName.toUpperCase()}  ·  ${event.date.toUpperCase()}`;
      drawTrackedText(ctx, line1, W / 2, bottomStart + bottomSpace * 0.65, 3.2 * u, 'center');

      ctx.fillStyle = stone;
      ctx.font = `400 ${metaSize * 0.9}px ${SANS}`;
      const line2 = isStrip
        ? `${event.date.toUpperCase()}  ·  ${event.venue.toUpperCase()}`
        : event.venue.toUpperCase();
      drawTrackedText(ctx, line2, W / 2, bottomStart + bottomSpace * 0.77, 3.4 * u, 'center');
      ctx.restore();
    },
  },

  /* ==========================================================================
     02 — TIMELESS IVORY
     Warm archival cotton paper texture, fine-art gallery matte, nostalgic warmth
     ========================================================================== */
  {
    id: 'timeless-ivory',
    number: '02',
    name: 'Timeless Ivory',
    shortName: 'Timeless Ivory',
    subtitle: 'Warm Cream Paper',
    fileSlug: 'Timeless-Ivory',
    swatchBg: '#EFE5D5',
    swatchAccent: '#7F6846',
    drawBackground(ctx, W, H, assets) {
      ctx.fillStyle = '#EFE5D5';
      ctx.fillRect(0, 0, W, H);
      const paper = assets?.paper;
      if (paper && paper.complete && paper.naturalWidth) {
        ctx.save();
        ctx.globalAlpha = 0.74;
        const scale = Math.max(W / paper.naturalWidth, H / paper.naturalHeight);
        const dw = paper.naturalWidth * scale;
        const dh = paper.naturalHeight * scale;
        ctx.drawImage(paper, (W - dw) / 2, (H - dh) / 2, dw, dh);
        ctx.restore();
      }
      const grad = ctx.createRadialGradient(
        W * 0.5,
        H * 0.42,
        W * 0.15,
        W * 0.5,
        H * 0.5,
        Math.max(W, H) * 0.75
      );
      grad.addColorStop(0, 'rgba(255, 252, 245, 0.12)');
      grad.addColorStop(1, 'rgba(148, 126, 94, 0.12)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    },
    drawOverlay(ctx, W, H, slots, event, layout) {
      const { topSpace, bottomStart, bottomSpace, u } = getFooterMetrics(W, H, slots);
      const isStrip = layout.category === 'strip';
      const inkDark = '#1E1C19';
      const bronze = '#7F6846';
      const stoneWarm = '#6E6457';

      // Subtle letterpress blind-debossed outer impression border
      const platePad = Math.max(20 * u, Math.min(W, H) * 0.028);
      ctx.save();
      ctx.strokeStyle = 'rgba(127, 104, 70, 0.28)';
      ctx.lineWidth = Math.max(1, 1.2 * u);
      ctx.strokeRect(platePad, platePad, W - platePad * 2, H - platePad * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.strokeRect(platePad + 1.5, platePad + 1.5, W - platePad * 2 - 3, H - platePad * 2 - 3);
      ctx.restore();

      // Museum matte beveled recess around every photo window
      for (const s of slots) {
        ctx.save();
        ctx.strokeStyle = 'rgba(30, 28, 25, 0.22)';
        ctx.lineWidth = Math.max(1, 1.5 * u);
        ctx.strokeRect(s.x, s.y, s.w, s.h);
        const bevel = 9 * u;
        ctx.strokeStyle = 'rgba(127, 104, 70, 0.22)';
        ctx.lineWidth = Math.max(0.8, 1 * u);
        ctx.strokeRect(s.x - bevel, s.y - bevel, s.w + bevel * 2, s.h + bevel * 2);
        ctx.restore();
      }

      // Top Minimalist Monogram Crest
      const topY = platePad + (topSpace - platePad) * 0.52;
      ctx.save();
      ctx.textBaseline = 'middle';
      ctx.fillStyle = bronze;
      ctx.font = `500 ${Math.max(12, (isStrip ? 17 : 19) * u)}px ${SERIF}`;
      drawTrackedText(ctx, 'S  ·  26', W / 2, topY, 3 * u, 'center');
      ctx.restore();

      // Bottom Fine-Art Exhibition Typography Plate
      const titleSize = Math.min(bottomSpace * 0.16, (isStrip ? 21 : 24) * u);
      const taglineSize = Math.min(bottomSpace * 0.23, (isStrip ? 31 : 38) * u);
      const metaSize = Math.min(bottomSpace * 0.1, (isStrip ? 12.5 : 14) * u);

      ctx.save();
      ctx.textBaseline = 'middle';

      ctx.fillStyle = inkDark;
      ctx.font = `500 ${titleSize}px ${SERIF}`;
      drawTrackedText(
        ctx,
        `ANNUAL DINNER  —  ${event.shortName.toUpperCase()}`,
        W / 2,
        bottomStart + bottomSpace * 0.26,
        4.2 * u,
        'center'
      );

      ctx.fillStyle = bronze;
      ctx.font = `italic 400 ${taglineSize}px ${SERIF}`;
      drawTrackedText(ctx, event.tagline, W / 2, bottomStart + bottomSpace * 0.52, 0.4 * u, 'center');

      ctx.fillStyle = stoneWarm;
      ctx.font = `400 ${metaSize}px ${SANS}`;
      drawTrackedText(
        ctx,
        `${event.date.toUpperCase()}   ·   ${event.venue.toUpperCase()}`,
        W / 2,
        bottomStart + bottomSpace * 0.75,
        3.2 * u,
        'center'
      );
      ctx.restore();
    },
  },

  /* ==========================================================================
     03 — MIDNIGHT NAVY
     Deep royal midnight navy satin, fine golden Bunga Raya line-art & silk ribbons
     ========================================================================== */
  {
    id: 'midnight-navy',
    number: '03',
    name: 'Midnight Navy',
    shortName: 'Navy',
    subtitle: 'Royal Navy & Gold',
    fileSlug: 'Midnight-Navy',
    swatchBg: '#0B182E',
    swatchAccent: '#D9BD8C',
    drawBackground(ctx, W, H) {
      ctx.fillStyle = '#0A172D';
      ctx.fillRect(0, 0, W, H);
      const grad = ctx.createRadialGradient(
        W * 0.5,
        H * 0.3,
        W * 0.1,
        W * 0.5,
        H * 0.5,
        Math.max(W, H) * 0.85
      );
      grad.addColorStop(0, 'rgba(32, 62, 108, 0.36)');
      grad.addColorStop(1, 'rgba(5, 12, 24, 0.82)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    },
    drawOverlay(ctx, W, H, slots, event, layout) {
      // Fallback vector overlay if ArtCraft WebP has not loaded yet
      FRAME_COLLECTIONS[0].drawOverlay(ctx, W, H, slots, event, layout);
    },
  },
];

export function getCollection(id) {
  return FRAME_COLLECTIONS.find((c) => c.id === id) || FRAME_COLLECTIONS[0];
}

export function getCollectionsByIds(ids) {
  return ids.map((id) => FRAME_COLLECTIONS.find((c) => c.id === id)).filter(Boolean);
}
