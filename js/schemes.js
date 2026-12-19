// js/schemes.js — каталог схем запчастей: данные моделей, фильтры, рендер
(function() {
  // === БАЗА СХЕМ ===
  // brand, type, models[]: {model, parts[]: {num, name, art?}}
  // art — артикул запчастей из нашего прайса (если есть), иначе пусто
  var SCHEMES = [
    {
      brand: 'MAKITA', type: 'Перфоратор', models: [
        { model: 'HR 1840', parts: [
          { num: 1, name: 'Корпус редуктора' },
          { num: 2, name: 'Якорь (ротор)' },
          { num: 3, name: 'Статор (обмотка)' },
          { num: 4, name: 'Щёткодержатель с щётками' },
          { num: 5, name: 'Патрон SDS-plus' },
          { num: 6, name: 'Поршень с ударником' },
          { num: 7, name: 'Подшипник' },
          { num: 8, name: 'Кнопка выключателя' }
        ]},
        { model: 'HR 2470', parts: [
          { num: 1, name: 'Корпус редуктора' },
          { num: 2, name: 'Якорь (ротор)' },
          { num: 3, name: 'Статор (обмотка)' },
          { num: 4, name: 'Щёткодержатель с щётками' },
          { num: 5, name: 'Патрон SDS-plus' },
          { num: 6, name: 'Поршень с ударником' },
          { num: 7, name: 'Подшипник' }
        ]}
      ]
    },
    {
      brand: 'WORTEX', type: 'Шлифмашина угловая', models: [
        { model: 'W 900', parts: [
          { num: 1, name: 'Корпус' },
          { num: 2, name: 'Якорь (ротор)' },
          { num: 3, name: 'Статор (обмотка)' },
          { num: 4, name: 'Щёткодержатель с щётками' },
          { num: 5, name: 'Шестерня редуктора' },
          { num: 6, name: 'Подшипник' },
          { num: 7, name: 'Кнопка выключателя' },
          { num: 8, name: 'Прижимная фланцевая пара' }
        ]}
      ]
    },
    {
      brand: 'BULL', type: 'Шлифмашина угловая', models: [
        { model: 'SR 1252', parts: [
          { num: 1, name: 'Корпус' },
          { num: 2, name: 'Якорь (ротор)' },
          { num: 3, name: 'Статор (обмотка)' },
          { num: 4, name: 'Щёткодержатель с щётками' },
          { num: 5, name: 'Шестерня редуктора' },
          { num: 6, name: 'Подшипник' },
          { num: 7, name: 'Прижимная фланцевая пара' }
        ]}
      ]
    },
    {
      brand: 'WORTEX', type: 'Газонокосилка', models: [
        { model: 'CLE 1650', parts: [
          { num: 1, name: 'Нож газонокосилки' },
          { num: 2, name: 'Коленвал' },
          { num: 3, name: 'Свеча зажигания' },
          { num: 4, name: 'Воздушный фильтр' },
          { num: 5, name: 'Карбюратор' },
          { num: 6, name: 'Топливный шланг' },
          { num: 7, name: 'Колодка тормоза' },
          { num: 8, name: 'Руляжка с тросами' }
        ]}
      ]
    },
    {
      brand: 'CHAMPION', type: 'Газонокосилка', models: [
        { model: 'CTM 4716', parts: [
          { num: 1, name: 'Нож газонокосилки' },
          { num: 2, name: 'Коленвал' },
          { num: 3, name: 'Свеча зажигания' },
          { num: 4, name: 'Воздушный фильтр' },
          { num: 5, name: 'Карбюратор' },
          { num: 6, name: 'Тросик газа' },
          { num: 7, name: 'Колодка тормоза' }
        ]}
      ]
    },
    {
      brand: 'CHAMPION', type: 'Триммер', models: [
        { model: 'CT 2316', parts: [
          { num: 1, name: 'Косильная головка (леска)' },
          { num: 2, name: 'Нож для триммера' },
          { num: 3, name: 'Свеча зажигания' },
          { num: 4, name: 'Топливный фильтр с шлангом' },
          { num: 5, name: 'Карбюратор' },
          { num: 6, name: 'Воздушный фильтр' },
          { num: 7, name: 'Ступень редуктора (нижний вал)' }
        ]}
      ]
    },
    {
      brand: 'ECO', type: 'Мотопомпа', models: [
        { model: 'WP-703C', parts: [
          { num: 1, name: 'Крыльчатка насоса' },
          { num: 2, name: 'Уплотнение вала' },
          { num: 3, name: 'Свеча зажигания' },
          { num: 4, name: 'Карбюратор' },
          { num: 5, name: 'Воздушный фильтр' },
          { num: 6, name: 'Топливный кран' },
          { num: 7, name: 'Прокладка крышки' }
        ]}
      ]
    },
    {
      brand: 'WORTEX', type: 'Мойка высокого давления', models: [
        { model: 'PW 1217', parts: [
          { num: 1, name: 'Пистолет распылительный' },
          { num: 2, name: 'Высоконапорный шланг' },
          { num: 3, name: 'Насос (головка)' },
          { num: 4, name: 'Клапан обратный' },
          { num: 5, name: 'Уплотнения насоса (ремкомплект)' },
          { num: 6, name: 'Двигатель (якорь + статор)' },
          { num: 7, name: 'Кнопка выключателя' }
        ]}
      ]
    },
    {
      brand: 'MAKITA', type: 'Дрель-шуруповёрт', models: [
        { model: 'FS 4000', parts: [
          { num: 1, name: 'Корпус редуктора' },
          { num: 2, name: 'Якорь (ротор)' },
          { num: 3, name: 'Статор (обмотка)' },
          { num: 4, name: 'Щёткодержатель с щётками' },
          { num: 5, name: 'Патрон БП' },
          { num: 6, name: 'Кнопка реверса' },
          { num: 7, name: 'Кулачковый переключатель' }
        ]}
      ]
    }
  ];

  // === УНИКАЛЬНЫЕ БРЕНДЫ И ТИПЫ ===
  function getBrands() {
    var set = {};
    SCHEMES.forEach(function(s) { set[s.brand] = true; });
    return Object.keys(set).sort();
  }
  function getTypes(brand) {
    var set = {};
    SCHEMES.forEach(function(s) {
      if (!brand || s.brand === brand) set[s.type] = true;
    });
    return Object.keys(set).sort();
  }
  function getModels(brand, type) {
    var out = [];
    SCHEMES.forEach(function(s) {
      if ((!brand || s.brand === brand) && (!type || s.type === type)) {
        s.models.forEach(function(m) { out.push({ brand: s.brand, type: s.type, model: m.model, parts: m.parts }); });
      }
    });
    return out;
  }

  // === ФИЛЬТРЫ ===
  function fillSelect(sel, values, allLabel) {
    sel.innerHTML = '';
    var opt = document.createElement('option');
    opt.value = '';
    opt.textContent = allLabel;
    sel.appendChild(opt);
    values.forEach(function(v) {
      var o = document.createElement('option');
      o.value = v;
      o.textContent = v;
      sel.appendChild(o);
    });
  }

  var state = { brand: '', type: '', model: '' };

  function renderModelList() {
    var box = document.getElementById('modelList');
    if (!box) return;
    var models = getModels(state.brand, state.type);
    box.innerHTML = '';
    if (!models.length) {
      box.innerHTML = '<div class="scheme-empty">Выберите бренд и тип техники — или сообщите нам модель, и мы подберём схему под заказ.</div>';
      return;
    }
    models.forEach(function(m) {
      var card = document.createElement('div');
      card.className = 'model-card' + (state.model === m.model && state.brand === m.brand ? ' active' : '');
      card.innerHTML = '<div class="mc-brand">' + m.brand + '</div>' +
        '<div class="mc-model">' + m.model + '</div>' +
        '<div class="mc-type">' + m.type + '</div>' +
        '<div class="mc-parts">' + m.parts.length + ' поз. на схеме</div>';
      card.addEventListener('click', function() {
        state.model = m.model;
        state.brand = m.brand;
        renderModelList();
        renderScheme(m);
      });
      box.appendChild(card);
    });
  }

  function renderScheme(m) {
    var box = document.getElementById('schemeView');
    if (!box) return;
    var rows = m.parts.map(function(p) {
      var artCell = p.art
        ? '<a class="part-art" href="search.html?q=' + encodeURIComponent(p.art) + '">' + p.art + '</a>'
        : '<button type="button" class="part-quote" data-part=\'' + JSON.stringify(p).replace(/'/g, '&#39;') + '\'>Запросить</button>';
      return '<tr><td class="pt-num">' + p.num + '</td><td>' + p.name + '</td><td>' + artCell + '</td></tr>';
    }).join('');

    box.innerHTML =
      '<div class="scheme-head">' +
        '<div><div class="sh-brand">' + m.brand + '</div><h2>' + m.model + '</h2><div class="sh-type">' + m.type + '</div></div>' +
        '<div class="sh-note">Схема уточняется. Наведите на номер детали — подберём по артикулу или выставим счёт.</div>' +
      '</div>' +
      '<div class="scheme-body">' +
        '<div class="scheme-img"><div class="scheme-placeholder">Схема «' + m.brand + ' ' + m.model + '»<br><span>взрывной чертёж — добавляется менеджером</span></div></div>' +
        '<table class="parts-table"><thead><tr><th>№</th><th>Деталь</th><th>Артикул / заявка</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '</div>';

    box.querySelectorAll('.part-quote').forEach(function(btn) {
      btn.addEventListener('click', function() {
        var p = JSON.parse(btn.dataset.part);
        var subject = 'Запрос запчасти: ' + m.brand + ' ' + m.model + ' — поз. ' + p.num;
        var body = 'Прошу подобрать и выставить счёт на запчасть:\n\n' +
          'Инструмент: ' + m.brand + ' ' + m.model + ' (' + m.type + ')\n' +
          'Позиция по схеме: №' + p.num + '\n' +
          'Деталь: ' + p.name + '\n' +
          'Количество: ____ шт.\n\n' +
          'Мои реквизиты (ЮЛ/ИП):\n' +
          'Название: \nУНП: \nТелефон: ';
        window.location.href = 'mailto:aviragrupp@mail.ru?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      });
    });
  }

  function applyFilters() {
    var bSel = document.getElementById('brandSel');
    var tSel = document.getElementById('typeSel');
    state.brand = bSel.value;
    state.type = tSel.value;
    state.model = '';
    // обновить список типов под бренд
    fillSelect(tSel, getTypes(state.brand), 'Все типы');
    renderModelList();
    var box = document.getElementById('schemeView');
    if (box) box.innerHTML = '';
  }

  document.addEventListener('DOMContentLoaded', function() {
    var bSel = document.getElementById('brandSel');
    var tSel = document.getElementById('typeSel');
    if (!bSel || !tSel) return;

    fillSelect(bSel, getBrands(), 'Все бренды');
    fillSelect(tSel, getTypes(''), 'Все типы');
    bSel.addEventListener('change', applyFilters);
    tSel.addEventListener('change', applyFilters);
    renderModelList();
  });
})();
