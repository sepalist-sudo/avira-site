// js/extras.js — сумма корзины в шапке, избранное, уведомления о наличии
(function() {
  var FKEY = 'avira_favorites';

  // === Сумма корзины в шапке ===
  function getNumericPrice(priceStr) {
    if (!priceStr) return 0;
    var cleaned = String(priceStr).replace(/\s/g, '').replace(',', '.');
    var num = parseFloat(cleaned);
    return isNaN(num) ? 0 : num;
  }

  function formatSum(n) {
    return Math.round(n * 100) / 100;
  }

  window.updateCartHeader = function() {
    var el = document.getElementById('cartSum');
    if (!el || typeof getCart !== 'function') return;
    var cart = getCart();
    if (!cart.length) { el.textContent = ''; return; }
    var total = 0, hasPriced = false;
    cart.forEach(function(item) {
      var p = getNumericPrice(item.price);
      if (p > 0) { hasPriced = true; total += p * (item.qty || 1); }
    });
    el.textContent = hasPriced ? 'на ' + formatSum(total) + ' руб.' : 'по запросу';
  };

  // === Избранное ===
  function readFav() {
    var arr;
    try { arr = JSON.parse(localStorage.getItem(FKEY) || '[]'); }
    catch (e) { return []; }
    if (!Array.isArray(arr)) return [];
    return arr.filter(function(item) { return item && typeof item === 'object' && item.key; });
  }

  function writeFav(arr) {
    try { localStorage.setItem(FKEY, JSON.stringify(arr)); } catch (e) {}
  }

  window.getFavorites = function() { return readFav(); };

  window.isFavorite = function(key) {
    return readFav().some(function(i) { return i.key === key; });
  };

  window.toggleFavorite = function(p) {
    if (!p || !p.key) return;
    var fav = readFav();
    var exists = fav.some(function(i) { return i.key === p.key; });
    if (exists) {
      fav = fav.filter(function(i) { return i.key !== p.key; });
    } else {
      fav.unshift({ key: p.key, name: p.name || '', art: p.art || '', price: p.price || '', img: p.img || '', brand: p.brand || '', idx: (typeof p.idx === 'number') ? p.idx : -1, t: Date.now() });
    }
    writeFav(fav);
    updateFavBadges();
    // Перерисовать блок избранного, если он на странице
    if (typeof renderFavorites === 'function') renderFavorites();
    return !exists;
  };

  window.updateFavBadges = function() {
    var badge = document.getElementById('favCount');
    if (badge) badge.textContent = readFav().length;
  };

  // === Кнопка «в избранное» на карточках ===
  // Создаёт сердечко поверх картинки в .list-img
  window.renderFavButtons = function() {
    if (typeof window.allProducts === 'undefined' || !window.allProducts) return;
    var cards = document.querySelectorAll('.list-item .list-img');
    cards.forEach(function(box) {
      if (box.dataset.favReady) return;
      var link = box.querySelector('a');
      if (!link) return; // нет фото — не вешаем
      var href = link.getAttribute('href') || '';
      var m = href.match(/product\.html\?i=(\d+)/);
      if (!m) return;
      var idx = parseInt(m[1], 10);
      var p = window.allProducts[idx];
      if (!p) return;
      var key = p.art || ('ID' + idx);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fav-btn' + (window.isFavorite(key) ? ' fav-active' : '');
      btn.innerHTML = '♥';
      btn.title = 'В избранное';
      btn.addEventListener('click', function(ev) {
        ev.preventDefault();
        ev.stopPropagation();
        var added = window.toggleFavorite({ key: key, name: p.name, art: p.art || '', price: p.price || '', img: p.img || '', brand: p.brand || '', idx: idx });
        btn.classList.toggle('fav-active', added);
      });
      box.appendChild(btn);
      box.dataset.favReady = '1';
    });
  };

  // === Отрисовка блока «Избранное» ===
  window.renderFavorites = function() {
    var el = document.getElementById('favoritesSection');
    if (!el) return;
    var fav = readFav();
    if (!fav.length) { el.style.display = 'none'; return; }
    el.style.display = '';
    var html = '<h2 class="rv-head">Избранное</h2><div class="rv-grid">';
    fav.forEach(function(p) {
      var href = (typeof p.idx === 'number' && p.idx >= 0) ? 'product.html?i=' + p.idx : 'search.html?q=' + encodeURIComponent(p.art || p.name);
      var price = p.price ? '<div class="rv-price">' + p.price + ' руб.</div>' : '<div class="rv-price rv-price-none">Цена по запросу</div>';
      html += '<a class="rv-card" href="' + href + '">' +
        '<div class="rv-img">' + (p.img ? '<img src="' + p.img + '" alt="" loading="lazy">' : '<span class="rv-noimg">Нет фото</span>') + '</div>' +
        '<div class="rv-brand">' + (p.brand || '') + '</div>' +
        '<div class="rv-name">' + p.name + '</div>' + price + '</a>';
    });
    html += '</div>';
    el.innerHTML = html;
  };

  // === Уведомление о наличии ===
  window.notifyAboutRestock = function(p) {
    var subject = 'Уведомление о наличии: ' + (p.name || 'товар').substring(0, 80);
    var body = 'Прошу сообщить о поступлении товара:\n\n' +
      'Название: ' + (p.name || '') + '\n' +
      'Артикул: ' + (p.art || '—') + '\n' +
      'Бренд: ' + (p.brand || '—') + '\n\n' +
      'Контакты для связи:';
    window.location.href = 'mailto:aviragrupp@mail.ru?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  };

  // === Автозапуск ===
  document.addEventListener('DOMContentLoaded', function() {
    updateCartHeader();
    updateFavBadges();
    if (typeof getCart === 'function') {
      // Обновлять сумму при изменении корзины
      var origSave = window.saveCart;
      if (typeof origSave === 'function') {
        window.saveCart = function(cart) {
          origSave(cart);
          updateCartHeader();
        };
      }
    }
  });
  // Color numeric text in static and dynamically rendered content.
  function colorNumbers(root) {
    if (!root || !document.createTreeWalker) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function(node) {
        if (!node.nodeValue || !/[0-9]/.test(node.nodeValue)) return NodeFilter.FILTER_REJECT;
        var parent = node.parentElement;
        if (!parent || parent.closest('script, style, textarea, .avira-number')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function(node) {
      var parent = node.parentNode;
      if (!parent || parent.nodeType !== 1) return;
      var fragment = document.createDocumentFragment();
      node.nodeValue.split(/([0-9]+)/).forEach(function(part) {
        if (/^[0-9]+$/.test(part)) {
          var span = document.createElement('span');
          span.className = 'avira-number';
          span.textContent = part;
          fragment.appendChild(span);
        } else {
          fragment.appendChild(document.createTextNode(part));
        }
      });
      parent.replaceChild(fragment, node);
    });
  }

  window.aviraColorNumbers = function(root) { colorNumbers(root || document.body); };

  document.addEventListener('DOMContentLoaded', function() {
    colorNumbers(document.body);
    if (window.MutationObserver) {
      var observer = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
          Array.prototype.forEach.call(mutation.addedNodes, function(node) {
            if (node.nodeType === 1) colorNumbers(node);
          });
        });
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  });

})();
