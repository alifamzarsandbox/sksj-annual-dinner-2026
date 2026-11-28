"""
Asset Refinement, Alpha Extraction & Transparency Verification Pipeline
Processes AI-generated editorial artwork into lightweight, production-grade
WebP/PNG assets with verified genuine alpha transparency.
"""
from pathlib import Path
import numpy as np
from PIL import Image

ARTIFACT_DIR = Path(r"C:\Users\alifa\.gemini\antigravity\brain\f06731f5-4c11-455d-8fe5-166c710e8164")
PUBLIC_ASSETS = Path(r"c:\Users\alifa\Desktop\HOME-L14\AG\photobooth-dinner\public\assets")
TEXTURES_DIR = PUBLIC_ASSETS / "textures"
ORNAMENTS_DIR = PUBLIC_ASSETS / "ornaments"

TEXTURES_DIR.mkdir(parents=True, exist_ok=True)
ORNAMENTS_DIR.mkdir(parents=True, exist_ok=True)


def process_hero():
    src = ARTIFACT_DIR / "hero_editorial_v2_1795857105005.jpg"
    img = Image.open(src).convert("RGB")
    img.thumbnail((1600, 1000), Image.Resampling.LANCZOS)
    out = TEXTURES_DIR / "hero-editorial.webp"
    img.save(out, "WEBP", quality=82, method=6)
    print(f"[OK] hero-editorial.webp -> {img.size}, {out.stat().st_size / 1024:.1f} KB")


def process_paper():
    src = ARTIFACT_DIR / "paper_ivory_texture_1795857100824.jpg"
    img = Image.open(src).convert("RGB")
    img = img.resize((1024, 1024), Image.Resampling.LANCZOS)
    # Harmonize slightly toward warm ivory #EFE5D5 while keeping authentic cotton fibers
    arr = np.asarray(img, dtype=np.float32)
    mean = arr.mean(axis=(0, 1), keepdims=True)
    target = np.array([[[239.0, 229.0, 213.0]]], dtype=np.float32)
    arr = np.clip(arr + (target - mean) * 0.45, 0, 255).astype(np.uint8)
    out = TEXTURES_DIR / "paper-ivory-texture.webp"
    Image.fromarray(arr).save(out, "WEBP", quality=80, method=6)
    print(f"[OK] paper-ivory-texture.webp -> 1024x1024, {out.stat().st_size / 1024:.1f} KB")


def process_golden_glow():
    src = ARTIFACT_DIR / "golden_hour_glow_subtle_1795857108809.jpg"
    img = Image.open(src).convert("RGB")
    # Make a clean portrait 900x1125 RGBA perimeter glow with guaranteed 0 alpha in center
    img = img.resize((900, 1125), Image.Resampling.LANCZOS)
    arr = np.asarray(img, dtype=np.float32) / 255.0

    # Luminance drives alpha; pure black becomes genuinely transparent
    lum = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
    alpha = np.clip((lum - 0.045) / 0.72, 0.0, 1.0)

    # Enforce clear photographic center ellipse (faces remain 100% untouched)
    h, w = lum.shape
    yy, xx = np.mgrid[0:h, 0:w]
    nx = (xx - w / 2.0) / (w * 0.44)
    ny = (yy - h / 2.0) / (h * 0.44)
    dist = np.sqrt(nx * nx + ny * ny)
    # 0 inside dist < 0.78, smoothly ramps to 1 at edge
    ring_mask = np.clip((dist - 0.78) / 0.34, 0.0, 1.0)
    ring_mask = ring_mask * ring_mask * (3.0 - 2.0 * ring_mask)
    alpha = alpha * ring_mask * 0.58

    # Warm champagne pigment (#E6CA98) so blending never muddies dark shadows
    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    rgba[:, :, 0] = 232
    rgba[:, :, 1] = 204
    rgba[:, :, 2] = 152
    rgba[:, :, 3] = np.clip(alpha * 255.0, 0, 255).astype(np.uint8)

    # Verify genuine transparency in the central photographic area
    center_crop = rgba[int(h * 0.28):int(h * 0.72), int(w * 0.28):int(w * 0.72), 3]
    assert int(center_crop.max()) == 0, f"Center not fully transparent! max={center_crop.max()}"

    out = TEXTURES_DIR / "golden-hour-glow.webp"
    Image.fromarray(rgba, "RGBA").save(out, "WEBP", quality=82, method=6)
    print(
        f"[OK] golden-hour-glow.webp -> {w}x{h} RGBA, center max alpha={center_crop.max()}, "
        f"edge max alpha={rgba[:, :, 3].max()}, {out.stat().st_size / 1024:.1f} KB"
    )


def process_deco_corner():
    src = ARTIFACT_DIR / "ornament_deco_corner_v3_1795857115451.jpg"
    img = Image.open(src).convert("RGB")
    arr = np.asarray(img, dtype=np.float32) / 255.0
    lum = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]

    # Crop to balanced top-left ornament square (first 62% of width/height captures the
    # full stepped corner + nested lozenge + clean chamfered triple arms)
    h, w = lum.shape
    side = int(min(h, w) * 0.62)
    crop = lum[:side, :side]

    # Trim outer empty black margin cleanly to get tight flush alignment
    ys, xs = np.where(crop > 0.12)
    y0, x0 = max(0, int(ys.min()) - 6), max(0, int(xs.min()) - 6)
    span = min(side - y0, side - x0)
    sq = crop[y0:y0 + span, x0:x0 + span]

    # Resize cleanly to 420x420
    sq_img = Image.fromarray((np.clip(sq, 0, 1) * 255).astype(np.uint8)).resize(
        (420, 420), Image.Resampling.LANCZOS
    )
    sq_f = np.asarray(sq_img, dtype=np.float32) / 255.0

    # Crisp alpha curve removing pure black background with zero halo
    alpha = np.clip((sq_f - 0.08) / 0.58, 0.0, 1.0)

    # Gently taper the far right & far bottom straight arm ends so they blend seamlessly
    # with our precision vector hairline frame rules
    n = 420
    fade = np.ones((n, n), dtype=np.float32)
    taper = np.linspace(1.0, 0.0, 64, dtype=np.float32)
    fade[:, n - 64:] *= taper[None, :]
    fade[n - 64:, :] *= taper[:, None]
    alpha = alpha * fade

    # Pure champagne-gold (#D9BD8C) RGBA
    rgba = np.zeros((n, n, 4), dtype=np.uint8)
    rgba[:, :, 0] = 217
    rgba[:, :, 1] = 189
    rgba[:, :, 2] = 140
    rgba[:, :, 3] = np.clip(alpha * 255.0, 0, 255).astype(np.uint8)

    # Verify interior photographic area (lower-right quadrant of corner tile) is genuinely transparent
    interior = rgba[240:, 240:, 3]
    assert int(interior.max()) == 0, f"Corner interior not transparent! max={interior.max()}"

    out = ORNAMENTS_DIR / "ornament-deco-corner.png"
    Image.fromarray(rgba, "RGBA").save(out, "PNG", optimize=True)
    print(
        f"[OK] ornament-deco-corner.png -> {n}x{n} RGBA, interior max alpha={interior.max()}, "
        f"{out.stat().st_size / 1024:.1f} KB"
    )


if __name__ == "__main__":
    process_hero()
    process_paper()
    process_golden_glow()
    process_deco_corner()
    print("All luxury visual assets processed and transparency-verified.")
