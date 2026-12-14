'use strict';
// ===== Лагерь: библиотека, зеркало обликов, работы последователей, облики игроков =====
(function (G) {
  const Art = G.Art, OUT = G.OUT, TAU = Math.PI * 2, T = G.T;
  const { ell, circ, fillOut, glow, shadow, rr } = Art;

  Art.b_library = function (c, x, y, lvl, t) {
    c.fillStyle = '#5a4a5e'; rr(c, x - 42, y - 62, 84, 62, 4); c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
    // полки с книгами
    const cols = ['#c0403a', '#3a6ac0', '#4a9a5a', '#c09a3a', '#8a4ac0'];
    for (let row = 0; row < 2; row++) {
      const yy = y - 54 + row * 24;
      c.fillStyle = '#2a1d24'; c.fillRect(x - 36, yy, 72, 20);
      for (let i = 0; i < 9; i++) {
        if (row === 1 && i > 2 + lvl * 2) break;
        c.fillStyle = cols[(i + row * 3) % cols.length]; c.fillRect(x - 34 + i * 7.6, yy + 3 + (i % 3), 6, 17 - (i % 3));
      }
    }
    c.beginPath(); c.moveTo(x - 50, y - 58); c.lineTo(x, y - 92); c.lineTo(x + 50, y - 58); c.closePath(); fillOut(c, '#3a5a7a', 3);
    // круглое окно со светом
    glow(c, x, y - 74, 22, '#9ad8ff', 0.5 + lvl * 0.1);
    circ(c, x, y - 74, 7); fillOut(c, '#c8f0ff', 2);
    // парящая книга
    if (lvl >= 1) {
      const b = Math.sin(t * 2) * 4;
      c.save(); c.translate(x + 46, y - 70 + b); c.rotate(-0.2);
      glow(c, 0, 0, 22, '#c8a0ff', 0.5);
      c.beginPath(); c.moveTo(-12, -2); c.quadraticCurveTo(-6, -8, 0, -4); c.quadraticCurveTo(6, -8, 12, -2); c.lineTo(12, 6); c.quadraticCurveTo(6, 2, 0, 5); c.quadraticCurveTo(-6, 2, -12, 6); c.closePath();
      fillOut(c, '#f4ecd8', 2);
      c.restore();
    }
  };

  // зеркало обликов
  Art.mirrorObj = function (c, t, cl) {
    const M = G.MIRROR, x = (M.tx + M.w / 2) * T, y = (M.ty + M.h) * T - 8;
    shadow(c, x, y, 34, 9, 0.45);
    c.fillStyle = '#5a3a2a'; rr(c, x - 30, y - 12, 60, 12, 4); c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
    ell(c, x, y - 52, 26, 40); fillOut(c, '#8a6a3a', 3);
    ell(c, x, y - 52, 20, 33);
    const g = c.createLinearGradient(x - 20, y - 85, x + 20, y - 20);
    g.addColorStop(0, '#a8c8e8'); g.addColorStop(0.5, '#6a7aa8'); g.addColorStop(1, '#3a3a6a');
    c.fillStyle = g; c.fill(); c.lineWidth = 2; c.strokeStyle = OUT; c.stroke();
    c.save(); ell(c, x, y - 52, 20, 33); c.clip();
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.save(); c.translate(x - 6, y - 60); c.rotate(-0.6); c.fillRect(-3, -30, 6, 60); c.restore();
    // отражение — силуэт рогатика
    c.globalAlpha = 0.45 + Math.sin(t * 2) * 0.1;
    c.fillStyle = '#20183a'; ell(c, x, y - 46, 9, 8); c.fill(); ell(c, x, y - 32, 11, 10); c.fill();
    c.beginPath(); c.moveTo(x - 6, y - 52); c.lineTo(x - 9, y - 64); c.lineTo(x - 2, y - 54); c.moveTo(x + 6, y - 52); c.lineTo(x + 9, y - 64); c.lineTo(x + 2, y - 54); c.fill();
    c.restore();
    // рожки на раме
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 10, y - 88); c.quadraticCurveTo(x + s * 18, y - 106, x + s * 28, y - 104); c.quadraticCurveTo(x + s * 20, y - 98, x + s * 18, y - 86); c.closePath(); fillOut(c, '#e8dcc0', 2); }
    for (let i = 0; i < 3; i++) {
      const a = t * 1.2 + i * 2.1;
      c.fillStyle = '#c8e0ff'; c.globalAlpha = 0.5 + Math.sin(t * 5 + i) * 0.4; Art.star(c, x + Math.cos(a) * 34, y - 52 + Math.sin(a) * 44, 2.5); c.globalAlpha = 1;
    }
  };

  // значок работы над последователем
  const JCOL = { heart: '#ff4060', forge: '#ff8a3a', candle: '#ffd36b', luck: '#7aff9a', shrine: '#b070ff', library: '#7ac8ff' };
  Art.jobBadge = function (c, x, y, job) {
    const col = JCOL[job];
    if (!col) return;
    circ(c, x, y, 6); fillOut(c, col, 2);
    c.fillStyle = 'rgba(255,255,255,0.6)'; circ(c, x - 1.5, y - 1.5, 2); c.fill();
  };

  // облики: детали за головой (рога) и перед ней (шляпа, шарф)
  Art.classBack = function (c, p, col, t) {
    if (p.cl === 2) { // бараньи рога
      for (const s of [-1, 1]) {
        c.beginPath(); c.moveTo(s * 9, -22); c.bezierCurveTo(s * 30, -34, s * 32, -8, s * 18, -6);
        c.bezierCurveTo(s * 24, -14, s * 20, -22, s * 12, -16); c.closePath(); fillOut(c, '#c8b090', 2.5);
        c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1.5; c.beginPath(); c.arc(s * 20, -18, 5, 0, TAU); c.stroke();
      }
    }
  };
  Art.classFront = function (c, p, col, t) {
    if (p.cl === 1) { // развевающийся шарф
      const w = Math.sin(t * 12) * 3;
      c.beginPath(); c.moveTo(-12, -2); c.quadraticCurveTo(0, 3, 12, -2); c.lineTo(12, 2); c.quadraticCurveTo(0, 7, -12, 2); c.closePath();
      fillOut(c, '#ffb030', 2);
      c.beginPath(); c.moveTo(-10, 0); c.quadraticCurveTo(-20, 2 + w, -28, -2 + w); c.lineTo(-27, 4 + w); c.quadraticCurveTo(-18, 7 + w, -9, 4); c.closePath();
      fillOut(c, '#ffb030', 2);
    }
    if (p.cl === 3) { // остроконечная шляпа
      c.beginPath(); c.moveTo(-19, -22); c.quadraticCurveTo(0, -18, 19, -22); c.quadraticCurveTo(0, -28, -19, -22); c.closePath(); fillOut(c, '#3a2a5a', 2.5);
      c.beginPath(); c.moveTo(-11, -24); c.quadraticCurveTo(-4, -40, 4, -48); c.quadraticCurveTo(14, -50, 16, -44); c.quadraticCurveTo(10, -44, 9, -38); c.lineTo(11, -24); c.closePath();
      fillOut(c, '#3a2a5a', 2.5);
      c.fillStyle = col.main; c.fillRect(-10, -28, 21, 4);
      c.fillStyle = '#ffd36b'; Art.star(c, 2, -36, 2.2);
    }
  };
})(window.G);
