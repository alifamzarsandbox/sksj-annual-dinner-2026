"""
SKSJ Annual Dinner 2026 — High-Resolution Digital Photobooth Poster Builder (1200x1920)
Features ALL 5 real photos from `sample/` across all 3 ArtCraft themes & 3 formats:
  1. Timeless Ivory · Portrait (4:5)      -> sample/photo_2026-04-05_00-58-04.jpg
  2. Midnight Noir · Portrait (4:5)       -> sample/photo_2026-04-05_00-58-15.jpg
  3. Midnight Navy · Group Photo (3:2)    -> sample/photo_2026-04-05_00-58-46.jpg
  4. Midnight Navy · 3-Shot Strip         ->
       Slot 1: sample/photo_2026-04-05_00-58-10.jpg
       Slot 2: sample/photo_2026-04-05_00-58-17.jpg
       Slot 3: sample/photo_2026-04-05_00-58-04.jpg

Senior-friendly, large-print 4-step Bahasa Melayu instructions card, NO QR code.

Output:
  - promo/sksj-2026-photobooth-poster.jpg  (WhatsApp-optimized crisp high-res JPEG)
  - promo/sksj-2026-photobooth-poster.png  (Lossless PNG master)
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SAMPLE_DIR = ROOT / "sample"
PROMO_DIR = ROOT / "promo"
PUBLIC_ASSETS = ROOT / "public" / "assets"
FONTS_DIR = Path(r"C:\Windows\Fonts")

W, H = 1200, 1920

# Brand Palette
C_BG = (11, 11, 13)
C_GOLD = (216, 184, 132)
C_GOLD_BRIGHT = (242, 218, 172)
C_CREAM = (247, 241, 232)
C_SAND = (206, 195, 178)


def load_font(filename: str, size: int) -> ImageFont.FreeTypeFont:
    p = FONTS_DIR / filename
    if not p.exists():
        p = FONTS_DIR / "arial.ttf"
    return ImageFont.truetype(str(p), size)


F_SERIF_TITLE = load_font("pala.ttf", 78)
F_SERIF_SUB_I = load_font("palai.ttf", 40)
F_SERIF_QUOTE_I = load_font("palai.ttf", 34)

F_SANS_MICRO = load_font("segoeuib.ttf", 22)
F_SANS_SECTION = load_font("segoeuib.ttf", 23)
F_SANS_BADGE = load_font("segoeuib.ttf", 25)
F_SANS_TAG = load_font("segoeuib.ttf", 19)
F_SANS_STEP_NUM = load_font("segoeuib.ttf", 26)
F_SANS_STEP_TITLE = load_font("segoeuib.ttf", 29)
F_SANS_STEP_DESC = load_font("segoeui.ttf", 22)
F_SANS_FOOTER = load_font("segoeuib.ttf", 25)


def draw_centered_text(draw: ImageDraw.ImageDraw, cx: float, cy: float, text: str, font, fill):
    draw.text((cx, cy), text, font=font, fill=fill, anchor="mm")


def draw_diamond_divider(draw: ImageDraw.ImageDraw, cx: int, cy: int, half_w: int, alpha: int = 210):
    col = (*C_GOLD, alpha)
    draw.line((cx - half_w, cy, cx - 18, cy), fill=col, width=2)
    draw.line((cx + 18, cy, cx + half_w, cy), fill=col, width=2)
    r = 7
    draw.polygon([(cx, cy - r), (cx + r, cy), (cx, cy + r), (cx - r, cy)], fill=(*C_GOLD_BRIGHT, alpha))


def build_backdrop() -> Image.Image:
    hero_path = PUBLIC_ASSETS / "textures" / "hero-editorial.webp"
    if hero_path.exists():
        src = Image.open(hero_path).convert("RGB")
        sc = max(W / src.width, H / src.height)
        nw, nh = int(round(src.width * sc)), int(round(src.height * sc))
        bg = src.resize((nw, nh), Image.Resampling.LANCZOS)
        ox = (nw - W) // 2
        oy = (nh - H) // 2
        bg = bg.crop((ox, oy, ox + W, oy + H))
        bg = ImageEnhance.Brightness(bg).enhance(0.56)
        bg = bg.filter(ImageFilter.GaussianBlur(radius=3))
    else:
        bg = Image.new("RGB", (W, H), C_BG)

    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    nx = (xx - W * 0.5) / (W * 0.68)
    ny = (yy - H * 0.45) / (H * 0.62)
    vignette = np.clip(1.0 - 0.52 * (nx * nx + ny * ny), 0.36, 1.0)[..., None]
    arr = np.asarray(bg, dtype=np.float32) * vignette

    # Soft golden ambient glow behind showcase & top crest
    spot1 = np.exp(-((xx - W * 0.5) ** 2 / (2 * 440 ** 2) + (yy - 860) ** 2 / (2 * 520 ** 2)))
    spot2 = np.exp(-((xx - W * 0.5) ** 2 / (2 * 300 ** 2) + (yy - 210) ** 2 / (2 * 220 ** 2)))
    arr[:, :, 0] += spot1 * 26.0 + spot2 * 22.0
    arr[:, :, 1] += spot1 * 19.0 + spot2 * 16.0
    arr[:, :, 2] += spot1 * 10.0 + spot2 * 8.0
    canvas = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB").convert("RGBA")

    # Subtle ambient golden bokeh accents in outer margins
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    for bx, by, r, a in (
        (115, 220, 34, 24),
        (1085, 260, 42, 22),
        (78, 920, 36, 18),
        (1122, 1140, 38, 18),
        (102, 1680, 30, 20),
        (1095, 1740, 28, 20),
    ):
        d.ellipse((bx - r, by - r, bx + r, by + r), fill=(*C_GOLD, a))
        d.ellipse((bx - r * 0.45, by - r * 0.45, bx + r * 0.45, by + r * 0.45), fill=(*C_GOLD_BRIGHT, a))

    # Perimeter champagne-gold frame & corner L-ticks
    m = 32
    d.rectangle((m, m, W - m, H - m), outline=(*C_GOLD, 110), width=2)
    tlen = 32
    for cx, cy, dx, dy in (
        (m, m, 1, 1),
        (W - m, m, -1, 1),
        (m, H - m, 1, -1),
        (W - m, H - m, -1, -1),
    ):
        d.line((cx, cy, cx + dx * tlen, cy), fill=(*C_GOLD_BRIGHT, 225), width=3)
        d.line((cx, cy, cx, cy + dy * tlen), fill=(*C_GOLD_BRIGHT, 225), width=3)

    return Image.alpha_composite(canvas, ov)


def load_sample_fit(
    filename: str,
    target_w: int,
    target_h: int,
    focus_y: float = 0.5,
    focus_x: float = 0.5,
    pre_crop_norm: tuple[float, float, float, float] | None = None,
) -> Image.Image:
    """
    Loads a photo from `sample/` with EXIF orientation applied, optionally applies a normalized
    pre-crop (x0, y0, x1, y1), and cover-crops cleanly to (target_w, target_h) anchored at (focus_x, focus_y).
    """
    im = ImageOps.exif_transpose(Image.open(SAMPLE_DIR / filename)).convert("RGB")
    if pre_crop_norm is not None:
        x0, y0, x1, y1 = pre_crop_norm
        im = im.crop((int(im.width * x0), int(im.height * y0), int(im.width * x1), int(im.height * y1)))
    sc = max(target_w / im.width, target_h / im.height)
    nw, nh = int(round(im.width * sc)), int(round(im.height * sc))
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    max_ox = max(0, nw - target_w)
    max_oy = max(0, nh - target_h)
    ox = int(round(max_ox * focus_x))
    oy = int(round(max_oy * focus_y))
    return im.crop((ox, oy, ox + target_w, oy + target_h))


def render_portrait_keepsake(
    frame_webp: str,
    photo_file: str,
    focus_y: float = 0.25,
    pre_crop_norm: tuple[float, float, float, float] | None = None,
) -> Image.Image:
    """Renders exact 1080x1350 Portrait keepsake (aperture: x=66, y=192, w=948, h=798)."""
    frame = Image.open(PUBLIC_ASSETS / "frames" / frame_webp).convert("RGBA")
    base = Image.new("RGBA", frame.size, (12, 12, 15, 255))
    photo = load_sample_fit(photo_file, 948, 798, focus_y=focus_y, pre_crop_norm=pre_crop_norm)
    base.paste(photo, (66, 192))
    return Image.alpha_composite(base, frame).convert("RGB")


def render_group_keepsake(frame_webp: str, photo_file: str, focus_y: float = 0.22) -> Image.Image:
    """Renders exact 1800x1200 Group (Wide 3:2) keepsake (aperture: x=76, y=154, w=1648, h=776)."""
    frame = Image.open(PUBLIC_ASSETS / "frames" / frame_webp).convert("RGBA")
    base = Image.new("RGBA", frame.size, (8, 17, 34, 255))
    photo = load_sample_fit(photo_file, 1648, 776, focus_y=focus_y)
    base.paste(photo, (76, 154))
    return Image.alpha_composite(base, frame).convert("RGB")


def render_strip_keepsake(frame_webp: str, slots: list[tuple[str, float]]) -> Image.Image:
    """Renders exact 760x2240 3-Shot Strip keepsake (3 slots: x=58, w=644, h=428, y=274/740/1206)."""
    frame = Image.open(PUBLIC_ASSETS / "frames" / frame_webp).convert("RGBA")
    base = Image.new("RGBA", frame.size, (8, 17, 34, 255))
    ys = (274, 740, 1206)
    for y_slot, (photo_file, focus_y) in zip(ys, slots):
        photo = load_sample_fit(photo_file, 644, 428, focus_y=focus_y)
        base.paste(photo, (58, y_slot))
    return Image.alpha_composite(base, frame).convert("RGB")


def paste_framed_card(
    canvas: Image.Image,
    img: Image.Image,
    x: int,
    y: int,
    w: int,
    h: int,
    label: str | None = None,
) -> Image.Image:
    """Pastes a keepsake card at (x, y, w, h) with soft drop shadow, thin gold rim, and clean caption below."""
    resized = img.convert("RGB").resize((w, h), Image.Resampling.LANCZOS)

    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.rounded_rectangle((x - 2, y + 10, x + w + 2, y + h + 14), radius=10, fill=(0, 0, 0, 170))
    sh = sh.filter(ImageFilter.GaussianBlur(radius=16))
    canvas = Image.alpha_composite(canvas, sh)

    canvas.paste(resized, (x, y))

    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    d.rectangle((x, y, x + w - 1, y + h - 1), outline=(*C_GOLD, 200), width=2)

    if label:
        draw_centered_text(d, x + w / 2, y + h + 21, label, F_SANS_TAG, (*C_GOLD_BRIGHT, 235))

    return Image.alpha_composite(canvas, ov)


def main():
    PROMO_DIR.mkdir(parents=True, exist_ok=True)
    canvas = build_backdrop()
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)

    # =========================================================================
    # 1. HEADER — Official SKSJ Crest & Gala Title (y = 58 .. 420)
    # =========================================================================
    crest = Image.open(PUBLIC_ASSETS / "icons" / "sksj-logo.png").convert("RGBA")
    ch = 114
    cw = int(round(crest.width * (ch / crest.height)))
    crest = crest.resize((cw, ch), Image.Resampling.LANCZOS)
    ov.alpha_composite(crest, (W // 2 - cw // 2, 58))

    draw_centered_text(d, W // 2, 198, "SKSJ  ANNUAL  DINNER  2026   ·   NIPAH @ EQ PLAZA", F_SANS_MICRO, (*C_GOLD, 245))
    draw_centered_text(d, W // 2, 266, "Digital Photobooth", F_SERIF_TITLE, (*C_CREAM, 255))
    draw_centered_text(d, W // 2, 330, "Abadikan Kenangan Indah Malam Ini", F_SERIF_SUB_I, (*C_GOLD_BRIGHT, 245))
    draw_diamond_divider(d, W // 2, 376, 260, alpha=210)

    draw_centered_text(
        d,
        W // 2,
        418,
        "CONTOH HASIL GAMBAR   ·   3 REKAAN EKSKLUSIF (NOIR · IVORY · NAVY)",
        F_SANS_SECTION,
        (*C_SAND, 240),
    )
    canvas = Image.alpha_composite(canvas, ov)

    # =========================================================================
    # 2. ARCHITECTURAL 4-CARD BENTO SHOWCASE — ALL 6 LATEST PHOTOS FROM `sample/`!
    #    - Timeless Ivory Portrait : photo_2026-04-05_00-58-04.jpg (2 cikgu champagne baju Melayu!)
    #    - Midnight Noir Portrait  : photo_2026-04-05_01-05-08.jpg (3 smiling cikgu burgundy/black!)
    #    - Midnight Navy Group 3:2 : photo_2026-04-05_00-58-46.jpg (5 cikgu group!)
    #    - Midnight Navy 3-Shot Strip:
    #        Slot 1: photo_2026-04-05_00-58-32.jpg (4 cikgu buffet!)
    #        Slot 2: photo_2026-04-05_00-58-10.jpg (cikgu berucap!)
    #        Slot 3: photo_2026-04-05_00-58-17.jpg (cikgu & child!)
    # =========================================================================
    x0 = 127
    y0 = 446

    img_ivory = render_portrait_keepsake("timeless-ivory-portrait.webp", "photo_2026-04-05_00-58-04.jpg", focus_y=0.14)
    img_noir = render_portrait_keepsake(
        "midnight-noir-portrait.webp",
        "photo_2026-04-05_01-05-08.jpg",
        focus_y=0.22,
        pre_crop_norm=(0.24, 0.14, 0.77, 0.78),
    )
    img_group = render_group_keepsake("midnight-navy-group.webp", "photo_2026-04-05_00-58-46.jpg", focus_y=0.22)
    img_strip = render_strip_keepsake(
        "midnight-navy-strip.webp",
        [
            ("photo_2026-04-05_00-58-32.jpg", 0.34),
            ("photo_2026-04-05_00-58-10.jpg", 0.00),
            ("photo_2026-04-05_00-58-17.jpg", 0.45),
        ],
    )

    canvas = paste_framed_card(canvas, img_ivory, x0, y0, 300, 375, label="Timeless Ivory  ·  Portrait")
    canvas = paste_framed_card(canvas, img_noir, x0 + 326, y0, 300, 375, label="Midnight Noir  ·  Portrait")
    canvas = paste_framed_card(canvas, img_group, x0, y0 + 425, 626, 417, label="Midnight Navy  ·  Group (Wide)")
    canvas = paste_framed_card(canvas, img_strip, x0 + 660, y0, 286, 842, label="Midnight Navy  ·  3-Shot Strip")

    # =========================================================================
    # 3. SHORT, SENIOR-FRIENDLY 4-STEP INSTRUCTIONS CARD (y = 1384 .. 1766)
    # =========================================================================
    inst = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    idraw = ImageDraw.Draw(inst)

    cx0, cy0, cx1, cy1 = 86, 1384, W - 86, 1766
    idraw.rounded_rectangle(
        (cx0, cy0, cx1, cy1),
        radius=26,
        fill=(18, 17, 21, 232),
        outline=(*C_GOLD, 185),
        width=2,
    )

    pw, ph = 520, 48
    idraw.rounded_rectangle(
        (W // 2 - pw // 2, cy0 - ph // 2, W // 2 + pw // 2, cy0 + ph // 2),
        radius=24,
        fill=(*C_GOLD, 255),
        outline=(*C_GOLD_BRIGHT, 255),
        width=2,
    )
    draw_centered_text(idraw, W // 2, cy0, "CARA GUNA  ·  4 LANGKAH MUDAH", F_SANS_BADGE, (18, 16, 14, 255))

    mid_x = W // 2
    mid_y = (cy0 + 34 + cy1 - 12) // 2
    idraw.line((mid_x, cy0 + 44, mid_x, cy1 - 22), fill=(*C_GOLD, 55), width=1)
    idraw.line((cx0 + 32, mid_y, cx1 - 32, mid_y), fill=(*C_GOLD, 55), width=1)

    steps = [
        (
            "1",
            "Klik Link di WhatsApp",
            ["Terus buka di pelayar telefon anda", "(Tak perlu muat turun / install app)"],
            cx0 + 34,
            cy0 + 48,
        ),
        (
            "2",
            "Pilih Frame & Gaya",
            ["Pilih Noir, Ivory atau Navy", "Portrait, Group atau 3-Shot Strip"],
            mid_x + 30,
            cy0 + 48,
        ),
        (
            "3",
            "Tekan Butang & Senyum!",
            ["Kiraan 3 saat automatik sebelum rakam", "(Boleh pilih gambar dari galeri juga)"],
            cx0 + 34,
            mid_y + 22,
        ),
        (
            "4",
            "Simpan & Kongsi",
            ['Tekan "SAVE PHOTO" terus ke galeri', 'Atau "SHARE MOMENT" ke WhatsApp'],
            mid_x + 30,
            mid_y + 22,
        ),
    ]

    for num, title, lines, sx, sy in steps:
        r = 24
        ncx, ncy = sx + r, sy + r + 4
        idraw.ellipse(
            (ncx - r, ncy - r, ncx + r, ncy + r),
            fill=(*C_GOLD, 255),
            outline=(*C_GOLD_BRIGHT, 255),
            width=2,
        )
        draw_centered_text(idraw, ncx, ncy, num, F_SANS_STEP_NUM, (16, 15, 13, 255))

        tx = sx + 64
        idraw.text((tx, sy + 2), title, font=F_SANS_STEP_TITLE, fill=(*C_CREAM, 255))
        for idx, line in enumerate(lines):
            idraw.text((tx, sy + 44 + idx * 30), line, font=F_SANS_STEP_DESC, fill=(*C_SAND, 240))

    # =========================================================================
    # 4. WARM FOOTER (y = 1796 .. 1868)
    # =========================================================================
    draw_centered_text(idraw, W // 2, 1806, "Good company. Beautiful memories.", F_SERIF_QUOTE_I, (*C_GOLD_BRIGHT, 235))
    draw_centered_text(
        idraw,
        W // 2,
        1852,
        "29 November 2026  ·  6:30 PM – 10:00 PM   |   Team BKGK SK Subang Jaya 2026",
        F_SANS_FOOTER,
        (*C_GOLD, 230),
    )

    final_img = Image.alpha_composite(canvas, inst).convert("RGB")

    out_jpg = PROMO_DIR / "sksj-2026-photobooth-poster.jpg"
    out_png = PROMO_DIR / "sksj-2026-photobooth-poster.png"
    final_img.save(out_jpg, format="JPEG", quality=94, optimize=True, progressive=True)
    final_img.save(out_png, format="PNG", optimize=True)

    print(f"Created poster JPG: {out_jpg} ({out_jpg.stat().st_size / 1024:.1f} KB)")
    print(f"Created poster PNG: {out_png} ({out_png.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
