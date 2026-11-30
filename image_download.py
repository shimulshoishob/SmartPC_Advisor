import json
import re
import time
from io import BytesIO
from pathlib import Path

import requests
from ddgs import DDGS
from PIL import Image

# Configuration
ONLY_MISSING = True          # Set to False to download images for all 50 components
IMAGES_PER_COMPONENT = 5     # Number of distinct images to save per component
OUTPUT_DIR = Path("component_images")

COMPONENTS = [
    # CPU (11)
    {"id": 1, "category": "CPU", "name": "AMD Ryzen 5 5600", "has_photo": False},
    {"id": 2, "category": "CPU", "name": "AMD Ryzen 5 5600G", "has_photo": True},
    {"id": 3, "category": "CPU", "name": "AMD Ryzen 7 5700X", "has_photo": True},
    {"id": 4, "category": "CPU", "name": "AMD Ryzen 5 7600", "has_photo": True},
    {"id": 5, "category": "CPU", "name": "AMD Ryzen 7 7700", "has_photo": False},
    {"id": 6, "category": "CPU", "name": "AMD Ryzen 7 7800X3D", "has_photo": True},
    {"id": 7, "category": "CPU", "name": "AMD Ryzen 9 7900", "has_photo": False},
    {"id": 8, "category": "CPU", "name": "Intel Core i3-12100F", "has_photo": False},
    {"id": 9, "category": "CPU", "name": "Intel Core i5-12400F", "has_photo": True},
    {"id": 10, "category": "CPU", "name": "Intel Core i5-13400F", "has_photo": False},
    {"id": 11, "category": "CPU", "name": "Intel Core i5-14600K", "has_photo": True},
    # GPU (10)
    {"id": 12, "category": "GPU", "name": "NVIDIA GeForce RTX 3050 8GB (reference spec)", "has_photo": False},
    {"id": 13, "category": "GPU", "name": "NVIDIA GeForce RTX 4060 (reference spec)", "has_photo": True},
    {"id": 14, "category": "GPU", "name": "NVIDIA GeForce RTX 4060 Ti 8GB (reference spec)", "has_photo": False},
    {"id": 15, "category": "GPU", "name": "NVIDIA GeForce RTX 4070 Founders Edition", "has_photo": False},
    {"id": 16, "category": "GPU", "name": "NVIDIA GeForce RTX 4070 SUPER Founders Edition", "has_photo": True},
    {"id": 17, "category": "GPU", "name": "NVIDIA GeForce RTX 4080 SUPER Founders Edition", "has_photo": False},
    {"id": 18, "category": "GPU", "name": "AMD Radeon RX 6600 (reference spec)", "has_photo": False},
    {"id": 19, "category": "GPU", "name": "AMD Radeon RX 7600 (reference spec)", "has_photo": False},
    {"id": 20, "category": "GPU", "name": "AMD Radeon RX 7700 XT (reference spec)", "has_photo": False},
    {"id": 21, "category": "GPU", "name": "AMD Radeon RX 7800 XT (reference spec)", "has_photo": False},
    # Motherboard (6)
    {"id": 22, "category": "Motherboard", "name": "Gigabyte B450M DS3H V2", "has_photo": False},
    {"id": 23, "category": "Motherboard", "name": "MSI B550M PRO-VDH WIFI", "has_photo": False},
    {"id": 24, "category": "Motherboard", "name": "Gigabyte B650M DS3H", "has_photo": False},
    {"id": 25, "category": "Motherboard", "name": "MSI PRO B650M-A WIFI", "has_photo": False},
    {"id": 26, "category": "Motherboard", "name": "Gigabyte B760M DS3H DDR4", "has_photo": False},
    {"id": 27, "category": "Motherboard", "name": "MSI PRO Z790-P WIFI", "has_photo": False},
    # RAM (5)
    {"id": 28, "category": "RAM", "name": "Kingston FURY Beast 16GB (2x8GB) DDR4-3200", "has_photo": False},
    {"id": 29, "category": "RAM", "name": "Corsair Vengeance LPX 32GB (2x16GB) DDR4-3200", "has_photo": False},
    {"id": 30, "category": "RAM", "name": "Kingston FURY Beast 16GB (2x8GB) DDR5-5600", "has_photo": False},
    {"id": 31, "category": "RAM", "name": "Kingston FURY Beast 32GB (2x16GB) DDR5-5600", "has_photo": False},
    {"id": 32, "category": "RAM", "name": "Corsair Vengeance 32GB (2x16GB) DDR5-5600 CL36", "has_photo": False},
    # Storage (5)
    {"id": 33, "category": "Storage", "name": "Kingston NV2 500GB NVMe", "has_photo": False},
    {"id": 34, "category": "Storage", "name": "Kingston NV2 1TB NVMe", "has_photo": False},
    {"id": 35, "category": "Storage", "name": "Kingston NV2 2TB NVMe", "has_photo": True},
    {"id": 36, "category": "Storage", "name": "WD Blue SN580 1TB NVMe", "has_photo": False},
    {"id": 37, "category": "Storage", "name": "Crucial MX500 500GB SATA", "has_photo": True},
    # Power Supply (5)
    {"id": 38, "category": "Power Supply", "name": "Corsair CV550", "has_photo": False},
    {"id": 39, "category": "Power Supply", "name": "Corsair CV650", "has_photo": False},
    {"id": 40, "category": "Power Supply", "name": "Cooler Master MWE 650 Bronze V2", "has_photo": False},
    {"id": 41, "category": "Power Supply", "name": "Corsair RM750e", "has_photo": False},
    {"id": 42, "category": "Power Supply", "name": "Corsair RM850e", "has_photo": False},
    # Case (4)
    {"id": 43, "category": "Case", "name": "Corsair 4000D Airflow", "has_photo": True},
    {"id": 44, "category": "Case", "name": "NZXT H510", "has_photo": False},
    {"id": 45, "category": "Case", "name": "Cooler Master MasterBox Q300L", "has_photo": False},
    {"id": 46, "category": "Case", "name": "Fractal Design Pop Air", "has_photo": False},
    # CPU Cooler (4)
    {"id": 47, "category": "CPU Cooler", "name": "DeepCool AK400", "has_photo": True},
    {"id": 48, "category": "CPU Cooler", "name": "DeepCool AK620", "has_photo": False},
    {"id": 49, "category": "CPU Cooler", "name": "Thermalright Peerless Assassin 120 SE", "has_photo": False},
    {"id": 50, "category": "CPU Cooler", "name": "Cooler Master Hyper 212 Black Edition", "has_photo": False},
]

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    )
}


def sanitize_name(text: str) -> str:
    return re.sub(r"[^A-Za-z0-9._-]+", "_", text).strip("_")


def build_search_query(name: str) -> str:
    cleaned = re.sub(r"\s*\(reference spec\)", "", name, flags=re.IGNORECASE).strip()
    return f"{cleaned} product photo"


def image_fingerprint(img: Image.Image) -> str:
    """Compute a 64-bit average hash to prevent saving identical images from different URLs."""
    small = img.convert("L").resize((8, 8), Image.Resampling.LANCZOS)
    pixels = list(small.getdata())
    avg = sum(pixels) / len(pixels)
    return "".join("1" if p > avg else "0" for p in pixels)


def fetch_multiple_images(urls: list[str], component_dir: Path, target_count: int) -> list[str]:
    component_dir.mkdir(parents=True, exist_ok=True)
    saved_files: list[str] = []
    seen_hashes: set[str] = set()

    for url in urls:
        if len(saved_files) >= target_count:
            break
        if not url:
            continue

        try:
            resp = requests.get(url, headers=HEADERS, timeout=12)
            resp.raise_for_status()

            raw = BytesIO(resp.content)
            probe = Image.open(raw)
            probe.verify()

            img = Image.open(BytesIO(resp.content)).convert("RGB")
            if img.width < 250 or img.height < 250:
                continue

            fp = image_fingerprint(img)
            if fp in seen_hashes:
                continue
            seen_hashes.add(fp)

            file_index = len(saved_files) + 1
            out_path = component_dir / f"{file_index:02d}.jpg"
            img.save(out_path, format="JPEG", quality=92)
            saved_files.append(str(out_path))
        except Exception:
            continue

    return saved_files


def main() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    targets = [c for c in COMPONENTS if not (ONLY_MISSING and c["has_photo"])]
    manifest = []

    print(f"Downloading up to {IMAGES_PER_COMPONENT} images each for {len(targets)} components...\n")

    with DDGS() as ddgs:
        for idx, item in enumerate(targets, start=1):
            query = build_search_query(item["name"])
            folder_name = f"{item['id']:02d}_{sanitize_name(item['name'])}"
            component_dir = OUTPUT_DIR / folder_name

            try:
                # Pull extra results to account for broken links, small icons, and duplicates
                results = list(ddgs.images(query, max_results=IMAGES_PER_COMPONENT * 5))
            except Exception as exc:
                print(f"[{idx}/{len(targets)}] ID {item['id']:02d} | {item['name']} -> SEARCH ERROR: {exc}")
                continue

            candidate_urls = [r.get("image") for r in results] + [r.get("thumbnail") for r in results]
            saved_paths = fetch_multiple_images(candidate_urls, component_dir, IMAGES_PER_COMPONENT)

            print(
                f"[{idx}/{len(targets)}] ID {item['id']:02d} | {item['name']} -> "
                f"Saved {len(saved_paths)}/{IMAGES_PER_COMPONENT} in {component_dir}/"
            )
            manifest.append({
                "id": item["id"],
                "category": item["category"],
                "name": item["name"],
                "count": len(saved_paths),
                "files": saved_paths,
            })

            time.sleep(0.8)

    manifest_path = OUTPUT_DIR / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    total_saved = sum(entry["count"] for entry in manifest)
    print(f"\nDone. Downloaded {total_saved} total images. Manifest saved to {manifest_path}")


if __name__ == "__main__":
    main()