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


def _variant_path(name: str, width: int) -> Path:
    return Path(settings.upload_dir) / "resized" / str(width) / f"{Path(name).stem}.webp"


def resized(name: str, width: int) -> Path:
    """A smaller WebP copy of an uploaded image, made on first request and then reused.
    Falls back to the original if it cannot be resized or the copy would not be smaller."""
    original = folder() / name
    target = _variant_path(name, width)
    if target.exists():
        return target
    temporary = target.with_name(f"{uuid.uuid4().hex}.tmp")
    try:
        with Image.open(original) as im:
            im = ImageOps.exif_transpose(im)
            im.thumbnail((width, width * 2))
            if im.mode not in ("RGB", "RGBA"):
                im = im.convert("RGBA")
            target.parent.mkdir(parents=True, exist_ok=True)
            im.save(temporary, "WEBP", quality=82, method=4)
        if temporary.stat().st_size >= original.stat().st_size:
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
            _variant_path(name, width).unlink(missing_ok=True)
