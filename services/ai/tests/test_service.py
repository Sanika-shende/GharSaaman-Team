import io

import cv2
import numpy as np
from fastapi.testclient import TestClient
from PIL import Image

from app import floorplan
from app.main import app

client = TestClient(app)

WALL = 18  # px; with 15 cm walls -> 1.2 px per cm


def synthetic_plan() -> bytes:
    """Two rooms side by side, a door gap in the shared wall, a window with glazing lines."""
    img = np.full((700, 1100), 255, np.uint8)
    # outer box 60..1040 x 60..640, shared wall at x=620
    cv2.rectangle(img, (60, 60), (1040, 640), 0, WALL)
    cv2.line(img, (620, 60), (620, 640), 0, WALL)
    # door gap (~100 cm = 120 px) in shared wall
    cv2.rectangle(img, (620 - WALL, 300), (620 + WALL, 420), 255, -1)
    cv2.ellipse(img, (620, 300), (120, 120), 0, 0, 90, 0, 1)  # swing arc (thin)
    # window gap (~150 cm = 180 px) in top wall with two thin glazing lines
    cv2.rectangle(img, (250, 60 - WALL), (430, 60 + WALL), 255, -1)
    cv2.line(img, (250, 56), (430, 56), 0, 2)
    cv2.line(img, (250, 64), (430, 64), 0, 2)
    cv2.putText(img, "LIVING 15'x18'", (200, 350), cv2.FONT_HERSHEY_SIMPLEX, 0.8, 0, 2)
    ok, buf = cv2.imencode(".png", img)
    return buf.tobytes()


def test_health():
    r = client.get("/health")
    assert r.status_code == 200 and r.json()["ok"] is True


def test_floorplan_detects_rooms_doors_windows():
    det = floorplan.detect_bytes(synthetic_plan())
    assert len(det.rooms) == 2
    kinds = sorted(o["kind"] for o in det.openings)
    assert "door" in kinds
    assert "window" in kinds
    # scale from 18 px walls at 15 cm -> ~1.2 px/cm, so the left room is ~460 cm wide
    left = min(det.rooms, key=lambda r: min(p["x"] for p in r["polygon"]))
    xs = [p["x"] for p in left["polygon"]]
    assert 400 < max(xs) - min(xs) < 520
    assert det.confidence > 0.5


def test_floorplan_endpoint():
    r = client.post("/v1/floorplan", files={"image": ("plan.png", synthetic_plan(), "image/png")})
    assert r.status_code == 200
    body = r.json()
    assert len(body["rooms"]) == 2 and body["provider"] == "opencv"


def test_floorplan_blank_image_returns_note():
    buf = io.BytesIO()
    Image.new("L", (400, 300), 255).save(buf, "PNG")
    r = client.post("/v1/floorplan", files={"image": ("blank.png", buf.getvalue(), "image/png")})
    assert r.status_code == 200 and r.json()["rooms"] == []


def _photo() -> bytes:
    img = Image.new("RGB", (900, 600), (205, 198, 188))
    px = img.load()
    for x in range(330, 600):  # bright window
        for y in range(150, 380):
            px[x, y] = (250, 252, 255)
    buf = io.BytesIO()
    img.save(buf, "JPEG")
    return buf.getvalue()


def test_wallscan_finds_window():
    r = client.post("/v1/wallscan", files={"image": ("wall.jpg", _photo(), "image/jpeg")})
    assert r.status_code == 200
    ops = r.json()["openings"]
    assert any(o["kind"] == "window" for o in ops)
    w = next(o for o in ops if o["kind"] == "window")
    assert 0.3 < w["offsetPct"] < 0.42 and 0.25 < w["widthPct"] < 0.35


def test_redesign_mock_returns_images():
    r = client.post("/v1/redesign", files={"image": ("room.jpg", _photo(), "image/jpeg")}, data={"style": "luxe", "count": "2"})
    assert r.status_code == 200
    body = r.json()
    assert len(body["images"]) == 2 and body["provider"] == "mock"


def test_inpaint_requires_mask():
    r = client.post("/v1/redesign", files={"image": ("room.jpg", _photo(), "image/jpeg")}, data={"mode": "inpaint"})
    assert r.status_code == 422


def test_inpaint_changes_only_masked_area():
    mask = Image.new("L", (900, 600), 0)
    for x in range(0, 300):
        for y in range(0, 600):
            mask.putpixel((x, y), 255)
    mb = io.BytesIO()
    mask.save(mb, "PNG")
    r = client.post("/v1/redesign", files={"image": ("room.jpg", _photo(), "image/jpeg"), "mask": ("m.png", mb.getvalue(), "image/png")}, data={"mode": "inpaint", "count": "1"})
    assert r.status_code == 200
    import base64

    out = np.array(Image.open(io.BytesIO(base64.b64decode(r.json()["images"][0]))).convert("RGB")).astype(int)
    src = np.array(Image.open(io.BytesIO(_photo())).convert("RGB")).astype(int)
    left = np.abs(out[:, :250] - src[:, :250]).mean()
    right = np.abs(out[:, 400:] - src[:, 400:]).mean()
    assert left > 15 and right < 3


def test_token_required_when_set(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_TOKEN", "secret")
    r = client.post("/v1/wallscan", files={"image": ("wall.jpg", _photo(), "image/jpeg")})
    assert r.status_code == 401
    r = client.post("/v1/wallscan", files={"image": ("wall.jpg", _photo(), "image/jpeg")}, headers={"authorization": "Bearer secret"})
    assert r.status_code == 200


def test_corridor_between_parallel_walls_is_not_filled():
    """A 1 m passage between two rooms must stay a room, not be sealed as a 'gap'."""
    img = np.full((800, 1200), 255, np.uint8)
    cv2.rectangle(img, (60, 60), (1140, 740), 0, WALL)
    cv2.line(img, (60, 360), (1140, 360), 0, WALL)  # passage top wall
    cv2.line(img, (60, 480), (1140, 480), 0, WALL)  # passage bottom wall (120 px = 1 m)
    cv2.line(img, (600, 60), (600, 360), 0, WALL)
    cv2.rectangle(img, (300, 360 - WALL), (400, 360 + WALL), 255, -1)  # door into passage
    ok, buf = cv2.imencode(".png", img)
    det = floorplan.detect_bytes(buf.tobytes())
    assert len(det.rooms) == 4  # two rooms on top, passage, big room below


def test_sample_2bhk_plan_finds_all_rooms():
    """The sample plan shipped with the web app (apps/web/public/samples)."""
    from pathlib import Path

    p = Path(__file__).resolve().parents[3] / "apps/web/public/samples/sample-2bhk-plan.png"
    det = floorplan.detect_bytes(p.read_bytes())
    assert len(det.rooms) == 7
    assert sum(o["kind"] == "window" for o in det.openings) >= 4
    assert sum(o["kind"] == "door" for o in det.openings) >= 4
