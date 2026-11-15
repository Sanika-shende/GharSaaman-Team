"""
Find doors and windows in a photo of one wall (taken square-on).

Windows in daylight are the brightest large rectangles; doors are tall rectangles that
touch the floor line. Results are fractions of the photo width/height so the web app
can map them onto the wall's real length and height. The user then drags to adjust.
"""
from __future__ import annotations

import io

import cv2
import numpy as np
from PIL import Image


def scan(data: bytes) -> list[dict]:
    img = np.array(Image.open(io.BytesIO(data)).convert("RGB"))
    h0, w0 = img.shape[:2]
    s = 900.0 / max(h0, w0)
    if s < 1:
        img = cv2.resize(img, (int(w0 * s), int(h0 * s)), interpolation=cv2.INTER_AREA)
    h, w = img.shape[:2]
    gray = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)
    out: list[dict] = []

    # Windows: bright blobs well above the floor.
    thr = max(200, int(np.percentile(gray, 92)))
    bright = (gray >= thr).astype(np.uint8) * 255
    bright = cv2.morphologyEx(bright, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_RECT, (15, 15)))
    cnts, _ = cv2.findContours(bright, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    for c in cnts:
        x, y, bw, bh = cv2.boundingRect(c)
        if bw * bh < 0.02 * w * h or bw < 0.08 * w:
            continue
        fill = cv2.contourArea(c) / float(bw * bh)
        if fill < 0.55:
            continue
        if y + bh > 0.92 * h:  # touches the floor: probably a door to a bright room / balcony
            out.append({"kind": "door", "offsetPct": x / w, "widthPct": bw / w, "sillPct": 0.0, "heightPct": min(1.0, bh / h)})
        else:
            out.append({"kind": "window", "offsetPct": x / w, "widthPct": bw / w, "sillPct": max(0.0, 1 - (y + bh) / h), "heightPct": bh / h})

    # Doors: tall dark-ish rectangles from strong vertical edges that reach the floor.
    edges = cv2.Canny(cv2.GaussianBlur(gray, (5, 5), 0), 40, 120)
    edges = cv2.dilate(edges, np.ones((3, 3), np.uint8))
    cnts, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    for c in cnts:
        x, y, bw, bh = cv2.boundingRect(c)
        if bh < 0.55 * h or bw < 0.1 * w or bw > 0.45 * w or y + bh < 0.9 * h:
            continue
        if bh / max(bw, 1) < 1.6:
            continue
        if any(abs(o["offsetPct"] - x / w) < 0.05 for o in out):
            continue
        out.append({"kind": "door", "offsetPct": x / w, "widthPct": bw / w, "sillPct": 0.0, "heightPct": min(1.0, bh / h)})

    out.sort(key=lambda o: o["offsetPct"])
    return [{k: (round(v, 3) if isinstance(v, float) else v) for k, v in o.items()} for o in out[:4]]
