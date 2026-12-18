'use strict';
// ===== Графика: всё рисуется кодом на Canvas 2D =====
(function (G) {
  const OUT = G.OUT, TAU = Math.PI * 2;

  // Темы этажей
  const THEMES = G.THEMES = {
    1: { name: 'Затхлые подвалы', floor: ['#3b3040', '#41354a', '#372c3c', '#3e3245'], grout: '#21182a', wall: '#281e30', brick: ['#3a2d44', '#35293f', '#40324b'],
      top: '#54445e', moss: '#55663f', rock: '#6e6478', rockD: '#4a4252', slime: '#8a4fbf', slimeD: '#5a2a8a', bg: '#120c18' },
    2: { name: 'Гнилые катакомбы', floor: ['#2e3a33', '#34413a', '#2a352e', '#313d35'], grout: '#141d18', wall: '#1d2720', brick: ['#2b3a31', '#27342c', '#304036'],
      top: '#46594c', moss: '#7d8f2e', rock: '#5f6e62', rockD: '#3d4a40', slime: '#9bbf3a', slimeD: '#5a7a1a', bg: '#0b120e' },
    3: { name: 'Сердце Культа', floor: ['#3d2328', '#45282e', '#381f24', '#40252a'], grout: '#1f0f15', wall: '#26121a', brick: ['#3e1e26', '#381a22', '#46222b'],
      top: '#65363f', moss: '#8a2a3a', rock: '#70505a', rockD: '#4a3038', slime: '#e05a6a', slimeD: '#902a3a', bg: '#140709' },
  };
  THEMES.hub = { name: 'Лагерь культа', floor: ['#2c3b34'], grout: '#1a2620', wall: '#101a16', brick: ['#1c2a22'], top: '#33463b', moss: '#4f6a3a',
    rock: '#6e6478', rockD: '#4a4252', slime: '#8a4fbf', slimeD: '#5a2a8a', bg: '#070d0b' };
  G.theme = (f) => (f <= 0 ? THEMES.hub : THEMES[((f - 1) % 3) + 1]);

  // ---------- базовые помощники ----------
  function ell(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); }
  function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, TAU); }
  function fillOut(c, fill, lw = 3) { c.fillStyle = fill; c.fill(); c.lineWidth = lw; c.strokeStyle = OUT; c.stroke(); }
  function shadow(c, x, y, rx, ry, a = 0.35) { c.fillStyle = `rgba(0,0,0,${a})`; ell(c, x, y, rx, ry); c.fill(); }
  function glow(c, x, y, r, color, a = 0.6) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
  }
  // Глаз с белком и зрачком, смотрящий в направлении (lx, ly)
  function eye(c, x, y, r, lx, ly, iris) {
    circ(c, x, y, r); fillOut(c, '#fbf6ec', 2);
    const px = x + lx * r * 0.4, py = y + ly * r * 0.4;
    if (iris) { circ(c, px, py, r * 0.62); c.fillStyle = iris; c.fill(); }
    circ(c, px, py, r * 0.42); c.fillStyle = OUT; c.fill();
    circ(c, px - r * 0.18, py - r * 0.22, r * 0.17); c.fillStyle = '#fff'; c.fill();
  }
  function rr(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function heartPath(c, x, y, s) {
    c.beginPath();
    c.moveTo(x, y + s * 0.35);
    c.bezierCurveTo(x - s * 0.1, y + s * 0.2, x - s * 0.55, y + s * 0.05, x - s * 0.5, y - s * 0.22);
    c.bezierCurveTo(x - s * 0.45, y - s * 0.5, x - s * 0.08, y - s * 0.5, x, y - s * 0.25);
    c.bezierCurveTo(x + s * 0.08, y - s * 0.5, x + s * 0.45, y - s * 0.5, x + s * 0.5, y - s * 0.22);
    c.bezierCurveTo(x + s * 0.55, y + s * 0.05, x + s * 0.1, y + s * 0.2, x, y + s * 0.35);
    c.closePath();
  }

  const Art = G.Art = { ell, circ, fillOut, shadow, glow, eye, rr, heartPath };
  Art.canFilter = (() => { try { const c = document.createElement('canvas').getContext('2d'); return 'filter' in c; } catch (e) { return false; } })();

  // ================= КОМНАТА =================
  Art.buildRoomBg = function (lv) {
    if (lv.room.type === 'hub') return Art.buildHubBg(lv);
    const W = G.RW * G.T, H = G.RH * G.T, T = G.T;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    c.lineJoin = 'round'; c.lineCap = 'round';
    const th = G.theme(lv.floor);
    let h = 7; for (const ch of (lv.room.key + ':' + lv.floor + ':' + lv.seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const r = G.rng(h);
    const grid = lv.room.grid;
    const at = (x, y) => grid.charCodeAt(y * G.RW + x) - 48;

    // --- пол ---
    c.fillStyle = th.grout; c.fillRect(0, 0, W, H);
    for (let y = 1; y < G.RH - 1; y++) for (let x = 1; x < G.RW - 1; x++) {
      const px = x * T, py = y * T;
      c.fillStyle = th.floor[Math.floor(r() * th.floor.length)];
      rr(c, px + 2, py + 2, T - 4, T - 4, 6); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.04)'; c.fillRect(px + 5, py + 3, T - 10, 3);
      c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(px + 5, py + T - 6, T - 10, 3);
      if (r() < 0.18) { // трещина
        c.strokeStyle = 'rgba(10,5,15,0.55)'; c.lineWidth = 1.5; c.beginPath();
        let cx = px + 8 + r() * 30, cy = py + 8 + r() * 30; c.moveTo(cx, cy);
        for (let i = 0; i < 3; i++) { cx += (r() - 0.5) * 18; cy += (r() - 0.5) * 18; c.lineTo(cx, cy); }
        c.stroke();
      }
      if (r() < 0.07) { // мох
        c.fillStyle = th.moss; c.globalAlpha = 0.5;
        for (let i = 0; i < 4; i++) { ell(c, px + 10 + r() * 28, py + 10 + r() * 28, 3 + r() * 6, 2 + r() * 4); c.fill(); }
        c.globalAlpha = 1;
      }
    }
    // пятна и грязь
    for (let i = 0; i < 6; i++) {
      const x = T + r() * (W - 2 * T), y = T + r() * (H - 2 * T), rad = 40 + r() * 80;
      const g = c.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, 'rgba(0,0,0,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // особые полы
    if (lv.room.type === 'treasure') {
      const g = c.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, 260);
      g.addColorStop(0, 'rgba(255,200,80,0.25)'); g.addColorStop(1, 'rgba(255,200,80,0)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    if (lv.room.type === 'boss') {
      // ритуальный круг
      c.save(); c.translate(W / 2, H / 2); c.strokeStyle = 'rgba(180,30,50,0.35)'; c.lineWidth = 4;
      circ(c, 0, 0, 150); c.stroke(); circ(c, 0, 0, 120); c.stroke();
      c.beginPath();
      for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i * 2 * TAU) / 5; const px = Math.cos(a) * 120, py = Math.sin(a) * 120; i ? c.lineTo(px, py) : c.moveTo(px, py); }
      c.stroke(); c.restore();
    }
    if (lv.room.type === 'start') {
      c.save(); c.globalAlpha = 0.35; c.fillStyle = '#efe0c0'; c.font = 'bold 26px "Trebuchet MS", sans-serif'; c.textAlign = 'center';
      const S = G.Settings;
      if (G.Touch && G.Touch.on) {
        c.fillText(G.t('Слева — ходить · справа — стрелять'), W / 2, H / 2 + 70);
        c.fillText(G.t('Кнопка «перекат» — неуязвимость'), W / 2, H / 2 + 104);
      } else {
      c.fillText(`${S.k('up')}${S.k('left')}${S.k('down')}${S.k('right')} — ` + G.t('ходить · мышь / {s} — стрелять', { s: `${S.k('shootUp')}${S.k('shootLeft')}${S.k('shootDown')}${S.k('shootRight')}` }), W / 2, H / 2 + 70);
      c.fillText(G.t('{k} / ПКМ — перекат', { k: S.k('roll') }), W / 2, H / 2 + 104);
      }
      c.restore();
    }

    // --- кости и черепа ---
    for (let i = 0; i < 5; i++) {
      const tx = 1 + Math.floor(r() * (G.RW - 2)), ty = 1 + Math.floor(r() * (G.RH - 2));
      if (at(tx, ty) !== 0) continue;
      const x = tx * T + 10 + r() * 28, y = ty * T + 10 + r() * 28;
      c.save(); c.translate(x, y); c.rotate(r() * TAU); c.globalAlpha = 0.55;
      if (r() < 0.5) Art.boneShape(c, 0, 0, 0.6, '#c9bca5'); else Art.skull(c, 0, 0, 0.5);
      c.restore();
    }

    // --- стены ---
    c.save();
    c.beginPath(); c.rect(0, 0, W, H); c.rect(T, T, W - 2 * T, H - 2 * T); c.clip('evenodd');
    c.fillStyle = th.wall; c.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 16) {
      const off = (y / 16) % 2 ? 0 : 16;
      for (let x = -32; x < W; x += 32) {
        c.fillStyle = th.brick[Math.floor(r() * th.brick.length)];
        rr(c, x + off + 1, y + 1, 30, 14, 3); c.fill();
      }
    }
    // затемнение к краю экрана
    const vg = c.createLinearGradient(0, 0, 0, T);
    vg.addColorStop(0, 'rgba(0,0,0,0.5)'); vg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = vg; c.fillRect(0, 0, W, T);
    c.restore();
    // внутренняя кромка стены
    c.fillStyle = th.top; c.fillRect(T - 6, T - 8, W - 2 * T + 12, 8);
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(T - 6, H - T, W - 2 * T + 12, 6);
    c.fillStyle = th.top; c.globalAlpha = 0.6; c.fillRect(T - 8, T - 8, 8, H - 2 * T + 14); c.fillRect(W - T, T - 8, 8, H - 2 * T + 14); c.globalAlpha = 1;
    c.strokeStyle = OUT; c.lineWidth = 3; c.strokeRect(T - 1.5, T - 1.5, W - 2 * T + 3, H - 2 * T + 3);
    // тени от стен на пол
    const sh = c.createLinearGradient(0, T, 0, T + 34);
    sh.addColorStop(0, 'rgba(0,0,0,0.45)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = sh; c.fillRect(T, T, W - 2 * T, 34);
    const sl = c.createLinearGradient(T, 0, T + 22, 0);
    sl.addColorStop(0, 'rgba(0,0,0,0.35)'); sl.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = sl; c.fillRect(T, T, 22, H - 2 * T);
    const sr = c.createLinearGradient(W - T, 0, W - T - 22, 0);
    sr.addColorStop(0, 'rgba(0,0,0,0.35)'); sr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = sr; c.fillRect(W - T - 22, T, 22, H - 2 * T);
    // паутина в углах
    c.strokeStyle = 'rgba(220,210,230,0.18)'; c.lineWidth = 1;
    [[T, T, 1, 1], [W - T, T, -1, 1]].forEach(([x, y, sx, sy]) => {
      if (r() < 0.6) {
        for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + sx * Math.cos(i * 0.39) * 40, y + sy * Math.sin(i * 0.39) * 40); c.stroke(); }
        for (let k = 1; k <= 3; k++) { c.beginPath(); for (let i = 0; i < 5; i++) { const px = x + sx * Math.cos(i * 0.39) * k * 12, py = y + sy * Math.sin(i * 0.39) * k * 12; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); }
      }
    });

    // --- трещины тайных проходов ---
    for (const d of lv.room.sd || []) {
      const D = G.DOORS[d], x = D.tx * T + T / 2, y = D.ty * T + T / 2;
      c.save(); c.translate(x, y);
      c.strokeStyle = 'rgba(15,8,12,0.85)'; c.lineWidth = 2.5;
      const rr2 = G.rng(D.tx * 31 + D.ty);
      for (let i = 0; i < 4; i++) {
        let px = 0, py = 0; c.beginPath(); c.moveTo(px, py);
        const a = i * 1.6 + rr2();
        for (let k = 0; k < 3; k++) { px += Math.cos(a + (rr2() - 0.5)) * 8; py += Math.sin(a + (rr2() - 0.5)) * 8; c.lineTo(px, py); }
        c.stroke();
      }
      c.fillStyle = 'rgba(15,8,12,0.7)'; circ(c, 0, 0, 3); c.fill();
      c.restore();
    }
    // --- особые полы ---
    if (lv.room.type === 'deal') {
      c.save(); c.translate(W / 2, H / 2 + 20); c.strokeStyle = 'rgba(200,20,50,0.35)'; c.lineWidth = 3;
      circ(c, 0, 0, 170); c.stroke();
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.save(); c.rotate(a); c.fillStyle = 'rgba(200,20,50,0.35)'; c.fillRect(-3, -182, 6, 10); c.restore(); }
      c.restore();
    }
    if (lv.room.type === 'shop') {
      c.fillStyle = 'rgba(120,40,60,0.35)'; rr(c, 4 * T, 4 * T + 10, 11 * T, 3 * T, 18); c.fill();
      c.strokeStyle = 'rgba(240,190,90,0.35)'; c.lineWidth = 3; rr(c, 4 * T + 8, 4 * T + 18, 11 * T - 16, 3 * T - 16, 14); c.stroke();
    }
    if (lv.room.type === 'secret') {
      const g = c.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, 300);
      g.addColorStop(0, 'rgba(140,200,255,0.18)'); g.addColorStop(1, 'rgba(140,200,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }

    // --- камни ---
    for (let y = 1; y < G.RH - 1; y++) for (let x = 1; x < G.RW - 1; x++) {
      if (at(x, y) === G.TILE.ROCK) Art.rock(c, x * T + T / 2, y * T + T / 2, th, r);
    }
    return cv;
  };

  Art.rock = function (c, x, y, th, r) {
    shadow(c, x + 2, y + 14, 22, 8, 0.4);
    const n = 9, pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, rad = 19 + r() * 5;
      pts.push([x + Math.cos(a) * rad, y + Math.sin(a) * rad * 0.85 - 2]);
    }
    const path = () => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
    path(); c.fillStyle = th.rock; c.fill();
    c.save(); path(); c.clip();
    c.fillStyle = th.rockD; ell(c, x + 6, y + 12, 26, 14); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.18)'; ell(c, x - 6, y - 9, 10, 6, -0.4); c.fill();
    if (r() < 0.5) { c.fillStyle = th.moss; ell(c, x - 2 + r() * 6, y - 16, 12, 5); c.fill(); }
    c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1.5; c.beginPath();
    c.moveTo(x - 4 + r() * 8, y - 8); c.lineTo(x + r() * 6, y); c.lineTo(x - 3 + r() * 6, y + 6); c.stroke();
    c.restore();
    path(); c.lineWidth = 3; c.strokeStyle = OUT; c.lineJoin = 'round'; c.stroke();
  };

  Art.boneShape = function (c, x, y, s, col = '#efe6d2') {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.beginPath();
    c.moveTo(-10, -3); c.lineTo(10, -3); c.lineTo(10, 3); c.lineTo(-10, 3); c.closePath();
    circ(c, -12, -4, 5); circ(c, -12, 4, 5); circ(c, 12, -4, 5); circ(c, 12, 4, 5);
    c.beginPath(); c.rect(-12, -3.5, 24, 7);
    c.arc(-12, -4, 5, 0, TAU); c.moveTo(-7, 4); c.arc(-12, 4, 5, 0, TAU); c.moveTo(17, -4); c.arc(12, -4, 5, 0, TAU); c.moveTo(17, 4); c.arc(12, 4, 5, 0, TAU);
    c.fillStyle = col; c.fill(); c.lineWidth = 2.5; c.strokeStyle = OUT; c.stroke();
    c.fillStyle = col; c.fillRect(-11, -2.5, 22, 5);
    c.restore();
  };
  Art.skull = function (c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.beginPath(); c.arc(0, -3, 13, Math.PI * 0.85, Math.PI * 2.15); c.lineTo(7, 10); c.lineTo(-7, 10); c.closePath();
    fillOut(c, '#d9ceb8', 3);
    c.fillStyle = OUT; ell(c, -5, -2, 3.5, 4); c.fill(); ell(c, 5, -2, 3.5, 4); c.fill();
    c.beginPath(); c.moveTo(0, 3); c.lineTo(-2, 6); c.lineTo(2, 6); c.fill();
    c.restore();
  };

  // ---------- двери ----------
  // kind: 'normal' | 'boss' | 'treasure'
  Art.door = function (c, dir, kind, open, t) {
    const T = G.T, W = G.RW * T, H = G.RH * T;
    c.save();
    if (dir === 'n') { c.translate(W / 2, T); }
    else if (dir === 's') { c.translate(W / 2, H - T); c.rotate(Math.PI); }
    else if (dir === 'w') { c.translate(T, H / 2); c.rotate(-Math.PI / 2); }
    else { c.translate(W - T, H / 2); c.rotate(Math.PI / 2); }
    const FR = { boss: ['#6b1f2a', '#9a3040'], treasure: ['#c08d2c', '#f0c25a'], shop: ['#8a6a2a', '#c8a050'], deal: ['#3a0f1a', '#7a1a2a'],
      challenge: ['#5a5a66', '#8a8a96'], secret: ['#4a4040', '#6a5e5a'] }[kind] || ['#5d4d66', '#7a6884'];
    const frame = FR[0], frameL = FR[1];
    // рамка-арка
    c.beginPath(); c.moveTo(-36, 6); c.lineTo(-36, -30); c.quadraticCurveTo(-36, -54, 0, -54); c.quadraticCurveTo(36, -54, 36, -30); c.lineTo(36, 6); c.closePath();
    fillOut(c, frame, 3);
    c.fillStyle = frameL; c.fillRect(-32, -6, 64, 6);
    // проём
    c.beginPath(); c.moveTo(-22, 4); c.lineTo(-22, -26); c.quadraticCurveTo(-22, -42, 0, -42); c.quadraticCurveTo(22, -42, 22, -26); c.lineTo(22, 4); c.closePath();
    const g = c.createLinearGradient(0, -42, 0, 4); g.addColorStop(0, '#000'); g.addColorStop(1, '#1a1020');
    c.fillStyle = g; c.fill();
    if (!open) {
      c.save(); c.clip();
      if (kind === 'boss') {
        c.fillStyle = '#4a0f18'; c.fillRect(-24, -44, 48, 50);
        c.strokeStyle = '#2a050b'; c.lineWidth = 2;
        for (let i = -16; i <= 16; i += 8) { c.beginPath(); c.moveTo(i, -44); c.lineTo(i, 6); c.stroke(); }
        Art.skull(c, 0, -18, 0.75);
      } else {
        c.fillStyle = kind === 'treasure' ? '#6a4520' : '#5a3a2a'; c.fillRect(-24, -44, 48, 50);
        c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 2;
        for (let i = -12; i <= 12; i += 12) { c.beginPath(); c.moveTo(i, -44); c.lineTo(i, 6); c.stroke(); }
        c.fillStyle = '#3a3440'; c.fillRect(-24, -30, 48, 5); c.fillRect(-24, -10, 48, 5);
        c.fillStyle = '#c9b27a'; circ(c, 10, -18, 3); c.fill();
      }
      c.restore();
      c.beginPath(); c.moveTo(-22, 4); c.lineTo(-22, -26); c.quadraticCurveTo(-22, -42, 0, -42); c.quadraticCurveTo(22, -42, 22, -26); c.lineTo(22, 4);
      c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
    }
    // украшения
    if (kind === 'boss') {
      [-1, 1].forEach((s) => {
        c.beginPath(); c.moveTo(s * 30, -40); c.quadraticCurveTo(s * 52, -50, s * 50, -74); c.quadraticCurveTo(s * 42, -56, s * 22, -50); c.closePath();
        fillOut(c, '#e8dcc0', 2.5);
      });
    }
    if (kind === 'shop') { Art.coin(c, 0, -50, 1.1, t); }
    if (kind === 'deal') {
      glow(c, 0, -48, 22, '#ff2040', 0.45 + Math.sin(t * 3) * 0.15);
      Art.heart(c, 0, -48, 18, 2);
      c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.moveTo(-1, -56); c.lineTo(2, -49); c.lineTo(-2, -45); c.stroke();
    }
    if (kind === 'challenge') {
      c.save(); c.translate(0, -52);
      for (const s of [-1, 1]) { c.save(); c.rotate(s * 0.7); Art.boneShape(c, 0, 0, 0.7); c.restore(); }
      c.restore(); Art.skull(c, 0, -52, 0.45);
    }
    if (kind === 'treasure') {
      c.save(); c.translate(0, -50); c.rotate(Math.PI / 4); c.fillStyle = '#5ad0ff'; c.fillRect(-6, -6, 12, 12); c.lineWidth = 2; c.strokeStyle = OUT; c.strokeRect(-6, -6, 12, 12); c.restore();
      glow(c, 0, -50, 18, '#5ad0ff', 0.4 + Math.sin(t * 4) * 0.2);
    }
    c.restore();
  };

  // ---------- свечи по углам комнаты (динамический свет) ----------
  Art.candle = function (c, x, y, t, seed) {
    shadow(c, x, y + 10, 8, 3);
    c.fillStyle = '#efe3c8'; rr(c, x - 5, y - 10, 10, 20, 3); c.fill(); c.lineWidth = 2; c.strokeStyle = OUT; c.stroke();
    c.fillStyle = '#d9cbaa'; c.fillRect(x - 4, y - 4, 3, 10);
    const f = Math.sin(t * 13 + seed) * 1.5;
    c.beginPath(); c.moveTo(x, y - 24 + f); c.quadraticCurveTo(x + 5, y - 15, x, y - 11); c.quadraticCurveTo(x - 5, y - 15, x, y - 24 + f);
    c.fillStyle = '#ffd36b'; c.fill();
    c.beginPath(); c.moveTo(x, y - 19 + f * 0.5); c.quadraticCurveTo(x + 2, y - 14, x, y - 12); c.quadraticCurveTo(x - 2, y - 14, x, y - 19 + f * 0.5);
    c.fillStyle = '#fff6d0'; c.fill();
  };

  // ---------- люк на следующий этаж ----------
  Art.trapdoor = function (c, x, y, t) {
    glow(c, x, y, 70, '#ffb347', 0.25 + Math.sin(t * 3) * 0.08);
    c.fillStyle = '#5a3a2a'; rr(c, x - 34, y - 26, 68, 52, 8); c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
    const g = c.createRadialGradient(x, y, 2, x, y, 30); g.addColorStop(0, '#000'); g.addColorStop(1, '#1d1218');
    c.fillStyle = g; rr(c, x - 26, y - 18, 52, 36, 5); c.fill();
    c.strokeStyle = '#7a5538'; c.lineWidth = 4;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x - 14, y - 10 + i * 10); c.lineTo(x + 14, y - 10 + i * 10); c.stroke(); }
    c.beginPath(); c.moveTo(x - 14, y - 18); c.lineTo(x - 14, y + 18); c.moveTo(x + 14, y - 18); c.lineTo(x + 14, y + 18); c.stroke();
    // стрелка-подсказка
    const b = Math.sin(t * 5) * 4;
    c.fillStyle = '#ffd36b'; c.beginPath(); c.moveTo(x, y - 34 + b); c.lineTo(x - 9, y - 48 + b); c.lineTo(x + 9, y - 48 + b); c.closePath();
    c.fill(); c.lineWidth = 2; c.strokeStyle = OUT; c.stroke();
  };

  // ================= ИГРОКИ =================
  // p: {x,y,a(угол прицела),sl(слот),dn(лежит),rv(прогресс воскрешения),iv(неуязв),rl(перекат),mv(движется),nm(имя),fm(спутники)}
  Art.player = function (c, p, t, showName) {
    const col = G.PCOL[p.sl] || G.PCOL[0];
    const x = p.x, y = p.y;
    if (p.dn) { Art.grave(c, x, y, col, t, p.rv || 0); if (showName) Art.nameTag(c, x, y - 44, p.nm, col); return; }
    shadow(c, x, y + 16, 15, 5);
    const tt = t + p.sl * 1.37;
    const bob = p.mv ? Math.abs(Math.sin(tt * 13)) * 4 : Math.sin(tt * 2.5) * 1.2;
    const face = Math.cos(p.a) < 0 ? -1 : 1;
    const aimUp = Math.sin(p.a) < -0.35;
    c.save();
    if (p.iv && Math.floor(t * 16) % 2 === 0) c.globalAlpha = 0.4;
    if (aimUp && !p.rl) Art.orb(c, x, y - bob, p.a, col, t);
    c.translate(x, y - bob);
    if (p.rl) { c.translate(0, 2); c.rotate(t * 22 * face); c.translate(0, -2); }
    c.scale(face, 1);
    const sq = p.mv ? 1 + Math.sin(tt * 26) * 0.04 : 1 + Math.sin(tt * 2.5) * 0.02;
    c.scale(1 / sq, sq);
    if (p.cl === 2) c.scale(1.14, 1.04);
    else if (p.cl === 1) c.scale(0.94, 0.96);
    c.lineJoin = 'round';
    // ножки
    const st = p.mv ? Math.sin(tt * 13) : 0;
    c.fillStyle = '#2a1d30';
    ell(c, -7 + st * 3, 16, 5, 3.5); c.fill(); ell(c, 7 - st * 3, 16, 5, 3.5); c.fill();
    // плащ
    const cloak = () => { c.beginPath(); c.moveTo(-11, -4); c.quadraticCurveTo(-19, 9, -16, 16); c.quadraticCurveTo(0, 20, 16, 16); c.quadraticCurveTo(19, 9, 11, -4); c.closePath(); };
    cloak(); c.fillStyle = col.main; c.fill();
    c.save(); cloak(); c.clip(); c.fillStyle = col.dark; c.fillRect(-22, 9, 44, 14);
    c.fillStyle = 'rgba(255,255,255,0.15)'; c.fillRect(-9, -4, 4, 18); c.restore();
    cloak(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
    // застёжка
    circ(c, 0, -1, 3); fillOut(c, '#ffd36b', 1.5);
    // рожки
    [[-1, -8], [1, 8]].forEach(([s, hx]) => {
      c.beginPath(); c.moveTo(hx - 4 * s, -21); c.quadraticCurveTo(hx - 3 * s, -35, hx + 5 * s, -37);
      c.quadraticCurveTo(hx + 1 * s, -30, hx + 4 * s, -23); c.closePath();
      fillOut(c, '#4b3652', 2.5);
      c.fillStyle = col.light; c.beginPath(); circ(c, hx + 4 * s, -35.5, 1.8); c.fill();
    });
    if (p.cl && Art.classBack) Art.classBack(c, p, col, t);
    // голова
    ell(c, 0, -13, 15.5, 14); fillOut(c, '#f4e9d6', 3);
    c.fillStyle = 'rgba(160,120,120,0.18)'; ell(c, 3, -7, 11, 6); c.fill();
    // глаза
    const lx = Math.cos(p.a) * face * 1.8, ly = Math.sin(p.a) * 1.8;
    const blink = (tt % 3.7) < 0.12;
    [[-4], [6]].forEach(([ex]) => {
      if (blink) { c.strokeStyle = OUT; c.lineWidth = 2.5; c.beginPath(); c.moveTo(ex - 3 + lx, -13 + ly); c.lineTo(ex + 3 + lx, -13 + ly); c.stroke(); }
      else {
        ell(c, ex + lx, -13 + ly, 3.4, 4.8); c.fillStyle = OUT; c.fill();
        circ(c, ex + lx - 1, -15 + ly, 1.4); c.fillStyle = '#fff'; c.fill();
      }
    });
    // румянец
    c.fillStyle = 'rgba(255,120,140,0.55)'; ell(c, -10, -7, 3, 1.8); c.fill(); ell(c, 12, -7, 3, 1.8); c.fill();
    if (p.cl && Art.classFront) Art.classFront(c, p, col, t);
    c.restore();
    if (!aimUp && !p.rl) {
      c.save(); if (p.iv && Math.floor(t * 16) % 2 === 0) c.globalAlpha = 0.4;
      Art.orb(c, x, y - bob, p.a, col, t); c.restore();
    }
    if (showName && p.nm) Art.nameTag(c, x, y - 50, p.nm, col);
  };

  Art.orb = function (c, x, y, a, col, t) {
    const ox = x + Math.cos(a) * 22, oy = y - 6 + Math.sin(a) * 18;
    const pr = 5.5 + Math.sin(t * 8) * 0.8;
    glow(c, ox, oy, 22, col.glow, 0.5);
    circ(c, ox, oy, pr); fillOut(c, col.light, 2);
    circ(c, ox - 1.5, oy - 1.5, pr * 0.4); c.fillStyle = '#fff'; c.fill();
  };

  Art.nameTag = function (c, x, y, name, col) {
    if (!name) return;
    c.font = 'bold 12px "Trebuchet MS", sans-serif'; c.textAlign = 'center';
    const w = c.measureText(name).width + 10;
    c.fillStyle = 'rgba(15,8,20,0.6)'; rr(c, x - w / 2, y - 10, w, 15, 6); c.fill();
    c.fillStyle = col.light; c.fillText(name, x, y + 1);
  };

  Art.grave = function (c, x, y, col, t, rv) {
    shadow(c, x, y + 14, 16, 5);
    c.beginPath(); c.moveTo(-13 + x, 14 + y); c.lineTo(-13 + x, -6 + y); c.arc(x, -6 + y, 13, Math.PI, 0); c.lineTo(13 + x, 14 + y); c.closePath();
    fillOut(c, '#8a8094', 3);
    c.fillStyle = 'rgba(255,255,255,0.15)'; c.fillRect(x - 9, y - 12, 4, 22);
    c.strokeStyle = OUT; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y - 12); c.lineTo(x, y + 6); c.moveTo(x - 6, y - 5); c.lineTo(x + 6, y - 5); c.stroke();
    c.fillStyle = col.main; c.fillRect(x - 14, y + 7, 28, 5); c.strokeRect(x - 14, y + 7, 28, 5);
    // призрак
    const gy = y - 34 + Math.sin(t * 3) * 4;
    c.save(); c.globalAlpha = 0.65;
    c.beginPath(); c.arc(x, gy, 10, Math.PI, 0); c.lineTo(x + 10, gy + 12);
    for (let i = 0; i < 4; i++) c.lineTo(x + 10 - (i + 0.5) * 5, gy + 12 + ((i % 2) ? 3 : -2) + Math.sin(t * 8 + i) * 1.5);
    c.lineTo(x - 10, gy + 12); c.closePath();
    c.fillStyle = '#e8f0ff'; c.fill(); c.lineWidth = 2; c.strokeStyle = col.main; c.stroke();
    c.fillStyle = OUT; ell(c, x - 3.5, gy - 1, 2, 3); c.fill(); ell(c, x + 3.5, gy - 1, 2, 3); c.fill();
    c.restore();
    if (rv > 0) {
      c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 6; circ(c, x, y, 26); c.stroke();
      c.strokeStyle = col.light; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 26, -Math.PI / 2, -Math.PI / 2 + rv * TAU); c.stroke();
    }
  };

  // Спутник-бесёнок
  Art.imp = function (c, x, y, t, col) {
    const b = Math.sin(t * 6) * 2;
    glow(c, x, y + b, 18, col ? col.glow : '#ff8a5a', 0.35);
    c.save(); c.translate(x, y + b);
    [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(s * 5, -2); c.quadraticCurveTo(s * 15, -10 - Math.sin(t * 25) * 4, s * 13, 2); c.closePath(); fillOut(c, '#3d2a45', 1.5); });
    circ(c, 0, 0, 7); fillOut(c, '#ff7a5a', 2);
    c.beginPath(); c.moveTo(-5, -4); c.lineTo(-6, -11); c.lineTo(-2, -6); c.moveTo(5, -4); c.lineTo(6, -11); c.lineTo(2, -6); c.fillStyle = '#4b3652'; c.fill();
    c.fillStyle = OUT; circ(c, -2.5, -1, 1.5); c.fill(); circ(c, 2.5, -1, 1.5); c.fill();
    c.restore();
  };

  // ================= ВРАГИ =================
  // e: {x,y,ty(тип),a(угол к цели),st(состояние),f(вспышка),hp(0..100),r}
  Art.enemy = function (c, e, t, floor) {
    const th = G.theme(floor || 1);
    c.save();
    c.lineJoin = 'round';
    if (e.f && Art.canFilter) c.filter = 'brightness(2.2) saturate(0.4)';
    switch (e.ty) {
      case 'slime': case 'spore': Art.slime(c, e, t, e.ty === 'spore' ? '#9bd04a' : th.slime, e.ty === 'spore' ? '#4f7a1a' : th.slimeD); break;
      case 'fly': Art.fly(c, e, t); break;
      case 'spitter': Art.spitter(c, e, t); break;
      case 'charger': Art.charger(c, e, t); break;
      case 'bloom': Art.bloom(c, e, t); break;
      case 'shepherd': Art.shepherd(c, e, t); break;
    }
    c.restore();
  };

  Art.slime = function (c, e, t, col, colD) {
    const r = e.r, hop = e.st === 'h';
    const sq = hop ? 0.85 : 1 + Math.sin(t * 6 + e.id) * 0.06;
    const rx = r * (hop ? 0.9 : 1 / sq) * 1.05, ry = r * sq;
    const lift = hop ? 7 : 0;
    shadow(c, e.x, e.y + r * 0.55, r * 1.0, r * 0.35);
    c.translate(e.x, e.y + r * 0.45 - lift);
    const body = () => {
      c.beginPath(); c.moveTo(-rx, 0); c.bezierCurveTo(-rx, -ry * 1.75, rx, -ry * 1.75, rx, 0);
      c.quadraticCurveTo(rx * 0.5, 5, 0, 2); c.quadraticCurveTo(-rx * 0.5, 5, -rx, 0); c.closePath();
    };
    body(); c.fillStyle = col; c.fill();
    c.save(); body(); c.clip(); c.fillStyle = colD; ell(c, rx * 0.3, 2, rx, ry * 0.5); c.fill(); c.restore();
    body(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.45)'; ell(c, -rx * 0.38, -ry * 0.95, rx * 0.2, ry * 0.12, -0.5); c.fill();
    const lx = Math.cos(e.a), ly = Math.sin(e.a);
    const er = Math.max(3, r * 0.26);
    eye(c, -r * 0.32, -ry * 0.62, er, lx, ly); eye(c, r * 0.32, -ry * 0.62, er, lx, ly);
    c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.arc(0, -ry * 0.3, r * 0.18, 0.2, Math.PI - 0.2); c.stroke();
  };

  Art.fly = function (c, e, t) {
    const b = Math.sin(t * 5 + e.id) * 3, fl = Math.sin(t * 32 + e.id);
    shadow(c, e.x, e.y + 20, 8, 3, 0.25);
    c.translate(e.x, e.y - 6 + b);
    [-1, 1].forEach((s) => {
      c.save(); c.scale(s, 1);
      c.beginPath(); c.moveTo(6, -2); c.quadraticCurveTo(16, -18 - fl * 6, 27, -8 - fl * 8);
      c.quadraticCurveTo(22, -3, 23, 3); c.quadraticCurveTo(17, -1, 14, 4); c.quadraticCurveTo(11, 0, 6, 4); c.closePath();
      fillOut(c, '#3d2a45', 2.5); c.restore();
    });
    circ(c, 0, 0, 11); fillOut(c, '#f2e6d6', 3);
    c.strokeStyle = 'rgba(200,40,60,0.6)'; c.lineWidth = 1.2;
    for (let i = 0; i < 5; i++) { const a = i * 1.3 + e.id; c.beginPath(); c.moveTo(Math.cos(a) * 10, Math.sin(a) * 10); c.lineTo(Math.cos(a + 0.3) * 6, Math.sin(a + 0.3) * 6); c.stroke(); }
    const lx = Math.cos(e.a) * 4, ly = Math.sin(e.a) * 4;
    circ(c, lx, ly, 5.5); c.fillStyle = '#c43a3a'; c.fill();
    circ(c, lx, ly, 2.8); c.fillStyle = OUT; c.fill();
    circ(c, lx - 2, ly - 2, 1.3); c.fillStyle = '#fff'; c.fill();
  };

  Art.spitter = function (c, e, t) {
    const w = e.st === 'w';
    const pulse = w ? 1 + Math.sin(t * 40) * 0.05 : 1 + Math.sin(t * 3 + e.id) * 0.03;
    shadow(c, e.x, e.y + 14, 18, 6);
    c.translate(e.x, e.y);
    c.scale(pulse, 1 / pulse);
    ell(c, 0, 0, 19, 15); fillOut(c, '#6f8f3c', 3);
    c.fillStyle = '#56722c'; circ(c, -9, -5, 3); c.fill(); circ(c, 11, -1, 2.5); c.fill(); circ(c, 4, -9, 2); c.fill();
    c.fillStyle = '#b8cc78'; ell(c, 0, 6, 11, 7); c.fill();
    const lx = Math.cos(e.a), ly = Math.sin(e.a);
    eye(c, -8, -15, 5.5, lx, ly); eye(c, 8, -15, 5.5, lx, ly);
    if (w || e.st === 's') {
      ell(c, 0, 3, 9, 6); fillOut(c, '#4a0f1f', 2.5);
      c.fillStyle = '#e05a6a'; ell(c, 0, 6, 5, 2.5); c.fill();
    } else {
      c.strokeStyle = OUT; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-8, 3); c.quadraticCurveTo(0, 7, 8, 3); c.stroke();
    }
  };

  Art.charger = function (c, e, t) {
    const face = Math.cos(e.a) < 0 ? -1 : 1;
    const ch = e.st === 'c', wu = e.st === 'w', stun = e.st === 'z';
    shadow(c, e.x, e.y + 14, 22, 6);
    c.translate(e.x + (wu ? Math.sin(t * 60) * 2 : 0), e.y);
    if (ch) {
      c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 3;
      for (let i = 0; i < 3; i++) { const yy = -8 + i * 8; c.beginPath(); c.moveTo(-face * (26 + i * 4), yy); c.lineTo(-face * (44 + i * 6), yy); c.stroke(); }
    }
    c.scale(face, 1);
    const lg = ch ? Math.sin(t * 40) * 3 : Math.sin(t * 8) * 1.5;
    c.fillStyle = '#3a1520';
    [-12, -5, 6, 12].forEach((lx, i) => { c.fillRect(lx - 2.5, 6 + (i % 2 ? lg : -lg), 5, 9); });
    // хребет
    c.beginPath(); c.moveTo(-18, -8); c.lineTo(-14, -20); c.lineTo(-9, -11); c.lineTo(-5, -22); c.lineTo(0, -12); c.lineTo(4, -20); c.lineTo(8, -10); c.closePath();
    fillOut(c, '#3a1520', 2);
    ell(c, -2, -1, 20, 13); fillOut(c, '#7a2e3a', 3);
    ell(c, 14, -3, 11, 10); fillOut(c, '#7a2e3a', 3);
    ell(c, 23, 0, 5.5, 4.5); fillOut(c, '#d77a80', 2);
    c.fillStyle = OUT; circ(c, 22, -1, 1); c.fill(); circ(c, 25, -1, 1); c.fill();
    // рог
    c.beginPath(); c.moveTo(13, -11); c.quadraticCurveTo(14, -26, 24, -28); c.quadraticCurveTo(19, -21, 19, -10); c.closePath();
    fillOut(c, '#efe3c8', 2);
    // глаз
    if (stun) { c.strokeStyle = '#ffd36b'; c.lineWidth = 2; c.beginPath(); c.arc(15, -6, 3, 0, 5); c.stroke(); }
    else {
      c.fillStyle = ch || wu ? '#ff4a4a' : '#ffd36b'; ell(c, 15, -6, 3, 2.4); c.fill();
      c.strokeStyle = OUT; c.lineWidth = 2.5; c.beginPath(); c.moveTo(10, -11); c.lineTo(19, -8); c.stroke();
    }
    if (stun) { c.scale(face, 1); for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; c.fillStyle = '#ffd36b'; circ(c, Math.cos(a) * 14, -28 + Math.sin(a) * 4, 2.5); c.fill(); } }
  };

  // Босс 1: Гнилоцвет
  Art.bloom = function (c, e, t) {
    const r = e.r, air = e.st === 'j' ? (e.h || 0) : 0;
    const atk = e.st === 'a' || e.st === 's';
    shadow(c, e.x, e.y + r * 0.6, r * (1.1 - air / 400), r * 0.35, 0.4);
    c.translate(e.x, e.y - air);
    const sway = Math.sin(t * 1.5) * 0.06;
    c.rotate(sway);
    // лозы
    c.strokeStyle = '#3c5a2a'; c.lineWidth = 6;
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * 0.15 + i * Math.PI * 0.175;
      c.beginPath(); c.moveTo(Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4);
      c.quadraticCurveTo(Math.cos(a) * r * 0.9 + Math.sin(t * 2 + i) * 8, Math.sin(a) * r * 0.8, Math.cos(a) * r * 1.15, Math.sin(a) * r * 0.75);
      c.stroke();
    }
    // лепестки
    const n = 7, fl = atk ? 0.18 : 0;
    for (let i = 0; i < n; i++) {
      c.save(); c.rotate((i / n) * TAU + t * 0.2);
      c.scale(1 + fl, 1 + fl);
      ell(c, 0, -r * 0.78, r * 0.3, r * 0.48); fillOut(c, i % 2 ? '#a8457f' : '#b9548f', 3);
      c.strokeStyle = 'rgba(60,10,40,0.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -r * 0.4); c.lineTo(0, -r * 1.15); c.stroke();
      c.fillStyle = '#5a7a1a'; circ(c, r * 0.08, -r * 0.95, 4); c.fill();
      c.restore();
    }
    // центр
    circ(c, 0, 0, r * 0.6); fillOut(c, '#e2be6e', 4);
    c.fillStyle = '#b88f3e'; [[-0.3, -0.35, 6], [0.35, -0.3, 4], [0.25, 0.35, 5], [-0.38, 0.2, 3]].forEach(([px, py, s]) => { circ(c, px * r, py * r, s); c.fill(); });
    const lx = Math.cos(e.a), ly = Math.sin(e.a);
    eye(c, 0, -r * 0.22, r * 0.17, lx, ly, '#8a1a3a');
    eye(c, -r * 0.3, -r * 0.08, r * 0.1, lx, ly, '#8a1a3a');
    eye(c, r * 0.3, -r * 0.08, r * 0.1, lx, ly, '#8a1a3a');
    // рот
    const mo = atk ? 0.6 + Math.sin(t * 20) * 0.1 : 0.25;
    ell(c, 0, r * 0.25, r * 0.3, r * 0.18 * mo + 3); fillOut(c, '#3a0712', 3);
    c.fillStyle = '#f3ead8';
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * r * 0.1 - 4, r * 0.25 - r * 0.18 * mo); c.lineTo(i * r * 0.1, r * 0.25 - r * 0.18 * mo + 7); c.lineTo(i * r * 0.1 + 4, r * 0.25 - r * 0.18 * mo); c.fill(); }
  };

  // Босс 2: Пастырь Свечей
  Art.shepherd = function (c, e, t) {
    const r = e.r;
    const fade = e.st === 't' ? 0.25 : 1;
    const fy = Math.sin(t * 2) * 6;
    const p2 = e.h < 0; // истинное пламя
    if (p2) glow(c, e.x, e.y - 10, r * (e.st === 'f' ? 4 + Math.sin(t * 30) : 2.6), '#7ab8ff', 0.55);
    shadow(c, e.x, e.y + r * 0.8, r * 0.7, r * 0.22, 0.4 * fade);
    c.globalAlpha = fade;
    // кружащие свечи
    for (let i = 0; i < 5; i++) {
      const a = t * 1.2 + (i / 5) * TAU;
      const cx = e.x + Math.cos(a) * r * 1.3, cy = e.y + Math.sin(a) * r * 0.6 + fy;
      glow(c, cx, cy - 14, 26, '#ffb347', 0.35 * fade);
      Art.candle(c, cx, cy, t, i);
    }
    c.translate(e.x, e.y + fy - 10);
    // мантия
    const robe = () => {
      c.beginPath(); c.moveTo(-r * 0.35, -r * 0.6);
      c.quadraticCurveTo(-r * 0.75, r * 0.2, -r * 0.8, r * 0.85);
      for (let i = 0; i <= 8; i++) c.lineTo(-r * 0.8 + (i / 8) * r * 1.6, r * 0.85 + (i % 2 ? 8 : -2) + Math.sin(t * 4 + i) * 3);
      c.quadraticCurveTo(r * 0.75, r * 0.2, r * 0.35, -r * 0.6); c.closePath();
    };
    robe(); c.fillStyle = '#2a1a3a'; c.fill();
    c.save(); robe(); c.clip(); c.fillStyle = '#4a2a6a'; c.fillRect(-6, -r, 12, r * 2); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(r * 0.2, -r, r, r * 2); c.restore();
    robe(); c.lineWidth = 3.5; c.strokeStyle = OUT; c.stroke();
    // посох
    const sx = r * 0.62, sa = e.st === 'a' ? -0.3 : 0;
    c.save(); c.translate(sx, -r * 0.1); c.rotate(sa);
    c.strokeStyle = '#5a3a2a'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, r * 0.9); c.lineTo(0, -r * 0.9); c.quadraticCurveTo(0, -r * 1.15, -r * 0.2, -r * 1.1); c.stroke();
    c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
    glow(c, -r * 0.2, -r * 1.2, 40, '#ff7a3a', 0.6);
    Art.candle(c, -r * 0.2, -r * 1.02, t, 9);
    c.restore();
    // рукав
    ell(c, r * 0.45, -r * 0.05, r * 0.16, r * 0.28, -0.4); fillOut(c, '#3a2450', 3);
    // капюшон
    c.beginPath(); c.moveTo(-r * 0.42, -r * 0.35); c.quadraticCurveTo(-r * 0.5, -r * 1.0, 0, -r * 1.25); c.quadraticCurveTo(r * 0.5, -r * 1.0, r * 0.42, -r * 0.35);
    c.quadraticCurveTo(0, -r * 0.2, -r * 0.42, -r * 0.35); c.closePath(); fillOut(c, '#33204a', 3.5);
    ell(c, 0, -r * 0.62, r * 0.28, r * 0.3); c.fillStyle = '#05020a'; c.fill();
    const lx = Math.cos(e.a) * 4, ly = Math.sin(e.a) * 3;
    const ec = p2 ? '#6ac8ff' : '#ff3a3a';
    glow(c, -r * 0.11 + lx, -r * 0.64 + ly, 18, ec, 0.8);
    glow(c, r * 0.11 + lx, -r * 0.64 + ly, 18, ec, 0.8);
    c.fillStyle = p2 ? '#d8f0ff' : '#ff6a5a'; ell(c, -r * 0.11 + lx, -r * 0.64 + ly, 4, 2.5); c.fill(); ell(c, r * 0.11 + lx, -r * 0.64 + ly, 4, 2.5); c.fill();
    // рожки на капюшоне
    [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(s * r * 0.25, -r * 1.05); c.quadraticCurveTo(s * r * 0.55, -r * 1.3, s * r * 0.5, -r * 1.55); c.quadraticCurveTo(s * r * 0.4, -r * 1.25, s * r * 0.1, -r * 1.15); c.closePath(); fillOut(c, '#e8dcc0', 2.5); });
  };

  // ================= СНАРЯДЫ =================
  // b: {x,y,r,c(цвет-индекс)}
  const BCOL = [null, null, null, null,
    { body: '#e0304a', core: '#ffb0b8', glow: '#ff3050' },
    { body: '#9b4ad8', core: '#e8c8ff', glow: '#b060ff' },
    { body: '#8ac43a', core: '#e0ffb0', glow: '#a0ff50' },
    { body: '#ff8a3a', core: '#fff0c0', glow: '#ffa040' }];
  Art.bullet = function (c, b) {
    let body, core, gl;
    if (b.c < 4) { const col = G.PCOL[b.c]; body = col.light; core = '#fff'; gl = col.glow; }
    else { const k = BCOL[b.c] || BCOL[4]; body = k.body; core = k.core; gl = k.glow; }
    glow(c, b.x, b.y, b.r * 3.2, gl, 0.55);
    shadow(c, b.x, b.y + 14, b.r * 0.8, b.r * 0.3, 0.2);
    circ(c, b.x, b.y, b.r); fillOut(c, body, 2);
    circ(c, b.x - b.r * 0.25, b.y - b.r * 0.25, b.r * 0.45); c.fillStyle = core; c.fill();
  };

  // ================= ПОДБИРАЕМОЕ =================
  Art.pickup = function (c, k, t) {
    const b = Math.sin(t * 4 + k.id) * 3;
    shadow(c, k.x, k.y + 12, 10, 3.5, 0.3);
    if (k.ty === 'heart' || k.ty === 'half') {
      glow(c, k.x, k.y - 4 + b, 24, '#ff3050', 0.3);
      Art.heart(c, k.x, k.y - 4 + b, 24, k.ty === 'heart' ? 2 : 1);
    } else if (k.ty === 'bone') {
      glow(c, k.x, k.y - 4 + b, 20, '#fff0c0', 0.25);
      c.save(); c.translate(k.x, k.y - 4 + b); c.rotate(-0.4 + Math.sin(t * 2 + k.id) * 0.2); Art.boneShape(c, 0, 0, 0.75); c.restore();
    }
  };

  // fill: 0 пусто, 1 половина, 2 полное
  Art.heart = function (c, x, y, s, fill) {
    heartPath(c, x, y, s); c.fillStyle = '#2a1420'; c.fill();
    if (fill > 0) {
      c.save(); heartPath(c, x, y, s); c.clip();
      c.fillStyle = '#e8304a'; c.fillRect(x - s, y - s, fill === 2 ? s * 2 : s, s * 2);
      c.fillStyle = 'rgba(255,255,255,0.45)'; ell(c, x - s * 0.24, y - s * 0.2, s * 0.1, s * 0.07, -0.6); c.fill();
      c.restore();
    }
    heartPath(c, x, y, s); c.lineWidth = Math.max(1.5, s * 0.09); c.strokeStyle = OUT; c.stroke();
  };

  // ================= ПЬЕДЕСТАЛ И ПРЕДМЕТЫ =================
  Art.pedestal = function (c, x, y, item, taken, t) {
    shadow(c, x, y + 20, 22, 7);
    c.fillStyle = '#7a6e86'; rr(c, x - 18, y - 4, 36, 24, 4); c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
    c.fillStyle = '#958aa2'; rr(c, x - 22, y - 10, 44, 9, 3); c.fill(); c.stroke();
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(x - 16, y + 10, 32, 6);
    if (!taken && item) {
      const b = Math.sin(t * 3) * 4;
      glow(c, x, y - 34 + b, 44, '#ffd36b', 0.4 + Math.sin(t * 2) * 0.1);
      Art.itemIcon(c, item, x, y - 34 + b, 1, t);
      for (let i = 0; i < 3; i++) {
        const a = t * 1.5 + i * 2.1, sx = x + Math.cos(a) * 26, sy = y - 34 + Math.sin(a * 1.3) * 18;
        c.fillStyle = '#fff6c0'; c.globalAlpha = 0.5 + Math.sin(t * 6 + i) * 0.4; Art.star(c, sx, sy, 3); c.globalAlpha = 1;
      }
    }
  };
  Art.star = function (c, x, y, s) {
    c.beginPath(); c.moveTo(x, y - s * 2); c.lineTo(x + s * 0.5, y - s * 0.5); c.lineTo(x + s * 2, y); c.lineTo(x + s * 0.5, y + s * 0.5);
    c.lineTo(x, y + s * 2); c.lineTo(x - s * 0.5, y + s * 0.5); c.lineTo(x - s * 2, y); c.lineTo(x - s * 0.5, y - s * 0.5); c.closePath(); c.fill();
  };

  Art.itemIcon = function (c, id, x, y, s, t) {
    c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = 'round'; c.lineCap = 'round';
    switch (id) {
      case 'triple':
        [-0.45, 0, 0.45].forEach((a, i) => { const px = Math.sin(a) * 12, py = -Math.cos(a) * 6 + (i === 1 ? -4 : 2); circ(c, px, py, 6); fillOut(c, '#9cc6ff', 2); circ(c, px - 2, py - 2, 2); c.fillStyle = '#fff'; c.fill(); });
        break;
      case 'tear':
        c.beginPath(); c.moveTo(0, -16); c.quadraticCurveTo(12, 2, 9, 8); c.arc(0, 6, 9.5, 0.2, Math.PI - 0.2); c.quadraticCurveTo(-12, 2, 0, -16); c.closePath();
        fillOut(c, '#d8203a', 2.5); c.fillStyle = 'rgba(255,255,255,0.5)'; ell(c, -3, 3, 2.5, 4, 0.3); c.fill();
        break;
      case 'boots':
        c.beginPath(); c.moveTo(-8, -12); c.lineTo(3, -12); c.lineTo(3, 2); c.lineTo(12, 5); c.quadraticCurveTo(14, 12, 8, 12); c.lineTo(-9, 12); c.closePath();
        fillOut(c, '#8a5a3a', 2.5); c.fillStyle = '#6a4028'; c.fillRect(-8, -12, 11, 4);
        c.beginPath(); c.moveTo(-8, -6); c.quadraticCurveTo(-20, -14, -18, -2); c.quadraticCurveTo(-14, -6, -8, -2); fillOut(c, '#f4f0ff', 2);
        break;
      case 'candle': {
        c.fillStyle = '#d83a3a'; rr(c, -6, -6, 12, 20, 3); c.fill(); c.lineWidth = 2.5; c.strokeStyle = OUT; c.stroke();
        const f = Math.sin((t || 0) * 14) * 1.5;
        glow(c, 0, -12, 18, '#ffa040', 0.6);
        c.beginPath(); c.moveTo(0, -20 + f); c.quadraticCurveTo(6, -10, 0, -7); c.quadraticCurveTo(-6, -10, 0, -20 + f); c.fillStyle = '#ffb030'; c.fill();
        c.fillStyle = '#ffd36b'; ell(c, -2, 3, 2, 5); c.fill();
        break;
      }
      case 'eye3':
        c.beginPath(); c.moveTo(0, -16); c.lineTo(15, 11); c.lineTo(-15, 11); c.closePath(); fillOut(c, '#f0c25a', 2.5);
        ell(c, 0, 3, 8, 5); fillOut(c, '#fbf6ec', 2); circ(c, 0, 3, 3); c.fillStyle = '#6a2ab8'; c.fill(); circ(c, 0, 3, 1.4); c.fillStyle = OUT; c.fill();
        break;
      case 'nail':
        c.save(); c.rotate(0.6);
        c.fillStyle = '#9a7a6a'; c.fillRect(-2.5, -12, 5, 24); c.lineWidth = 2; c.strokeStyle = OUT; c.strokeRect(-2.5, -12, 5, 24);
        c.beginPath(); c.moveTo(-2.5, 12); c.lineTo(0, 18); c.lineTo(2.5, 12); fillOut(c, '#9a7a6a', 2);
        c.fillStyle = '#7a5a4a'; rr(c, -7, -16, 14, 5, 2); c.fill(); c.stroke();
        c.fillStyle = '#b05030'; circ(c, 1, 0, 2); c.fill(); circ(c, -1, 6, 1.5); c.fill();
        c.restore();
        break;
      case 'jar':
        c.fillStyle = 'rgba(200,230,255,0.35)'; rr(c, -11, -10, 22, 24, 6); c.fill(); c.lineWidth = 2.5; c.strokeStyle = OUT; c.stroke();
        c.fillStyle = '#8a6a4a'; rr(c, -9, -15, 18, 6, 2); c.fill(); c.stroke();
        Art.heart(c, 0, 3, 16, 2);
        break;
      case 'ball':
        circ(c, 0, 0, 12); fillOut(c, '#46c46a', 2.5);
        c.strokeStyle = '#f2b632'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 8, 0.5, 2.6); c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.5)'; ell(c, -4, -5, 3, 2, -0.5); c.fill();
        break;
      case 'scope':
        c.save(); c.rotate(-0.5);
        c.fillStyle = '#c08d2c'; rr(c, -15, -5, 20, 10, 2); c.fill(); c.lineWidth = 2.5; c.strokeStyle = OUT; c.stroke();
        c.fillStyle = '#8a6020'; rr(c, 3, -7, 12, 14, 2); c.fill(); c.stroke();
        c.fillStyle = '#5ad0ff'; ell(c, 15, 0, 2.5, 6); c.fill(); c.stroke();
        c.restore();
        break;
      case 'imp': Art.imp(c, 0, 0, t || 0); break;
      case 'heavy':
        circ(c, 0, 2, 12); fillOut(c, '#5a5a6a', 3);
        c.fillStyle = '#3a3a48'; c.fillRect(-4, -14, 8, 6); c.strokeRect(-4, -14, 8, 6);
        c.fillStyle = 'rgba(255,255,255,0.3)'; ell(c, -4, -2, 4, 3); c.fill();
        break;
      case 'bloodpact':
        c.beginPath(); c.moveTo(-10, -12); c.lineTo(10, -12); c.lineTo(10, 12); c.lineTo(-10, 12); c.closePath(); fillOut(c, '#e8d8b0', 2.5);
        c.strokeStyle = '#7a5a3a'; c.lineWidth = 1.5; for (let i = -6; i <= 2; i += 4) { c.beginPath(); c.moveTo(-6, i); c.lineTo(6, i); c.stroke(); }
        c.fillStyle = '#c0182a'; circ(c, 3, 7, 3.5); c.fill();
        break;
      case 'mushroom':
        c.fillStyle = '#efe3c8'; rr(c, -4, -2, 8, 14, 3); c.fill(); c.lineWidth = 2.5; c.strokeStyle = OUT; c.stroke();
        c.beginPath(); c.arc(0, -2, 13, Math.PI, 0); c.closePath(); fillOut(c, '#d83a5a', 2.5);
        c.fillStyle = '#fff'; circ(c, -5, -7, 2.5); c.fill(); circ(c, 5, -6, 2); c.fill(); circ(c, 0, -11, 1.8); c.fill();
        break;
      default:
        circ(c, 0, 0, 10); fillOut(c, '#888', 2);
    }
    c.restore();
  };

  // ================= ДЕКАЛИ =================
  Art.splat = function (c, x, y, color, size) {
    c.save(); c.globalAlpha = 0.55; c.fillStyle = color;
    const n = 7;
    c.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU, rad = size * (0.6 + Math.random() * 0.5);
      const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad * 0.7;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.closePath(); c.fill();
    for (let i = 0; i < 6; i++) { const a = Math.random() * TAU, d = size * (0.9 + Math.random() * 1.2); circ(c, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, 1.5 + Math.random() * size * 0.15); c.fill(); }
    c.restore();
  };
})(window.G);
