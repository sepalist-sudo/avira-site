#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Генератор price.json для сайта АвираГруппСтрой.

Читает price.csv (10 колонок, ';', UTF-8 BOM) и создаёт:
  1) price.json       — компактный массив массивов (БЕЗ specs — 27 МБ вместо 74 МБ CSV)
  2) price_specs.json — артикул -> характеристики (для ленивой загрузки в product.html)

Формат price.json (порядок полей фиксирован, соответствует PKEYS в js/catalog.js):
  [cat1, cat2, cat3, name, art, brand, price, desc, img]

Запуск:  python3 generate_price_json.py
Выход:   price.json, price_specs.json (в корне репозитория)
"""

import csv
import json
import re
import sys

SRC = 'price.csv'
OUT_MAIN = 'price.json'
OUT_SPECS = 'price_specs.json'


def clean_html(s: str) -> str:
    """Убрать HTML-теги и лишние пробелы (как в старом processCSVToArray)."""
    if not s:
        return ''
    return re.sub(r'\s+', ' ', re.sub(r'<[^>]*>?', '', s)).strip()


def clean_specs(s: str) -> str:
    """Очистка характеристик: <br> и </tr>/<td> -> перевод строки, теги убрать."""
    if not s:
        return ''
    s = s.replace('\r', '\n')
    s = re.sub(r'<br\s*/?>', '\n', s, flags=re.I)
    s = re.sub(r'</t[rd]>', '\n', s, flags=re.I)
    s = re.sub(r'<[^>]*>?', '', s)
    s = s.replace('&nbsp;', ' ')
    s = re.sub(r'[ \t]+', ' ', s)
    s = re.sub(r'\n[ \t]+', '\n', s)
    s = re.sub(r'\n{2,}', '\n', s)
    return s.strip()


def clean_price(s: str) -> str:
    """Цена: '123.00' -> '123,00' (как в старом коде)."""
    if not s:
        return ''
    s = re.sub(r'\.0+$', '', s)
    return s.replace('.', ',')


def clean_img(s: str) -> str:
    """Первая картинка из 'a|b|c' или 'a,b,c'."""
    if not s:
        return ''
    if '|' in s:
        s = s.split('|')[0]
    if ',' in s:
        s = s.split(',')[0]
    return s.strip()


def main():
    products = []          # массив массивов (компактно)
    specs_map = {}         # артикул -> specs (только непустые)
    seen = set()           # защита от дублей артикулов в specs

    with open(SRC, encoding='utf-8-sig', newline='') as f:
        r = csv.reader(f, delimiter=';')
        header = next(r)
        header = [h.replace('\ufeff', '').strip().lower() for h in header]

        def idx(exact, partial=None):
            for e in exact:
                if e in header:
                    return header.index(e)
            if partial:
                for h in header:
                    for p in partial:
                        if p in h:
                            return header.index(h)
            return -1

        i_cat1 = idx(['parentid_name1'])
        i_cat2 = idx(['parentid_name2'])
        i_cat3 = idx(['parentid_name3'])
        i_name = idx(['name', 'наименование'], ['наименование'])
        i_art = idx(['vendor_code', 'артикул'], ['артикул'])
        i_brand = idx(['brand', 'бренд'], ['бренд'])
        i_price = idx(['price', 'цена'], ['цена'])
        i_desc = idx(['description_short'], ['описание'])
        i_specs = idx(['specs'], ['характеристик'])
        i_img = idx(['media_img'], ['картинка', 'фото'])

        missing = [n for n, v in [('name', i_name), ('art', i_art)] if v == -1]
        if missing:
            print('ОШИБКА: не найдены колонки %s' % missing)
            sys.exit(1)

        n = 0
        for row in r:
            if len(row) <= max(i_name, i_art):
                continue
            name = row[i_name].strip()
            if not name:
                continue

            cat1 = row[i_cat1].strip() if i_cat1 >= 0 else ''
            cat2 = row[i_cat2].strip() if i_cat2 >= 0 else ''
            cat3 = row[i_cat3].strip() if i_cat3 >= 0 else ''
            # fallback как в старом коде
            if not cat1 and cat2:
                cat1 = cat2

            art = row[i_art].strip()
            brand = row[i_brand].strip() if i_brand >= 0 else ''
            price = clean_price(row[i_price].strip() if i_price >= 0 else '')
            desc = clean_html(row[i_desc] if i_desc >= 0 else '')
            img = clean_img(row[i_img] if i_img >= 0 else '')
            specs = clean_specs(row[i_specs] if i_specs >= 0 else '')

            products.append([cat1, cat2, cat3, name, art, brand, price, desc, img])
            if specs and art and art not in seen:
                specs_map[art] = specs
                seen.add(art)
            n += 1

    with open(OUT_MAIN, 'w', encoding='utf-8') as f:
        json.dump(products, f, ensure_ascii=False, separators=(',', ':'))

    with open(OUT_SPECS, 'w', encoding='utf-8') as f:
        json.dump(specs_map, f, ensure_ascii=False, separators=(',', ':'))

    import os
    print('Товаров: %d' % len(products))
    print('specs у %d товаров' % len(specs_map))
    print('%s: %.1f МБ' % (OUT_MAIN, os.path.getsize(OUT_MAIN) / 1e6))
    print('%s: %.1f МБ' % (OUT_SPECS, os.path.getsize(OUT_SPECS) / 1e6))


if __name__ == '__main__':
    main()
