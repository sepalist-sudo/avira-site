// js/catalog.js
function parseCSV(text) {
    var firstLine = text.split('\n')[0];
    var semicolons = (firstLine.match(/;/g) || []).length; 
    var commas = (firstLine.match(/,/g) || []).length; 
    var tabs = (firstLine.match(/\t/g) || []).length;
    var delimiter = ';'; 
    if (commas > semicolons && commas > tabs) delimiter = ',';
    if (tabs > semicolons && tabs > commas) delimiter = '\t';
    var rows = []; var row = []; var cur = ''; var inQuotes = false;
    for (var i = 0; i < text.length; i++) {
        var ch = text[i]; var next = text[i + 1];
        if (ch === '"') { if (inQuotes && next === '"') { cur += '"'; i++; } else { inQuotes = !inQuotes; } } 
        else if (ch === delimiter && !inQuotes) { row.push(cur.trim()); cur = ''; } 
        else if ((ch === '\n' || (ch === '\r' && next === '\n')) && !inQuotes) { if (ch === '\r') i++; row.push(cur.trim()); if (row.length > 1) rows.push(row); row = []; cur = ''; } 
        else { cur += ch; } 
    }
    if (cur || row.length) { row.push(cur.trim()); rows.push(row); } return rows;
}

// Нормализация искажённых категорий (Eland: 'ш' вместо 'о')
var CAT_NORMALIZE = {
    'аккумшляторные': 'аккумуляторные',
    'ш': 'о'
};

function normalizeCat(cat) {
    if (!cat) return '';
    var cl = cat.toLowerCase().trim();
    // Map known corrupted names
    var map = {
        'аккумшляторные': 'аккумуляторные',
        'шляторные': 'ляторные',
        'тримшеры': 'триммеры',
        'шланги': 'шланги', // leave as-is
        'мшни': 'шлифы',
        'алмшзные': 'алмазные',
        'мшсители': 'месители',
        'мштина': 'штина',
        'штин': 'стин',
        'ш': 'о'
    };
    // Simple replacement: if category contains 'ш' and looks like a corrupted word
    // Replace 'ш' with 'о' only in known patterns
    var result = cl;
    // Apply specific replacements
    result = result.replace(/аккумшляторн/g, 'аккумуляторн');
    result = result.replace(/тримшер/g, 'триммер');
    result = result.replace(/мшни/g, 'шлиф');
    result = result.replace(/алмшзн/g, 'алмазн');
    result = result.replace(/мшсител/g, 'месител');
    result = result.replace(/мштин/g, 'штин');
    result = result.replace(/мшк/g, 'шк');
    result = result.replace(/шляторн/g, 'ляторн');
    // For remaining: if the word has 'ш' where 'о' makes sense
    result = result.replace(/ш/g, 'о');
    return result;
}

function processCSVToArray(csvText, sourceName) {
    var result = [];
    try {
        var rows = parseCSV(csvText); if (rows.length < 2) return result;
        var headers = rows[0].map(function(h) { return h.replace(/^\ufeff/, '').trim().toLowerCase(); });
        function getIdx(exactNames, partialNames) {
            for (var i = 0; i < exactNames.length; i++) { var idx = headers.indexOf(exactNames[i]); if (idx !== -1) return idx; }
            if (partialNames) { for (var i = 0; i < headers.length; i++) { for (var j = 0; j < partialNames.length; j++) { if (headers[i].indexOf(partialNames[j]) !== -1) return i; } } }
            return -1;
        }
        var idxName = getIdx(['name', 'наименование элемента', 'наименование'], ['наименование']);
        var idxArt = getIdx(['vendor_code', 'артикул'], ['артикул']);
        var idxBrand = getIdx(['brand', 'бренд', 'производитель'], ['бренд', 'производитель']);
        var idxPrice = getIdx(['цена "розничная цена"', 'цена рц', 'price', 'цена'], ['цена']);
        var idxDesc = getIdx(['description_short', 'детальное описание', 'описание'], ['описание']);
        var idxSpecs = getIdx(['specs', 'характеристики'], ['характеристик']);
        var idxImg = getIdx(['media_img', 'детальная картинка', 'изображение/1'], ['картинка', 'фото']);
        var idxCat1 = getIdx(['parentid_name1', 'название основго раздела', 'группа товаров'], ['раздел', 'категория']);
        var idxCat2 = getIdx(['parentid_name2', 'название раздела', 'подкатегория'], ['подкатегория']);
        var idxCat3 = getIdx(['parentid_name3', 'название подраздела', 'подраздел'], ['подраздел']);
        
        if (idxName === -1 || idxArt === -1) return result;
        
        for (var i = 1; i < rows.length; i++) {
            var r = rows[i]; if (!r[idxName]) continue;
            
            var descText = idxDesc >= 0 ? r[idxDesc] : ''; 
            descText = descText.replace(/<[^>]*>?/gm, '').replace(/\s+/g, ' ').trim(); 
            
            var specsText = idxSpecs >= 0 ? r[idxSpecs] : '';
            if (specsText) {
                specsText = specsText
                    .replace(/\r/g, '\n')
                    .replace(/<br\s*\/?>/gi, '\n')
                    .replace(/<\/t[rd]>/gi, '\n')
                    .replace(/<[^>]*>?/gm, '')
                    .replace(/&nbsp;/g, ' ')
                    .replace(/[ \t]+/g, ' ')
                    .replace(/\n[ \t]+/g, '\n')
                    .replace(/\n{2,}/g, '\n')
                    .trim();
            }
            
            var priceVal = idxPrice >= 0 ? (r[idxPrice] || '') : '';
            priceVal = priceVal.replace(/\.0+$/, '').replace(/\./g, ',');
            
            var imgUrl = idxImg >= 0 ? r[idxImg] : ''; 
            if (imgUrl.indexOf('|') !== -1) imgUrl = imgUrl.split('|')[0]; 
            if (imgUrl.indexOf(',') !== -1) imgUrl = imgUrl.split(',')[0];
            
            // Normalize categories (fix corrupted Eland: 'ш' instead of 'о')
            var cat1 = idxCat1 >= 0 ? r[idxCat1] : '';
            var cat2 = idxCat2 >= 0 ? r[idxCat2] : '';
            var cat3 = idxCat3 >= 0 ? r[idxCat3] : '';
            
            // Fix known corrupted category names in Eland
            if (cat1) {
                cat1 = cat1.replace(/аккумшляторн/g, 'аккумуляторн').replace(/тримшер/g, 'триммер').replace(/алмшзн/g, 'алмазн');
            }
            if (cat2) {
                cat2 = cat2.replace(/аккумшляторн/g, 'аккумуляторн').replace(/тримшер/g, 'триммер').replace(/алмшзн/g, 'алмазн');
            }
            if (cat3) {
                cat3 = cat3.replace(/аккумшляторн/g, 'аккумуляторн').replace(/тримшер/g, 'триммер').replace(/алмшзн/g, 'алмазн');
            }
            
            // Fallback: if cat1 is empty, use cat2
            if (!cat1 && cat2) cat1 = cat2;
            
            result.push({ 
                name: r[idxName], 
                art: r[idxArt], 
                brand: idxBrand >= 0 ? r[idxBrand] : '', 
                price: priceVal, 
                desc: descText, 
                specs: specsText,
                img: imgUrl,
                cat1: cat1,
                cat2: cat2,
                cat3: cat3,
                source: sourceName
            });
        }
    } catch(e) { console.error('Ошибка при чтении ' + sourceName, e); } 
    return result;
}

function loadFile(url, callback, onProgress) {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', url, true);
    xhr.responseType = 'arraybuffer';
    xhr.onprogress = function(e) {
        if (onProgress && e && e.lengthComputable && e.total > 0) {
            onProgress(Math.round(e.loaded / e.total * 100));
        }
    };
    xhr.onload = function() {
        if (xhr.status === 200 || xhr.status === 0) {
            var text = '';
            try {
                try { text = new TextDecoder('utf-8', { fatal: true }).decode(xhr.response); }
                catch (e) { text = new TextDecoder('windows-1251').decode(xhr.response); }
            } catch (e) { text = ''; }
            callback(text);
        } else { callback(''); }
    };
    xhr.onerror = function() { callback(''); };
    xhr.send();
}

// Полоса загрузки на странице поиска (statusBox есть только на search.html).
// На остальных страницах этого элемента нет — функции просто ничего не делают.
var _lastLoadPct = -1;
function showLoadProgress(pct) {
    if (pct === _lastLoadPct) return; // onprogress может сыпать одинаковые значения — не перестраиваем DOM зря
    _lastLoadPct = pct;
    try {
        var sb = document.getElementById('statusBox');
        if (!sb) return;
        sb.style.display = '';
        var bar = document.createElement('div');
        bar.style.cssText = 'height:6px;background:#e2e8f0;border-radius:3px;margin-top:6px;overflow:hidden';
        var fill = document.createElement('div');
        fill.style.cssText = 'height:100%;background:#245B8A;width:' + pct + '%';
        bar.appendChild(fill);
        sb.innerHTML = '';
        sb.appendChild(document.createTextNode('Загрузка товаров… ' + pct + '%'));
        sb.appendChild(bar);
    } catch (e) {}
}

function showLoadError() {
    try {
        var sb = document.getElementById('statusBox');
        if (!sb) return;
        sb.style.display = '';
        var msg = document.createElement('span');
        msg.style.color = 'red';
        msg.textContent = 'Не удалось загрузить товары. Проверьте интернет и попробуйте ещё раз.';
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = 'Повторить';
        btn.style.marginLeft = '8px';
        btn.style.cursor = 'pointer';
        btn.onclick = function() { window.location.reload(); };
        sb.innerHTML = '';
        sb.appendChild(msg);
        sb.appendChild(document.createTextNode(' '));
        sb.appendChild(btn);
    } catch (e) {}
}

// Порядок полей в price.json / price_light.json (PKEYS):
// [cat1, cat2, cat3, name, art, brand, price, desc, img]
var PKEYS = ['cat1', 'cat2', 'cat3', 'name', 'art', 'brand', 'price', 'desc', 'img'];

// Кэш уже загруженных товаров на время открытой страницы:
// повторный вызов (например, поиск запчастей по Enter) не качает файл заново.
var _productsCache = {};

function loadProductsFrom(url, callback, onProgress) {
    var entry = _productsCache[url];
    if (entry && entry.done) { callback(entry.products); return; }
    if (!entry) {
        entry = _productsCache[url] = { done: false, products: null, callbacks: [callback] };
        loadFile(url, function(jsonText) {
            var products = [];
            try {
                var rows = JSON.parse(jsonText);
                for (var i = 0; i < rows.length; i++) {
                    var r = rows[i], o = {};
                    for (var k = 0; k < PKEYS.length; k++) { o[PKEYS[k]] = r[k] || ''; }
                    o.specs = ''; // характеристики грузятся лениво из price_specs.json (product.html)
                    o.source = 'tools';
                    products.push(o);
                }
            } catch(e) { if (jsonText) { console.error('Ошибка разбора ' + url, e); } }
            entry.products = products;
            var cbs = entry.callbacks;
            entry.callbacks = [];
            if (products.length) {
                entry.done = true; // кэшируем только успешную загрузку
            } else {
                // Пустой результат = файл не загрузился/не распарсился. Не кэшируем:
                // иначе повторный вызов (напр. новый поиск запчастей) так и вернёт пустоту до перезагрузки страницы.
                delete _productsCache[url];
            }
            for (var i = 0; i < cbs.length; i++) { cbs[i](products); }
        }, function(pct) {
            showLoadProgress(pct);
            if (onProgress) onProgress(pct);
        });
        return;
    }
    entry.callbacks.push(callback);
}

// Лёгкий файл для списков и поиска: тот же порядок строк, что в price.json,
// но desc обрезан до 100 символов (собирается make_price_light.py (автоматически, GitHub Actions)).
// Полное описание показывается на карточке товара (product.html грузит полный price.json).
// Если лёгкого файла ещё нет — автоматически откатываемся на полный.
function loadLightProducts(callback, onProgress) {
    loadProductsFrom('./price_light.json', function(products) {
        if (products && products.length) { callback(products); return; }
        loadProductsFrom('./price.json', callback, onProgress);
    }, onProgress);
}

function loadAllProducts(callback, onProgress) {
    // Быстрый формат: предсобранный JSON вместо медленного парсинга 74МБ CSV в браузере.
    // price.csv остаётся в репозитории как исходник; при его обновлении запускать generate_price_json.py.
    // Страницы search.html и parts.html работают только со списком товаров — им достаточно лёгкого файла.
    var wrapped = function(products) {
        callback(products);
        if (!products || !products.length) { showLoadError(); }
    };
    var path = '';
    try { path = (window.location && window.location.pathname) || ''; } catch(e) {}
    if (/(^|\/)(search|parts)\.html$/.test(path)) {
        loadLightProducts(wrapped, onProgress);
    } else {
        loadProductsFrom('./price.json', wrapped, onProgress);
    }
}
