'use strict';
// ===== Обучение новичка: подсказки по одной, пока игрок не сделает нужное действие =====
// Пройденные шаги хранятся в G.Store (на CrazyGames — в облаке), у каждого игрока свои.
(function (G) {
  const KEY = 'rogatiki.tutorial.v1';
  let done = null;          // { шаг: 1 }
  let cur = null, alpha = 0, shown = 0;
  let fireT = 0, roomAt = null, itemsAt = -1;

  function load() {
    if (done) return;
    try { done = JSON.parse(G.Store.getItem(KEY)) || {}; } catch (e) { done = {}; }
  }
  function finish(id) {
    if (done[id]) return;
    done[id] = 1;
    try { G.Store.setItem(KEY, JSON.stringify(done)); } catch (e) {}
    if (G.Audio) G.Audio.play('blip');
  }

  // Шаги по порядку важности: показывается первый подходящий.
  // when — подходит ли сейчас; ok — выполнен ли (тогда шаг закрывается навсегда)
  const STEPS = [
    { id: 'portal', when: (v) => v.hub && !v.builtAny && v.bank < 8,
      text: () => (touch() ? G.t('Ведите пальцем слева, чтобы ходить. Встаньте в светящийся круг наверху')
        : G.t('{m} — ходить. Встаньте в светящийся круг наверху, чтобы начать забег', { m: moveKeys() })),
      ok: (v) => !v.hub },
    { id: 'shoot', when: (v) => !v.hub && v.enemies > 0,
      text: () => (touch() ? G.t('Держите палец справа — стрельба (потяните, чтобы целиться). Победите всех врагов')
        : G.t('Мышь или {s} — стрелять. Победите всех врагов в комнате', { s: shootKeys() })),
      ok: () => fireT > 1.2 },
    { id: 'roll', when: (v) => !v.hub && v.enemies > 0 && done.shoot,
      text: () => (touch() ? G.t('Кнопка «перекат»: во время переката вас нельзя ранить')
        : G.t('{r} / ПКМ — перекат: во время переката вас нельзя ранить', { r: G.Settings.k('roll') })),
      ok: (v) => v.rolling },
    { id: 'item', when: (v) => !v.hub && v.freeItem,
      text: () => G.t('Подойдите к артефакту на пьедестале, чтобы взять его'),
      ok: (v) => v.items > itemsAt && itemsAt >= 0 },
    { id: 'door', when: (v) => !v.hub && v.enemies === 0 && v.open && !v.freeItem && !v.trap,
      text: () => G.t('Идите в открытую дверь: исследуйте этаж и найдите его босса'),
      ok: (v) => roomAt !== null && v.room !== roomAt },
    { id: 'build', when: (v) => v.hub && v.bank >= 8 && !v.builtAny,
      text: () => G.t('Кости культа можно потратить: подойдите к месту постройки и нажмите {k}', { k: G.Settings.k('use') }),
      ok: (v) => v.builtAny },
  ];

  function touch() { return !!(G.Touch && G.Touch.on); }
  function moveKeys() { const S = G.Settings; return S.k('up') + S.k('left') + S.k('down') + S.k('right'); }
  function shootKeys() { const S = G.Settings; return S.k('shootUp') + S.k('shootLeft') + S.k('shootDown') + S.k('shootRight'); }

  G.Tutorial = {
    reset() { done = {}; try { G.Store.removeItem(KEY); } catch (e) {} },

    // Каждый кадр игры: c — холст, d — { snap, lv, me, myId, inp, dt }
    frame(c, d) {
      load();
      const { snap, lv, me, inp, dt } = d;
      if (!snap || !lv || snap.st !== 'play') { alpha = 0; return; }
      const mine = snap.p.find((p) => p.id === d.myId);
      if (!mine) return;
      // опытный игрок (уже ходил в забеги) — основы не показываем, только совет про постройки
      if (!done._seen) {
        if ((snap.bst || 0) > 0) Object.assign(done, { portal: 1, shoot: 1, roll: 1, item: 1, door: 1 });
        done._seen = 1;
      }
      const room = lv.room || {};
      const v = {
        hub: snap.sc === 'hub',
        bank: snap.bank || 0,
        builtAny: Object.values(lv.up || {}).some((n) => n > 0),
        enemies: (snap.e || []).length,
        open: !!room.open,
        trap: !!room.trap,
        room: room.key,
        freeItem: (room.pedestals || []).some((p) => !p.taken && !p.price && p.item),
        items: (mine.it || []).length,
        rolling: !!(me && me.rollT > 0) || !!mine.rl,
      };
      if (inp && inp.fire) fireT += dt;

      // закрываем выполненный текущий шаг
      if (cur && !done[cur.id] && cur.ok(v)) { finish(cur.id); cur = null; }
      // выбираем следующий
      const next = STEPS.find((s) => !done[s.id] && s.when(v)) || null;
      if (next !== cur) {
        cur = next; shown = 0;
        if (cur) { roomAt = v.room; itemsAt = v.items; }
      }
      if (!cur) { alpha = Math.max(0, alpha - dt * 3); return; }
      shown += dt;
      alpha = Math.min(1, alpha + dt * 2.5);
      draw(c, cur.text(), alpha, shown);
    },
  };

  function draw(c, text, a, t) {
    c.save();
    c.globalAlpha = a;
    c.font = 'bold 17px "Trebuchet MS", sans-serif';
    const w = Math.min(G.VW - 40, c.measureText(text).width + 64), h = 44;
    const x = (G.VW - w) / 2, y = G.VH - h - 18 + Math.sin(t * 3) * 1.5;
    c.fillStyle = 'rgba(14,8,20,0.9)';
    G.Art.rr(c, x, y, w, h, 12); c.fill();
    c.strokeStyle = '#ffd36b'; c.lineWidth = 2; c.stroke();
    // значок-подсказка
    c.fillStyle = '#ffd36b'; c.beginPath(); c.arc(x + 24, y + h / 2, 11, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1b1024'; c.textAlign = 'center'; c.fillText('?', x + 24, y + h / 2 + 6);
    c.fillStyle = '#fff3dc'; c.textAlign = 'left';
    c.fillText(text, x + 44, y + h / 2 + 6, w - 56);
    c.restore();
  }
})(window.G);
