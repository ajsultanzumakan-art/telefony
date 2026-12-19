#!/usr/bin/env python3
"""Download a separate locally bundled image for every phone model in the game."""
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import urlencode
import json, re, shutil, time

ROOT = Path(__file__).resolve().parents[1]
BASE_PHOTOS = {
"iphone13.png":"https://images.fixje.nl/wp-content/uploads/2022/09/Refurbished-iPhone-13-blauw-1.png",
"iphone15.png":"https://media.tatacroma.com/Croma%20Assets/Communication/Mobiles/Images/300749_0_hyore5.png",
"samsungS23.jpg":"https://www.movilable.com/static/img/samsung_galaxy_s23/001_galaxy_s23_front_cream.jpg",
"samsungA54.jpg":"https://cheapprice.pk/image/cache/catalog/samsung-galaxy-a54-500x500.jpg",
"redmi.png":"https://i05.appmifile.com/152_operator_uk/20/09/2023/01198dee8b7b1f27c90118b740da72ee.png?h=696&height=696&thumb=1&w=1044&width=1044",
"pixel.jpg":"https://cdn.kalvo.com/uploads/img/gallery/56035-google-pixel-8-2.jpg",
"oneplus.jpg":"https://images.fonearena.com/blog/wp-content/uploads/2022/12/OnePlus-11.jpg",
"poco.png":"https://i0.wp.com/mstore.ie/wp-content/uploads/2023/07/POCO-F5-Blue.png?fit=1600%2C1600&ssl=1",
"huawei.jpg":"https://m.media-amazon.com/images/I/31TZ8ak0J6L._SL500_.jpg",
"nothing.jpg":"https://i.ebayimg.com/images/g/CL0AAOSwhgVlOYRx/s-l1600.jpg",
"sony.jpg":"https://cdn.al-ain.com/lg/images/2022/5/15/140-010503-sony-xperia-iv-price-specifications-7.jpeg",
"realme.jpg":"https://marketing.brain.com.ua/static/articles_description_ru/img_20240211014800.jpeg",
"vivo.png":"https://asia-exstatic-vivofs.vivo.com/PSee2l50xoirPK7y/1694494876749/e8ffe912aa9074ecfe35261f663d1929.png",
"motorola.png":"https://cdn.beebom.com/mobile/2023/11/Motorola-Edge-40.png",
"oppo.jpg":"https://cdn.media.amplience.net/i/xcite/543237-01?fmt=auto&img404=default&qlt=75&w=2048",
"honor.webp":"https://img02.honorfile.com/eu/de/honor/pms/product/6936520830336/800_800_90Percent_F45FEF1D8754D6769169F776F761A4708AC73400EA7CB621mp.webp",
"asus.png":"https://cdn.27.ua/sc--media--prod/default/34/6f/63/346f6370-4776-4e65-8649-6c253ed8f8f6.png",
}
MODELS = [
"iPhone 11","iPhone 12","iPhone 13","iPhone 14","iPhone 15","iPhone 15 Pro","iPhone SE 2022",
"Galaxy A14","Galaxy A24","Galaxy A34","Galaxy A54","Galaxy S21","Galaxy S22","Galaxy S23","Galaxy S24 Ultra",
"Redmi Note 10","Redmi Note 12","Redmi Note 13","Xiaomi 13","Xiaomi 14",
"Pixel 6","Pixel 7a","Pixel 7 Pro","Pixel 8","Pixel 8 Pro",
"P30","P40","P50 Pro","Mate 40",
"X8","Honor 90","Magic 5 Pro",
"Nord 2","Nord 3","OnePlus 10 Pro","OnePlus 11",
"M5","X5 Pro","F5","F6 Pro",
"C55","11 Pro","GT Neo 3",
"Xperia 5 III","Xperia 1 IV",
"Phone (1)","Phone (2)",
"Moto G84","Edge 40",
"ROG Phone 6","Zenfone 10",
"G60","X30",
"A78","Reno 8","Reno 10 Pro",
"V27","V29","X80 Pro",
]
FALLBACK = {
"Apple":"iphone13.png","Samsung":"samsungS23.jpg","Xiaomi":"redmi.png","Google":"pixel.jpg",
"Huawei":"huawei.jpg","Honor":"honor.webp","OnePlus":"oneplus.jpg","POCO":"poco.png",
"Realme":"realme.jpg","Sony":"sony.jpg","Nothing":"nothing.jpg","Motorola":"motorola.png",
"ASUS":"asus.png","Nokia":"sony.jpg","OPPO":"oppo.jpg","Vivo":"vivo.png"
}
BRAND = {
"iPhone":"Apple","Galaxy":"Samsung","Redmi":"Xiaomi","Xiaomi":"Xiaomi","Pixel":"Google",
"P30":"Huawei","P40":"Huawei","P50":"Huawei","Mate":"Huawei","X8":"Honor","Honor":"Honor",
"Magic":"Honor","Nord":"OnePlus","OnePlus":"OnePlus","M5":"POCO","X5":"POCO","F5":"POCO","F6":"POCO",
"C55":"Realme","11 Pro":"Realme","GT Neo":"Realme","Xperia":"Sony","Phone":"Nothing",
"Moto":"Motorola","Edge":"Motorola","ROG":"ASUS","Zenfone":"ASUS","G60":"Nokia","X30":"Nokia",
"A78":"OPPO","Reno":"OPPO","V27":"Vivo","V29":"Vivo","X80":"Vivo"
}
def slug(s):
    return re.sub(r"^-|-$", "", re.sub(r"[^a-z0-9]+", "-", s.lower()))
def request(url):
    req=Request(url,headers={"User-Agent":"PhoneResellerSimulator/1.0 (offline game asset fetcher; contact: github actions)","Accept":"image/*,application/json"})
    with urlopen(req,timeout=25) as r:
        data=r.read(12*1024*1024+1)
    if len(data)>12*1024*1024: raise ValueError("image too large")
    return data
def valid(data):
    return len(data)>2048 and (data.startswith(b"\xff\xd8\xff") or data.startswith(b"\x89PNG\r\n\x1a\n") or data.startswith(b"RIFF") or data[:6] in (b"GIF87a",b"GIF89a"))
def find_image(model):
    query=urlencode({"action":"query","generator":"search","gsrsearch":f'filetype:bitmap "{model}" smartphone',"gsrnamespace":6,"gsrlimit":12,"prop":"imageinfo","iiprop":"url","iiurlwidth":900,"format":"json"})
    payload=json.loads(request("https://commons.wikimedia.org/w/api.php?"+query))
    pages=list((payload.get("query",{}).get("pages") or {}).values())
    # Prefer filenames containing the full model token sequence.
    pages.sort(key=lambda p: (model.lower() not in p.get("title","").lower(), len(p.get("title",""))))
    for page in pages:
        info=(page.get("imageinfo") or [{}])[0]
        url=info.get("thumburl") or info.get("url")
        if not url: continue
        try:
            data=request(url)
            if valid(data): return data, page.get("title","")
        except Exception:
            pass
    return None,None

# Seed brand fallback images before attempting exact model searches.
base_dir=ROOT/"phones"
base_dir.mkdir(parents=True,exist_ok=True)
for filename,url in BASE_PHOTOS.items():
    target=base_dir/filename
    if target.exists() and target.stat().st_size>2048: continue
    try:
        data=request(url)
        if valid(data): target.write_bytes(data); print("Downloaded fallback",filename,len(data))
    except Exception as exc:
        print("Base image unavailable",filename,exc)

out=ROOT/"phones"/"models"
out.mkdir(parents=True,exist_ok=True)
android=ROOT/"app"/"src"/"main"/"assets"/"phones"/"models"
android.mkdir(parents=True,exist_ok=True)
ok=[]; fallback=[]; failed=[]
for model in MODELS:
    name=slug(model)+".jpg"
    target=out/name
    if target.exists() and target.stat().st_size>2048:
        ok.append(name); shutil.copy2(target,android/name); continue
    try:
        data,title=find_image(model)
        if data:
            target.write_bytes(data); shutil.copy2(target,android/name)
            ok.append(name); print("Downloaded",model,"=>",title,len(data))
        else:
            raise RuntimeError("no suitable Commons image result")
    except Exception as exc:
        brand=next((b for prefix,b in BRAND.items() if model.startswith(prefix)),None)
        source=ROOT/"phones"/FALLBACK.get(brand,"iphone13.png")
        if source.exists() and source.stat().st_size>2048:
            shutil.copy2(source,target); shutil.copy2(source,android/name)
            fallback.append(model); print("Fallback image for",model,":",exc)
        else:
            failed.append((model,str(exc))); print("FAILED",model,exc)
    time.sleep(0.15)
print(f"Catalog images: {len(ok)} individually searched; {len(fallback)} fallback; {len(failed)} missing.")
if len(ok)+len(fallback)<50:
    raise SystemExit("Fewer than 50 model image files were prepared.")
