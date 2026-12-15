'use strict';
// ===== Дополнительные панели HUD: характеристики, описание артефактов, собранные предметы =====
(function (G) {
  const R = G.Render;
  const STATS = [
    { icon: 'tear', label: 'урон', fmt: (v) => v.toFixed(1) },
    { icon: 'candle', label: 'выстр./сек', fmt: (v) => v.toFixed(1) },
    { icon: 'boots', label: 'скорость', fmt: (v) => '×' + v.toFixed(2) },
    { icon: 'scope', label: 'дальн., клеток', fmt: (v) => v.toFixed(1) },
    { icon: 'comet', label: 'скор. снаряда', fmt: (v) => '×' + v.toFixed(2) },
    { icon: 'triple', label: 'снарядов', fmt: (v) => '×' + v },
  ];
  R.statPrev = null; R.statDelta = []; R.statSc = null;

  function wrap(c, text, maxW) {
    const words = text.split(' '), lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (c.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function panel(c, x, y, w, h, alpha = 1) {
    c.fillStyle = `rgba(12,6,18,${0.72 * alpha})`; G.Art.rr(c, x, y, w, h, 10); c.fill();
    c.strokeStyle = `rgba(90,70,110,${0.8 * alpha})`; c.lineWidth = 1.5; c.stroke();
  }

  // ---------- характеристики (слева) ----------
  R.statsHud = function (view, snap, t, dt) {
    const me = snap.p.find((p) => p.id === view.meId);
    if (!me || !me.ss) return;
    const ss = me.ss;
    // изменения характеристик
    if (R.statSc !== snap.sc || !R.statPrev) { R.statPrev = ss.slice(); R.statSc = snap.sc; R.statDelta = []; }
    for (let i = 0; i < ss.length; i++) {
      const d = Math.round((ss[i] - R.statPrev[i]) * 100) / 100;
      if (d !== 0) {
        const prev = R.statDelta[i] && t - R.statDelta[i].t < 3.2 ? R.statDelta[i].d : 0;
        R.statDelta[i] = { d: Math.round((prev + d) * 100) / 100, t };
      }
    }
    R.statPrev = ss.slice();
    const c = R.c, x = 4, y = G.OY + 10, w = 116, rh = 38;
    const vk = me.vk >= 0 ? me.vk : -1;
    panel(c, x, y, w, rh * STATS.length + 10 + (vk >= 0 ? 30 : 0));
    if (vk >= 0) {
      const ry = y + 8 + STATS.length * rh;
      G.Art.itemIcon(c, 'vamp', x + 17, ry + 12, 0.5, t);
      c.textAlign = 'left'; c.font = 'bold 13px "Trebuchet MS", sans-serif'; c.fillStyle = '#ff8090';
      c.fillText(`${vk} / 15`, x + 34, ry + 11);
      c.font = '10.5px "Trebuchet MS", sans-serif'; c.fillStyle = '#9a88a6'; c.fillText(G.t('убийств до лечения'), x + 34, ry + 24);
    }
    STATS.forEach((S, i) => {
      const ry = y + 8 + i * rh;
      G.Art.itemIcon(c, S.icon, x + 17, ry + 16, 0.55, t);
      c.textAlign = 'left';
      c.font = 'bold 16px "Trebuchet MS", sans-serif'; c.fillStyle = '#f4e9d6';
      c.fillText(S.fmt(ss[i]), x + 34, ry + 17);
      c.font = '10.5px "Trebuchet MS", sans-serif'; c.fillStyle = '#9a88a6';
      c.fillText(G.t(S.label), x + 34, ry + 30);
      const dl = R.statDelta[i];
      if (dl && t - dl.t < 3.2) {
        const a = Math.min(1, (3.2 - (t - dl.t)) * 1.5);
        const lower = i === 2 || i === 4 ? false : false;
        const good = (dl.d > 0) !== lower;
        c.globalAlpha = a;
        c.font = 'bold 13px "Trebuchet MS", sans-serif'; c.textAlign = 'right';
        c.fillStyle = good ? '#8aff9a' : '#ff7a7a';
        const txt = (dl.d > 0 ? '+' : '−') + (Math.abs(dl.d) % 1 === 0 ? Math.abs(dl.d) : Math.abs(dl.d).toFixed(Math.abs(dl.d) < 0.1 ? 2 : 1));
        c.fillText(txt, x + w - 5, ry + 17 - (1 - a) * 6);
        c.globalAlpha = 1;
      }
    });
  };

  // ---------- описание артефактов в комнате (сверху) ----------
  R.itemInfoHud = function (view, snap, lv, t) {
    const key = lv.floor + '|' + lv.room.key;
    if (R.infoKey !== key) { R.infoKey = key; R.infoT = t; }
    let entries = [], title = '';
    const prices = {};
    if (R.lastPick && t - R.lastPick.t < 4) { entries = [R.lastPick.item]; title = G.t('Получено'); }
    else {
      const peds = lv.room.pedestals.filter((p) => !p.taken && p.item);
      for (const p of peds) if (p.price) prices[p.item] = p.cur === 'hp' ? G.t('Цена: {n} сердце навсегда', { n: p.price / 2 }) : G.t('Цена: {n} монет', { n: p.price });
      entries = peds.map((p) => p.item);
      title = G.t(entries.length > 1 ? 'Артефакты в комнате' : 'Артефакт в комнате');
    }
    if (!entries.length) return;
    entries = entries.slice(0, 3);
    const c = R.c, x = 146, w = 262;
    const fresh = title === G.t('Получено') || t - R.infoT < 6;
    const alpha = fresh ? 1 : 0.6;
    c.save(); c.globalAlpha = alpha;
    c.font = '12.5px "Trebuchet MS", sans-serif';
    const blocks = entries.map((id) => ({ id, it: G.ITEMS[id], lines: wrap(c, G.ITEMS[id].desc, w - 70).concat(prices[id] ? [prices[id]] : []) }));
    const h = 24 + blocks.reduce((s, b) => s + Math.max(46, 26 + b.lines.length * 15), 0) + 4;
    const y = G.OY + 4;
    panel(c, x, y, w, h);
    c.textAlign = 'left'; c.font = 'bold 11px "Trebuchet MS", sans-serif'; c.fillStyle = '#9a88a6';
    c.fillText(title.toUpperCase(), x + 12, y + 16);
    let yy = y + 24;
    for (const b of blocks) {
      const bh = Math.max(46, 26 + b.lines.length * 15);
      c.fillStyle = 'rgba(255,255,255,0.06)'; G.Art.rr(c, x + 8, yy + 2, 44, 40, 8); c.fill();
      G.Art.itemIcon(c, b.id, x + 30, yy + 22, 0.85, t);
      c.font = 'bold 15px "Trebuchet MS", sans-serif'; c.fillStyle = b.it.shot ? '#d0b0ff' : '#ffd36b';
      c.fillText(b.it.name, x + 60, yy + 15);
      const tw = c.measureText(b.it.name).width;
      c.font = 'bold 9.5px "Trebuchet MS", sans-serif'; c.fillStyle = b.it.shot ? '#9a70e0' : '#b8902a';
      if (tw < w - 140) c.fillText(G.t(b.it.shot === 2 ? 'ОСОБОЕ' : b.it.shot ? 'ВЫСТРЕЛЫ' : 'ХАРАКТЕРИСТИКИ'), x + 66 + tw, yy + 14);
      c.font = '12.5px "Trebuchet MS", sans-serif'; c.fillStyle = '#e0d4e8';
      b.lines.forEach((l, i) => c.fillText(l, x + 60, yy + 32 + i * 15));
      yy += bh;
    }
    c.restore();
  };

  // ---------- собранные предметы (справа) ----------
  R.itemsHud = function (view, snap, t) {
    const me = snap.p.find((p) => p.id === view.meId);
    const its = me && me.it;
    if (!its || !its.length) return;
    const c = R.c, cs = 34, cols = 3, right = G.VW - 6, top = G.OY + 10;
    const rows = Math.ceil(its.length / cols);
    const w = cols * cs + 8, h = rows * cs + 8;
    panel(c, right - w, top, w, h);
    let hover = null;
    its.forEach((id, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      const cx = right - 4 - cs * (col + 1) + cs / 2, cy = top + 4 + row * cs + cs / 2;
      const it = G.ITEMS[id];
      c.fillStyle = it && it.shot ? 'rgba(150,100,230,0.18)' : 'rgba(255,210,100,0.12)';
      G.Art.rr(c, cx - cs / 2 + 2, cy - cs / 2 + 2, cs - 4, cs - 4, 6); c.fill();
      G.Art.itemIcon(c, id, cx, cy, 0.62, t);
      const m = G.Input.mouse;
      if (Math.abs(m.x - cx) < cs / 2 && Math.abs(m.y - cy) < cs / 2) hover = { id, cx, cy };
    });
    if (hover) {
      const it = G.ITEMS[hover.id];
      c.font = '12.5px "Trebuchet MS", sans-serif';
      const lines = wrap(c, it.desc, 200);
      c.font = 'bold 14px "Trebuchet MS", sans-serif';
      const tw = Math.max(c.measureText(it.name).width, 120) + 20;
      const bw = Math.min(230, Math.max(tw, 140)), bh = 28 + lines.length * 15;
      const bx = right - w - bw - 6, by = G.clamp(hover.cy - bh / 2, 4, G.VH - bh - 4);
      panel(c, bx, by, bw, bh);
      c.textAlign = 'left'; c.fillStyle = it.shot ? '#d0b0ff' : '#ffd36b'; c.fillText(it.name, bx + 10, by + 18);
      c.font = '12.5px "Trebuchet MS", sans-serif'; c.fillStyle = '#e0d4e8';
      lines.forEach((l, i) => c.fillText(l, bx + 10, by + 34 + i * 15));
    }
  };
})(window.G);
