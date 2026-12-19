#!/usr/bin/env python3
"""Fetch the product-photo set used by the offline smartphone simulator."""
from pathlib import Path
from urllib.request import Request, urlopen
import shutil
import sys

ROOT = Path(__file__).resolve().parents[1]
PHOTOS = {
    "iphone13.png": "https://images.fixje.nl/wp-content/uploads/2022/09/Refurbished-iPhone-13-blauw-1.png",
    "iphone15.jpg": "https://skytree.com.au/cdn/shop/files/639208-Product-0-I-638301466208518307.jpg?v=1695970214&width=1090",
    "samsungS23.jpg": "https://www.movilable.com/static/img/samsung_galaxy_s23/001_galaxy_s23_front_cream.jpg",
    "samsungA54.jpg": "https://cheapprice.pk/image/cache/catalog/samsung-galaxy-a54-500x500.jpg",
    "redmi.png": "https://i05.appmifile.com/152_operator_uk/20/09/2023/01198dee8b7b1f27c90118b740da72ee.png?h=696&height=696&thumb=1&w=1044&width=1044",
    "pixel.jpg": "https://cdn.kalvo.com/uploads/img/gallery/56035-google-pixel-8-2.jpg",
    "oneplus.jpg": "https://images.fonearena.com/blog/wp-content/uploads/2022/12/OnePlus-11.jpg",
    "poco.png": "https://i0.wp.com/mstore.ie/wp-content/uploads/2023/07/POCO-F5-Blue.png?fit=1600%2C1600&ssl=1",
    "huawei.png": "https://img01.huaweifile.com/eu/ro/huawei/pms/uomcdn/ROHW/pms/202201/gbom/6941487241392/428_428_88543AD6D833AC60A2D9C2EEAF67045Amp.png",
    "nothing.jpg": "https://i.ebayimg.com/images/g/CL0AAOSwhgVlOYRx/s-l1600.jpg",
    "sony.jpg": "https://cdn.al-ain.com/lg/images/2022/5/15/140-010503-sony-xperia-iv-price-specifications-7.jpeg",
    "realme.jpg": "https://marketing.brain.com.ua/static/articles_description_ru/img_20240211014800.jpeg",
    "vivo.png": "https://asia-exstatic-vivofs.vivo.com/PSee2l50xoirPK7y/1694494876749/e8ffe912aa9074ecfe35261f663d1929.png",
    "motorola.jpg": "https://lcdn.altex.ro/media/catalog/product/s/m/smtmtedge40gr_015af618.jpg",
    "oppo.jpg": "https://cdn.media.amplience.net/i/xcite/543237-01?fmt=auto&img404=default&qlt=75&w=2048",
    "honor.webp": "https://img02.honorfile.com/eu/de/honor/pms/product/6936520830336/800_800_90Percent_F45FEF1D8754D6769169F776F761A4708AC73400EA7CB621mp.webp",
    "asus.jpg": "https://s13emagst.akamaized.net/products/46969/46968867/images/res_a1e2006c975598a9fde8eeb01b4e9454.jpg",
}
def valid_image(data):
    return len(data) > 2048 and (data.startswith(b"\xff\xd8\xff") or data.startswith(b"\x89PNG\r\n\x1a\n") or data.startswith(b"RIFF") or data[:6] in (b"GIF87a", b"GIF89a"))

out = ROOT / "phones"
out.mkdir(parents=True, exist_ok=True)
ok, failed = [], []
for name, url in PHOTOS.items():
    target = out / name
    if target.exists() and target.stat().st_size > 2048:
        ok.append(name)
        continue
    try:
        req = Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; PhoneResellerGame/1.0)", "Accept": "image/avif,image/webp,image/*,*/*;q=0.8"})
        with urlopen(req, timeout=35) as response:
            data = response.read(12 * 1024 * 1024 + 1)
        if len(data) > 12 * 1024 * 1024 or not valid_image(data):
            raise ValueError("response was not a supported image")
        target.write_bytes(data)
        ok.append(name)
        print("Downloaded", name, len(data), "bytes")
    except Exception as exc:
        failed.append((name, str(exc)))
        print("FAILED", name, exc)
if len(ok) < 12:
    raise SystemExit(f"Only {len(ok)} of {len(PHOTOS)} phone photos downloaded; refusing to build a broken offline catalog.")
android = ROOT / "app" / "src" / "main" / "assets" / "phones"
android.mkdir(parents=True, exist_ok=True)
for name in ok:
    shutil.copy2(out / name, android / name)
print(f"Ready: {len(ok)} real product photos; {len(failed)} unavailable.")
if failed:
    print("Unavailable:", ", ".join(name for name, _ in failed))
