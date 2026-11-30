"""Admin-uploaded component photos, stored on disk under settings.upload_dir.
The file type is taken from the file's own bytes and the name is generated here,
so nothing supplied by the client ends up in a path."""
import uuid
from pathlib import Path

from .config import settings

MAX_BYTES = 5 * 1024 * 1024
MAX_PER_COMPONENT = 10
URL_PREFIX = "/uploads/components/"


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


def delete(url: str) -> None:
    if url.startswith(URL_PREFIX):
        (folder() / Path(url).name).unlink(missing_ok=True)
