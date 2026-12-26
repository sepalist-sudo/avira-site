// js/auth.js
// Личный кабинет клиента. ЭТАП 1 — ПРОТОТИП на GitHub Pages.
//
// ВНИМАНИЕ: это НЕ настоящая авторизация. Пользователи, сессия и заказы
// хранятся только в localStorage этого браузера, пароли не настоящие
// (даже хеш демо — не криптография). Не вводите здесь настоящие пароли
// и персональные данные клиентов до переезда на постоянный хостинг.
//
// При переезде с GitHub этот файл заменяется настоящей реализацией
// (свой бэкенд или Supabase) с ТЕМ ЖЕ внешним API, страницы не переписываются:
//   AviraAuth.register(data)  -> {ok, user|error}   data: company, unp, legalAddress, contactPerson, phone, email, password, password2
//   AviraAuth.login(email, password) -> {ok, user|error}
//   AviraAuth.logout()
//   AviraAuth.currentUser()   -> профиль без пароля или null (клиент — только юрлицо)
//   AviraAuth.updateProfile(patch)    -> {ok, user|error}
//   AviraAuth.getOrders()     -> массив заказов текущего клиента (свежие сверху)
//   AviraAuth.saveOrder(order)       -> {ok, order|error}
//   AviraAuth.repeatOrder(orderId)   -> {ok, count|error}, кладёт товары заказа обратно в корзину
(function () {
    var USERS_KEY = 'avira_users';
    var SESSION_KEY = 'avira_session';
    var ORDERS_PREFIX = 'avira_orders_';

    function readJSON(key, fallback) {
        try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
    }
    function writeJSON(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
    function demoHash(str) {
        var h = 5381; str = String(str || '');
        for (var i = 0; i < str.length; i++) { h = ((h << 5) + h + str.charCodeAt(i)) >>> 0; }
        return 'demo' + h.toString(36) + '_' + str.length;
    }
    function getUsers() { var u = readJSON(USERS_KEY, []); return (u && u.length) ? u : []; }
    function publicUser(u) {
        if (!u) return null;
        return { id: u.id, company: u.company || '', unp: u.unp || '', legalAddress: u.legalAddress || '', contactPerson: u.contactPerson || '', phone: u.phone || '', email: u.email || '', createdAt: u.createdAt || '' };
    }
    function findUserByEmail(email) {
        email = String(email || '').trim().toLowerCase();
        var users = getUsers();
        for (var i = 0; i < users.length; i++) { if (String(users[i].email || '').toLowerCase() === email) return users[i]; }
        return null;
    }
    function currentUserRecord() {
        var id = localStorage.getItem(SESSION_KEY);
        if (!id) return null;
        var users = getUsers();
        for (var i = 0; i < users.length; i++) { if (users[i].id === id) return users[i]; }
        return null;
    }
    function currentUser() { return publicUser(currentUserRecord()); }

    function register(data) {
        data = data || {};
        var company = String(data.company || '').trim();
        var unp = String(data.unp || '').trim();
        var email = String(data.email || '').trim().toLowerCase();
        var phone = String(data.phone || '').trim();
        var password = String(data.password || '');
        if (!company) return { ok: false, error: 'Укажите название компании' };
        if (!/^\d{9}$/.test(unp)) return { ok: false, error: 'УНП юридического лица должен состоять из 9 цифр' };
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, error: 'Некорректный email' };
        if (phone.replace(/\D/g, '').length < 9) return { ok: false, error: 'Укажите телефон полностью' };
        if (password.length < 6) return { ok: false, error: 'Пароль должен быть от 6 символов' };
        if (data.password2 !== undefined && String(data.password2) !== password) return { ok: false, error: 'Пароли не совпадают' };
        if (findUserByEmail(email)) return { ok: false, error: 'Клиент с таким email уже зарегистрирован' };
        var user = { id: 'u' + Date.now().toString(36), company: company, unp: unp, legalAddress: String(data.legalAddress || '').trim(), contactPerson: String(data.contactPerson || '').trim(), phone: phone, email: email, passwordHash: demoHash(password), createdAt: new Date().toISOString() };
        var users = getUsers(); users.push(user); writeJSON(USERS_KEY, users);
        localStorage.setItem(SESSION_KEY, user.id);
        return { ok: true, user: publicUser(user) };
    }

    function login(email, password) {
        var user = findUserByEmail(email);
        if (!user || user.passwordHash !== demoHash(password || '')) return { ok: false, error: 'Неверный email или пароль' };
        localStorage.setItem(SESSION_KEY, user.id);
        return { ok: true, user: publicUser(user) };
    }

    function logout() { localStorage.removeItem(SESSION_KEY); }

    function updateProfile(patch) {
        var rec = currentUserRecord();
        if (!rec) return { ok: false, error: 'Вы не вошли в кабинет' };
        patch = patch || {};
        var fields = ['company', 'legalAddress', 'contactPerson', 'phone'];
        fields.forEach(function (f) { if (patch[f] !== undefined) rec[f] = String(patch[f]).trim(); });
        var users = getUsers();
        for (var i = 0; i < users.length; i++) { if (users[i].id === rec.id) users[i] = rec; }
        writeJSON(USERS_KEY, users);
        return { ok: true, user: publicUser(rec) };
    }

    function getOrders() {
        var u = currentUserRecord();
        if (!u) return [];
        var o = readJSON(ORDERS_PREFIX + u.id, []);
        return (o && o.length) ? o : [];
    }

    function saveOrder(order) {
        var u = currentUserRecord();
        if (!u) return { ok: false, error: 'Вы не вошли в кабинет' };
        order = order || {};
        var now = new Date();
        order.id = order.id || ('o' + now.getTime().toString(36));
        order.number = order.number || ('AV-' + String(now.getTime()).slice(-6));
        order.date = order.date || now.toISOString();
        order.status = order.status || 'Принят';
        order.items = order.items || [];
        var orders = getOrders();
        orders.unshift(order);
        if (orders.length > 50) orders = orders.slice(0, 50);
        writeJSON(ORDERS_PREFIX + u.id, orders);
        return { ok: true, order: order };
    }

    function repeatOrder(orderId) {
        var orders = getOrders(); var found = null;
        for (var i = 0; i < orders.length; i++) {
            if (String(orders[i].id) === String(orderId) || String(orders[i].number) === String(orderId)) { found = orders[i]; break; }
        }
        if (!found || !found.items || !found.items.length) return { ok: false, error: 'Заказ не найден' };
        var cart = [];
        try { cart = JSON.parse(localStorage.getItem('avira_cart') || '[]'); } catch (e) { cart = []; }
        found.items.forEach(function (item) {
            var key = item.art || ''; var existing = null;
            for (var j = 0; j < cart.length; j++) { if (key && (cart[j].art || '') === key) { existing = cart[j]; break; } }
            if (existing) { existing.qty = (existing.qty || 1) + (item.qty || 1); }
            else { var copy = {}; for (var k in item) { copy[k] = item[k]; } copy.qty = item.qty || 1; cart.push(copy); }
        });
        if (typeof saveCart === 'function') { saveCart(cart); }
        else { localStorage.setItem('avira_cart', JSON.stringify(cart)); if (typeof updateCartCount === 'function') updateCartCount(); }
        return { ok: true, count: found.items.length };
    }

    function initCabinetLink() {
        try { if (typeof updateCartCount === 'function') updateCartCount(); } catch (e) {}
        var box = document.querySelector('.header-info');
        if (!box || document.getElementById('cabinetLink')) return;
        var u = currentUser();
        var a = document.createElement('a');
        a.id = 'cabinetLink'; a.className = 'cart-link';
        if (u) {
            a.href = 'cabinet.html';
            var label = u.company || u.email;
            if (label.length > 22) label = label.slice(0, 22) + '…';
            a.textContent = '👤 ' + label;
        } else {
            a.href = 'login.html';
            a.textContent = '👤 Войти';
        }
        box.insertBefore(a, box.firstChild);
    }
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', initCabinetLink); } else { initCabinetLink(); }

    window.AviraAuth = { register: register, login: login, logout: logout, currentUser: currentUser, updateProfile: updateProfile, getOrders: getOrders, saveOrder: saveOrder, repeatOrder: repeatOrder };
})();
