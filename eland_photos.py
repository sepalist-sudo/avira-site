# eland_photos.py — собирает главные фото товаров с eland.by в price_eland.csv
import csv, re, time, sys, os
import urllib.request, urllib.parse

CSV_FILE = "price_eland.csv"
BASE = "https://eland.by"
ART_COL = "vendor_code"
IMG_COL = "media_img"
LOG_FILE = "eland_photos_log.txt"

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
    "Accept-Language": "ru-RU,ru;q=0.9",
}

def fetch(url):
    try:
        req = urllib.request.Request(url, headers=HEADERS)
        with urllib.request.urlopen(req, timeout=25) as r:
            return r.read().decode("utf-8", errors="ignore")
    except Exception:
        return ""

def find_product_link(html, art):
    # ищем ссылку на товар в результатах поиска: /p43577-...
    links = re.findall(r'href=["\'](https://eland\.by/p\d+-[^"\']+)["\']', html)
    if not links:
        links = re.findall(r'href=["\'](/p\d+-[^"\']+)["\']', html)
        links = [BASE + l for l in links]
    art_low = art.lower()
    for l in links:
        if art_low in l.lower():
            return l
    return links[0] if links else ""

def find_main_image(html):
    # ищем массив "image":[...] и берём первую ссылку
    m = re.search(r'"image"\s*:\s*\[\s*"([^"]+)"', html)
    if m:
        url = m.group(1)
        if url.startswith("/"):
            url = BASE + url
        return url
    return ""

def find_photo_by_art(art):
    search_url = BASE + "/search/?q=" + urllib.parse.quote(art)
    html = fetch(search_url)
    if not html:
        return ""
    product_url = find_product_link(html, art)
    if not product_url:
        return ""
    product_html = fetch(product_url)
    if not product_html:
        return ""
    return find_main_image(product_html)

def main():
    if not os.path.exists(CSV_FILE):
        print("Не найден", CSV_FILE); sys.exit(1)

    # определяем разделитель
    with open(CSV_FILE, "r", encoding="utf-8-sig", newline="") as f:
        sample = f.read(2048)
        f.seek(0)
        delim = ";" if sample.count(";") > sample.count(",") else ","
        rows = list(csv.reader(f, delimiter=delim))

    headers = rows[0]
    try:
        art_idx = headers.index(ART_COL)
        img_idx = headers.index(IMG_COL)
    except ValueError:
        print("В шапке нет нужных колонок. Шапка:", headers)
        print("Нужны:", ART_COL, "и", IMG_COL)
        sys.exit(1)

    log = open(LOG_FILE, "w", encoding="utf-8")
    ok = fail = 0
    total = len(rows) - 1

    for i in range(1, len(rows)):
        art = rows[i][art_idx].strip()
        if not art:
            continue
        if rows[i][img_idx].strip():
            print(f"[{i}/{total}] {art} — фото уже есть, пропуск")
            continue

        print(f"[{i}/{total}] {art} — ищем...")
        url = find_photo_by_art(art)
        if url:
            rows[i][img_idx] = url
            ok += 1
            print("   ✔", url)
            log.write(f"OK {art} -> {url}\n")
        else:
            fail += 1
            print("   ✘ не найдено")
            log.write(f"FAIL {art}\n")
        time.sleep(1.0)  # пауза, чтобы не забанили

    with open(CSV_FILE, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f, delimiter=delim)
        w.writerows(rows)
    log.close()

    print(f"\nГотово. Найдено: {ok}, не найдено: {fail}. Лог: {LOG_FILE}")

if __name__ == "__main__":
    main()
