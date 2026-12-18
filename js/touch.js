'use strict';
// ===== Сенсорное управление: два плавающих стика и кнопки =====
// Левая половина экрана — стик ходьбы, правая — стик стрельбы.
// Если нажать справа и не тянуть — стреляем в ближайшего врага (автоприцел).
// Включается при первом касании экрана, выключается при движении настоящей мыши.
(function (G) {
  const $ = (id) => document.getElementById(id);
  const DEAD = 0.18;        // мёртвая зона стика (доля радиуса)
  const AIM_DRAG = 0.3;     // насколько надо потянуть правый стик, чтобы целиться вручную

  const T = G.Touch = {
    on: false,
    move: null,             // { id, ox, oy, x, y }
    aim: null,
    ax: 1, ay: 0,           // последнее направление взгляда
    el: null,

    radius() { return Math.max(44, Math.min(innerWidth, innerHeight) * 0.13); },

    enable() {
      if (T.on) return;
      T.on = true;
      document.body.classList.add('touch');
      if (G.Render) G.Render.bgKey = '';     // фон с подсказками клавиш перерисуется
      if (T.onChange) T.onChange();
    },
    disable() {
      if (!T.on) return;
      T.on = false; T.move = T.aim = null;
      document.body.classList.remove('touch');
      if (G.Render) G.Render.bgKey = '';
      if (T.onChange) T.onChange();
      T.draw();
    },

    // вектор стика: смещение пальца от центра, длина не больше 1
    vec(s) {
      if (!s) return { x: 0, y: 0, m: 0 };
      const R = T.radius();
      let x = (s.x - s.ox) / R, y = (s.y - s.oy) / R;
      const m = Math.hypot(x, y);
      if (m > 1) { x /= m; y /= m; }
      return { x, y, m: Math.min(1, m) };
    },

    // px, py — позиция своего игрока в координатах комнаты
    sample(px, py) {
      const out = { mx: 0, my: 0, ax: T.ax, ay: T.ay, fire: false };
      const mv = T.vec(T.move);
      if (mv.m > DEAD) { out.mx = mv.x; out.my = mv.y; }
      if (T.aim) {
        const av = T.vec(T.aim);
        if (av.m > AIM_DRAG) { T.ax = av.x; T.ay = av.y; }
        else {
          const t = T.nearest(px, py);
          if (t) { T.ax = t.x; T.ay = t.y; }
        }
        out.ax = T.ax; out.ay = T.ay; out.fire = true;
      } else if (mv.m > DEAD) {
        // без стрельбы смотрим туда, куда идём
        T.ax = mv.x; T.ay = mv.y; out.ax = T.ax; out.ay = T.ay;
      }
      return out;
    },

    // направление на ближайшего врага в комнате
    nearest(px, py) {
      const snap = G.App && G.App.snap;
      if (!snap || !snap.e) return null;
      let best = null, bd = Infinity;
      for (const e of snap.e) {
        const d = Math.hypot(e[2] - px, e[3] - py);
        if (d < bd) { bd = d; best = e; }
      }
      if (!best || bd < 1) return null;
      return { x: (best[2] - px) / bd, y: (best[3] - py) / bd };
    },

    // нажатие клавиши «как с клавиатуры» — для паузы и возврата в лагерь
    key(code) {
      dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true }));
      dispatchEvent(new KeyboardEvent('keyup', { code, key: code, bubbles: true }));
    },

    inGame() {
      const A = G.App;
      return T.on && A && A.mode === 'game' && $('overlay').classList.contains('hidden');
    },
    runOver() {
      const s = G.App && G.App.snap;
      return s && (s.st === 'over' || s.st === 'win');
    },

    init() {
      const el = T.el = $('touch');
      const stick = (s, base, knob) => {
        if (!s) { base.style.display = knob.style.display = 'none'; return; }
        const R = T.radius(), v = T.vec(s);
        base.style.display = knob.style.display = 'block';
        base.style.width = base.style.height = R * 2 + 'px';
        base.style.left = s.ox - R + 'px'; base.style.top = s.oy - R + 'px';
        const k = R * 0.9;
        knob.style.width = knob.style.height = k + 'px';
        knob.style.left = s.ox + v.x * R - k / 2 + 'px'; knob.style.top = s.oy + v.y * R - k / 2 + 'px';
      };
      T.draw = () => {
        stick(T.move, $('tMoveBase'), $('tMoveKnob'));
        stick(T.aim, $('tAimBase'), $('tAimKnob'));
      };

      // касание поля: левая половина — ходьба, правая — стрельба
      el.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse') return;
        e.preventDefault();
        if (G.Audio) G.Audio.resume();
        if (T.runOver()) return; // в конце забега — кнопки «В лагерь» / «Ещё раз»
        const s = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY };
        if (e.clientX < innerWidth / 2) { if (!T.move) T.move = s; }
        else if (!T.aim) T.aim = s;
        try { el.setPointerCapture(e.pointerId); } catch (err) {}
        T.draw();
      });
      el.addEventListener('pointermove', (e) => {
        for (const s of [T.move, T.aim]) {
          if (!s || s.id !== e.pointerId) continue;
          s.x = e.clientX; s.y = e.clientY;
          // стик ходьбы тянется за пальцем, если тот ушёл дальше радиуса
          if (s === T.move) {
            const R = T.radius(), dx = s.x - s.ox, dy = s.y - s.oy, d = Math.hypot(dx, dy);
            if (d > R) { s.ox = s.x - (dx / d) * R; s.oy = s.y - (dy / d) * R; }
          }
        }
        T.draw();
      });
      const up = (e) => {
        if (T.move && T.move.id === e.pointerId) T.move = null;
        if (T.aim && T.aim.id === e.pointerId) T.aim = null;
        T.draw();
      };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);

      // кнопки срабатывают в момент касания
      const btn = (id, fn) => $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
      btn('tRoll', () => { G.Input.rollQueued = true; });
      btn('tUse', () => { G.Input.useCount++; });
      btn('tPause', () => T.key('Escape'));

      // первое касание где угодно — включаем сенсорный режим
      addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') T.enable(); }, true);
      // настоящая мышь (не эмуляция касания) — возвращаем обычный режим
      addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) T.disable(); }, true);
      if (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) T.enable();

      // показываем слой только во время игры; в портретной ориентации просим повернуть телефон
      const tick = () => {
        const game = T.inGame();
        el.classList.toggle('hidden', !game);
        if (!game && (T.move || T.aim)) { T.move = T.aim = null; T.draw(); }
        $('tRotate').classList.toggle('hidden', !(game && innerHeight > innerWidth));
        // «действие» нужно только в лагере (постройки, последователи, зеркало)
        $('tUse').classList.toggle('hidden', !(G.App && G.App.snap && G.App.snap.sc === 'hub'));
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    },
  };

  addEventListener('DOMContentLoaded', () => T.init());
})(window.G);
