'use strict';
// ===== Новые враги, чемпионы, монеты, торговец и алтарь =====
(function (G) {
  const Art = G.Art, OUT = G.OUT, TAU = Math.PI * 2;
  const { ell, circ, fillOut, glow, shadow, eye, rr } = Art;

  Art.shield = function (c, e, t) {
    const a = e.a, fx = Math.cos(a), fy = Math.sin(a);
    shadow(c, e.x, e.y + 15, 19, 6);
    const step = Math.sin(t * 9 + e.id) * 1.5;
    const drawShield = () => {
      c.save(); c.translate(e.x + fx * 17, e.y - 4 + fy * 12); c.rotate(a);
      ell(c, 0, 0, 7, 19); fillOut(c, '#d8ccb0', 3);
      c.strokeStyle = '#8a7a5a'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -15); c.lineTo(0, 15); c.stroke();
      Art.skull(c, 1, 0, 0.45);
      c.restore();
    };
    if (fy < -0.2) drawShield();
    c.save(); c.translate(e.x, e.y + step * 0.3);
    c.fillStyle = '#1e1a28'; ell(c, -7, 13, 5, 3.5); c.fill(); ell(c, 7, 13, 5, 3.5); c.fill();
    ell(c, 0, 0, 17, 15); fillOut(c, '#4a5a7a', 3);
    c.fillStyle = '#5e7096'; ell(c, -4, -5, 9, 6); c.fill();
    // шлем с гребнем
    c.beginPath(); c.moveTo(-12, -8); c.quadraticCurveTo(0, -24, 12, -8); c.closePath(); fillOut(c, '#7a869e', 2.5);
    c.fillStyle = '#c03a3a'; c.beginPath(); c.moveTo(-2, -20); c.quadraticCurveTo(2, -30, 8, -26); c.quadraticCurveTo(4, -22, 3, -17); c.closePath(); c.fill();
    const lx = fx * 2, ly = fy * 1.5;
    c.fillStyle = '#ffd36b'; ell(c, -5 + lx, -4 + ly, 2.2, 1.6); c.fill(); ell(c, 5 + lx, -4 + ly, 2.2, 1.6); c.fill();
    c.restore();
    if (fy >= -0.2) drawShield();
  };

  Art.mole = function (c, e, t) {
    const st = e.st;
    if (st === 'u' || st === 'i' || st === 'e') {
      const big = st === 'e' ? 1.25 : 1, sh = st === 'e' ? Math.sin(t * 50) * 2 : 0;
      c.save(); c.translate(e.x + sh, e.y + 6);
      ell(c, 0, 4, 20 * big, 7 * big); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fill();
      c.beginPath(); c.moveTo(-18 * big, 4); c.quadraticCurveTo(0, -16 * big, 18 * big, 4); c.closePath(); fillOut(c, '#5a3f2e', 2.5);
      c.fillStyle = '#7a5a40';
      for (let i = 0; i < 4; i++) { circ(c, -10 + i * 7, -2 - (i % 2) * 4, 2.2); c.fill(); }
      c.restore();
      return;
    }
    const k = st === 'b' ? Math.max(0.2, e.t / 0.4) : 1;
    c.save(); c.translate(e.x, e.y + 8);
    ell(c, 0, 4, 22, 8); c.fillStyle = '#1a0f0c'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#5a3f2e'; c.stroke();
    c.beginPath(); c.rect(-30, -60, 60, 64); c.clip();
    c.translate(0, (1 - k) * 30);
    ell(c, 0, -10, 15, 17); fillOut(c, '#6b4a3a', 3);
    c.fillStyle = '#8a6a52'; ell(c, 0, -4, 9, 9); c.fill();
    [-1, 1].forEach((s) => { c.save(); c.translate(s * 13, -4); c.rotate(s * 0.4); ell(c, 0, 0, 6, 4); fillOut(c, '#e8a0a0', 2); c.restore(); });
    ell(c, 0, -16, 5, 4); fillOut(c, '#f08aa0', 2);
    c.strokeStyle = OUT; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-8, -22); c.lineTo(-4, -21); c.moveTo(8, -22); c.lineTo(4, -21); c.stroke();
    c.restore();
  };

  Art.splitter = function (c, e, t) {
    const hop = e.st === 'h', r = e.r;
    const sq = hop ? 0.86 : 1 + Math.sin(t * 5 + e.id) * 0.05;
    shadow(c, e.x, e.y + r * 0.6, r * 1.15, r * 0.35);
    c.save(); c.translate(e.x, e.y + r * 0.45 - (hop ? 8 : 0)); c.scale(1 / sq, sq);
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(s * 2, 2); c.bezierCurveTo(s * 2, -r * 1.9, s * r * 1.15, -r * 1.6, s * r * 1.1, 0); c.quadraticCurveTo(s * r * 0.6, 4, s * 2, 2); c.closePath();
      fillOut(c, s < 0 ? '#c06aa8' : '#b05a98', 3);
    }
    c.strokeStyle = '#5a1f4a'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -r * 1.3); c.lineTo(3, -r * 0.9); c.lineTo(-2, -r * 0.5); c.lineTo(2, -2); c.stroke();
    const lx = Math.cos(e.a), ly = Math.sin(e.a);
    eye(c, -r * 0.5, -r * 0.8, 4, lx, ly); eye(c, r * 0.5, -r * 0.8, 4, lx, ly);
    c.fillStyle = 'rgba(255,255,255,0.4)'; ell(c, -r * 0.7, -r * 1.1, 3, 2, -0.5); c.fill(); ell(c, r * 0.3, -r * 1.2, 3, 2, -0.5); c.fill();
    c.restore();
  };

  Art.priest = function (c, e, t) {
    const cast = e.st === 'w';
    shadow(c, e.x, e.y + 15, 14, 5);
    if (cast) { glow(c, e.x, e.y, 60, '#c070ff', 0.4 + Math.sin(t * 20) * 0.15); c.strokeStyle = 'rgba(200,130,255,0.6)'; c.lineWidth = 2; circ(c, e.x, e.y + 12, 22 + Math.sin(t * 10) * 3); c.stroke(); }
    c.save(); c.translate(e.x, e.y + Math.sin(t * 3 + e.id) * 1.5);
    // посох
    const side = Math.cos(e.a) < 0 ? -1 : 1;
    c.strokeStyle = OUT; c.lineWidth = 4; c.beginPath(); c.moveTo(side * 15, 14); c.lineTo(side * 15, -26); c.stroke();
    c.strokeStyle = '#8a6a4a'; c.lineWidth = 2; c.stroke();
    glow(c, side * 15, -30, 16, '#ffb040', 0.6);
    c.fillStyle = '#ffb040'; ell(c, side * 15, -31 + Math.sin(t * 14) * 0.8, 3, 5); c.fill();
    // ряса
    c.beginPath(); c.moveTo(0, -24); c.quadraticCurveTo(14, -16, 13, 15); c.lineTo(-13, 15); c.quadraticCurveTo(-14, -16, 0, -24); c.closePath();
    fillOut(c, '#6a2438', 3);
    c.fillStyle = '#4a1828'; c.fillRect(-11, 8, 22, 6);
    // лицо в капюшоне
    ell(c, 0, -10, 7.5, 7); c.fillStyle = '#140810'; c.fill();
    c.fillStyle = cast ? '#e0a0ff' : '#ffd36b'; circ(c, -3, -10, 1.8); c.fill(); circ(c, 3, -10, 1.8); c.fill();
    // свечка на макушке
    c.fillStyle = '#efe3c8'; c.fillRect(-2.5, -34, 5, 9); c.strokeStyle = OUT; c.lineWidth = 1.5; c.strokeRect(-2.5, -34, 5, 9);
    c.fillStyle = '#ffd36b'; ell(c, 0, -38 + Math.sin(t * 13) * 0.8, 2, 3.5); c.fill();
    c.restore();
  };

  Art.turret = function (c, e, t) {
    const w = e.st === 'w';
    shadow(c, e.x, e.y + 16, 20, 6);
    c.save(); c.translate(e.x, e.y);
    c.fillStyle = '#5a5262'; rr(c, -17, 2, 34, 16, 4); c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
    c.fillStyle = '#6e6678'; rr(c, -20, -2, 40, 7, 3); c.fill(); c.stroke();
    const sh = w ? Math.sin(t * 50) * 1.5 : 0;
    c.translate(sh, -16);
    // череп с открывающейся челюстью
    const jaw = w ? 5 : 0;
    rr(c, -10, 4 + jaw, 20, 8, 3); fillOut(c, '#e8dcc0', 2.5);
    ell(c, 0, 0, 16, 14); fillOut(c, '#efe6d2', 3);
    const lx = Math.cos(e.a) * 2, ly = Math.sin(e.a) * 1.5;
    if (w) { glow(c, -6, -1, 12, '#ff3040', 0.8); glow(c, 6, -1, 12, '#ff3040', 0.8); }
    c.fillStyle = OUT; ell(c, -6 + lx, -1 + ly, 4.2, 5); c.fill(); ell(c, 6 + lx, -1 + ly, 4.2, 5); c.fill();
    c.fillStyle = w ? '#ff5060' : '#a03040'; circ(c, -6 + lx, -1 + ly, 1.8); c.fill(); circ(c, 6 + lx, -1 + ly, 1.8); c.fill();
    c.fillStyle = OUT; c.beginPath(); c.moveTo(0, 5); c.lineTo(-2.5, 9); c.lineTo(2.5, 9); c.closePath(); c.fill();
    c.restore();
  };


  // Блуждающий огонёк (3 этаж): холодное пламя с глазками; гаснет перед прыжком
  Art.wisp = function (c, e, t) {
    const out = e.st === 't', fade = out ? 0.25 : 1, b = Math.sin(t * 4 + e.id) * 3;
    c.globalAlpha = fade;
    glow(c, e.x, e.y + b, 34, '#7ad8ff', 0.55);
    c.translate(e.x, e.y + b);
    const cols = ['#3a8ad8', '#7ad8ff', '#e0f8ff'];
    cols.forEach((col, k) => {
      const s = 1 - k * 0.28;
      c.beginPath(); c.moveTo(-11 * s, 4);
      c.quadraticCurveTo(-13 * s, -10 * s, -4 * s, -16 * s + Math.sin(t * 14 + k) * 3);
      c.quadraticCurveTo(0, -26 * s + Math.sin(t * 11 + k) * 4, 4 * s, -16 * s);
      c.quadraticCurveTo(13 * s, -10 * s, 11 * s, 4);
      c.quadraticCurveTo(0, 14 * s, -11 * s, 4); c.closePath();
      c.fillStyle = col; c.fill();
    });
    const lx = Math.cos(e.a) * 2, ly = Math.sin(e.a) * 1.5;
    c.fillStyle = '#0a1a2a'; ell(c, -3.5 + lx, -3 + ly, 2, 2.8); c.fill(); ell(c, 3.5 + lx, -3 + ly, 2, 2.8); c.fill();
    c.globalAlpha = 1;
  };

  // Пороховой жук (3 этаж): бежит к цели, поджигает фитиль и взрывается
  Art.bomber = function (c, e, t) {
    const fuse = e.st === 'w', sh = fuse ? Math.sin(t * 60) * 1.5 : 0;
    const step = Math.sin(t * 16 + e.id) * 3;
    shadow(c, e.x, e.y + 13, 16, 5);
    c.save(); c.translate(e.x + sh, e.y);
    const fx = Math.cos(e.a) >= 0 ? 1 : -1;
    c.scale(fx, 1);
    c.strokeStyle = OUT; c.lineWidth = 2.5;
    for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 6, 6); c.lineTo(i * 7 + (i ? step : -step) * 0.6, 14); c.stroke(); }
    ell(c, 0, 0, 16, 12); fillOut(c, fuse ? (Math.sin(t * 30) > 0 ? '#c0503a' : '#5a3a2e') : '#5a3a2e', 3);
    c.fillStyle = 'rgba(255,255,255,0.12)'; ell(c, -4, -5, 8, 4); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-2, -11); c.lineTo(-2, 11); c.stroke();
    circ(c, 13, 1, 7); fillOut(c, '#3a2a24', 2.5);
    c.fillStyle = '#ffd36b'; circ(c, 15, -1, 2); c.fill();
    // фитиль
    c.strokeStyle = '#d8c8a0'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-6, -11); c.quadraticCurveTo(-10, -20, -4, -24); c.stroke();
    const spark = fuse ? 1.6 : 1;
    glow(c, -4, -25, 16 * spark, '#ffb040', 0.8);
    c.fillStyle = '#fff0a0'; circ(c, -4, -25, 2.5 * spark); c.fill();
    c.restore();
  };

  // Босс 2 этажа: Королева Роя
  Art.brood = function (c, e, t) {
    const r = e.r, dash = e.st === 'd', buzz = e.st === 'w';
    const fl = Math.sin(t * (buzz || dash ? 60 : 34));
    const b = Math.sin(t * 3) * 5;
    shadow(c, e.x, e.y + r * 0.95, r * 0.8, r * 0.25, 0.4);
    c.save(); c.translate(e.x + (buzz ? Math.sin(t * 70) * 2 : 0), e.y - 12 + b);
    // крылья
    [-1, 1].forEach((s) => {
      c.save(); c.scale(s, 1);
      for (let k = 0; k < 2; k++) {
        c.beginPath(); c.moveTo(r * 0.3, -r * 0.2 + k * 10);
        c.quadraticCurveTo(r * 1.0, -r * (0.95 - k * 0.3) - fl * 10, r * 1.45, -r * (0.35 - k * 0.3) - fl * 12);
        c.quadraticCurveTo(r * 1.1, r * 0.1 + k * 10, r * 0.35, r * 0.1 + k * 8); c.closePath();
        c.fillStyle = k ? 'rgba(170,220,200,0.45)' : 'rgba(200,240,220,0.55)'; c.fill();
        c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
      }
      c.restore();
    });
    // брюшко
    ell(c, 0, r * 0.45, r * 0.5, r * 0.6); fillOut(c, '#6a8a3a', 3.5);
    c.fillStyle = '#3a4a20'; for (let i = 0; i < 3; i++) { ell(c, 0, r * (0.25 + i * 0.22), r * (0.46 - i * 0.08), 5); c.fill(); }
    c.fillStyle = '#e8dcc0'; c.beginPath(); c.moveTo(-6, r * 1.0); c.lineTo(0, r * 1.25); c.lineTo(6, r * 1.0); c.fill();
    // грудь и голова
    circ(c, 0, -r * 0.15, r * 0.42); fillOut(c, '#4a6a2a', 3.5);
    circ(c, 0, -r * 0.6, r * 0.32); fillOut(c, '#5a7a30', 3);
    const lx = Math.cos(e.a) * 3, ly = Math.sin(e.a) * 2;
    [-1, 1].forEach((s) => { ell(c, s * r * 0.17 + lx, -r * 0.62 + ly, r * 0.13, r * 0.16); fillOut(c, '#c43a3a', 2); c.fillStyle = '#ff9a9a'; circ(c, s * r * 0.15 + lx - 2, -r * 0.67 + ly, 2.5); c.fill(); });
    // корона
    c.beginPath(); c.moveTo(-r * 0.26, -r * 0.82);
    for (let i = 0; i <= 4; i++) c.lineTo(-r * 0.26 + i * r * 0.13, -r * (i % 2 ? 0.9 : 1.12));
    c.lineTo(r * 0.26, -r * 0.82); c.closePath(); fillOut(c, '#ffd36b', 2.5);
    c.restore();
  };

  // диспетчер: новые типы + аура чемпиона
  const baseEnemy = Art.enemy;
  const NEW = { shield: 1, mole: 1, splitter: 1, priest: 1, turret: 1, wisp: 1, bomber: 1, brood: 1 };
  Art.enemy = function (c, e, t, floor) {
    const ch = e.ch && G.CHAMP[e.ch];
    if (ch && !(e.ty === 'mole' && e.st === 'u')) {
      glow(c, e.x, e.y, e.r * 2.6, ch.col, 0.45 + Math.sin(t * 6 + e.id) * 0.12);
    }
    if (!NEW[e.ty]) baseEnemy(c, e, t, floor);
    else {
      c.save(); c.lineJoin = 'round';
      if (e.f && Art.canFilter) c.filter = 'brightness(2.2) saturate(0.4)';
      Art[e.ty](c, e, t);
      c.restore();
    }
    if (ch && !(e.ty === 'mole' && e.st === 'u')) {
      c.save(); c.strokeStyle = ch.col; c.lineWidth = 2.5; c.setLineDash([6, 5]); c.lineDashOffset = -t * 30;
      ell(c, e.x, e.y + e.r * 0.7, e.r * 1.15, e.r * 0.42); c.stroke(); c.restore();
    }
  };

  // ускорение от жреца
  const baseStatus = Art.status;
  Art.status = function (c, e, t) {
    baseStatus(c, e, t);
    if (e.fx & 4) {
      c.strokeStyle = 'rgba(210,140,255,0.8)'; c.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const yy = e.y - e.r * 0.6 + i * e.r * 0.5, off = ((t * 3 + i * 0.3) % 1) * 10;
        c.beginPath(); c.moveTo(e.x - e.r - 4 - off, yy); c.lineTo(e.x - e.r - 14 - off, yy); c.stroke();
      }
    }
  };

  // монета
  Art.coin = function (c, x, y, s, t) {
    const sq = Math.abs(Math.cos((t || 0) * 3));
    c.save(); c.translate(x, y); c.scale(Math.max(0.15, sq), 1);
    circ(c, 0, 0, 8 * s); fillOut(c, '#f0c040', 2);
    circ(c, 0, 0, 5 * s); c.strokeStyle = '#b8862a'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = '#b8862a'; c.beginPath(); c.moveTo(-3 * s, 2 * s); c.lineTo(-2 * s, -4 * s); c.lineTo(0, 0); c.lineTo(2 * s, -4 * s); c.lineTo(3 * s, 2 * s); c.closePath(); c.fill();
    c.restore();
  };
  const basePickup = Art.pickup;
  Art.pickup = function (c, k, t) {
    if (k.ty !== 'coin') return basePickup(c, k, t);
    const b = Math.sin(t * 4 + k.id) * 3;
    shadow(c, k.x, k.y + 12, 8, 3, 0.3);
    glow(c, k.x, k.y - 4 + b, 18, '#ffd040', 0.3);
    Art.coin(c, k.x, k.y - 4 + b, 1, t + k.id);
  };

  // пьедестал с ценой (лавка — монеты, алтарь — сердца)
  const basePed = Art.pedestal;
  Art.pedestal = function (c, x, y, item, taken, t, pd) {
    if (pd && pd.kind === 'heart' && !taken) {
      basePed(c, x, y, null, taken, t);
      const b = Math.sin(t * 3) * 4;
      glow(c, x, y - 30 + b, 34, '#ff3050', 0.35);
      Art.heart(c, x, y - 30 + b, 30, 2);
    } else basePed(c, x, y, item, taken, t);
    if (pd && pd.price && !taken) {
      c.font = 'bold 15px "Trebuchet MS", sans-serif'; c.textAlign = 'center';
      if (pd.cur === 'hp') {
        c.fillStyle = 'rgba(20,6,10,0.8)'; rr(c, x - 26, y + 24, 52, 20, 8); c.fill();
        for (let i = 0; i < pd.price / 2; i++) {
          const hx = x - (pd.price / 2 - 1) * 9 + i * 18;
          Art.heart(c, hx, y + 34, 16, 2);
          c.strokeStyle = '#1a0610'; c.lineWidth = 2; c.beginPath(); c.moveTo(hx - 1, y + 28); c.lineTo(hx + 2, y + 33); c.lineTo(hx - 2, y + 36); c.stroke();
        }
      } else {
        c.fillStyle = 'rgba(20,12,6,0.8)'; rr(c, x - 24, y + 24, 48, 20, 8); c.fill();
        Art.coin(c, x - 11, y + 34, 0.8, 0);
        c.fillStyle = '#ffd36b'; c.fillText(pd.price, x + 6, y + 40);
      }
    }
  };

  // торговец-грибочек
  Art.merchant = function (c, x, y, t) {
    shadow(c, x, y + 18, 22, 6);
    const b = Math.sin(t * 2) * 1.5;
    c.save(); c.translate(x, y + b);
    ell(c, 0, 6, 15, 14); fillOut(c, '#e8dcc8', 3);
    c.fillStyle = '#5a3a5a'; rr(c, -15, 6, 30, 12, 5); c.fill(); c.lineWidth = 2.5; c.strokeStyle = OUT; c.stroke();
    c.beginPath(); c.moveTo(-28, -4); c.quadraticCurveTo(-26, -30, 0, -32); c.quadraticCurveTo(26, -30, 28, -4); c.quadraticCurveTo(0, 2, -28, -4); c.closePath();
    fillOut(c, '#c0403a', 3);
    c.fillStyle = '#f4e9d6'; circ(c, -12, -16, 4); c.fill(); circ(c, 8, -22, 3); c.fill(); circ(c, 16, -10, 3.5); c.fill();
    c.fillStyle = OUT; ell(c, -5, 4, 2, 3); c.fill(); ell(c, 5, 4, 2, 3); c.fill();
    c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.arc(0, 8, 4, 0.3, Math.PI - 0.3); c.stroke();
    c.restore();
    Art.coin(c, x + 24, y + 12, 0.9, t);
  };

  // алтарь сделки
  Art.altar = function (c, x, y, t) {
    glow(c, x, y - 10, 80, '#ff2040', 0.25 + Math.sin(t * 2) * 0.08);
    shadow(c, x, y + 16, 34, 8);
    c.fillStyle = '#3a2030'; rr(c, x - 30, y - 10, 60, 26, 5); c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
    c.fillStyle = '#5a2a3a'; rr(c, x - 34, y - 16, 68, 9, 3); c.fill(); c.stroke();
    c.fillStyle = '#8a1a2a'; ell(c, x, y + 2, 9, 5); c.fill();
    for (const s of [-1, 1]) {
      c.fillStyle = '#efe3c8'; c.fillRect(x + s * 24 - 3, y - 30, 6, 14);
      c.fillStyle = '#ff5040'; ell(c, x + s * 24, y - 34 + Math.sin(t * 12 + s) * 0.8, 2.5, 4.5); c.fill();
    }
  };
})(window.G);
