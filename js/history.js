// js/history.js — история поиска и недавно просмотренные товары
// Хранится в localStorage: avira_search_history, avira_viewed

(function() {
  var HKEY = 'avira_search_history';
  var VKEY = 'avira_viewed';
  var HMAX = 10;   // максимум запросов в истории
  var VMAX = 12;   // максимум просмотренных товаров

  function read(key) {
    var arr;
    try { arr = JSON.parse(localStorage.getItem(key) || '[]'); }
    catch (e) { return []; }
    if (!Array.isArray(arr)) return [];
    // защита от старых/битых записей (строки вместо объектов и наоборот)
    return arr.filter(function(item) {
      if (!item || typeof item !== 'object') return false;
      // история поиска хранит q, просмотренные — key
      return (typeof item.q === 'string' && item.q) || (typeof item.key === 'string' && item.key);
    });
  }
  function write(key, arr) {
    try { localStorage.setItem(key, JSON.stringify(arr)); } catch (e) {}
  }

  // === История поиска ===
  window.getSearchHistory = function() { return read(HKEY); };

  window.addSearchQuery = function(q) {
    q = (q || '').trim();
    if (q.length < 2) return;
    var hist = read(HKEY);
    hist = hist.filter(function(item) { return String(item.q).toLowerCase() !== q.toLowerCase(); });
    hist.unshift({ q: q, t: Date.now() });
    if (hist.length > HMAX) hist = hist.slice(0, HMAX);
    write(HKEY, hist);
  };

  window.clearSearchHistory = function() {
    write(HKEY, []);
    var box = document.getElementById('searchHistoryBox');
    if (box) box.style.display = 'none';
  };

  // Показать всплывающую историю поиска под полем ввода
  window.showSearchHistory = function(input) {
    var hist = read(HKEY);
    var old = document.getElementById('searchHistoryBox');
    if (old) old.remove();
    if (!hist.length) return;

    var box = document.createElement('div');
    box.id = 'searchHistoryBox';
    box.className = 'search-history-box';

    var head = document.createElement('div');
    head.className = 'sh-head';
    var title = document.createElement('span');
    title.textContent = 'История поиска';
    var clr = document.createElement('button');
    clr.type = 'button';
    clr.className = 'sh-clear';
    clr.textContent = 'Очистить';
    clr.onclick = function() { window.clearSearchHistory(); };
    head.appendChild(title);
    head.appendChild(clr);
    box.appendChild(head);

    hist.forEach(function(item) {
      var a = document.createElement('a');
      a.className = 'sh-item';
      a.href = 'search.html?q=' + encodeURIComponent(item.q);
      a.textContent = item.q;
      box.appendChild(a);
    });

    var wrap = input.closest('.search-wrap') || input.parentElement;
    if (wrap) {
      if (getComputedStyle(wrap).position === 'static') wrap.style.position = 'relative';
      wrap.appendChild(box);
    }
  };

  window.hideSearchHistory = function() {
    var box = document.getElementById('searchHistoryBox');
    if (box) box.remove();
  };

  // === Недавно просмотренные ===
  // p — объект товара: { name, art, price, img, brand }
  window.addViewedProduct = function(p) {
    if (!p || !p.name) return;
    // Артикулы из CSV могут содержать \r (CRLF внутри полей) — чистим
    function clean(s) { return String(s || '').replace(/[\r\n]+/g, ' ').trim(); }
    p = { name: clean(p.name), art: clean(p.art), price: clean(p.price), img: clean(p.img), brand: clean(p.brand), idx: p.idx };
    var key = p.art || p.name;
    var viewed = read(VKEY);
    viewed = viewed.filter(function(item) { return item.key !== key; });
    viewed.unshift({
      key: key,
      name: p.name,
      art: p.art || '',
      price: p.price || '',
      img: p.img || '',
      brand: p.brand || '',
      idx: (typeof p.idx === 'number') ? p.idx : -1,
      t: Date.now()
    });
    if (viewed.length > VMAX) viewed = viewed.slice(0, VMAX);
    write(VKEY, viewed);
  };

  window.getViewedProducts = function() { return read(VKEY); };

  // Отрисовка блока «Вы недавно смотрели» в указанный контейнер
  window.renderViewedProducts = function(containerId, limit) {
    var el = document.getElementById(containerId);
    if (!el) return;
    var viewed = read(VKEY);
    if (!viewed.length) { el.style.display = 'none'; return; }
    el.style.display = '';
    var items = viewed.slice(0, limit || 6);
    var html = '<h2 class="rv-head">Вы недавно смотрели</h2><div class="rv-grid">';
    items.forEach(function(p) {
      var href = p.idx >= 0 ? 'product.html?i=' + p.idx : 'search.html?q=' + encodeURIComponent(p.art || p.name);
      var price = p.price ? '<div class="rv-price">' + p.price + ' руб.</div>' : '<div class="rv-price rv-price-none">Цена по запросу</div>';
      html += '<a class="rv-card" href="' + href + '">' +
        '<div class="rv-img">' + (p.img ? '<img src="' + p.img + '" alt="" loading="lazy">' : '<span class="rv-noimg">Нет фото</span>') + '</div>' +
        '<div class="rv-brand">' + (p.brand || '') + '</div>' +
        '<div class="rv-name">' + p.name + '</div>' + price + '</a>';
    });
    html += '</div>';
    el.innerHTML = html;
  };
})();

// === Автоподключение к формам поиска на всех страницах ===
document.addEventListener('DOMContentLoaded', function() {
  var forms = document.querySelectorAll('.search-wrap');
  forms.forEach(function(form) {
    var input = form.querySelector('input[name="q"]');
    if (!input) return;
    input.addEventListener('focus', function() {
      showSearchHistory(input);
    });
    input.addEventListener('blur', function() {
      setTimeout(hideSearchHistory, 200);
    });
    form.addEventListener('submit', function() {
      var q = input.value.trim();
      if (q) addSearchQuery(q);
    });
  });
});
