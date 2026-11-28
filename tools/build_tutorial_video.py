"""
SKSJ Annual Dinner 2026 — 30-Second Vertical Tutorial Video Builder (1080x1920, 30 fps)
Designed specifically for SK Subang Jaya teachers (senior-friendly, WhatsApp-ready MP4).

Uses real production UI screenshots captured via Playwright (`tools/tutorial-assets/`),
pixel-exact button coordinates (`buttons.json`), ArtCraft keepsakes, official SKSJ crest,
official scannable QR code, smooth animated golden tap ripples, and a warm synthesized
gala piano soundtrack + subtle UI chimes, encoded via ffmpeg (H.264 yuv420p + AAC).
"""
import json
import math
import os
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
ASSETS_DIR = ROOT / "tools" / "tutorial-assets"
QA_FRAMES_DIR = ASSETS_DIR / "qa-frames"
PROMO_DIR = ROOT / "promo"
PUBLIC_ASSETS = ROOT / "public" / "assets"

OUT_VIDEO = PROMO_DIR / "sksj-2026-tutorial-30s.mp4"
OUT_AUDIO = ASSETS_DIR / "tutorial-audio.wav"

W, H = 1080, 1920
FPS = 30
DURATION = 30.0
TOTAL_FRAMES = int(round(DURATION * FPS))  # Exact 900 frames = 30.00s

# Brand Palette
C_BG = (11, 11, 13)
C_GOLD = (216, 184, 132)
C_GOLD_BRIGHT = (240, 214, 166)
C_GOLD_SOFT = (186, 154, 106)
C_CREAM = (247, 241, 232)
C_SAND = (206, 195, 178)
C_DARK_CARD = (20, 19, 22)
C_EMERALD = (122, 206, 146)

# Phone Screen Placement (Exact 390:844 aspect ratio -> 600 x 1298)
SCR_W, SCR_H = 600, 1298
SCR_X = (W - SCR_W) // 2  # 240
SCR_Y = 456
SCR_RADIUS = 42

# Windows Fonts
FONTS_DIR = Path(r"C:\Windows\Fonts")


def load_font(filename: str, size: int) -> ImageFont.FreeTypeFont:
    p = FONTS_DIR / filename
    if not p.exists():
        p = FONTS_DIR / "arial.ttf"
    return ImageFont.truetype(str(p), size)


F_SERIF_XL = load_font("pala.ttf", 84)
F_SERIF_XL_I = load_font("palai.ttf", 86)
F_SERIF_LG_I = load_font("palai.ttf", 44)
F_SERIF_MD_I = load_font("palai.ttf", 38)
F_SERIF_SM = load_font("pala.ttf", 30)

F_SANS_HERO = load_font("segoeuib.ttf", 50)
F_SANS_SUB = load_font("segoeui.ttf", 29)
F_SANS_BADGE = load_font("segoeuib.ttf", 26)
F_SANS_PILL = load_font("segoeuib.ttf", 28)
F_SANS_NOTE = load_font("segoeui.ttf", 26)
F_SANS_MICRO = load_font("segoeuib.ttf", 23)
F_SANS_OUTRO_TITLE = load_font("segoeuib.ttf", 38)
F_SANS_OUTRO_SUB = load_font("segoeui.ttf", 28)


# =============================================================================
# Easing & Math Helpers
# =============================================================================
def clamp01(x: float) -> float:
    return 0.0 if x < 0.0 else (1.0 if x > 1.0 else x)


def ease_out_cubic(x: float) -> float:
    x = clamp01(x)
    return 1.0 - (1.0 - x) ** 3


def ease_in_out_cubic(x: float) -> float:
    x = clamp01(x)
    return 4 * x * x * x if x < 0.5 else 1 - ((-2 * x + 2) ** 3) / 2


def ease_out_back(x: float) -> float:
    x = clamp01(x)
    c1 = 1.4
    c3 = c1 + 1.0
    return 1 + c3 * ((x - 1) ** 3) + c1 * ((x - 1) ** 2)


def smoothstep(edge0: float, edge1: float, x: float) -> float:
    if edge1 == edge0:
        return 1.0 if x >= edge1 else 0.0
    t = clamp01((x - edge0) / (edge1 - edge0))
    return t * t * (3.0 - 2.0 * t)


# =============================================================================
# Audio Synthesis — Warm Gala Felt Piano + Lush Pad + Tactile Soft UI SFX
# =============================================================================
def generate_audio(wav_path: Path):
    sr = 44100
    n_samples = int(round(DURATION * sr))
    left = np.zeros(n_samples, dtype=np.float64)
    right = np.zeros(n_samples, dtype=np.float64)

    def midi_to_hz(m: float) -> float:
        return 440.0 * (2.0 ** ((m - 69.0) / 12.0))

    def add_piano_note(start_s: float, dur_s: float, midi: float, amp: float, pan: float = 0.0):
        i0 = int(start_s * sr)
        length = int(min(dur_s + 1.4, DURATION - start_s) * sr)
        if i0 >= n_samples or length <= 10:
            return
        i1 = min(n_samples, i0 + length)
        t = np.arange(i1 - i0, dtype=np.float64) / sr
        f = midi_to_hz(midi)

        # Warm felt-piano harmonic blend (smooth attack, rich fundamental, soft overtones)
        env = (1.0 - np.exp(-t / 0.016)) * np.exp(-t / (dur_s * 0.62 + 0.35))
        # Slight natural piano hammer warmth
        sig = (
            1.00 * np.sin(2 * np.pi * f * t)
            + 0.28 * np.sin(2 * np.pi * (2.0 * f) * t) * np.exp(-t / 0.55)
            + 0.08 * np.sin(2 * np.pi * (3.0 * f) * t) * np.exp(-t / 0.25)
            + 0.025 * np.sin(2 * np.pi * (4.0 * f) * t) * np.exp(-t / 0.14)
        ) * env * amp

        g_l = math.sqrt(0.5 * (1.0 - pan))
        g_r = math.sqrt(0.5 * (1.0 + pan))
        left[i0:i1] += sig * g_l
        right[i0:i1] += sig * g_r

    def add_pad_chord(start_s: float, dur_s: float, midis: list[float], amp: float):
        i0 = int(start_s * sr)
        length = int(min(dur_s + 1.0, DURATION - start_s) * sr)
        if i0 >= n_samples or length <= 10:
            return
        i1 = min(n_samples, i0 + length)
        t = np.arange(i1 - i0, dtype=np.float64) / sr

        attack = np.minimum(1.0, t / 0.75)
        release = np.clip((dur_s + 0.9 - t) / 1.1, 0.0, 1.0)
        env = (attack ** 1.5) * (release ** 1.6) * amp

        for idx, m in enumerate(midis):
            f = midi_to_hz(m)
            # Subtle warm stereo detune for silky ballroom string-pad warmth
            sig_l = (np.sin(2 * np.pi * (f * 0.9992) * t) + 0.16 * np.sin(2 * np.pi * (2 * f) * t)) * env
            sig_r = (np.sin(2 * np.pi * (f * 1.0008) * t) + 0.16 * np.sin(2 * np.pi * (2 * f) * t)) * env
            left[i0:i1] += sig_l / len(midis)
            right[i0:i1] += sig_r / len(midis)

    # Warm Gala Chord Progression at ~80 BPM (each chord = 3.0s, 10 chords = 30.0s!)
    # Progression: Cmaj9 -> Am9 -> Fmaj9 -> G6/9 -> Cmaj9 -> Em7 -> Fmaj9 -> Dm9 -> G13 -> Cmaj9 (resolve)
    chords = [
        (0.0, 3.0, [48, 55, 59, 62, 64], [64, 67, 71, 74]),   # Cmaj9
        (3.0, 3.0, [45, 52, 55, 59, 60], [60, 64, 67, 71]),   # Am9
        (6.0, 3.0, [41, 48, 52, 55, 57], [60, 64, 67, 69]),   # Fmaj9
        (9.0, 3.0, [43, 50, 55, 57, 59], [62, 64, 67, 71]),   # G6/9
        (12.0, 3.0, [48, 55, 59, 62, 64], [64, 67, 71, 76]),  # Cmaj9
        (15.0, 3.0, [40, 47, 52, 55, 59], [62, 64, 67, 71]),  # Em7
        (18.0, 3.0, [41, 48, 52, 55, 57], [60, 64, 69, 72]),  # Fmaj9
        (21.0, 3.0, [50, 57, 60, 64, 65], [64, 67, 69, 72]),  # Dm9
        (24.0, 2.8, [43, 50, 53, 57, 59], [62, 64, 67, 71]),  # G13
        (26.8, 3.2, [48, 55, 59, 62, 64], [64, 67, 71, 74, 76]),  # Final Cmaj9 resolve
    ]

    for start_s, dur_s, pad_notes, arp_notes in chords:
        # Soft ambient ballroom pad
        add_pad_chord(start_s, dur_s, pad_notes, amp=0.14)
        # Warm low bass piano note
        add_piano_note(start_s + 0.02, dur_s * 0.9, pad_notes[0], amp=0.16, pan=-0.12)
        add_piano_note(start_s + 0.06, dur_s * 0.85, pad_notes[1], amp=0.11, pan=0.12)

        # Gentle arpeggiated melody notes
        step = 0.58 if start_s < 26.5 else 0.34
        for k, note in enumerate(arp_notes):
            nt = start_s + 0.25 + k * step
            if nt < DURATION - 0.3:
                pan = -0.25 + 0.5 * (k / max(1, len(arp_notes) - 1))
                add_piano_note(nt, 1.45, note, amp=0.125, pan=pan)

    # Extra final gentle harp shimmer at 28.0s
    for k, note in enumerate([72, 74, 76, 79, 83]):
        add_piano_note(27.85 + k * 0.14, 1.9, note, amp=0.075, pan=-0.3 + 0.15 * k)

    # Subtle UI Foley SFX synced to exact visual beats
    def add_soft_tap(t_s: float, pitch: float = 880.0, amp: float = 0.18):
        i0 = int(t_s * sr)
        length = int(0.11 * sr)
        i1 = min(n_samples, i0 + length)
        if i0 >= n_samples:
            return
        t = np.arange(i1 - i0, dtype=np.float64) / sr
        # Gentle wooden/glass droplet pop
        freq = pitch * (1.0 - 0.18 * (t / 0.11))
        sig = np.sin(2 * np.pi * freq * t) * np.exp(-t / 0.018) * amp
        left[i0:i1] += sig
        right[i0:i1] += sig

    def add_countdown_tick(t_s: float, midi: float):
        add_piano_note(t_s, 0.35, midi, amp=0.18, pan=0.0)

    def add_shutter_click(t_s: float):
        rng = np.random.default_rng(2026)
        i0 = int(t_s * sr)
        length = int(0.14 * sr)
        i1 = min(n_samples, i0 + length)
        if i0 >= n_samples:
            return
        t = np.arange(i1 - i0, dtype=np.float64) / sr
        noise = rng.standard_normal(i1 - i0)
        # Smooth two-stage soft mechanical shutter click (curtain open + close)
        c1 = np.exp(-t / 0.008) * 0.65
        c2 = np.exp(-np.maximum(0.0, t - 0.042) / 0.010) * (t >= 0.042) * 0.45
        # Soft low-pass smoothing on noise
        kernel = np.array([0.2, 0.3, 0.3, 0.2])
        smooth_n = np.convolve(noise, kernel, mode="same")
        sig = (smooth_n * (c1 + c2) + 0.22 * np.sin(2 * np.pi * 1400 * t) * c1) * 0.30
        left[i0:i1] += sig
        right[i0:i1] += sig

    # Exact SFX timestamps matching storyboard taps
    for tap_t in (7.20, 10.60, 12.30, 14.00, 16.40, 22.30):
        add_soft_tap(tap_t, pitch=920.0, amp=0.17)

    # Countdown 3, 2, 1 warm bell ticks
    add_countdown_tick(16.80, 72)  # C5
    add_countdown_tick(17.70, 76)  # E5
    add_countdown_tick(18.60, 79)  # G5

    # Camera shutter click at 19.50s
    add_shutter_click(19.50)

    # Celebratory gentle two-note chime when photo is saved!
    add_piano_note(22.55, 0.9, 76, amp=0.18, pan=-0.1)  # E5
    add_piano_note(22.70, 1.3, 84, amp=0.19, pan=0.1)   # C6

    # Simple warm stereo reverb tail (3 soft tapped feedback echoes)
    reverb_l = left.copy()
    reverb_r = right.copy()
    for delay_ms, decay in ((78, 0.20), (143, 0.13), (231, 0.08)):
        d = int(sr * delay_ms / 1000.0)
        reverb_l[d:] += right[:-d] * decay
        reverb_r[d:] += left[:-d] * decay
    left, right = reverb_l, reverb_r

    # Smooth fade-in (0.8s) and luxury fade-out (1.6s)
    fade_in = int(0.8 * sr)
    fade_out = int(1.6 * sr)
    left[:fade_in] *= np.linspace(0.0, 1.0, fade_in) ** 1.4
    right[:fade_in] *= np.linspace(0.0, 1.0, fade_in) ** 1.4
    left[-fade_out:] *= np.linspace(1.0, 0.0, fade_out) ** 1.6
    right[-fade_out:] *= np.linspace(1.0, 0.0, fade_out) ** 1.6

    # Soft limiter & normalize cleanly to -2.5 dBFS
    peak = max(np.max(np.abs(left)), np.max(np.abs(right)), 1e-6)
    target = 0.74
    left = np.tanh((left / peak) * 1.15) * target
    right = np.tanh((right / peak) * 1.15) * target

    stereo = np.column_stack([left, right])
    pcm16 = np.clip(stereo * 32767.0, -32768, 32767).astype(np.int16)

    with wave.open(str(wav_path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm16.tobytes())
    print(f"Generated warm gala audio: {wav_path} ({DURATION:.1f}s, 44.1kHz stereo)")


# =============================================================================
# Visual Asset Precomputation
# =============================================================================
def rounded_rect_mask(w: int, h: int, r: int) -> Image.Image:
    mask = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(mask)
    d.rounded_rectangle((0, 0, w - 1, h - 1), radius=r, fill=255)
    return mask


def build_base_backdrop() -> Image.Image:
    """Luxury dark obsidian editorial backdrop with subtle gold border & corner ticks."""
    hero_path = PUBLIC_ASSETS / "textures" / "hero-editorial.webp"
    if hero_path.exists():
        src = Image.open(hero_path).convert("RGB")
        # Cover scale to 1080x1920
        sc = max(W / src.width, H / src.height)
        nw, nh = int(round(src.width * sc)), int(round(src.height * sc))
        bg = src.resize((nw, nh), Image.Resampling.LANCZOS)
        ox = (nw - W) // 2
        oy = (nh - H) // 2
        bg = bg.crop((ox, oy, ox + W, oy + H))
        bg = ImageEnhance.Brightness(bg).enhance(0.55)
        bg = bg.filter(ImageFilter.GaussianBlur(radius=3))
    else:
        bg = Image.new("RGB", (W, H), C_BG)

    # Subtle radial warm gold glow in upper-middle + dark obsidian vignette
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    nx = (xx - W * 0.5) / (W * 0.65)
    ny = (yy - H * 0.48) / (H * 0.58)
    dist2 = nx * nx + ny * ny
    vignette = np.clip(1.0 - 0.55 * dist2, 0.35, 1.0)[..., None]

    arr = np.asarray(bg, dtype=np.float32) * vignette
    # Gentle warm champagne spotlight near center
    spot = np.exp(-((xx - W * 0.5) ** 2 / (2 * 390 ** 2) + (yy - H * 0.55) ** 2 / (2 * 560 ** 2)))
    arr[:, :, 0] += spot * 28.0
    arr[:, :, 1] += spot * 21.0
    arr[:, :, 2] += spot * 11.0
    bg = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB").convert("RGBA")

    # Outer fine champagne-gold perimeter frame + classy corner L-ticks
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    m = 30
    d.rectangle((m, m, W - m, H - m), outline=(*C_GOLD, 95), width=2)
    tlen = 28
    # Corner accents
    for cx, cy, dx, dy in (
        (m, m, 1, 1),
        (W - m, m, -1, 1),
        (m, H - m, 1, -1),
        (W - m, H - m, -1, -1),
    ):
        d.line((cx, cy, cx + dx * tlen, cy), fill=(*C_GOLD_BRIGHT, 210), width=3)
        d.line((cx, cy, cx, cy + dy * tlen), fill=(*C_GOLD_BRIGHT, 210), width=3)

    return Image.alpha_composite(bg, ov).convert("RGB")


def build_phone_chrome_layer() -> tuple[Image.Image, Image.Image]:
    """
    Returns:
      - bezel_layer (RGBA 1080x1920): soft drop shadow + metallic obsidian/gold smartphone chassis
      - screen_mask (L SCR_W x SCR_H): clean rounded rectangle alpha mask for screen content
    """
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bz = 16
    bx0, by0 = SCR_X - bz, SCR_Y - bz
    bx1, by1 = SCR_X + SCR_W + bz, SCR_Y + SCR_H + bz
    br = SCR_RADIUS + 12

    # Soft outer shadow
    shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.rounded_rectangle((bx0 - 6, by0 + 18, bx1 + 6, by1 + 26), radius=br + 6, fill=(0, 0, 0, 175))
    shadow = shadow.filter(ImageFilter.GaussianBlur(radius=28))
    layer = Image.alpha_composite(layer, shadow)

    # Subtle warm golden rim aura behind phone
    aura = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ad = ImageDraw.Draw(aura)
    ad.rounded_rectangle((bx0 - 3, by0 - 3, bx1 + 3, by1 + 3), radius=br + 2, outline=(*C_GOLD, 95), width=5)
    aura = aura.filter(ImageFilter.GaussianBlur(radius=12))
    layer = Image.alpha_composite(layer, aura)

    d = ImageDraw.Draw(layer)
    # Side physical buttons (volume + power)
    d.rounded_rectangle((bx0 - 5, by0 + 210, bx0 + 2, by0 + 285), radius=3, fill=(*C_GOLD_SOFT, 190))
    d.rounded_rectangle((bx0 - 5, by0 + 305, bx0 + 2, by0 + 380), radius=3, fill=(*C_GOLD_SOFT, 190))
    d.rounded_rectangle((bx1 - 2, by0 + 260, bx1 + 5, by0 + 365), radius=3, fill=(*C_GOLD_SOFT, 190))

    # Phone chassis body
    d.rounded_rectangle((bx0, by0, bx1, by1), radius=br, fill=(18, 18, 21, 255), outline=(*C_GOLD, 195), width=3)
    # Inner screen thin dark hairline
    d.rounded_rectangle(
        (SCR_X - 2, SCR_Y - 2, SCR_X + SCR_W + 2, SCR_Y + SCR_H + 2),
        radius=SCR_RADIUS + 2,
        fill=(8, 8, 10, 255),
        outline=(255, 255, 255, 28),
        width=1,
    )

    return layer, rounded_rect_mask(SCR_W, SCR_H, SCR_RADIUS)


def load_screen(name: str) -> Image.Image:
    im = Image.open(ASSETS_DIR / name).convert("RGB")
    return im.resize((SCR_W, SCR_H), Image.Resampling.LANCZOS)


def build_qr_scan_screen(qr_img: Image.Image, progress: float) -> Image.Image:
    """Clean animated QR-code scanning screen rendered inside the phone mockup."""
    im = Image.new("RGB", (SCR_W, SCR_H), (14, 14, 17))
    d = ImageDraw.Draw(im)

    # Subtle dark gradient stripes
    d.rectangle((0, 0, SCR_W, 130), fill=(10, 10, 12))
    draw_centered_text(d, SCR_W // 2, 74, "KAMERA TELEFON", F_SANS_MICRO, C_GOLD)

    # QR Card in center
    card_s = 368
    cx, cy = SCR_W // 2, int(SCR_H * 0.45)
    x0, y0 = cx - card_s // 2, cy - card_s // 2
    d.rounded_rectangle((x0, y0, x0 + card_s, y0 + card_s), radius=24, fill=(247, 240, 226), outline=C_GOLD, width=3)

    qr_resized = qr_img.resize((312, 312), Image.Resampling.NEAREST)
    im.paste(qr_resized, (cx - 156, cy - 156))

    # Golden viewfinder brackets around QR card
    pad = 22
    bx0, by0, bx1, by1 = x0 - pad, y0 - pad, x0 + card_s + pad, y0 + card_s + pad
    blen = 42
    bw = 5
    for px, py, dx, dy in (
        (bx0, by0, 1, 1),
        (bx1, by0, -1, 1),
        (bx0, by1, 1, -1),
        (bx1, by1, -1, -1),
    ):
        d.line((px, py, px + dx * blen, py), fill=C_GOLD_BRIGHT, width=bw)
        d.line((px, py, px, py + dy * blen), fill=C_GOLD_BRIGHT, width=bw)

    # Animated sweeping golden laser scan line
    ov = Image.new("RGBA", (SCR_W, SCR_H), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    sweep = 0.5 - 0.5 * math.cos(progress * math.pi * 2.2)
    scan_y = int(y0 + 18 + sweep * (card_s - 36))
    od.rectangle((x0 + 14, scan_y - 16, x0 + card_s - 14, scan_y + 16), fill=(*C_GOLD_BRIGHT, 52))
    od.line((x0 + 10, scan_y, x0 + card_s - 10, scan_y), fill=(*C_GOLD_BRIGHT, 235), width=4)
    im = Image.alpha_composite(im.convert("RGBA"), ov).convert("RGB")
    d = ImageDraw.Draw(im)

    # Bottom detected link pill (mimics iOS/Android native QR camera banner!)
    detected = progress > 0.52
    pill_y = cy + card_s // 2 + 86
    pw, ph = 468, 86
    px0 = cx - pw // 2
    if detected:
        d.rounded_rectangle((px0, pill_y, px0 + pw, pill_y + ph), radius=43, fill=C_GOLD, outline=C_GOLD_BRIGHT, width=2)
        draw_centered_text(d, cx, pill_y + 30, "Buka SKSJ Photobooth", F_SANS_PILL, (18, 16, 14))
        draw_centered_text(d, cx, pill_y + 62, "alifamzarsandbox.github.io", F_SANS_MICRO, (48, 38, 24))
    else:
        d.rounded_rectangle((px0, pill_y, px0 + pw, pill_y + ph), radius=43, fill=(28, 27, 30), outline=(*C_GOLD, 140), width=2)
        draw_centered_text(d, cx, pill_y + 43, "Halakan kamera pada Kod QR...", F_SANS_NOTE, C_CREAM)

    return im


def draw_centered_text(
    draw: ImageDraw.ImageDraw,
    cx: float,
    cy: float,
    text: str,
    font: ImageFont.FreeTypeFont,
    fill,
    anchor: str = "mm",
):
    draw.text((cx, cy), text, font=font, fill=fill, anchor=anchor)


def draw_diamond_divider(draw: ImageDraw.ImageDraw, cx: int, cy: int, half_w: int, alpha: int = 220):
    col = (*C_GOLD, alpha)
    draw.line((cx - half_w, cy, cx - 18, cy), fill=col, width=2)
    draw.line((cx + 18, cy, cx + half_w, cy), fill=col, width=2)
    r = 7
    draw.polygon([(cx, cy - r), (cx + r, cy), (cx, cy + r), (cx - r, cy)], fill=(*C_GOLD_BRIGHT, alpha))


def draw_step_header(
    canvas_rgba: Image.Image,
    step_idx: int,
    headline_lines: list[str],
    sub_lines: list[str],
    enter_alpha: float = 1.0,
    y_shift: float = 0.0,
):
    """Draws crystal-clear senior-friendly Bahasa Melayu step header at top of 9:16 frame."""
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    a = int(255 * clamp01(enter_alpha))
    if a <= 2:
        return canvas_rgba

    # 4-Step Progress Dots (y = 78)
    dot_y = 78
    total_steps = 4
    spacing = 86
    start_x = W // 2 - int(spacing * (total_steps - 1) / 2)
    for i in range(1, total_steps + 1):
        dx = start_x + (i - 1) * spacing
        if i < total_steps:
            line_col = (*C_GOLD, int(190 * enter_alpha)) if i < step_idx else (*C_GOLD, int(55 * enter_alpha))
            d.line((dx + 14, dot_y, dx + spacing - 14, dot_y), fill=line_col, width=2)
        if i == step_idx:
            d.ellipse((dx - 13, dot_y - 13, dx + 13, dot_y + 13), fill=(*C_GOLD, a), outline=(*C_GOLD_BRIGHT, a), width=2)
            draw_centered_text(d, dx, dot_y, str(i), F_SANS_MICRO, (16, 15, 13, a))
        elif i < step_idx:
            d.ellipse((dx - 11, dot_y - 11, dx + 11, dot_y + 11), fill=(*C_GOLD_SOFT, int(210 * enter_alpha)))
            draw_centered_text(d, dx, dot_y, str(i), F_SANS_MICRO, (16, 15, 13, a))
        else:
            d.ellipse((dx - 11, dot_y - 11, dx + 11, dot_y + 11), fill=(24, 24, 28, a), outline=(*C_GOLD, int(110 * enter_alpha)), width=2)
            draw_centered_text(d, dx, dot_y, str(i), F_SANS_MICRO, (*C_SAND, int(165 * enter_alpha)))

    # Step Badge Pill (y = 138)
    pill_y = int(138 + y_shift * 0.5)
    pw, ph = 248, 46
    d.rounded_rectangle(
        (W // 2 - pw // 2, pill_y - ph // 2, W // 2 + pw // 2, pill_y + ph // 2),
        radius=23,
        fill=(24, 22, 19, int(230 * enter_alpha)),
        outline=(*C_GOLD, int(215 * enter_alpha)),
        width=2,
    )
    draw_centered_text(d, W // 2, pill_y, f"LANGKAH {step_idx} / 4", F_SANS_BADGE, (*C_GOLD_BRIGHT, a))

    # Huge Bold Headline (y = 208 .. 268)
    base_y = 212 + y_shift if len(headline_lines) == 2 else 236 + y_shift
    for idx, line in enumerate(headline_lines):
        ly = base_y + idx * 60
        # Soft drop shadow for extra readability
        draw_centered_text(d, W // 2, ly + 3, line, F_SANS_HERO, (0, 0, 0, int(150 * enter_alpha)))
        draw_centered_text(d, W // 2, ly, line, F_SANS_HERO, (*C_CREAM, a))

    # Friendly Sub-caption (y = 338 .. 376)
    sub_base_y = (336 if len(headline_lines) == 2 else 318) + y_shift
    for idx, sline in enumerate(sub_lines):
        sy = sub_base_y + idx * 38
        draw_centered_text(d, W // 2, sy, sline, F_SANS_SUB, (*C_SAND, int(240 * enter_alpha)))

    return Image.alpha_composite(canvas_rgba, ov)


def draw_bottom_brand_bar(canvas_rgba: Image.Image, alpha: float = 1.0) -> Image.Image:
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    a = int(225 * clamp01(alpha))
    draw_centered_text(
        d,
        W // 2,
        1834,
        "SKSJ Annual Dinner 2026   ·   Team BKGK SK Subang Jaya 2026",
        F_SANS_MICRO,
        (*C_GOLD, a),
    )
    return Image.alpha_composite(canvas_rgba, ov)


def draw_button_highlight_and_tap(
    canvas_rgba: Image.Image,
    btn: dict,
    t: float,
    tap_t: float,
    show_start: float,
    show_end: float,
    highlight_only: bool = False,
    callout_text: str | None = None,
) -> Image.Image:
    """
    Draws a pixel-accurate golden highlight pulse over the exact button rect from `buttons.json`,
    plus a smooth approaching fingertip halo + expanding golden ripple at `tap_t`.
    """
    if t < show_start or t > show_end:
        return canvas_rgba

    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)

    bx = SCR_X + btn["x"] * SCR_W
    by = SCR_Y + btn["y"] * SCR_H
    bl = SCR_X + btn["left"] * SCR_W
    bt = SCR_Y + btn["top"] * SCR_H
    bw = btn["w"] * SCR_W
    bh = btn["h"] * SCR_H

    fade_in = smoothstep(show_start, show_start + 0.25, t)
    fade_out = 1.0 - smoothstep(show_end - 0.25, show_end, t)
    vis = fade_in * fade_out
    if vis <= 0.01:
        return canvas_rgba

    # Pulsing golden outline box around button
    pulse = 0.65 + 0.35 * math.sin((t - show_start) * 7.5)
    pad = 5
    d.rounded_rectangle(
        (bl - pad, bt - pad, bl + bw + pad, bt + bh + pad),
        radius=14,
        outline=(*C_GOLD_BRIGHT, int(235 * vis * pulse)),
        width=4,
    )

    # Optional crisp callout pill placed in clear space (below topbar pills, above bottom buttons)
    if callout_text:
        cw = max(270, len(callout_text) * 15 + 56)
        ch = 50
        cx0 = max(SCR_X + 16, min(SCR_X + SCR_W - 16 - cw, int(bx - cw / 2)))
        cy0 = int(bt + bh + 20) if btn["top"] < 0.25 else int(bt - ch - 20)
        d.rounded_rectangle(
            (cx0, cy0, cx0 + cw, cy0 + ch),
            radius=25,
            fill=(24, 21, 17, int(240 * vis)),
            outline=(*C_GOLD_BRIGHT, int(235 * vis)),
            width=2,
        )
        draw_centered_text(d, cx0 + cw / 2, cy0 + ch / 2, callout_text, F_SANS_MICRO, (*C_GOLD_BRIGHT, int(255 * vis)))

    if not highlight_only:
        # Touch cursor glide-in (0.55s before tap_t) and glide-out (after tap_t + 0.35s)
        approach = ease_out_cubic((t - (tap_t - 0.55)) / 0.50)
        retreat = ease_in_out_cubic((t - (tap_t + 0.35)) / 0.40) if t > tap_t + 0.35 else 0.0

        ox = (1.0 - approach) * 65.0 + retreat * 40.0
        oy = (1.0 - approach) * 95.0 + retreat * 70.0
        fx, fy = bx + ox, by + oy

        # Press scale bounce right at tap_t
        press_dist = abs(t - tap_t)
        press_s = 0.80 if press_dist < 0.09 else (0.80 + 0.20 * clamp01((press_dist - 0.09) / 0.12))
        cursor_alpha = vis * (1.0 - retreat)

        if cursor_alpha > 0.02:
            r_outer = int(34 * press_s)
            r_inner = int(17 * press_s)
            d.ellipse(
                (fx - r_outer, fy - r_outer, fx + r_outer, fy + r_outer),
                fill=(*C_GOLD, int(90 * cursor_alpha)),
                outline=(*C_GOLD_BRIGHT, int(235 * cursor_alpha)),
                width=3,
            )
            d.ellipse(
                (fx - r_inner, fy - r_inner, fx + r_inner, fy + r_inner),
                fill=(*C_CREAM, int(235 * cursor_alpha)),
            )

        # Two expanding golden concentric tap ripples after tap_t
        dt = t - tap_t
        if 0.0 <= dt <= 0.72:
            for delay, max_r, w_ring in ((0.0, 92.0, 4), (0.14, 128.0, 3)):
                rt = (dt - delay) / 0.55
                if 0.0 <= rt <= 1.0:
                    rad = int(18 + ease_out_cubic(rt) * max_r)
                    ra = int((1.0 - rt) ** 1.4 * 235)
                    d.ellipse((bx - rad, by - rad, bx + rad, by + rad), outline=(*C_GOLD_BRIGHT, ra), width=w_ring)

    return Image.alpha_composite(canvas_rgba, ov)


def draw_floating_bokeh(canvas_rgba: Image.Image, t: float) -> Image.Image:
    """Subtle warm ambient golden bokeh circles drifting slowly across the edges."""
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    # Deterministic pleasing bokeh orbs placed near margins so they never obscure text
    orbs = [
        (110, 340, 28, 0.22, 0.0),
        (960, 420, 36, 0.18, 1.3),
        (88, 920, 44, 0.15, 2.4),
        (988, 1080, 32, 0.20, 3.8),
        (124, 1540, 40, 0.16, 4.9),
        (955, 1620, 26, 0.22, 0.9),
        (190, 1780, 22, 0.14, 2.1),
        (890, 210, 24, 0.18, 5.2),
    ]
    for bx, by, r, speed, phase in orbs:
        x = bx + math.sin(t * speed + phase) * 26.0
        y = by + math.cos(t * speed * 0.8 + phase) * 32.0
        a = int(18 + 14 * (0.5 + 0.5 * math.sin(t * 0.9 + phase)))
        d.ellipse((x - r, y - r, x + r, y + r), fill=(*C_GOLD, a))
        d.ellipse((x - r * 0.5, y - r * 0.5, x + r * 0.5, y + r * 0.5), fill=(*C_GOLD_BRIGHT, int(a * 1.1)))
    return Image.alpha_composite(canvas_rgba, ov)


def build_ivory_portrait_keepsake() -> Image.Image:
    """Composites the real teachers gala photo cleanly into the Timeless Ivory Portrait ArtCraft frame."""
    frame = Image.open(PUBLIC_ASSETS / "frames" / "timeless-ivory-portrait.webp").convert("RGBA")
    # Reuse the exact cropped photo region from keepsake-navy-portrait.jpg (identical 1080x1350 aperture!)
    navy_k = Image.open(ASSETS_DIR / "keepsake-navy-portrait.jpg").convert("RGBA")
    if navy_k.size != frame.size:
        navy_k = navy_k.resize(frame.size, Image.Resampling.LANCZOS)
    # Paste full photo base underneath the transparent-aperture Ivory ArtCraft frame
    out = Image.new("RGBA", frame.size, (248, 243, 232, 255))
    out.paste(navy_k, (0, 0))
    out = Image.alpha_composite(out, frame)
    return out


def precompute_fanned_keepsakes() -> Image.Image:
    """Pre-renders all 3 ArtCraft themes (Noir Portrait · Ivory Portrait · Navy 3-Shot Strip) fanned for Outro."""
    layer = Image.new("RGBA", (W, 740), (0, 0, 0, 0))

    def prep_card(im_or_path, target_h: int, angle: float) -> Image.Image:
        im = Image.open(im_or_path).convert("RGBA") if isinstance(im_or_path, Path) else im_or_path.convert("RGBA")
        sc = target_h / im.height
        nw, nh = int(round(im.width * sc)), target_h
        im = im.resize((nw, nh), Image.Resampling.LANCZOS)
        # Crisp thin champagne-gold framing rim + soft shadow pad
        pad = 36
        card = Image.new("RGBA", (nw + pad * 2, nh + pad * 2), (0, 0, 0, 0))
        sh = Image.new("RGBA", card.size, (0, 0, 0, 0))
        ImageDraw.Draw(sh).rounded_rectangle((pad, pad + 10, pad + nw, pad + nh + 10), radius=10, fill=(0, 0, 0, 165))
        sh = sh.filter(ImageFilter.GaussianBlur(radius=14))
        card = Image.alpha_composite(card, sh)
        card.paste(im, (pad, pad))
        ImageDraw.Draw(card).rectangle((pad, pad, pad + nw - 1, pad + nh - 1), outline=(*C_GOLD, 210), width=3)
        if abs(angle) > 0.01:
            card = card.rotate(angle, resample=Image.Resampling.BICUBIC, expand=True)
        return card

    # Left: Midnight Noir Portrait | Center: Timeless Ivory Portrait | Right: Midnight Navy 3-Shot Strip
    c_noir = prep_card(ASSETS_DIR / "keepsake-noir-portrait.jpg", 460, 7.5)
    c_strip = prep_card(ASSETS_DIR / "keepsake-navy-strip.jpg", 535, -7.5)
    c_ivory = prep_card(build_ivory_portrait_keepsake(), 520, 0.0)

    def paste_centered(dst: Image.Image, src: Image.Image, cx: int, cy: int):
        dst.alpha_composite(src, (cx - src.width // 2, cy - src.height // 2))

    paste_centered(layer, c_noir, 252, 392)
    paste_centered(layer, c_strip, 818, 378)
    paste_centered(layer, c_ivory, 534, 370)
    return layer


# =============================================================================
# Main Video Render Pipeline (Pipes raw RGB directly to ffmpeg -> MP4)
# =============================================================================
def main():
    QA_FRAMES_DIR.mkdir(parents=True, exist_ok=True)
    PROMO_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Generate warm gala soundtrack + SFX WAV
    generate_audio(OUT_AUDIO)

    # 2. Load metadata & visual assets
    with open(ASSETS_DIR / "buttons.json", "r", encoding="utf-8") as f:
        btns = json.load(f)

    backdrop_rgb = build_base_backdrop()
    phone_chrome, screen_mask = build_phone_chrome_layer()

    crest_orig = Image.open(PUBLIC_ASSETS / "icons" / "sksj-logo.png").convert("RGBA")
    qr_orig = Image.open(PROMO_DIR / "sksj-2026-qr-hires.png").convert("RGB")
    fanned_keepsakes = precompute_fanned_keepsakes()

    # Load all real app UI screens
    s_landing = load_screen("01-landing.png")
    s_noir = load_screen("02-studio-noir.png")
    s_ivory = load_screen("03-studio-ivory.png")
    s_navy = load_screen("04-studio-navy.png")
    s_navy_group = load_screen("05-studio-navy-group.png")
    s_cd3 = load_screen("06-countdown-3.png")
    s_cd2 = load_screen("06-countdown-2.png")
    s_cd1 = load_screen("06-countdown-1.png")
    s_preview = load_screen("07-preview-navy.png")
    s_saved = load_screen("08-preview-saved.png")

    # Pre-sized crests for Intro & Outro
    crest_intro = crest_orig.resize((int(round(crest_orig.width * (250 / crest_orig.height))), 250), Image.Resampling.LANCZOS)
    crest_outro = crest_orig.resize((int(round(crest_orig.width * (104 / crest_orig.height))), 104), Image.Resampling.LANCZOS)

    # Pre-built Outro QR card
    qr_card = Image.new("RGBA", (436, 436), (0, 0, 0, 0))
    qd = ImageDraw.Draw(qr_card)
    qd.rounded_rectangle((0, 0, 435, 435), radius=26, fill=(248, 242, 229, 255), outline=(*C_GOLD, 240), width=4)
    qr_outro = qr_orig.resize((376, 376), Image.Resampling.NEAREST).convert("RGBA")
    qr_card.paste(qr_outro, (30, 30))

    # QA frame capture timestamps (for visual inspection after build!)
    qa_targets = {
        int(1.8 * FPS): "qa-01-intro.png",
        int(4.6 * FPS): "qa-02-step1-qr.png",
        int(7.25 * FPS): "qa-03-step1-tap.png",
        int(11.3 * FPS): "qa-04-step2-ivory.png",
        int(14.8 * FPS): "qa-05-step2-group.png",
        int(17.1 * FPS): "qa-06-step3-countdown.png",
        int(23.1 * FPS): "qa-07-step4-saved.png",
        int(25.3 * FPS): "qa-08-step4-share.png",
        int(28.0 * FPS): "qa-09-outro.png",
    }

    def compose_phone(canvas_rgba: Image.Image, screen_img: Image.Image, alpha: float = 1.0, y_off: int = 0) -> Image.Image:
        if alpha <= 0.01:
            return canvas_rgba
        phone_comp = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        phone_comp = Image.alpha_composite(phone_comp, phone_chrome)
        phone_comp.paste(screen_img, (SCR_X, SCR_Y), screen_mask)
        if y_off != 0:
            shifted = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            shifted.paste(phone_comp, (0, y_off))
            phone_comp = shifted
        if alpha < 0.995:
            a_band = phone_comp.split()[3].point(lambda p: int(p * alpha))
            phone_comp.putalpha(a_band)
        return Image.alpha_composite(canvas_rgba, phone_comp)

    def render_intro(canvas_rgba: Image.Image, t: float) -> Image.Image:
        ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(ov)

        fade_in = ease_out_cubic(t / 0.85)
        fade_out = 1.0 - smoothstep(3.30, 3.85, t)
        vis = fade_in * fade_out
        if vis <= 0.01:
            return canvas_rgba
        a = int(255 * vis)
        rise = int((1.0 - ease_out_cubic(t / 1.0)) * 34)

        # Official SKSJ Crest
        c_tmp = crest_intro.copy()
        c_tmp.putalpha(c_tmp.split()[3].point(lambda p: int(p * vis)))
        ov.alpha_composite(c_tmp, (W // 2 - c_tmp.width // 2, 340 + rise))

        # Eyebrow & Editorial Serif Headline
        draw_centered_text(d, W // 2, 650 + rise, "SKSJ  ANNUAL  DINNER  2026", F_SANS_BADGE, (*C_GOLD, a))
        draw_centered_text(d, W // 2, 760 + rise, "Panduan Ringkas", F_SERIF_XL, (*C_CREAM, a))
        draw_centered_text(d, W // 2, 858 + rise, "Digital Photobooth", F_SERIF_XL_I, (*C_GOLD_BRIGHT, a))

        draw_diamond_divider(d, W // 2, 956 + rise, 260, alpha=int(220 * vis))

        # Friendly senior-focused pill
        pill_vis = ease_out_cubic((t - 0.45) / 0.65) * fade_out
        pa = int(255 * pill_vis)
        if pa > 2:
            py = 1068 + int((1.0 - pill_vis) * 20)
            pw, ph = 660, 78
            d.rounded_rectangle(
                (W // 2 - pw // 2, py - ph // 2, W // 2 + pw // 2, py + ph // 2),
                radius=39,
                fill=(*C_GOLD, int(245 * pill_vis)),
                outline=(*C_GOLD_BRIGHT, pa),
                width=2,
            )
            draw_centered_text(d, W // 2, py, "4 Langkah Mudah  ·  Tak Perlu Install App", F_SANS_PILL, (16, 15, 13, pa))

            draw_centered_text(
                d, W // 2, 1185, "Khas untuk Guru & Warga", F_SANS_SUB, (*C_SAND, int(235 * pill_vis))
            )
            draw_centered_text(
                d, W // 2, 1232, "Sekolah Kebangsaan Subang Jaya", F_SANS_OUTRO_TITLE, (*C_CREAM, pa)
            )

        # Event date & credit
        draw_centered_text(d, W // 2, 1650, "29 November 2026  ·  Nipah @ EQ Plaza", F_SANS_OUTRO_SUB, (*C_SAND, int(225 * vis)))
        draw_centered_text(d, W // 2, 1712, "Good company. Beautiful memories.", F_SERIF_MD_I, (*C_GOLD, int(220 * vis)))
        draw_centered_text(d, W // 2, 1802, "Team BKGK SK Subang Jaya 2026", F_SANS_MICRO, (*C_GOLD_SOFT, int(215 * vis)))

        return Image.alpha_composite(canvas_rgba, ov)

    def render_outro(canvas_rgba: Image.Image, t: float) -> Image.Image:
        ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(ov)

        vis = ease_out_cubic((t - 26.20) / 0.65)
        if vis <= 0.01:
            return canvas_rgba
        a = int(255 * vis)
        rise = int((1.0 - vis) * 32)

        # Top fanned keepsakes
        fk = fanned_keepsakes.copy()
        fk.putalpha(fk.split()[3].point(lambda p: int(p * vis)))
        ov.alpha_composite(fk, (0, 62 + rise))

        # Caption under fanned keepsakes
        draw_centered_text(
            d,
            W // 2,
            806 + rise // 2,
            "3 Rekaan Eksklusif  ·  Portrait  ·  Group  ·  3-Shot Strip",
            F_SANS_MICRO,
            (*C_GOLD_BRIGHT, a),
        )

        # Scannable Official QR Code Card
        qr_vis = ease_out_cubic((t - 26.45) / 0.60)
        if qr_vis > 0.01:
            q_tmp = qr_card.copy()
            q_tmp.putalpha(q_tmp.split()[3].point(lambda p: int(p * qr_vis)))
            ov.alpha_composite(q_tmp, (W // 2 - q_tmp.width // 2, 858 + int((1.0 - qr_vis) * 24)))
            draw_centered_text(
                d, W // 2, 1344, "Imbas QR untuk Cuba Sekarang!", F_SANS_OUTRO_TITLE, (*C_CREAM, int(255 * qr_vis))
            )

        # Warm Closing Signature
        c_tmp = crest_outro.copy()
        c_tmp.putalpha(c_tmp.split()[3].point(lambda p: int(p * vis)))
        ov.alpha_composite(c_tmp, (W // 2 - c_tmp.width // 2, 1412))

        draw_centered_text(d, W // 2, 1554, "Good company. Beautiful memories.", F_SERIF_MD_I, (*C_GOLD_BRIGHT, a))
        draw_centered_text(d, W // 2, 1618, "Selamat Menyambut", F_SANS_SUB, (*C_SAND, a))
        draw_centered_text(d, W // 2, 1666, "Annual Dinner SKSJ 2026", F_SANS_OUTRO_TITLE, (*C_CREAM, a))
        draw_centered_text(d, W // 2, 1724, "29 November 2026  ·  Nipah @ EQ Plaza", F_SANS_NOTE, (*C_SAND, int(230 * vis)))

        draw_diamond_divider(d, W // 2, 1776, 210, alpha=int(180 * vis))
        draw_centered_text(d, W // 2, 1824, "Team BKGK SK Subang Jaya 2026", F_SANS_BADGE, (*C_GOLD, a))

        return Image.alpha_composite(canvas_rgba, ov)

    # Launch ffmpeg to accept raw 1080x1920 RGB24 frames and mux directly with WAV audio
    ffmpeg_cmd = [
        "ffmpeg",
        "-y",
        "-f", "rawvideo",
        "-vcodec", "rawvideo",
        "-pix_fmt", "rgb24",
        "-s", f"{W}x{H}",
        "-r", str(FPS),
        "-i", "-",
        "-i", str(OUT_AUDIO),
        "-c:v", "libx264",
        "-preset", "medium",
        "-profile:v", "high",
        "-level", "4.0",
        "-crf", "20",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "128k",
        "-ar", "44100",
        "-movflags", "+faststart",
        "-shortest",
        str(OUT_VIDEO),
    ]

    print(f"Rendering {TOTAL_FRAMES} frames ({DURATION:.1f}s @ {FPS}fps) directly to {OUT_VIDEO} ...", flush=True)
    ffmpeg_log_path = ASSETS_DIR / "ffmpeg.log"
    ffmpeg_log_file = open(ffmpeg_log_path, "wb")
    proc = subprocess.Popen(ffmpeg_cmd, stdin=subprocess.PIPE, stderr=ffmpeg_log_file)

    backdrop_rgba = backdrop_rgb.convert("RGBA")

    try:
        for frame_idx in range(TOTAL_FRAMES):
            t = frame_idx / FPS
            canvas = backdrop_rgba.copy()
            canvas = draw_floating_bokeh(canvas, t)

            # -----------------------------------------------------------------
            # BEAT 0: INTRO (0.0s – 3.85s)
            # -----------------------------------------------------------------
            if t < 3.85:
                canvas = render_intro(canvas, t)

            # -----------------------------------------------------------------
            # BEATS 1–4: INTERACTIVE PHONE TUTORIAL (3.60s – 26.55s)
            # -----------------------------------------------------------------
            if 3.60 <= t <= 26.55:
                phone_in = ease_out_cubic((t - 3.60) / 0.55)
                phone_out = 1.0 - smoothstep(26.05, 26.55, t)
                phone_alpha = phone_in * phone_out
                phone_y_off = int((1.0 - phone_in) * 48)

                # Select active phone screen + transitions
                if t < 5.35:
                    # Live animated QR scan screen
                    qr_prog = clamp01((t - 3.80) / 1.45)
                    screen = build_qr_scan_screen(qr_orig, qr_prog)
                elif t < 5.80:
                    # Smooth crossfade QR scan -> Landing
                    blend = ease_in_out_cubic((t - 5.35) / 0.45)
                    screen = Image.blend(build_qr_scan_screen(qr_orig, 1.0), s_landing, blend)
                elif t < 8.15:
                    screen = s_landing
                elif t < 8.65:
                    blend = ease_in_out_cubic((t - 8.15) / 0.50)
                    screen = Image.blend(s_landing, s_noir, blend)
                elif t < 10.72:
                    screen = s_noir
                elif t < 11.02:
                    screen = Image.blend(s_noir, s_ivory, ease_in_out_cubic((t - 10.72) / 0.30))
                elif t < 12.42:
                    screen = s_ivory
                elif t < 12.72:
                    screen = Image.blend(s_ivory, s_navy, ease_in_out_cubic((t - 12.42) / 0.30))
                elif t < 14.12:
                    screen = s_navy
                elif t < 14.42:
                    screen = Image.blend(s_navy, s_navy_group, ease_in_out_cubic((t - 14.12) / 0.30))
                elif t < 15.35:
                    screen = s_navy_group
                elif t < 15.65:
                    screen = Image.blend(s_navy_group, s_navy, ease_in_out_cubic((t - 15.35) / 0.30))
                elif t < 16.80:
                    screen = s_navy
                elif t < 17.70:
                    screen = s_cd3
                elif t < 18.60:
                    screen = s_cd2
                elif t < 19.50:
                    screen = s_cd1
                elif t < 19.95:
                    # Warm champagne camera flash transition -> Preview!
                    flash_t = (t - 19.50) / 0.45
                    base_s = s_cd1 if flash_t < 0.35 else s_preview
                    flash_amt = math.sin(min(1.0, flash_t) * math.pi) ** 0.7
                    flash_img = Image.new("RGB", (SCR_W, SCR_H), (255, 248, 232))
                    screen = Image.blend(base_s, flash_img, flash_amt * 0.92)
                elif t < 22.45:
                    screen = s_preview
                elif t < 22.75:
                    screen = Image.blend(s_preview, s_saved, ease_in_out_cubic((t - 22.45) / 0.30))
                elif t < 24.30:
                    screen = s_saved
                elif t < 24.60:
                    # Dismiss toast smoothly so SHARE MOMENT button is 100% clear!
                    screen = Image.blend(s_saved, s_preview, ease_in_out_cubic((t - 24.30) / 0.30))
                else:
                    screen = s_preview

                canvas = compose_phone(canvas, screen, alpha=phone_alpha, y_off=phone_y_off)
                canvas = draw_bottom_brand_bar(canvas, alpha=phone_alpha)

                # Step Headers (4 crisp steps)
                if 3.65 <= t < 9.05:
                    hi = ease_out_cubic((t - 3.65) / 0.45) * (1.0 - smoothstep(8.65, 9.05, t))
                    canvas = draw_step_header(
                        canvas,
                        1,
                        ['Imbas QR & Tekan', '"TAKE A PHOTO"'],
                        ["Buka terus di pelayar telefon anda", 'Atau pilih "3-Shot Photo Strip" / Galeri'],
                        enter_alpha=hi,
                        y_shift=(1.0 - ease_out_cubic((t - 3.65) / 0.45)) * 20,
                    )
                elif 8.95 <= t < 15.55:
                    hi = ease_out_cubic((t - 8.95) / 0.40) * (1.0 - smoothstep(15.15, 15.55, t))
                    canvas = draw_step_header(
                        canvas,
                        2,
                        ["Pilih Frame Pilihan", "& Saiz Gambar"],
                        ["3 Rekaan Eksklusif: Noir · Ivory · Navy", "Tukar Portrait atau Group dengan 1 tekan"],
                        enter_alpha=hi,
                        y_shift=(1.0 - ease_out_cubic((t - 8.95) / 0.40)) * 20,
                    )
                elif 15.45 <= t < 20.55:
                    hi = ease_out_cubic((t - 15.45) / 0.40) * (1.0 - smoothstep(20.15, 20.55, t))
                    canvas = draw_step_header(
                        canvas,
                        3,
                        ["Tekan Butang Bulat", "& Senyum!"],
                        ["Kiraan 3 saat automatik sebelum rakam", "Boleh tukar kamera depan atau belakang"],
                        enter_alpha=hi,
                        y_shift=(1.0 - ease_out_cubic((t - 15.45) / 0.40)) * 20,
                    )
                elif 20.45 <= t <= 26.50:
                    hi = ease_out_cubic((t - 20.45) / 0.40) * (1.0 - smoothstep(26.05, 26.50, t))
                    canvas = draw_step_header(
                        canvas,
                        4,
                        ['Tekan "SAVE PHOTO"', "untuk Simpan"],
                        ["Gambar terus disimpan ke galeri telefon", 'Atau tekan "SHARE MOMENT" ke WhatsApp'],
                        enter_alpha=hi,
                        y_shift=(1.0 - ease_out_cubic((t - 20.45) / 0.40)) * 20,
                    )

                # Interactive Tap Highlights (Pixel-Exact via buttons.json!)
                canvas = draw_button_highlight_and_tap(
                    canvas, btns["enterBoothBtn"], t, tap_t=7.20, show_start=6.35, show_end=8.10
                )
                canvas = draw_button_highlight_and_tap(
                    canvas, btns["frameIvory"], t, tap_t=10.60, show_start=9.90, show_end=11.45, callout_text="Timeless Ivory"
                )
                canvas = draw_button_highlight_and_tap(
                    canvas, btns["frameNavy"], t, tap_t=12.30, show_start=11.65, show_end=13.15, callout_text="Midnight Navy"
                )
                canvas = draw_button_highlight_and_tap(
                    canvas, btns["orientGroup"], t, tap_t=14.00, show_start=13.35, show_end=15.10, callout_text="Gambar Ramai (Group)"
                )
                canvas = draw_button_highlight_and_tap(
                    canvas, btns["shutterBtn"], t, tap_t=16.40, show_start=15.70, show_end=17.05
                )
                canvas = draw_button_highlight_and_tap(
                    canvas, btns["savePhotoBtn"], t, tap_t=22.30, show_start=21.55, show_end=23.25
                )
                canvas = draw_button_highlight_and_tap(
                    canvas,
                    btns["shareMomentBtn"],
                    t,
                    tap_t=25.20,
                    show_start=24.55,
                    show_end=26.05,
                    highlight_only=True,
                    callout_text="Kongsi ke WhatsApp!",
                )

                # Celebratory floating "Tersimpan di Galeri!" badge right after Save tap
                if 22.70 <= t <= 24.55:
                    bv = ease_out_back((t - 22.70) / 0.35) * (1.0 - smoothstep(24.20, 24.55, t))
                    if bv > 0.02:
                        ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
                        od = ImageDraw.Draw(ov)
                        bw_p, bh_p = 486, 68
                        by_p = 1498
                        ba = int(255 * clamp01(bv))
                        od.rounded_rectangle(
                            (W // 2 - bw_p // 2, by_p - bh_p // 2, W // 2 + bw_p // 2, by_p + bh_p // 2),
                            radius=34,
                            fill=(18, 28, 21, int(242 * clamp01(bv))),
                            outline=(*C_EMERALD, ba),
                            width=3,
                        )
                        # Clean green check circle + crisp vector tick with generous spacing
                        ccx, ccy = W // 2 - 196, by_p
                        od.ellipse((ccx - 18, ccy - 18, ccx + 18, ccy + 18), fill=(*C_EMERALD, ba))
                        od.line([(ccx - 8, ccy + 1), (ccx - 2, ccy + 7), (ccx + 9, ccy - 6)], fill=(12, 20, 14, ba), width=4)
                        draw_centered_text(od, W // 2 + 26, by_p, "Gambar Berjaya Disimpan!", F_SANS_PILL, (*C_CREAM, ba))
                        canvas = Image.alpha_composite(canvas, ov)

            # -----------------------------------------------------------------
            # BEAT 5: OUTRO & SCANNABLE QR (26.20s – 30.00s)
            # -----------------------------------------------------------------
            if t >= 26.20:
                canvas = render_outro(canvas, t)

            # Luxury final fade-out on last 0.45s
            if t >= 29.55:
                fo = ease_in_out_cubic((t - 29.55) / 0.45)
                dark = Image.new("RGBA", (W, H), (8, 8, 10, int(255 * fo)))
                canvas = Image.alpha_composite(canvas, dark)

            final_rgb = canvas.convert("RGB")
            if frame_idx in qa_targets:
                final_rgb.save(QA_FRAMES_DIR / qa_targets[frame_idx])

            proc.stdin.write(final_rgb.tobytes())
            if (frame_idx + 1) % 150 == 0 or frame_idx == TOTAL_FRAMES - 1:
                print(f"  Rendered {frame_idx + 1}/{TOTAL_FRAMES} frames ({(frame_idx + 1)/FPS:.1f}s)...", flush=True)

        proc.stdin.close()
        ret = proc.wait()
        ffmpeg_log_file.close()
        if ret != 0:
            stderr_out = ffmpeg_log_path.read_text(encoding="utf-8", errors="replace")
            print("FFMPEG ERROR:\n", stderr_out, file=sys.stderr)
            sys.exit(ret)

        size_mb = OUT_VIDEO.stat().st_size / (1024 * 1024)
        print(f"\nSUCCESS! Created {OUT_VIDEO} ({size_mb:.2f} MB)", flush=True)
    except Exception:
        proc.kill()
        ffmpeg_log_file.close()
        raise


if __name__ == "__main__":
    main()
