"""
Floor-plan detection with classical computer vision (OpenCV).

Input: a scan / photo / PDF render of an architectural floor plan.
Output: room polygons, door and window segments in centimetres, plus the scale used.

Pipeline
  1. Grayscale, normalise size, binarise (walls are the darkest, thickest strokes).
  2. Keep thick strokes only (morphological opening) -> wall mask. Thin lines (text,
     dimensions, furniture, window glazing lines) disappear.
  3. Close the wall mask by about one door width so door and window gaps are sealed;
     enclosed free space then splits into rooms (connected components).
  4. Each room contour is simplified and squared to right angles.
  5. Gaps = closed walls minus walls. A gap with thin ink in it (glazing lines) is a
     window, an empty gap is a door / opening.
  6. Scale: the median wall thickness is taken as 15 cm (typical Indian internal
     brick wall incl. plaster), clamped so the plan is 5-40 m wide. The editor lets
     the user correct sizes, and the confidence tells the UI how much to trust it.

Building the HomePlan (walls shared between rooms, openings on walls) happens in the
web app with the shared TypeScript room model, so geometry rules live in one place.
"""
from __future__ import annotations

import io
from dataclasses import dataclass, field

import cv2
import numpy as np
from PIL import Image

WALL_CM = 15.0


@dataclass
class Detection:
    rooms: list[dict] = field(default_factory=list)
    openings: list[dict] = field(default_factory=list)
    px_per_cm: float = 1.0
    width_cm: float = 0.0
    height_cm: float = 0.0
    confidence: float = 0.0

    def to_json(self) -> dict:
        return {
            "rooms": self.rooms,
            "openings": self.openings,
            "pxPerCm": self.px_per_cm,
            "widthCm": self.width_cm,
            "heightCm": self.height_cm,
            "confidence": round(self.confidence, 2),
        }


def load_image(data: bytes) -> np.ndarray:
    """Bytes of PNG/JPG/WebP/PDF -> grayscale uint8 image."""
    if data[:4] == b"%PDF":
        import pypdfium2 as pdfium

        pdf = pdfium.PdfDocument(data)
        page = pdf[0]
        pil = page.render(scale=2.5).to_pil()
    else:
        pil = Image.open(io.BytesIO(data))
    pil = pil.convert("L")
    return np.array(pil)


def _odd(n: float) -> int:
    n = max(3, int(round(n)))
    return n if n % 2 else n + 1


def _square_polygon(pts: np.ndarray, tol: float) -> list[tuple[float, float]]:
    """Snap a simplified contour to horizontal/vertical edges (most plans are rectilinear)."""
    pts = pts.reshape(-1, 2).astype(float)
    n = len(pts)
    if n < 4:
        x, y, w, h = cv2.boundingRect(pts.astype(np.int32))
        return [(x, y), (x + w, y), (x + w, y + h), (x, y + h)]
    out = pts.copy()
    for i in range(n):
        a = out[i]
        b = out[(i + 1) % n]
        if abs(a[0] - b[0]) < abs(a[1] - b[1]):  # mostly vertical edge
            m = (a[0] + b[0]) / 2
            out[i][0] = m
            out[(i + 1) % n][0] = m
        else:
            m = (a[1] + b[1]) / 2
            out[i][1] = m
            out[(i + 1) % n][1] = m
    # drop collinear / duplicate points
    clean: list[tuple[float, float]] = []
    for i in range(n):
        p = out[i - 1]
        c = out[i]
        q = out[(i + 1) % n]
        if np.hypot(*(c - p)) < tol:
            continue
        collinear = (abs(p[0] - c[0]) < 1 and abs(c[0] - q[0]) < 1) or (abs(p[1] - c[1]) < 1 and abs(c[1] - q[1]) < 1)
        if not collinear:
            clean.append((float(c[0]), float(c[1])))
    if len(clean) < 4:
        x, y, w, h = cv2.boundingRect(pts.astype(np.int32))
        return [(x, y), (x + w, y), (x + w, y + h), (x, y + h)]
    return clean


def detect(gray: np.ndarray) -> Detection:
    h0, w0 = gray.shape
    scale = 1600.0 / max(h0, w0)
    if scale < 1:
        gray = cv2.resize(gray, (int(w0 * scale), int(h0 * scale)), interpolation=cv2.INTER_AREA)
    h, w = gray.shape
    blur = cv2.GaussianBlur(gray, (3, 3), 0)
    _, ink = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)

    # 1. Wall thickness from the distance transform of ink.
    dist = cv2.distanceTransform(ink, cv2.DIST_L2, 5)
    strong = dist[dist >= 2.0]
    if strong.size < 50:
        return Detection(confidence=0.0)
    # thick strokes are the upper part of the distribution
    thick_r = float(np.percentile(strong, 90))
    wall_px = max(4.0, thick_r * 2.0)

    # 2. Wall mask = strokes at least ~60% of wall thickness.
    k = _odd(wall_px * 0.6)
    walls = cv2.morphologyEx(ink, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (k, k)))
    walls = cv2.dilate(walls, cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3)))

    px_per_cm = wall_px / WALL_CM
    # Keep the overall plan size plausible (5 m .. 40 m across).
    ys, xs = np.nonzero(walls)
    if xs.size == 0:
        return Detection(confidence=0.0)
    span_px = max(xs.max() - xs.min(), ys.max() - ys.min())
    span_cm = span_px / px_per_cm
    if span_cm > 4000:
        px_per_cm = span_px / 4000
    elif span_cm < 500:
        px_per_cm = span_px / 500

    # 3. Seal door/window gaps (up to ~3 m) so free space splits into rooms. Closing
    #    along one axis also fills corridors between parallel walls, so only fills
    #    that are about one wall thick (a gap *in* a wall) are kept.
    gap_px = _odd(300 * px_per_cm)
    seal = np.zeros_like(walls)
    gap_parts: list[tuple[int, int, int, int, np.ndarray]] = []
    run = _odd(wall_px * 3)
    for horizontal in (True, False):
        # Only walls running in this direction (strokes longer than 3 wall thicknesses),
        # so closing joins collinear wall pieces and never two parallel walls.
        dir_walls = cv2.morphologyEx(walls, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (run, 1) if horizontal else (1, run)))
        kern = cv2.getStructuringElement(cv2.MORPH_RECT, (gap_px, 1) if horizontal else (1, gap_px))
        fill = cv2.subtract(cv2.morphologyEx(dir_walls, cv2.MORPH_CLOSE, kern), walls)
        fill = cv2.morphologyEx(fill, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3)))
        fn, flabels, fstats, _ = cv2.connectedComponentsWithStats(fill, connectivity=8)
        for i in range(1, fn):
            x, y, bw, bh, _area = fstats[i]
            across = bh if horizontal else bw
            along = bw if horizontal else bh
            if across > wall_px * 2.2 or along < 40 * px_per_cm:
                continue
            region = flabels[y : y + bh, x : x + bw] == i
            seal[y : y + bh, x : x + bw][region] = 255
            gap_parts.append((x, y, bw, bh, region))
    # Second pass: door gaps next to a wall junction have a collinear wall on one side
    # only. Seal those when a door swing (thin arc ink) is drawn beside the gap, which
    # tells a door apart from a corridor meeting a wall.
    thin_all = cv2.subtract(ink, walls)
    for horizontal in (True, False):
        kern = cv2.getStructuringElement(cv2.MORPH_RECT, (gap_px, 1) if horizontal else (1, gap_px))
        dir_walls = cv2.morphologyEx(walls, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (run, 1) if horizontal else (1, run)))
        band = cv2.dilate(dir_walls, kern)  # in line with a wall running this way
        fill = cv2.subtract(cv2.subtract(cv2.morphologyEx(walls, cv2.MORPH_CLOSE, kern), walls), seal)
        fill = cv2.bitwise_and(fill, band)
        fill = cv2.morphologyEx(fill, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3)))
        fn, flabels, fstats, _ = cv2.connectedComponentsWithStats(fill, connectivity=8)
        for i in range(1, fn):
            x, y, bw, bh, _area = fstats[i]
            across = bh if horizontal else bw
            along = bw if horizontal else bh
            if across > wall_px * 2.2 or along < 55 * px_per_cm or along > 135 * px_per_cm:
                continue
            if horizontal:
                y0, y1, x0, x1 = max(0, y - along), min(h, y + bh + along), x, x + bw
            else:
                y0, y1, x0, x1 = y, y + bh, max(0, x - along), min(w, x + bw + along)
            arc = int((thin_all[y0:y1, x0:x1] > 0).sum())
            if arc < along * 0.35:
                continue
            region = flabels[y : y + bh, x : x + bw] == i
            seal[y : y + bh, x : x + bw][region] = 255
            gap_parts.append((x, y, bw, bh, region))
    closed = cv2.bitwise_or(walls, seal)

    free = cv2.bitwise_not(closed)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(free, connectivity=4)
    min_area_px = (150 * px_per_cm) ** 2 * 0.5  # ~1.1 m² minimum
    rooms: list[dict] = []
    for i in range(1, n):
        x, y, bw, bh, area = stats[i]
        if x <= 1 or y <= 1 or x + bw >= w - 1 or y + bh >= h - 1:
            continue  # outside the building
        if area < min_area_px:
            continue
        mask = (labels == i).astype(np.uint8) * 255
        cnts, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        if not cnts:
            continue
        c = max(cnts, key=cv2.contourArea)
        approx = cv2.approxPolyDP(c, 0.012 * cv2.arcLength(c, True), True)
        poly = _square_polygon(approx, tol=wall_px)
        # rooms are drawn to the wall centreline: grow by half a wall
        half = wall_px / 2
        cx = sum(p[0] for p in poly) / len(poly)
        cy = sum(p[1] for p in poly) / len(poly)
        grown = [(p[0] + (half if p[0] > cx else -half), p[1] + (half if p[1] > cy else -half)) for p in poly]
        rooms.append({"polygon": [{"x": round(px / px_per_cm), "y": round(py / px_per_cm)} for px, py in grown], "areaCm2": float(area) / (px_per_cm**2)})

    # 4. Openings = the sealed gaps. Thin ink inside (glazing lines) means a window.
    thin_ink = cv2.subtract(ink, walls)
    openings: list[dict] = []
    for x, y, bw, bh, region in gap_parts:
        length_cm = max(bw, bh) / px_per_cm
        if length_cm < 55 or length_cm > 320:
            continue
        ink_ratio = float((thin_ink[y : y + bh, x : x + bw][region] > 0).mean()) if region.any() else 0.0
        kind = "window" if ink_ratio > 0.12 else ("door" if length_cm <= 130 else "opening")
        if bw >= bh:
            a = (x, y + bh / 2)
            b = (x + bw, y + bh / 2)
        else:
            a = (x + bw / 2, y)
            b = (x + bw / 2, y + bh)
        openings.append(
            {
                "kind": kind,
                "a": {"x": round(a[0] / px_per_cm), "y": round(a[1] / px_per_cm)},
                "b": {"x": round(b[0] / px_per_cm), "y": round(b[1] / px_per_cm)},
            }
        )

    # Confidence: rooms found, openings found, how much of the plan they explain.
    covered = sum(r["areaCm2"] for r in rooms)
    bbox_cm2 = (span_px / px_per_cm) ** 2
    conf = 0.0
    if rooms:
        conf = 0.45 + min(0.35, covered / max(bbox_cm2, 1) * 0.6) + (0.2 if openings else 0.0)
    for r in rooms:
        r.pop("areaCm2", None)
    return Detection(rooms=rooms, openings=openings, px_per_cm=round(px_per_cm * (1 / scale if scale < 1 else 1), 4), width_cm=round(w / px_per_cm), height_cm=round(h / px_per_cm), confidence=min(conf, 0.95))


def detect_bytes(data: bytes) -> Detection:
    return detect(load_image(data))
