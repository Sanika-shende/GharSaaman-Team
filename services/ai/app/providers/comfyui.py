
from __future__ import annotations

import json
import os
import time
from pathlib import Path

import httpx

from .base import RedesignRequest


class ComfyUIProvider:
    name = "comfyui"

    def __init__(self):
        default_workflow = (
            Path(__file__).resolve().parents[2]
            / "workflows"
            / "comfyui-t2i-api.json"
        )

        self.api = os.getenv(
            "COMFYUI_URL",
            "http://127.0.0.1:8188"
        )

        self.workflow_path = os.getenv(
            "COMFYUI_WORKFLOW_PATH",
            str(default_workflow)
        )

        with open(self.workflow_path, "r", encoding="utf-8") as f:
            self.workflow = json.load(f)

        self.client = httpx.Client(timeout=30)

    def generate(self, req: RedesignRequest) -> tuple[list[bytes], str | None]:
        images = []

        for i in range(max(1, min(4, req.count))):
            workflow = json.loads(json.dumps(self.workflow))

            workflow["67"]["inputs"]["text"] = (
                f"{req.room_type} room, {req.prompt}"
            )
            workflow["71"]["inputs"]["text"] = req.negative
            workflow["70"]["inputs"]["seed"] = 42 + i

            response = self.client.post(
                f"{self.api}/prompt",
                json={"prompt": workflow}
            )
            response.raise_for_status()
            prompt_id = response.json()["prompt_id"]

            deadline = time.time() + 300
            history = {}

            while time.time() < deadline:
                result = self.client.get(
                    f"{self.api}/history/{prompt_id}"
                )
                result.raise_for_status()
                history = result.json().get(prompt_id, {})

                if history.get("outputs"):
                    break

                time.sleep(1)
            else:
                raise RuntimeError("ComfyUI generation timed out")

            for output in history["outputs"].values():
                for item in output.get("images", []):
                    image_response = self.client.get(
                        f"{self.api}/view",
                        params={
                            "filename": item["filename"],
                            "subfolder": item.get("subfolder", ""),
                            "type": item.get("type", "output"),
                        },
                    )
                    image_response.raise_for_status()
                    images.append(image_response.content)

        return images, None 
