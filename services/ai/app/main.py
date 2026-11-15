"""
GharSaaman AI service.

  GET  /health          -> {"ok": true, "provider": "mock"}
  POST /v1/floorplan    -> rooms / doors / windows detected in a plan image or PDF
  POST /v1/wallscan     -> doors / windows in a photo of one wall
  POST /v1/redesign     -> restyle, inpaint (with mask) or stage a room photo

The web app calls these synchronously from its own job runner; scale this service
horizontally behind a load balancer (it keeps no state).
"""
from __future__ import annotations

import base64
import logging
import os

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, UploadFile

from . import floorplan, wallscan
from .providers import RedesignRequest, get_provider

log = logging.getLogger("gharsaaman.ai")
app = FastAPI(title="GharSaaman AI", version="0.1.0")
MAX_BYTES = 25 * 1024 * 1024


def auth(authorization: str | None = Header(default=None)) -> None:
    token = os.getenv("AI_SERVICE_TOKEN", "")
    if token and authorization != f"Bearer {token}":
        raise HTTPException(status_code=401, detail="Bad token")


async def _read(f: UploadFile) -> bytes:
    data = await f.read()
    if not data:
        raise HTTPException(422, "Empty file")
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "File too large")
    return data


@app.get("/health")
def health() -> dict:
    return {"ok": True, "provider": os.getenv("AI_PROVIDER", "mock")}


@app.post("/v1/floorplan", dependencies=[Depends(auth)])
async def detect_floorplan(image: UploadFile = File(...)) -> dict:
    data = await _read(image)
    try:
        det = floorplan.detect_bytes(data)
    except Exception as e:  # unreadable image etc.
        log.exception("floorplan failed")
        raise HTTPException(422, f"Could not read this plan: {e}") from e
    out = det.to_json()
    out["provider"] = "opencv"
    if not det.rooms:
        out["note"] = "We could not find closed rooms. Try a sharper scan, or draw the rooms over your plan."
    elif det.confidence < 0.6:
        out["note"] = "Check the walls and sizes: parts of this plan were hard to read."
    return out


@app.post("/v1/wallscan", dependencies=[Depends(auth)])
async def scan_wall(image: UploadFile = File(...)) -> dict:
    openings = wallscan.scan(await _read(image))
    return {"openings": openings, "provider": "opencv", "note": None if openings else "No doors or windows found. Add them by hand if there are any."}


@app.post("/v1/redesign", dependencies=[Depends(auth)])
async def redesign(
    image: UploadFile = File(...),
    mask: UploadFile | None = File(default=None),
    mode: str = Form("redesign"),
    style: str = Form("modern-indian"),
    prompt: str = Form(""),
    negative: str = Form(""),
    room_type: str = Form("living"),
    strength: float = Form(0.6),
    count: int = Form(3),
) -> dict:
    if mode not in ("redesign", "inpaint", "stage"):
        raise HTTPException(422, "mode must be redesign, inpaint or stage")
    if mode == "inpaint" and mask is None:
        raise HTTPException(422, "inpaint needs a mask")
    req = RedesignRequest(
        image=await _read(image),
        mask=await _read(mask) if mask is not None else None,
        mode=mode,  # type: ignore[arg-type]
        style=style,
        prompt=prompt,
        negative=negative,
        room_type=room_type,
        strength=max(0.1, min(1.0, strength)),
        count=max(1, min(4, count)),
    )
    provider = get_provider()
    try:
        images, note = provider.generate(req)
    except Exception as e:
        log.exception("generation failed")
        raise HTTPException(502, f"Image provider failed: {e}") from e
    return {"images": [base64.b64encode(b).decode() for b in images], "provider": provider.name, "note": note}
