import json
import re
import time
from io import BytesIO
from pathlib import Path

import requests
from ddgs import DDGS
from PIL import Image

# Configuration
IMAGES_PER_COMPONENT = 5
OUTPUT_DIR = Path("component_images")

NEW_COMPONENTS = [
    # CPU (10)
    {"id": 51, "category": "CPU", "name": "AMD Ryzen 5 5500"},
    {"id": 52, "category": "CPU", "name": "AMD Ryzen 5 7500F"},
    {"id": 53, "category": "CPU", "name": "AMD Ryzen 7 5700X3D"},
    {"id": 54, "category": "CPU", "name": "AMD Ryzen 9 7950X3D"},
    {"id": 55, "category": "CPU", "name": "AMD Ryzen 5 9600X"},
    {"id": 56, "category": "CPU", "name": "AMD Ryzen 7 9700X"},
    {"id": 57, "category": "CPU", "name": "AMD Ryzen 7 9800X3D"},
    {"id": 58, "category": "CPU", "name": "Intel Core i3-14100F"},
    {"id": 59, "category": "CPU", "name": "Intel Core i7-14700K"},
    {"id": 60, "category": "CPU", "name": "Intel Core i9-14900K"},
    # GPU (8)
    {"id": 61, "category": "GPU", "name": "NVIDIA GeForce RTX 3060 12GB"},
    {"id": 62, "category": "GPU", "name": "NVIDIA GeForce RTX 4060 Ti 16GB"},
    {"id": 63, "category": "GPU", "name": "NVIDIA GeForce RTX 4070 Ti SUPER"},
    {"id": 64, "category": "GPU", "name": "NVIDIA GeForce RTX 4090 Founders Edition"},
    {"id": 65, "category": "GPU", "name": "AMD Radeon RX 6750 XT"},
    {"id": 66, "category": "GPU", "name": "AMD Radeon RX 7900 GRE"},
    {"id": 67, "category": "GPU", "name": "AMD Radeon RX 7900 XTX"},
    {"id": 68, "category": "GPU", "name": "Intel Arc B580 12GB"},
    # Motherboard (7)
    {"id": 69, "category": "Motherboard", "name": "ASUS TUF GAMING B550-PLUS WIFI II"},
    {"id": 70, "category": "Motherboard", "name": "ASRock B650M Pro RS WiFi"},
    {"id": 71, "category": "Motherboard", "name": "MSI MAG B650 TOMAHAWK WIFI"},
    {"id": 72, "category": "Motherboard", "name": "Gigabyte B650 AORUS ELITE AX"},
    {"id": 73, "category": "Motherboard", "name": "MSI MAG X670E TOMAHAWK WIFI"},
    {"id": 74, "category": "Motherboard", "name": "MSI PRO B760M-A WIFI"},
    {"id": 75, "category": "Motherboard", "name": "ASUS ROG STRIX B650E-I GAMING WIFI"},
    # RAM (6)
    {"id": 76, "category": "RAM", "name": "G.Skill Ripjaws V 16GB (2x8GB) DDR4-3600"},
    {"id": 77, "category": "RAM", "name": "Corsair Vengeance RGB Pro 32GB (2x16GB) DDR4-3600"},
    {"id": 78, "category": "RAM", "name": "G.Skill Flare X5 32GB (2x16GB) DDR5-6000 CL30"},
    {"id": 79, "category": "RAM", "name": "G.Skill Trident Z5 Neo RGB 32GB (2x16GB) DDR5-6000 CL30"},
    {"id": 80, "category": "RAM", "name": "Corsair Vengeance RGB 32GB (2x16GB) DDR5-6000 CL30"},
    {"id": 81, "category": "RAM", "name": "Corsair Vengeance 64GB (2x32GB) DDR5-6000 CL30"},
    # Storage (6)
    {"id": 82, "category": "Storage", "name": "Crucial P3 Plus 1TB NVMe"},
    {"id": 83, "category": "Storage", "name": "Crucial P3 Plus 2TB NVMe"},
    {"id": 84, "category": "Storage", "name": "Samsung 980 PRO 1TB NVMe"},
    {"id": 85, "category": "Storage", "name": "Samsung 990 PRO 2TB NVMe"},
    {"id": 86, "category": "Storage", "name": "WD Black SN850X 1TB NVMe"},
    {"id": 87, "category": "Storage", "name": "WD Black SN850X 2TB NVMe"},
    # Power Supply (5)
    {"id": 88, "category": "Power Supply", "name": "MSI MAG A650BN 650W"},
    {"id": 89, "category": "Power Supply", "name": "MSI MAG A750GL PCIE5 750W"},
    {"id": 90, "category": "Power Supply", "name": "MSI MAG A850GL PCIE5 850W"},
    {"id": 91, "category": "Power Supply", "name": "Corsair RM1000e"},
    {"id": 92, "category": "Power Supply", "name": "Corsair SF750"},
    # Case (4)
    {"id": 93, "category": "Case", "name": "Montech AIR 903 MAX"},
    {"id": 94, "category": "Case", "name": "NZXT H5 Flow"},
    {"id": 95, "category": "Case", "name": "Lian Li Lancool 216"},
    {"id": 96, "category": "Case", "name": "Lian Li O11 Dynamic EVO"},
    # CPU Cooler (4)
    {"id": 97, "category": "CPU Cooler", "name": "Thermalright Phantom Spirit 120 SE"},
    {"id": 98, "category": "CPU Cooler", "name": "Arctic Liquid Freezer III 240"},
    {"id": 99, "category": "CPU Cooler", "name": "Arctic Liquid Freezer III 360"},
    {"id": 100, "category": "CPU Cooler", "name": "NZXT Kraken 240"},
]

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    )
}


def sanitize_name(text: str) -> str:
    return re.sub(r"[^A-Za-z0-9._-]+", "_", text).strip("_")


def image_fingerprint(img: Image.Image) -> str:
    """Compute a 64-bit average hash to skip identical images from different URLs."""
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

            probe = Image.open(BytesIO(resp.content))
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
    manifest_path = OUTPUT_DIR / "manifest.json"

    # Load existing manifest if present so IDs 1-50 are preserved
    existing_by_id: dict[int, dict] = {}
    if manifest_path.exists():
        try:
            for entry in json.loads(manifest_path.read_text(encoding="utf-8")):
                existing_by_id[entry["id"]] = entry
        except Exception:
            pass

    print(f"Downloading up to {IMAGES_PER_COMPONENT} images each for {len(NEW_COMPONENTS)} new components...\n")

    with DDGS() as ddgs:
        for idx, item in enumerate(NEW_COMPONENTS, start=1):
            query = f"{item['name']} product photo"
            folder_name = f"{item['id']:03d}_{sanitize_name(item['name'])}"
            component_dir = OUTPUT_DIR / folder_name

            try:
                results = list(ddgs.images(query, max_results=IMAGES_PER_COMPONENT * 5))
            except Exception as exc:
                print(f"[{idx}/{len(NEW_COMPONENTS)}] ID {item['id']:03d} | {item['name']} -> SEARCH ERROR: {exc}")
                continue

            candidate_urls = [r.get("image") for r in results] + [r.get("thumbnail") for r in results]
            saved_paths = fetch_multiple_images(candidate_urls, component_dir, IMAGES_PER_COMPONENT)

            print(
                f"[{idx}/{len(NEW_COMPONENTS)}] ID {item['id']:03d} | {item['name']} -> "
                f"Saved {len(saved_paths)}/{IMAGES_PER_COMPONENT} in {component_dir}/"
            )
            existing_by_id[item["id"]] = {
                "id": item["id"],
                "category": item["category"],
                "name": item["name"],
                "count": len(saved_paths),
                "files": saved_paths,
            }

            time.sleep(0.8)

    merged_manifest = [existing_by_id[k] for k in sorted(existing_by_id)]
    manifest_path.write_text(json.dumps(merged_manifest, indent=2), encoding="utf-8")
    new_total = sum(existing_by_id[c["id"]]["count"] for c in NEW_COMPONENTS if c["id"] in existing_by_id)
    print(f"\nDone. Downloaded {new_total} new images. Merged manifest saved to {manifest_path}")


if __name__ == "__main__":
    main()