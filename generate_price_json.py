#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Генератор price.json для сайта АвираГруппСтрой.

Читает price.csv (10 колонок, ';', UTF-8 BOM) и создаёт:
  1) price.json       — компактный массив массивов (БЕЗ specs — 27 МБ вместо 74 МБ CSV)
  2) price_specs.json — артикул -> характеристики (для ленивой загрузки в product.html)

Формат price.json (порядок полей фиксированный, соответствует PKEYS в js/catalog.js):
  [cat1, cat2, cat3, name, art, brand, price, desc, img]

Если description_short пустой, краткое описание генерируется из характеристики
или категории. Исходные описания поставщика не изменяются.

Запуск:  python3 generate_price_json.py
Выход:   price.json, price_light.json, price_specs.json (в корне репозитория)
"""

import csv
import json
import re
import sys

SRC = 'price.csv'
OUT_MAIN = 'price.json'
OUT_SPECS = 'price_specs.json'
OUT_LIGHT = 'price_light.json'
LIGHT_DESC_MAX = 100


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


# Служебные строки характеристик, которые не дают полезного краткого описания.
NO_USE_SPECS = re.compile(
    r'^(?:\s*(?:-{2,}|\[\[\[|\"\"\"|НОВИНКА!?|новинка!?|нет данных|нет характеристики)\s*)+$',
    re.I,
)

# Приоритетные поля для короткого описания. Берём не все характеристики,
# а только те, которые действительно помогают понять товар.
PREFERRED_KEYS = (
    'назначение',
    'описание',
    'применение',
    'области применения',
    'материал',
    'состав',
    'тип',
    'вид',
    'комплектация',
    'набор',
    'назначение использования',
)

IGNORE_KEYS = (
    'артикул',
    'арт',
    'vendor',
    'код товара',
    'штрихкод',
    'EAN',
    'гарантия',
    'срок хранения',
    'упаковка',
    'количество в упаковке',
    'габариты',
    'вес',
    'масса',
    'длина',
    'ширина',
    'высота',
    'толщина',
    'объём',
    'объем',
    'размер',
)


def split_spec_pairs(specs: str):
    """Разбить характеристики на пары 'ключ: значение' даже без переводов строк."""
    if not specs:
        return []
    text = specs.replace('\r', '\n')
    # В CSV характеристики часто склеены без пробела после запятой.
    # Отдельные описательные предложения часто идут после запятой.
    text = re.sub(r',(?=\s*[А-ЯA-ZЁ][^.]{25,})', '; ', text)
    text = re.sub(r',(?=\s*[А-ЯA-ZЁ][^:]{1,60}:)', '; ', text)
    text = re.sub(r',(?=\s*[А-ЯA-ZЁ][^:;]{20,})', '; ', text)
    raw_parts = re.split(r'[;\n]+', text)
    pairs = []
    for part in raw_parts:
        part = part.strip(' -—–|')
        if not part:
            continue
        if ':' not in part:
            pairs.append(('', part))
            continue
        key, value = part.split(':', 1)
        pairs.append((key.strip(' []'), value.strip()))
    return pairs


def specs_to_short_description(specs: str, cat3: str = '', cat2: str = '') -> str:
    """Сформировать короткое описание из характеристик без выдуманных фактов."""
    pairs = split_spec_pairs(specs)
    if not pairs:
        return ''

    descriptive = []
    keyed = []
    for key, value in pairs:
        value = re.sub(r'\s+', ' ', value).strip(' ;,-')
        if not value or len(value) < 2:
            continue
        low_key = key.lower()
        low_value = value.lower()
        if low_value in {'нет', 'не применяется', 'н/д', '-', '—'}:
            continue
        if any(x in low_key for x in IGNORE_KEYS):
            continue
        if not key:
            if len(value) >= 12 and not re.fullmatch(r'[\d\s.,;:%()+/-]+', value):
                descriptive.append(value)
        else:
            keyed.append((low_key, value))

    # Сначала содержательные поля, затем остальные характеристики.
    keyed.sort(key=lambda item: (
        0 if any(k in item[0] for k in ('назначение', 'описание', 'применение', 'области применения')) else 1,
        0 if any(k in item[0] for k in PREFERRED_KEYS) else 1,
        -len(item[1]),
    ))
    descriptive.sort(key=len, reverse=True)

    parts = []
    total = 0
    candidates = [value for value in descriptive] + [f'{key.capitalize()}: {value}' for key, value in keyed]
    for addition in candidates:
        if parts and total + len(addition) + 3 > 140:
            continue
        parts.append(addition)
        total += len(addition) + (3 if len(parts) > 1 else 0)
        if total >= 140:
            break

    result = ' | '.join(parts)
    result = re.sub(r'\.+', '.', result)
    result = re.sub(r'\s+', ' ', result).strip(' |')
    if len(result) > 160:
        result = result[:157].rstrip(' .|') + '…'
    return result

def fallback_description(name: str, cat3: str = '', cat2: str = '', cat1: str = '') -> str:
    """Последний запасной вариант: короткая строка о принадлежности к разделу."""
    category = cat3 or cat2 or cat1
    if not category:
        return ''
    return f'Товар раздела «{category}»'


def main():
    products = []          # массив массивов (компактно)
    specs_map = {}         # артикул -> specs (только непустые)
    seen = set()           # защита от дублей артикулов в specs
    generated_desc = 0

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
            specs = clean_specs(row[i_specs] if i_specs >= 0 else '')
            img = clean_img(row[i_img] if i_img >= 0 else '')

            if not desc:
                if specs and not NO_USE_SPECS.match(specs):
                    desc = specs_to_short_description(specs, cat3, cat2)
                if not desc:
                    desc = fallback_description(name, cat3, cat2, cat1)
                if desc:
                    generated_desc += 1

            products.append([cat1, cat2, cat3, name, art, brand, price, desc, img])
            if specs and art and art not in seen:
                specs_map[art] = specs
                seen.add(art)
            n += 1

    with open(OUT_MAIN, 'w', encoding='utf-8') as f:
        json.dump(products, f, ensure_ascii=False, separators=(',', ':'))

    # Лёгкий файл для списков/поиска: тот же порядок строк, desc обрезан.
    light = [row[:7] + [(row[7] or '')[:LIGHT_DESC_MAX], row[8]] for row in products]
    with open(OUT_LIGHT, 'w', encoding='utf-8') as f:
        json.dump(light, f, ensure_ascii=False, separators=(',', ':'))

    with open(OUT_SPECS, 'w', encoding='utf-8') as f:
        json.dump(specs_map, f, ensure_ascii=False, separators=(',', ':'))

    import os
    print('Товаров: %d' % len(products))
    print('Сгенерировано описаний там, где их не было: %d' % generated_desc)
    print('specs у %d товаров' % len(specs_map))
    print('%s: %.1f МБ' % (OUT_MAIN, os.path.getsize(OUT_MAIN) / 1e6))
    print('%s: %.1f МБ' % (OUT_SPECS, os.path.getsize(OUT_SPECS) / 1e6))
    print('%s: %.1f МБ' % (OUT_LIGHT, os.path.getsize(OUT_LIGHT) / 1e6))


if __name__ == '__main__':
    main()
