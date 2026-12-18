'use strict';
// ===== Отрисовка кадра: мир, частицы, свет, HUD =====
(function (G) {
  const T = G.T, Art = () => G.Art;
  const RW = G.RW * G.T, RH = G.RH * G.T;

  const R = G.Render = {
    cv: null, c: null, bg: null, bgKey: '', decal: null, dc: null, light: null, lc: null,
    parts: [], zaps: [], shake: 0, fade: 0, banners: [], vis: new Map(),

    init(canvas) {
      R.cv = canvas; R.c = canvas.getContext('2d');
      R.decal = document.createElement('canvas'); R.decal.width = RW; R.decal.height = RH; R.dc = R.decal.getContext('2d');
      R.light = document.createElement('canvas'); R.light.width = G.VW; R.light.height = G.VH; R.lc = R.light.getContext('2d');
    },

    resetRoom() { R.dc.clearRect(0, 0, RW, RH); R.parts = []; R.vis.clear(); R.fade = 1; },

    ensureBg(lv) {
      const key = lv.floor + '|' + lv.room.key + '|' + lv.seed + '|' + lv.room.grid + '|' + (lv.room.sd || []).join();
      if (key !== R.bgKey) { R.bg = G.Art.buildRoomBg(lv); R.bgKey = key; R.resetRoom(); }
    },

    banner(text, sub, color = '#ffd36b', dur = 2.6) { R.banners.push({ text, sub, color, t: 0, dur }); if (R.banners.length > 3) R.banners.shift(); },

    // ---------- частицы ----------
    burst(x, y, n, color, spd = 120, life = 0.5, size = 3, grav = 0) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, s = spd * (0.3 + Math.random() * 0.9);
        R.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: life * (0.6 + Math.random() * 0.6), max: life, r: size * (0.6 + Math.random() * 0.8), color, grav });
      }
      if (R.parts.length > 600) R.parts.splice(0, R.parts.length - 600);
    },
    // «Сочность»: стоп-кадр, замедление и вспышка. В одиночной игре замирает и сам мир (см. main.js)
    hitstop: 0, slow: 0, flash: 0, flashCol: '255,245,230',
    stop(s) { R.hitstop = Math.max(R.hitstop, s); },
    slowmo(s) { R.slow = Math.max(R.slow, s); },
    flashOn(a, col) { R.flash = Math.max(R.flash, a); R.flashCol = col || '255,245,230'; },
    timeK() { return R.hitstop > 0 ? 0 : R.slow > 0 ? 0.35 : 1; },
    // Вибрация телефона (только сенсорный режим и если не выключена в настройках)
    buzz(p) { try { if (G.Settings.data.vibrate && G.Touch && G.Touch.on && navigator.vibrate) navigator.vibrate(p); } catch (e) {} },
    ring(x, y, color, max = 60) { R.parts.push({ x, y, vx: 0, vy: 0, life: 0.45, max: 0.45, r: max, color, ring: true }); },

    // ---------- события от хоста ----------
    onEvent(ev, me) {
      const A = G.Audio;
      const colOf = (c) => (c < 4 ? G.PCOL[c].light : c === 5 ? '#c080ff' : c === 6 ? '#b0e060' : c === 7 ? '#ffb070' : '#ff6070');
      switch (ev.k) {
        case 'shoot': if (ev.big) { A.play('thud', 0.8); A.play('shoot', 0.6); } else A.play('shoot', 1 + ev.s * 0.06); break;
        case 'eshoot': A.play('eshoot'); break;
        case 'pop': R.burst(ev.x, ev.y, 4, colOf(ev.c), 70, 0.25, 2.5); A.play('pop'); break;
        case 'hit':
          if (ev.cr) { R.burst(ev.x, ev.y, 14, '#ffd36b', 200, 0.45, 3.5); R.ring(ev.x, ev.y, '#ffd36b', 30); A.play('hit', 0.7); R.shake = Math.max(R.shake, 3); R.stop(0.03); }
          else { R.burst(ev.x, ev.y, 6, colOf(ev.c), 140, 0.3, 3); A.play('hit'); }
          break;
        case 'boom':
          R.ring(ev.x, ev.y, '#ffb040', ev.r); R.burst(ev.x, ev.y, 22, '#ff9040', 220, 0.45, 4, 60); R.burst(ev.x, ev.y, 10, '#5a4a50', 90, 0.7, 5);
          G.Art.splat(R.dc, ev.x, ev.y + 6, '#1a1014', ev.r * 0.45);
          R.shake = Math.max(R.shake, 4); A.play('thud', 1.4);
          break;
        case 'zap': R.zaps.push({ pts: ev.pts, life: 0.2 }); A.play('charge'); break;
        case 'mag': R.ring(ev.x, ev.y, '#8ab0ff', 60); break;
        case 'beam': A.play('beam'); break;
        case 'ptick': R.burst(ev.x, ev.y - 6, 3, '#7ad04a', 50, 0.4, 2.5, -40); break;
        case 'die': {
          const big = ev.boss;
          const col = { slime: G.theme(R.floor).slime, spore: '#9bd04a', fly: '#c43a3a', spitter: '#6f8f3c', charger: '#7a2e3a', bloom: '#b9548f', shepherd: '#4a2a6a', brood: '#6a8a3a', wisp: '#7ad8ff', bomber: '#c0503a' }[ev.ty] || '#a04050';
          R.burst(ev.x, ev.y, big ? 80 : 16, col, big ? 300 : 160, big ? 1.2 : 0.55, big ? 6 : 4, 200);
          G.Art.splat(R.dc, ev.x, ev.y + 8, col, big ? 60 : 16);
          A.play('die', big ? 0.5 : 1);
          if (big) { R.shake = Math.max(R.shake, 18); A.play('roar'); R.stop(0.18); R.slowmo(1.4); R.flashOn(0.85); R.buzz([90, 40, 160]); }
          else { R.stop(ev.ch ? 0.07 : 0.035); R.shake = Math.max(R.shake, ev.ch ? 7 : 2.5); if (ev.ch) R.ring(ev.x, ev.y, '#fff0c0', 50); }
          break;
        }
        case 'hurt':
          R.burst(ev.x, ev.y, 12, '#ff4060', 180, 0.5, 3.5, 150);
          G.Art.splat(R.dc, ev.x, ev.y + 10, '#a01830', 10);
          A.play('hurt');
          if (me && ev.id === me.id) { me.kx = ev.kx; me.ky = ev.ky; R.shake = Math.max(R.shake, 11); R.hurtFlash = 0.35; R.stop(0.09); R.buzz(70); }
          break;
        case 'down': R.burst(ev.x, ev.y, 20, G.PCOL[ev.s].main, 160, 0.8, 4, 100); A.play('down'); if (ev.s === R.mySlot) { R.slowmo(0.6); R.buzz([120, 60, 200]); } R.banner(G.t('{n} пал!', { n: G.PCOL[ev.s].name }), G.t('Встаньте рядом, чтобы поднять'), G.PCOL[ev.s].light, 2.2); break;
        case 'revive': R.ring(ev.x, ev.y, G.PCOL[ev.s].light, 70); R.burst(ev.x, ev.y, 20, G.PCOL[ev.s].light, 150, 0.7, 3); A.play('revive'); break;
        case 'bone': R.burst(ev.x, ev.y, 8, '#fff0c0', 100, 0.4, 2.5); A.play('bone'); break;
        case 'coin': R.burst(ev.x, ev.y, 8, '#ffd040', 100, 0.4, 2.5); A.play('coin'); break;
        case 'dig': R.burst(ev.x, ev.y + 6, 10, '#6b4a3a', 120, 0.5, 3.5, 200); A.play('thud', 0.7); break;
        case 'block': R.burst(ev.x, ev.y, 5, '#e8e0d0', 150, 0.25, 2.5); A.play('blip', 0.6); break;
        case 'cast':
          R.ring(ev.x, ev.y, '#c070ff', 240);
          for (const [x, y] of ev.pts) { R.burst(x, y, 8, '#d090ff', 80, 0.5, 3, -60); }
          A.play('charge', 1.6);
          break;
        case 'buy': R.burst(ev.x, ev.y - 20, 14, '#ffd040', 160, 0.5, 3); A.play('item'); break;
        case 'secret': R.burst(ev.x, ev.y, 26, '#c8b8a0', 200, 0.7, 4, 120); R.shake = Math.max(R.shake, 6); A.play('thud', 0.6); R.banner(G.t('Тайная комната!'), '', '#c8f0ff', 2); break;
        case 'crack': R.burst(ev.x, ev.y, 6, '#a89880', 120, 0.4, 3, 150); A.play('thud', 1.8); break;
        case 'wave': R.banner(G.t('Волна {n} из {of}', ev), '', '#ff9a60', 1.6); A.play('roar'); break;
        case 'heal': R.burst(ev.x, ev.y, 10, '#ff5070', 100, 0.5, 3); A.play('heal'); break;
        case 'item': {
          const it = G.ITEMS[ev.item];
          R.ring(ev.x, ev.y - 30, '#ffd36b', 90); R.burst(ev.x, ev.y - 30, 30, '#ffd36b', 200, 0.8, 3);
          A.play('item');
          if (ev.s === R.mySlot) R.lastPick = { item: ev.item, t: R.time || 0 };
          if (!(G.Settings.data.showItemInfo && ev.s === R.mySlot)) R.banner(it.name, it.desc, G.PCOL[ev.s].light, 3);
          break;
        }
        case 'clear': A.play('clear'); if (R.bossMusic) { R.bossMusic = false; A.startMusic(((R.floor - 1) % 3) + 1); } break;
        case 'door': A.play('door'); break;
        case 'room': break;
        case 'thud': R.shake = Math.max(R.shake, ev.big ? 14 : 6); R.burst(ev.x, ev.y + 10, ev.big ? 30 : 10, '#8a7a90', 160, 0.5, 4); A.play('thud'); break;
        case 'charge': A.play('charge'); break;
        case 'roar': A.play('roar'); R.shake = Math.max(R.shake, 6); break;
        case 'warp': R.ring(ev.x, ev.y, '#c080ff', 80); R.burst(ev.x, ev.y, 24, '#c080ff', 200, 0.6, 3); A.play('warp'); break;
        case 'boss': R.banner(G.t(ev.n), G.t('БОСС'), '#ff6070', 3); A.play('roar'); R.bossMusic = true; A.startMusic('boss'); break;
        case 'trap': R.banner(G.t('Путь вниз открыт'), G.t('Спуститесь в люк'), '#ffd36b', 2.5); break;
        case 'floor': {
          R.floor = ev.f;
          R.banner(G.t('Этаж {f}', ev), G.theme(ev.f).name, '#efe0c0', 3);
          A.play('warp'); R.bossMusic = false; A.startMusic(((ev.f - 1) % 3) + 1);
          break;
        }
        case 'over': A.play('gameover'); A.stopMusic(); break;
        case 'hub': R.banner(G.t('Лагерь культа'), G.t('Встаньте все в круг портала, чтобы начать забег'), '#c9a8ff', 3.2); R.bossMusic = false; A.startMusic('hub'); break;
        case 'offering': R.banner(G.t('Последователи принесли {n} костей', ev), G.t('Подношения у Святилища'), '#efe0c0', 3); A.play('bone'); break;
        case 'upgrade': {
          const U = G.UPGRADES.find((u) => u.id === ev.id);
          R.ring(ev.x, ev.y, '#ffd36b', 110); R.burst(ev.x, ev.y - 20, 40, '#ffd36b', 220, 0.9, 3.5, 80);
          R.shake = Math.max(R.shake, 5); A.play('item');
          R.banner(G.t('{u} — ур. {l}', { u: U.name, l: ev.lvl }), U.id === 'library' ? G.t('Открыты: ') + G.TIER_NAMES(ev.lvl).join(', ') : U.desc, '#ffd36b', U.id === 'library' ? 4 : 2.6);
          break;
        }
        case 'job': {
          R.burst(ev.x, ev.y - 10, 12, '#ffd36b', 120, 0.5, 3); A.play('blip');
          if (ev.s === R.mySlot) { const J = ev.job && G.JOBS[ev.job]; R.banner(J ? `${G.t(ev.n)} — ${J.name}` : G.t('{n} отдыхает', { n: G.t(ev.n) }), J ? J.desc : G.t('Работу можно назначить снова'), '#efe0c0', 1.8); }
          break;
        }
        case 'cls': {
          R.ring(ev.x, ev.y, '#c8e0ff', 70); A.play('warp');
          if (ev.s === R.mySlot) { const C = G.CLASSES[ev.cl]; R.banner(G.t('Облик: {c}', { c: C.name }), C.desc, '#c8e0ff', 2.2); }
          break;
        }
        case 'deny': {
          A.play('thud');
          const msg = G.t({ max: 'Уже максимальный уровень', coins: 'Не хватает {n} монет', hp: 'Слишком мало сердец для сделки', full: 'Здоровье и так полное', bones: 'Не хватает {n} костей', hard: 'Испытание Пламени откроется после первой победы' }[ev.why] || ev.why, { n: ev.need });
          if (ev.s === R.mySlot) R.banner(msg, '', '#ff8a8a', 1.4);
          break;
        }
        case 'special': {
          const S = { shop: ['Лавка', 'Монеты — на артефакты и сердца'], deal: ['Алтарь сделки', 'Артефакт за одно сердце навсегда'], challenge: ['Комната испытания', 'Переживите три волны — получите награду'], secret: ['Тайная комната', ''] }[ev.ty];
          if (S && ev.ty !== 'secret') R.banner(G.t(S[0]), G.t(S[1]), ev.ty === 'deal' ? '#ff6070' : ev.ty === 'shop' ? '#ffd36b' : '#ff9a60', 2.4);
          break;
        }
        case 'won': R.banner(G.t('Испытание пройдено!'), G.t('Награда ждёт'), '#8aff9a', 2.4); A.play('clear'); break;
        case 'cageopen': R.banner(G.t('Клетка открыта!'), G.t('Освободите пленника'), '#efe0c0', 2); break;
        case 'rescue': R.ring(ev.x, ev.y, '#ffd36b', 80); R.burst(ev.x, ev.y, 30, '#f4f0ff', 180, 0.8, 3); A.play('revive');
          R.banner(G.t('{n} вступает в культ!', { n: G.t(ev.n) }), G.t('Последователь ждёт вас в лагере'), '#efe0c0', 3); break;
        case 'win': A.play('win'); A.stopMusic(); break;
        case 'phase2': R.burst(ev.x, ev.y, 60, '#7ab8ff', 320, 1.2, 5, 60); R.shake = Math.max(R.shake, 14); A.play('roar');
          R.stop(0.2); R.slowmo(1.0); R.flashOn(0.7, '200,225,255'); R.buzz([60, 40, 60, 40, 140]); A.startMusic('final');
          R.banner(G.t('Истинное пламя!'), G.t('Пастырь не сдаётся'), '#7ab8ff', 3); break;
        case 'deep': R.banner(G.t('Бесконечный спуск'), G.t('Чем глубже — тем больше костей'), '#c9a8ff', 3); break;
        case 'hard':
          R.burst(ev.x, ev.y - 20, 30, ev.on ? '#7ab8ff' : '#ff8a30', 200, 0.8, 4, -60); A.play('clear');
          if (ev.s === R.mySlot) R.banner(G.t(ev.on ? 'Испытание Пламени включено' : 'Испытание Пламени выключено'), ev.on ? G.t('Враги крепче и опаснее, награда ×2') : '', ev.on ? '#7ab8ff' : '#ffd36b', 2.6);
          break;
        case 'ach': {
          const H = G.ACH.find((x) => x.id === ev.id);
          if (H) { R.banner(G.t('Достижение: {n}', { n: G.t(H.name) }), H.item ? G.t('Открыт артефакт: {n}', { n: G.t(G.ITEMS[H.item].name) }) : G.t('+{n} костей', { n: H.bones }), '#8aff9a', 3.4); A.play('clear'); }
          break;
        }
      }
    },

    // ---------- главный кадр ----------
    // view: {lv, snap, me(локальный игрок), meId, t, snapAge}
    frame(view, dt) {
      const c = R.c, t = view.t;
      const lv = view.lv, snap = view.snap;
      R.floor = lv ? lv.floor : 1;
      if (snap) { const mp = snap.p.find((p) => p.id === view.meId); R.mySlot = mp ? mp.sl : -1; }
      const th = G.theme(R.floor);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = th.bg; c.fillRect(0, 0, G.VW, G.VH);
      if (!lv || !snap) return;
      R.ensureBg(lv);

      R.time = t;
      // стоп-кадр и замедление идут по реальному времени, а частицы — по замедленному
      const raw = dt; R.rawDt = raw;
      if (R.hitstop > 0) { R.hitstop -= raw; dt *= 0.08; } else if (R.slow > 0) { R.slow -= raw; dt *= 0.35; }
      R.shake = G.Settings.data.shake ? Math.max(0, R.shake - raw * 30) : 0;
      const sx = (Math.random() - 0.5) * R.shake, sy = (Math.random() - 0.5) * R.shake;
      c.save();
      c.translate(G.OX + sx, G.OY + sy);
      c.drawImage(R.bg, 0, 0);
      c.drawImage(R.decal, 0, 0);
      c.lineJoin = 'round'; c.lineCap = 'round';

      // двери
      const hub = lv.room.type === 'hub';
      for (const [d, kind] of Object.entries(lv.room.doors)) G.Art.door(c, d, kind, lv.room.open, t);
      // свечи в углах
      const candles = hub ? [] : [[T + 18, T + 22], [RW - T - 18, T + 22], [T + 18, RH - T - 14], [RW - T - 18, RH - T - 14]];
      candles.forEach(([x, y], i) => G.Art.candle(c, x, y, t, i * 2.3));
      if (hub) G.Art.portal(c, G.PORTAL.x, G.PORTAL.y, t, snap.pt || 0);
      if (lv.room.trap) G.Art.trapdoor(c, 9 * T + T / 2, 5 * T + T / 2, t);
      if (lv.room.type === 'shop') G.Art.merchant(c, 9 * T + T / 2, 2 * T + 10, t);
      if (lv.room.type === 'deal') G.Art.altar(c, 9 * T + T / 2, 2 * T + 20, t);
      for (const pd of lv.room.pedestals) G.Art.pedestal(c, pd.x, pd.y, pd.item, pd.taken, t, pd);

      // подбираемое
      for (const k of snap.k) G.Art.pickup(c, { id: k[0], ty: k[1], x: k[2], y: k[3] }, t);

      // сглаживание позиций
      const smooth = (id, x, y) => {
        let v = R.vis.get(id);
        if (!v || Math.abs(v.x - x) > 150 || Math.abs(v.y - y) > 150) { v = { x, y, px: x, py: y }; R.vis.set(id, v); }
        const k = Math.min(1, dt * 16);
        v.px = v.x; v.py = v.y;
        v.x += (x - v.x) * k; v.y += (y - v.y) * k;
        v.seen = t;
        return v;
      };

      // сущности с сортировкой по Y
      const ents = [];
      for (const e of snap.e) {
        const v = smooth('e' + e[0], e[2], e[3]);
        ents.push({ kind: 'e', y: v.y, o: { id: e[0], ty: e[1], x: v.x, y: v.y, a: e[4], st: e[5], f: e[6], h: e[7], sp: e[8], r: e[9], fx: e[10] || 0, ch: e[11] || 0 } });
      }
      for (const p of snap.p) {
        let x = p.x, y = p.y, mv, a = p.a, rl = p.rl;
        if (view.me && p.id === view.meId) {
          x = view.me.x; y = view.me.y; mv = Math.hypot(view.me.vx, view.me.vy) > 30; a = view.me.a; rl = view.me.rollT > 0 ? 1 : 0;
        } else {
          const v = smooth('p' + p.id, p.x, p.y);
          x = v.x; y = v.y; mv = Math.hypot(v.x - v.px, v.y - v.py) > 0.4;
        }
        ents.push({ kind: 'p', y, o: { ...p, x, y, mv, a, rl } });
      }
      if (hub) {
        for (const U of G.UPGRADES) ents.push({ kind: 'b', y: (U.ty + U.h) * T - 6, o: U });
        ents.push({ kind: 'fire', y: G.CAMPFIRE.y + 12 });
        ents.push({ kind: 'mirror', y: (G.MIRROR.ty + G.MIRROR.h) * T - 8 });
        for (const f of snap.fo || []) {
          const v = smooth('f' + f[0], f[1], f[2]);
          ents.push({ kind: 'f', y: v.y, o: { id: f[0], x: v.x, y: v.y, kind: f[3], col: f[4], name: f[5], mv: f[6], job: f[7] } });
        }
      }
      if (lv.cage && !lv.cage.freed) ents.push({ kind: 'cage', y: lv.cage.y + 14, o: lv.cage });
      ents.sort((a, b) => a.y - b.y);
      for (const en of ents) {
        if (en.kind === 'b') { G.Art.building(c, en.o, (lv.up || {})[en.o.id] || 0, t); continue; }
        if (en.kind === 'mirror') { G.Art.mirrorObj(c, t); continue; }
        if (en.kind === 'fire') { G.Art.campfire(c, G.CAMPFIRE.x, G.CAMPFIRE.y, t, snap.hd); continue; }
        if (en.kind === 'f') { G.Art.follower(c, en.o, t, true); if (en.o.job) G.Art.jobBadge(c, en.o.x + 12, en.o.y - 30, en.o.job); continue; }
        if (en.kind === 'cage') { G.Art.cage(c, en.o.x, en.o.y, en.o.f, t, lv.room.cleared); continue; }
        if (en.kind === 'e') {
          const e = en.o;
          if (e.sp) {
            c.save(); c.globalAlpha = 0.45 + Math.sin(t * 20) * 0.15;
            G.Art.shadow(c, e.x, e.y + 8, e.r * 1.3, e.r * 0.5, 0.6);
            c.restore();
            c.save(); c.globalAlpha = 0.35; G.Art.enemy(c, e, t, R.floor); c.restore();
          } else { G.Art.enemy(c, e, t, R.floor); if (e.fx) G.Art.status(c, e, t); }
        } else {
          const p = en.o;
          if (p.bm && !p.dn) {
            G.Art.beam(c, p.x + Math.cos(p.a) * 18, p.y - 6 + Math.sin(p.a) * 14, p.a, p.bm[0], t, p.sl, p.ss ? p.ss[0] : 3.5);
            if (p.bm[1]) G.Art.beam(c, p.x - Math.cos(p.a) * 18, p.y - 6 - Math.sin(p.a) * 14, p.a + Math.PI, p.bm[1], t, p.sl, p.ss ? p.ss[0] : 3.5);
          }
          if (p.of) { c.save(); c.globalAlpha = 0.35; G.Art.player(c, { ...p, mv: 0 }, t, false); c.restore(); G.Art.nameTag(c, p.x, p.y - 50, G.t('{n} — нет связи', { n: p.nm || '' }), G.PCOL[p.sl]); continue; }
          G.Art.player(c, p, t, view.showNames && p.id !== view.meId);
          if (p.ch > 0 && !p.dn) G.Art.chargeOrb(c, p.x + Math.cos(p.a) * 22, p.y - 8 + Math.sin(p.a) * 16, p.ch, t, p.sl);
          if (p.mo && !p.dn) for (let i = 0; i < p.mo; i++) {
            const ma = (snap.tm + (t - view.snapT)) * 3 + (i / p.mo) * Math.PI * 2;
            G.Art.moth(c, p.x + Math.cos(ma) * 42, p.y - 6 + Math.sin(ma) * 32, t + i, G.PCOL[p.sl]);
          }
          if (p.fm && !p.dn) for (let i = 0; i < p.fm; i++) {
            const fa = (snap.tm + (t - view.snapT)) * 2.5 + (i / p.fm) * Math.PI * 2;
            G.Art.imp(c, p.x + Math.cos(fa) * 34, p.y - 10 + Math.sin(fa) * 26, t, G.PCOL[p.sl]);
          }
        }
      }

      // снаряды (с экстраполяцией)
      const age = Math.min(0.12, view.snapAge);
      for (const b of snap.b) {
        const v = b[3] || b[4] ? null : smooth('b' + b[0], b[1], b[2]); // волнистые снаряды сглаживаем
        G.Art.bullet(c, { x: v ? v.x : b[1] + b[3] * age, y: v ? v.y : b[2] + b[4] * age, vx: b[3], vy: b[4], r: b[5], c: b[6], fx: b[7] || 0 }, t);
      }
      // молнии
      R.zaps = R.zaps.filter((z) => (z.life -= dt) > 0);
      for (const z of R.zaps) G.Art.zap(c, z.pts, z.life / 0.2);

      // частицы
      R.parts = R.parts.filter((p) => (p.life -= dt) > 0);
      for (const p of R.parts) {
        const k = p.life / p.max;
        if (p.ring) {
          c.strokeStyle = p.color; c.globalAlpha = k; c.lineWidth = 4 * k + 1;
          c.beginPath(); c.arc(p.x, p.y, p.r * (1 - k) + 6, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
          continue;
        }
        p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 3; p.vy *= 1 - dt * 3;
        c.globalAlpha = Math.min(1, k * 1.5); c.fillStyle = p.color;
        c.beginPath(); c.arc(p.x, p.y, p.r * (0.4 + k * 0.6), 0, Math.PI * 2); c.fill();
      }
      c.globalAlpha = 1;
      c.restore();

      // освещение
      R.lighting(view, snap, candles, sx, sy, t, lv);

      if (hub) R.hubPrompts(view, snap, lv, t);
      // HUD
      R.hud(view, snap, lv, t, dt);
    },

    lighting(view, snap, candles, sx, sy, t, lv) {
      const lc = R.lc;
      lc.globalCompositeOperation = 'source-over';
      lc.clearRect(0, 0, G.VW, G.VH);
      const hub = lv.room.type === 'hub';
      lc.fillStyle = lv.room.type === 'boss' ? 'rgba(10,0,8,0.55)' : hub ? 'rgba(4,8,20,0.5)' : 'rgba(8,4,14,0.5)';
      lc.fillRect(0, 0, G.VW, G.VH);
      lc.globalCompositeOperation = 'destination-out';
      const hole = (x, y, r, a = 1) => {
        const X = x + G.OX + sx, Y = y + G.OY + sy;
        const g = lc.createRadialGradient(X, Y, 0, X, Y, r);
        g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.6, `rgba(0,0,0,${a * 0.6})`); g.addColorStop(1, 'rgba(0,0,0,0)');
        lc.fillStyle = g; lc.fillRect(X - r, Y - r, r * 2, r * 2);
      };
      hole(RW / 2, RH / 2, 420, 0.55);
      candles.forEach(([x, y], i) => hole(x, y - 14, 120 + Math.sin(t * 9 + i) * 6, 0.9));
      for (const p of snap.p) {
        const x = view.me && p.id === view.meId ? view.me.x : (R.vis.get('p' + p.id) || p).x;
        const y = view.me && p.id === view.meId ? view.me.y : (R.vis.get('p' + p.id) || p).y;
        hole(x, y, p.dn ? 90 : 170, 0.95);
      }
      if (hub) {
        hole(G.CAMPFIRE.x, G.CAMPFIRE.y - 10, 260 + Math.sin(t * 11) * 8, 1);
        hole(G.PORTAL.x, G.PORTAL.y, 150, 0.8);
        for (const U of G.UPGRADES) if ((lv.up || {})[U.id]) hole((U.tx + U.w / 2) * T, (U.ty + U.h / 2) * T - 20, 110, 0.7);
      }
      if (lv.cage && !lv.cage.freed) hole(lv.cage.x, lv.cage.y, 90, 0.7);
      if (lv.room.trap) hole(9 * T + T / 2, 5 * T + T / 2, 120, 0.9);
      for (const pd of lv.room.pedestals) if (!pd.taken) hole(pd.x, pd.y - 30, 110, 0.9);
      let n = 0;
      for (const b of snap.b) { if (n++ > 80) break; hole(b[1], b[2], 40, 0.5); }
      for (const e of snap.e) if (e[1] === 'shepherd') hole(e[2], e[3], 160, 0.7); else if (e[1] === 'wisp') hole(e[2], e[3], 90, 0.6);
      R.c.drawImage(R.light, 0, 0);
      // виньетка
      const c = R.c;
      const g = c.createRadialGradient(G.VW / 2, G.VH / 2 + 40, 250, G.VW / 2, G.VH / 2 + 40, 620);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)');
      c.fillStyle = g; c.fillRect(0, 0, G.VW, G.VH);
      if (R.hurtFlash > 0) {
        c.fillStyle = `rgba(200,0,30,${R.hurtFlash * 0.5})`; c.fillRect(0, 0, G.VW, G.VH);
      }
    },

    hud(view, snap, lv, t, dt) {
      const c = R.c;
      R.hurtFlash = Math.max(0, (R.hurtFlash || 0) - dt);
      // фон панели
      const g = c.createLinearGradient(0, 0, 0, 96);
      g.addColorStop(0, 'rgba(10,5,15,0.9)'); g.addColorStop(1, 'rgba(10,5,15,0.0)');
      c.fillStyle = g; c.fillRect(0, 0, G.VW, 96);
      c.textBaseline = 'alphabetic';
      // игроки
      snap.p.forEach((p, i) => {
        const col = G.PCOL[p.sl];
        const x = 20 + i * 190, y = 12;
        const isMe = p.id === view.meId;
        c.fillStyle = isMe ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.25)';
        G.Art.rr(c, x - 6, y - 4, 182, 62, 10); c.fill();
        c.strokeStyle = col.main; c.lineWidth = isMe ? 2.5 : 1.5; c.stroke();
        c.font = 'bold 14px "Trebuchet MS", sans-serif'; c.textAlign = 'left';
        c.fillStyle = col.light;
        c.fillText((p.nm || col.name).slice(0, 14) + (isMe ? G.t(' (вы)') : ''), x + 2, y + 12);
        // сердца
        const hearts = Math.ceil(p.mh / 2);
        for (let h = 0; h < hearts; h++) {
          const v = G.clamp(p.hp - h * 2, 0, 2);
          G.Art.heart(c, x + 10 + h * 19, y + 30, 17, v);
        }
        // кости
        c.save(); c.translate(x + 12, y + 50); c.rotate(-0.3); G.Art.boneShape(c, 0, 0, 0.45); c.restore();
        c.font = 'bold 12px "Trebuchet MS", sans-serif'; c.fillStyle = '#efe0c0';
        c.fillText('× ' + p.bn, x + 24, y + 54);
        if (snap.sc !== 'hub') {
          const cx2 = x + 24 + c.measureText('× ' + p.bn).width + 18;
          G.Art.coin(c, cx2, y + 50, 0.7, 0);
          c.fillStyle = '#ffd36b'; c.fillText('× ' + (p.cn || 0), cx2 + 9, y + 54);
        }
        // предметы
        const its = isMe && G.Settings.data.showItems ? [] : p.it || [];
        for (let j = 0; j < Math.min(its.length, 6); j++) G.Art.itemIcon(c, its[its.length - 1 - j], x + 160 - j * 20, y + 48, 0.45, t);
        if (p.dn) { c.fillStyle = '#ff6070'; c.font = 'bold 12px "Trebuchet MS"'; c.fillText(G.t('пал'), x + 130, y + 12); }
      });
      // этаж
      c.font = '13px "Trebuchet MS", sans-serif'; c.fillStyle = 'rgba(239,224,192,0.75)'; c.textAlign = 'left';
      if (snap.sc === 'hub') {
        c.fillText(G.t('Лагерь культа · {k} — постройки, работа для последователей, облик у зеркала', { k: G.Settings.k('use') }), 22, 90);
        const x = G.VW - 20;
        c.textAlign = 'right'; c.font = 'bold 22px "Trebuchet MS", sans-serif'; c.fillStyle = '#efe0c0';
        c.fillText(snap.bank, x - 34, 42);
        c.save(); c.translate(x - 14, 34); c.rotate(-0.4); G.Art.boneShape(c, 0, 0, 0.8); c.restore();
        c.font = '13px "Trebuchet MS", sans-serif'; c.fillStyle = '#b9a6c4';
        c.fillText(G.t('кости культа'), x, 60);
        c.fillText(G.t('последователей: {n} / {m}', { n: snap.nf, m: G.MAX_FOLLOWERS }), x, 78);
        c.textAlign = 'left';
      } else {
        c.fillText(G.t('Этаж {f} · {t}', { f: lv.floor, t: G.theme(lv.floor).name }) + (snap.hd ? '  · \u{1F525} ' + G.t('Испытание') : '') + (snap.dp ? '  · ' + G.t('спуск') : ''), 22, 90);
        R.minimap(lv, t);
      }

      // полоса босса
      if (snap.bs) {
        const w = 420, x = (G.VW - w) / 2, y = G.VH - 34;
        c.fillStyle = 'rgba(0,0,0,0.6)'; G.Art.rr(c, x - 4, y - 4, w + 8, 22, 8); c.fill();
        c.fillStyle = '#4a0f18'; G.Art.rr(c, x, y, w, 14, 6); c.fill();
        c.fillStyle = '#e0304a'; G.Art.rr(c, x, y, Math.max(6, w * snap.bs.hp), 14, 6); c.fill();
        c.strokeStyle = G.OUT; c.lineWidth = 2; G.Art.rr(c, x, y, w, 14, 6); c.stroke();
        c.font = 'bold 14px "Trebuchet MS"'; c.fillStyle = '#ffb0b8'; c.textAlign = 'center';
        c.fillText(snap.bs.n, G.VW / 2, y - 8);
      }

      // панели HUD (отключаются в настройках)
      const SD = G.Settings.data;
      if (snap.st === 'play') {
        if (SD.showStats) R.statsHud(view, snap, t, dt);
        if (SD.showItemInfo && snap.sc !== 'hub') R.itemInfoHud(view, snap, lv, t);
        if (SD.showItems) R.itemsHud(view, snap, t);
      }
      // баннеры
      c.textAlign = 'center';
      R.banners = R.banners.filter((b) => (b.t += dt) < b.dur);
      R.banners.forEach((b, i) => {
        const a = Math.min(1, b.t * 4, (b.dur - b.t) * 2);
        const y = 190 + i * 70 - (1 - Math.min(1, b.t * 4)) * 20;
        c.globalAlpha = a;
        c.font = 'bold 34px "Trebuchet MS", sans-serif';
        c.lineWidth = 6; c.strokeStyle = 'rgba(10,4,14,0.9)'; c.strokeText(b.text, G.VW / 2, y); c.fillStyle = b.color; c.fillText(b.text, G.VW / 2, y);
        if (b.sub) { c.font = '18px "Trebuchet MS", sans-serif'; c.lineWidth = 4; c.strokeText(b.sub, G.VW / 2, y + 26); c.fillStyle = '#efe0c0'; c.fillText(b.sub, G.VW / 2, y + 26); }
        c.globalAlpha = 1;
      });

      // затемнение при смене комнаты
      if (R.fade > 0) { c.fillStyle = `rgba(5,2,8,${R.fade})`; c.fillRect(0, 0, G.VW, G.VH); R.fade = Math.max(0, R.fade - dt * 4); }

      // белая вспышка (смерть босса, вторая фаза)
      if (R.flash > 0) { c.fillStyle = `rgba(${R.flashCol},${Math.min(1, R.flash) * 0.75})`; c.fillRect(0, 0, G.VW, G.VH); R.flash = Math.max(0, R.flash - (R.rawDt || 0.016) * 1.1); }
      // экран конца: итоги забега
      if (snap.st === 'over' || snap.st === 'win') R.runSummary(view, snap);
    },

    runSummary(view, snap) {
      const c = R.c, rw = snap.rw, win = snap.st === 'win', cx = G.VW / 2;
      R.banners.length = 0; // всё важное (достижения) уже есть в итогах
      c.fillStyle = 'rgba(5,2,8,0.78)'; c.fillRect(0, 0, G.VW, G.VH);
      c.textAlign = 'center';
      const txt = G.t(win ? 'ПОБЕДА!' : 'ВСЕ ПАЛИ');
      let y = rw && rw.ach && rw.ach.length ? 96 : 120;
      c.font = 'bold 52px "Trebuchet MS", sans-serif'; c.lineWidth = 8; c.strokeStyle = G.OUT;
      c.strokeText(txt, cx, y); c.fillStyle = win ? '#ffd36b' : '#ff6070'; c.fillText(txt, cx, y);
      y += 34;
      c.font = '19px "Trebuchet MS", sans-serif'; c.fillStyle = '#efe0c0';
      c.fillText(win ? G.t('Пастырь Свечей повержен. Культ свободен!') : G.t(rw && rw.deep ? 'Бесконечный спуск: этаж {f}' : 'Дошли до этажа {f}', snap), cx, y);
      if (win) { y += 24; c.font = 'italic 16px "Trebuchet MS", sans-serif'; c.fillStyle = '#c9b8d8'; c.fillText(G.t('Свечи погасли, и рогатики впервые увидели солнце. Но снизу всё ещё доносится шёпот…'), cx, y); }
      if (rw && rw.hard) { y += 24; c.font = 'bold 15px "Trebuchet MS", sans-serif'; c.fillStyle = '#7ab8ff'; c.fillText(G.t('Испытание Пламени: награда ×2'), cx, y); }
      if (rw) {
        if (rw.daily) {
          y += 30; c.font = 'bold 17px "Trebuchet MS", sans-serif'; c.fillStyle = '#c9a8ff';
          const bd = rw.daily;
          c.fillText(G.t('Ежедневный забег') + '  ·  ' + G.t('серия: {n} дн.', { n: bd.streak }) + '  ·  ' +
            (bd.rec ? G.t('новый рекорд дня!') : G.t('рекорд дня: {r}', { r: bd.w ? G.t('победа') : G.t('этаж {f}', { f: bd.f }) })), cx, y);
        }
        // плитки со статистикой
        const tiles = [
          ['\u23F1', G.fmtTime(rw.time || 0), G.t('время')],
          ['\u2620', rw.kills || 0, G.t('врагов')],
          ['\u2728', rw.items || 0, G.t('артефактов')],
          ['\u{1F6AA}', rw.rooms || 0, G.t('комнат')],
          ['\u{1F9B4}', '+' + (rw.collected + rw.bonus + (rw.hb || 0)), G.t('костей')],
        ];
        const tw = 132, th = 84, gap = 12, x0 = cx - (tiles.length * tw + (tiles.length - 1) * gap) / 2;
        y += 24;
        tiles.forEach((tl, i) => {
          const x = x0 + i * (tw + gap);
          c.fillStyle = 'rgba(20,12,28,0.95)'; G.Art.rr(c, x, y, tw, th, 12); c.fill();
          c.strokeStyle = '#4a3552'; c.lineWidth = 2; c.stroke();
          c.font = '20px "Segoe UI Emoji", sans-serif'; c.fillStyle = '#efe0c0'; c.fillText(tl[0], x + tw / 2, y + 26);
          c.font = 'bold 24px "Trebuchet MS", sans-serif'; c.fillStyle = '#ffd36b'; c.fillText(String(tl[1]), x + tw / 2, y + 54);
          c.font = '13px "Trebuchet MS", sans-serif'; c.fillStyle = '#b9a6c4'; c.fillText(tl[2], x + tw / 2, y + 74);
        });
        y += th + 12;
        if (rw.bonus) { c.font = '15px "Trebuchet MS", sans-serif'; c.fillStyle = '#b9a6c4'; c.fillText(G.t('Собрано костей: {n}', { n: rw.collected }) + G.t('  ·  бонус за глубину: +{n}', { n: rw.bonus }), cx, y + 8); y += 22; }
        // новые достижения
        for (const id of (rw.ach || []).slice(0, 3)) {
          const H = G.ACH.find((x) => x.id === id);
          if (!H) continue;
          y += 26; c.font = 'bold 16px "Trebuchet MS", sans-serif'; c.fillStyle = '#8aff9a';
          c.fillText('\u{1F3C5} ' + G.t(H.name) + '  —  ' + (H.item ? G.t('Открыт артефакт: {n}', { n: G.t(G.ITEMS[H.item].name) }) : G.t('+{n} костей', { n: H.bones })), cx, y);
        }
      }
      // кнопки — DOM (#runEnd); здесь подсказка клавиш или ожидание хоста
      c.font = '17px "Trebuchet MS", sans-serif'; c.fillStyle = '#b9a6c4';
      if (!view.isHost) c.fillText(G.t('Ждём, пока хост вернёт всех в лагерь…'), cx, G.VH - 60);
      else if (!(G.Touch && G.Touch.on)) c.fillText(G.t('Enter — в лагерь  ·  R — ещё раз') + (win && !snap.dp ? G.t('  ·  G — глубже') : ''), cx, y + 44);
    },

    hubPrompts(view, snap, lv, t) {
      const c = R.c, me = view.me;
      if (!me) return;
      c.save(); c.translate(G.OX, G.OY);
      const K = G.Settings.k('use');
      const box = (cx, cy, below, lines, colors) => {
        c.font = 'bold 15px "Trebuchet MS", sans-serif';
        const w = Math.max(...lines.map((l) => c.measureText(l).width)) + 24, h = 14 + lines.length * 21;
        const bx = G.clamp(cx - w / 2, 4, RW - w - 4), by = below ? cy + 30 : cy - h - 40;
        c.fillStyle = 'rgba(14,8,20,0.92)'; G.Art.rr(c, bx, by, w, h, 10); c.fill();
        c.strokeStyle = '#6a5a76'; c.lineWidth = 2; c.stroke(); c.textAlign = 'left';
        lines.forEach((l, i) => { c.font = (i === 0 ? 'bold ' : '') + '14px "Trebuchet MS", sans-serif'; c.fillStyle = colors[i] || '#d8c8e0'; c.fillText(l, bx + 12, by + 22 + i * 21); });
      };
      // последователь рядом — назначить работу
      let nf = null, bd = 36;
      for (const f of snap.fo || []) { const d = G.dist(me.x, me.y, f[1], f[2]); if (d < bd) { bd = d; nf = f; } }
      if (nf) {
        const J = nf[7] && G.JOBS[nf[7]];
        const built = G.UPGRADES.some((U) => ((lv.up || {})[U.id] || 0) > 0);
        box(nf[1], nf[2], nf[2] < 200, [G.t(nf[5]) + (J ? ` — ${J.name}` : G.t(' — отдыхает')), J ? J.desc : G.t('Можно поставить работать при постройке'), built ? G.t('{k} — сменить работу', { k: K }) : G.t('Сначала постройте что-нибудь')],
          ['#ffd36b', '#d8c8e0', built ? '#8aff9a' : '#9a88a6']);
        c.restore(); return;
      }
      // костёр: Испытание Пламени
      if (G.dist(me.x, me.y, G.CAMPFIRE.x, G.CAMPFIRE.y) < 62) {
        const on = !!snap.hd, open = !!snap.hu;
        box(G.CAMPFIRE.x, G.CAMPFIRE.y + 10, true, [G.t('Испытание Пламени') + ' · ' + G.t(!open ? 'закрыто' : on ? 'включено' : 'выключено'), G.t('Враги крепче и опаснее, награда ×2'),
          open ? G.t(on ? '{k} — выключить' : '{k} — включить', { k: K }) : G.t('Откроется после первой победы')], [on ? '#7ab8ff' : '#ffd36b', '#d8c8e0', open ? '#8aff9a' : '#9a88a6']);
        c.restore(); return;
      }
      // зеркало обликов
      const M = G.MIRROR, mx = (M.tx + M.w / 2) * T, my = (M.ty + M.h / 2) * T;
      if (G.dist(me.x, me.y, mx, my) < M.w * T * 0.5 + 38) {
        const mine = snap.p.find((p) => p.id === view.meId) || {};
        const C = G.CLASSES[mine.cl || 0];
        const sv = { best: snap.bst || 0, followers: { length: snap.nf || 0 } };
        const locked = G.CLASSES.filter((k) => !k.ok(sv)).map((k) => `${k.name}: ${k.need}`);
        box(mx, (M.ty + M.h) * T, true, [G.t('Зеркало обликов · сейчас: {c}', { c: C.name }), C.desc, G.t('{k} — сменить облик', { k: K }), ...locked.map((l) => G.t('Закрыто · ') + l)],
          ['#c8e0ff', '#d8c8e0', '#8aff9a', '#9a88a6', '#9a88a6']);
        c.restore(); return;
      }
      for (const U of G.UPGRADES) {
        const cx = (U.tx + U.w / 2) * T, cy = (U.ty + U.h / 2) * T;
        if (G.dist(me.x, me.y, cx, cy) >= Math.max(U.w, U.h) * T * 0.5 + 38) continue;
        const lvl = (lv.up || {})[U.id] || 0;
        const maxed = lvl >= U.cost.length;
        const cost = maxed ? 0 : U.cost[lvl];
        const can = !maxed && snap.bank >= cost;
        const lines = [G.t('{u}  (ур. {l}/{m})', { u: U.name, l: lvl, m: U.cost.length }), U.desc, maxed ? G.t('Максимальный уровень') : G.t(lvl ? '{k} — улучшить за {c} костей' : '{k} — построить за {c} костей', { k: G.Settings.k('use'), c: cost })];
        c.font = 'bold 15px "Trebuchet MS", sans-serif';
        const w = Math.max(...lines.map((l) => c.measureText(l).width)) + 24;
        let bx = G.clamp(cx - w / 2, 4, RW - w - 4), by = U.ty < 5 ? (U.ty + U.h) * T + 22 : U.ty * T - 96;
        c.fillStyle = 'rgba(14,8,20,0.92)'; G.Art.rr(c, bx, by, w, 76, 10); c.fill();
        c.strokeStyle = can ? '#ffd36b' : '#6a5a76'; c.lineWidth = 2; c.stroke();
        c.textAlign = 'left';
        c.fillStyle = '#ffd36b'; c.fillText(lines[0], bx + 12, by + 22);
        c.font = '14px "Trebuchet MS", sans-serif'; c.fillStyle = '#d8c8e0'; c.fillText(lines[1], bx + 12, by + 44);
        c.font = 'bold 14px "Trebuchet MS", sans-serif'; c.fillStyle = maxed ? '#9a88a6' : can ? '#8aff9a' : '#ff8a8a'; c.fillText(lines[2], bx + 12, by + 65);
        break;
      }
      // портал
      const n = snap.p.length;
      const pin = snap.pin || 0;
      if (G.dist(me.x, me.y, G.PORTAL.x, G.PORTAL.y) < 160 || pin > 0) {
        const txt = pin >= n ? G.t('Спуск в подземелье… {s}', { s: Math.ceil((1 - (snap.pt || 0)) * 2.5) }) : n > 1 ? G.t('В круге {p} из {n} — нужны все', { p: pin, n }) : G.t('Встаньте в круг, чтобы начать забег');
        c.font = 'bold 15px "Trebuchet MS", sans-serif'; c.textAlign = 'center';
        c.lineWidth = 4; c.strokeStyle = 'rgba(10,4,14,0.9)'; c.strokeText(txt, G.PORTAL.x, G.PORTAL.y + 58);
        c.fillStyle = '#d8b8ff'; c.fillText(txt, G.PORTAL.x, G.PORTAL.y + 58);
      }
      c.restore();
    },

    minimap(lv, t) {
      const c = R.c, cw = 15, ch = 10, gap = 3;
      const seen = lv.map.filter((m) => m.s);
      if (!seen.length) return;
      let minx = 99, maxx = -1, miny = 99, maxy = -1;
      for (const m of seen) { minx = Math.min(minx, m.x); maxx = Math.max(maxx, m.x); miny = Math.min(miny, m.y); maxy = Math.max(maxy, m.y); }
      const w = (maxx - minx + 1) * (cw + gap), h = (maxy - miny + 1) * (ch + gap);
      const ox = G.VW - 20 - w, oy = Math.max(8, 48 - h / 2);
      c.fillStyle = 'rgba(0,0,0,0.35)'; G.Art.rr(c, ox - 8, oy - 8, w + 13, h + 13, 8); c.fill();
      for (const m of seen) {
        const x = ox + (m.x - minx) * (cw + gap), y = oy + (m.y - miny) * (ch + gap);
        const cur = m.x === lv.cur[0] && m.y === lv.cur[1];
        c.fillStyle = cur ? '#efe0c0' : m.v ? '#7a6884' : '#3a2f42';
        G.Art.rr(c, x, y, cw, ch, 2); c.fill();
        if (m.ty === 'boss') { c.fillStyle = '#e0304a'; c.beginPath(); c.arc(x + cw / 2, y + ch / 2, 3, 0, Math.PI * 2); c.fill(); }
        if (m.ty === 'treasure') { c.fillStyle = '#ffd36b'; c.beginPath(); c.arc(x + cw / 2, y + ch / 2, 3, 0, Math.PI * 2); c.fill(); }
        const SC = { shop: '#f0c040', deal: '#ff4060', challenge: '#ff9a60', secret: '#9ad8ff' }[m.ty];
        if (SC) { c.fillStyle = SC; c.fillRect(x + cw / 2 - 2.5, y + ch / 2 - 2.5, 5, 5); }
      }
    },

    // Титульная сцена за меню
    title(t) {
      const c = R.c;
      c.setTransform(1, 0, 0, 1, 0, 0);
      const g = c.createRadialGradient(G.VW / 2, G.VH * 0.7, 40, G.VW / 2, G.VH * 0.6, 600);
      g.addColorStop(0, '#3a2440'); g.addColorStop(1, '#0d0712');
      c.fillStyle = g; c.fillRect(0, 0, G.VW, G.VH);
      c.lineJoin = 'round';
      const y = G.VH - 120;
      G.Art.glow(c, G.VW / 2, y - 10, 260, '#ff9040', 0.25 + Math.sin(t * 7) * 0.03);
      // костёр
      c.save(); c.translate(G.VW / 2, y + 10);
      c.fillStyle = '#5a3a2a'; c.fillRect(-26, -4, 52, 8); c.strokeStyle = G.OUT; c.lineWidth = 2; c.strokeRect(-26, -4, 52, 8);
      for (let i = 0; i < 3; i++) {
        const f = Math.sin(t * 10 + i * 2) * 4;
        c.beginPath(); c.moveTo(-14 + i * 14, 0); c.quadraticCurveTo(-20 + i * 14, -20, -14 + i * 14 + f * 0.5, -40 - i % 2 * 10 + f);
        c.quadraticCurveTo(-8 + i * 14, -20, -2 + i * 14, 0); c.fillStyle = ['#ff7a30', '#ffb030', '#ff7a30'][i]; c.fill();
      }
      c.restore();
      [-230, -120, 120, 230].forEach((dx, i) => {
        const a = dx < 0 ? 0 : Math.PI;
        G.Art.player(c, { x: G.VW / 2 + dx, y, a, sl: i, mv: false }, t + i, false);
      });
      G.Art.enemy(c, { id: 1, ty: 'fly', x: 160, y: 200 + Math.sin(t) * 20, a: 0.5, st: 'i' }, t, 1);
      G.Art.enemy(c, { id: 2, ty: 'slime', x: G.VW - 140, y: G.VH - 90, a: Math.PI, st: 'i', r: 15 }, t, 1);
      G.Art.enemy(c, { id: 3, ty: 'fly', x: G.VW - 190, y: 160 + Math.cos(t * 1.3) * 20, a: 2.5, st: 'i' }, t, 1);
    },
  };
})(window.G);
