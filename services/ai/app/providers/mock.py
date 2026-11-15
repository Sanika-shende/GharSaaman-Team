"""
Offline provider: no model, deterministic image processing so the whole product can be
run and tested without GPUs or API keys.

  redesign: colour-grades the room toward the style palette with local contrast.
  inpaint:  re-textures only the painted area (e.g. a wall) with the style's
            feature material (fluted slats, panels), keeping light and shadow.
  stage:    adds a soft rug and furniture blocks to an empty floor.
"""
from __future__ import annotations

import io

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

from .base import RedesignRequest

PALETTES = {
    "modern-indian": ["#5B3A22", "#C9A36A", "#F3ECE2", "#8C4A2F"],
    "japandi": ["#D8C3A5", "#EAE0D5", "#8E8D8A", "#5E503F"],
    "luxe": ["#2B2B2B", "#B08D57", "#E6E1DA", "#4A3B52"],
    "minimal": ["#F2EEE9", "#C8A27A", "#9C6B43", "#3A3A3A"],
    "boho": ["#C76B4A", "#E9C46A", "#8AB17D", "#F4E9DC"],
    "contemporary": ["#A3B18A", "#DAD7CD", "#588157", "#344E41"],
    "industrial": ["#6C6C6C", "#2F2F2F", "#A0522D", "#D9D9D9"],
}


def _rgb(hex_: str) -> np.ndarray:
    return np.array([int(hex_[i : i + 2], 16) for i in (1, 3, 5)], dtype=np.float32)


def _png(img: Image.Image) -> bytes:
    buf = io.BytesIO()
    img.save(buf, format="PNG", optimize=True)
    return buf.getvalue()


def _grade(img: Image.Image, color: np.ndarray, amount: float, sat: float) -> Image.Image:
    a = np.asarray(img).astype(np.float32)
    lum = a.mean(axis=2, keepdims=True)
    a = lum + (a - lum) * sat
    a = a * (1 - amount) + (lum / 255.0) * color * amount * 1.15 + amount * 18
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def _slats(size: tuple[int, int], color: str, step: int) -> Image.Image:
    w, h = size
    tex = Image.new("RGB", size, color)
    d = ImageDraw.Draw(tex)
    dark = tuple(int(c * 0.62) for c in _rgb(color))
    light = tuple(min(255, int(c * 1.12)) for c in _rgb(color))
    for x in range(0, w, step):
        d.rectangle([x, 0, x + max(1, step // 5), h], fill=dark)
        d.rectangle([x + step // 3, 0, x + step // 3 + max(1, step // 6), h], fill=light)
    return tex


class MockProvider:
    name = "mock"

    def generate(self, req: RedesignRequest) -> tuple[list[bytes], str | None]:
        src = ImageOps.exif_transpose(Image.open(io.BytesIO(req.image))).convert("RGB")
        src.thumbnail((1280, 1280))
        pal = PALETTES.get(req.style, PALETTES["modern-indian"])
        out: list[bytes] = []
        for i in range(max(1, min(4, req.count))):
            c = _rgb(pal[i % len(pal)])
            if req.mode == "inpaint" and req.mask:
                m = Image.open(io.BytesIO(req.mask)).convert("L").resize(src.size)
                m = m.point(lambda v: 255 if v > 127 else 0).filter(ImageFilter.GaussianBlur(3))
                feature = _slats(src.size, pal[(i + (1 if i else 0)) % len(pal)], step=max(8, src.size[0] // (60 + 10 * i)))
                shade = ImageOps.grayscale(src).filter(ImageFilter.GaussianBlur(6))
                lit = Image.blend(feature, Image.merge("RGB", [shade] * 3), 0.35)
                img = Image.composite(lit, src, m)
            elif req.mode == "stage":
                img = _grade(src, c, 0.12, 1.0)
                d = ImageDraw.Draw(img, "RGBA")
                w, h = img.size
                rug = tuple(int(v) for v in _rgb(pal[(i + 2) % len(pal)])) + (190,)
                d.ellipse([w * 0.22, h * 0.72, w * 0.78, h * 0.95], fill=rug)
                sofa = tuple(int(v) for v in _rgb(pal[(i + 1) % len(pal)])) + (235,)
                d.rounded_rectangle([w * 0.28, h * 0.58, w * 0.72, h * 0.78], radius=int(h * 0.03), fill=sofa)
                d.rounded_rectangle([w * 0.30, h * 0.52, w * 0.70, h * 0.62], radius=int(h * 0.03), fill=sofa)
            else:
                strength = max(0.15, min(0.6, req.strength * 0.5 + 0.06 * i))
                img = _grade(src, c, strength, 1.08 - 0.08 * i)
                img = img.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=3))
            out.append(_png(img))
        return out, "Demo provider: images are processed locally (no AI model). Set AI_PROVIDER=replicate for photoreal results."
