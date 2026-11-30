"""python -m app.cli init-db | seed-demo | create-admin <email> [password] | import-images [folder] [first-last] | make-thumbnails"""
import getpass
import sys
from pathlib import Path

from sqlalchemy import select

from . import images, models as m
from .config import settings
from .db import Base, SessionLocal, engine
from .import_images import import_folder
from .security import hash_password
from .seed import seed_demo, seed_reference


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        if cmd == "init-db":
            seed_reference(db)
            print("Schema created; compatibility rules and default weights seeded.")
        elif cmd == "seed-demo":
            seed_reference(db)
            print(f"Demo components added: {seed_demo(db)} (DEMO DATA: unreviewed specs, placeholder prices)")
        elif cmd == "create-admin":
            email = sys.argv[2] if len(sys.argv) > 2 else settings.admin_email
            pw = sys.argv[3] if len(sys.argv) > 3 else (settings.admin_password or getpass.getpass("Password: "))
            if not email or len(pw) < 10:
                sys.exit("Need an email and a password of at least 10 characters.")
            if db.scalar(select(m.User).where(m.User.email == email)):
                sys.exit("User exists.")
            db.add(m.User(email=email, password_hash=hash_password(pw), role="admin"))
            db.commit()
            print("Admin created.")
        elif cmd == "import-images":
            root = Path(sys.argv[2] if len(sys.argv) > 2 else "../component_images")
            if not (root / "manifest.json").is_file():
                sys.exit(f"No manifest.json in {root.resolve()}")
            ids = None
            if len(sys.argv) > 3:
                first, _, last = sys.argv[3].partition("-")
                ids = range(int(first), int(last or first) + 1)
            r = import_folder(db, root, ids)
            print(f"Images added: {r['added']}, already present: {r['already_present']}, skipped (skip.txt): {r['skipped']}")
            for problem in r["problems"]:
                print("  problem:", problem)
        elif cmd == "make-thumbnails":
            names = [Path(u).name for u in db.scalars(select(m.ComponentImage.url))]
            made = 0
            for name in names:
                if not (images.folder() / name).is_file():
                    print("  missing file:", name)
                    continue
                for width in (160, 640):
                    for fmt in ("webp", "jpg"):
                        images.resized(name, width, True, fmt)
                        made += 1
            print(f"Square thumbnails ready: {made} (160 and 640 px, WebP and JPEG) for {len(names)} images")
        else:
            sys.exit(__doc__)


if __name__ == "__main__":
    main()
