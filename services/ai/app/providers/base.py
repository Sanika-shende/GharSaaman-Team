from __future__ import annotations

from dataclasses import dataclass
from typing import Literal, Protocol


@dataclass
class RedesignRequest:
    image: bytes
    mode: Literal["redesign", "inpaint", "stage"]
    prompt: str
    negative: str = ""
    style: str = "modern-indian"
    room_type: str = "living"
    strength: float = 0.6
    count: int = 3
    mask: bytes | None = None


class ImageProvider(Protocol):
    name: str

    def generate(self, req: RedesignRequest) -> tuple[list[bytes], str | None]:
        """Return PNG images and an optional note for the user."""
        ...
