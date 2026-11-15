"""Image generation providers. Pick one with AI_PROVIDER=mock|replicate."""
from __future__ import annotations

import os

from .base import ImageProvider, RedesignRequest


def get_provider() -> ImageProvider:
    name = os.getenv("AI_PROVIDER", "mock").lower()
    if name == "replicate":
        from .replicate import ReplicateProvider

        return ReplicateProvider()
    from .mock import MockProvider

    return MockProvider()


__all__ = ["get_provider", "ImageProvider", "RedesignRequest"]
