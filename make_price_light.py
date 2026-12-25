#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# Собрать price_light.json из price.json для списков и поиска.
# Тот же порядок строк, но описание (desc) обрезано до 100 символов:
# в списках оно показывается одной строкой, полное нужно только на карточке товара.
# Порядок строк не меняется, индексы товаров совпадают с полным price.json.
# Запуск: python3 make_price_light.py
import json
import os
SRC = 'price.json'
OUT = 'price_light.json'
DESC_MAX = 100
def main():
    with open(SRC, encoding='utf-8') as f:
        rows = json.load(f)
    light = [r[:7] + [(r[7] or '')[:DESC_MAX], r[8] if len(r) > 8 else ''] for r in rows]
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(light, f, ensure_ascii=False, separators=(',', ':'))
    print('Строк: %d' % len(light))
    print('%s: %.1f МБ' % (OUT, os.path.getsize(OUT) / 1e6))
if __name__ == '__main__':
    main()
