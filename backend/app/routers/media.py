"""Serves uploaded component photos, optionally resized: ?w=160|640|1280, &fit=square, &format=jpg."""
from typing import Literal

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from .. import images

router = APIRouter()
# every upload gets a new random name, so a URL's content never changes
CACHE = "public, max-age=31536000, immutable"


@router.get(images.URL_PREFIX + "{name}", include_in_schema=False)
def component_image(name: str, w: int | None = None, fit: Literal["square"] | None = None,
                    format: Literal["webp", "jpg"] = "webp"):
    if not images.NAME.fullmatch(name) or not (images.folder() / name).is_file():
        raise HTTPException(404, "Image not found")
    if w is not None and w not in images.WIDTHS:
        raise HTTPException(422, "w must be one of " + ", ".join(map(str, images.WIDTHS)))
    path = images.resized(name, w, fit == "square", format) if w else images.folder() / name
    return FileResponse(path, headers={"Cache-Control": CACHE})
