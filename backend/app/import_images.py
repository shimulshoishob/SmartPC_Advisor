"""Bulk import of component photos from a folder.

Expected layout: <root>/manifest.json (a list of {"name": "brand model", "files": [...]})
plus one sub-folder of images per component. Lines in <root>/skip.txt are left out.
Safe to run again: an image a component already has is not added twice."""
import hashlib
import json
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from . import images, models as m, services as svc

ACTOR = "import-images"


def _skipped(root: Path) -> set[str]:
    path = root / "skip.txt"
    if not path.exists():
        return set()
    lines = (line.split("#")[0].strip() for line in path.read_text().splitlines())
    return {line for line in lines if line}


def _digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def import_folder(db: Session, root: Path, ids: range | None = None) -> dict:
    """ids: only import manifest entries whose "id" is in this range (for adding a new batch
    without bringing back photos an administrator has removed from other components)."""
    entries = json.loads((root / "manifest.json").read_text())
    if ids is not None:
        entries = [e for e in entries if e.get("id") in ids]
    skip = _skipped(root)
    components = {f"{c.brand} {c.model}": c for c in db.scalars(select(m.Component))}
    report = {"added": 0, "already_present": 0, "skipped": 0, "problems": []}
    for entry in entries:
        # downloaders often leave out the catalog's "(reference spec)" suffix
        c = components.get(entry["name"]) or components.get(f"{entry['name']} (reference spec)")
        if not c:
            report["problems"].append(f"No component named {entry['name']!r}")
            continue
        existing = [images.folder() / Path(i.url).name for i in c.images]
        have = {_digest(p.read_bytes()) for p in existing if p.is_file()}
        count = len(c.images)
        position = max((i.position for i in c.images), default=-1) + 1
        for listed in entry["files"]:
            # only ever read <root>/<component folder>/<file>
            relative = f"{Path(listed).parent.name}/{Path(listed).name}"
            if relative in skip:
                report["skipped"] += 1
                continue
            path = root / relative
            if not path.is_file():
                report["problems"].append(f"{relative}: file not found")
                continue
            data = path.read_bytes()
            ext = images.detect_extension(data)
            if not ext or len(data) > images.MAX_BYTES:
                report["problems"].append(f"{relative}: not a JPEG, PNG or WebP of 5 MB or less")
            elif _digest(data) in have:
                report["already_present"] += 1
            elif count >= images.MAX_PER_COMPONENT:
                report["problems"].append(f"{relative}: {entry['name']} already has {count} images")
            else:
                img = m.ComponentImage(component_id=c.id, url=images.save(data, ext), position=position, created_by=ACTOR)
                db.add(img)
                have.add(_digest(data))
                count, position = count + 1, position + 1
                report["added"] += 1
        svc.audit(db, ACTOR, "import", "component_image", c.id, {"component_id": c.id})
        db.commit()
        db.refresh(c, ["images"])
    return report
