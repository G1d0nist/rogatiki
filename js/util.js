'use strict';
// ===== Общие константы и утилиты =====
window.G = window.G || {};
(function (G) {
  G.T = 48;            // размер тайла
  G.RW = 19;           // ширина комнаты в тайлах (со стенами)
  G.RH = 11;           // высота комнаты в тайлах (со стенами)
  G.VW = 960;          // логическая ширина экрана
  G.VH = 640;          // логическая высота экрана
  G.OX = 24;           // смещение комнаты на экране
  G.OY = 100;
  G.MAX_PLAYERS = 4;

  // Коды тайлов
  G.TILE = { FLOOR: 0, WALL: 1, ROCK: 2, DOOR: 4, BUILD: 5 };

  G.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  G.lerp = (a, b, t) => a + (b - a) * t;
  G.dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
  G.rand = (a, b) => a + Math.random() * (b - a);
  G.randi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  G.pick = (arr, r) => arr[Math.floor((r ? r() : Math.random()) * arr.length)];
  G.angNorm = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

  // Детерминированный генератор случайных чисел
  G.rng = function (seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  G.genCode = function () {
    const c = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 5; i++) s += c[Math.floor(Math.random() * c.length)];
    return s;
  };

  // Цвета игроков
  G.PCOL = [
    { main: '#e8485a', dark: '#97203a', light: '#ff9a9a', glow: '#ff6b7a', name: 'Алый' },
    { main: '#4a8cf0', dark: '#23468f', light: '#9cc6ff', glow: '#6aa8ff', name: 'Синий' },
    { main: '#46c46a', dark: '#1f7a3e', light: '#a3f0b0', glow: '#6cf08e', name: 'Зелёный' },
    { main: '#f2b632', dark: '#a0661a', light: '#ffe08a', glow: '#ffd04a', name: 'Жёлтый' },
  ];

  G.OUT = '#1b1024'; // цвет обводки

  // ===== Коллизии круга с тайловой сеткой =====
  // solid(tx, ty) -> true, если тайл непроходим
  G.moveCircle = function (ent, dx, dy, r, solid) {
    let hit = false;
    // Разбиваем большие шаги, чтобы не проскакивать сквозь стены
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 12));
    const sx = dx / steps, sy = dy / steps;
    for (let i = 0; i < steps; i++) {
      ent.x += sx;
      if (G.resolveAxis(ent, r, solid, 'x', sx)) hit = true;
      ent.y += sy;
      if (G.resolveAxis(ent, r, solid, 'y', sy)) hit = true;
    }
    return hit;
  };

  G.resolveAxis = function (ent, r, solid, axis, d) {
    const T = G.T;
    const x0 = Math.floor((ent.x - r) / T), x1 = Math.floor((ent.x + r) / T);
    const y0 = Math.floor((ent.y - r) / T), y1 = Math.floor((ent.y + r) / T);
    let hit = false;
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (!solid(tx, ty)) continue;
        // ближайшая точка тайла к центру круга
        const nx = G.clamp(ent.x, tx * T, tx * T + T);
        const ny = G.clamp(ent.y, ty * T, ty * T + T);
        const ddx = ent.x - nx, ddy = ent.y - ny;
        if (ddx * ddx + ddy * ddy >= r * r) continue;
        hit = true;
        if (axis === 'x') {
          if (d > 0) ent.x = tx * T - r - 0.01;
          else if (d < 0) ent.x = tx * T + T + r + 0.01;
          else ent.x += ddx >= 0 ? 1 : -1;
        } else {
          if (d > 0) ent.y = ty * T - r - 0.01;
          else if (d < 0) ent.y = ty * T + T + r + 0.01;
          else ent.y += ddy >= 0 ? 1 : -1;
        }
      }
    }
    return hit;
  };

  // Функция проходимости по данным комнаты
  // grid: строка длиной RW*RH, open: двери открыты, fly: летающий (игнорирует камни)
  G.makeSolid = function (grid, open, fly) {
    return function (tx, ty) {
      if (tx < 0 || ty < 0 || tx >= G.RW || ty >= G.RH) return true;
      const c = grid.charCodeAt(ty * G.RW + tx) - 48;
      if (c === G.TILE.FLOOR) return false;
      if (c === G.TILE.DOOR) return !open;
      if (c === G.TILE.ROCK) return !fly;
      return true;
    };
  };

  // Позиции дверей (в тайлах)
  G.DOORS = {
    n: { tx: 9, ty: 0, dx: 0, dy: -1, opp: 's' },
    s: { tx: 9, ty: 10, dx: 0, dy: 1, opp: 'n' },
    w: { tx: 0, ty: 5, dx: -1, dy: 0, opp: 'e' },
    e: { tx: 18, ty: 5, dx: 1, dy: 0, opp: 'w' },
  };

  // ===== Общая функция движения игрока (выполняется у владельца игрока) =====
  G.ROLL_TIME = 0.3;
  G.ROLL_CD = 0.7;
  G.PLAYER_R = 13;
  G.movePlayer = function (lp, inp, dt, solid, speed) {
    if (lp.downed) { lp.vx = 0; lp.vy = 0; lp.rollT = 0; return null; }
    let ev = null;
    lp.rollCd = Math.max(0, (lp.rollCd || 0) - dt);
    if (lp.rollT > 0) {
      lp.rollT -= dt;
      lp.vx = lp.rvx; lp.vy = lp.rvy;
    } else {
      let mx = inp.mx, my = inp.my;
      const m = Math.hypot(mx, my);
      if (m > 1) { mx /= m; my /= m; }
      if (inp.roll && lp.rollCd <= 0) {
        let rx = mx, ry = my;
        if (Math.hypot(rx, ry) < 0.2) { rx = inp.ax; ry = inp.ay; }
        const rm = Math.hypot(rx, ry) || 1;
        lp.rvx = (rx / rm) * 470; lp.rvy = (ry / rm) * 470;
        lp.rollT = G.ROLL_TIME; lp.rollCd = G.ROLL_CD;
        ev = 'roll';
      }
      const k = Math.min(1, dt * 14);
      lp.vx = G.lerp(lp.vx, mx * speed, k);
      lp.vy = G.lerp(lp.vy, my * speed, k);
    }
    // отбрасывание
    lp.kx = (lp.kx || 0) * Math.max(0, 1 - dt * 8);
    lp.ky = (lp.ky || 0) * Math.max(0, 1 - dt * 8);
    G.moveCircle(lp, (lp.vx + lp.kx) * dt, (lp.vy + lp.ky) * dt, G.PLAYER_R, solid);
    return ev;
  };
})(window.G);
