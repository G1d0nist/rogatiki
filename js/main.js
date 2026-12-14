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
    for (const s of document.querySelectorAll('.screen')) s.classList.toggle('hidden', s.id !== id);
    $('overlay').classList.toggle('hidden', !id);
  }
  function toast(msg) {
    const el = $('toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 3500);
  }
  function setStatus(msg) { $('menuStatus').textContent = msg || ''; }

  function renderLobby() {
    $('lobbyCode').textContent = App.role === 'solo' ? '—' : App.code;
    $('lobbyMode').textContent = App.transport === 'local' ? 'Тест на этом компьютере (вкладки браузера)' : 'Онлайн (через интернет)';
    const ul = $('lobbyList'); ul.innerHTML = '';
    for (let s = 0; s < G.MAX_PLAYERS; s++) {
      const p = App.lobby.find((q) => q.slot === s);
      const li = document.createElement('li');
      const col = G.PCOL[s];
      li.innerHTML = `<span class="dot" style="background:${col.main}"></span>` +
        (p ? `<b style="color:${col.light}">${escapeHtml(p.name)}</b>${p.id === App.myId ? ' <i>(вы)</i>' : ''}${p.id === HOST_ID ? ' <i>— хост</i>' : ''}` : '<span class="empty">свободно</span>');
      ul.appendChild(li);
    }
    $('btnStart').classList.toggle('hidden', App.role === 'client');
    $('lobbyWait').classList.toggle('hidden', App.role !== 'client');
  }
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])); }

  function getName() {
    let n = $('nameInput').value.trim().slice(0, 14);
    if (!n) n = 'Рогатик-' + Math.floor(Math.random() * 90 + 10);
    localStorage.setItem('rogatiki.name', n);
    return n;
  }

  // ---------- Хост ----------
  function freeSlot() { for (let s = 0; s < G.MAX_PLAYERS; s++) if (!App.lobby.some((p) => p.slot === s)) return s; return -1; }

  function startHosting(solo) {
    App.name = getName();
    App.role = solo ? 'solo' : 'host';
    App.myId = HOST_ID;
    App.lobby = [{ id: HOST_ID, name: App.name, slot: 0 }];
    App.conns.clear();
    if (solo) { startGame(); return; }
    App.code = G.genCode();
    setStatus('Создаём комнату…');
    G.Net.host(App.code, App.transport, {
      onReady() { setStatus(''); App.mode = 'lobby'; renderLobby(); show('lobby'); },
      onError(msg) { setStatus(msg); G.Net.shutdown(); },
      onConn(conn) {
        conn.onmsg((m) => hostOnMsg(conn, m));
        conn.onclose(() => {
          App.conns.delete(conn.id);
          const p = App.lobby.find((q) => q.id === conn.id);
          App.lobby = App.lobby.filter((q) => q.id !== conn.id);
          if (p) toast(`${p.name} отключился`);
          if (App.world) App.world.removePlayer(conn.id);
          broadcastLobby();
          if (App.mode === 'lobby') renderLobby();
        });
      },
    });
  }

  function hostOnMsg(conn, m) {
    if (!m || !m.t) return;
    if (m.t === 'hello') {
      const slot = freeSlot();
      if (slot < 0) { conn.send({ t: 'full' }); setTimeout(() => conn.close(), 200); return; }
      const name = String(m.name || 'Гость').slice(0, 14);
      App.conns.set(conn.id, conn);
      App.lobby.push({ id: conn.id, name, slot });
      conn.send({ t: 'welcome', id: conn.id, slot });
      broadcastLobby();
      toast(`${name} присоединился`);
      if (App.mode === 'lobby') renderLobby();
      if (App.mode === 'game' && App.world) {
        App.world.addPlayer(conn.id, name, slot);
        conn.send({ t: 'start' });
        conn.send(App.world.level());
      }
    } else if (m.t === 'in') {
      if (App.world) App.world.setInput(conn.id, m);
    }
  }

  function broadcast(o) { for (const c of App.conns.values()) c.send(o); }
  function broadcastLobby() { broadcast({ t: 'lobby', players: App.lobby }); }

  function startGame() {
    const w = App.world = new G.World(Math.floor(Math.random() * 1e9), G.Save.load());
    for (const p of App.lobby) w.addPlayer(p.id, p.name, p.slot);
    w.genHub();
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
    App.simAcc += Math.min(0.25, (now - App.simLast) / 1000);
    App.simLast = now;
    const step = 1 / 60;
    while (App.simAcc >= step) {
      App.simAcc -= step;
      if (App.paused && App.role === 'solo') continue;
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
    if (code.length < 4) { setStatus('Введите код комнаты'); return; }
    App.name = getName();
    App.role = 'client';
    App.code = code;
    setStatus('Подключаемся…');
    G.Net.join(code, App.transport, {
      onOpen(conn) {
        App.conn = conn;
        conn.onmsg(clientOnMsg);
        conn.onclose(() => {
          if (App.role !== 'client') return;
          toast('Соединение с хостом потеряно');
          backToMenu();
        });
        conn.send({ t: 'hello', name: App.name });
      },
      onError(msg) { setStatus(msg); },
    });
  }

  function clientOnMsg(m) {
    if (!m || !m.t) return;
    switch (m.t) {
      case 'welcome': App.myId = m.id; setStatus(''); App.mode = 'lobby'; renderLobby(); show('lobby'); break;
      case 'full': setStatus('Комната заполнена (максимум 4 игрока).'); break;
      case 'lobby': App.lobby = m.players; if (App.mode === 'lobby') renderLobby(); break;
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
    App.snap = s;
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
    G.Net.shutdown();
    App.role = null; App.mode = 'menu'; App.world = null; App.conn = null; App.conns.clear();
    App.lv = null; App.snap = null;
    G.Audio.stopMusic();
    show('menu');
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
      if (App.paused || $('overlay').classList.contains('hidden') === false) { inp.mx = inp.my = 0; inp.fire = false; inp.roll = false; }
      App.lastInput = inp;
      me.a = Math.atan2(inp.ay, inp.ax);
      if (me.tp >= 0 && App.snap.st === 'play' && !(App.paused && App.role === 'solo')) {
        const ev = G.movePlayer(me, inp, dt, App.solid, me.speed || 205);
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
      if (App.paused && App.role === 'solo') {
        const c = G.Render.c; c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(0, 0, G.VW, G.VH);
      }
    } else if (App.mode === 'game') {
      if (!workerOk && App.world) hostTick();
      G.Render.title(App.t);
    } else {
      G.Render.title(App.t);
    }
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
  ];
  function openSettings(from) {
    App.settingsFrom = from;
    buildSettings();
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
      l.innerHTML = `<input type="checkbox" ${d[key] ? 'checked' : ''}><span>${name}<small>${sub}</small></span>`;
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
    const S = G.Settings;
    $('menuHelp').innerHTML =
      `<b>${S.k('up')}${S.k('left')}${S.k('down')}${S.k('right')}</b> — ходить · <b>мышь</b> или <b>${S.k('shootUp')}${S.k('shootLeft')}${S.k('shootDown')}${S.k('shootRight')}</b> — стрелять · ` +
      `<b>${S.k('roll')} / ПКМ</b> — перекат (неуязвимость) · <b>${S.k('use')}</b> — построить / улучшить<br>` +
      `<b>Геймпад</b>: левый стик — ходить, правый — стрелять, A / LB — перекат<br>` +
      `<b>Esc</b> — меню · <b>${S.k('mute')}</b> — звук · Павшего товарища поднимают, встав рядом.`;
  }

  // ---------- Инициализация ----------
  function init() {
    const cv = $('game');
    G.Input.init(cv);
    G.Render.init(cv);
    startWorkerTimer();

    $('nameInput').value = localStorage.getItem('rogatiki.name') || '';
    for (const el of document.querySelectorAll('input')) {
      el.addEventListener('focus', () => { G.Input.typing = true; });
      el.addEventListener('blur', () => { G.Input.typing = false; });
    }
    const setTransport = (t) => {
      App.transport = t;
      $('tOnline').classList.toggle('on', t === 'online');
      $('tLocal').classList.toggle('on', t === 'local');
      $('transportHint').textContent = t === 'online'
        ? 'Друзья подключаются из любого места по коду комнаты (нужен интернет).'
        : 'Для проверки: откройте игру во второй вкладке этого же браузера и подключитесь по коду.';
    };
    $('tOnline').onclick = () => setTransport('online');
    $('tLocal').onclick = () => setTransport('local');
    setTransport(location.hash === '#local' ? 'local' : 'online');

    $('btnSolo').onclick = () => { G.Audio.resume(); startHosting(true); };
    $('btnHost').onclick = () => { G.Audio.resume(); startHosting(false); };
    $('btnJoin').onclick = () => { G.Audio.resume(); joinRoom(); };
    $('codeInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') joinRoom(); });
    $('btnStart').onclick = () => { if (App.role === 'host') startGame(); };
    $('btnLeave').onclick = () => backToMenu();
    $('btnCopy').onclick = () => { navigator.clipboard && navigator.clipboard.writeText(App.code).then(() => toast('Код скопирован')); };
    $('btnResume').onclick = () => { App.paused = false; show(null); };
    $('btnToLobby').onclick = () => { App.paused = false; returnToLobby(); };
    $('btnQuit').onclick = () => { App.paused = false; backToMenu(); };
    $('btnSettings').onclick = () => openSettings('menu');
    $('btnPauseSettings').onclick = () => openSettings('pause');
    $('btnSetBack').onclick = closeSettings;
    $('btnResetKeys').onclick = () => { G.Settings.resetKeys(); buildSettings(); renderHelp(); G.Render.bgKey = ''; };
    renderHelp();

    addEventListener('keydown', (e) => {
      if (G.Input.typing) return;
      if (e.code === 'Escape' && !$('settings').classList.contains('hidden')) { closeSettings(); return; }
      if (e.code === 'Escape' && App.mode === 'game') {
        const open = !$('pause').classList.contains('hidden') && !$('overlay').classList.contains('hidden');
        if (open) { App.paused = false; show(null); }
        else {
          App.paused = true; show('pause');
          $('btnToLobby').classList.toggle('hidden', App.role !== 'host');
          $('pauseNote').textContent = App.role === 'solo' ? 'Игра на паузе' : 'В сетевой игре мир не останавливается!';
        }
      }
      if (e.code === G.Settings.data.keys.mute) toast(G.Audio.toggleMute() ? 'Звук выключен' : 'Звук включён');
      if (e.code === 'Enter' && App.mode === 'game' && App.world && App.snap && (App.snap.st === 'over' || App.snap.st === 'win')) { App.world.goHub(); hostSync(true); }
    });

    show('menu');
    requestAnimationFrame(loop);
  }

  addEventListener('load', init);
})(window.G);
