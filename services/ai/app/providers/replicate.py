"""
Replicate provider (https://replicate.com). Models are configurable so you can swap in
whichever interior / ControlNet / inpainting model gives the best results:

  REPLICATE_API_TOKEN=r8_...
  REPLICATE_MODEL_REDESIGN=owner/model:version   # img2img with structure preservation
  REPLICATE_MODEL_INPAINT=owner/model:version    # image + mask + prompt
  REPLICATE_MODEL_STAGE=owner/model:version      # defaults to the redesign model

Input names follow the common conventions (image, mask, prompt, negative_prompt,
prompt_strength). If your model uses different names, map them with
REPLICATE_INPUT_RENAME, e.g. "prompt_strength=strength,negative_prompt=neg".
"""
from __future__ import annotations

import base64
import os
import time

import httpx

from .base import RedesignRequest

API = "https://api.replicate.com/v1"


def _data_uri(b: bytes, mime: str = "image/png") -> str:
    return f"data:{mime};base64,{base64.b64encode(b).decode()}"


class ReplicateProvider:
    name = "replicate"

    def __init__(self) -> None:
        self.token = os.environ.get("REPLICATE_API_TOKEN", "")
        if not self.token:
            raise RuntimeError("REPLICATE_API_TOKEN is not set")
        self.models = {
            "redesign": os.environ.get("REPLICATE_MODEL_REDESIGN", ""),
            "inpaint": os.environ.get("REPLICATE_MODEL_INPAINT", ""),
            "stage": os.environ.get("REPLICATE_MODEL_STAGE", "") or os.environ.get("REPLICATE_MODEL_REDESIGN", ""),
        }
        self.rename = dict(p.split("=", 1) for p in os.environ.get("REPLICATE_INPUT_RENAME", "").split(",") if "=" in p)
        self.client = httpx.Client(timeout=60, headers={"Authorization": f"Bearer {self.token}", "Content-Type": "application/json"})

    def _run(self, model: str, inputs: dict) -> list[str]:
        if ":" not in model:
            raise RuntimeError(f"Set the Replicate model as owner/name:version (got '{model}')")
        version = model.split(":", 1)[1]
        inputs = {self.rename.get(k, k): v for k, v in inputs.items()}
        r = self.client.post(f"{API}/predictions", json={"version": version, "input": inputs}, headers={"Prefer": "wait=60"})
        r.raise_for_status()
        pred = r.json()
        deadline = time.time() + 240
        while pred.get("status") not in ("succeeded", "failed", "canceled"):
            if time.time() > deadline:
                raise RuntimeError("Replicate prediction timed out")
            time.sleep(2)
            pred = self.client.get(pred["urls"]["get"]).json()
        if pred["status"] != "succeeded":
            raise RuntimeError(f"Replicate failed: {pred.get('error')}")
        out = pred["output"]
        return out if isinstance(out, list) else [out]

    def generate(self, req: RedesignRequest) -> tuple[list[bytes], str | None]:
        model = self.models[req.mode] or self.models["redesign"]
        prompt = f"{req.room_type} room, {req.prompt}".strip(", ")
        images: list[bytes] = []
        for i in range(max(1, min(4, req.count))):
            inputs: dict = {"image": _data_uri(req.image, "image/jpeg"), "prompt": prompt, "negative_prompt": req.negative, "seed": 1000 + i * 7919}
            if req.mode == "inpaint" and req.mask:
                inputs["mask"] = _data_uri(req.mask)
            else:
                inputs["prompt_strength"] = req.strength
            for url in self._run(model, inputs)[:1]:
                images.append(httpx.get(url, timeout=60).content)
        return images, None
