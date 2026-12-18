'use strict';
// ===== Приложение: меню, лобби, игровой цикл, сеть =====
(function (G) {
  const $ = (id) => document.getElementById(id);
  const HOST_ID = 'h';

  const App = G.App = {
    role: null,            // 'solo' | 'host' | 'client'
    mode: 'menu',          // 'menu' | 'lobby' | 'game'
    transport: 'online',
    code: '',
    name: '',
    myId: null,
    lobby: [],             // [{id, name, slot}]
    conns: new Map(),      // хост: id -> conn
    conn: null,            // клиент: соединение с хостом
    world: null,
    lv: null, snap: null, snapT: 0,
    me: null,              // локально предсказанный игрок
    solid: null,
    paused: false,
    lastRev: -1,
    simAcc: 0, simLast: 0, sendAcc: 0, inputAcc: 0,
    lastInput: { mx: 0, my: 0, ax: 1, ay: 0, fire: false, roll: false },
  };

  // ---------- UI ----------
  function show(id) {
    if (id === 'menu') { renderCampStats(); renderMenuExtras(); }
    for (const s of document.querySelectorAll('.screen')) s.classList.toggle('hidden', s.id !== id);
    $('overlay').classList.toggle('hidden', !id);
    fitScreens();
  }
  // Окно может быть низким (CrazyGames ~1000×520): уменьшаем открытое меню, чтобы влезло целиком
  function fitScreens() {
    for (const el of document.querySelectorAll('.screen')) {
      if (el.classList.contains('hidden')) continue;
      const k = Math.min(1, (window.innerHeight - 12) / el.offsetHeight, (window.innerWidth - 12) / el.offsetWidth);
      el.style.transform = k < 1 ? 'scale(' + k.toFixed(3) + ')' : '';
    }
  }
  window.addEventListener('resize', fitScreens);
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(fitScreens);
    window.addEventListener('DOMContentLoaded', () => { for (const el of document.querySelectorAll('.screen')) ro.observe(el); });
  }
  function toast(msg) {
    const el = $('toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 3500);
  }
  function setStatus(msg) { $('menuStatus').textContent = msg || ''; }

  // Прогресс лагеря в главном меню: кости, последователи, лучший этаж (только если уже играли)
  function renderCampStats() {
    const el = $('campStats');
    if (!el || !G.Store) return;
    const s = G.Save.load();
    if (!s.runs && !s.bones && !s.followers.length) { el.classList.add('hidden'); return; }
    el.innerHTML = `<span>&#x1F9B4; <b>${s.bones}</b> ${G.t('костей')}</span>` +
      `<span>&#x1F465; <b>${s.followers.length}</b> / ${G.MAX_FOLLOWERS} ${G.t('последователей')}</span>` +
      (s.best ? `<span>&#x1F3C6; ${G.t('рекорд: этаж {f}', { f: `<b>${s.best}</b>` })}</span>` : '');
    el.classList.remove('hidden');
  }
  // Подпись ежедневного забега и счётчик достижений в меню
  function renderMenuExtras() {
    if (!G.Store) return;
    const s = G.Save.load(), b = G.Daily.bestToday(s), st = G.Daily.streak(s);
    $('dailyInfo').textContent = (b ? G.t('сегодня: {r}', { r: b.win ? G.t('победа') : G.t('этаж {f}', { f: b.f }) }) : G.t('одна карта для всех, новая каждый день')) +
      (st ? '  ·  ' + G.t('серия: {n} дн.', { n: st }) : '');
    $('btnAch').textContent = '\u{1F3C5} ' + G.t('Достижения') + ' ' + G.achDone(s) + '/' + G.ACH.length;
  }
  function renderAch() {
    const s = G.Save.load(), got = s.ach || [];
    $('achSub').textContent = G.t('Получено {n} из {of}', { n: got.length, of: G.ACH.length });
    $('achList').innerHTML = G.ACH.map((a) => {
      const done = got.includes(a.id);
      const rew = a.item ? G.t('Открывает артефакт: {n}', { n: G.t(G.ITEMS[a.item].name) }) : G.t('+{n} костей', { n: a.bones });
      return `<div class="ach ${done ? 'done' : 'lock'}"><div class="ic">${done ? '&#x1F3C5;' : '&#x1F512;'}</div><div><b>${G.t(a.name)}</b><span>${G.t(a.desc)}</span><br><i>${rew}</i></div></div>`;
    }).join('');
  }
  // Конец забега: в лагерь или сразу ещё раз (сначала — пауза под рекламу)
  function runEndAct(again) {
    const over = () => App.world && App.snap && (App.snap.st === 'over' || App.snap.st === 'win');
    if (!over() || G.Platform.adBusy || App.role === 'client') return;
    // после победы — сразу дальше вниз, без рекламы
    if (again === 'deep') { if (App.snap.st === 'win' && !App.snap.dp) { App.world.descend(); hostSync(true); } return; }
    G.Platform.midgame(() => { if (over()) { if (again) App.world.again(); else App.world.goHub(); hostSync(true); } });
  }

  // Код комнаты из текста: сам код или ссылка-приглашение с ?room=… / room%3D…
  function extractCode(text) {
    text = String(text || '');
    const m = /room(?:=|%3D)([A-Za-z0-9]{4,6})/i.exec(text);
    if (m) return m[1].toUpperCase();
    // коды — 5 символов без похожих I, L, O, 0, 1; если в тексте одно слово — берём его как есть
    const words = text.toUpperCase().match(/[A-Z0-9]+/g) || [];
    if (words.length === 1 && words[0].length >= 4 && words[0].length <= 6) return words[0];
    const w = words.filter((x) => /^[A-HJKMNP-Z2-9]{5}$/.test(x));
    return w.length ? w[w.length - 1] : '';
  }

  function renderLobby() {
    $('lobbyCode').textContent = App.role === 'solo' ? '—' : App.code;
    $('btnCopy').textContent = G.t(G.Platform.inviteLink(App.code) ? 'Скопировать ссылку-приглашение' : 'Скопировать код');
    $('lobbyMode').textContent = G.t(App.transport === 'local' ? 'Тест на этом компьютере (вкладки браузера)' : 'Онлайн (через интернет)');
    const ul = $('lobbyList'); ul.innerHTML = '';
    for (let s = 0; s < G.MAX_PLAYERS; s++) {
      const p = App.lobby.find((q) => q.slot === s);
      const li = document.createElement('li');
      const col = G.PCOL[s];
      li.innerHTML = `<span class="dot" style="background:${col.main}"></span>` +
        (p ? `<b style="color:${col.light}">${escapeHtml(p.name)}</b>${p.id === App.myId ? ` <i>${G.t('(вы)')}</i>` : ''}${p.id === HOST_ID ? ` <i>${G.t('— хост')}</i>` : ''}${p.off ? ` <i>${G.t('— нет связи')}</i>` : ''}` : `<span class="empty">${G.t('свободно')}</span>`);
      ul.appendChild(li);
    }
    $('btnStart').classList.toggle('hidden', App.role === 'client');
    $('lobbyWait').classList.toggle('hidden', App.role !== 'client');
  }
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])); }

  // Метка вкладки: по ней хост узнаёт вернувшегося игрока
  function getToken() {
    let t = sessionStorage.getItem('rogatiki.tok');
    if (!t) { t = Math.random().toString(36).slice(2, 12); sessionStorage.setItem('rogatiki.tok', t); }
    return t;
  }
  const GHOST_MS = 90000;

  function getName() {
    // на CrazyGames — ник с сайта, чтобы друзья узнавали друг друга
    if (G.Platform.user) return G.Platform.user;
    let n = $('nameInput').value.trim().slice(0, 20);
    if (!n) n = G.t('Рогатик') + '-' + Math.floor(Math.random() * 90 + 10);
    G.Store.setItem('rogatiki.name', n);
    return n;
  }

  // ---------- Хост ----------
  function freeSlot() { for (let s = 0; s < G.MAX_PLAYERS; s++) if (!App.lobby.some((p) => p.slot === s)) return s; return -1; }

  function startHosting(solo, daily) {
    App.name = getName();
    App.role = solo ? 'solo' : 'host';
    App.myId = HOST_ID;
    App.lobby = [{ id: HOST_ID, name: App.name, slot: 0 }];
    App.conns.clear();
    if (solo) { startGame(daily); return; }
    App.code = G.genCode();
    setStatus(G.t('Создаём комнату…'));
    G.Net.host(App.code, App.transport, {
      onReady() { setStatus(''); App.mode = 'lobby'; renderLobby(); show('lobby'); syncRoom(); },
      onError(msg) { setStatus(msg); G.Net.shutdown(); },
      onConn(conn) {
        conn.seen = Date.now();
        conn.onmsg((m) => { conn.seen = Date.now(); hostOnMsg(conn, m); });
        conn.onclose(() => {
          if (conn.replaced) return; // игрок уже вернулся по новому соединению
          App.conns.delete(conn.id);
          const p = App.lobby.find((q) => q.id === conn.id);
          if (p && App.mode === 'game' && App.world && !conn.leaving) {
            // держим место — вдруг вернётся
            p.off = 1; p.offT = Date.now();
            App.world.setOffline(conn.id, true);
            toast(G.t('{n} потерял связь — ждём {s} с', { n: p.name, s: GHOST_MS / 1000 }));
          } else {
            App.lobby = App.lobby.filter((q) => q.id !== conn.id);
            if (p) toast(G.t('{n} отключился', { n: p.name }));
            if (App.world) App.world.removePlayer(conn.id);
          }
          broadcastLobby();
          if (App.mode === 'lobby') renderLobby();
        });
      },
    });
  }

  function hostOnMsg(conn, m) {
    if (!m || !m.t) return;
    if (m.t === 'hello') {
      // вернувшийся игрок
      const back = m.tok && App.lobby.find((q) => q.tok === m.tok && q.id !== HOST_ID);
      if (back) {
        const old = App.conns.get(back.id);
        if (old && old !== conn) { old.replaced = true; App.conns.delete(back.id); old.close(); }
        const oldId = back.id;
        back.id = conn.id; back.off = 0; back.offT = 0;
        App.conns.set(conn.id, conn);
        conn.send({ t: 'welcome', id: conn.id, slot: back.slot });
        if (App.mode === 'game' && App.world) {
          if (!App.world.rebindPlayer(oldId, conn.id)) App.world.addPlayer(conn.id, back.name, back.slot);
          conn.send({ t: 'start' });
          conn.send(App.world.level());
        }
        broadcastLobby();
        toast(G.t('{n} вернулся', { n: back.name }));
        if (App.mode === 'lobby') renderLobby();
        return;
      }
      const slot = freeSlot();
      if (slot < 0) { conn.send({ t: 'full' }); setTimeout(() => conn.close(), 200); return; }
      const name = String(m.name || G.t('Гость')).slice(0, 20);
      App.conns.set(conn.id, conn);
      App.lobby.push({ id: conn.id, name, slot, tok: m.tok });
      conn.send({ t: 'welcome', id: conn.id, slot });
      broadcastLobby();
      toast(G.t('{n} присоединился', { n: name }));
      if (App.mode === 'lobby') renderLobby();
      if (App.mode === 'game' && App.world) {
        App.world.addPlayer(conn.id, name, slot);
        conn.send({ t: 'start' });
        conn.send(App.world.level());
      }
    } else if (m.t === 'leave') {
      conn.leaving = true;
    } else if (m.t === 'in') {
      if (App.world) App.world.setInput(conn.id, m);
    }
  }

  function broadcast(o) { for (const c of App.conns.values()) c.send(o); }
  function broadcastLobby() { broadcast({ t: 'lobby', players: App.lobby.map((p) => ({ id: p.id, name: p.name, slot: p.slot, off: p.off || 0 })) }); syncRoom(); }
  // Сообщаем CrazyGames, в какой мы комнате и есть ли в ней места (кнопка «Пригласить» на сайте)
  function syncRoom() {
    if (App.role !== 'host' && App.role !== 'client') return;
    if (App.transport !== 'online') return;
    G.Platform.room(App.code, App.lobby.length < G.MAX_PLAYERS);
  }

  // Пульс связи: раз в 2 с. Молчание дольше 10 с — соединение считается оборванным
  setInterval(() => {
    const now = Date.now();
    if (App.role === 'host') {
      broadcast({ t: 'png' });
      for (const c of [...App.conns.values()]) if (now - (c.seen || now) > 10000) c.close();
      const gone = App.lobby.filter((p) => p.off && now - p.offT > GHOST_MS);
      for (const p of gone) {
        App.lobby = App.lobby.filter((q) => q !== p);
        if (App.world) App.world.removePlayer(p.id);
        toast(G.t('{n} не вернулся', { n: p.name }));
      }
      if (gone.length) { broadcastLobby(); if (App.mode === 'lobby') renderLobby(); }
    } else if (App.role === 'client' && App.conn && !App.reconnecting) {
      App.conn.send({ t: 'png' });
      if (now - (App.hostSeen || now) > 10000) App.conn.close();
    }
  }, 2000);

  function startGame(daily) {
    const w = App.world = new G.World(Math.floor(Math.random() * 1e9), G.Save.load());
    for (const p of App.lobby) w.addPlayer(p.id, p.name, p.slot);
    w.genHub();
    if (daily) { w.events = w.events.filter((e) => e.k === 'ach'); w.startRun(true); }
    App.lastRev = -1;
    broadcast({ t: 'start' });
    beginPlay();
    hostSync(true);
  }

  // Шаг симуляции у хоста (вызывается из таймера воркера, работает и в фоновой вкладке)
  function hostTick() {
    if (!App.world || App.mode !== 'game') return;
    const now = performance.now();
    if (!App.simLast) App.simLast = now;
    // в одиночной игре мир замирает на стоп-кадре и замедляется после смерти босса
    const k = App.role === 'solo' ? G.Render.timeK() : 1;
    App.simAcc += Math.min(0.25, (now - App.simLast) / 1000) * k;
    App.simLast = now;
    const step = 1 / 60;
    while (App.simAcc >= step) {
      App.simAcc -= step;
      if ((App.paused || G.Platform.adBusy) && App.role === 'solo') continue;
      // ввод хоста
      if (App.me) App.world.setInput(HOST_ID, packInput());
      App.world.update(step);
      App.sendAcc++;
      if (App.sendAcc >= 3) { App.sendAcc = 0; hostSync(false); }
    }
  }

  function hostSync(force) {
    const w = App.world;
    if (force || w.rev !== App.lastRev) {
      App.lastRev = w.rev;
      const lv = w.level();
      broadcast(lv);
      onLevel(lv);
    }
    const s = w.snapshot();
    broadcast(s);
    onSnap(s);
  }

  // ---------- Клиент ----------
  function joinRoom() {
    const code = $('codeInput').value.trim().toUpperCase();
    if (code.length < 4) { setStatus(G.t('Введите код комнаты')); return; }
    App.name = getName();
    App.role = 'client';
    App.code = code;
    App.reconnecting = false;
    setStatus(G.t('Подключаемся…'));
    connectToHost((msg) => setStatus(msg));
  }

  function connectToHost(onFail) {
    const attempt = (App.attempt = (App.attempt || 0) + 1);
    G.Net.join(App.code, App.transport, {
      onOpen(conn) {
        if (attempt !== App.attempt) { conn.close(); return; }
        App.conn = conn;
        App.hostSeen = Date.now();
        conn.onmsg((m) => { App.hostSeen = Date.now(); clientOnMsg(m); });
        conn.onclose(() => {
          if (App.role !== 'client' || App.conn !== conn) return;
          App.conn = null;
          if (App.mode === 'game' || App.mode === 'lobby') startReconnect();
          else { toast(G.t('Соединение с хостом потеряно')); backToMenu(); }
        });
        conn.send({ t: 'hello', name: App.name, tok: getToken() });
      },
      onError(msg) { if (attempt === App.attempt) onFail(msg); },
    });
  }

  // Клиент потерял хоста: пробуем вернуться в ту же игру ещё минуту
  function startReconnect() {
    if (App.reconnecting) return;
    App.reconnecting = true;
    App.reconStart = Date.now();
    toast(G.t('Связь с хостом потеряна — переподключаемся…'));
    const tryOnce = () => {
      if (!App.reconnecting || App.role !== 'client') return;
      if (Date.now() - App.reconStart > 60000) { App.reconnecting = false; toast(G.t('Не удалось вернуться в игру')); backToMenu(); return; }
      connectToHost(() => setTimeout(tryOnce, 3000));
    };
    tryOnce();
  }

  function clientOnMsg(m) {
    if (!m || !m.t) return;
    switch (m.t) {
      case 'welcome':
        App.myId = m.id; setStatus('');
        if (App.reconnecting) { App.reconnecting = false; toast(G.t('Снова в игре!')); }
        App.mode = 'lobby'; renderLobby(); show('lobby');
        break;
      case 'full': setStatus(G.t('Комната заполнена (максимум 4 игрока).')); break;
      case 'lobby': App.lobby = m.players; if (App.mode === 'lobby') renderLobby(); syncRoom(); break;
      case 'start': beginPlay(); break;
      case 'lv': onLevel(m); break;
      case 's': onSnap(m); break;
      case 'tolobby': App.mode = 'lobby'; G.Audio.stopMusic(); renderLobby(); show('lobby'); break;
    }
  }

  // ---------- Общие ----------
  function beginPlay() {
    App.mode = 'game';
    App.paused = false;
    App.me = { x: 0, y: 0, vx: 0, vy: 0, kx: 0, ky: 0, rollT: 0, rollCd: 0, tp: -1, a: 0, downed: false };
    App.snap = null; App.lv = null;
    G.Render.banners = []; G.Render.bgKey = '';
    show(null);
    G.Audio.resume();
  }

  function onLevel(lv) {
    App.lv = lv;
    App.solid = G.makeSolid(lv.room.grid, lv.room.open, false);
  }

  function onSnap(s) {
    const prevSt = App.snap && App.snap.st;
    App.snap = s;
    // Победа — праздник на сайте; после конца забега гостю показываем рекламу (хосту — по Enter)
    if (s.st === 'win' && prevSt && prevSt !== 'win') G.Platform.happytime();
    if (App.role === 'client' && (prevSt === 'over' || prevSt === 'win') && s.st !== prevSt) G.Platform.midgame();
    App.snapT = performance.now();
    App.renderSnapT = App.t;
    const mine = s.p.find((p) => p.id === App.myId);
    const me = App.me;
    if (mine && me) {
      if (mine.tp !== me.tp) { me.x = mine.x; me.y = mine.y; me.vx = me.vy = me.kx = me.ky = 0; me.rollT = 0; me.tp = mine.tp; }
      me.downed = !!mine.dn;
      me.speed = mine.sp;
    }
    for (const ev of s.ev) G.Render.onEvent(ev, mine && me ? Object.assign(me, { id: App.myId }) : null);
  }

  function packInput() {
    const me = App.me, i = App.lastInput;
    return { t: 'in', mx: i.mx, my: i.my, ax: i.ax, ay: i.ay, fire: !!i.fire && !me.downed, x: Math.round(me.x * 10) / 10, y: Math.round(me.y * 10) / 10,
      vx: Math.round(me.vx), vy: Math.round(me.vy), rl: me.rollT > 0 ? 1 : 0, tp: me.tp, uc: G.Input.useCount };
  }

  function backToMenu() {
    const wasOnline = App.role === 'host' || App.role === 'client';
    App.reconnecting = false; App.attempt = (App.attempt || 0) + 1;
    if (App.role === 'client' && App.conn) { const c = App.conn; App.conn = null; c.send({ t: 'leave' }); c.close(); }
    G.Net.shutdown();
    if (App.role === 'host' || App.role === 'client') G.Platform.leftRoom();
    App.role = null; App.mode = 'menu'; App.world = null; App.conn = null; App.conns.clear();
    App.lv = null; App.snap = null;
    G.Audio.stopMusic();
    // из сетевой игры возвращаемся на экран «Играть с друзьями» — можно сразу создать новую комнату
    show(wasOnline ? 'online' : 'menu');
  }

  function returnToLobby() {
    if (App.role === 'solo') { backToMenu(); return; }
    if (App.role !== 'host') return;
    App.world = null; App.mode = 'lobby';
    broadcast({ t: 'tolobby' });
    G.Audio.stopMusic();
    renderLobby(); show('lobby');
  }

  // ---------- Главный цикл ----------
  let lastT = performance.now();
  App.t = 0;
  function loop(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    App.t += dt;

    if (App.mode === 'game' && App.snap && App.lv) {
      const me = App.me;
      const inp = G.Input.sample(me.x, me.y);
      if (App.paused || G.Platform.adBusy || $('overlay').classList.contains('hidden') === false) { inp.mx = inp.my = 0; inp.fire = false; inp.roll = false; }
      App.lastInput = inp;
      me.a = Math.atan2(inp.ay, inp.ax);
      if (me.tp >= 0 && App.snap.st === 'play' && !((App.paused || G.Platform.adBusy) && App.role === 'solo')) {
        const ev = G.movePlayer(me, inp, dt * (App.role === 'solo' ? G.Render.timeK() : 1), App.solid, me.speed || 205);
        if (ev === 'roll') G.Audio.play('roll');
      }
      if (App.role === 'client' && App.conn) {
        App.inputAcc += dt;
        if (App.inputAcc >= 1 / 30) { App.inputAcc = 0; App.conn.send(packInput()); }
      }
      if (!workerOk && App.world) hostTick();
      G.Render.frame({
        lv: App.lv, snap: App.snap, me: App.me, meId: App.myId, t: App.t,
        snapAge: (performance.now() - App.snapT) / 1000, snapT: App.renderSnapT || App.t,
        showNames: App.lobby.length > 1 && G.Settings.data.showNames, isHost: App.role !== 'client',
      }, dt);
      if (!App.paused && !G.Platform.adBusy && $('overlay').classList.contains('hidden')) {
        G.Tutorial.frame(G.Render.c, { snap: App.snap, lv: App.lv, me: App.me, myId: App.myId, inp, dt });
      }
      if (App.reconnecting) {
        const c = G.Render.c; c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(0, G.VH / 2 - 40, G.VW, 80);
        c.font = 'bold 22px "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ffd36b';
        c.fillText(G.t('Связь потеряна — переподключаемся… {s} с', { s: Math.max(0, Math.ceil(60 - (Date.now() - App.reconStart) / 1000)) }), G.VW / 2, G.VH / 2 + 8);
      }
      if (App.paused && App.role === 'solo') {
        const c = G.Render.c; c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(0, 0, G.VW, G.VH);
      }
    } else if (App.mode === 'game') {
      if (!workerOk && App.world) hostTick();
      G.Render.title(App.t);
    } else {
      G.Render.title(App.t);
    }
    // кнопки итогов забега — только у того, кто управляет миром
    const endUi = App.mode === 'game' && App.role !== 'client' && App.snap && (App.snap.st === 'over' || App.snap.st === 'win') &&
      $('overlay').classList.contains('hidden') && !G.Platform.adBusy;
    if ($('runEnd').classList.contains('hidden') === !!endUi) $('runEnd').classList.toggle('hidden', !endUi);
    if (endUi) { const deep = App.snap.st === 'win' && !App.snap.dp; if ($('btnRunDeep').classList.contains('hidden') === deep) $('btnRunDeep').classList.toggle('hidden', !deep); }
    // сайт площадки должен знать, когда идёт сама игра (не меню, не пауза, не итоги забега)
    G.Platform.setPlaying(App.mode === 'game' && !App.paused && $('overlay').classList.contains('hidden') &&
      !!App.snap && (App.snap.st === 'play' || App.snap.st === 'hub'));
    requestAnimationFrame(loop);
  }

  // Таймер в воркере — не замедляется в фоновой вкладке, чтобы хост не «замораживал» игру
  let workerOk = false;
  function startWorkerTimer() {
    try {
      const blob = new Blob(['setInterval(function(){postMessage(0)},1000/60);'], { type: 'text/javascript' });
      const w = new Worker(URL.createObjectURL(blob));
      w.onmessage = hostTick;
      workerOk = true;
    } catch (e) { workerOk = false; }
  }

  // ---------- Настройки ----------
  const TOGGLES = [
    ['showStats', 'Характеристики', 'панель слева'],
    ['showItemInfo', 'Описание артефактов', 'панель сверху'],
    ['showItems', 'Собранные предметы', 'панель справа'],
    ['showNames', 'Имена игроков', 'над персонажами'],
    ['shake', 'Тряска экрана', 'при ударах и взрывах'],
    ['vibrate', 'Вибрация', 'на телефоне при уроне'],
  ];
  function openSettings(from) {
    App.settingsFrom = from;
    buildSettings(); renderHelp();
    show('settings');
  }
  function closeSettings() {
    G.Input.capture = null;
    show(App.settingsFrom === 'pause' && App.mode === 'game' ? 'pause' : 'menu');
    renderHelp();
  }
  function buildSettings() {
    const S = G.Settings, d = S.data;
    const tg = $('setToggles'); tg.innerHTML = '';
    for (const [key, name, sub] of TOGGLES) {
      const l = document.createElement('label');
      l.innerHTML = `<input type="checkbox" ${d[key] ? 'checked' : ''}><span>${G.t(name)}<small>${G.t(sub)}</small></span>`;
      l.querySelector('input').onchange = (e) => { d[key] = e.target.checked; S.save(); };
      tg.appendChild(l);
    }
    for (const [id, key] of [['volSfx', 'sfx'], ['volMus', 'music']]) {
      const el = $(id); el.value = d[key]; $(id + 'V').textContent = d[key];
      el.oninput = () => { d[key] = +el.value; $(id + 'V').textContent = el.value; S.save(); if (key === 'sfx') { G.Audio.resume(); G.Audio.play('blip'); } };
    }
    const ks = $('setKeys'); ks.innerHTML = '';
    for (const [act, name] of G.ACTIONS) {
      const row = document.createElement('div');
      row.innerHTML = `<span>${name}</span><button>${S.k(act)}</button>`;
      const b = row.querySelector('button');
      b.onclick = () => {
        for (const o of ks.querySelectorAll('button.wait')) o.classList.remove('wait');
        b.classList.add('wait'); b.textContent = '…';
        G.Input.capture = (code) => {
          if (code !== 'Escape') { S.bind(act, code); G.Render.bgKey = ''; }
          buildSettings();
        };
      };
      ks.appendChild(row);
    }
  }
  function renderHelp() {
    const S = G.Settings, t = G.t;
    if (G.Touch && G.Touch.on) {
      $('menuHelp').innerHTML =
        `<b>${t('Левая половина экрана')}</b> — ${t('ходить')} · <b>${t('правая')}</b> — ${t('стрелять (без движения пальца — автоприцел)')}<br>` +
        `<b>&#x21BB; ${t('перекат')}</b> — ${t('неуязвимость')} · <b>&#x270B;</b> — ${t('построить / улучшить')} · <b>&#10074;&#10074;</b> — ${t('меню')}<br>` +
        `${t('Павшего товарища поднимают, встав рядом.')}`;
      return;
    }
    $('menuHelp').innerHTML =
      `<b>${S.k('up')}${S.k('left')}${S.k('down')}${S.k('right')}</b> — ${t('ходить')} · <b>${t('мышь')}</b> ${t('или')} <b>${S.k('shootUp')}${S.k('shootLeft')}${S.k('shootDown')}${S.k('shootRight')}</b> — ${t('стрелять')} · ` +
      `<b>${S.k('roll')} / ${t('ПКМ')}</b> — ${t('перекат (неуязвимость)')} · <b>${S.k('use')}</b> — ${t('построить / улучшить')}<br>` +
      `<b>${t('Геймпад')}</b>: ${t('левый стик — ходить, правый — стрелять, A / LB — перекат')}<br>` +
      `<b>Esc</b> — ${t('меню')} · <b>${S.k('mute')}</b> — ${t('звук')} · ${t('Павшего товарища поднимают, встав рядом.')}`;
  }

  // ---------- Инициализация ----------
  async function init() {
    // площадка (CrazyGames SDK) — до чтения сохранений, настроек и языка
    await G.Platform.init();
    G.Settings.load(); G.Settings.apply(); G.detectLang();
    const cv = $('game');
    G.Input.init(cv);
    G.Render.init(cv);
    startWorkerTimer();

    $('nameInput').value = G.Store.getItem('rogatiki.name') || '';
    await G.Platform.initMulti();
    if (G.Platform.user) { $('nameInput').value = G.Platform.user; $('nameInput').disabled = true; }
    for (const el of document.querySelectorAll('input')) {
      el.addEventListener('focus', () => { G.Input.typing = true; });
      el.addEventListener('blur', () => { G.Input.typing = false; });
    }
    const NET_KEY = 'rogatiki.net';
    const setTransport = (t, remember) => {
      App.transport = t;
      if (remember) try { localStorage.setItem(NET_KEY, t); } catch (e) {}
      $('tOnline').classList.toggle('on', t === 'online');
      $('tLocal').classList.toggle('on', t === 'local');
      $('transportHint').textContent = G.t(t === 'online'
        ? 'Друзья подключаются из любого места по коду комнаты (нужен интернет).'
        : 'Для проверки: откройте игру во второй вкладке этого же браузера и подключитесь по коду.');
    };
    $('tOnline').onclick = () => setTransport('online', true);
    $('tLocal').onclick = () => setTransport('local', true);
    // режим сети запоминается между запусками; на телефоне выбора нет — всегда интернет
    let savedNet = null;
    try { savedNet = localStorage.getItem(NET_KEY); } catch (e) {}
    setTransport(location.hash === '#local' || (savedNet === 'local' && !G.Touch.on) ? 'local' : 'online');

    // код комнаты: из буфера обмена кнопкой, а ссылку-приглашение в поле превращаем в код
    const ci = $('codeInput');
    ci.addEventListener('input', () => {
      if (ci.value.length > 6 || /room/i.test(ci.value)) ci.value = extractCode(ci.value);
    });
    ci.addEventListener('paste', (e) => {
      const txt = e.clipboardData && e.clipboardData.getData('text');
      const code = extractCode(txt);
      if (code) { e.preventDefault(); ci.value = code; setStatus(''); }
    });
    $('btnPaste').onclick = async () => {
      let txt = '';
      try { txt = await navigator.clipboard.readText(); }
      catch (e) { ci.focus(); setStatus(G.t('Вставьте код в поле вручную')); return; }
      const code = extractCode(txt);
      if (!code) { setStatus(G.t('В буфере нет кода комнаты')); return; }
      ci.value = code; setStatus('');
    };
    $('btnResetTut').onclick = () => { G.Tutorial.reset(); toast(G.t('Подсказки для новичка снова будут показаны')); };

    // Язык: кнопки EN / УКР / РУС; при смене перерисовываем всё, что собрано из текста
    const langSeg = $('langSeg');
    const renderLang = () => {
      langSeg.innerHTML = '';
      for (const [code, label] of G.LANGS) {
        const b = document.createElement('button');
        b.textContent = label;
        b.classList.toggle('on', G.lang === code);
        b.onclick = () => G.setLang(code);
        langSeg.appendChild(b);
      }
    };
    G.onLang(() => {
      renderLang(); renderHelp(); setTransport(App.transport); renderCampStats(); renderMenuExtras();
      if (!$('lobby').classList.contains('hidden')) renderLobby();
      if (!$('settings').classList.contains('hidden')) buildSettings();
      G.Render.bgKey = '';
    });

    // на телефоне вне CrazyGames (там полноэкранный режим даёт сам сайт) разворачиваем игру на весь экран
    const goFull = () => {
      if (!G.Touch.on || G.Platform.name === 'crazygames' || document.fullscreenElement) return;
      const el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!f) return;
      try {
        const r = f.call(el, { navigationUI: 'hide' });
        if (r && r.then) r.then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }).catch(() => {});
      } catch (e) {}
    };
    G.Touch.onChange = () => renderHelp();
    $('btnSolo').onclick = () => { G.Audio.resume(); goFull(); startHosting(true); };
    $('btnHost').onclick = () => { G.Audio.resume(); goFull(); startHosting(false); };
    $('btnJoin').onclick = () => { G.Audio.resume(); goFull(); joinRoom(); };
    $('codeInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') joinRoom(); });
    $('btnStart').onclick = () => { if (App.role === 'host') startGame(); };
    $('btnLeave').onclick = () => backToMenu();
    $('btnCopy').onclick = () => {
      const link = G.Platform.inviteLink(App.code);
      navigator.clipboard && navigator.clipboard.writeText(link || App.code).then(() => toast(G.t(link ? 'Ссылка скопирована — отправьте её другу' : 'Код скопирован')));
    };
    $('btnResume').onclick = () => { App.paused = false; show(null); };
    $('btnToLobby').onclick = () => { App.paused = false; returnToLobby(); };
    $('btnQuit').onclick = () => { App.paused = false; backToMenu(); };
    $('btnOnline').onclick = () => { setStatus(''); show('online'); };
    $('btnDaily').onclick = () => { G.Audio.resume(); goFull(); startHosting(true, true); };
    $('btnAch').onclick = () => { renderAch(); show('achs'); };
    $('btnAchBack').onclick = () => show('menu');
    // фокус снимаем, иначе Enter «нажмёт» кнопку ещё раз
    $('btnRunHub').onclick = (e) => { e.currentTarget.blur(); runEndAct(false); };
    $('btnRunAgain').onclick = (e) => { e.currentTarget.blur(); runEndAct(true); };
    $('btnRunDeep').onclick = (e) => { e.currentTarget.blur(); runEndAct('deep'); };
    $('btnOnlineBack').onclick = () => { setStatus(''); show('menu'); };
    $('btnSettings').onclick = () => openSettings('menu');
    $('btnPauseSettings').onclick = () => openSettings('pause');
    $('btnSetBack').onclick = closeSettings;
    $('btnResetKeys').onclick = () => { G.Settings.resetKeys(); buildSettings(); renderHelp(); G.Render.bgKey = ''; };
    G.applyLang();

    addEventListener('keydown', (e) => {
      if (G.Input.typing) return;
      if (e.code === 'Escape' && !$('settings').classList.contains('hidden')) { closeSettings(); return; }
      if (e.code === 'Escape' && App.mode === 'menu' && !$('online').classList.contains('hidden')) { setStatus(''); show('menu'); return; }
      if (e.code === 'Escape' && App.mode === 'menu' && !$('achs').classList.contains('hidden')) { show('menu'); return; }
      if (e.code === 'Escape' && App.mode === 'game') {
        const open = !$('pause').classList.contains('hidden') && !$('overlay').classList.contains('hidden');
        if (open) { App.paused = false; show(null); }
        else {
          App.paused = true; show('pause');
          $('btnToLobby').classList.toggle('hidden', App.role !== 'host');
          $('pauseNote').textContent = G.t(App.role === 'solo' ? 'Игра на паузе' : 'В сетевой игре мир не останавливается!');
        }
      }
      if (e.code === G.Settings.data.keys.mute) toast(G.t(G.Audio.toggleMute() ? 'Звук выключен' : 'Звук включён'));
      // конец забега — логичная пауза для рекламы; Enter — в лагерь, R — сразу новый забег
      if (App.mode === 'game' && e.code === 'Enter') runEndAct(false);
      if (App.mode === 'game' && e.code === 'KeyR' && !e.repeat) runEndAct(true);
      if (App.mode === 'game' && e.code === 'KeyG' && !e.repeat) runEndAct('deep');
    });

    show('menu');
    G.Platform.loadingDone();
    // CrazyGames: вход по приглашению друга или мгновенный мультиплеер
    const joinCode = (code) => {
      if (App.role) backToMenu();
      setTransport('online');
      $('codeInput').value = code; show('online'); G.Audio.resume(); joinRoom();
    };
    G.Platform.onJoinRoom(joinCode);
    if (G.Platform.inviteRoom) joinCode(G.Platform.inviteRoom);
    else if (G.Platform.instant) { setTransport('online'); show('online'); startHosting(false); }
    requestAnimationFrame(loop);
  }

  addEventListener('load', init);
})(window.G);
