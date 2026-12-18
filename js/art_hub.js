'use strict';
// ===== Графика лагеря: фон, постройки, костёр, портал, последователи, клетки =====
(function (G) {
  const Art = G.Art, OUT = G.OUT, TAU = Math.PI * 2, T = G.T;
  const { ell, circ, fillOut, shadow, glow, rr } = Art;

  // ---------- фон лагеря ----------
  Art.buildHubBg = function (lv) {
    const W = G.RW * T, H = G.RH * T;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d'); c.lineJoin = 'round'; c.lineCap = 'round';
    const r = G.rng(777);
    // трава
    c.fillStyle = '#23332b'; c.fillRect(0, 0, W, H);
    const greens = ['#2a3d33', '#2f4438', '#26382f', '#33493b'];
    for (let i = 0; i < 520; i++) { c.fillStyle = greens[Math.floor(r() * greens.length)]; ell(c, r() * W, r() * H, 8 + r() * 22, 5 + r() * 12); c.fill(); }
    c.strokeStyle = '#3e5a46'; c.lineWidth = 1.5;
    for (let i = 0; i < 400; i++) { const x = r() * W, y = r() * H; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 5, y - 4 - r() * 5); c.stroke(); }
    // тропинки
    const cf = G.CAMPFIRE, pt = G.PORTAL;
    const path = (x1, y1, x2, y2) => {
      c.strokeStyle = '#3a3026'; c.lineWidth = 44; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      c.strokeStyle = '#4a3d30'; c.lineWidth = 32; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    };
    path(cf.x, cf.y, pt.x, pt.y);
    for (const U of G.UPGRADES) path(cf.x, cf.y, (U.tx + U.w / 2) * T, (U.ty + U.h / 2) * T);
    path(cf.x, cf.y, (G.MIRROR.tx + G.MIRROR.w / 2) * T, (G.MIRROR.ty + G.MIRROR.h / 2) * T);
    c.fillStyle = '#3a3026'; ell(c, cf.x, cf.y, 104, 78); c.fill();
    c.fillStyle = '#4a3d30'; ell(c, cf.x, cf.y, 94, 68); c.fill();
    c.fillStyle = 'rgba(0,0,0,0.15)';
    for (let i = 0; i < 60; i++) { circ(c, cf.x + (r() - 0.5) * 170, cf.y + (r() - 0.5) * 120, 1 + r() * 2); c.fill(); }
    // цветы и грибы
    const fl = ['#e8a0c0', '#f2d27a', '#a0c8f0', '#f4f0ff'];
    for (let i = 0; i < 70; i++) {
      const x = T + r() * (W - 2 * T), y = T + r() * (H - 2 * T);
      if (G.dist(x, y, cf.x, cf.y) < 110) continue;
      c.fillStyle = fl[Math.floor(r() * fl.length)];
      for (let k = 0; k < 4; k++) { circ(c, x + Math.cos(k * 1.57) * 2.5, y + Math.sin(k * 1.57) * 2.5, 2); c.fill(); }
      c.fillStyle = '#ffe08a'; circ(c, x, y, 1.4); c.fill();
    }
    for (let i = 0; i < 8; i++) {
      const x = T + 20 + r() * (W - 2 * T - 40), y = T + 20 + r() * (H - 2 * T - 40);
      if (G.dist(x, y, cf.x, cf.y) < 120) continue;
      c.fillStyle = '#e8dcc0'; c.fillRect(x - 2, y - 4, 4, 7);
      c.beginPath(); c.arc(x, y - 4, 6, Math.PI, 0); c.closePath(); fillOut(c, '#c0405a', 2);
    }
    // лес по краю
    c.fillStyle = '#0a120e';
    c.fillRect(0, 0, W, T * 0.8); c.fillRect(0, H - T * 0.8, W, T * 0.8); c.fillRect(0, 0, T * 0.8, H); c.fillRect(W - T * 0.8, 0, T * 0.8, H);
    const tree = (x, y, s) => {
      shadow(c, x + 6, y + 10, s * 1.0, s * 0.6, 0.45);
      circ(c, x, y, s); fillOut(c, ['#1a2e22', '#1f3528', '#163024'][Math.floor(r() * 3)], 3);
      c.fillStyle = 'rgba(120,180,140,0.12)'; circ(c, x - s * 0.3, y - s * 0.3, s * 0.5); c.fill();
    };
    const edge = [];
    for (let x = 0; x <= W; x += 34) { edge.push([x, 6 + r() * 14]); edge.push([x + 10, H - 6 - r() * 14]); }
    for (let y = 30; y < H - 30; y += 34) { edge.push([6 + r() * 14, y]); edge.push([W - 6 - r() * 14, y]); }
    edge.sort((a, b) => a[1] - b[1]);
    for (const [x, y] of edge) {
      if (Math.abs(x - pt.x) < 60 && y < T) continue; // проход к порталу
      tree(x, y, 26 + r() * 12);
    }
    // каменная арка портала в лесу
    c.save(); c.translate(pt.x, 6);
    c.beginPath(); c.moveTo(-50, 46); c.lineTo(-50, 10); c.quadraticCurveTo(-50, -22, 0, -22); c.quadraticCurveTo(50, -22, 50, 10); c.lineTo(50, 46); c.lineTo(34, 46);
    c.lineTo(34, 12); c.quadraticCurveTo(34, -6, 0, -6); c.quadraticCurveTo(-34, -6, -34, 12); c.lineTo(-34, 46); c.closePath();
    fillOut(c, '#5d4d66', 3);
    c.restore();
    return cv;
  };

  // ---------- костёр ----------
  Art.campfire = function (c, x, y, t, blue) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      ell(c, x + Math.cos(a) * 26, y + 6 + Math.sin(a) * 15, 9, 7); fillOut(c, i % 2 ? '#6e6478' : '#7d7288', 2.5);
    }
    c.save(); c.translate(x, y + 6);
    [[-0.5], [0.5]].forEach(([a]) => { c.save(); c.rotate(a); c.fillStyle = '#5a3a2a'; rr(c, -22, -5, 44, 10, 4); c.fill(); c.lineWidth = 2.5; c.strokeStyle = OUT; c.stroke(); c.restore(); });
    c.restore();
    glow(c, x, y - 10, 110, blue ? '#5a9aff' : '#ff8a30', 0.45 + Math.sin(t * 11) * 0.05);
    // Испытание Пламени — костёр горит синим
    const cols = blue ? ['#2a5ad8', '#4a8aff', '#8ac8ff', '#e0f4ff'] : ['#ff5a20', '#ff8a30', '#ffc040', '#fff0a0'];
    cols.forEach((col, k) => {
      const s = 1 - k * 0.22;
      c.beginPath();
      c.moveTo(x - 18 * s, y + 4);
      for (let i = 0; i <= 4; i++) {
        const px = x - 18 * s + (i / 4) * 36 * s;
        const h = (i % 2 ? 46 : 28) * s + Math.sin(t * 12 + i * 1.7 + k) * 6 * s;
        c.quadraticCurveTo(px - 4 * s, y - h * 0.5, px, y - h);
      }
      c.lineTo(x + 18 * s, y + 4); c.closePath();
      c.fillStyle = col; c.fill();
    });
    // искры
    for (let i = 0; i < 4; i++) {
      const p = ((t * 0.7 + i * 0.25) % 1);
      c.fillStyle = `rgba(255,200,90,${1 - p})`;
      circ(c, x + Math.sin(t * 3 + i * 2) * 12, y - 30 - p * 60, 2); c.fill();
    }
  };

  // ---------- портал (ритуальный круг) ----------
  Art.portal = function (c, x, y, t, prog) {
    glow(c, x, y, 110, '#a050ff', 0.25 + prog * 0.5 + Math.sin(t * 3) * 0.05);
    c.save(); c.translate(x, y); c.scale(1, 0.55);
    c.strokeStyle = `rgba(190,120,255,${0.55 + prog * 0.45})`; c.lineWidth = 5;
    circ(c, 0, 0, 62); c.stroke();
    c.lineWidth = 2.5; circ(c, 0, 0, 48); c.stroke();
    c.rotate(t * 0.4);
    c.beginPath();
    for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i * 2 * TAU) / 5; const px = Math.cos(a) * 48, py = Math.sin(a) * 48; i ? c.lineTo(px, py) : c.moveTo(px, py); }
    c.stroke();
    for (let i = 0; i < 10; i++) {
      c.save(); c.rotate((i / 10) * TAU); c.translate(0, -55);
      c.beginPath(); c.moveTo(-3, -3); c.lineTo(3, 3); c.moveTo(0, -4); c.lineTo(0, 4); c.stroke();
      c.restore();
    }
    if (prog > 0) {
      c.rotate(-t * 0.4);
      c.fillStyle = `rgba(200,140,255,${prog * 0.5})`; circ(c, 0, 0, 62 * prog); c.fill();
    }
    c.restore();
    // столбы с черепами
    [-1, 1].forEach((s) => {
      const px = x + s * 78, py = y + 4;
      shadow(c, px, py + 4, 12, 5);
      c.fillStyle = '#5d4d66'; rr(c, px - 8, py - 44, 16, 48, 4); c.fill(); c.lineWidth = 2.5; c.strokeStyle = OUT; c.stroke();
      Art.skull(c, px, py - 52, 0.55);
      glow(c, px, py - 54, 26, '#c080ff', 0.4);
    });
  };

  // ---------- постройки ----------
  Art.building = function (c, U, lvl, t) {
    const cx = (U.tx + U.w / 2) * T, by = (U.ty + U.h) * T - 6, w = U.w * T;
    if (lvl <= 0) {
      // участок под стройку
      c.fillStyle = 'rgba(70,55,40,0.8)'; rr(c, cx - w / 2 + 8, by - U.h * T + 18, w - 16, U.h * T - 22, 8); c.fill();
      c.strokeStyle = '#8a6a4a'; c.lineWidth = 2; c.setLineDash([6, 5]);
      rr(c, cx - w / 2 + 8, by - U.h * T + 18, w - 16, U.h * T - 22, 8); c.stroke(); c.setLineDash([]);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
        const px = cx + sx * (w / 2 - 14), py = by - U.h * T / 2 + 8 + sy * (U.h * T / 2 - 18);
        c.fillStyle = '#7a5538'; c.fillRect(px - 3, py - 14, 6, 16); c.strokeStyle = OUT; c.lineWidth = 2; c.strokeRect(px - 3, py - 14, 6, 16);
      });
      // табличка
      c.fillStyle = '#7a5538'; c.fillRect(cx - 2, by - 40, 4, 26);
      c.fillStyle = '#b08a5a'; rr(c, cx - 16, by - 58, 32, 22, 3); c.fill(); c.lineWidth = 2; c.strokeStyle = OUT; c.stroke();
      c.fillStyle = OUT; c.font = 'bold 16px "Trebuchet MS"'; c.textAlign = 'center'; c.fillText('?', cx, by - 41);
    } else {
      shadow(c, cx, by, w * 0.45, 12, 0.45);
      Art['b_' + U.id](c, cx, by, lvl, t);
    }
    // уровни
    for (let i = 0; i < U.cost.length; i++) {
      const px = cx + (i - (U.cost.length - 1) / 2) * 13, py = by + 12;
      circ(c, px, py, 4.5); fillOut(c, i < lvl ? '#ffd36b' : '#2a1d30', 2);
    }
  };

  Art.b_heart = function (c, x, y, lvl, t) {
    c.fillStyle = '#6e6478'; rr(c, x - 40, y - 22, 80, 24, 6); c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
    c.fillStyle = '#857a90'; rr(c, x - 22, y - 46, 44, 28, 5); c.fill(); c.stroke();
    c.fillStyle = '#9b2a3a'; c.fillRect(x - 22, y - 34, 44, 6);
    const b = Math.sin(t * 2.5) * 4, s = 26 + lvl * 5;
    glow(c, x, y - 70 + b, 40 + lvl * 10, '#ff3050', 0.5);
    Art.heart(c, x, y - 70 + b, s, 2);
    for (let i = 0; i < lvl; i++) Art.candle(c, x - 34 + i * 34, y - 6, t, i);
  };

  Art.b_forge = function (c, x, y, lvl, t) {
    // дым
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.4 + i / 3) % 1;
      c.fillStyle = `rgba(120,110,130,${0.5 * (1 - p)})`; circ(c, x + 26 + Math.sin(t + i) * 6, y - 92 - p * 50, 7 + p * 10); c.fill();
    }
    c.fillStyle = '#4a3a3a'; c.fillRect(x + 18, y - 96, 16, 30); c.lineWidth = 3; c.strokeStyle = OUT; c.strokeRect(x + 18, y - 96, 16, 30);
    c.fillStyle = '#6a4a32'; rr(c, x - 40, y - 56, 80, 56, 4); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 2;
    for (let i = -24; i <= 24; i += 16) { c.beginPath(); c.moveTo(x + i, y - 54); c.lineTo(x + i, y - 2); c.stroke(); }
    c.beginPath(); c.moveTo(x - 50, y - 52); c.lineTo(x, y - 86); c.lineTo(x + 50, y - 52); c.closePath(); fillOut(c, '#7a2e3a', 3);
    // дверь с огнём
    c.fillStyle = '#1a0a08'; c.beginPath(); c.moveTo(x - 12, y); c.lineTo(x - 12, y - 24); c.quadraticCurveTo(x, y - 36, x + 12, y - 24); c.lineTo(x + 12, y); c.closePath(); c.fill();
    glow(c, x, y - 14, 40, '#ff7a30', 0.7 + Math.sin(t * 9) * 0.1);
    // наковальня
    c.fillStyle = '#4a4a58'; c.beginPath(); c.moveTo(x - 58, y - 18); c.lineTo(x - 30, y - 18); c.lineTo(x - 36, y - 10); c.lineTo(x - 36, y); c.lineTo(x - 52, y); c.lineTo(x - 52, y - 10); c.closePath(); fillOut(c, '#4a4a58', 2.5);
    if (lvl >= 2) [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(x + s * 14, y - 76); c.quadraticCurveTo(x + s * 30, y - 100, x + s * 20, y - 110); c.quadraticCurveTo(x + s * 18, y - 92, x + s * 6, y - 82); c.closePath(); fillOut(c, '#e8dcc0', 2); });
    if (lvl >= 3) { c.fillStyle = '#c0392b'; c.beginPath(); c.moveTo(x - 40, y - 54); c.lineTo(x - 28, y - 54); c.lineTo(x - 28, y - 28); c.lineTo(x - 34, y - 34); c.lineTo(x - 40, y - 28); c.closePath(); fillOut(c, '#c0392b', 2); }
  };

  Art.b_candle = function (c, x, y, lvl, t) {
    c.fillStyle = '#6e6478'; rr(c, x - 38, y - 26, 76, 28, 6); c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
    const hs = [70, 50, 90, 60];
    for (let i = 0; i <= lvl; i++) {
      const px = x + (i - lvl / 2) * 18, h = hs[i];
      c.fillStyle = '#efe3c8'; rr(c, px - 7, y - 20 - h, 14, h, 4); c.fill(); c.lineWidth = 2.5; c.strokeStyle = OUT; c.stroke();
      c.fillStyle = '#d9cbaa'; c.fillRect(px - 5, y - 20 - h + 8, 3, h - 12);
      c.fillStyle = '#efe3c8'; ell(c, px + 4, y - 20 - h + 14, 3, 6); c.fill();
      const f = Math.sin(t * 13 + i * 2) * 2;
      glow(c, px, y - 32 - h, 34, '#ffb347', 0.6);
      c.beginPath(); c.moveTo(px, y - 42 - h + f); c.quadraticCurveTo(px + 7, y - 30 - h, px, y - 22 - h); c.quadraticCurveTo(px - 7, y - 30 - h, px, y - 42 - h + f);
      c.fillStyle = '#ffd36b'; c.fill();
    }
  };

  Art.b_luck = function (c, x, y, lvl, t) {
    const segs = lvl + 1, sh = 26;
    for (let i = 0; i < segs; i++) {
      const sy = y - (i + 1) * sh;
      c.fillStyle = i % 2 ? '#8a5a3a' : '#7a4c30'; rr(c, x - 20, sy, 40, sh, 6); c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
      const gl = i === segs - 1 ? '#7aff9a' : '#ffd36b';
      glow(c, x - 8, sy + 10, 12, gl, 0.6); glow(c, x + 8, sy + 10, 12, gl, 0.6);
      c.fillStyle = gl; ell(c, x - 8, sy + 10, 4, 3); c.fill(); ell(c, x + 8, sy + 10, 4, 3); c.fill();
      c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 7, sy + 19); c.lineTo(x + 7, sy + 19); c.stroke();
    }
    const top = y - segs * sh;
    [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(x + s * 18, top + 6); c.quadraticCurveTo(x + s * 44, top - 10, x + s * 40, top + 16); c.quadraticCurveTo(x + s * 30, top + 10, x + s * 18, top + 16); c.closePath(); fillOut(c, '#c0392b', 2.5); });
    // висящие кости
    for (let i = 0; i < lvl; i++) {
      const s = i % 2 ? 1 : -1, sw = Math.sin(t * 2 + i) * 0.2;
      c.save(); c.translate(x + s * 24, top + 26 + i * 14); c.rotate(1.3 + sw);
      c.strokeStyle = '#3a2a20'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(-8, 0); c.stroke();
      Art.boneShape(c, 8, 0, 0.45); c.restore();
    }
  };

  Art.b_shrine = function (c, x, y, lvl, t) {
    glow(c, x, y - 50, 100, '#a050ff', 0.25 + lvl * 0.08);
    c.fillStyle = '#5d4d66'; rr(c, x - 70, y - 16, 140, 18, 4); c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
    c.fillStyle = '#6e5e78'; rr(c, x - 60, y - 28, 120, 14, 4); c.fill(); c.stroke();
    const np = 2 + (lvl >= 2 ? 2 : 0);
    for (let i = 0; i < np; i++) {
      const px = x - 50 + (i / (np - 1)) * 100;
      c.fillStyle = '#857a90'; c.fillRect(px - 6, y - 82, 12, 56); c.strokeRect(px - 6, y - 82, 12, 56);
    }
    c.beginPath(); c.moveTo(x - 70, y - 82); c.lineTo(x, y - 118); c.lineTo(x + 70, y - 82); c.closePath(); fillOut(c, '#4a2a6a', 3);
    // статуя рогатика
    c.save(); c.translate(x, y - 50);
    ell(c, 0, 0, 14, 13); fillOut(c, '#a89cb4', 3);
    [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(s * 6, -10); c.quadraticCurveTo(s * 8, -24, s * 15, -26); c.quadraticCurveTo(s * 10, -18, s * 12, -9); c.closePath(); fillOut(c, '#8a7e96', 2); });
    c.fillStyle = '#c080ff'; circ(c, -5, 0, 2.5); c.fill(); circ(c, 5, 0, 2.5); c.fill();
    c.restore();
    if (lvl >= 3) [-1, 1].forEach((s) => { c.fillStyle = '#c0392b'; c.beginPath(); c.moveTo(x + s * 60, y - 80); c.lineTo(x + s * 46, y - 80); c.lineTo(x + s * 46, y - 44); c.lineTo(x + s * 53, y - 50); c.lineTo(x + s * 60, y - 44); c.closePath(); fillOut(c, '#c0392b', 2); });
    for (let i = 0; i < lvl; i++) Art.candle(c, x - 30 + i * 30, y - 30, t, i + 5);
  };

  // ---------- последователь ----------
  Art.follower = function (c, f, t, showName) {
    const id = f.id || 0;
    const bob = f.mv ? Math.abs(Math.sin(t * 12 + id)) * 3 : Math.sin(t * 2 + id) * 0.8;
    shadow(c, f.x, f.y + 11, 10, 3.5);
    c.save(); c.translate(f.x, f.y - bob); c.lineJoin = 'round';
    const col = f.col;
    // уши
    if (f.kind === 'cat') [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(s * 3, -14); c.lineTo(s * 9, -22); c.lineTo(s * 11, -10); c.closePath(); fillOut(c, col, 2); });
    if (f.kind === 'bunny') [-1, 1].forEach((s) => { ell(c, s * 5, -20, 3.5, 10, s * 0.2); fillOut(c, col, 2); });
    if (f.kind === 'bear') [-1, 1].forEach((s) => { circ(c, s * 8, -13, 4.5); fillOut(c, col, 2); });
    if (f.kind === 'deer') { c.strokeStyle = '#7a5538'; c.lineWidth = 2.5; [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(s * 4, -12); c.lineTo(s * 9, -24); c.moveTo(s * 7, -19); c.lineTo(s * 13, -21); c.stroke(); }); }
    // ножки
    const st = f.mv ? Math.sin(t * 12 + id) * 2 : 0;
    c.fillStyle = '#2a1d30'; ell(c, -5 + st, 10, 3.5, 2.5); c.fill(); ell(c, 5 - st, 10, 3.5, 2.5); c.fill();
    // тело
    ell(c, 0, 0, 11.5, 11); fillOut(c, col, 2.5);
    c.fillStyle = 'rgba(255,255,255,0.3)'; ell(c, 0, 5, 6, 4); c.fill();
    if (f.kind === 'frog') [-1, 1].forEach((s) => { circ(c, s * 5, -10, 4.5); fillOut(c, col, 2); circ(c, s * 5, -10, 2); c.fillStyle = OUT; c.fill(); });
    else { c.fillStyle = OUT; ell(c, -4, -2, 1.8, 2.5); c.fill(); ell(c, 4, -2, 1.8, 2.5); c.fill(); }
    c.fillStyle = 'rgba(255,110,140,0.5)'; ell(c, -7, 2, 2.2, 1.3); c.fill(); ell(c, 7, 2, 2.2, 1.3); c.fill();
    // красный шарфик культиста
    c.strokeStyle = '#b0283a'; c.lineWidth = 3; c.beginPath(); c.arc(0, 1, 9, 0.5, Math.PI - 0.5); c.stroke();
    c.restore();
    if (showName && f.name) {
      c.globalAlpha = 0.75; Art.nameTag(c, f.x, f.y - 30, G.t(f.name), { light: '#efe0c0' }); c.globalAlpha = 1;
    }
  };

  // ---------- клетка с пленником ----------
  Art.cage = function (c, x, y, f, t, open) {
    shadow(c, x, y + 18, 30, 8);
    const shake = open ? 0 : Math.sin(t * 20) * (Math.sin(t * 1.3) > 0.6 ? 1.5 : 0);
    Art.follower(c, { ...f, x: x + shake, y: y + 4, id: 3, mv: open }, t, false);
    c.save(); c.translate(x, y);
    c.fillStyle = '#5a3a2a'; rr(c, -28, 14, 56, 9, 3); c.fill(); c.lineWidth = 2.5; c.strokeStyle = OUT; c.stroke();
    c.fillStyle = '#5a3a2a'; rr(c, -28, -30, 56, 9, 3); c.fill(); c.stroke();
    c.strokeStyle = '#3a2a20'; c.lineWidth = 3.5;
    for (let i = -2; i <= 2; i++) {
      if (open && Math.abs(i) < 2) continue;
      c.beginPath(); c.moveTo(i * 12, -22); c.lineTo(i * 12, 14); c.stroke();
    }
    c.restore();
    if (open) {
      const b = Math.sin(t * 6) * 3;
      c.fillStyle = '#fff6dc'; rr(c, x - 9, y - 62 + b, 18, 22, 6); c.fill(); c.lineWidth = 2; c.strokeStyle = OUT; c.stroke();
      c.fillStyle = '#c0392b'; c.font = 'bold 16px "Trebuchet MS"'; c.textAlign = 'center'; c.fillText('!', x, y - 45 + b);
    } else {
      c.fillStyle = 'rgba(255,246,220,0.8)'; c.font = 'bold 12px "Trebuchet MS"'; c.textAlign = 'center';
      if (Math.sin(t * 1.3) > 0.6) c.fillText(G.t('Спасите!'), x, y - 40);
    }
  };
})(window.G);
