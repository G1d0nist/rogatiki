// Долгосрочный прогресс: достижения (часть открывает артефакты) и ежедневный забег
(function (G) {
  // s — сохранение, rs — статистика текущего забега (может быть null вне забега)
  G.ACH = [
    { id: 'boss1', name: 'Первый трофей', desc: 'Победите любого босса', item: 'claw', ok: (s) => (s.bossKills || 0) >= 1 },
    { id: 'floor2', name: 'Вглубь', desc: 'Дойдите до 2 этажа', item: 'snake', ok: (s) => s.best >= 2 },
    { id: 'nohit', name: 'Неуязвимый', desc: 'Победите босса, не получив урона в бою', item: 'mirror', ok: (s, rs) => !!(rs && rs.nohit) },
    { id: 'run60', name: 'Мясорубка', desc: 'Победите 60 врагов за один забег', item: 'bloodpact', ok: (s, rs) => !!(rs && rs.kills >= 60) },
    { id: 'kills300', name: 'Гроза подземелья', desc: 'Победите 300 врагов за всё время', item: 'chain', ok: (s) => (s.kills || 0) >= 300 },
    { id: 'win1', name: 'Свобода культа', desc: 'Победите Пастыря Свечей', item: 'mushroom', ok: (s) => s.wins >= 1 },
    { id: 'items6', name: 'Барахольщик', desc: 'Соберите 6 артефактов за один забег', bones: 15, ok: (s, rs) => !!(rs && rs.items >= 6) },
    { id: 'secret', name: 'Кладоискатель', desc: 'Найдите тайную комнату', bones: 10, ok: (s) => (s.secrets || 0) >= 1 },
    { id: 'cult6', name: 'Растущий культ', desc: 'Соберите 6 последователей', bones: 15, ok: (s) => s.followers.length >= 6 },
    { id: 'daily3', name: 'Верный ритуал', desc: 'Проходите ежедневный забег 3 дня подряд', bones: 25, ok: (s) => !!(s.daily && s.daily.streak >= 3) },
    { id: 'fast', name: 'Стремительный', desc: 'Победите быстрее чем за 12 минут', bones: 40, ok: (s, rs) => !!(rs && rs.won && rs.time <= 720) },
    { id: 'win3', name: 'Пророк', desc: 'Победите 3 раза', bones: 50, ok: (s) => s.wins >= 3 },
    { id: 'deep6', name: 'Бездна', desc: 'Доберитесь до 6 этажа в бесконечном спуске', bones: 40, ok: (s) => (s.deep || 0) >= 6 },
    { id: 'hard1', name: 'Закалённый пламенем', desc: 'Победите в Испытании Пламени', bones: 60, ok: (s, rs) => !!(rs && rs.won && rs.hard) },
  ];
  // Артефакт, закрытый достижением, не выпадает, пока достижение не получено
  for (const a of G.ACH) if (a.item) G.ITEMS[a.item].ach = a.id;
  G.achDone = (s) => (s.ach || []).length;

  // ---------- Ежедневный забег ----------
  // День по местному времени: у всех один день — одна карта
  G.Daily = {
    today(d = new Date()) {
      const p = (n) => String(n).padStart(2, '0');
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    },
    dayNum(day) { const [y, m, d] = day.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); },
    seed(day) { let h = 2166136261; for (const ch of 'rogatiki:' + day) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; },
    // Чем лучше результат: победа, потом этаж, потом убийства, потом скорость
    better(a, b) {
      if (!b) return true;
      if (!!a.win !== !!b.win) return !!a.win;
      if (a.f !== b.f) return a.f > b.f;
      if (a.k !== b.k) return a.k > b.k;
      return a.t < b.t;
    },
    // Серия: сколько дней подряд игрок проходил ежедневный забег (с учётом сегодняшнего)
    streak(s) {
      const d = s.daily;
      if (!d || !d.last) return 0;
      const gap = this.dayNum(this.today()) - this.dayNum(d.last);
      return gap <= 1 ? d.streak : 0;
    },
    // Записать результат; возвращает { rec: новый рекорд дня, streak }
    record(s, res) {
      const day = this.today();
      const d = s.daily = s.daily || { day: '', best: null, streak: 0, last: '' };
      if (d.last !== day) {
        d.streak = d.last && this.dayNum(day) - this.dayNum(d.last) === 1 ? d.streak + 1 : 1;
        d.last = day;
      }
      if (d.day !== day) { d.day = day; d.best = null; }
      const rec = this.better(res, d.best);
      if (rec) d.best = res;
      return { rec, streak: d.streak, best: d.best };
    },
    bestToday(s) { return s.daily && s.daily.day === this.today() ? s.daily.best : null; },
  };

  G.fmtTime = (sec) => { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); };
})(window.G);
