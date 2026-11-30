"""Admin-uploaded component photos, stored on disk under settings.upload_dir.
The file type is taken from the file's own bytes and the name is generated here,
so nothing supplied by the client ends up in a path."""
import logging
import os
import re
import uuid
from pathlib import Path

from PIL import Image, ImageOps

from .config import settings

MAX_BYTES = 5 * 1024 * 1024
MAX_PER_COMPONENT = 10
URL_PREFIX = "/uploads/components/"
WIDTHS = (160, 640, 1280)  # resized copies the site may ask for: thumbnail, card, full view
NAME = re.compile(r"[0-9a-f]{32}\.(jpg|png|webp)")
log = logging.getLogger(__name__)


def folder() -> Path:
    path = Path(settings.upload_dir) / "components"
    path.mkdir(parents=True, exist_ok=True)
    return path


def detect_extension(data: bytes) -> str | None:
    if data.startswith(b"\xff\xd8\xff"):
        return "jpg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return None


def save(data: bytes, ext: str) -> str:
    """Write the file and return the URL it is served at."""
    name = f"{uuid.uuid4().hex}.{ext}"
    (folder() / name).write_bytes(data)
    return URL_PREFIX + name


def _variant_path(name: str, width: int, square: bool = False, fmt: str = "webp") -> Path:
    kind = f"{width}-square" if square else str(width)
    return Path(settings.upload_dir) / "resized" / kind / f"{Path(name).stem}.{fmt}"


def _on_white(im: Image.Image) -> Image.Image:
    flat = Image.new("RGB", im.size, "white")
    flat.paste(im, mask=im.getchannel("A") if im.mode == "RGBA" else None)
    return flat


def resized(name: str, width: int, square: bool = False, fmt: str = "webp") -> Path:
    """A copy of an uploaded image made on first request and then reused.

    square=True centres the whole photo on a white width×width canvas, so every product card
    has the same shape and nothing is cropped. Falls back to the original if the file cannot
    be processed, or if a plain smaller copy would not actually be smaller."""
    original = folder() / name
    target = _variant_path(name, width, square, fmt)
    if target.exists():
        return target
    temporary = target.with_name(f"{uuid.uuid4().hex}.tmp")
    try:
        with Image.open(original) as im:
            im = ImageOps.exif_transpose(im)
            if im.mode not in ("RGB", "RGBA"):
                im = im.convert("RGBA")
            if square:
                inner = round(width * 0.92)  # a small margin around the product
                fitted = ImageOps.contain(im, (inner, inner), Image.Resampling.LANCZOS)  # also enlarges small photos
                canvas = Image.new("RGBA", (width, width), (255, 255, 255, 255))
                canvas.alpha_composite(fitted.convert("RGBA"), ((width - fitted.width) // 2, (width - fitted.height) // 2))
                im = canvas.convert("RGB")
            else:
                im.thumbnail((width, width * 2))
            if fmt == "jpg" and im.mode == "RGBA":
                im = _on_white(im)
            target.parent.mkdir(parents=True, exist_ok=True)
            if fmt == "jpg":
                im.save(temporary, "JPEG", quality=85, optimize=True)
            else:
                im.save(temporary, "WEBP", quality=82, method=4)
        if not square and fmt == "webp" and temporary.stat().st_size >= original.stat().st_size:
            temporary.unlink()
            return original
        os.replace(temporary, target)  # atomic: readers never see a half-written file
        return target
    except Exception:  # a damaged or unusual file must not break the page
        log.warning("could not resize %s", name, exc_info=True)
        temporary.unlink(missing_ok=True)
        return original


def delete(url: str) -> None:
    if url.startswith(URL_PREFIX):
        name = Path(url).name
        (folder() / name).unlink(missing_ok=True)
        for width in WIDTHS:
            for square in (False, True):
                for fmt in ("webp", "jpg"):
                    _variant_path(name, width, square, fmt).unlink(missing_ok=True)
