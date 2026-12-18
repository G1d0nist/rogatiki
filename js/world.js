'use strict';
// ===== Симуляция мира (выполняется только у хоста) =====
(function (G) {
  const T = G.T, TILE = G.TILE;

  // ---------- Предметы ----------
  G.ITEMS = {
    triple: { name: 'Тройная искра', desc: 'Три снаряда за выстрел', apply: (s) => { s.multi += 2; s.delay *= 1.15; } },
    tear: { name: 'Кровавая слеза', desc: 'Урон +1.5', apply: (s) => { s.dmg += 1.5; } },
    boots: { name: 'Крылатые башмаки', desc: 'Скорость +20%', apply: (s) => { s.speed *= 1.2; } },
    candle: { name: 'Злая свечка', desc: 'Скорострельность +30%', apply: (s) => { s.delay *= 0.72; } },
    eye3: { name: 'Третий глаз', desc: 'Самонаводящиеся снаряды', apply: (s) => { s.homing += 1; } },
    nail: { name: 'Ржавый гвоздь', desc: 'Снаряды пробивают врагов', apply: (s) => { s.pierce = true; s.dmg += 0.5; } },
    jar: { name: 'Банка сердец', desc: '+1 контейнер здоровья', apply: (s, p) => { p.maxHp += 2; p.hp += 2; } },
    ball: { name: 'Прыгучий шар', desc: 'Снаряды отскакивают от стен', apply: (s) => { s.bounce += 2; s.range *= 1.2; } },
    scope: { name: 'Подзорная труба', desc: 'Дальность и скорость снарядов', apply: (s) => { s.range *= 1.4; s.shotSpeed *= 1.2; } },
    imp: { name: 'Мелкий бес', desc: 'Спутник, стреляющий во врагов', apply: (s) => { s.fam += 1; } },
    heavy: { name: 'Чугунное ядро', desc: 'Большие и мощные снаряды, но реже', apply: (s) => { s.dmg *= 1.6; s.size += 4; s.delay *= 1.25; } },
    bloodpact: { name: 'Кровавый договор', desc: 'Урон ×1.4, но −1 сердце', apply: (s, p) => { s.dmg *= 1.4; p.maxHp = Math.max(2, p.maxHp - 2); p.hp = Math.min(p.hp, p.maxHp); } },
    mushroom: { name: 'Странный гриб', desc: 'Урон +0.5, скорость, скорострельность и +1 сердце', apply: (s, p) => { s.dmg += 0.5; s.speed *= 1.08; s.delay *= 0.92; p.maxHp += 2; p.hp += 2; } },
    // --- артефакты, меняющие выстрелы ---
    frost: { shot: 1, name: 'Ледяная слеза', desc: 'Попадание замедляет врага вдвое на 2 с', apply: (s) => { s.frost = 1; } },
    poison: { shot: 1, name: 'Ядовитый клык', desc: 'Попадание отравляет: урон 3 с', apply: (s) => { s.poison = 1; } },
    boom: { shot: 1, name: 'Пороховой рог', desc: 'Снаряды взрываются при попадании', apply: (s) => { s.boom = 1; } },
    chain: { shot: 1, name: 'Грозовой рог', desc: 'Молния перескакивает на 2 врагов рядом', apply: (s) => { s.chain += 2; } },
    mirror: { shot: 1, name: 'Зеркальный череп', desc: 'Каждый выстрел дублируется назад', apply: (s) => { s.back = 1; } },
    snake: { shot: 1, name: 'Змеиный язык', desc: 'Снаряды летят волной, урон +0.3', apply: (s) => { s.wiggle = 1; s.dmg += 0.3; } },
    boomer: { shot: 1, name: 'Костяной бумеранг', desc: 'Снаряды возвращаются и пробивают врагов', apply: (s) => { s.boomer = 1; } },
    crystal: { shot: 1, name: 'Дробящийся кристалл', desc: 'Снаряд распадается на 4 осколка', apply: (s) => { s.split = 1; } },
    comet: { shot: 1, name: 'Хвост кометы', desc: 'Снаряды разгоняются и бьют всё сильнее', apply: (s) => { s.comet = 1; } },
    veil: { shot: 1, name: 'Призрачная вуаль', desc: 'Снаряды пролетают сквозь камни', apply: (s) => { s.spectral = 1; } },
    claw: { shot: 1, name: 'Счастливый коготь', desc: '15% шанс тройного урона', apply: (s) => { s.crit += 0.15; } },
    crown: { shot: 1, name: 'Свечной венец', desc: 'Каждый 6-й выстрел — кольцо из 8 снарядов', apply: (s) => { s.ring = 1; } },
    echo: { shot: 1, name: 'Тень-двойник', desc: 'Каждый выстрел повторяется эхом', apply: (s) => { s.echo = 1; } },
    charge: { shot: 1, name: 'Кровавый заряд', desc: 'Зажмите выстрел — копится мощный пробивающий снаряд', apply: (s) => { s.charge = 1; } },
    beam: { shot: 1, name: 'Жгучий взгляд', desc: 'Вместо снарядов — непрерывный луч, бьющий насквозь', apply: (s) => { s.beam = 1; } },
    magnet: { shot: 1, name: 'Магнитный рог', desc: 'Попадание притягивает врагов к точке удара', apply: (s) => { s.magnet = 1; } },
    moths: { shot: 2, name: 'Кольцо мотыльков', desc: 'Два мотылька кружат рядом: гасят пули и жалят врагов', apply: (s) => { s.moths += 2; } },
    vamp: { shot: 2, name: 'Вампирский зуб', desc: 'Каждые 15 убийств лечат половинку сердца', apply: (s) => { s.vamp = 1; } },
  };
  const ITEM_IDS = Object.keys(G.ITEMS);
  // Библиотека открывает артефакты по уровням
  const TIERS = { boom: 1, boomer: 1, crystal: 1, comet: 1, veil: 1, magnet: 1, crown: 2, echo: 2, charge: 2, moths: 2, beam: 3, vamp: 3 };
  for (const k in TIERS) G.ITEMS[k].tier = TIERS[k];
  G.TIER_NAMES = (lvl) => ITEM_IDS.filter((id) => (G.ITEMS[id].tier || 0) === lvl).map((id) => G.ITEMS[id].name);

  // ---------- Облики (персонажи) ----------
  G.CLASSES = [
    { id: 'horn', name: 'Рогатик', desc: 'Обычный культист без сильных и слабых сторон', mod() {}, ok: () => true },
    { id: 'swift', name: 'Шустрик', desc: 'Быстрее и чаще стреляет, но слабее и на сердце меньше', ok: () => true,
      mod(s, p) { s.speed *= 1.18; s.delay *= 0.84; s.dmg -= 0.6; p.maxHp -= 2; } },
    { id: 'brute', name: 'Толстолоб', desc: 'Крепче и бьёт сильнее, но медленный', need: 'Дойдите до 2 этажа', ok: (sv) => sv.best >= 2,
      mod(s, p) { s.speed *= 0.88; s.dmg += 1.2; s.delay *= 1.12; p.maxHp += 2; } },
    { id: 'witch', name: 'Ведунья', desc: 'Начинает с Кольцом мотыльков, урон чуть ниже', need: 'Соберите 6 последователей', ok: (sv) => sv.followers.length >= 6,
      mod(s) { s.dmg -= 0.4; }, items: ['moths'] },
  ];
  G.MIRROR = { tx: 12, ty: 2, w: 2, h: 2 };
  // Работы последователей при постройках
  G.JOBS = {
    heart: { name: 'Знахарь', desc: '+½ сердца в начале забега' },
    forge: { name: 'Кузнец', desc: 'урон +0.25' },
    candle: { name: 'Свечник', desc: 'скорострельность +3%' },
    luck: { name: 'Счастливчик', desc: '+2 монеты в начале забега' },
    shrine: { name: 'Жрец', desc: '+2 кости подношений' },
    library: { name: 'Книжник', desc: 'шанс лишнего артефакта в сокровищнице' },
  };

  // ---------- Сохранение (у хоста) ----------
  G.Save = {
    KEY: 'rogatiki.save.v1',
    blank() { return { bones: 0, up: {}, followers: [], runs: 0, best: 0, wins: 0, kills: 0, bossKills: 0, secrets: 0, ach: [], daily: null }; },
    load() { try { return Object.assign(this.blank(), JSON.parse(G.Store.getItem(this.KEY)) || {}); } catch (e) { return this.blank(); } },
    write(s) { try { G.Store.setItem(this.KEY, JSON.stringify(s)); } catch (e) {} },
  };

  // ---------- Постройки лагеря ----------
  // tx,ty,w,h — место в тайлах
  G.UPGRADES = [
    { id: 'heart', name: 'Алтарь Сердец', desc: '+1 сердце в начале забега', cost: [8, 20, 40], tx: 2, ty: 2, w: 2, h: 2 },
    { id: 'forge', name: 'Кузня Рогов', desc: 'Урон +0.5', cost: [10, 25, 50], tx: 15, ty: 2, w: 2, h: 2 },
    { id: 'candle', name: 'Свечная башня', desc: 'Скорострельность +7%', cost: [10, 25, 50], tx: 2, ty: 7, w: 2, h: 2 },
    { id: 'luck', name: 'Тотем Удачи', desc: 'Больше костей и сердец с врагов', cost: [12, 30, 55], tx: 15, ty: 7, w: 2, h: 2 },
    { id: 'shrine', name: 'Святилище', desc: 'Последователи приносят больше костей', cost: [15, 35, 60], tx: 8, ty: 8, w: 3, h: 2 },
    { id: 'library', name: 'Библиотека', desc: 'Открывает новые артефакты для забегов', cost: [20, 45, 80], tx: 5, ty: 2, w: 2, h: 2 },
  ];
  G.MAX_FOLLOWERS = 12;
  G.PORTAL = { x: 9 * 48 + 24, y: 1.7 * 48, r: 64 };
  G.CAMPFIRE = { x: 9 * 48 + 24, y: 5 * 48 + 24 };
  const FNAMES = ['Пухля', 'Шмыг', 'Кочка', 'Бусинка', 'Хрум', 'Тыковка', 'Моргун', 'Жужа', 'Пипа', 'Фунтик', 'Луковка', 'Сморчок',
    'Ряска', 'Ватрушка', 'Тиша', 'Злюка', 'Бублик', 'Кнопа', 'Шишка', 'Мякиш', 'Плюх', 'Ёжа', 'Сопелка', 'Груздь'];
  const FKINDS = ['cat', 'bunny', 'deer', 'frog', 'bear'];
  const FCOLS = ['#e8a87c', '#c9b8e8', '#9fd8b8', '#f2d27a', '#e89ab0', '#a8c8f0', '#d8d0c0', '#b89878'];
  G.genFollower = (r) => ({ name: G.pick(FNAMES, r), kind: G.pick(FKINDS, r), col: G.pick(FCOLS, r) });

  function baseStats() {
    return { dmg: 3.5, delay: 0.46, speed: 205, shotSpeed: 440, range: 0.85, size: 7, multi: 1, homing: 0, pierce: false, bounce: 0, fam: 0,
      frost: 0, poison: 0, boom: 0, chain: 0, back: 0, wiggle: 0, boomer: 0, split: 0, comet: 0, spectral: 0, crit: 0, ring: 0, echo: 0,
      charge: 0, beam: 0, magnet: 0, moths: 0, vamp: 0 };
  }

  // ---------- Враги ----------
  const EDEF = {
    slime: { hp: 11, r: 15, spd: 70, dmg: 1 },
    spore: { hp: 5, r: 11, spd: 85, dmg: 1 },
    fly: { hp: 5, r: 11, spd: 95, dmg: 1, fly: true },
    spitter: { hp: 13, r: 17, spd: 30, dmg: 1 },
    charger: { hp: 18, r: 18, spd: 60, dmg: 1 },
    shield: { hp: 16, r: 17, spd: 52, dmg: 1 },
    mole: { hp: 12, r: 16, spd: 125, dmg: 1 },
    splitter: { hp: 17, r: 19, spd: 60, dmg: 1 },
    priest: { hp: 13, r: 15, spd: 55, dmg: 1 },
    turret: { hp: 20, r: 18, spd: 0, dmg: 1 },
    wisp: { hp: 9, r: 12, spd: 105, dmg: 1, fly: true },
    bomber: { hp: 15, r: 15, spd: 78, dmg: 1 },
    bloom: { hp: 200, r: 52, spd: 40, dmg: 2, boss: true, name: 'Гнилоцвет' },
    brood: { hp: 240, r: 44, spd: 80, dmg: 2, boss: true, fly: true, name: 'Королева Роя' },
    shepherd: { hp: 270, r: 40, spd: 60, dmg: 2, boss: true, fly: true, name: 'Пастырь Свечей' },
  };
  G.EDEF = EDEF;
  G.hidden = (e) => e.st === 't' || e.st === 'u' || e.st === 'f';
  // Боссы по этажам; в бесконечном спуске идут по кругу
  G.BOSSES = ['bloom', 'brood', 'shepherd'];
  // Пулы врагов по этажам
  const POOLS = {
    1: ['slime', 'slime', 'fly', 'fly', 'spitter', 'splitter', 'turret'],
    2: ['slime', 'fly', 'spitter', 'charger', 'charger', 'shield', 'mole', 'splitter', 'priest', 'turret'],
    3: ['wisp', 'wisp', 'bomber', 'bomber', 'spitter', 'charger', 'shield', 'mole', 'mole', 'priest', 'turret', 'splitter', 'fly'],
  };
  // Чемпионы: 1 алый (вдвое крепче), 2 золотой (быстрее), 3 фиолетовый (взрывается пулями)
  G.CHAMP = { 1: { name: 'алый', col: '#ff4050' }, 2: { name: 'золотой', col: '#ffd040' }, 3: { name: 'фиолетовый', col: '#b070ff' } };

  class World {
    constructor(seed, save) {
      this.seed = seed >>> 0;
      this.save = save || G.Save.blank();
      this.scene = 'hub';
      this.followers = [];
      this.portalT = 0;
      this.runReward = null;
      this.players = [];
      this.enemies = [];
      this.bullets = [];
      this.pickups = [];
      this.events = [];
      this.nid = 1;
      this.floor = 1;
      this.maxFloor = 3;
      this.tick = 0;
      this.time = 0;
      this.rev = 1;
      this.state = 'play';
      this.boss = null;
      this.shakeT = 0;
    }

    id() { return this.nid++; }
    ev(o) { this.events.push(o); }

    // ---------- Игроки ----------
    addPlayer(id, name, slot) {
      const p = {
        id, name, slot, x: 0, y: 0, vx: 0, vy: 0, a: 0, hp: 6, maxHp: 6,
        inv: 0, fireCd: 0, downed: false, revive: 0, rolling: false, tp: 1, bones: 0,
        stats: baseStats(), items: [], famCd: 0,
        input: { mx: 0, my: 0, ax: 1, ay: 0, fire: false },
      };
      this.resetPlayer(p);
      const other = this.players.find((q) => !q.downed) || this.players[0];
      this.players.push(p);
      if (this.room) {
        if (other) { p.x = other.x + 30; p.y = other.y; G.moveCircle(p, 0, 0, G.PLAYER_R, this.solid); }
        else { p.x = 9 * T + T / 2; p.y = 5 * T + T / 2; }
        p.inv = 2;
      }
      this.rev++;
      return p;
    }
    removePlayer(id) {
      this.players = this.players.filter((p) => p.id !== id);
      this.rev++;
      if (this.players.length && this.players.every((p) => p.downed)) this.gameOver();
    }
    playerById(id) { return this.players.find((p) => p.id === id); }
    // Потеря связи: игрок «замирает» и ждёт переподключения
    setOffline(id, off) {
      const p = this.playerById(id);
      if (!p) return;
      p.off = off; p.input = { mx: 0, my: 0, ax: 1, ay: 0, fire: false };
      if (!off) { p.inv = 2; p.tp++; }
      this.rev++;
      if (off && this.players.length && this.players.every((q) => q.downed || q.off)) this.gameOver();
    }
    rebindPlayer(oldId, newId) {
      const p = this.playerById(oldId);
      if (!p) return false;
      p.id = newId;
      this.setOffline(newId, false);
      return true;
    }

    upLvl(id) { return this.save.up[id] || 0; }
    // Характеристики с учётом построек лагеря
    workers(job) { return this.save.followers.filter((f) => f.job === job).length; }
    resetPlayer(p) {
      const s = baseStats();
      s.dmg += 0.5 * this.upLvl('forge') + 0.25 * this.workers('forge');
      s.delay *= Math.pow(0.93, this.upLvl('candle')) * Math.pow(0.97, this.workers('candle'));
      p.stats = s;
      p.maxHp = 6 + 2 * this.upLvl('heart') + this.workers('heart');
      const C = G.CLASSES[p.cl || 0] || G.CLASSES[0];
      C.mod(s, p);
      s.dmg = Math.max(1, s.dmg);
      p.hp = p.maxHp;
      p.items = []; p.bones = 0; p.coins = 0; p.kills = 0;
      for (const id of C.items || []) { p.items.push(id); G.ITEMS[id].apply(p.stats, p); } p.charge = 0; p.echoQ = []; p.downed = false; p.revive = 0; p.inv = 0;
    }

    // ---------- Лагерь ----------
    genHub() {
      this.scene = 'hub'; this.floor = 0; this.state = 'play'; this.boss = null;
      const W = G.RW, H = G.RH;
      const g = new Array(W * H).fill(TILE.FLOOR);
      for (let x = 0; x < W; x++) { g[x] = TILE.WALL; g[(H - 1) * W + x] = TILE.WALL; }
      for (let y = 0; y < H; y++) { g[y * W] = TILE.WALL; g[y * W + W - 1] = TILE.WALL; }
      for (const U of G.UPGRADES) for (let y = U.ty; y < U.ty + U.h; y++) for (let x = U.tx; x < U.tx + U.w; x++) g[y * W + x] = TILE.BUILD;
      g[5 * W + 9] = TILE.BUILD; // костёр
      const M = G.MIRROR;
      for (let y = M.ty; y < M.ty + M.h; y++) for (let x = M.tx; x < M.tx + M.w; x++) g[y * W + x] = TILE.BUILD;
      const rm = { key: 'hub', x: 4, y: 4, type: 'hub', grid: g.map((v) => String.fromCharCode(48 + v)).join(''), doors: {}, cleared: true, pedestals: [], pickups: [], trap: false, spawns: [], visited: true, seen: true };
      this.rooms = new Map([['hub', rm]]);
      this.room = null;
      this.pickups = [];
      this.enterRoom('hub', null);
      const n = this.players.length;
      this.players.forEach((p, i) => { this.resetPlayer(p); p.x = G.CAMPFIRE.x + (i - (n - 1) / 2) * 40; p.y = 6.3 * T; });
      // последователи бродят по лагерю
      this.followers = this.save.followers.map((f, i) => {
        const a = (i / Math.max(1, this.save.followers.length)) * Math.PI * 2;
        return { id: this.id(), si: i, name: f.name, kind: f.kind, col: f.col, x: G.CAMPFIRE.x + Math.cos(a) * 80, y: G.CAMPFIRE.y + Math.sin(a) * 60, tx: 0, ty: 0, t: Math.random() * 2, mv: 0 };
      });
      this.portalT = 0;
      this.ev({ k: 'hub' });
      this.rs = null;
      this.checkAch(); // старые сохранения: выдать уже заслуженное
      if (this.afterRun) {
        this.afterRun = false;
        const per = 1 + this.upLvl('shrine');
        const off = this.followers.length * per + 2 * this.workers('shrine');
        if (off > 0) {
          this.save.bones += off; G.Save.write(this.save);
          this.ev({ k: 'offering', n: off });
        }
      }
    }

    startRun(daily) {
      this.scene = 'run';
      // ежедневный забег: у всех в этот день одна и та же карта
      this.seed = daily ? G.Daily.seed(G.Daily.today()) : (Math.random() * 1e9) >>> 0;
      this.hard = !!this.save.hard && this.save.wins >= 1 && !daily; // ежедневный забег — у всех одинаковый
      this.endless = false;
      this.rs = { t0: this.time, kills: 0, items: 0, rooms: 0, bossHit: false, nohit: false, daily: !!daily, hard: this.hard, newAch: [] };
      this.floor = 1; this.usedItems = []; this.runReward = null; this.state = 'play';
      this.followers = [];
      for (const p of this.players) { this.resetPlayer(p); p.coins = 2 * this.workers('luck'); }
      this.room = null; this.pickups = [];
      this.genFloor();
      this.ev({ k: 'floor', f: 1 });
    }

    endRun(win) {
      const collected = this.players.reduce((s, p) => s + p.bones, 0);
      const deep = this.endless && this.rs && this.rs.banked; // после победы уже засчитано — добираем только новое
      let bonus = deep ? (this.floor - this.maxFloor) * 12 : win ? 30 : (this.floor - 1) * 5;
      const hb = this.hard ? collected + bonus : 0; // Испытание Пламени: награда ×2
      this.save.bones += collected + bonus + hb;
      if (!deep) this.save.runs++;
      this.save.best = Math.max(this.save.best, this.floor);
      if (this.endless) this.save.deep = Math.max(this.save.deep || 0, this.floor);
      if (win) this.save.wins++;
      const rs = this.rs || { kills: 0, items: 0, rooms: 0, t0: this.time, newAch: [] };
      rs.time = this.time - rs.t0; rs.won = !!win;
      let daily = null;
      if (rs.daily) daily = G.Daily.record(this.save, { win: !!win, f: this.floor, k: rs.kills, t: Math.round(rs.time) });
      this.checkAch();
      G.Save.write(this.save);
      this.runReward = { collected, bonus, hb, floor: this.floor, win: !!win, hard: this.hard ? 1 : 0, deep: this.endless ? 1 : 0, time: Math.round(rs.time), kills: rs.kills, items: rs.items, rooms: rs.rooms,
        ach: rs.newAch.slice(), daily: daily && { rec: daily.rec, streak: daily.streak, f: daily.best.f, k: daily.best.k, w: daily.best.win ? 1 : 0 } };
      this.afterRun = true;
    }

    goHub() { this.genHub(); this.rev++; }
    // После победы — спуститься глубже: этажи 4, 5, 6… пока все не падут
    descend() {
      if (this.state !== 'win' || this.endless) return;
      this.endless = true; this.state = 'play';
      if (this.rs) { this.rs.banked = true; this.rs.newAch = []; }
      for (const p of this.players) p.bones = 0; // уже в копилке культа
      this.runReward = null;
      this.nextFloor();
      this.ev({ k: 'deep', f: this.floor });
    }
    // Испытание Пламени у костра: после первой победы
    nearCampfire(p) { return G.dist(p.x, p.y, G.CAMPFIRE.x, G.CAMPFIRE.y) < 62; }
    toggleHard(p) {
      if (this.save.wins < 1) { this.ev({ k: 'deny', s: p.slot, why: 'hard' }); return; }
      this.save.hard = !this.save.hard;
      G.Save.write(this.save);
      this.ev({ k: 'hard', on: this.save.hard ? 1 : 0, s: p.slot, x: G.CAMPFIRE.x, y: G.CAMPFIRE.y });
    }
    // «Ещё раз»: через лагерь (подношения последователей) сразу в новый забег того же вида
    again() { const d = this.rs && this.rs.daily; this.genHub(); this.startRun(d); this.rev++; }

    // Проверить достижения; новые — в сохранение, награда сразу
    checkAch() {
      const s = this.save; s.ach = s.ach || [];
      let got = false;
      for (const a of G.ACH) {
        if (s.ach.includes(a.id) || !a.ok(s, this.rs)) continue;
        s.ach.push(a.id); got = true;
        if (a.bones) s.bones += a.bones;
        if (this.rs && this.scene === 'run') this.rs.newAch.push(a.id);
        this.ev({ k: 'ach', id: a.id });
      }
      if (got) G.Save.write(this.save);
    }

    nearFollower(p) {
      let best = null, bd = 36;
      for (const f of this.followers) { const d = G.dist(p.x, p.y, f.x, f.y); if (d < bd) { bd = d; best = f; } }
      return best;
    }
    nearMirror(p) {
      const M = G.MIRROR;
      return G.dist(p.x, p.y, (M.tx + M.w / 2) * T, (M.ty + M.h / 2) * T) < M.w * T * 0.5 + 38;
    }
    // Сменить работу последователя по кругу: отдых → постройки, где есть место
    cycleJob(p, f) {
      const sf = this.save.followers[f.si];
      if (!sf) return;
      const opts = [null, ...G.UPGRADES.filter((U) => this.upLvl(U.id) > 0).map((U) => U.id)];
      let i = opts.indexOf(sf.job || null);
      for (let k = 0; k < opts.length; k++) {
        i = (i + 1) % opts.length;
        const j = opts[i];
        if (j === null || this.workers(j) < this.upLvl(j)) break;
      }
      sf.job = opts[i] || undefined;
      G.Save.write(this.save);
      for (const q of this.players) this.resetPlayer(q);
      f.t = 0;
      this.ev({ k: 'job', s: p.slot, n: f.name, job: sf.job || null, x: f.x, y: f.y });
    }
    cycleClass(p) {
      const n = G.CLASSES.length;
      let i = p.cl || 0;
      for (let k = 0; k < n; k++) { i = (i + 1) % n; if (G.CLASSES[i].ok(this.save)) break; }
      p.cl = i;
      this.resetPlayer(p);
      this.rev++;
      const M = G.MIRROR;
      this.ev({ k: 'cls', s: p.slot, cl: i, x: (M.tx + M.w / 2) * T, y: (M.ty + M.h / 2) * T });
    }

    nearBuilding(p) {
      for (const U of G.UPGRADES) {
        const cx = (U.tx + U.w / 2) * T, cy = (U.ty + U.h / 2) * T;
        if (G.dist(p.x, p.y, cx, cy) < Math.max(U.w, U.h) * T * 0.5 + 38) return U;
      }
      return null;
    }

    buyUpgrade(p, U) {
      const lvl = this.upLvl(U.id);
      const bx = (U.tx + U.w / 2) * T, by = (U.ty + U.h / 2) * T;
      if (lvl >= U.cost.length) { this.ev({ k: 'deny', s: p.slot, why: 'max' }); return; }
      const cost = U.cost[lvl];
      if (this.save.bones < cost) { this.ev({ k: 'deny', s: p.slot, why: 'bones', need: cost - this.save.bones }); return; }
      this.save.bones -= cost;
      this.save.up[U.id] = lvl + 1;
      G.Save.write(this.save);
      for (const q of this.players) this.resetPlayer(q);
      this.rev++;
      this.ev({ k: 'upgrade', id: U.id, lvl: lvl + 1, x: bx, y: by, s: p.slot });
    }

    updateHub(dt) {
      for (const p of this.players) {
        if (p.useReq) {
          p.useReq = false;
          const f = this.nearFollower(p);
          if (f) this.cycleJob(p, f);
          else if (this.nearCampfire(p)) this.toggleHard(p);
          else if (this.nearMirror(p)) this.cycleClass(p);
          else { const U = this.nearBuilding(p); if (U) this.buyUpgrade(p, U); }
        }
      }
      // последователи
      for (const f of this.followers) {
        f.t -= dt;
        const job = (this.save.followers[f.si] || {}).job;
        const U = job && G.UPGRADES.find((u) => u.id === job);
        if (f.t <= 0) {
          if (U) { f.tx = (U.tx + U.w / 2) * T + (Math.random() - 0.5) * U.w * T; f.ty = (U.ty < 5 ? (U.ty + U.h) * T + 18 : U.ty * T - 14) + (Math.random() - 0.5) * 20; }
          else if (Math.random() < 0.45) { const a = Math.random() * Math.PI * 2; f.tx = G.CAMPFIRE.x + Math.cos(a) * 70; f.ty = G.CAMPFIRE.y + Math.sin(a) * 55; }
          else { f.tx = T * (1.5 + Math.random() * 16); f.ty = T * (2.5 + Math.random() * 6.5); }
          f.t = 3 + Math.random() * 5;
        }
        const dx = f.tx - f.x, dy = f.ty - f.y, d = Math.hypot(dx, dy);
        f.mv = d > 6 ? 1 : 0;
        if (f.mv) {
          const ox = f.x, oy = f.y;
          G.moveCircle(f, (dx / d) * 45 * dt, (dy / d) * 45 * dt, 9, this.solid);
          if (Math.hypot(f.x - ox, f.y - oy) < 45 * dt * 0.3) f.t = Math.min(f.t, 0.2); // застрял — новая цель
        }
      }
      // портал: все живые игроки в круге
      const alive = this.players.filter((p) => !p.off);
      const inside = alive.filter((p) => G.dist(p.x, p.y, G.PORTAL.x, G.PORTAL.y) < G.PORTAL.r);
      this.portalIn = inside.length;
      if (alive.length && inside.length === alive.length) {
        this.portalT += dt;
        if (this.portalT >= 2.5) { this.startRun(); }
      } else this.portalT = 0;
    }

    setInput(id, inp) {
      const p = this.playerById(id);
      if (!p) return;
      p.input = inp;
      p.a = Math.atan2(inp.ay, inp.ax);
      if (inp.tp === p.tp && !p.downed) {
        // Движение авторитетно у владельца (кооп — читерство не страшно), но держим в пределах комнаты
        p.vx = inp.vx || 0; p.vy = inp.vy || 0;
        p.x = G.clamp(inp.x, 10, G.RW * T - 10);
        p.y = G.clamp(inp.y, 10, G.RH * T - 10);
        p.rolling = !!inp.rl;
      }
      if (inp.uc !== undefined) { if (p.uc !== undefined && inp.uc !== p.uc) p.useReq = true; p.uc = inp.uc; }
    }

    // ---------- Генерация этажа ----------
    genFloor() {
      const r = G.rng(this.seed * 7 + this.floor * 1013);
      const np = Math.max(1, this.players.length);
      const target = 9 + this.floor * 2 + Math.min(2, np - 1);
      let rooms;
      for (let attempt = 0; attempt < 200; attempt++) {
        rooms = new Map();
        const key = (x, y) => x + ',' + y;
        const add = (x, y) => { rooms.set(key(x, y), { x, y, key: key(x, y), type: 'normal' }); };
        add(4, 4);
        const queue = [[4, 4]];
        const nbCount = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => rooms.has(key(x + dx, y + dy))).length;
        let guard = 0;
        while (queue.length && rooms.size < target && guard++ < 500) {
          const [cx, cy] = queue.shift();
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            if (rooms.size >= target) break;
            const nx = cx + dx, ny = cy + dy;
            if (nx < 0 || ny < 0 || nx > 8 || ny > 8) continue;
            if (rooms.has(key(nx, ny))) continue;
            if (nbCount(nx, ny) > 1) continue;
            if (r() < 0.5) continue;
            add(nx, ny); queue.push([nx, ny]);
          }
          if (!queue.length && rooms.size < target) { const all = [...rooms.values()]; const rr = all[Math.floor(r() * all.length)]; queue.push([rr.x, rr.y]); }
        }
        if (rooms.size < target) continue;
        // тупики
        const dead = [...rooms.values()].filter((rm) => !(rm.x === 4 && rm.y === 4) && nbCount(rm.x, rm.y) === 1);
        if (dead.length < (attempt < 150 ? 4 : 2)) continue;
        dead.sort((a, b) => (Math.abs(b.x - 4) + Math.abs(b.y - 4)) - (Math.abs(a.x - 4) + Math.abs(a.y - 4)));
        const bossRoom = dead[0];
        if (Math.abs(bossRoom.x - 4) + Math.abs(bossRoom.y - 4) < 3) continue;
        bossRoom.type = 'boss';
        dead[1].type = 'treasure';
        rooms.get('4,4').type = 'start';
        // особые комнаты в остальных тупиках
        const specials = ['shop'];
        if (r() < 0.65) specials.push('deal');
        if (r() < 0.7) specials.push('challenge');
        if (specials.length > 1 && r() < 0.5) specials.push(specials.splice(1, 1)[0]);
        dead.slice(2).forEach((rm, i) => { if (specials[i]) rm.type = specials[i]; });
        // тайная комната: пустая клетка рядом с несколькими комнатами (не у босса)
        const cand = [];
        for (let y = 0; y <= 8; y++) for (let x = 0; x <= 8; x++) {
          if (rooms.has(key(x, y))) continue;
          const nbs = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => rooms.get(key(x + dx, y + dy))).filter(Boolean);
          if (!nbs.length || nbs.some((m) => m.type !== 'normal' && m.type !== 'start')) continue;
          cand.push({ x, y, n: nbs.length + r() * 0.9 });
        }
        cand.sort((a, b) => b.n - a.n);
        if (cand.length) rooms.set(key(cand[0].x, cand[0].y), { x: cand[0].x, y: cand[0].y, key: key(cand[0].x, cand[0].y), type: 'secret' });
        break;
      }
      this.rooms = rooms;
      for (const rm of rooms.values()) this.buildRoom(rm, r);
      // одна клетка с пленником на этаж
      const normals = [...rooms.values()].filter((m) => m.type === 'normal');
      if (normals.length && this.save.followers.length < G.MAX_FOLLOWERS && r() < 0.85) {
        const cr = G.pick(normals, r);
        cr.cage = { x: 9 * T + T / 2, y: 5 * T + T / 2, f: G.genFollower(r), freed: false };
      }
      this.enterRoom('4,4', null);
    }

    buildRoom(rm, r) {
      const W = G.RW, H = G.RH;
      const g = new Array(W * H).fill(TILE.FLOOR);
      for (let x = 0; x < W; x++) { g[x] = TILE.WALL; g[(H - 1) * W + x] = TILE.WALL; }
      for (let y = 0; y < H; y++) { g[y * W] = TILE.WALL; g[y * W + W - 1] = TILE.WALL; }
      rm.doors = {};
      rm.secret = {};
      const PRI = ['boss', 'treasure', 'shop', 'deal', 'challenge', 'secret'];
      for (const [d, D] of Object.entries(G.DOORS)) {
        const nb = this.rooms.get((rm.x + D.dx) + ',' + (rm.y + D.dy));
        if (!nb) continue;
        if (nb.type === 'secret') { rm.secret[d] = 0; continue; } // трещина в стене
        g[D.ty * W + D.tx] = TILE.DOOR;
        rm.doors[d] = PRI.find((k) => k === nb.type || k === rm.type) || 'normal';
      }
      // камни: симметричные шаблоны
      if (rm.type === 'normal') {
        const pat = Math.floor(r() * 6);
        const setSym = (x, y) => {
          for (const [px, py] of [[x, y], [W - 1 - x, y], [x, H - 1 - y], [W - 1 - x, H - 1 - y]]) g[py * W + px] = TILE.ROCK;
        };
        if (pat === 1) { for (let x = 3; x <= 6; x++) setSym(x, 3); setSym(3, 4); }
        else if (pat === 2) { for (let x = 4; x <= 14; x += 3) for (let y = 3; y <= 7; y += 2) if (x !== 9 && y !== 5) g[y * W + x] = TILE.ROCK; }
        else if (pat === 3) { for (let x = 7; x <= 11; x++) { g[3 * W + x] = TILE.ROCK; g[7 * W + x] = TILE.ROCK; } }
        else if (pat === 4) { for (let i = 0; i < 4; i++) setSym(2 + Math.floor(r() * 6), 2 + Math.floor(r() * 3)); }
        else if (pat === 5) { setSym(4, 3); setSym(5, 3); setSym(4, 4); setSym(7, 2); }
        // свободный крест к дверям
        for (let x = 1; x < W - 1; x++) g[5 * W + x] = g[5 * W + x] === TILE.ROCK ? TILE.FLOOR : g[5 * W + x];
        for (let y = 1; y < H - 1; y++) g[y * W + 9] = g[y * W + 9] === TILE.ROCK ? TILE.FLOOR : g[y * W + 9];
        for (const D of Object.values(G.DOORS)) {
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const x = G.clamp(D.tx - D.dx + dx, 1, W - 2), y = G.clamp(D.ty - D.dy + dy, 1, H - 2);
            if (g[y * W + x] === TILE.ROCK) g[y * W + x] = TILE.FLOOR;
          }
        }
      }
      rm.grid = g.map((v) => String.fromCharCode(48 + v)).join('');
      rm.cleared = rm.type !== 'normal' && rm.type !== 'boss' && rm.type !== 'challenge';
      rm.visited = false;
      rm.seen = false;
      rm.pickups = [];
      rm.pedestals = [];
      rm.trap = false;
      // список врагов
      rm.spawns = [];
      if (rm.type === 'normal') {
        // достижимые клетки
        const reach = this.floodFill(rm.grid, 9, 5);
        const cells = [];
        for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
          if (!reach[y * W + x]) continue;
          let far = true;
          for (const D of Object.values(G.DOORS)) if (Math.abs(D.tx - x) + Math.abs(D.ty - y) < 5) far = false;
          if (far) cells.push([x, y]);
        }
        const np = Math.max(1, this.players.length);
        const n = 3 + Math.floor(this.floor * 0.8) + Math.floor(r() * 3) + (np - 1);
        rm.spawns = this.rollSpawns(cells, n, r, 1);
      }
      if (rm.type === 'challenge') {
        const reach = this.floodFill(rm.grid, 9, 5), all = [];
        for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) if (reach[y * W + x] && Math.abs(x - 9) + Math.abs(y - 5) > 3) all.push([x, y]);
        rm.waves = [0, 1, 2].map((i) => this.rollSpawns(all.slice(), 3 + this.floor + i, r, 2.5));
        rm.waveI = 0; rm.spawns = rm.waves[0];
      }
      const cy0 = 5 * T + T / 2 + 10;
      if (rm.type === 'shop') {
        const ids = this.freshItems(2, r);
        rm.pedestals.push({ x: 6 * T + T / 2, y: cy0, item: ids[0], taken: false, price: 15 });
        rm.pedestals.push({ x: 9 * T + T / 2, y: cy0, kind: 'heart', item: null, taken: false, price: 4 });
        rm.pedestals.push({ x: 12 * T + T / 2, y: cy0, item: ids[1], taken: false, price: 15 });
      }
      if (rm.type === 'deal') {
        const ids = this.freshItems(2, r);
        rm.pedestals.push({ x: 7 * T + T / 2, y: cy0, item: ids[0], taken: false, price: 2, cur: 'hp' });
        rm.pedestals.push({ x: 11 * T + T / 2, y: cy0, item: ids[1], taken: false, price: 2, cur: 'hp' });
      }
      if (rm.type === 'secret') {
        const k = 3 + Math.floor(r() * 3);
        for (let i = 0; i < k; i++) rm.pickups.push({ id: this.id(), ty: r() < 0.6 ? 'bone' : 'coin', x: 6 * T + i * 50, y: 3 * T + r() * 40 });
        if (r() < 0.45) rm.pedestals.push({ x: 9 * T + T / 2, y: cy0 + 30, item: this.freshItems(1, r)[0], taken: false });
        else { rm.pickups.push({ id: this.id(), ty: 'heart', x: 8 * T, y: 6 * T }); rm.pickups.push({ id: this.id(), ty: 'heart', x: 11 * T, y: 6 * T }); }
      }
      if (rm.type === 'boss') {
        const bt = G.BOSSES[(this.floor - 1) % G.BOSSES.length];
        rm.spawns.push({ ty: bt, x: 9 * T + T / 2, y: 4 * T });
      }
      if (rm.type === 'treasure') {
        const np = this.players.length;
        const cnt = (np >= 3 ? 3 : np === 2 ? 2 : 1) + (r() < 0.15 * this.workers('library') ? 1 : 0);
        this.freshItems(cnt, r).forEach((id, i) => rm.pedestals.push({ x: (9 + (i - (cnt - 1) / 2) * 3) * T + T / 2, y: 5 * T + T / 2 + 10, item: id, taken: false }));
      }
    }

    // Артефакты, которых ещё не было в этом забеге (с учётом библиотеки)
    itemPool() { const a = this.save.ach || []; return ITEM_IDS.filter((id) => (G.ITEMS[id].tier || 0) <= this.upLvl('library') && (!G.ITEMS[id].ach || a.includes(G.ITEMS[id].ach))); }
    freshItems(n, r = Math.random) {
      const pool = this.itemPool();
      const used = new Set(this.usedItems || []);
      const out = [];
      for (let i = 0; i < n; i++) {
        let id, tries = 0;
        do { id = G.pick(pool, r); tries++; } while (used.has(id) && tries < 40);
        used.add(id); out.push(id);
      }
      this.usedItems = [...used];
      return out;
    }

    // Пробить трещину в стене — открыть тайную комнату
    openSecret(d, quiet) {
      const rm = this.room, D = G.DOORS[d];
      if (!rm.secret || rm.secret[d] === undefined) return;
      delete rm.secret[d];
      const i = D.ty * G.RW + D.tx;
      rm.grid = rm.grid.slice(0, i) + String.fromCharCode(48 + TILE.DOOR) + rm.grid.slice(i + 1);
      rm.doors[d] = 'secret';
      const nb = this.rooms.get((rm.x + D.dx) + ',' + (rm.y + D.dy));
      if (nb) nb.seen = true;
      this.solid = G.makeSolid(rm.grid, this.isOpen(), false);
      this.solidFly = G.makeSolid(rm.grid, this.isOpen(), true);
      this.rev++;
      if (!quiet) { this.ev({ k: 'secret', x: D.tx * T + T / 2, y: D.ty * T + T / 2 }); this.save.secrets = (this.save.secrets || 0) + 1; this.checkAch(); }
    }
    hitWall(tx, ty, n = 1) {
      const rm = this.room;
      if (!rm.secret) return;
      for (const d in rm.secret) {
        const D = G.DOORS[d];
        if (D.tx !== tx || D.ty !== ty) continue;
        rm.secret[d] += n;
        this.ev({ k: 'crack', x: tx * T + T / 2, y: ty * T + T / 2 });
        if (rm.secret[d] >= 4) this.openSecret(d);
      }
    }

    // Случайные враги этажа в свободных клетках (cells изменяется)
    rollSpawns(cells, n, r, champK) {
      const pool = POOLS[Math.min(3, this.floor)];
      const champP = Math.min(0.4, (0.06 + 0.07 * (this.floor - 1)) * champK * (this.hard ? 1.8 : 1));
      const out = [];
      let turrets = 0;
      for (let i = 0; i < n && cells.length; i++) {
        const ci = Math.floor(r() * cells.length);
        const [x, y] = cells.splice(ci, 1)[0];
        let ty = G.pick(pool, r);
        if (ty === 'turret' && ++turrets > 2) ty = 'fly';
        out.push({ ty, x: x * T + T / 2, y: y * T + T / 2, ch: r() < champP ? 1 + Math.floor(r() * 3) : 0 });
      }
      return out;
    }

    floodFill(grid, sx, sy) {
      const W = G.RW, H = G.RH, seen = new Uint8Array(W * H);
      const st = [[sx, sy]];
      while (st.length) {
        const [x, y] = st.pop();
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const i = y * W + x;
        if (seen[i]) continue;
        if (grid.charCodeAt(i) - 48 !== TILE.FLOOR) continue;
        seen[i] = 1;
        st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }
      return seen;
    }

    // ---------- Переходы между комнатами ----------
    enterRoom(key, fromDir) {
      if (this.room) this.room.pickups = this.pickups; // подобранное в прошлой комнате сохраняем
      const rm = this.rooms.get(key);
      this.room = rm;
      if (!rm.visited && ['shop', 'deal', 'challenge', 'secret'].includes(rm.type)) this.ev({ k: 'special', ty: rm.type });
      rm.visited = true; rm.seen = true;
      for (const [d, D] of Object.entries(G.DOORS)) {
        const nb = this.rooms.get((rm.x + D.dx) + ',' + (rm.y + D.dy));
        if (nb && rm.doors[d]) nb.seen = true;
      }
      this.bullets = [];
      this.enemies = [];
      this.pickups = rm.pickups || [];
      this.boss = null;
      if (!rm.cleared) {
        for (const s of rm.spawns) this.spawnEnemy(s.ty, s.x, s.y, 0.7, s.ch);
        if (rm.type === 'boss') { this.ev({ k: 'boss', n: EDEF[rm.spawns[0].ty].name }); if (this.rs) this.rs.bossHit = false; }
        if (rm.waves) this.ev({ k: 'wave', n: 1, of: rm.waves.length });
      }
      if (fromDir && rm.secret && rm.secret[fromDir] !== undefined) this.openSecret(fromDir, true); // вышли из тайной комнаты
      this.solid = G.makeSolid(rm.grid, this.isOpen(), false);
      this.solidFly = G.makeSolid(rm.grid, this.isOpen(), true);
      this.placePlayers(fromDir);
      this.rev++;
      this.ev({ k: 'room' });
    }

    isOpen() { return this.room.cleared || (this.enemies.length === 0 && !this.room.waves); }

    placePlayers(fromDir) {
      // fromDir — сторона, через которую вошли в новую комнату
      let bx = 9 * T + T / 2, by = 5 * T + T / 2, ox = 1, oy = 0;
      if (fromDir) {
        const D = G.DOORS[fromDir];
        bx = D.tx * T + T / 2 - D.dx * T * 1.2;
        by = D.ty * T + T / 2 - D.dy * T * 1.2;
        if (D.dx === 0) { ox = 1; oy = 0; } else { ox = 0; oy = 1; }
      }
      const n = this.players.length;
      this.players.forEach((p, i) => {
        const o = (i - (n - 1) / 2) * 34;
        p.x = bx + ox * o; p.y = by + oy * o;
        p.vx = p.vy = 0;
        p.tp++;
        p.inv = Math.max(p.inv, 0.6);
      });
    }

    spawnEnemy(ty, x, y, delay = 0, champ = 0) {
      const d = EDEF[ty];
      const np = Math.max(1, this.players.length);
      let scale = d.boss ? (1 + 0.2 * (this.floor - 1)) * (1 + 0.45 * (np - 1)) : (1 + 0.35 * (this.floor - 1)) * (1 + 0.25 * (np - 1));
      if (champ === 1) scale *= 2.1; else if (champ) scale *= 1.35;
      if (this.hard) scale *= 1.45; // Испытание Пламени
      const e = {
        id: this.id(), ty, x, y, vx: 0, vy: 0, r: champ === 1 ? Math.round(d.r * 1.18) : d.r, hp: d.hp * scale, maxHp: d.hp * scale,
        a: 0, st: 'i', t: delay + Math.random() * 0.6, flash: 0, spawn: delay, h: 0, phase: 0, cd: 1.5, step: 0, champ, fa: Math.random() * 6.28,
      };
      if (ty === 'turret') e.t = delay + 1 + Math.random() * 1.2;
      this.enemies.push(e);
      if (d.boss) this.boss = e;
      return e;
    }

    // ---------- Главный шаг ----------
    update(dt) {
      this.tick++; this.time += dt;
      if (this.state !== 'play') return;
      if (this.scene === 'hub') { this.updatePlayers(dt); this.updateBullets(dt); if (this.scene === 'hub') this.updateHub(dt); return; }
      const rm = this.room;
      const wasOpen = this.isOpen();

      this.updatePlayers(dt);
      for (const e of this.enemies) this.updateEnemy(e, dt);
      this.separateEnemies();
      this.updateBullets(dt);
      this.updatePickups();

      // убираем мёртвых
      const dead = this.enemies.filter((e) => e.hp <= 0);
      if (dead.length) {
        for (const e of dead) this.killEnemy(e);
        this.enemies = this.enemies.filter((e) => e.hp > 0);
      }
      if (!rm.cleared && this.enemies.length === 0) {
        if (rm.waves && rm.waveI < rm.waves.length - 1) {
          rm.waveI++;
          for (const s of rm.waves[rm.waveI]) this.spawnEnemy(s.ty, s.x, s.y, 0.8, s.ch);
          this.ev({ k: 'wave', n: rm.waveI + 1, of: rm.waves.length });
        } else this.clearRoom();
      }
      if (wasOpen !== this.isOpen()) {
        this.solid = G.makeSolid(rm.grid, this.isOpen(), false);
        this.solidFly = G.makeSolid(rm.grid, this.isOpen(), true);
        this.rev++;
      }
      this.checkDoors();
    }

    alivePlayers() { return this.players.filter((p) => !p.downed); }

    nearestPlayer(x, y) {
      let best = null, bd = 1e9;
      for (const p of this.players) {
        if (p.downed || p.off) continue;
        const d = (p.x - x) ** 2 + (p.y - y) ** 2;
        if (d < bd) { bd = d; best = p; }
      }
      return best;
    }

    updatePlayers(dt) {
      for (const p of this.players) {
        p.inv = Math.max(0, p.inv - dt);
        if (p.off) continue;
        if (p.downed) {
          // воскрешение: живой товарищ стоит рядом
          const helper = this.players.find((q) => !q.downed && !q.off && G.dist(q.x, q.y, p.x, p.y) < 46);
          if (helper) {
            p.revive += dt / 1.6;
            if (p.revive >= 1) {
              p.downed = false; p.revive = 0; p.hp = 2; p.inv = 2; p.tp++;
              this.ev({ k: 'revive', x: p.x, y: p.y, s: p.slot });
              this.rev++;
            }
          } else p.revive = Math.max(0, p.revive - dt * 0.5);
          continue;
        }
        // стрельба
        const s = p.stats;
        p.fireCd -= dt;
        const base = Math.atan2(p.input.ay, p.input.ax);
        const firing = p.input.fire && !p.rolling;
        p.beam = 0; p.beamB = 0;
        if (s.beam) {
          if (firing) this.beamTick(p, base, dt);
        } else if (s.charge) {
          const need = Math.max(0.5, s.delay * 2.4);
          if (firing) p.charge = Math.min(1, (p.charge || 0) + dt / need);
          else if (p.charge > 0) {
            if (p.charge >= 0.2) this.shootPattern(p, base, 1 + 3.2 * p.charge, { big: p.charge });
            p.charge = 0;
          }
        } else if (firing && p.fireCd <= 0) {
          p.fireCd = s.delay;
          this.shootPattern(p, base, 1, null);
        }
        if (p.echoQ && p.echoQ.length) {
          for (const q of p.echoQ) q.t -= dt;
          while (p.echoQ.length && p.echoQ[0].t <= 0) { const q = p.echoQ.shift(); this.volley(p, q.a, 0.7 * q.mul, q.opt); }
        }
        // мотыльки
        if (s.moths) {
          p.mothCd = (p.mothCd || 0) - dt;
          const sting = p.mothCd <= 0;
          if (sting) p.mothCd = 0.25;
          for (let i = 0; i < s.moths; i++) {
            const a = this.time * 3 + (i / s.moths) * Math.PI * 2;
            const mx = p.x + Math.cos(a) * 42, my = p.y - 6 + Math.sin(a) * 32;
            for (const b of this.bullets) if (!b.o && !b.dead && G.dist(mx, my, b.x, b.y) < b.r + 10) { b.dead = 1; }
            if (sting) for (const e of this.enemies) {
              if (e.spawn > 0 || G.hidden(e) || (e.st === 'j' && e.h > 30)) continue;
              if (G.dist(mx, my, e.x, e.y) < e.r + 9) { e.hp -= s.dmg * 0.5; e.flash = 0.08; e.lastPid = p.id; }
            }
          }
        }
        // спутники
        if (s.fam > 0) {
          p.famCd -= dt;
          if (p.famCd <= 0 && this.enemies.length) {
            p.famCd = 0.9;
            for (let i = 0; i < s.fam; i++) {
              const fa = this.time * 2.5 + (i / s.fam) * Math.PI * 2;
              const fx = p.x + Math.cos(fa) * 34, fy = p.y - 10 + Math.sin(fa) * 26;
              let tgt = null, bd = 1e9;
              for (const e of this.enemies) { const d = G.dist(fx, fy, e.x, e.y); if (d < bd && e.spawn <= 0) { bd = d; tgt = e; } }
              if (!tgt) break;
              const a = Math.atan2(tgt.y - fy, tgt.x - fx);
              this.bullets.push({ id: this.id(), x: fx, y: fy, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, r: 5, life: 1, dmg: 2.5 + this.floor * 0.5, o: 1, pid: p.id, c: 7, pierce: false, homing: 0, bounce: 0, hit: [] });
            }
          }
        }
        // контакт с врагами
        for (const e of this.enemies) {
          if (e.spawn > 0 || (e.st === 'j' && e.h > 20) || G.hidden(e)) continue;
          if (G.dist(p.x, p.y, e.x, e.y) < G.PLAYER_R + e.r * 0.8) this.hurtPlayer(p, EDEF[e.ty].dmg, e.x, e.y);
        }
      }
    }

    // Полный выстрел: залп + зеркало + эхо + венец
    shootPattern(p, base, mul, opt) {
      const s = p.stats;
      this.volley(p, base, mul, opt);
      if (s.back) this.volley(p, base + Math.PI, mul, opt);
      if (s.echo) (p.echoQ = p.echoQ || []).push({ t: 0.13, a: base, mul, opt });
      p.shotN = (p.shotN || 0) + 1;
      if (s.ring && p.shotN % 6 === 0) for (let i = 0; i < 8; i++) this.playerBullet(p, base + (i * Math.PI) / 4, 0.8);
      this.ev({ k: 'shoot', s: p.slot, big: opt && opt.big ? 1 : 0 });
    }

    // Залп с учётом мультивыстрела
    volley(p, base, mul = 1, opt = null) {
      const s = p.stats;
      const spread = s.multi > 1 ? 0.17 : 0;
      for (let i = 0; i < s.multi; i++) this.playerBullet(p, base + (i - (s.multi - 1) / 2) * spread, mul, opt);
    }

    // Луч: проверка стен, урон всем врагам на линии каждые 0.1 с
    beamRay(p, a) {
      const s = p.stats;
      const len = Math.min(620, s.range * s.shotSpeed * 0.9 + 80);
      const ox = p.x + Math.cos(a) * 18, oy = p.y - 6 + Math.sin(a) * 14;
      let L = 0;
      for (; L < len; L += 6) {
        const tx = Math.floor((ox + Math.cos(a) * L) / T), ty = Math.floor((oy + Math.sin(a) * L) / T);
        const tile = (tx < 0 || ty < 0 || tx >= G.RW || ty >= G.RH) ? TILE.WALL : this.room.grid.charCodeAt(ty * G.RW + tx) - 48;
        if (s.spectral ? (tile === TILE.WALL || tile === TILE.DOOR) : tile !== TILE.FLOOR) return { ox, oy, L, tx, ty, wall: tile === TILE.WALL };
      }
      return { ox, oy, L };
    }

    beamTick(p, base, dt) {
      const s = p.stats;
      const rays = [base];
      if (s.back) rays.push(base + Math.PI);
      const res = rays.map((a) => ({ a, ...this.beamRay(p, a) }));
      p.beam = Math.round(res[0].L); p.beamB = res[1] ? Math.round(res[1].L) : 0;
      p.beamCd = (p.beamCd || 0) - dt;
      if (p.beamCd > 0) return;
      p.beamCd = 0.1;
      p.beamN = (p.beamN || 0) + 1;
      const n = p.beamN;
      const width = 8 + s.size * 0.8 + (s.multi - 1) * 5;
      const dmg = ((s.dmg * 0.1) / s.delay) * 0.9 * (s.charge ? 1.25 : 1) * Math.pow(s.multi, 0.5) * (s.echo ? 1.3 : 1);
      for (const r of res) {
        if (r.wall && n % 4 === 0) this.hitWall(r.tx, r.ty);
        const dx = Math.cos(r.a), dy = Math.sin(r.a);
        for (const e of this.enemies) {
          if (e.spawn > 0 || e.hp <= 0 || G.hidden(e) || (e.st === 'j' && e.h > 30)) continue;
          const t = G.clamp((e.x - r.ox) * dx + (e.y - r.oy) * dy, 0, r.L);
          if (G.dist(e.x, e.y, r.ox + dx * t, r.oy + dy * t) > e.r + width / 2) continue;
          if (this.shieldBlock(e, dx, dy)) { if (n % 3 === 0) this.ev({ k: 'block', x: e.x - dx * e.r, y: e.y - dy * e.r }); continue; }
          const crit = s.crit > 0 && Math.random() < s.crit;
          this.bulletHit({
            x: e.x, y: e.y, vx: dx * 400, vy: dy * 400, r: width / 2, dmg: dmg * (crit ? 3 : 1), crit, c: p.slot, pid: p.id, o: 1, hit: [],
            frost: s.frost, poison: s.poison, boom: s.boom && n % 5 === 0, chain: n % 4 === 0 ? s.chain : 0, magnet: s.magnet && n % 5 === 0,
            split: 0, quiet: n % 3 !== 0,
          }, e);
        }
      }
      if (n % 2 === 0) this.ev({ k: 'beam', s: p.slot });
    }

    playerBullet(p, a, mul = 1, opt = null) {
      const s = p.stats;
      const crit = s.crit > 0 && Math.random() < s.crit;
      const b = {
        id: this.id(), x: p.x + Math.cos(a) * 20, y: p.y - 6 + Math.sin(a) * 16,
        vx: Math.cos(a) * s.shotSpeed + p.vx * 0.15, vy: Math.sin(a) * s.shotSpeed + p.vy * 0.15,
        r: s.size * (crit ? 1.35 : 1), life: s.range * (s.boomer ? 1.6 : 1), dmg: s.dmg * mul * (crit ? 3 : 1), o: 1, pid: p.id, c: p.slot,
        pierce: s.pierce || !!s.boomer, homing: s.homing, bounce: s.bounce, hit: [],
        frost: s.frost, poison: s.poison, boom: s.boom, chain: s.chain, wiggle: s.wiggle, boomer: s.boomer,
        split: s.split, comet: s.comet, spectral: s.spectral, crit, magnet: s.magnet,
      };
      if (opt && opt.big) { b.r *= 1 + opt.big * 1.3; b.pierce = true; b.life *= 1.25; b.big = 1; }
      b.life0 = b.life; b.dmg0 = b.dmg; b.sp0 = s.shotSpeed; b.r0 = b.r;
      if (b.wiggle) { b.bx = b.x; b.by = b.y; b.wt = 0; }
      this.bullets.push(b);
      return b;
    }

    // Битовая маска эффектов снаряда для отрисовки
    bulletFx(b) {
      return (b.frost ? 1 : 0) | (b.poison ? 2 : 0) | (b.boom ? 4 : 0) | (b.chain ? 8 : 0) | (b.crit ? 16 : 0) | (b.spectral ? 32 : 0) | (b.comet ? 64 : 0) | (b.boomer ? 128 : 0) | (b.big ? 256 : 0);
    }

    // Урон врагу от снаряда игрока + эффекты попадания
    bulletHit(b, e) {
      e.hp -= b.dmg; e.flash = 0.08; e.lastPid = b.pid;
      if (b.magnet) {
        for (const o of this.enemies) {
          if (EDEF[o.ty].boss || o.spawn > 0) continue;
          const d = G.dist(o.x, o.y, b.x, b.y);
          if (d < 130 && d > 4) { const k = Math.min(d - 4, 40) / d; G.moveCircle(o, (b.x - o.x) * k, (b.y - o.y) * k, o.r * 0.8, EDEF[o.ty].fly ? this.solidFly : this.solid); }
        }
        this.ev({ k: 'mag', x: b.x, y: b.y });
      }
      if (b.frost) e.slow = 2;
      if (b.poison) { e.poison = 3; e.pdmg = Math.max(e.pdmg || 0, b.dmg * 0.3); }
      if (b.boom) {
        const R = 58 + b.r * 2;
        for (const o of this.enemies) if (o !== e && o.spawn <= 0 && G.dist(o.x, o.y, b.x, b.y) < R + o.r * 0.5) { o.hp -= b.dmg * 0.6; o.flash = 0.08; }
        this.ev({ k: 'boom', x: b.x, y: b.y, r: R });
      }
      if (b.chain) {
        const pts = [[Math.round(e.x), Math.round(e.y)]];
        let from = e; const used = new Set([e.id]);
        for (let i = 0; i < b.chain; i++) {
          let best = null, bd = 170;
          for (const o of this.enemies) { if (used.has(o.id) || o.spawn > 0 || o.hp <= 0) continue; const d = G.dist(from.x, from.y, o.x, o.y); if (d < bd) { bd = d; best = o; } }
          if (!best) break;
          used.add(best.id); best.hp -= b.dmg * 0.5; best.flash = 0.08;
          pts.push([Math.round(best.x), Math.round(best.y)]); from = best;
        }
        if (pts.length > 1) this.ev({ k: 'zap', pts });
      }
      if (b.split && !b.child) this.splitBullet(b);
      if (!b.quiet || b.crit) this.ev({ k: 'hit', x: b.x, y: b.y, c: b.c, cr: b.crit ? 1 : 0 });
    }

    // Щитоносец отражает снаряды, летящие ему в лицо
    shieldBlock(e, vx, vy) {
      if (e.ty !== 'shield') return false;
      const from = Math.atan2(-vy, -vx);
      return Math.abs(G.angNorm(from - e.fa)) < 1.05;
    }

    splitBullet(b) {
      if (!b.split || b.child) return;
      b.split = 0;
      const a0 = Math.atan2(b.vy, b.vx);
      for (let i = 0; i < 4; i++) {
        const a = a0 + Math.PI / 4 + (i * Math.PI) / 2;
        this.bullets.push({ ...b, id: this.id(), vx: Math.cos(a) * 330, vy: Math.sin(a) * 330, r: Math.max(3, b.r * 0.55), life: 0.35, dmg: b.dmg * 0.4,
          child: 1, split: 0, boom: 0, wiggle: 0, boomer: 0, ret: 0, comet: 0, pierce: false, hit: [...b.hit], _new: 1 });
      }
    }

    hurtPlayer(p, dmg, sx, sy) {
      if (p.inv > 0 || p.rolling || p.downed || p.off || this.state !== 'play') return;
      p.hp -= dmg;
      p.inv = 1.0;
      if (this.rs && this.room && this.room.type === 'boss') this.rs.bossHit = true;
      const a = Math.atan2(p.y - sy, p.x - sx);
      this.ev({ k: 'hurt', id: p.id, x: p.x, y: p.y, kx: Math.cos(a) * 420, ky: Math.sin(a) * 420 });
      if (p.hp <= 0) {
        p.hp = 0; p.downed = true; p.revive = 0;
        this.ev({ k: 'down', x: p.x, y: p.y, s: p.slot });
        if (this.players.every((q) => q.downed || q.off)) this.gameOver();
      }
    }

    gameOver() {
      if (this.scene === 'hub') return;
      this.state = 'over';
      this.endRun(false);
      this.ev({ k: 'over' });
    }

    // ---------- ИИ врагов ----------
    updateEnemy(e, dt) {
      const d = EDEF[e.ty];
      e.flash = Math.max(0, e.flash - dt);
      if (e.spawn > 0) { e.spawn -= dt; return; }
      // статусы: яд и замедление
      if (e.poison > 0) {
        e.poison -= dt; e.ptick = (e.ptick || 0) - dt;
        if (e.ptick <= 0) { e.ptick = 0.5; e.hp -= e.pdmg; e.flash = 0.05; this.ev({ k: 'ptick', x: e.x, y: e.y }); }
        if (e.poison <= 0) e.pdmg = 0;
      }
      if (e.slow > 0) { e.slow -= dt; dt *= 0.5; }
      if (e.haste > 0) { e.haste -= dt; dt *= 1.45; }
      if (e.champ === 2) dt *= 1.35;
      const tg = this.nearestPlayer(e.x, e.y);
      if (tg) e.a = Math.atan2(tg.y - e.y, tg.x - e.x);
      const solid = d.fly ? this.solidFly : this.solid;
      const mv = (dx, dy) => G.moveCircle(e, dx, dy, e.r * 0.8, solid);
      e.t -= dt;
      switch (e.ty) {
        case 'slime': case 'spore': {
          if (e.st === 'h') {
            mv(e.vx * dt, e.vy * dt);
            if (e.t <= 0) { e.st = 'i'; e.t = 0.35 + Math.random() * 0.5; }
          } else if (e.t <= 0 && tg) {
            const a = e.a + (Math.random() - 0.5) * 0.8;
            const sp = d.spd * 2.3;
            e.vx = Math.cos(a) * sp; e.vy = Math.sin(a) * sp;
            e.st = 'h'; e.t = 0.42;
          }
          break;
        }
        case 'fly': {
          if (!tg) break;
          const wob = Math.sin(this.time * 4 + e.id) * 1.2;
          const a = e.a + wob * 0.6;
          e.vx = G.lerp(e.vx, Math.cos(a) * d.spd, dt * 3);
          e.vy = G.lerp(e.vy, Math.sin(a) * d.spd, dt * 3);
          mv(e.vx * dt, e.vy * dt);
          break;
        }
        case 'spitter': {
          if (e.st === 'w') {
            if (e.t <= 0) {
              const spd = 210 + this.floor * 15;
              const n = this.floor >= 2 ? 3 : 1;
              for (let i = 0; i < n; i++) this.ebullet(e.x, e.y + 2, e.a + (i - (n - 1) / 2) * 0.25, spd, 4);
              this.ev({ k: 'eshoot', x: e.x, y: e.y });
              e.st = 's'; e.t = 0.3;
            }
          } else if (e.st === 's') { if (e.t <= 0) { e.st = 'i'; e.t = 1.6 + Math.random() * 1.2; } }
          else {
            if (!e.wd || Math.random() < dt * 0.5) e.wd = Math.random() * Math.PI * 2;
            mv(Math.cos(e.wd) * d.spd * dt, Math.sin(e.wd) * d.spd * dt);
            if (e.t <= 0 && tg) { e.st = 'w'; e.t = 0.55; }
          }
          break;
        }
        case 'charger': {
          if (e.st === 'c') {
            if (mv(e.vx * dt, e.vy * dt)) { e.st = 'z'; e.t = 0.8; this.ev({ k: 'thud', x: e.x, y: e.y }); }
            if (e.t <= 0) { e.st = 'i'; e.t = 0.5; }
          } else if (e.st === 'w') {
            if (e.t <= 0) { e.st = 'c'; e.t = 1.6; }
          } else if (e.st === 'z') {
            if (e.t <= 0) { e.st = 'i'; e.t = 0.6; }
          } else {
            if (!e.wd || Math.random() < dt * 0.7) e.wd = Math.random() * Math.PI * 2;
            if (mv(Math.cos(e.wd) * d.spd * dt, Math.sin(e.wd) * d.spd * dt)) e.wd += Math.PI;
            if (tg && e.t <= 0) {
              const dx = tg.x - e.x, dy = tg.y - e.y;
              let dir = null;
              if (Math.abs(dy) < 26) dir = [Math.sign(dx), 0];
              else if (Math.abs(dx) < 26) dir = [0, Math.sign(dy)];
              if (dir) {
                const sp = 360 + this.floor * 20;
                e.vx = dir[0] * sp; e.vy = dir[1] * sp;
                e.a = Math.atan2(dir[1], dir[0]);
                e.st = 'w'; e.t = 0.35;
                this.ev({ k: 'charge', x: e.x, y: e.y });
              }
            }
          }
          break;
        }
        case 'shield': {
          // медленно поворачивается щитом к цели — заходите сбоку или со спины
          if (tg) e.fa += G.clamp(G.angNorm(e.a - e.fa), -1.5 * dt, 1.5 * dt);
          e.a = e.fa;
          if (tg && G.dist(e.x, e.y, tg.x, tg.y) > 30) mv(Math.cos(e.fa) * d.spd * dt, Math.sin(e.fa) * d.spd * dt);
          break;
        }
        case 'mole': {
          if (e.st === 'i' || e.st === 'u') { // под землёй: неуязвим, ползёт к цели
            e.st = 'u';
            if (tg) mv(Math.cos(e.a) * d.spd * dt, Math.sin(e.a) * d.spd * dt);
            if (e.t <= 0 || (tg && G.dist(e.x, e.y, tg.x, tg.y) < 60 && e.t < 1.2)) { e.st = 'e'; e.t = 0.6; this.ev({ k: 'dig', x: e.x, y: e.y }); }
          } else if (e.st === 'e') { // выныривает (видно бугорок)
            if (e.t <= 0) {
              e.st = 'o'; e.t = 1.5;
              const n = this.floor >= 3 ? 8 : 6;
              this.ring(e.x, e.y, n, 170 + this.floor * 15, Math.random(), 6, -1);
              this.ev({ k: 'eshoot', x: e.x, y: e.y });
            }
          } else if (e.st === 'o') { if (e.t <= 0) { e.st = 'b'; e.t = 0.4; } }
          else if (e.st === 'b') { if (e.t <= 0) { e.st = 'u'; e.t = 1.6 + Math.random(); } }
          break;
        }
        case 'splitter': {
          if (e.st === 'h') {
            mv(e.vx * dt, e.vy * dt);
            if (e.t <= 0) { e.st = 'i'; e.t = 0.6 + Math.random() * 0.5; }
          } else if (e.t <= 0 && tg) {
            const a = e.a + (Math.random() - 0.5) * 0.6;
            e.vx = Math.cos(a) * d.spd * 2.4; e.vy = Math.sin(a) * d.spd * 2.4;
            e.st = 'h'; e.t = 0.5;
          }
          break;
        }
        case 'priest': {
          // держится подальше и колдует: лечит и ускоряет союзников
          if (tg) {
            const dd = G.dist(e.x, e.y, tg.x, tg.y);
            const away = dd < 230 ? -1 : dd > 320 ? 1 : 0;
            if (!e.wd || Math.random() < dt * 0.8) e.wd = Math.random() * Math.PI * 2;
            let vx = Math.cos(e.wd) * 0.5 + Math.cos(e.a) * away, vy = Math.sin(e.wd) * 0.5 + Math.sin(e.a) * away;
            const l = Math.hypot(vx, vy) || 1;
            if (mv((vx / l) * d.spd * dt, (vy / l) * d.spd * dt)) e.wd += Math.PI;
          }
          if (e.st === 'w') {
            if (e.t <= 0) {
              const pts = [];
              for (const o of this.enemies) {
                if (o === e || o.hp <= 0 || o.spawn > 0 || G.dist(o.x, o.y, e.x, e.y) > 240) continue;
                o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.3); o.haste = 3.5;
                pts.push([Math.round(o.x), Math.round(o.y)]);
              }
              this.ev({ k: 'cast', x: e.x, y: e.y, pts });
              e.st = 'i'; e.t = 3.2 + Math.random();
            }
          } else if (e.t <= 0) { e.st = 'w'; e.t = 0.9; }
          break;
        }
        case 'turret': {
          if (e.st === 'w') {
            if (e.t <= 0) {
              const n = this.floor >= 2 ? 5 : 3;
              for (let i = 0; i < n; i++) this.ebullet(e.x, e.y - 6, e.a + (i - (n - 1) / 2) * 0.22, 190 + this.floor * 15, 5);
              this.ev({ k: 'eshoot', x: e.x, y: e.y });
              e.st = 'i'; e.t = 2.2 + Math.random() * 0.6;
            }
          } else if (e.t <= 0 && tg) { e.st = 'w'; e.t = 0.6; }
          break;
        }
        case 'bloom': this.bossBloom(e, dt, tg, mv); break;
        case 'shepherd': this.bossShepherd(e, dt, tg, mv); break;
        case 'brood': this.bossBrood(e, dt, tg, mv); break;
        case 'wisp': {
          // огонёк: петляет к цели, гаснет и вспыхивает рядом, выпуская кольцо искр
          if (e.st === 't') {
            if (e.t <= 0) {
              if (tg) for (let k = 0; k < 10; k++) {
                const a = Math.random() * Math.PI * 2, dd = 130 + Math.random() * 70;
                const x = G.clamp(tg.x + Math.cos(a) * dd, T * 1.5, (G.RW - 1.5) * T), y = G.clamp(tg.y + Math.sin(a) * dd, T * 1.5, (G.RH - 1.5) * T);
                if (!this.solidFly(Math.floor(x / T), Math.floor(y / T))) { e.x = x; e.y = y; break; }
              }
              e.st = 'i'; e.t = 2.2 + Math.random() * 1.2;
              this.ring(e.x, e.y, 5, 150 + this.floor * 8, Math.random(), 5);
              this.ev({ k: 'eshoot', x: e.x, y: e.y });
            }
          } else {
            if (tg) {
              const a = e.a + Math.sin(this.time * 5 + e.id) * 0.9;
              e.vx = G.lerp(e.vx, Math.cos(a) * d.spd, dt * 2.5); e.vy = G.lerp(e.vy, Math.sin(a) * d.spd, dt * 2.5);
              mv(e.vx * dt, e.vy * dt);
            }
            if (e.t <= 0 && tg) { e.st = 't'; e.t = 0.45; }
          }
          break;
        }
        case 'bomber': {
          // пороховой жук: бежит к цели, у самой цели поджигает фитиль и взрывается
          if (e.st === 'w') {
            if (e.t <= 0) {
              this.ring(e.x, e.y, 10, 210, Math.random(), 7);
              this.ev({ k: 'thud', x: e.x, y: e.y, big: 1 });
              for (const p of this.alivePlayers()) if (G.dist(p.x, p.y, e.x, e.y) < 62) this.hurtPlayer(p, 1, e.x, e.y);
              e.hp = 0; e.lastPid = 0;
            }
          } else if (tg) {
            const dd = G.dist(e.x, e.y, tg.x, tg.y);
            if (dd < 78) { e.st = 'w'; e.t = 0.85; this.ev({ k: 'charge', x: e.x, y: e.y }); }
            else if (mv(Math.cos(e.a) * d.spd * dt, Math.sin(e.a) * d.spd * dt)) e.a += 0.8;
          }
          break;
        }
      }
    }

    ebullet(x, y, a, spd, c = 4, r = 7) {
      if (this.hard) spd *= 1.15;
      this.bullets.push({ id: this.id(), x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r, life: 4, dmg: 1, o: 0, c, hit: [] });
    }
    ring(x, y, n, spd, off = 0, c = 5, gap = -1) {
      for (let i = 0; i < n; i++) {
        if (gap >= 0 && Math.abs(i - gap) <= 1) continue;
        this.ebullet(x, y, off + (i / n) * Math.PI * 2, spd, c, 8);
      }
    }

    bossBloom(e, dt, tg, mv) {
      const rage = e.hp < e.maxHp * 0.5 ? 1 : 0;
      const fl = this.floor;
      if (e.st === 'i') {
        if (tg) { const a = e.a; mv(Math.cos(a) * 35 * dt, Math.sin(a) * 35 * dt); }
        if (e.t <= 0) {
          const moves = ['a', 's', 'j', 'a', 'summon'];
          const m = moves[e.step++ % moves.length];
          if (m === 'summon') {
            if (this.enemies.length < 6) {
              for (let i = 0; i < 2 + rage; i++) this.spawnEnemy('spore', e.x + (Math.random() - 0.5) * 80, e.y + 40, 0.3);
              this.ev({ k: 'roar' });
            }
            e.t = 1.2;
          } else { e.st = m; e.t = m === 'a' ? 0.6 : m === 's' ? 2.4 : 0.9; e.cd = 0; e.phase = 0; if (m === 'j') { e.tx = tg ? tg.x : e.x; e.ty2 = tg ? tg.y : e.y; e.sx = e.x; e.sy = e.y; } }
        }
      } else if (e.st === 'a') { // кольца шипов
        if (e.t <= 0) {
          this.ring(e.x, e.y, 12 + fl * 2 + rage * 4, 170 + rage * 30, e.phase * 0.25, 5);
          this.ev({ k: 'eshoot', x: e.x, y: e.y });
          e.phase++;
          if (e.phase < 2 + rage) e.t = 0.45; else { e.st = 'i'; e.t = 1.0 - rage * 0.3; }
        }
      } else if (e.st === 's') { // спираль
        e.cd -= dt;
        if (e.cd <= 0) {
          e.cd = 0.09 - rage * 0.02;
          e.phase += 0.33;
          for (let k = 0; k < 2 + rage; k++) this.ebullet(e.x, e.y, e.phase + (k * Math.PI * 2) / (2 + rage), 160, 6, 7);
          this.ev({ k: 'eshoot', x: e.x, y: e.y });
        }
        if (e.t <= 0) { e.st = 'i'; e.t = 1.0; }
      } else if (e.st === 'j') { // прыжок
        const p = 1 - e.t / 0.9;
        e.h = Math.sin(p * Math.PI) * 160;
        e.x = G.lerp(e.sx, e.tx, p); e.y = G.lerp(e.sy, e.ty2, p);
        e.x = G.clamp(e.x, T + e.r, (G.RW - 1) * T - e.r); e.y = G.clamp(e.y, T + e.r, (G.RH - 1) * T - e.r);
        if (e.t <= 0) {
          e.h = 0; e.st = 'i'; e.t = 1.1;
          this.ring(e.x, e.y, 10 + rage * 4, 190, Math.random(), 4);
          this.ev({ k: 'thud', x: e.x, y: e.y, big: 1 });
        }
      }
    }

    bossBrood(e, dt, tg, mv) {
      const rage = e.hp < e.maxHp * 0.5 ? 1 : 0;
      if (e.st === 'i') {
        if (tg) { // кружит вокруг цели на расстоянии
          const dd = G.dist(e.x, e.y, tg.x, tg.y), side = e.a + Math.PI / 2;
          const k = dd < 170 ? -1 : dd > 260 ? 1 : 0;
          mv((Math.cos(e.a) * k * 70 + Math.cos(side) * 55) * dt, (Math.sin(e.a) * k * 70 + Math.sin(side) * 55) * dt);
        }
        if (e.t <= 0) {
          const moves = ['w', 'v', 'summon', 'w', 'r', 'v'];
          const m = moves[e.step++ % moves.length];
          if (m === 'summon') {
            if (this.enemies.length < 7) { for (let i = 0; i < 3 + rage; i++) this.spawnEnemy(i % 2 ? 'fly' : 'spore', e.x + (Math.random() - 0.5) * 100, e.y + (Math.random() - 0.5) * 60, 0.4); this.ev({ k: 'roar' }); }
            e.t = 1.0;
          } else { e.st = m; e.phase = 0; e.cd = 0; e.t = { w: 0.6, v: 0.4, r: 0.5 }[m]; }
        }
      } else if (e.st === 'w') { // гудит перед рывком
        if (e.t <= 0) {
          const a = tg ? Math.atan2(tg.y - e.y, tg.x - e.x) : e.a;
          e.vx = Math.cos(a) * (430 + rage * 60); e.vy = Math.sin(a) * (430 + rage * 60);
          e.st = 'd'; e.t = 0.75; this.ev({ k: 'charge', x: e.x, y: e.y });
        }
      } else if (e.st === 'd') { // рывок; от стен — со шлейфом яда
        e.a = Math.atan2(e.vy, e.vx);
        if (mv(e.vx * dt, e.vy * dt)) {
          this.ring(e.x, e.y, 8 + rage * 4, 170, Math.random(), 6);
          this.ev({ k: 'thud', x: e.x, y: e.y, big: 1 });
          e.st = 'i'; e.t = 0.9;
        } else if (e.t <= 0) { e.st = 'i'; e.t = 0.7; }
      } else if (e.st === 'v') { // залп жал веером
        if (e.t <= 0) {
          const a = tg ? Math.atan2(tg.y - e.y, tg.x - e.x) : e.a, n = 5 + rage * 2;
          for (let i = 0; i < n; i++) this.ebullet(e.x, e.y, a + (i - (n - 1) / 2) * 0.16, 240, 6, 7);
          this.ev({ k: 'eshoot', x: e.x, y: e.y });
          e.phase++;
          if (e.phase < 3) e.t = 0.35; else { e.st = 'i'; e.t = 1.0 - rage * 0.3; }
        }
      } else if (e.st === 'r') { // двойные кольца со сдвигом
        if (e.t <= 0) {
          this.ring(e.x, e.y, 14, 150, (e.phase % 2) * (Math.PI / 14), 6);
          this.ev({ k: 'eshoot', x: e.x, y: e.y });
          e.phase++;
          if (e.phase < 3 + rage) e.t = 0.4; else { e.st = 'i'; e.t = 1.0; }
        }
      }
    }

    bossShepherd(e, dt, tg, mv) {
      if (e.st === 'f') { // вспышка перед второй фазой: неуязвим
        e.h = -1;
        if (e.t <= 0) { e.st = 'i'; e.t = 0.6; this.ring(e.x, e.y, 24, 170, 0, 7); this.ev({ k: 'eshoot', x: e.x, y: e.y }); }
        return;
      }
      if (e.p2 && e.st === 'c') { // дождь воска с потолка
        e.cd -= dt;
        if (e.cd <= 0) {
          e.cd = 0.13;
          const x = (1.5 + Math.random() * (G.RW - 3)) * T;
          this.ebullet(x, T * 1.2, Math.PI / 2 + (Math.random() - 0.5) * 0.3, 210, 7, 7);
        }
        if (e.t <= 0) { e.st = 'i'; e.t = 0.8; }
        return;
      }
      const rage = e.p2 || e.hp < e.maxHp * 0.5 ? 1 : 0;
      if (e.st === 'i') {
        if (tg) {
          const d = G.dist(e.x, e.y, tg.x, tg.y);
          const dir = d < 200 ? -1 : d > 300 ? 1 : 0;
          mv(Math.cos(e.a) * 60 * dir * dt, Math.sin(e.a) * 60 * dir * dt);
        }
        if (e.t <= 0) {
          const moves = e.p2 ? ['c', 'a', 'x', 't', 'r', 'c', 'summon', 'a'] : ['a', 'r', 't', 'x', 'summon', 'a', 't', 'r'];
          const m = moves[e.step++ % moves.length];
          if (m === 'c') { e.st = 'c'; e.cd = 0; e.t = 2.6; return; }
          if (m === 'summon') {
            if (this.enemies.length < 6) { for (let i = 0; i < 2 + rage; i++) this.spawnEnemy('fly', e.x + (Math.random() - 0.5) * 120, e.y + (Math.random() - 0.5) * 60, 0.4); this.ev({ k: 'roar' }); }
            e.t = 1.0;
          } else { e.st = m; e.phase = 0; e.cd = 0; e.t = { a: 0.5, r: 0.7, t: 0.7, x: 3.0 }[m]; }
        }
      } else if (e.st === 'a') { // веера свечного воска
        if (e.t <= 0) {
          for (const p of this.alivePlayers()) {
            const a = Math.atan2(p.y - e.y, p.x - e.x);
            for (let i = -2; i <= 2; i++) this.ebullet(e.x, e.y - 20, a + i * 0.18, 230 + rage * 30, 7, 7);
          }
          this.ev({ k: 'eshoot', x: e.x, y: e.y });
          e.phase++;
          if (e.phase < 3) e.t = 0.5; else { e.st = 'i'; e.t = 1.0 - rage * 0.3; }
        }
      } else if (e.st === 'r') { // кольцо с прорехой
        if (e.t <= 0) {
          const n = 22;
          this.ring(e.x, e.y, n, 160, 0, 5, Math.floor(Math.random() * n));
          this.ev({ k: 'eshoot', x: e.x, y: e.y });
          e.phase++;
          if (e.phase < 2 + rage) e.t = 0.7; else { e.st = 'i'; e.t = 0.9; }
        }
      } else if (e.st === 't') { // телепорт
        if (e.t <= 0) {
          let best = null, bd = -1;
          for (let i = 0; i < 12; i++) {
            const x = (2 + Math.random() * (G.RW - 4)) * T, y = (2 + Math.random() * (G.RH - 4)) * T;
            let md = 1e9; for (const p of this.alivePlayers()) md = Math.min(md, G.dist(x, y, p.x, p.y));
            if (md > bd && md < 420) { bd = md; best = [x, y]; }
          }
          if (best) { e.x = best[0]; e.y = best[1]; }
          this.ev({ k: 'warp', x: e.x, y: e.y });
          e.st = 'i'; e.t = 0.6;
          this.ring(e.x, e.y, 8, 140, Math.random(), 7);
        }
      } else if (e.st === 'x') { // вращающийся крест
        e.cd -= dt;
        if (e.cd <= 0) {
          e.cd = 0.11; e.phase += 0.12 * (rage ? 1.3 : 1);
          for (let k = 0; k < 4; k++) this.ebullet(e.x, e.y, e.phase + (k * Math.PI) / 2, 190, 5, 7);
          this.ev({ k: 'eshoot', x: e.x, y: e.y });
        }
        if (e.t <= 0) { e.st = 'i'; e.t = 0.8; }
      }
    }

    separateEnemies() {
      const es = this.enemies;
      for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) {
        const a = es[i], b = es[j];
        if (EDEF[a.ty].boss || EDEF[b.ty].boss) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = (a.r + b.r) * 0.8;
        if (d > 0 && d < m) {
          const push = (m - d) / 2, nx = dx / d, ny = dy / d;
          G.moveCircle(a, -nx * push, -ny * push, a.r * 0.8, EDEF[a.ty].fly ? this.solidFly : this.solid);
          G.moveCircle(b, nx * push, ny * push, b.r * 0.8, EDEF[b.ty].fly ? this.solidFly : this.solid);
        }
      }
    }

    // ---------- Снаряды ----------
    updateBullets(dt) {
      const out = [];
      for (const b of this.bullets) {
        if (b._new) { b._new = 0; out.push(b); continue; } // осколки начинают со следующего шага
        if (b.dead) { this.ev({ k: 'pop', x: b.x, y: b.y, c: b.c }); continue; } // погашен мотыльком
        b.life -= dt;
        if (b.comet) {
          const sp = Math.hypot(b.vx, b.vy), k = Math.min(1 + dt * 1.4, (b.sp0 * 2.6) / sp);
          b.vx *= k; b.vy *= k;
          const f = Math.hypot(b.vx, b.vy) / b.sp0;
          b.dmg = b.dmg0 * f; b.r = b.r0 * (0.8 + f * 0.35);
        }
        if (b.boomer && !b.ret && b.life < b.life0 * 0.55) { b.ret = 1; b.hit = []; }
        if (b.ret) {
          const p = this.playerById(b.pid);
          if (!p) { continue; }
          const sp = Math.max(300, Math.hypot(b.vx, b.vy));
          const a = Math.atan2(p.y - b.y, p.x - b.x);
          b.vx = G.lerp(b.vx, Math.cos(a) * sp, Math.min(1, dt * 8)); b.vy = G.lerp(b.vy, Math.sin(a) * sp, Math.min(1, dt * 8));
          if (G.dist(b.x, b.y, p.x, p.y) < 22) continue;
          b.life = Math.max(b.life, 0.2);
        }
        if (b.o && b.homing && this.enemies.length) {
          let tgt = null, bd = 300;
          for (const e of this.enemies) { if (e.spawn > 0) continue; const d = G.dist(b.x, b.y, e.x, e.y); if (d < bd) { bd = d; tgt = e; } }
          if (tgt) {
            const cur = Math.atan2(b.vy, b.vx), want = Math.atan2(tgt.y - b.y, tgt.x - b.x);
            const sp = Math.hypot(b.vx, b.vy);
            const na = cur + G.clamp(G.angNorm(want - cur), -5 * dt * b.homing, 5 * dt * b.homing);
            b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp;
          }
        }
        const px = b.x, py = b.y;
        if (b.wiggle && !b.ret) {
          b.bx += b.vx * dt; b.by += b.vy * dt; b.wt += dt;
          const sp = Math.hypot(b.vx, b.vy) || 1, nx = -b.vy / sp, ny = b.vx / sp;
          const off = Math.sin(b.wt * 15) * 22 * Math.min(1, b.wt * 5);
          b.x = b.bx + nx * off; b.y = b.by + ny * off;
        } else { b.x += b.vx * dt; b.y += b.vy * dt; }
        const tx = Math.floor(b.x / T), ty = Math.floor(b.y / T);
        const tile = (tx < 0 || ty < 0 || tx >= G.RW || ty >= G.RH) ? TILE.WALL : this.room.grid.charCodeAt(ty * G.RW + tx) - 48;
        const blocked = b.ret ? false : (b.spectral ? (tile === TILE.WALL || tile === TILE.DOOR) : tile !== TILE.FLOOR);
        if (blocked) {
          if (b.o && b.boomer && !b.ret) { b.ret = 1; b.hit = []; b.x = px; b.y = py; }
          else if (b.o && b.bounce > 0) {
            if (b.wiggle) { b.bx = px; b.by = py; b.wt = 0; }
            b.bounce--;
            const ptx = Math.floor(px / T), pty = Math.floor(py / T);
            if (ptx !== tx) b.vx = -b.vx;
            if (pty !== ty) b.vy = -b.vy;
            if (ptx === tx && pty === ty) { b.vx = -b.vx; b.vy = -b.vy; }
            b.x = px; b.y = py;
          } else {
          this.ev({ k: 'pop', x: px, y: py, c: b.c });
          if (b.o) { this.splitBullet(b); if (tile === TILE.WALL && !b.child) this.hitWall(tx, ty); }
          continue;
        }
        }
        if (b.life <= 0) { this.ev({ k: 'pop', x: b.x, y: b.y, c: b.c }); if (b.o) this.splitBullet(b); continue; }
        let dead = false;
        if (b.o) {
          for (const e of this.enemies) {
            if (e.spawn > 0 || e.hp <= 0 || b.hit.includes(e.id)) continue;
            if (e.st === 'j' && e.h > 30) continue;
            if (G.hidden(e)) continue;
            if (G.dist(b.x, b.y, e.x, e.y - (EDEF[e.ty].boss ? 0 : 4)) < e.r + b.r) {
              if (this.shieldBlock(e, b.vx, b.vy)) { this.ev({ k: 'block', x: b.x, y: b.y }); dead = true; break; }
              this.bulletHit(b, e);
              if (!EDEF[e.ty].boss) {
                const k = 90 / Math.max(1, e.r / 12);
                const sp = Math.hypot(b.vx, b.vy) || 1;
                G.moveCircle(e, (b.vx / sp) * k * 0.08, (b.vy / sp) * k * 0.08, e.r * 0.8, EDEF[e.ty].fly ? this.solidFly : this.solid);
              }
              if (b.pierce) b.hit.push(e.id); else { dead = true; break; }
            }
          }
        } else {
          for (const p of this.players) {
            if (p.downed || p.off) continue;
            if (G.dist(b.x, b.y, p.x, p.y - 4) < b.r + G.PLAYER_R - 3) {
              if (p.inv > 0 || p.rolling) continue;
              this.hurtPlayer(p, b.dmg, b.x - b.vx, b.y - b.vy);
              this.ev({ k: 'pop', x: b.x, y: b.y, c: b.c });
              dead = true; break;
            }
          }
        }
        if (!dead) out.push(b);
      }
      this.bullets = out;
    }

    killEnemy(e) {
      const d = EDEF[e.ty];
      // финальный Пастырь не умирает с первого раза — вспыхивает истинным пламенем
      if (e.ty === 'shepherd' && !e.p2 && this.floor === this.maxFloor && !this.endless) {
        e.p2 = 1; e.hp = e.maxHp * 0.6; e.st = 'f'; e.t = 1.6; e.step = 0;
        this.bullets = this.bullets.filter((b) => b.o);
        this.ev({ k: 'phase2', x: e.x, y: e.y });
        return;
      }
      this.ev({ k: 'die', x: e.x, y: e.y, ty: e.ty, boss: d.boss ? 1 : 0, ch: e.champ ? 1 : 0 });
      const killer = e.lastPid && this.playerById(e.lastPid);
      if (killer && killer.stats.vamp && !killer.downed) {
        killer.kills = (killer.kills || 0) + 1;
        if (killer.kills % 15 === 0) {
          killer.hp = Math.min(killer.maxHp, killer.hp + 1);
          this.ev({ k: 'heal', x: killer.x, y: killer.y });
        }
      }
      this.save.kills = (this.save.kills || 0) + 1;
      if (this.rs) this.rs.kills++;
      if (d.boss) {
        this.boss = null;
        this.save.bossKills = (this.save.bossKills || 0) + 1;
        if (this.rs && !this.rs.bossHit) this.rs.nohit = true;
        this.checkAch();
        return;
      }
      if (this.rs && this.rs.kills % 20 === 0) this.checkAch();
      if (e.ty === 'splitter') for (let i = 0; i < 2; i++) {
        const s = this.spawnEnemy('spore', e.x + (i ? 12 : -12), e.y, 0, 0);
        s.t = 0.3; s.st = 'i';
      }
      if (e.champ === 3) this.ring(e.x, e.y, 8, 190, Math.random(), 5, -1);
      const luck = 1 + 0.4 * this.upLvl('luck');
      const r = Math.random();
      if (e.champ) { this.dropPickup(Math.random() < 0.5 ? 'coin' : 'bone', e.x, e.y); return; }
      if (r < 0.1 * luck) this.dropPickup('bone', e.x, e.y);
      else if (r < 0.14 * luck) this.dropPickup('half', e.x, e.y);
      else if (r < 0.26 * luck) this.dropPickup('coin', e.x, e.y);
    }

    dropPickup(ty, x, y) {
      const sx = G.clamp(x, T + 12, (G.RW - 1) * T - 12), sy = G.clamp(y, T + 12, (G.RH - 1) * T - 12);
      this.pickups.push({ id: this.id(), ty, x: sx, y: sy });
    }

    clearRoom() {
      const rm = this.room;
      rm.cleared = true;
      this.rev++;
      if (this.rs) this.rs.rooms++;
      this.ev({ k: 'clear' });
      const cx = 9 * T + T / 2, cy = 5 * T + T / 2;
      if (rm.type === 'boss') {
        if (this.floor >= this.maxFloor && !this.endless) {
          this.state = 'win';
          this.endRun(true);
          this.ev({ k: 'win' });
          return;
        }
        rm.trap = true;
        // награда за босса
        rm.pedestals.push({ x: cx - 3 * T, y: cy + 10, item: this.freshItems(1)[0], taken: false });
        this.dropPickup('heart', cx + 3 * T, cy);
        for (const p of this.players) if (p.downed) { p.downed = false; p.hp = 2; p.revive = 0; p.tp++; this.ev({ k: 'revive', x: p.x, y: p.y, s: p.slot }); }
        this.ev({ k: 'trap' });
      } else if (rm.type === 'challenge') {
        rm.waves = null;
        rm.pedestals.push({ x: cx, y: cy + 10, item: this.freshItems(1)[0], taken: false });
        for (let i = 0; i < 3; i++) this.dropPickup(i === 1 ? 'coin' : 'bone', cx - 80 + i * 80, cy + 70);
        this.ev({ k: 'won' });
      } else {
        const dx = rm.cage ? cx + 80 : cx;
        const r = Math.random();
        if (r < 0.25) this.dropPickup('half', dx, cy);
        else if (r < 0.35) this.dropPickup('heart', dx, cy);
        else if (r < 0.62) this.dropPickup('bone', dx, cy);
        else if (r < 0.88) this.dropPickup('coin', dx, cy);
        if (this.upLvl('luck') >= 2 && Math.random() < 0.5) this.dropPickup('bone', dx, cy + 40);
      }
      if (rm.cage) this.ev({ k: 'cageopen' });
    }

    updatePickups() {
      const keep = [];
      for (const k of this.pickups) {
        let taken = false;
        for (const p of this.players) {
          if (p.downed || p.off) continue;
          if (G.dist(p.x, p.y, k.x, k.y) > 26) continue;
          if (k.ty === 'bone') { p.bones++; taken = true; this.ev({ k: 'bone', x: k.x, y: k.y }); }
          else if (k.ty === 'coin') { p.coins = (p.coins || 0) + 1; taken = true; this.ev({ k: 'coin', x: k.x, y: k.y }); }
          else if (p.hp < p.maxHp) {
            p.hp = Math.min(p.maxHp, p.hp + (k.ty === 'heart' ? 2 : 1));
            taken = true; this.ev({ k: 'heal', x: k.x, y: k.y });
          }
          if (taken) break;
        }
        if (!taken) keep.push(k);
      }
      this.pickups = keep;
      // предметы на пьедесталах
      for (const pd of this.room.pedestals) {
        if (pd.taken) continue;
        for (const p of this.players) {
          if (p.downed || p.off) continue;
          if (G.dist(p.x, p.y, pd.x, pd.y - 10) < 30) {
            if (pd.price) { // покупка
              const canPay = pd.cur === 'hp' ? p.maxHp > pd.price : (p.coins || 0) >= pd.price;
              const useless = pd.kind === 'heart' && p.hp >= p.maxHp;
              if (!canPay || useless) {
                if (!p.denyT || this.time > p.denyT) {
                  p.denyT = this.time + 1.5;
                  this.ev({ k: 'deny', s: p.slot, why: useless ? 'full' : pd.cur === 'hp' ? 'hp' : 'coins', need: pd.price - (p.coins || 0) });
                }
                continue;
              }
              if (pd.cur === 'hp') { p.maxHp -= pd.price; p.hp = Math.min(p.hp, p.maxHp); }
              else p.coins -= pd.price;
              this.ev({ k: 'buy', x: pd.x, y: pd.y, s: p.slot });
              if (pd.kind === 'heart') { pd.taken = true; p.hp = Math.min(p.maxHp, p.hp + 2); this.ev({ k: 'heal', x: p.x, y: p.y }); this.rev++; break; }
            }
            pd.taken = true;
            p.items.push(pd.item);
            G.ITEMS[pd.item].apply(p.stats, p);
            if (this.rs) { this.rs.items++; this.checkAch(); }
            this.ev({ k: 'item', id: p.id, s: p.slot, item: pd.item, x: pd.x, y: pd.y });
            this.rev++;
            break;
          }
        }
      }
      // клетка с будущим последователем
      const cg = this.room.cage;
      if (cg && !cg.freed && this.room.cleared) {
        for (const p of this.players) {
          if (!p.downed && G.dist(p.x, p.y, cg.x, cg.y) < 34) {
            cg.freed = true;
            if (this.save.followers.length < G.MAX_FOLLOWERS) { this.save.followers.push(cg.f); G.Save.write(this.save); }
            this.ev({ k: 'rescue', n: cg.f.name, x: cg.x, y: cg.y });
            this.checkAch();
            this.rev++;
            break;
          }
        }
      }
      // люк
      if (this.room.trap && this.room.cleared) {
        const cx = 9 * T + T / 2, cy = 5 * T + T / 2;
        for (const p of this.players) {
          if (!p.downed && Math.abs(p.x - cx) < 26 && Math.abs(p.y - cy) < 20) { this.nextFloor(); return; }
        }
      }
    }

    nextFloor() {
      this.floor++;
      this.room = null;
      this.pickups = [];
      for (const p of this.players) {
        if (p.downed) { p.downed = false; p.hp = 2; }
        p.revive = 0;
      }
      this.genFloor();
      this.ev({ k: 'floor', f: this.floor });
    }

    checkDoors() {
      if (!this.isOpen()) return;
      const rm = this.room;
      for (const p of this.players) {
        if (p.downed || p.off) continue;
        for (const [d, D] of Object.entries(G.DOORS)) {
          if (!rm.doors[d]) continue;
          const cx = D.tx * T + T / 2, cy = D.ty * T + T / 2;
          let inside = false;
          if (D.dy !== 0) inside = Math.abs(p.x - cx) < T / 2 && (D.dy < 0 ? p.y < T * 0.62 : p.y > (G.RH - 1) * T + T * 0.38);
          else inside = Math.abs(p.y - cy) < T / 2 && (D.dx < 0 ? p.x < T * 0.62 : p.x > (G.RW - 1) * T + T * 0.38);
          if (inside) {
            const key = (rm.x + D.dx) + ',' + (rm.y + D.dy);
            this.ev({ k: 'door' });
            this.enterRoom(key, D.opp);
            return;
          }
        }
      }
    }

    // ---------- Сериализация ----------
    snapshot() {
      const R = Math.round;
      const snap = {
        t: 's', tk: this.tick, st: this.state, f: this.floor, lv: this.rev, tm: R(this.time * 100) / 100,
        p: this.players.map((p) => ({
          id: p.id, x: R(p.x), y: R(p.y), a: R(p.a * 100) / 100, hp: p.hp, mh: p.maxHp, dn: p.downed ? 1 : 0,
          rv: R(p.revive * 100) / 100, iv: p.inv > 0 ? 1 : 0, rl: p.rolling ? 1 : 0, sl: p.slot, tp: p.tp,
          nm: p.name, of: p.off ? 1 : 0, cl: p.cl || 0, bn: p.bones, cn: p.coins || 0, fm: p.stats.fam, sp: R(p.stats.speed), it: p.items,
          ch: p.charge ? Math.round(p.charge * 100) / 100 : 0, bm: p.beam ? [p.beam, p.beamB] : 0, mo: p.stats.moths,
          vk: p.stats.vamp ? (p.kills || 0) % 15 : -1,
          ss: [Math.round(p.stats.dmg * 10) / 10, Math.round((1 / p.stats.delay) * 10) / 10, Math.round((p.stats.speed / 205) * 100) / 100,
            Math.round(((p.stats.range * p.stats.shotSpeed) / T) * 10) / 10, Math.round((p.stats.shotSpeed / 440) * 100) / 100, p.stats.multi],
        })),
        e: this.enemies.map((e) => [e.id, e.ty, R(e.x), R(e.y), R(e.a * 100) / 100, e.st, e.flash > 0 ? 1 : 0, R(e.h || 0), e.spawn > 0 ? 1 : 0, e.r,
          (e.slow > 0 ? 1 : 0) | (e.poison > 0 ? 2 : 0) | (e.haste > 0 ? 4 : 0), e.champ || 0]),
        b: this.bullets.map((b) => [b.id, R(b.x), R(b.y), b.wiggle && !b.ret ? 0 : R(b.vx), b.wiggle && !b.ret ? 0 : R(b.vy), R(b.r * 10) / 10, b.c, b.o ? this.bulletFx(b) : 0]),
        k: this.pickups.map((k) => [k.id, k.ty, R(k.x), R(k.y)]),
        sc: this.scene, bank: this.save.bones, nf: this.save.followers.length,
        pt: this.scene === 'hub' ? Math.round((this.portalT / 2.5) * 100) / 100 : 0, pin: this.portalIn || 0,
        fo: this.followers.map((f) => [f.id, R(f.x), R(f.y), f.kind, f.col, f.name, f.mv, (this.save.followers[f.si] || {}).job || 0]),
        bst: this.save.best,
        rw: this.state !== 'play' ? this.runReward : null,
        bs: this.boss ? { n: this.boss.p2 ? G.t('Пастырь Свечей — Истинное пламя') : EDEF[this.boss.ty].name, hp: Math.max(0, this.boss.hp / this.boss.maxHp) } : null,
        hd: (this.scene === 'hub' ? this.save.hard : this.hard) ? 1 : 0, hu: this.save.wins >= 1 ? 1 : 0, dp: this.endless ? 1 : 0,
        ev: this.events,
      };
      this.events = [];
      return snap;
    }

    level() {
      const rm = this.room;
      return {
        t: 'lv', rev: this.rev, floor: this.floor, seed: this.seed,
        room: { key: rm.key, type: rm.type, grid: rm.grid, doors: rm.doors, open: this.isOpen(), cleared: rm.cleared, trap: rm.trap, sd: Object.keys(rm.secret || {}),
          pedestals: rm.pedestals.map((p) => ({ x: p.x, y: p.y, item: p.item, taken: p.taken, price: p.price || 0, cur: p.cur, kind: p.kind })) },
        map: [...this.rooms.values()].map((m) => ({ x: m.x, y: m.y, ty: m.type, v: m.visited ? 1 : 0, s: m.seen ? 1 : 0, c: m.cleared ? 1 : 0 })),
        cur: [rm.x, rm.y],
        up: this.save.up,
        cage: rm.cage ? { x: rm.cage.x, y: rm.cage.y, f: rm.cage.f, freed: rm.cage.freed } : null,
      };
    }
  }

  G.World = World;
})(window.G);
