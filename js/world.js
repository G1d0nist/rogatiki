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

  // ---------- Сохранение (у хоста) ----------
  G.Save = {
    KEY: 'rogatiki.save.v1',
    blank() { return { bones: 0, up: {}, followers: [], runs: 0, best: 0, wins: 0 }; },
    load() { try { return Object.assign(this.blank(), JSON.parse(localStorage.getItem(this.KEY)) || {}); } catch (e) { return this.blank(); } },
    write(s) { try { localStorage.setItem(this.KEY, JSON.stringify(s)); } catch (e) {} },
  };

  // ---------- Постройки лагеря ----------
  // tx,ty,w,h — место в тайлах
  G.UPGRADES = [
    { id: 'heart', name: 'Алтарь Сердец', desc: '+1 сердце в начале забега', cost: [8, 20, 40], tx: 2, ty: 2, w: 2, h: 2 },
    { id: 'forge', name: 'Кузня Рогов', desc: 'Урон +0.5', cost: [10, 25, 50], tx: 15, ty: 2, w: 2, h: 2 },
    { id: 'candle', name: 'Свечная башня', desc: 'Скорострельность +7%', cost: [10, 25, 50], tx: 2, ty: 7, w: 2, h: 2 },
    { id: 'luck', name: 'Тотем Удачи', desc: 'Больше костей и сердец с врагов', cost: [12, 30, 55], tx: 15, ty: 7, w: 2, h: 2 },
    { id: 'shrine', name: 'Святилище', desc: 'Последователи приносят больше костей', cost: [15, 35, 60], tx: 8, ty: 8, w: 3, h: 2 },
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
    bloom: { hp: 200, r: 52, spd: 40, dmg: 2, boss: true, name: 'Гнилоцвет' },
    shepherd: { hp: 270, r: 40, spd: 60, dmg: 2, boss: true, fly: true, name: 'Пастырь Свечей' },
  };
  G.EDEF = EDEF;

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

    upLvl(id) { return this.save.up[id] || 0; }
    // Характеристики с учётом построек лагеря
    resetPlayer(p) {
      const s = baseStats();
      s.dmg += 0.5 * this.upLvl('forge');
      s.delay *= Math.pow(0.93, this.upLvl('candle'));
      p.stats = s;
      p.maxHp = 6 + 2 * this.upLvl('heart');
      p.hp = p.maxHp;
      p.items = []; p.bones = 0; p.kills = 0; p.charge = 0; p.echoQ = []; p.downed = false; p.revive = 0; p.inv = 0;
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
        return { id: this.id(), name: f.name, kind: f.kind, col: f.col, x: G.CAMPFIRE.x + Math.cos(a) * 80, y: G.CAMPFIRE.y + Math.sin(a) * 60, tx: 0, ty: 0, t: Math.random() * 2, mv: 0 };
      });
      this.portalT = 0;
      this.ev({ k: 'hub' });
      if (this.afterRun) {
        this.afterRun = false;
        const per = 1 + this.upLvl('shrine');
        const off = this.followers.length * per;
        if (off > 0) {
          this.save.bones += off; G.Save.write(this.save);
          this.ev({ k: 'offering', n: off });
        }
      }
    }

    startRun() {
      this.scene = 'run';
      this.seed = (Math.random() * 1e9) >>> 0;
      this.floor = 1; this.usedItems = []; this.runReward = null; this.state = 'play';
      this.followers = [];
      for (const p of this.players) this.resetPlayer(p);
      this.room = null; this.pickups = [];
      this.genFloor();
      this.ev({ k: 'floor', f: 1 });
    }

    endRun(win) {
      const collected = this.players.reduce((s, p) => s + p.bones, 0);
      const bonus = win ? 30 : (this.floor - 1) * 5;
      this.save.bones += collected + bonus;
      this.save.runs++;
      this.save.best = Math.max(this.save.best, this.floor);
      if (win) this.save.wins++;
      G.Save.write(this.save);
      this.runReward = { collected, bonus, floor: this.floor };
      this.afterRun = true;
    }

    goHub() { this.genHub(); this.rev++; }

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
        if (p.useReq) { p.useReq = false; const U = this.nearBuilding(p); if (U) this.buyUpgrade(p, U); }
      }
      // последователи
      for (const f of this.followers) {
        f.t -= dt;
        if (f.t <= 0) {
          if (Math.random() < 0.45) { const a = Math.random() * Math.PI * 2; f.tx = G.CAMPFIRE.x + Math.cos(a) * 70; f.ty = G.CAMPFIRE.y + Math.sin(a) * 55; }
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
      const alive = this.players;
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
      const target = 7 + this.floor * 2 + Math.min(2, np - 1);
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
        if (dead.length < 2) continue;
        dead.sort((a, b) => (Math.abs(b.x - 4) + Math.abs(b.y - 4)) - (Math.abs(a.x - 4) + Math.abs(a.y - 4)));
        const bossRoom = dead[0];
        if (Math.abs(bossRoom.x - 4) + Math.abs(bossRoom.y - 4) < 3) continue;
        bossRoom.type = 'boss';
        dead[1].type = 'treasure';
        rooms.get('4,4').type = 'start';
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
      for (const [d, D] of Object.entries(G.DOORS)) {
        const nb = this.rooms.get((rm.x + D.dx) + ',' + (rm.y + D.dy));
        if (nb) { g[D.ty * W + D.tx] = TILE.DOOR; rm.doors[d] = nb.type === 'boss' || rm.type === 'boss' ? 'boss' : nb.type === 'treasure' || rm.type === 'treasure' ? 'treasure' : 'normal'; }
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
      rm.cleared = rm.type !== 'normal' && rm.type !== 'boss';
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
        const pool = this.floor === 1 ? ['slime', 'slime', 'fly', 'fly', 'spitter'] :
          this.floor === 2 ? ['slime', 'fly', 'spitter', 'charger', 'charger'] : ['slime', 'fly', 'spitter', 'spitter', 'charger', 'charger'];
        for (let i = 0; i < n && cells.length; i++) {
          const ci = Math.floor(r() * cells.length);
          const [x, y] = cells.splice(ci, 1)[0];
          rm.spawns.push({ ty: G.pick(pool, r), x: x * T + T / 2, y: y * T + T / 2 });
        }
      }
      if (rm.type === 'boss') {
        const bt = this.floor >= this.maxFloor ? 'shepherd' : 'bloom';
        rm.spawns.push({ ty: bt, x: 9 * T + T / 2, y: 4 * T });
      }
      if (rm.type === 'treasure') {
        const np = this.players.length;
        const cnt = np >= 3 ? 3 : np === 2 ? 2 : 1;
        const used = new Set(this.usedItems || []);
        for (let i = 0; i < cnt; i++) {
          let id, tries = 0;
          do { id = G.pick(ITEM_IDS, r); tries++; } while (used.has(id) && tries < 30);
          used.add(id);
          rm.pedestals.push({ x: (9 + (i - (cnt - 1) / 2) * 3) * T + T / 2, y: 5 * T + T / 2 + 10, item: id, taken: false });
        }
        this.usedItems = [...used];
      }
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
      rm.visited = true; rm.seen = true;
      for (const D of Object.values(G.DOORS)) {
        const nb = this.rooms.get((rm.x + D.dx) + ',' + (rm.y + D.dy));
        if (nb) nb.seen = true;
      }
      this.bullets = [];
      this.enemies = [];
      this.pickups = rm.pickups || [];
      this.boss = null;
      if (!rm.cleared) {
        for (const s of rm.spawns) this.spawnEnemy(s.ty, s.x, s.y, 0.7);
        if (rm.type === 'boss') { this.ev({ k: 'boss', n: EDEF[rm.spawns[0].ty].name }); }
      }
      this.solid = G.makeSolid(rm.grid, this.isOpen(), false);
      this.solidFly = G.makeSolid(rm.grid, this.isOpen(), true);
      this.placePlayers(fromDir);
      this.rev++;
      this.ev({ k: 'room' });
    }

    isOpen() { return this.room.cleared || this.enemies.length === 0; }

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

    spawnEnemy(ty, x, y, delay = 0) {
      const d = EDEF[ty];
      const np = Math.max(1, this.players.length);
      const scale = d.boss ? (1 + 0.2 * (this.floor - 1)) * (1 + 0.4 * (np - 1)) : (1 + 0.35 * (this.floor - 1)) * (1 + 0.15 * (np - 1));
      const e = {
        id: this.id(), ty, x, y, vx: 0, vy: 0, r: d.r, hp: d.hp * scale, maxHp: d.hp * scale,
        a: 0, st: 'i', t: delay + Math.random() * 0.6, flash: 0, spawn: delay, h: 0, phase: 0, cd: 1.5, step: 0,
      };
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
      if (!rm.cleared && this.enemies.length === 0) this.clearRoom();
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
        if (p.downed) continue;
        const d = (p.x - x) ** 2 + (p.y - y) ** 2;
        if (d < bd) { bd = d; best = p; }
      }
      return best;
    }

    updatePlayers(dt) {
      for (const p of this.players) {
        p.inv = Math.max(0, p.inv - dt);
        if (p.downed) {
          // воскрешение: живой товарищ стоит рядом
          const helper = this.players.find((q) => !q.downed && G.dist(q.x, q.y, p.x, p.y) < 46);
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
              if (e.spawn > 0 || e.st === 't' || (e.st === 'j' && e.h > 30)) continue;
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
          if (e.spawn > 0 || (e.st === 'j' && e.h > 20) || e.st === 't') continue;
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
        if (s.spectral ? (tile === TILE.WALL || tile === TILE.DOOR) : tile !== TILE.FLOOR) break;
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
        const dx = Math.cos(r.a), dy = Math.sin(r.a);
        for (const e of this.enemies) {
          if (e.spawn > 0 || e.hp <= 0 || e.st === 't' || (e.st === 'j' && e.h > 30)) continue;
          const t = G.clamp((e.x - r.ox) * dx + (e.y - r.oy) * dy, 0, r.L);
          if (G.dist(e.x, e.y, r.ox + dx * t, r.oy + dy * t) > e.r + width / 2) continue;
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
      if (p.inv > 0 || p.rolling || p.downed || this.state !== 'play') return;
      p.hp -= dmg;
      p.inv = 1.0;
      const a = Math.atan2(p.y - sy, p.x - sx);
      this.ev({ k: 'hurt', id: p.id, x: p.x, y: p.y, kx: Math.cos(a) * 420, ky: Math.sin(a) * 420 });
      if (p.hp <= 0) {
        p.hp = 0; p.downed = true; p.revive = 0;
        this.ev({ k: 'down', x: p.x, y: p.y, s: p.slot });
        if (this.players.every((q) => q.downed)) this.gameOver();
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
        case 'bloom': this.bossBloom(e, dt, tg, mv); break;
        case 'shepherd': this.bossShepherd(e, dt, tg, mv); break;
      }
    }

    ebullet(x, y, a, spd, c = 4, r = 7) {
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

    bossShepherd(e, dt, tg, mv) {
      const rage = e.hp < e.maxHp * 0.5 ? 1 : 0;
      if (e.st === 'i') {
        if (tg) {
          const d = G.dist(e.x, e.y, tg.x, tg.y);
          const dir = d < 200 ? -1 : d > 300 ? 1 : 0;
          mv(Math.cos(e.a) * 60 * dir * dt, Math.sin(e.a) * 60 * dir * dt);
        }
        if (e.t <= 0) {
          const moves = ['a', 'r', 't', 'x', 'summon', 'a', 't', 'r'];
          const m = moves[e.step++ % moves.length];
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
          } else { this.ev({ k: 'pop', x: px, y: py, c: b.c }); if (b.o) this.splitBullet(b); continue; }
        }
        if (b.life <= 0) { this.ev({ k: 'pop', x: b.x, y: b.y, c: b.c }); if (b.o) this.splitBullet(b); continue; }
        let dead = false;
        if (b.o) {
          for (const e of this.enemies) {
            if (e.spawn > 0 || e.hp <= 0 || b.hit.includes(e.id)) continue;
            if (e.st === 'j' && e.h > 30) continue;
            if (e.st === 't') continue;
            if (G.dist(b.x, b.y, e.x, e.y - (EDEF[e.ty].boss ? 0 : 4)) < e.r + b.r) {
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
            if (p.downed) continue;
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
      this.ev({ k: 'die', x: e.x, y: e.y, ty: e.ty, boss: d.boss ? 1 : 0 });
      const killer = e.lastPid && this.playerById(e.lastPid);
      if (killer && killer.stats.vamp && !killer.downed) {
        killer.kills = (killer.kills || 0) + 1;
        if (killer.kills % 15 === 0) {
          killer.hp = Math.min(killer.maxHp, killer.hp + 1);
          this.ev({ k: 'heal', x: killer.x, y: killer.y });
        }
      }
      if (d.boss) { this.boss = null; return; }
      const luck = 1 + 0.4 * this.upLvl('luck');
      const r = Math.random();
      if (r < 0.1 * luck) this.dropPickup('bone', e.x, e.y);
      else if (r < 0.14 * luck) this.dropPickup('half', e.x, e.y);
    }

    dropPickup(ty, x, y) {
      const sx = G.clamp(x, T + 12, (G.RW - 1) * T - 12), sy = G.clamp(y, T + 12, (G.RH - 1) * T - 12);
      this.pickups.push({ id: this.id(), ty, x: sx, y: sy });
    }

    clearRoom() {
      const rm = this.room;
      rm.cleared = true;
      this.rev++;
      this.ev({ k: 'clear' });
      const cx = 9 * T + T / 2, cy = 5 * T + T / 2;
      if (rm.type === 'boss') {
        if (this.floor >= this.maxFloor) {
          this.state = 'win';
          this.endRun(true);
          this.ev({ k: 'win' });
          return;
        }
        rm.trap = true;
        // награда за босса
        const ids = ITEM_IDS.filter((i) => !(this.usedItems || []).includes(i));
        const item = G.pick(ids.length ? ids : ITEM_IDS);
        (this.usedItems = this.usedItems || []).push(item);
        rm.pedestals.push({ x: cx - 3 * T, y: cy + 10, item, taken: false });
        this.dropPickup('heart', cx + 3 * T, cy);
        for (const p of this.players) if (p.downed) { p.downed = false; p.hp = 2; p.revive = 0; p.tp++; this.ev({ k: 'revive', x: p.x, y: p.y, s: p.slot }); }
        this.ev({ k: 'trap' });
      } else {
        const dx = rm.cage ? cx + 80 : cx;
        const r = Math.random();
        if (r < 0.3) this.dropPickup('half', dx, cy);
        else if (r < 0.42) this.dropPickup('heart', dx, cy);
        else if (r < 0.8) this.dropPickup('bone', dx, cy);
        if (this.upLvl('luck') >= 2 && Math.random() < 0.5) this.dropPickup('bone', dx, cy + 40);
      }
      if (rm.cage) this.ev({ k: 'cageopen' });
    }

    updatePickups() {
      const keep = [];
      for (const k of this.pickups) {
        let taken = false;
        for (const p of this.players) {
          if (p.downed) continue;
          if (G.dist(p.x, p.y, k.x, k.y) > 26) continue;
          if (k.ty === 'bone') { p.bones++; taken = true; this.ev({ k: 'bone', x: k.x, y: k.y }); }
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
          if (p.downed) continue;
          if (G.dist(p.x, p.y, pd.x, pd.y - 10) < 30) {
            pd.taken = true;
            p.items.push(pd.item);
            G.ITEMS[pd.item].apply(p.stats, p);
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
        if (p.downed) continue;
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
          nm: p.name, bn: p.bones, fm: p.stats.fam, sp: R(p.stats.speed), it: p.items,
          ch: p.charge ? Math.round(p.charge * 100) / 100 : 0, bm: p.beam ? [p.beam, p.beamB] : 0, mo: p.stats.moths,
          vk: p.stats.vamp ? (p.kills || 0) % 15 : -1,
          ss: [Math.round(p.stats.dmg * 10) / 10, Math.round((1 / p.stats.delay) * 10) / 10, Math.round((p.stats.speed / 205) * 100) / 100,
            Math.round(((p.stats.range * p.stats.shotSpeed) / T) * 10) / 10, Math.round((p.stats.shotSpeed / 440) * 100) / 100, p.stats.multi],
        })),
        e: this.enemies.map((e) => [e.id, e.ty, R(e.x), R(e.y), R(e.a * 100) / 100, e.st, e.flash > 0 ? 1 : 0, R(e.h || 0), e.spawn > 0 ? 1 : 0, e.r, (e.slow > 0 ? 1 : 0) | (e.poison > 0 ? 2 : 0)]),
        b: this.bullets.map((b) => [b.id, R(b.x), R(b.y), b.wiggle && !b.ret ? 0 : R(b.vx), b.wiggle && !b.ret ? 0 : R(b.vy), R(b.r * 10) / 10, b.c, b.o ? this.bulletFx(b) : 0]),
        k: this.pickups.map((k) => [k.id, k.ty, R(k.x), R(k.y)]),
        sc: this.scene, bank: this.save.bones, nf: this.save.followers.length,
        pt: this.scene === 'hub' ? Math.round((this.portalT / 2.5) * 100) / 100 : 0, pin: this.portalIn || 0,
        fo: this.followers.map((f) => [f.id, R(f.x), R(f.y), f.kind, f.col, f.name, f.mv]),
        rw: this.state !== 'play' ? this.runReward : null,
        bs: this.boss ? { n: EDEF[this.boss.ty].name, hp: Math.max(0, this.boss.hp / this.boss.maxHp) } : null,
        ev: this.events,
      };
      this.events = [];
      return snap;
    }

    level() {
      const rm = this.room;
      return {
        t: 'lv', rev: this.rev, floor: this.floor, seed: this.seed,
        room: { key: rm.key, type: rm.type, grid: rm.grid, doors: rm.doors, open: this.isOpen(), cleared: rm.cleared, trap: rm.trap, pedestals: rm.pedestals.map((p) => ({ x: p.x, y: p.y, item: p.item, taken: p.taken })) },
        map: [...this.rooms.values()].map((m) => ({ x: m.x, y: m.y, ty: m.type, v: m.visited ? 1 : 0, s: m.seen ? 1 : 0, c: m.cleared ? 1 : 0 })),
        cur: [rm.x, rm.y],
        up: this.save.up,
        cage: rm.cage ? { x: rm.cage.x, y: rm.cage.y, f: rm.cage.f, freed: rm.cage.freed } : null,
      };
    }
  }

  G.World = World;
})(window.G);
