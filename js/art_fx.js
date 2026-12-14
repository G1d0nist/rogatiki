'use strict';
// ===== Графика артефактов выстрелов: иконки, особые снаряды, статусы врагов =====
(function (G) {
  const Art = G.Art, OUT = G.OUT, TAU = Math.PI * 2;
  const { ell, circ, fillOut, glow, rr } = Art;

  const ICONS = {
    frost(c, t) {
      c.beginPath(); c.moveTo(0, -16); c.quadraticCurveTo(12, 2, 9, 8); c.arc(0, 6, 9.5, 0.2, Math.PI - 0.2); c.quadraticCurveTo(-12, 2, 0, -16); c.closePath();
      fillOut(c, '#8fd8ff', 2.5);
      c.strokeStyle = '#fff'; c.lineWidth = 1.8;
      for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; c.beginPath(); c.moveTo(Math.cos(a) * -6, 5 + Math.sin(a) * -6); c.lineTo(Math.cos(a) * 6, 5 + Math.sin(a) * 6); c.stroke(); }
    },
    poison(c, t) {
      c.beginPath(); c.moveTo(-9, -14); c.quadraticCurveTo(10, -12, 6, 4); c.quadraticCurveTo(3, 12, -1, 14); c.quadraticCurveTo(0, 0, -9, -14); c.closePath();
      fillOut(c, '#f4ecd8', 2.5);
      const d = ((t || 0) * 1.5) % 1;
      c.fillStyle = '#7ad04a'; c.beginPath(); c.arc(-1, 15 + d * 6, 3.2, 0, TAU); c.fill();
      c.fillStyle = 'rgba(122,208,74,0.6)'; ell(c, 1, 0, 3, 6, 0.3); c.fill();
    },
    boom(c, t) {
      c.beginPath(); c.moveTo(-14, 10); c.quadraticCurveTo(-12, -10, 8, -12); c.lineTo(10, -6); c.quadraticCurveTo(-4, -4, -6, 12); c.closePath();
      fillOut(c, '#c9a06a', 2.5);
      c.fillStyle = '#3a2a20'; c.fillRect(-10, -2, 8, 4);
      glow(c, 11, -11, 14, '#ffb040', 0.8);
      c.fillStyle = '#ffe080'; Art.star(c, 11, -11, 2.5 + Math.sin((t || 0) * 20));
    },
    chain(c, t) {
      c.beginPath(); c.moveTo(-14, 12); c.quadraticCurveTo(-14, -10, 6, -14); c.lineTo(8, -8); c.quadraticCurveTo(-6, -4, -7, 12); c.closePath();
      fillOut(c, '#e8dcc0', 2.5);
      glow(c, 6, 2, 16, '#ffe060', 0.6);
      c.beginPath(); c.moveTo(8, -6); c.lineTo(1, 4); c.lineTo(7, 4); c.lineTo(2, 15); c.lineTo(14, 1); c.lineTo(8, 1); c.lineTo(13, -6); c.closePath();
      fillOut(c, '#ffe060', 2);
    },
    mirror(c) {
      circ(c, 0, 0, 14); fillOut(c, '#b8c8d8', 2.5);
      c.fillStyle = 'rgba(255,255,255,0.5)'; ell(c, -5, -6, 4, 2.5, -0.6); c.fill();
      Art.skull(c, 0, 2, 0.6);
    },
    snake(c, t) {
      c.strokeStyle = OUT; c.lineWidth = 7; c.lineCap = 'round';
      const path = () => { c.beginPath(); c.moveTo(-14, 6); c.bezierCurveTo(-6, -14, 0, 16, 8, -4); c.stroke(); };
      path(); c.strokeStyle = '#d83a5a'; c.lineWidth = 4; path();
      c.strokeStyle = '#d83a5a'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(8, -4); c.lineTo(14, -10); c.moveTo(8, -4); c.lineTo(15, -2); c.stroke();
    },
    boomer(c) {
      c.save(); c.rotate(-0.3);
      c.strokeStyle = OUT; c.lineWidth = 9; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-13, 8); c.lineTo(0, -8); c.lineTo(13, 8); c.stroke();
      c.strokeStyle = '#efe6d2'; c.lineWidth = 5; c.stroke();
      [[-13, 8], [13, 8]].forEach(([x, y]) => { circ(c, x, y, 4.5); fillOut(c, '#efe6d2', 2); });
      c.restore();
    },
    crystal(c) {
      const shard = (x, y, h, w, col) => { c.beginPath(); c.moveTo(x, y - h); c.lineTo(x + w, y - h * 0.4); c.lineTo(x + w * 0.6, y); c.lineTo(x - w * 0.6, y); c.lineTo(x - w, y - h * 0.4); c.closePath(); fillOut(c, col, 2); };
      shard(-8, 12, 16, 5, '#a878e8'); shard(8, 12, 14, 5, '#b890f0'); shard(0, 12, 24, 6.5, '#c8a8ff');
      c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(-1, -6, 2, 10);
    },
    comet(c, t) {
      for (let i = 4; i > 0; i--) { c.fillStyle = `rgba(255,${120 + i * 20},60,${0.18 * (5 - i)})`; circ(c, -i * 4.5, i * 3.5, 9 - i); c.fill(); }
      glow(c, 4, -3, 18, '#ffa040', 0.7);
      circ(c, 4, -3, 8); fillOut(c, '#ffb050', 2.5);
      circ(c, 2, -5, 3); c.fillStyle = '#fff4c0'; c.fill();
    },
    veil(c, t) {
      c.save(); c.globalAlpha = 0.85;
      c.beginPath(); c.arc(0, -4, 12, Math.PI, 0); c.lineTo(12, 12);
      for (let i = 0; i < 4; i++) c.lineTo(12 - (i + 0.5) * 6, 12 + (i % 2 ? 4 : -2) + Math.sin((t || 0) * 6 + i) * 1.5);
      c.lineTo(-12, 12); c.closePath(); fillOut(c, '#e0e8ff', 2.5);
      c.fillStyle = OUT; ell(c, -4, -4, 2.2, 3.2); c.fill(); ell(c, 4, -4, 2.2, 3.2); c.fill();
      c.restore();
    },
    claw(c) {
      for (let i = -1; i <= 1; i++) {
        c.save(); c.rotate(i * 0.35); c.beginPath(); c.moveTo(-3, 2); c.quadraticCurveTo(-2, -12, 3, -17); c.quadraticCurveTo(3, -6, 3, 2); c.closePath();
        fillOut(c, '#ffd36b', 2); c.restore();
      }
      ell(c, 0, 8, 10, 7); fillOut(c, '#c08d2c', 2.5);
      c.fillStyle = '#ffe9a0'; Art.star(c, 9, -12, 2.5);
    },
    crown(c, t) {
      c.beginPath(); c.moveTo(-14, 10); c.lineTo(-14, -2); c.lineTo(-7, 4); c.lineTo(0, -6); c.lineTo(7, 4); c.lineTo(14, -2); c.lineTo(14, 10); c.closePath();
      fillOut(c, '#c08d2c', 2.5);
      c.fillStyle = '#e8304a'; circ(c, 0, 5, 2.5); c.fill();
      [-14, 0, 14].forEach((x, i) => {
        const y = i === 1 ? -6 : -2;
        c.fillStyle = '#efe3c8'; c.fillRect(x - 2, y - 7, 4, 7);
        c.fillStyle = '#ffb030'; ell(c, x, y - 10 + Math.sin((t || 0) * 12 + i) * 0.8, 2, 3.5); c.fill();
      });
    },
    echo(c) {
      c.save(); c.globalAlpha = 0.45; c.translate(5, -3);
      ell(c, 0, 0, 10, 10); fillOut(c, '#6a5a8a', 2); c.restore();
      ell(c, -3, 2, 10, 10); fillOut(c, '#f4e9d6', 2.5);
      c.fillStyle = OUT; ell(c, -6, 1, 1.6, 2.4); c.fill(); ell(c, 0, 1, 1.6, 2.4); c.fill();
      [[-9, -6], [3, -6]].forEach(([x, y]) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x - 1, y - 7); c.lineTo(x + 3, y - 2); c.closePath(); fillOut(c, '#4b3652', 1.5); });
    },
  };

  const baseIcon = Art.itemIcon;
  Art.itemIcon = function (c, id, x, y, s, t) {
    const f = ICONS[id];
    if (!f) return baseIcon(c, id, x, y, s, t);
    c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = 'round'; c.lineCap = 'round';
    f(c, t || 0);
    c.restore();
  };

  // ---------- особые снаряды ----------
  const baseBullet = Art.bullet;
  Art.bullet = function (c, b, t) {
    const fx = b.fx || 0;
    if (!fx) return baseBullet(c, b);
    c.save();
    if (fx & 32) c.globalAlpha = 0.6; // призрачные
    if (fx & 64) { // хвост кометы
      const sp = Math.hypot(b.vx || 0, b.vy || 0) || 1;
      for (let i = 3; i > 0; i--) {
        c.fillStyle = `rgba(255,160,60,${0.15 * (4 - i)})`;
        circ(c, b.x - (b.vx / sp) * i * b.r * 1.1, b.y - (b.vy / sp) * i * b.r * 1.1, b.r * (1 - i * 0.18)); c.fill();
      }
    }
    if (fx & 128) { // костяной бумеранг
      glow(c, b.x, b.y, b.r * 3, b.c < 4 ? G.PCOL[b.c].glow : '#fff0c0', 0.4);
      c.save(); c.translate(b.x, b.y); c.rotate((t || 0) * 18);
      c.strokeStyle = OUT; c.lineWidth = b.r * 0.9 + 2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-b.r * 1.3, b.r * 0.6); c.lineTo(0, -b.r * 0.6); c.lineTo(b.r * 1.3, b.r * 0.6); c.stroke();
      c.strokeStyle = '#efe6d2'; c.lineWidth = b.r * 0.9 - 1; c.stroke();
      c.restore();
    } else if (fx & 16) { // крит — золотой
      glow(c, b.x, b.y, b.r * 4, '#ffd36b', 0.7);
      circ(c, b.x, b.y, b.r); fillOut(c, '#ffd36b', 2);
      circ(c, b.x - b.r * 0.25, b.y - b.r * 0.25, b.r * 0.45); c.fillStyle = '#fff'; c.fill();
    } else baseBullet(c, b);
    if (fx & 1) { c.strokeStyle = '#c8f0ff'; c.lineWidth = 2; circ(c, b.x, b.y, b.r + 2.5); c.stroke(); c.fillStyle = '#fff'; Art.star(c, b.x + b.r * 0.6, b.y - b.r * 0.7, 1.6); }
    if (fx & 2) { c.strokeStyle = '#7ad04a'; c.lineWidth = 2.5; circ(c, b.x, b.y, b.r + 1.5); c.stroke(); c.fillStyle = '#7ad04a'; circ(c, b.x - 1, b.y + b.r + 3, 2); c.fill(); }
    if (fx & 4) { const f = 0.5 + Math.sin((t || 0) * 30 + b.x) * 0.5; c.fillStyle = `rgba(255,${120 + f * 80},40,0.9)`; circ(c, b.x, b.y, b.r * 0.45); c.fill(); }
    if (fx & 8) {
      c.strokeStyle = '#ffe060'; c.lineWidth = 1.5; c.beginPath();
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + (t || 0) * 10, rr2 = b.r + 3 + (i % 2) * 3; const px = b.x + Math.cos(a) * rr2, py = b.y + Math.sin(a) * rr2; i ? c.lineTo(px, py) : c.moveTo(px, py); }
      c.closePath(); c.stroke();
    }
    c.restore();
  };

  // ---------- статусы врагов ----------
  Art.status = function (c, e, t) {
    if (e.fx & 1) {
      c.save(); c.globalAlpha = 0.35; c.fillStyle = '#9cdcff'; ell(c, e.x, e.y - 2, e.r * 1.05, e.r * 0.95); c.fill(); c.restore();
      c.fillStyle = '#e8f8ff';
      for (let i = 0; i < 3; i++) { const a = i * 2.1 + e.id; Art.star(c, e.x + Math.cos(a) * e.r * 0.8, e.y - 4 + Math.sin(a) * e.r * 0.7, 2); }
    }
    if (e.fx & 2) {
      for (let i = 0; i < 3; i++) {
        const p = ((t * 1.2 + i / 3 + e.id * 0.13) % 1);
        c.fillStyle = `rgba(122,208,74,${0.9 * (1 - p)})`;
        circ(c, e.x + Math.sin(i * 2 + e.id) * e.r * 0.6, e.y - e.r * 0.3 - p * e.r * 1.4, 2.5 + p * 1.5); c.fill();
      }
    }
  };

  // ---------- молния ----------
  Art.zap = function (c, pts, k) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const [w, col] of [[6, `rgba(255,230,90,${0.35 * k})`], [2.5, `rgba(255,255,220,${k})`]]) {
      c.strokeStyle = col; c.lineWidth = w; c.beginPath();
      for (let i = 0; i < pts.length - 1; i++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
        c.moveTo(x1, y1);
        for (let s = 1; s < 6; s++) {
          const f = s / 6, nx = -(y2 - y1), ny = x2 - x1, n = Math.hypot(nx, ny) || 1;
          const j = (Math.random() - 0.5) * 22;
          c.lineTo(x1 + (x2 - x1) * f + (nx / n) * j, y1 + (y2 - y1) * f + (ny / n) * j);
        }
        c.lineTo(x2, y2);
      }
      c.stroke();
    }
    c.restore();
  };
})(window.G);
