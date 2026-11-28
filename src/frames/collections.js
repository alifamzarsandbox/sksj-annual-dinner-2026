/**
 * Six Individually Designed Luxury Frame Collections — SKSJ Annual Dinner 2026
 * Each collection possesses a genuinely distinct artistic identity, border geometry,
 * surface texture, ornamental language, and editorial typographic hierarchy.
 */

const SERIF = "'Cormorant Garamond', Georgia, serif";
const SANS = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";

/**
 * Draws letter-spaced text reliably across all browsers (including older Safari
 * where ctx.letterSpacing may not be supported).
 */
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

/**
 * Draws a rectangular path with concave scalloped inward-notched corners (European Gala style).
 */
function traceConcaveCornerRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arc(x + w, y, r, Math.PI, Math.PI * 0.5, true);
  ctx.lineTo(x + w, y + h - r);
  ctx.arc(x + w, y + h, r, Math.PI * 1.5, Math.PI, true);
  ctx.lineTo(x + r, y + h);
  ctx.arc(x, y + h, r, 0, Math.PI * 1.5, true);
  ctx.lineTo(x, y + r);
  ctx.arc(x, y, r, Math.PI * 0.5, 0, true);
  ctx.closePath();
}

/**
 * Draws our verified transparent Art Deco corner PNG symmetrically in all four corners.
 */
function drawFourDecoCorners(ctx, x, y, w, h, cornerSize, img, alpha = 0.88) {
  if (!img || !img.complete || !img.naturalWidth) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  // Top-left
  ctx.drawImage(img, x, y, cornerSize, cornerSize);
  // Top-right
  ctx.save();
  ctx.translate(x + w, y);
  ctx.scale(-1, 1);
  ctx.drawImage(img, 0, 0, cornerSize, cornerSize);
  ctx.restore();
  // Bottom-left
  ctx.save();
  ctx.translate(x, y + h);
  ctx.scale(1, -1);
  ctx.drawImage(img, 0, 0, cornerSize, cornerSize);
  ctx.restore();
  // Bottom-right
  ctx.save();
  ctx.translate(x + w, y + h);
  ctx.scale(-1, -1);
  ctx.drawImage(img, 0, 0, cornerSize, cornerSize);
  ctx.restore();
  ctx.restore();
}

function getFooterMetrics(W, H, slots) {
  const last = slots[slots.length - 1];
  const first = slots[0];
  const topSpace = first.y;
  const bottomStart = last.y + last.h;
  const bottomSpace = H - bottomStart;
  const u = Math.min(W, H) / 1080; // scale unit relative to 1080 base
  return { topSpace, bottomStart, bottomSpace, u, first, last };
}

export const FRAME_COLLECTIONS = [
  /* ==========================================================================
     01 — MIDNIGHT NOIR
     Obsidian black, champagne-gold hairline architecture, minimal black-tie couture
     ========================================================================== */
  {
    id: 'midnight-noir',
    number: '01',
    name: 'Midnight Noir',
    subtitle: 'Black-Tie Couture',
    fileSlug: 'Midnight-Noir',
    swatchBg: '#101110',
    swatchAccent: '#D9BD8C',
    drawBackground(ctx, W, H) {
      ctx.fillStyle = '#101110';
      ctx.fillRect(0, 0, W, H);
      // Subtle radial obsidian depth
      const grad = ctx.createRadialGradient(W * 0.5, H * 0.35, W * 0.1, W * 0.5, H * 0.5, Math.max(W, H) * 0.85);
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
      const outerPad = Math.max(18 * u, W * 0.026);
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
        ctx.strokeStyle = 'rgba(217, 189, 140, 0.72)';
        ctx.lineWidth = Math.max(1, 1.5 * u);
        ctx.strokeRect(s.x - 1, s.y - 1, s.w + 2, s.h + 2);
        // Subtle 5px outer matte shadow rule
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
      const topSize = Math.max(11, (isStrip ? 14 : 16.5) * u);
      ctx.font = `500 ${topSize}px ${SANS}`;
      drawTrackedText(ctx, `${event.shortName.toUpperCase()}   ·   ${event.galaLabel}`, W / 2, topCenterY, 4.2 * u, 'center');
      ctx.restore();

      // Bottom Couture Plinth Typography
      const headlineSize = Math.min(bottomSpace * 0.32, (isStrip ? 40 : 50) * u);
      const metaSize = Math.min(bottomSpace * 0.105, (isStrip ? 12.5 : 14.5) * u);

      ctx.save();
      ctx.textBaseline = 'middle';

      // Flanked hairline diamond ornament above title
      const ruleY = bottomStart + bottomSpace * 0.17;
      const ruleHalf = Math.min(W * 0.26, 180 * u);
      drawHorizontalRule(ctx, W / 2 - ruleHalf, W / 2 - 14 * u, ruleY, goldSoft, 1 * u);
      drawHorizontalRule(ctx, W / 2 + 14 * u, W / 2 + ruleHalf, ruleY, goldSoft, 1 * u);
      drawDiamond(ctx, W / 2, ruleY, 3.8 * u, null, gold, 1.2 * u);

      // Sculptural Italic Title
      ctx.fillStyle = ivory;
      ctx.font = `italic 300 ${headlineSize}px ${SERIF}`;
      drawTrackedText(ctx, event.headline, W / 2, bottomStart + bottomSpace * 0.42, 0.6 * u, 'center');

      // Event Branding Row
      ctx.fillStyle = gold;
      ctx.font = `500 ${metaSize}px ${SANS}`;
      const line1 = isStrip
        ? `ANNUAL DINNER  ·  ${event.shortName.toUpperCase()}`
        : `ANNUAL DINNER  ·  ${event.shortName.toUpperCase()}  ·  ${event.date.toUpperCase()}`;
      drawTrackedText(ctx, line1, W / 2, bottomStart + bottomSpace * 0.65, 3.2 * u, 'center');

      // Venue / Date Sub-line (with generous breathing margin above outer hairline)
      ctx.fillStyle = stone;
      ctx.font = `400 ${metaSize * 0.9}px ${SANS}`;
      const line2 = isStrip ? `${event.date.toUpperCase()}  ·  ${event.venue.toUpperCase()}` : event.venue.toUpperCase();
      drawTrackedText(ctx, line2, W / 2, bottomStart + bottomSpace * 0.77, 3.4 * u, 'center');
      ctx.restore();
    },
  },

  /* ==========================================================================
     02 — TIMELESS IVORY
     Warm archival cotton paper texture, fine-art gallery matte, old-money restraint
     ========================================================================== */
  {
    id: 'timeless-ivory',
    number: '02',
    name: 'Timeless Ivory',
    subtitle: 'Archival Letterpress',
    fileSlug: 'Timeless-Ivory',
    swatchBg: '#EFE5D5',
    swatchAccent: '#7D6849',
    drawBackground(ctx, W, H, assets) {
      ctx.fillStyle = '#EFE5D5';
      ctx.fillRect(0, 0, W, H);
      // Tile/draw genuine archival French cotton paper texture
      const paper = assets?.paper;
      if (paper && paper.complete && paper.naturalWidth) {
        ctx.save();
        ctx.globalAlpha = 0.72;
        const scale = Math.max(W / paper.naturalWidth, H / paper.naturalHeight);
        const dw = paper.naturalWidth * scale;
        const dh = paper.naturalHeight * scale;
        ctx.drawImage(paper, (W - dw) / 2, (H - dh) / 2, dw, dh);
        ctx.restore();
      }
      // Ultra-soft warm perimeter letterpress glow
      const grad = ctx.createRadialGradient(W * 0.5, H * 0.42, W * 0.15, W * 0.5, H * 0.5, Math.max(W, H) * 0.75);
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
      const platePad = Math.max(22 * u, W * 0.032);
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
        // Crisp thin dark bronze inner hairline
        ctx.strokeStyle = 'rgba(30, 28, 25, 0.22)';
        ctx.lineWidth = Math.max(1, 1.5 * u);
        ctx.strokeRect(s.x, s.y, s.w, s.h);
        // Subtle fine matte inner bevel frame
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
      ctx.font = `500 ${Math.max(12, (isStrip ? 16 : 19) * u)}px ${SERIF}`;
      drawTrackedText(ctx, 'S  ·  26', W / 2, topY, 3 * u, 'center');
      ctx.restore();

      // Bottom Fine-Art Exhibition Typography Plate
      const titleSize = Math.min(bottomSpace * 0.16, (isStrip ? 20 : 24) * u);
      const taglineSize = Math.min(bottomSpace * 0.24, (isStrip ? 30 : 38) * u);
      const metaSize = Math.min(bottomSpace * 0.1, (isStrip ? 12 : 14) * u);

      ctx.save();
      ctx.textBaseline = 'middle';

      // Primary Event Name
      ctx.fillStyle = inkDark;
      ctx.font = `500 ${titleSize}px ${SERIF}`;
      drawTrackedText(
        ctx,
        `ANNUAL DINNER  —  ${event.shortName.toUpperCase()}`,
        W / 2,
        bottomStart + bottomSpace * 0.28,
        4.2 * u,
        'center'
      );

      // Italic Old-Money Tagline
      ctx.fillStyle = bronze;
      ctx.font = `italic 400 ${taglineSize}px ${SERIF}`;
      drawTrackedText(ctx, event.tagline, W / 2, bottomStart + bottomSpace * 0.54, 0.4 * u, 'center');

      // Date & Venue Colophon
      ctx.fillStyle = stoneWarm;
      ctx.font = `400 ${metaSize}px ${SANS}`;
      drawTrackedText(
        ctx,
        `${event.date.toUpperCase()}   ·   ${event.venue.toUpperCase()}`,
        W / 2,
        bottomStart + bottomSpace * 0.78,
        3.2 * u,
        'center'
      );
      ctx.restore();
    },
  },

  /* ==========================================================================
     03 — EMERALD SOCIETY
     Deep emerald velvet, bespoke Cartier Art Deco corner filigree & stepped geometry
     ========================================================================== */
  {
    id: 'emerald-society',
    number: '03',
    name: 'Emerald Society',
    subtitle: 'Art Deco Club',
    fileSlug: 'Emerald-Society',
    swatchBg: '#12372B',
    swatchAccent: '#D9BD8C',
    drawBackground(ctx, W, H) {
      ctx.fillStyle = '#12372B';
      ctx.fillRect(0, 0, W, H);
      // Velvet architectural shadow gradient
      const grad = ctx.createRadialGradient(W * 0.5, H * 0.35, W * 0.12, W * 0.5, H * 0.5, Math.max(W, H) * 0.85);
      grad.addColorStop(0, 'rgba(28, 78, 60, 0.38)');
      grad.addColorStop(1, 'rgba(7, 25, 19, 0.72)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    },
    drawOverlay(ctx, W, H, slots, event, layout, assets) {
      const { topSpace, bottomStart, bottomSpace, u } = getFooterMetrics(W, H, slots);
      const isStrip = layout.category === 'strip';
      const gold = '#D9BD8C';
      const goldSoft = 'rgba(217, 189, 140, 0.45)';
      const ivory = '#F4E8D3';

      // Outer stepped double Art Deco border
      const pad1 = Math.max(16 * u, W * 0.022);
      const pad2 = pad1 + 7 * u;
      ctx.save();
      ctx.strokeStyle = goldSoft;
      ctx.lineWidth = Math.max(1, 1.3 * u);
      ctx.strokeRect(pad1, pad1, W - pad1 * 2, H - pad1 * 2);
      ctx.strokeStyle = 'rgba(217, 189, 140, 0.24)';
      ctx.strokeRect(pad2, pad2, W - pad2 * 2, H - pad2 * 2);
      ctx.restore();

      // Integrate genuine transparent AI-generated Art Deco corner filigree in the four outer corners!
      // Carefully sized so it decorates the emerald perimeter margin and never intrudes onto faces.
      const cornerSize = Math.min(W, H) * (isStrip ? 0.17 : 0.135);
      drawFourDecoCorners(ctx, pad1 + 2 * u, pad1 + 2 * u, W - (pad1 + 2 * u) * 2, H - (pad1 + 2 * u) * 2, cornerSize, assets?.decoCorner, 0.86);

      // Stepped Art Deco double rails framing each photo window
      for (const s of slots) {
        ctx.save();
        ctx.strokeStyle = gold;
        ctx.lineWidth = Math.max(1.2, 1.8 * u);
        ctx.strokeRect(s.x - 1, s.y - 1, s.w + 2, s.h + 2);

        // Stepped inner-outer corner brackets outside the photo window
        const b = 12 * u;
        const g = 6 * u;
        ctx.strokeStyle = goldSoft;
        ctx.lineWidth = Math.max(1, 1.2 * u);
        ctx.strokeRect(s.x - g, s.y - g, s.w + g * 2, s.h + g * 2);
        // Tiny gold diamonds at horizontal midpoints of window frame
        drawDiamond(ctx, s.x - g, s.y + s.h / 2, 3 * u, gold, null);
        drawDiamond(ctx, s.x + s.w + g, s.y + s.h / 2, 3 * u, gold, null);
        void b;
        ctx.restore();
      }

      // Top Stepped Art Deco Cartouche
      const topY = pad1 + (topSpace - pad1) * 0.56;
      const pillW = Math.min(W * 0.44, 240 * u);
      const pillH = Math.min(topSpace * 0.44, 30 * u);
      ctx.save();
      ctx.strokeStyle = goldSoft;
      ctx.lineWidth = 1.1 * u;
      ctx.strokeRect(W / 2 - pillW / 2, topY - pillH / 2, pillW, pillH);
      ctx.fillStyle = gold;
      ctx.textBaseline = 'middle';
      ctx.font = `500 ${Math.max(10, (isStrip ? 13 : 14.5) * u)}px ${SANS}`;
      drawTrackedText(ctx, `${event.shortName.toUpperCase()}  ·  GALA`, W / 2, topY + 0.5, 4 * u, 'center');
      ctx.restore();

      // Bottom Members' Club Art Deco Plaque
      const decoY = bottomStart + bottomSpace * 0.17;
      const titleY = bottomStart + bottomSpace * 0.43;
      const subY = bottomStart + bottomSpace * 0.66;
      const venueY = bottomStart + bottomSpace * 0.78;

      ctx.save();
      ctx.textBaseline = 'middle';

      // Art Deco geometric chevron / diamond emblem
      const fanW = Math.min(W * 0.28, 170 * u);
      drawHorizontalRule(ctx, W / 2 - fanW, W / 2 - 20 * u, decoY, goldSoft, 1.1 * u);
      drawHorizontalRule(ctx, W / 2 + 20 * u, W / 2 + fanW, decoY, goldSoft, 1.1 * u);
      drawDiamond(ctx, W / 2, decoY, 5.2 * u, null, gold, 1.3 * u);
      drawDiamond(ctx, W / 2, decoY, 2.2 * u, gold, null);

      // Classic Art Deco serif uppercase title
      ctx.fillStyle = ivory;
      const hSize = Math.min(bottomSpace * 0.24, (isStrip ? 30 : 38) * u);
      ctx.font = `400 ${hSize}px ${SERIF}`;
      drawTrackedText(ctx, event.headline.toUpperCase(), W / 2, titleY, 4.5 * u, 'center');

      // Event Branding
      ctx.fillStyle = gold;
      const mSize = Math.min(bottomSpace * 0.11, (isStrip ? 12.5 : 14.5) * u);
      ctx.font = `500 ${mSize}px ${SANS}`;
      drawTrackedText(ctx, `ANNUAL DINNER  ·  ${event.shortName.toUpperCase()}`, W / 2, subY, 3.6 * u, 'center');

      ctx.fillStyle = 'rgba(244, 232, 211, 0.72)';
      ctx.font = `400 ${mSize * 0.88}px ${SANS}`;
      drawTrackedText(ctx, `${event.date.toUpperCase()}  |  ${event.venue.toUpperCase()}`, W / 2, venueY, 2.8 * u, 'center');
      ctx.restore();
    },
  },

  /* ==========================================================================
     04 — ROYAL BORDEAUX
     Velvet burgundy, European concave-corner double fillet, warm ivory typography
     ========================================================================== */
  {
    id: 'royal-bordeaux',
    number: '04',
    name: 'Royal Bordeaux',
    subtitle: 'European Gala',
    fileSlug: 'Royal-Bordeaux',
    swatchBg: '#461F2C',
    swatchAccent: '#F4E8D3',
    drawBackground(ctx, W, H) {
      ctx.fillStyle = '#461F2C';
      ctx.fillRect(0, 0, W, H);
      // Rich velvet opera depth
      const grad = ctx.createRadialGradient(W * 0.5, H * 0.36, W * 0.08, W * 0.5, H * 0.5, Math.max(W, H) * 0.88);
      grad.addColorStop(0, 'rgba(104, 44, 64, 0.42)');
      grad.addColorStop(1, 'rgba(34, 11, 19, 0.82)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    },
    drawOverlay(ctx, W, H, slots, event, layout) {
      const { topSpace, bottomStart, bottomSpace, u } = getFooterMetrics(W, H, slots);
      const isStrip = layout.category === 'strip';
      const ivory = '#F4E8D3';
      const gold = '#D9BD8C';
      const goldSoft = 'rgba(217, 189, 140, 0.42)';

      // Signature European concave-notched outer frame!
      const pad = Math.max(20 * u, W * 0.028);
      const notchR = 18 * u;
      ctx.save();
      ctx.strokeStyle = goldSoft;
      ctx.lineWidth = Math.max(1.1, 1.5 * u);
      traceConcaveCornerRect(ctx, pad, pad, W - pad * 2, H - pad * 2, notchR);
      ctx.stroke();

      // Secondary inner hairline contour
      const padIn = pad + 6 * u;
      ctx.strokeStyle = 'rgba(244, 232, 211, 0.16)';
      ctx.lineWidth = Math.max(0.8, 1 * u);
      traceConcaveCornerRect(ctx, padIn, padIn, W - padIn * 2, H - padIn * 2, notchR * 0.72);
      ctx.stroke();
      ctx.restore();

      // Framed photo slots with warm ivory & champagne double fillet
      for (const s of slots) {
        ctx.save();
        ctx.strokeStyle = 'rgba(244, 232, 211, 0.65)';
        ctx.lineWidth = Math.max(1.1, 1.6 * u);
        ctx.strokeRect(s.x - 1, s.y - 1, s.w + 2, s.h + 2);
        const g = 6 * u;
        ctx.strokeStyle = 'rgba(217, 189, 140, 0.32)';
        ctx.lineWidth = Math.max(0.8, 1 * u);
        ctx.strokeRect(s.x - g, s.y - g, s.w + g * 2, s.h + g * 2);
        ctx.restore();
      }

      // Top Refined Serif Organisation Line
      const topY = pad + (topSpace - pad) * 0.55;
      ctx.save();
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(244, 232, 211, 0.86)';
      ctx.font = `italic 400 ${Math.max(14, (isStrip ? 18 : 23) * u)}px ${SERIF}`;
      drawTrackedText(ctx, event.organisation, W / 2, topY, 0.6 * u, 'center');
      ctx.restore();

      // Bottom European Grand Gala Composition
      const brandY = bottomStart + bottomSpace * 0.22;
      const ruleY = bottomStart + bottomSpace * 0.37;
      const quoteY = bottomStart + bottomSpace * 0.54;
      const dateY = bottomStart + bottomSpace * 0.75;

      ctx.save();
      ctx.textBaseline = 'middle';

      ctx.fillStyle = ivory;
      const bSize = Math.min(bottomSpace * 0.17, (isStrip ? 21 : 26) * u);
      ctx.font = `500 ${bSize}px ${SERIF}`;
      drawTrackedText(ctx, `ANNUAL DINNER  ·  ${event.shortName.toUpperCase()}`, W / 2, brandY, 4.4 * u, 'center');

      // Twin-pearl champagne flourish line
      const half = Math.min(W * 0.24, 150 * u);
      drawHorizontalRule(ctx, W / 2 - half, W / 2 + half, ruleY, goldSoft, 1 * u);
      drawDiamond(ctx, W / 2 - half, ruleY, 2.6 * u, gold, null);
      drawDiamond(ctx, W / 2 + half, ruleY, 2.6 * u, gold, null);
      drawDiamond(ctx, W / 2, ruleY, 3.6 * u, gold, null);

      ctx.fillStyle = gold;
      const qSize = Math.min(bottomSpace * 0.22, (isStrip ? 26 : 33) * u);
      ctx.font = `italic 300 ${qSize}px ${SERIF}`;
      drawTrackedText(ctx, 'An evening worth remembering.', W / 2, quoteY, 0.5 * u, 'center');

      ctx.fillStyle = 'rgba(244, 232, 211, 0.78)';
      const dSize = Math.min(bottomSpace * 0.1, (isStrip ? 12 : 14) * u);
      ctx.font = `400 ${dSize}px ${SANS}`;
      drawTrackedText(ctx, `${event.date.toUpperCase()}   —   ${event.venue.toUpperCase()}`, W / 2, dateY, 3 * u, 'center');
      ctx.restore();
    },
  },

  /* ==========================================================================
     05 — THE EDITORIAL
     Contemporary Vogue / fashion print asymmetric typography & maximum photo space
     ========================================================================== */
  {
    id: 'the-editorial',
    number: '05',
    name: 'The Editorial',
    subtitle: 'Fashion Magazine',
    fileSlug: 'The-Editorial',
    swatchBg: '#151615',
    swatchAccent: '#F4E8D3',
    drawBackground(ctx, W, H) {
      ctx.fillStyle = '#141514';
      ctx.fillRect(0, 0, W, H);
    },
    drawOverlay(ctx, W, H, slots, event, layout) {
      const { topSpace, bottomStart, bottomSpace, u, first } = getFooterMetrics(W, H, slots);
      const isLandscapeSpread = layout.id === 'landscape-3-2';
      const isStrip = layout.category === 'strip';
      const ivory = '#F4E8D3';
      const stone = '#A39B8D';
      const ruleCol = 'rgba(244, 232, 211, 0.22)';

      // Minimal registration hairline around photo(s)
      for (const s of slots) {
        ctx.save();
        ctx.strokeStyle = 'rgba(244, 232, 211, 0.18)';
        ctx.lineWidth = 1;
        ctx.strokeRect(s.x, s.y, s.w, s.h);
        ctx.restore();
      }

      if (isLandscapeSpread) {
        // ASYMMETRIC MAGAZINE SPREAD LAYOUT FOR LANDSCAPE 3:2
        const colX = first.x + first.w + W * 0.032;
        const colW = W - colX - W * 0.04;

        ctx.save();
        // Vertical hairline spine separator
        ctx.strokeStyle = ruleCol;
        ctx.lineWidth = 1.2 * u;
        ctx.beginPath();
        ctx.moveTo(colX - W * 0.016, first.y);
        ctx.lineTo(colX - W * 0.016, first.y + first.h);
        ctx.stroke();

        // Top edition tag
        ctx.fillStyle = '#D9BD8C';
        ctx.font = `500 ${14 * u}px ${SANS}`;
        ctx.textBaseline = 'top';
        drawTrackedText(ctx, 'SKSJ / 2026', colX, first.y + 4 * u, 3.8 * u, 'left');

        ctx.fillStyle = stone;
        ctx.font = `400 ${12 * u}px ${SANS}`;
        drawTrackedText(ctx, 'NO. 26 · GALA EDITION', colX, first.y + 30 * u, 2.8 * u, 'left');

        // Sculptural stacked editorial headline in middle
        const midY = H * 0.44;
        ctx.fillStyle = ivory;
        ctx.font = `300 ${54 * u}px ${SERIF}`;
        drawTrackedText(ctx, 'A Night', colX, midY - 46 * u, -0.5 * u, 'left');
        ctx.font = `italic 300 ${54 * u}px ${SERIF}`;
        drawTrackedText(ctx, 'to Remember', colX, midY + 12 * u, -0.5 * u, 'left');

        drawHorizontalRule(ctx, colX, colX + colW * 0.45, midY + 86 * u, '#D9BD8C', 1.2 * u);

        // Bottom colophon aligned cleanly to bottom of photograph
        const footBase = first.y + first.h;
        ctx.textBaseline = 'bottom';
        ctx.fillStyle = ivory;
        ctx.font = `500 ${13 * u}px ${SANS}`;
        drawTrackedText(ctx, 'ANNUAL DINNER SKSJ 2026', colX, footBase - 50 * u, 2.5 * u, 'left');
        ctx.fillStyle = stone;
        ctx.font = `400 ${12.5 * u}px ${SANS}`;
        drawTrackedText(ctx, event.date.toUpperCase(), colX, footBase - 26 * u, 2.5 * u, 'left');
        drawTrackedText(ctx, event.venue.toUpperCase(), colX, footBase - 4 * u, 2.5 * u, 'left');
        ctx.restore();
        return;
      }

      // STANDARD PORTRAIT / STORY / SQUARE / STRIP MAGAZINE LAYOUT
      const leftEdge = first.x;
      const rightEdge = first.x + first.w;

      // Top Editorial Masthead Rule
      const topY = topSpace * 0.54;
      ctx.save();
      ctx.textBaseline = 'middle';
      ctx.fillStyle = ivory;
      const topSz = Math.max(11, (isStrip ? 14 : 16) * u);
      ctx.font = `500 ${topSz}px ${SANS}`;
      drawTrackedText(ctx, 'SKSJ / 2026', leftEdge, topY, 3.8 * u, 'left');

      ctx.fillStyle = stone;
      ctx.font = `400 ${topSz * 0.85}px ${SANS}`;
      drawTrackedText(ctx, 'THE ANNUAL GALA', rightEdge, topY, 3.2 * u, 'right');

      drawHorizontalRule(ctx, leftEdge, rightEdge, topSpace - 10 * u, ruleCol, 1);

      // Subtle rotated margin folio along left gutter on non-strip formats
      if (!isStrip && first.x > 46 * u) {
        ctx.save();
        ctx.translate(first.x * 0.48, first.y + first.h * 0.5);
        ctx.rotate(-Math.PI / 2);
        ctx.fillStyle = 'rgba(163, 155, 141, 0.52)';
        ctx.font = `400 ${10.5 * u}px ${SANS}`;
        drawTrackedText(ctx, `EDITION 2026  —  ${event.venue.toUpperCase()}`, 0, 0, 3.4 * u, 'center');
        ctx.restore();
      }

      // Bottom Asymmetric Fashion Editorial Footer
      drawHorizontalRule(ctx, leftEdge, rightEdge, bottomStart + 14 * u, ruleCol, 1);

      if (isStrip) {
        ctx.fillStyle = ivory;
        ctx.font = `italic 300 ${Math.min(bottomSpace * 0.3, 40 * u)}px ${SERIF}`;
        drawTrackedText(ctx, event.headline, leftEdge, bottomStart + bottomSpace * 0.44, 0.2 * u, 'left');

        ctx.fillStyle = '#D9BD8C';
        ctx.font = `500 ${12.5 * u}px ${SANS}`;
        drawTrackedText(ctx, `ANNUAL DINNER · ${event.shortName.toUpperCase()}`, leftEdge, bottomStart + bottomSpace * 0.72, 2.8 * u, 'left');

        ctx.fillStyle = stone;
        ctx.font = `400 ${11.5 * u}px ${SANS}`;
        drawTrackedText(ctx, `${event.date.toUpperCase()} · ${event.venue.toUpperCase()}`, leftEdge, bottomStart + bottomSpace * 0.86, 2.2 * u, 'left');
      } else {
        // Left: Large Asymmetric Editorial Serif Title
        const titleSz = Math.min(bottomSpace * 0.36, 52 * u);
        ctx.fillStyle = ivory;
        ctx.font = `italic 300 ${titleSz}px ${SERIF}`;
        drawTrackedText(ctx, event.headline, leftEdge, bottomStart + bottomSpace * 0.54, -0.3 * u, 'left');

        // Right: Crisp Right-Aligned Magazine Colophon
        const colSz = Math.min(bottomSpace * 0.105, 13.5 * u);
        ctx.fillStyle = '#D9BD8C';
        ctx.font = `500 ${colSz}px ${SANS}`;
        drawTrackedText(ctx, `ANNUAL DINNER · ${event.shortName.toUpperCase()}`, rightEdge, bottomStart + bottomSpace * 0.39, 2.6 * u, 'right');

        ctx.fillStyle = ivory;
        ctx.font = `400 ${colSz * 0.94}px ${SANS}`;
        drawTrackedText(ctx, event.date.toUpperCase(), rightEdge, bottomStart + bottomSpace * 0.58, 2.4 * u, 'right');

        ctx.fillStyle = stone;
        ctx.font = `400 ${colSz * 0.88}px ${SANS}`;
        drawTrackedText(ctx, event.venue.toUpperCase(), rightEdge, bottomStart + bottomSpace * 0.76, 2.4 * u, 'right');
      }
      ctx.restore();
    },
  },

  /* ==========================================================================
     06 — GOLDEN HOUR
     Soft champagne tones, brushed metallic details, subtle cinematic light warmth
     ========================================================================== */
  {
    id: 'golden-hour',
    number: '06',
    name: 'Golden Hour',
    subtitle: 'Champagne Cinema',
    fileSlug: 'Golden-Hour',
    swatchBg: '#272017',
    swatchAccent: '#E8CFA2',
    drawBackground(ctx, W, H) {
      // Warm dark champagne-bronze matte backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, '#221C15');
      bgGrad.addColorStop(0.5, '#191510');
      bgGrad.addColorStop(1, '#261F17');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);
    },
    drawOverlay(ctx, W, H, slots, event, layout, assets) {
      const { topSpace, bottomStart, bottomSpace, u } = getFooterMetrics(W, H, slots);
      const isStrip = layout.category === 'strip';
      const champLight = '#EBD4AA';
      const champ = '#D9BD8C';
      const champMuted = 'rgba(217, 189, 140, 0.56)';
      const ivory = '#F4E8D3';

      // Subtle brushed champagne satin gradient stroke (restrained, architectural)
      const metalGrad = ctx.createLinearGradient(0, 0, W, H);
      metalGrad.addColorStop(0, 'rgba(235, 212, 170, 0.72)');
      metalGrad.addColorStop(0.35, 'rgba(182, 148, 96, 0.38)');
      metalGrad.addColorStop(0.7, 'rgba(242, 222, 184, 0.78)');
      metalGrad.addColorStop(1, 'rgba(176, 142, 92, 0.42)');

      // Refined perimeter champagne glow strictly around outer photo edges (verified 0 alpha in center!)
      const glow = assets?.goldenGlow;
      if (glow && glow.complete && glow.naturalWidth) {
        for (const s of slots) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(s.x, s.y, s.w, s.h);
          ctx.clip();
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = 0.44;
          ctx.drawImage(glow, s.x, s.y, s.w, s.h);
          ctx.restore();
        }
      }

      // Outer brushed champagne frame border
      const pad = Math.max(18 * u, W * 0.026);
      ctx.save();
      ctx.strokeStyle = metalGrad;
      ctx.lineWidth = Math.max(1.5, 2.2 * u);
      ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
      ctx.restore();

      // Cinematic viewfinder brackets + satin hairline around photo slots
      for (const s of slots) {
        ctx.save();
        ctx.strokeStyle = metalGrad;
        ctx.lineWidth = Math.max(1.2, 1.8 * u);
        ctx.strokeRect(s.x - 1, s.y - 1, s.w + 2, s.h + 2);

        // Subtle medium-format cinematic ticks slightly outside each corner
        const o = 8 * u;
        const len = 18 * u;
        ctx.strokeStyle = champMuted;
        ctx.lineWidth = Math.max(1, 1.2 * u);
        const pts = [
          [s.x - o, s.y - o, 1, 1],
          [s.x + s.w + o, s.y - o, -1, 1],
          [s.x - o, s.y + s.h + o, 1, -1],
          [s.x + s.w + o, s.y + s.h + o, -1, -1],
        ];
        for (const [cx, cy, dx, dy] of pts) {
          ctx.beginPath();
          ctx.moveTo(cx + dx * len, cy);
          ctx.lineTo(cx, cy);
          ctx.lineTo(cx, cy + dy * len);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Top Luminous Cinematic Header
      const topY = pad + (topSpace - pad) * 0.54;
      ctx.save();
      ctx.textBaseline = 'middle';
      ctx.fillStyle = champLight;
      ctx.font = `400 ${Math.max(11, (isStrip ? 13.5 : 15.5) * u)}px ${SANS}`;
      drawTrackedText(ctx, `ANNUAL DINNER   ·   ${event.shortName.toUpperCase()}`, W / 2, topY, 4.2 * u, 'center');
      ctx.restore();

      // Bottom Warm Cinematic Credits
      const titleY = bottomStart + bottomSpace * 0.37;
      const ruleY = bottomStart + bottomSpace * 0.59;
      const metaY = bottomStart + bottomSpace * 0.78;

      ctx.save();
      ctx.textBaseline = 'middle';

      ctx.fillStyle = ivory;
      const tSize = Math.min(bottomSpace * 0.3, (isStrip ? 36 : 46) * u);
      ctx.font = `italic 300 ${tSize}px ${SERIF}`;
      drawTrackedText(ctx, 'Elegance in every moment.', W / 2, titleY, 0.5 * u, 'center');

      // Cinematic champagne light-beam rule (fades to transparent at ends)
      const beamW = Math.min(W * 0.56, 360 * u);
      const beamGrad = ctx.createLinearGradient(W / 2 - beamW / 2, ruleY, W / 2 + beamW / 2, ruleY);
      beamGrad.addColorStop(0, 'rgba(217, 189, 140, 0)');
      beamGrad.addColorStop(0.5, 'rgba(235, 212, 170, 0.75)');
      beamGrad.addColorStop(1, 'rgba(217, 189, 140, 0)');
      drawHorizontalRule(ctx, W / 2 - beamW / 2, W / 2 + beamW / 2, ruleY, beamGrad, 1.3 * u);

      ctx.fillStyle = champ;
      const mSize = Math.min(bottomSpace * 0.11, (isStrip ? 12.5 : 14.5) * u);
      ctx.font = `400 ${mSize}px ${SANS}`;
      drawTrackedText(
        ctx,
        `${event.date.toUpperCase()}   ·   ${event.venue.toUpperCase()}`,
        W / 2,
        metaY,
        3.2 * u,
        'center'
      );
      ctx.restore();
    },
  },
];

export function getCollection(id) {
  return FRAME_COLLECTIONS.find((c) => c.id === id) || FRAME_COLLECTIONS[0];
}

export function getCollectionsByIds(ids) {
  return ids.map((id) => FRAME_COLLECTIONS.find((c) => c.id === id)).filter(Boolean);
}
