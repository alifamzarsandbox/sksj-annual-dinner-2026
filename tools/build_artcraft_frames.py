"""
ArtCraft VectorCraft Master Pipeline — SKSJ Annual Dinner 2026 (Refined v2)
Generates 6 editable multi-layer ArtCraft (.vectorcraft) frame masters
inspired by sample.jpg using the authentic SKSJ school crest, then exports
verified 100%-transparent RGBA WebP overlays for the Digital Photobooth PWA.
"""
import base64
import math
import os
import subprocess
from io import BytesIO
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(r"c:\Users\alifa\Desktop\HOME-L14\AG\photobooth-dinner")
ARTCRAFT_DIR = ROOT / "artcraft"
FRAMES_OUT_DIR = ROOT / "public" / "assets" / "frames"
QA_PREVIEW_DIR = ROOT / "tools" / "qa-artcraft-preview"

ARTCRAFT_DIR.mkdir(parents=True, exist_ok=True)
FRAMES_OUT_DIR.mkdir(parents=True, exist_ok=True)
QA_PREVIEW_DIR.mkdir(parents=True, exist_ok=True)

VC_CLI = r"C:\Program Files\ArtCraft\VectorCraft\vectorcraft-cli.exe"
LOGO_PATH = ROOT / "public" / "assets" / "icons" / "sksj-logo.png"
PAPER_PATH = ROOT / "public" / "assets" / "textures" / "paper-ivory-texture.webp"
SAMPLE_PORTRAIT = ROOT / "tools" / "qa-sample-portrait.jpg"

SERIF = "Palatino Linotype"
SANS = "Segoe UI"

# Exact shared layout geometry (1:1 synchronized with src/frames/layouts.js)
LAYOUTS = {
    "portrait": {
        "id": "portrait-4-5",
        "w": 1080,
        "h": 1350,
        "slots": [{"x": 66, "y": 192, "w": 948, "h": 798, "r": 26}],
    },
    "group": {
        "id": "landscape-3-2",
        "w": 1800,
        "h": 1200,
        "slots": [{"x": 76, "y": 154, "w": 1648, "h": 776, "r": 24}],
    },
    "strip": {
        "id": "photostrip-3",
        "w": 760,
        "h": 2240,
        "slots": [
            {"x": 58, "y": 274, "w": 644, "h": 428, "r": 24},
            {"x": 58, "y": 740, "w": 644, "h": 428, "r": 24},
            {"x": 58, "y": 1206, "w": 644, "h": 428, "r": 24},
        ],
    },
}


def img_to_data_uri(path: Path, fmt="PNG", quality=92):
    im = Image.open(path)
    buf = BytesIO()
    if fmt == "JPEG":
        im.convert("RGB").save(buf, format="JPEG", quality=quality, subsampling=0)
        mime = "image/jpeg"
    else:
        im.convert("RGBA").save(buf, format="PNG")
        mime = "image/png"
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:{mime};base64,{b64}"


def rounded_rect_subpath(x, y, w, h, r, clockwise=True):
    r = min(r, w / 2, h / 2)
    if clockwise:
        return (
            f"M {x + r:.1f} {y:.1f} "
            f"L {x + w - r:.1f} {y:.1f} "
            f"A {r:.1f} {r:.1f} 0 0 1 {x + w:.1f} {y + r:.1f} "
            f"L {x + w:.1f} {y + h - r:.1f} "
            f"A {r:.1f} {r:.1f} 0 0 1 {x + w - r:.1f} {y + h:.1f} "
            f"L {x + r:.1f} {y + h:.1f} "
            f"A {r:.1f} {r:.1f} 0 0 1 {x:.1f} {y + h - r:.1f} "
            f"L {x:.1f} {y + r:.1f} "
            f"A {r:.1f} {r:.1f} 0 0 1 {x + r:.1f} {y:.1f} Z"
        )
    return (
        f"M {x + r:.1f} {y:.1f} "
        f"A {r:.1f} {r:.1f} 0 0 0 {x:.1f} {y + r:.1f} "
        f"L {x:.1f} {y + h - r:.1f} "
        f"A {r:.1f} {r:.1f} 0 0 0 {x + r:.1f} {y + h:.1f} "
        f"L {x + w - r:.1f} {y + h:.1f} "
        f"A {r:.1f} {r:.1f} 0 0 0 {x + w:.1f} {y + h - r:.1f} "
        f"L {x + w:.1f} {y + r:.1f} "
        f"A {r:.1f} {r:.1f} 0 0 0 {x + w - r:.1f} {y:.1f} Z"
    )


def build_cutout_compound_path(W, H, slots):
    parts = [f"M 0 0 L {W} 0 L {W} {H} L 0 {H} Z"]
    for s in slots:
        parts.append(rounded_rect_subpath(s["x"], s["y"], s["w"], s["h"], s["r"], clockwise=False))
    return " ".join(parts)


def svg_batik_lattice_cluster(cx, cy, radius, cols=5, rows=5, cell=56.0, stroke="#E2C47C", opacity=0.44):
    lines = [f'<g opacity="{opacity:.2f}" stroke="{stroke}" fill="none" stroke-linecap="round">']
    half_c = (cols - 1) / 2.0
    half_r = (rows - 1) / 2.0
    for r_i in range(rows):
        for c_i in range(cols):
            px = cx + (c_i - half_c) * cell + (cell * 0.5 if r_i % 2 else 0)
            py = cy + (r_i - half_r) * cell * 0.866
            dist = math.hypot(px - cx, py - cy)
            if dist > radius:
                continue
            falloff = max(0.18, 1.0 - (dist / radius) ** 1.35)
            rad_o = cell * 0.44
            rad_i = cell * 0.21
            pts = []
            for k in range(16):
                a = k * math.pi / 8.0
                rr = rad_o if k % 2 == 0 else rad_i
                pts.append(f"{px + math.cos(a) * rr:.1f},{py + math.sin(a) * rr:.1f}")
            lines.append(
                f'  <polygon points="{" ".join(pts)}" stroke-width="{1.25 * falloff + 0.35:.2f}" opacity="{falloff:.2f}"/>'
            )
            lines.append(
                f'  <circle cx="{px:.1f}" cy="{py:.1f}" r="{cell * 0.14:.1f}" stroke-width="0.95" opacity="{falloff * 0.85:.2f}"/>'
            )
            for k in range(4):
                a = k * math.pi / 4.0
                dx = math.cos(a) * rad_o
                dy = math.sin(a) * rad_o
                lines.append(
                    f'  <line x1="{px - dx:.1f}" y1="{py - dy:.1f}" x2="{px + dx:.1f}" y2="{py + dy:.1f}" '
                    f'stroke-width="0.7" opacity="{falloff * 0.55:.2f}"/>'
                )
    lines.append("</g>")
    return "\n".join(lines)


def svg_hibiscus_flower(cx, cy, scale=1.0, rotate_deg=0.0, stroke="#C09446", petal_fill="url(#hibiscusPetal)", petal_opacity=0.84):
    parts = [f'<g transform="translate({cx:.1f},{cy:.1f}) rotate({rotate_deg:.1f}) scale({scale:.3f})">']
    leaf_specs = [
        (-82, 50, -140, 1.08),
        (-30, 94, -98, 0.94),
        (84, -46, 26, 1.02),
        (58, 74, 52, 0.88),
        (-88, -22, 166, 0.86),
    ]
    for lx, ly, lang, ls in leaf_specs:
        parts.append(f'  <g transform="translate({lx},{ly}) rotate({lang}) scale({ls})">')
        parts.append(
            f'    <path d="M 0 0 C 16 -20, 48 -24, 74 0 C 48 24, 16 20, 0 0 Z" '
            f'fill="#F8E7C8" fill-opacity="0.52" stroke="{stroke}" stroke-width="1.65"/>'
        )
        parts.append(
            f'    <path d="M 4 0 Q 34 -1 68 0" fill="none" stroke="{stroke}" stroke-width="1.2" opacity="0.86"/>'
        )
        for vx in (18, 34, 50):
            parts.append(
                f'    <path d="M {vx} 0 L {vx + 10} -9 M {vx} 0 L {vx + 10} 9" '
                f'fill="none" stroke="{stroke}" stroke-width="0.85" opacity="0.68"/>'
            )
        parts.append("  </g>")

    for i in range(5):
        ang = i * 72 - 18
        parts.append(f'  <g transform="rotate({ang})">')
        parts.append(
            f'    <path d="M 0 0 C -22 -22, -45 -64, -20 -93 C -6 -108, 6 -108, 20 -93 C 45 -64, 22 -22, 0 0 Z" '
            f'fill="{petal_fill}" fill-opacity="{petal_opacity:.2f}" stroke="{stroke}" stroke-width="1.9"/>'
        )
        parts.append(
            f'    <path d="M 0 -6 Q -2 -44 0 -86 M -3 -18 Q -16 -48 -14 -76 M 3 -18 Q 16 -48 14 -76" '
            f'fill="none" stroke="{stroke}" stroke-width="0.92" opacity="0.6"/>'
        )
        parts.append("  </g>")

    parts.append(f'  <circle cx="0" cy="0" r="11" fill="#EBD095" fill-opacity="0.65" stroke="{stroke}" stroke-width="1.3"/>')
    parts.append(f'  <path d="M 0 0 Q 22 -18 52 -32" fill="none" stroke="{stroke}" stroke-width="2.2" stroke-linecap="round"/>')
    for px, py, pr in [(38, -28, 3.0), (46, -24, 3.2), (52, -33, 3.8), (58, -28, 2.8), (48, -38, 2.8)]:
        parts.append(f'  <circle cx="{px}" cy="{py}" r="{pr}" fill="#D9B05E" stroke="{stroke}" stroke-width="0.8"/>')
    parts.append("</g>")
    return "\n".join(parts)


def svg_hibiscus_lineart(cx, cy, scale=1.0, rotate_deg=0.0, stroke="#E4C47A", opacity=0.72):
    """
    Delicate open champagne-gold botanical Bunga Raya (Hibiscus) line-art
    for Deep Royal Midnight Navy (echoing sample.jpg right).
    """
    parts = [f'<g transform="translate({cx:.1f},{cy:.1f}) rotate({rotate_deg:.1f}) scale({scale:.3f})" opacity="{opacity:.2f}">']
    leaf_specs = [
        (-84, 48, -142, 1.06),
        (-30, 94, -98, 0.92),
        (84, -46, 26, 1.0),
        (58, 74, 52, 0.88),
        (-88, -24, 166, 0.86),
    ]
    for lx, ly, lang, ls in leaf_specs:
        parts.append(f'  <g transform="translate({lx},{ly}) rotate({lang}) scale({ls})">')
        parts.append(
            f'    <path d="M 0 0 C 16 -20, 48 -24, 74 0 C 48 24, 16 20, 0 0 Z" '
            f'fill="#E4C47A" fill-opacity="0.06" stroke="{stroke}" stroke-width="1.55"/>'
        )
        parts.append(f'    <path d="M 4 0 Q 34 -1 68 0" fill="none" stroke="{stroke}" stroke-width="1.15" opacity="0.88"/>')
        for vx in (18, 34, 50):
            parts.append(
                f'    <path d="M {vx} 0 L {vx + 10} -9 M {vx} 0 L {vx + 10} 9" '
                f'fill="none" stroke="{stroke}" stroke-width="0.85" opacity="0.68"/>'
            )
        parts.append("  </g>")

    for i in range(5):
        ang = i * 72 - 18
        parts.append(f'  <g transform="rotate({ang})">')
        parts.append(
            f'    <path d="M 0 0 C -22 -22, -45 -64, -20 -93 C -6 -108, 6 -108, 20 -93 C 45 -64, 22 -22, 0 0 Z" '
            f'fill="#E4C47A" fill-opacity="0.05" stroke="{stroke}" stroke-width="1.8"/>'
        )
        parts.append(
            f'    <path d="M 0 -6 Q -2 -44 0 -86 M -3 -18 Q -16 -48 -14 -76 M 3 -18 Q 16 -48 14 -76" '
            f'fill="none" stroke="{stroke}" stroke-width="0.9" opacity="0.62"/>'
        )
        parts.append("  </g>")

    parts.append(f'  <circle cx="0" cy="0" r="10" fill="#E4C47A" fill-opacity="0.16" stroke="{stroke}" stroke-width="1.3"/>')
    parts.append(f'  <path d="M 0 0 Q 22 -18 52 -32" fill="none" stroke="{stroke}" stroke-width="2.0" stroke-linecap="round"/>')
    for px, py, pr in [(38, -28, 2.8), (46, -24, 3.0), (52, -33, 3.6), (58, -28, 2.6), (48, -38, 2.6)]:
        parts.append(f'  <circle cx="{px}" cy="{py}" r="{pr}" fill="#F6DF9F" stroke="{stroke}" stroke-width="0.7"/>')
    parts.append("</g>")
    return "\n".join(parts)


def svg_laurel_wreath(x, y, scale=1.0, flip_x=False, color="url(#goldTitle)"):
    sx = -scale if flip_x else scale
    parts = [f'<g transform="translate({x:.1f},{y:.1f}) scale({sx:.3f},{scale:.3f})">']
    parts.append(
        f'  <path d="M 10 42 C -12 24, -18 -14, 6 -44" fill="none" stroke="{color}" stroke-width="2.1" stroke-linecap="round"/>'
    )
    leaves = [
        (3, 33, -125, -45, 0.78),
        (-5, 22, -142, -58, 0.92),
        (-10, 9, -152, -68, 1.0),
        (-11, -5, -162, -78, 1.0),
        (-8, -19, -172, -88, 0.92),
        (-2, -32, -184, -98, 0.8),
    ]
    for lx, ly, a_out, a_in, ls in leaves:
        for ang in (a_out, a_in):
            parts.append(
                f'  <g transform="translate({lx},{ly}) rotate({ang}) scale({ls})">'
                f'<path d="M 0 0 C 5 -4, 14 -4, 20 0 C 14 4, 5 4, 0 0 Z" fill="{color}"/></g>'
            )
    parts.append(
        f'  <g transform="translate(6,-44) rotate(-52) scale(0.82)">'
        f'<path d="M 0 0 C 5 -4, 14 -4, 20 0 C 14 4, 5 4, 0 0 Z" fill="{color}"/></g>'
    )
    parts.append("</g>")
    return "\n".join(parts)


def svg_tapered_diamond_rule(cx, y, half_len, diamond_r, gold_accent):
    """Non-zero-height tapered polygon rules so linearGradient fades render razor-sharp in VectorCraft."""
    gap = diamond_r + 12.0
    return f"""
    <polygon points="{cx - half_len:.1f},{y:.1f} {cx - gap:.1f},{y - 1.3:.1f} {cx - gap:.1f},{y + 1.3:.1f}" fill="url(#ruleFadeL)"/>
    <polygon points="{cx + half_len:.1f},{y:.1f} {cx + gap:.1f},{y - 1.3:.1f} {cx + gap:.1f},{y + 1.3:.1f}" fill="url(#ruleFadeR)"/>
    <polygon points="{cx:.1f},{y - diamond_r:.1f} {cx + diamond_r:.1f},{y:.1f} {cx:.1f},{y + diamond_r:.1f} {cx - diamond_r:.1f},{y:.1f}" fill="{gold_accent}"/>"""


def svg_calendar_icon(x, y, size=22.0, stroke="#E5C374"):
    s = size / 22.0
    return f"""
    <g transform="translate({x:.1f},{y:.1f}) scale({s:.3f})">
      <rect x="1.5" y="3.5" width="19" height="16.5" rx="2.6" fill="none" stroke="{stroke}" stroke-width="1.6"/>
      <line x1="1.5" y1="8.6" x2="20.5" y2="8.6" stroke="{stroke}" stroke-width="1.4"/>
      <line x1="6.5" y1="1.0" x2="6.5" y2="5.0" stroke="{stroke}" stroke-width="1.6" stroke-linecap="round"/>
      <line x1="15.5" y1="1.0" x2="15.5" y2="5.0" stroke="{stroke}" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="7.0" cy="12.8" r="1.15" fill="{stroke}"/>
      <circle cx="11.0" cy="12.8" r="1.15" fill="{stroke}"/>
      <circle cx="15.0" cy="12.8" r="1.15" fill="{stroke}"/>
      <circle cx="7.0" cy="16.4" r="1.15" fill="{stroke}"/>
      <circle cx="11.0" cy="16.4" r="1.15" fill="{stroke}"/>
    </g>"""


def svg_pin_icon(x, y, size=22.0, stroke="#E5C374"):
    s = size / 22.0
    return f"""
    <g transform="translate({x:.1f},{y:.1f}) scale({s:.3f})">
      <path d="M 11 1.5 C 6.2 1.5, 2.8 5.0, 2.8 9.6 C 2.8 15.2, 11 20.6, 11 20.6 C 11 20.6, 19.2 15.2, 19.2 9.6 C 19.2 5.0, 15.8 1.5, 11 1.5 Z"
            fill="none" stroke="{stroke}" stroke-width="1.6"/>
      <circle cx="11" cy="9.4" r="2.8" fill="{stroke}"/>
    </g>"""


def svg_silk_ribbons(W, H, theme, layout_key):
    """Balanced satin champagne-gold silk ribbons — stays gracefully below footer typography."""
    if layout_key == "group":
        ribbon_h = H * 0.052
    elif layout_key == "portrait":
        ribbon_h = H * 0.056
    else:
        ribbon_h = H * 0.064

    y_base = H
    if theme in ("midnight-noir", "midnight-navy"):
        return f"""
    <g id="Silk_Waves_Dark" opacity="0.95">
      <path d="M 0 {y_base - ribbon_h * 0.16:.1f}
               C {W * 0.30:.1f} {y_base - ribbon_h * 0.02:.1f}, {W * 0.60:.1f} {y_base - ribbon_h * 1.12:.1f}, {W:.1f} {y_base - ribbon_h * 0.88:.1f}
               L {W:.1f} {y_base:.1f} L 0 {y_base:.1f} Z"
            fill="url(#silkWaveMain)" opacity="0.76"/>
      <path d="M {W * 0.18:.1f} {y_base:.1f}
               C {W * 0.46:.1f} {y_base - ribbon_h * 0.82:.1f}, {W * 0.74:.1f} {y_base - ribbon_h * 0.50:.1f}, {W:.1f} {y_base - ribbon_h * 0.30:.1f}
               L {W:.1f} {y_base:.1f} Z"
            fill="url(#silkWaveDeep)" opacity="0.88"/>
      <path d="M 0 {y_base - ribbon_h * 0.16:.1f}
               C {W * 0.30:.1f} {y_base - ribbon_h * 0.02:.1f}, {W * 0.60:.1f} {y_base - ribbon_h * 1.12:.1f}, {W:.1f} {y_base - ribbon_h * 0.88:.1f}"
            fill="none" stroke="url(#goldSheenH)" stroke-width="{max(2.0, W * 0.0022):.1f}" opacity="0.92"/>
      <path d="M {W * 0.22:.1f} {y_base:.1f}
               C {W * 0.48:.1f} {y_base - ribbon_h * 0.68:.1f}, {W * 0.76:.1f} {y_base - ribbon_h * 0.34:.1f}, {W:.1f} {y_base - ribbon_h * 0.16:.1f}"
            fill="none" stroke="#FFF4D1" stroke-width="{max(1.2, W * 0.0014):.1f}" opacity="0.58"/>
    </g>"""
    else:
        top_w = W * (0.26 if layout_key == "group" else 0.36)
        top_h = H * (0.13 if layout_key == "group" else 0.105)
        return f"""
    <g id="Silk_Waves_Ivory">
      <path d="M {W - top_w:.1f} 0
               C {W - top_w * 0.42:.1f} {top_h * 0.32:.1f}, {W - top_w * 0.14:.1f} {top_h * 0.62:.1f}, {W:.1f} {top_h:.1f}
               L {W:.1f} 0 Z"
            fill="url(#silkWaveMain)" opacity="0.85"/>
      <path d="M {W - top_w * 0.72:.1f} 0
               C {W - top_w * 0.30:.1f} {top_h * 0.34:.1f}, {W - top_w * 0.08:.1f} {top_h * 0.66:.1f}, {W:.1f} {top_h * 0.84:.1f}"
            fill="none" stroke="#FFF9E6" stroke-width="{max(1.6, W * 0.002):.1f}" opacity="0.72"/>
      <path d="M 0 {y_base - ribbon_h * 0.82:.1f}
               C {W * 0.26:.1f} {y_base - ribbon_h * 1.02:.1f}, {W * 0.56:.1f} {y_base - ribbon_h * 0.12:.1f}, {W:.1f} {y_base - ribbon_h * 0.24:.1f}
               L {W:.1f} {y_base:.1f} L 0 {y_base:.1f} Z"
            fill="url(#silkWaveMain)" opacity="0.78"/>
      <path d="M 0 {y_base - ribbon_h * 0.46:.1f}
               C {W * 0.24:.1f} {y_base - ribbon_h * 0.64:.1f}, {W * 0.48:.1f} {y_base - ribbon_h * 0.08:.1f}, {W * 0.78:.1f} {y_base:.1f}
               L 0 {y_base:.1f} Z"
            fill="url(#silkWaveDeep)" opacity="0.64"/>
      <path d="M 0 {y_base - ribbon_h * 0.82:.1f}
               C {W * 0.26:.1f} {y_base - ribbon_h * 1.02:.1f}, {W * 0.56:.1f} {y_base - ribbon_h * 0.12:.1f}, {W:.1f} {y_base - ribbon_h * 0.24:.1f}"
            fill="none" stroke="url(#goldSheenH)" stroke-width="{max(2.0, W * 0.0022):.1f}" opacity="0.9"/>
    </g>"""


def build_frame_svg(theme: str, layout_key: str, logo_uri: str, paper_uri: str):
    cfg = LAYOUTS[layout_key]
    W, H = cfg["w"], cfg["h"]
    slots = cfg["slots"]
    is_noir = theme == "midnight-noir"
    is_navy = theme == "midnight-navy"
    is_dark = is_noir or is_navy
    is_strip = layout_key == "strip"
    is_group = layout_key == "group"
    u = min(W, H) / 1080.0

    cutout_path = build_cutout_compound_path(W, H, slots)

    if is_dark:
        if is_navy:
            bg_top, bg_mid, bg_bot = "#10213D", "#0A172D", "#060F1F"
        else:
            bg_top, bg_mid, bg_bot = "#141517", "#0C0D0F", "#090A0C"
        header_txt = "#F6ECD7"
        sub_txt = "#F4E8D0"
        gold_accent = "#E4C275"
        divider_col = "rgba(230, 198, 122, 0.58)"
        bezel_shadow = "#02060F" if is_navy else "#000000"
        bezel_shadow_op = "0.52"
        title_grad = (
            '<linearGradient id="goldTitle" x1="0" y1="0" x2="0" y2="1">'
            '<stop offset="0%" stop-color="#FFF5D8"/>'
            '<stop offset="42%" stop-color="#E7C577"/>'
            '<stop offset="78%" stop-color="#C99D4A"/>'
            '<stop offset="100%" stop-color="#F2D796"/>'
            "</linearGradient>"
        )
        icon_stroke = "#E6C474"
        meta_pipe = "#C9A65B"
    else:
        bg_top, bg_mid, bg_bot = "#FBF6EE", "#F5EBDC", "#EEE0C9"
        header_txt = "#3E2C17"
        sub_txt = "#42301A"
        gold_accent = "#9E7632"
        divider_col = "rgba(166, 126, 56, 0.52)"
        bezel_shadow = "#705632"
        bezel_shadow_op = "0.24"
        title_grad = (
            '<linearGradient id="goldTitle" x1="0" y1="0" x2="0" y2="1">'
            '<stop offset="0%" stop-color="#9A722C"/>'
            '<stop offset="45%" stop-color="#6B4A1B"/>'
            '<stop offset="100%" stop-color="#B08437"/>'
            "</linearGradient>"
        )
        icon_stroke = "#9C7430"
        meta_pipe = "#B08942"

    defs = f"""
  <defs>
    <clipPath id="apertureCutoutClip" clip-rule="evenodd">
      <path d="{cutout_path}" clip-rule="evenodd"/>
    </clipPath>

    <linearGradient id="bgGrad" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0%" stop-color="{bg_top}"/>
      <stop offset="52%" stop-color="{bg_mid}"/>
      <stop offset="100%" stop-color="{bg_bot}"/>
    </linearGradient>

    <radialGradient id="warmGlowTop" cx="50%" cy="10%" r="48%">
      <stop offset="0%" stop-color="{'#2A4A7F' if is_navy else ('#D9BD8C' if is_noir else '#FFFDF8')}" stop-opacity="{0.26 if is_navy else (0.11 if is_noir else 0.55)}"/>
      <stop offset="100%" stop-color="{bg_mid}" stop-opacity="0"/>
    </radialGradient>

    <radialGradient id="warmGlowBot" cx="50%" cy="88%" r="45%">
      <stop offset="0%" stop-color="{'#D9BD8C' if is_dark else '#E5C68A'}" stop-opacity="{0.13 if is_dark else 0.18}"/>
      <stop offset="100%" stop-color="{bg_bot}" stop-opacity="0"/>
    </radialGradient>

    <radialGradient id="hibiscusPetal" cx="50%" cy="82%" r="72%">
      <stop offset="0%" stop-color="#F1D59B"/>
      <stop offset="42%" stop-color="#FDF5E6"/>
      <stop offset="100%" stop-color="#FFFDF8"/>
    </radialGradient>

    {title_grad}

    <linearGradient id="goldBezel" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#C69C4E"/>
      <stop offset="22%" stop-color="#FFF2CC"/>
      <stop offset="46%" stop-color="#D7AF60"/>
      <stop offset="72%" stop-color="#9B7532"/>
      <stop offset="90%" stop-color="#F7E1A8"/>
      <stop offset="100%" stop-color="#B88D40"/>
    </linearGradient>

    <linearGradient id="goldBezelInner" x1="1" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFF6DA"/>
      <stop offset="50%" stop-color="#B4893D"/>
      <stop offset="100%" stop-color="#F5DFAA"/>
    </linearGradient>

    <linearGradient id="goldSheenH" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#B0873B" stop-opacity="0.35"/>
      <stop offset="30%" stop-color="#F8E4B0" stop-opacity="0.95"/>
      <stop offset="65%" stop-color="#D5AC5C" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#FFF2CD" stop-opacity="0.85"/>
    </linearGradient>

    <linearGradient id="silkWaveMain" x1="0" y1="0" x2="1" y2="0.4">
      <stop offset="0%" stop-color="#8B6528"/>
      <stop offset="34%" stop-color="#E2BF72"/>
      <stop offset="62%" stop-color="#F7E4B2"/>
      <stop offset="86%" stop-color="#C19546"/>
      <stop offset="100%" stop-color="#7D5A22"/>
    </linearGradient>

    <linearGradient id="silkWaveDeep" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#6B4D1D"/>
      <stop offset="45%" stop-color="#C99E4E"/>
      <stop offset="78%" stop-color="#ECCD85"/>
      <stop offset="100%" stop-color="#8A6428"/>
    </linearGradient>

    <linearGradient id="ruleFadeL" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="{gold_accent}" stop-opacity="0"/>
      <stop offset="100%" stop-color="{gold_accent}" stop-opacity="0.88"/>
    </linearGradient>
    <linearGradient id="ruleFadeR" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="{gold_accent}" stop-opacity="0.88"/>
      <stop offset="100%" stop-color="{gold_accent}" stop-opacity="0"/>
    </linearGradient>
  </defs>"""

    paper_overlay = ""
    if not is_dark:
        paper_overlay = (
            f'<image href="{paper_uri}" x="0" y="0" width="{W}" height="{H}" '
            f'preserveAspectRatio="xMidYMid slice" opacity="0.42"/>'
        )
        paper_overlay += f"""
      <path d="M 0 {H * 0.22:.1f} Q {W * 0.45:.1f} {H * 0.16:.1f}, {W:.1f} {H * 0.28:.1f}" fill="none" stroke="#FFFFFF" stroke-width="{6 * u:.1f}" opacity="0.34"/>
      <path d="M 0 {H * 0.80:.1f} Q {W * 0.50:.1f} {H * 0.72:.1f}, {W:.1f} {H * 0.83:.1f}" fill="none" stroke="#FFFFFF" stroke-width="{7 * u:.1f}" opacity="0.38"/>"""

    if is_noir:
        if is_strip:
            motifs = (
                svg_batik_lattice_cluster(W - 42, 48, 225, cols=6, rows=6, cell=48, opacity=0.42)
                + svg_batik_lattice_cluster(18, H * 0.46, 170, cols=4, rows=7, cell=46, opacity=0.34)
                + svg_batik_lattice_cluster(42, H - 115, 240, cols=6, rows=6, cell=48, opacity=0.40)
            )
        elif is_group:
            motifs = (
                svg_batik_lattice_cluster(W - 55, 50, 260, cols=7, rows=5, cell=52, opacity=0.38)
                + svg_batik_lattice_cluster(55, H - 65, 260, cols=7, rows=5, cell=52, opacity=0.36)
            )
        else:
            motifs = (
                svg_batik_lattice_cluster(W - 52, 48, 250, cols=6, rows=6, cell=50, opacity=0.40)
                + svg_batik_lattice_cluster(52, H - 85, 250, cols=6, rows=6, cell=50, opacity=0.38)
            )
    elif is_navy:
        # Echoing sample.jpg right: delicate golden Bunga Raya line-art at top-right & bottom-left + faint geometric watermark
        if is_strip:
            motifs = (
                svg_batik_lattice_cluster(W * 0.5, H - 280, 320, cols=7, rows=5, cell=64, stroke="#4A6FA5", opacity=0.14)
                + svg_hibiscus_lineart(W - 46, 62, scale=1.08, rotate_deg=-152, opacity=0.78)
                + svg_hibiscus_lineart(W - 148, 30, scale=0.46, rotate_deg=-110, opacity=0.62)
                + svg_hibiscus_lineart(54, H - 120, scale=1.02, rotate_deg=28, opacity=0.68)
            )
        elif is_group:
            motifs = (
                svg_hibiscus_lineart(W - 62, 54, scale=0.98, rotate_deg=-154, opacity=0.78)
                + svg_hibiscus_lineart(W - 168, 28, scale=0.44, rotate_deg=-112, opacity=0.62)
                + svg_hibiscus_lineart(64, H - 72, scale=1.02, rotate_deg=24, opacity=0.68)
            )
        else:
            motifs = (
                svg_hibiscus_lineart(W - 56, 60, scale=1.10, rotate_deg=-152, opacity=0.78)
                + svg_hibiscus_lineart(W - 164, 30, scale=0.48, rotate_deg=-108, opacity=0.62)
                + svg_hibiscus_lineart(58, H - 90, scale=1.05, rotate_deg=26, opacity=0.68)
            )
    else:
        if is_strip:
            motifs = (
                svg_hibiscus_flower(46, 58, scale=1.05, rotate_deg=18)
                + svg_hibiscus_flower(W - 20, H * 0.56, scale=0.68, rotate_deg=-65, petal_opacity=0.62)
                + svg_hibiscus_flower(W - 64, H - 108, scale=1.18, rotate_deg=-148)
                + svg_hibiscus_flower(W - 144, H - 48, scale=0.52, rotate_deg=-96, petal_opacity=0.72)
            )
        elif is_group:
            motifs = (
                svg_hibiscus_flower(58, 56, scale=0.95, rotate_deg=22)
                + svg_hibiscus_flower(W - 76, H - 72, scale=1.08, rotate_deg=-152)
                + svg_hibiscus_flower(W - 178, H - 36, scale=0.48, rotate_deg=-102, petal_opacity=0.72)
            )
        else:
            motifs = (
                svg_hibiscus_flower(54, 58, scale=1.08, rotate_deg=20)
                + svg_hibiscus_flower(W - 68, H - 86, scale=1.16, rotate_deg=-148)
                + svg_hibiscus_flower(W - 166, H - 42, scale=0.52, rotate_deg=-98, petal_opacity=0.72)
            )

    layer_bg = f"""
  <g id="01_Background_And_Motifs" clip-path="url(#apertureCutoutClip)">
    <rect x="0" y="0" width="{W}" height="{H}" fill="url(#bgGrad)"/>
    {paper_overlay}
    <rect x="0" y="0" width="{W}" height="{H}" fill="url(#warmGlowTop)"/>
    <rect x="0" y="0" width="{W}" height="{H}" fill="url(#warmGlowBot)"/>
    {motifs}
    {svg_silk_ribbons(W, H, theme, layout_key)}
  </g>"""

    outer_pad = max(10, round(12 * u))
    outer_r = max(16, round(22 * u))
    bezel_parts = [
        f'  <g id="02_Gold_Bezels">',
        f'    <rect x="{outer_pad}" y="{outer_pad}" width="{W - outer_pad * 2}" height="{H - outer_pad * 2}" '
        f'rx="{outer_r}" ry="{outer_r}" fill="none" stroke="url(#goldBezel)" stroke-width="{max(2.0, 2.8 * u):.1f}" opacity="0.88"/>',
    ]

    for s in slots:
        sx, sy, sw, sh, sr = s["x"], s["y"], s["w"], s["h"], s["r"]
        bw = max(5.0, 7.5 * u) if not is_strip else 6.5
        bezel_parts.append(
            f'    <rect x="{sx - 2:.1f}" y="{sy + 3:.1f}" width="{sw + 4:.1f}" height="{sh + 4:.1f}" '
            f'rx="{sr + 2:.1f}" ry="{sr + 2:.1f}" fill="none" stroke="{bezel_shadow}" stroke-width="{bw + 4:.1f}" opacity="{bezel_shadow_op}"/>'
        )
        bezel_parts.append(
            f'    <rect x="{sx - bw * 0.45:.1f}" y="{sy - bw * 0.45:.1f}" width="{sw + bw * 0.9:.1f}" height="{sh + bw * 0.9:.1f}" '
            f'rx="{sr + bw * 0.45:.1f}" ry="{sr + bw * 0.45:.1f}" fill="none" stroke="url(#goldBezel)" stroke-width="{bw:.1f}"/>'
        )
        bezel_parts.append(
            f'    <rect x="{sx:.1f}" y="{sy:.1f}" width="{sw:.1f}" height="{sh:.1f}" '
            f'rx="{sr:.1f}" ry="{sr:.1f}" fill="none" stroke="url(#goldBezelInner)" stroke-width="{max(1.2, 1.8 * u):.1f}" opacity="0.9"/>'
        )
    bezel_parts.append("  </g>")
    layer_bezels = "\n".join(bezel_parts)

    # ---- Layer 3: Official SKSJ School Crest Header ----
    # Portrait & 3-Shot Strip: 3 lines (SEKOLAH / KEBANGSAAN / SUBANG JAYA)
    # Landscape / Group:       2 lines (SEKOLAH KEBANGSAAN / SUBANG JAYA)
    first_y = slots[0]["y"]
    if is_strip:
        logo_h = 138.0
        logo_w = logo_h * 0.8555
        hdr_cy = first_y * 0.50
        lockup_w = logo_w + 46 + 260
        start_x = (W - lockup_w) / 2.0
        div_x = start_x + logo_w + 22
        txt_x = div_x + 24
        layer_header = f"""
  <g id="03_Official_SKSJ_Header">
    <image href="{logo_uri}" x="{start_x:.1f}" y="{hdr_cy - logo_h / 2:.1f}" width="{logo_w:.1f}" height="{logo_h:.1f}"/>
    <line x1="{div_x:.1f}" y1="{hdr_cy - 54:.1f}" x2="{div_x:.1f}" y2="{hdr_cy + 54:.1f}" stroke="{divider_col}" stroke-width="2.0"/>
    <text x="{txt_x:.1f}" y="{hdr_cy - 27:.1f}" font-family="{SERIF}" font-weight="600" font-size="30" fill="{header_txt}" letter-spacing="2.4">SEKOLAH</text>
    <text x="{txt_x:.1f}" y="{hdr_cy + 10:.1f}" font-family="{SERIF}" font-weight="600" font-size="30" fill="{header_txt}" letter-spacing="2.4">KEBANGSAAN</text>
    <text x="{txt_x:.1f}" y="{hdr_cy + 47:.1f}" font-family="{SERIF}" font-weight="600" font-size="30" fill="{header_txt}" letter-spacing="2.4">SUBANG JAYA</text>
  </g>"""
    elif is_group:
        logo_h = 98.0
        logo_w = logo_h * 0.8555
        hdr_cy = first_y * 0.52
        lockup_w = logo_w + 48 + 440
        start_x = (W - lockup_w) / 2.0
        div_x = start_x + logo_w + 24
        txt_x = div_x + 24
        layer_header = f"""
  <g id="03_Official_SKSJ_Header">
    <image href="{logo_uri}" x="{start_x:.1f}" y="{hdr_cy - logo_h / 2:.1f}" width="{logo_w:.1f}" height="{logo_h:.1f}"/>
    <line x1="{div_x:.1f}" y1="{hdr_cy - 38:.1f}" x2="{div_x:.1f}" y2="{hdr_cy + 38:.1f}" stroke="{divider_col}" stroke-width="2.0"/>
    <text x="{txt_x:.1f}" y="{hdr_cy - 8:.1f}" font-family="{SERIF}" font-weight="600" font-size="31" fill="{header_txt}" letter-spacing="2.8">SEKOLAH KEBANGSAAN</text>
    <text x="{txt_x:.1f}" y="{hdr_cy + 30:.1f}" font-family="{SERIF}" font-weight="600" font-size="31" fill="{header_txt}" letter-spacing="2.8">SUBANG JAYA</text>
  </g>"""
    else:
        logo_h = 116.0
        logo_w = logo_h * 0.8555
        hdr_cy = first_y * 0.52
        lockup_w = logo_w + 46 + 240
        start_x = (W - lockup_w) / 2.0
        div_x = start_x + logo_w + 23
        txt_x = div_x + 23
        layer_header = f"""
  <g id="03_Official_SKSJ_Header">
    <image href="{logo_uri}" x="{start_x:.1f}" y="{hdr_cy - logo_h / 2:.1f}" width="{logo_w:.1f}" height="{logo_h:.1f}"/>
    <line x1="{div_x:.1f}" y1="{hdr_cy - 48:.1f}" x2="{div_x:.1f}" y2="{hdr_cy + 48:.1f}" stroke="{divider_col}" stroke-width="2.0"/>
    <text x="{txt_x:.1f}" y="{hdr_cy - 24:.1f}" font-family="{SERIF}" font-weight="600" font-size="27" fill="{header_txt}" letter-spacing="2.4">SEKOLAH</text>
    <text x="{txt_x:.1f}" y="{hdr_cy + 9:.1f}" font-family="{SERIF}" font-weight="600" font-size="27" fill="{header_txt}" letter-spacing="2.4">KEBANGSAAN</text>
    <text x="{txt_x:.1f}" y="{hdr_cy + 42:.1f}" font-family="{SERIF}" font-weight="600" font-size="27" fill="{header_txt}" letter-spacing="2.4">SUBANG JAYA</text>
  </g>"""

    # ---- Layer 4: Grand Editorial Gala Footer (Exact Symmetrical Pipe Spacing & Clean Ribbon Clearance) ----
    last_slot = slots[-1]
    foot_top = last_slot["y"] + last_slot["h"]
    foot_h = H - foot_top
    cx = W / 2.0

    if is_strip:
        y_annual = foot_top + foot_h * 0.20
        y_dinner = foot_top + foot_h * 0.33
        y_sksj = foot_top + foot_h * 0.43
        y_rule = foot_top + foot_h * 0.51
        y_meta = foot_top + foot_h * 0.62

        # Anchor pipe cleanly near center-right (cx + 12) so date (left) & venue (right) stay optically balanced!
        pipe_x = cx + 12
        meta_size = 24.0
        icon_sz = 22.0
        date_end_x = pipe_x - 20
        cal_x = date_end_x - 236
        pin_x = pipe_x + 20
        venue_x = pin_x + 29

        layer_footer = f"""
  <g id="04_Annual_Dinner_Footer">
    <text x="{cx:.1f}" y="{y_annual:.1f}" text-anchor="middle" font-family="{SERIF}" font-weight="600" font-size="40" fill="url(#goldTitle)" letter-spacing="7.0">ANNUAL</text>
    <text x="{cx:.1f}" y="{y_dinner:.1f}" text-anchor="middle" font-family="{SERIF}" font-weight="700" font-size="68" fill="url(#goldTitle)" letter-spacing="5.0">DINNER</text>
    {svg_laurel_wreath(cx - 198, y_dinner - 22, scale=1.25, flip_x=False)}
    {svg_laurel_wreath(cx + 198, y_dinner - 22, scale=1.25, flip_x=True)}
    <text x="{cx:.1f}" y="{y_sksj:.1f}" text-anchor="middle" font-family="{SERIF}" font-weight="600" font-size="31" fill="{sub_txt}" letter-spacing="9.5">SKSJ 2026</text>

    {svg_tapered_diamond_rule(cx, y_rule, 240, 6.2, gold_accent)}

    {svg_calendar_icon(cal_x, y_meta - 18.5, size=icon_sz, stroke=icon_stroke)}
    <text x="{date_end_x:.1f}" y="{y_meta:.1f}" text-anchor="end" font-family="{SANS}" font-weight="500" font-size="{meta_size}" fill="{sub_txt}">29 November 2026</text>
    <line x1="{pipe_x:.1f}" y1="{y_meta - 18:.1f}" x2="{pipe_x:.1f}" y2="{y_meta + 4:.1f}" stroke="{meta_pipe}" stroke-width="1.6" opacity="0.8"/>
    {svg_pin_icon(pin_x, y_meta - 18.5, size=icon_sz, stroke=icon_stroke)}
    <text x="{venue_x:.1f}" y="{y_meta:.1f}" text-anchor="start" font-family="{SANS}" font-weight="500" font-size="{meta_size}" fill="{sub_txt}">Nipah @ EQ Plaza</text>
  </g>"""
    elif is_group:
        # Landscape 1800 x 1200 (foot_h = 270px; ribbon max height ~62px -> clean air down to y = 1130!)
        y_title = foot_top + foot_h * 0.28
        y_sksj = foot_top + foot_h * 0.455
        y_rule = foot_top + foot_h * 0.56
        y_meta = foot_top + foot_h * 0.695

        pipe_x = cx + 12
        meta_size = 22.0
        icon_sz = 20.5
        date_end_x = pipe_x - 20
        cal_x = date_end_x - 218
        pin_x = pipe_x + 20
        venue_x = pin_x + 27

        layer_footer = f"""
  <g id="04_Annual_Dinner_Footer">
    <text x="{cx:.1f}" y="{y_title:.1f}" text-anchor="middle" font-family="{SERIF}" font-weight="700" font-size="54" fill="url(#goldTitle)" letter-spacing="6.5">ANNUAL DINNER</text>
    {svg_laurel_wreath(cx - 322, y_title - 18, scale=0.92, flip_x=False)}
    {svg_laurel_wreath(cx + 322, y_title - 18, scale=0.92, flip_x=True)}
    <text x="{cx:.1f}" y="{y_sksj:.1f}" text-anchor="middle" font-family="{SERIF}" font-weight="600" font-size="27" fill="{sub_txt}" letter-spacing="10.0">SKSJ 2026</text>

    {svg_tapered_diamond_rule(cx, y_rule, 310, 5.4, gold_accent)}

    {svg_calendar_icon(cal_x, y_meta - 17, size=icon_sz, stroke=icon_stroke)}
    <text x="{date_end_x:.1f}" y="{y_meta:.1f}" text-anchor="end" font-family="{SANS}" font-weight="500" font-size="{meta_size}" fill="{sub_txt}">29 November 2026</text>
    <line x1="{pipe_x:.1f}" y1="{y_meta - 16:.1f}" x2="{pipe_x:.1f}" y2="{y_meta + 4:.1f}" stroke="{meta_pipe}" stroke-width="1.5" opacity="0.8"/>
    {svg_pin_icon(pin_x, y_meta - 17, size=icon_sz, stroke=icon_stroke)}
    <text x="{venue_x:.1f}" y="{y_meta:.1f}" text-anchor="start" font-family="{SANS}" font-weight="500" font-size="{meta_size}" fill="{sub_txt}">Nipah @ EQ Plaza</text>
  </g>"""
    else:
        # Portrait 1080 x 1350 (foot_h = 360px; ribbon max height ~75px -> clean air down to y = 1265!)
        y_annual = foot_top + foot_h * 0.19
        y_dinner = foot_top + foot_h * 0.365
        y_sksj = foot_top + foot_h * 0.495
        y_rule = foot_top + foot_h * 0.595
        y_meta = foot_top + foot_h * 0.72

        pipe_x = cx + 12
        meta_size = 24.0
        icon_sz = 22.0
        date_end_x = pipe_x - 20
        cal_x = date_end_x - 236
        pin_x = pipe_x + 20
        venue_x = pin_x + 29

        layer_footer = f"""
  <g id="04_Annual_Dinner_Footer">
    <text x="{cx:.1f}" y="{y_annual:.1f}" text-anchor="middle" font-family="{SERIF}" font-weight="600" font-size="36" fill="url(#goldTitle)" letter-spacing="7.5">ANNUAL</text>
    <text x="{cx:.1f}" y="{y_dinner:.1f}" text-anchor="middle" font-family="{SERIF}" font-weight="700" font-size="64" fill="url(#goldTitle)" letter-spacing="5.5">DINNER</text>
    {svg_laurel_wreath(cx - 192, y_dinner - 21, scale=1.15, flip_x=False)}
    {svg_laurel_wreath(cx + 192, y_dinner - 21, scale=1.15, flip_x=True)}
    <text x="{cx:.1f}" y="{y_sksj:.1f}" text-anchor="middle" font-family="{SERIF}" font-weight="600" font-size="30" fill="{sub_txt}" letter-spacing="10.0">SKSJ 2026</text>

    {svg_tapered_diamond_rule(cx, y_rule, 260, 5.8, gold_accent)}

    {svg_calendar_icon(cal_x, y_meta - 18.5, size=icon_sz, stroke=icon_stroke)}
    <text x="{date_end_x:.1f}" y="{y_meta:.1f}" text-anchor="end" font-family="{SANS}" font-weight="500" font-size="{meta_size}" fill="{sub_txt}">29 November 2026</text>
    <line x1="{pipe_x:.1f}" y1="{y_meta - 18:.1f}" x2="{pipe_x:.1f}" y2="{y_meta + 4:.1f}" stroke="{meta_pipe}" stroke-width="1.6" opacity="0.8"/>
    {svg_pin_icon(pin_x, y_meta - 18.5, size=icon_sz, stroke=icon_stroke)}
    <text x="{venue_x:.1f}" y="{y_meta:.1f}" text-anchor="start" font-family="{SANS}" font-weight="500" font-size="{meta_size}" fill="{sub_txt}">Nipah @ EQ Plaza</text>
  </g>"""

    return f"""<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
{defs}
{layer_bg}
{layer_bezels}
{layer_header}
{layer_footer}
</svg>
"""


def enforce_exact_rounded_aperture_transparency(png_path: Path, slots):
    im = Image.open(png_path).convert("RGBA")
    W, H = im.size
    arr = np.array(im, dtype=np.uint8)

    ss = 2
    mask_img = Image.new("L", (W * ss, H * ss), 255)
    draw = ImageDraw.Draw(mask_img)
    for s in slots:
        x0 = (s["x"] + 1) * ss
        y0 = (s["y"] + 1) * ss
        x1 = (s["x"] + s["w"] - 1) * ss
        y1 = (s["y"] + s["h"] - 1) * ss
        rad = max(2, (s["r"] - 1) * ss)
        draw.rounded_rectangle([x0, y0, x1, y1], radius=rad, fill=0)

    mask_aa = np.array(mask_img.resize((W, H), Image.Resampling.LANCZOS), dtype=np.float32) / 255.0
    arr[:, :, 3] = np.clip(arr[:, :, 3].astype(np.float32) * mask_aa, 0, 255).astype(np.uint8)

    for i, s in enumerate(slots):
        pad = s["r"] + 4
        crop_a = arr[s["y"] + pad : s["y"] + s["h"] - pad, s["x"] + pad : s["x"] + s["w"] - pad, 3]
        max_a = int(crop_a.max())
        assert max_a == 0, f"Aperture {i} in {png_path.name} not transparent! max_alpha={max_a}"

    return Image.fromarray(arr, "RGBA")


def build_qa_composite(frame_rgba: Image.Image, slots, out_jpg: Path):
    W, H = frame_rgba.size
    canvas = Image.new("RGBA", (W, H), (14, 14, 14, 255))
    portrait = Image.open(SAMPLE_PORTRAIT).convert("RGBA")
    pw, ph = portrait.size

    for s in slots:
        sx, sy, sw, sh = s["x"], s["y"], s["w"], s["h"]
        scale = max(sw / pw, sh / ph)
        nw, nh = int(round(pw * scale)), int(round(ph * scale))
        resized = portrait.resize((nw, nh), Image.Resampling.LANCZOS)
        left = (nw - sw) // 2
        top = (nh - sh) // 2
        cropped = resized.crop((left, top, left + sw, top + sh))
        canvas.paste(cropped, (sx, sy))

    composed = Image.alpha_composite(canvas, frame_rgba).convert("RGB")
    composed.save(out_jpg, "JPEG", quality=92)


def main():
    assert os.path.exists(VC_CLI), f"ArtCraft VectorCraft CLI not found at {VC_CLI}"
    logo_uri = img_to_data_uri(LOGO_PATH, fmt="PNG")
    paper_uri = img_to_data_uri(PAPER_PATH, fmt="JPEG", quality=90)

    for theme in ("midnight-noir", "timeless-ivory", "midnight-navy"):
        for lk in ("portrait", "group", "strip"):
            base_name = f"{theme}-{lk}"
            svg_path = ARTCRAFT_DIR / f"{base_name}.svg"
            vc_path = ARTCRAFT_DIR / f"{base_name}.vectorcraft"
            tmp_png = ARTCRAFT_DIR / f"{base_name}.tmp.png"
            out_webp = FRAMES_OUT_DIR / f"{base_name}.webp"
            qa_jpg = QA_PREVIEW_DIR / f"qa-{base_name}.jpg"

            svg_path.write_text(build_frame_svg(theme, lk, logo_uri, paper_uri), encoding="utf-8")

            r1 = subprocess.run([VC_CLI, "convert", str(svg_path), str(vc_path)], capture_output=True, text=True)
            if r1.returncode != 0:
                raise RuntimeError(f"VectorCraft SVG->VC failed for {base_name}:\n{r1.stderr}")

            r2 = subprocess.run(
                [VC_CLI, "convert", str(vc_path), str(tmp_png), "--scale", "1"], capture_output=True, text=True
            )
            if r2.returncode != 0:
                raise RuntimeError(f"VectorCraft VC->PNG failed for {base_name}:\n{r2.stderr}")

            frame_rgba = enforce_exact_rounded_aperture_transparency(tmp_png, LAYOUTS[lk]["slots"])
            frame_rgba.save(out_webp, "WEBP", quality=90, method=6)
            tmp_png.unlink(missing_ok=True)

            build_qa_composite(frame_rgba, LAYOUTS[lk]["slots"], qa_jpg)
            print(f"[OK] {base_name}: {out_webp.stat().st_size / 1024:.1f} KB (alpha=0 verified)")

    print("All 9 ArtCraft VectorCraft masters rebuilt & verified.")


if __name__ == "__main__":
    main()
