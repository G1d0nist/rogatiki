'use strict';
// ===== Ввод: клавиатура, мышь, геймпад =====
(function (G) {
  const I = G.Input = {
    keys: {},
    mouse: { x: 480, y: 320, down: false, active: false },
    rollQueued: false,
    useCount: 0,
    canvas: null,
    typing: false,

    init(canvas) {
      I.canvas = canvas;
      addEventListener('keydown', (e) => {
        if (I.typing) return;
        I.keys[e.code] = true;
        if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') I.rollQueued = true;
        if ((e.code === 'KeyE' || e.code === 'KeyF') && !e.repeat) I.useCount++;
        if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
      });
      addEventListener('keyup', (e) => { I.keys[e.code] = false; });
      addEventListener('blur', () => { I.keys = {}; I.mouse.down = false; });
      canvas.addEventListener('mousemove', (e) => {
        const r = canvas.getBoundingClientRect();
        I.mouse.x = (e.clientX - r.left) * (G.VW / r.width);
        I.mouse.y = (e.clientY - r.top) * (G.VH / r.height);
        I.mouse.active = true;
      });
      canvas.addEventListener('mousedown', (e) => {
        if (e.button === 0) I.mouse.down = true;
        if (e.button === 2) I.rollQueued = true;
        I.mouse.active = true;
        if (G.Audio) G.Audio.resume();
      });
      addEventListener('mouseup', (e) => { if (e.button === 0) I.mouse.down = false; });
      canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    },

    pad() {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const p of pads) if (p && p.connected) return p;
      return null;
    },

    // px, py — позиция своего игрока в координатах комнаты
    sample(px, py) {
      const k = I.keys;
      let mx = 0, my = 0, ax = 0, ay = 0, fire = false;
      if (k.KeyA) mx -= 1; if (k.KeyD) mx += 1;
      if (k.KeyW) my -= 1; if (k.KeyS) my += 1;
      // Стрельба стрелками (как в классических рогаликах)
      let sx = 0, sy = 0;
      if (k.ArrowLeft) sx -= 1; if (k.ArrowRight) sx += 1;
      if (k.ArrowUp) sy -= 1; if (k.ArrowDown) sy += 1;
      if (sx || sy) { ax = sx; ay = sy; fire = true; I.mouse.active = false; }
      else {
        const dx = I.mouse.x - (G.OX + px), dy = I.mouse.y - (G.OY + py);
        ax = dx; ay = dy;
        fire = I.mouse.down;
      }
      // Геймпад
      const p = I.pad();
      if (p) {
        const dz = (v) => (Math.abs(v) < 0.2 ? 0 : v);
        const lx = dz(p.axes[0] || 0), ly = dz(p.axes[1] || 0);
        if (lx || ly) { mx = lx; my = ly; }
        const rx = dz(p.axes[2] || 0), ry = dz(p.axes[3] || 0);
        if (Math.hypot(rx, ry) > 0.35) { ax = rx; ay = ry; fire = true; }
        const btn = (i) => p.buttons[i] && p.buttons[i].pressed;
        if (btn(0) || btn(4) || btn(6)) { if (!I._padRoll) I.rollQueued = true; I._padRoll = true; }
        else I._padRoll = false;
        if (btn(7) || btn(5)) fire = true;
        if (btn(2) || btn(3)) { if (!I._padUse) I.useCount++; I._padUse = true; } else I._padUse = false;
      }
      const am = Math.hypot(ax, ay) || 1;
      const roll = I.rollQueued;
      I.rollQueued = false;
      return { mx, my, ax: ax / am, ay: ay / am, fire, roll };
    },
  };
})(window.G);
