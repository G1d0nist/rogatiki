'use strict';
// ===== Звук: всё синтезируется кодом через WebAudio =====
(function (G) {
  const A = G.Audio = {
    ctx: null, master: null, sfxGain: null, musGain: null, muted: false,
    noiseBuf: null, musicOn: false, nextNote: 0, step: 0, lastPlay: {},

    init() {
      if (A.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      A.ctx = new AC();
      A.master = A.ctx.createGain(); A.master.connect(A.ctx.destination); A.applyMute();
      A.sfxGain = A.ctx.createGain(); A.sfxGain.gain.value = 0.8; A.sfxGain.connect(A.master);
      A.musGain = A.ctx.createGain(); A.musGain.gain.value = 0.32; A.musGain.connect(A.master);
      const len = A.ctx.sampleRate * 1;
      A.noiseBuf = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
      const d = A.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      if (G.Settings) G.Settings.apply();
    },
    setVolumes(sfx, mus) {
      A.vSfx = sfx; A.vMus = mus;
      if (!A.ctx) return;
      A.sfxGain.gain.value = 0.8 * sfx;
      A.musGain.gain.value = 0.32 * mus;
    },
    resume() { A.init(); if (A.ctx && A.ctx.state === 'suspended') A.ctx.resume(); },
    toggleMute() { A.muted = !A.muted; A.applyMute(); return A.muted; },
    // Тишина, если выключено в игре, на сайте площадки или идёт реклама
    applyMute() { if (A.master) A.master.gain.value = A.isSilent() ? 0 : 0.55; },
    isSilent() { return A.muted || !!(G.Platform && G.Platform.silent()); },

    tone(type, f0, f1, dur, vol, when = 0, dest) {
      const c = A.ctx, t = c.currentTime + when;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(dest || A.sfxGain);
      o.start(t); o.stop(t + dur + 0.02);
    },
    noise(dur, vol, freq, q = 1, when = 0, type = 'lowpass', f1) {
      const c = A.ctx, t = c.currentTime + when;
      const s = c.createBufferSource(); s.buffer = A.noiseBuf;
      const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
      if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      const g = c.createGain();
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(A.sfxGain);
      s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
    },

    // Не даём одному звуку играть слишком часто
    play(name, pitch = 1) {
      if (!A.ctx || A.isSilent()) return;
      const now = A.ctx.currentTime;
      const minGap = { shoot: 0.045, hit: 0.03, epop: 0.05, pop: 0.04, eshoot: 0.06 }[name] || 0.02;
      if (A.lastPlay[name] && now - A.lastPlay[name] < minGap) return;
      A.lastPlay[name] = now;
      const p = pitch;
      switch (name) {
        case 'shoot': A.tone('sine', 620 * p, 260 * p, 0.12, 0.16); A.tone('triangle', 1200 * p, 500 * p, 0.05, 0.05); break;
        case 'eshoot': A.tone('square', 220, 90, 0.16, 0.06); A.noise(0.08, 0.08, 900); break;
        case 'pop': A.noise(0.06, 0.12, 2500, 1, 0, 'bandpass'); break;
        case 'hit': A.tone('square', 180 * p, 70, 0.08, 0.08); A.noise(0.07, 0.15, 1400); break;
        case 'die': A.noise(0.35, 0.3, 1200, 1, 0, 'lowpass', 120); A.tone('sawtooth', 300 * p, 40, 0.3, 0.09); break;
        case 'hurt': A.tone('sawtooth', 400, 80, 0.3, 0.18); A.noise(0.2, 0.2, 700); break;
        case 'roll': A.noise(0.22, 0.12, 400, 2, 0, 'bandpass', 2400); break;
        case 'pickup': [0, 0.06, 0.12].forEach((w, i) => A.tone('square', 520 * [1, 1.26, 1.5][i], 520 * [1, 1.26, 1.5][i], 0.09, 0.07, w)); break;
        case 'coin': A.tone('square', 1400, 1400, 0.05, 0.06); A.tone('square', 1900, 1900, 0.12, 0.06, 0.05); break;
        case 'bone': A.tone('triangle', 900, 1300, 0.07, 0.12); A.tone('triangle', 1300, 1700, 0.07, 0.1, 0.06); break;
        case 'heal': [0, 0.08, 0.16].forEach((w, i) => A.tone('sine', [523, 659, 784][i], [523, 659, 784][i], 0.18, 0.14, w)); break;
        case 'item': [0, 0.1, 0.2, 0.32].forEach((w, i) => A.tone('triangle', [392, 523, 659, 1046][i], [392, 523, 659, 1046][i], 0.35, 0.16, w)); break;
        case 'door': A.tone('sine', 90, 50, 0.25, 0.3); A.noise(0.2, 0.2, 300); break;
        case 'clear': [0, 0.09, 0.18].forEach((w, i) => A.tone('triangle', [330, 440, 660][i], [330, 440, 660][i], 0.25, 0.12, w)); break;
        case 'thud': A.tone('sine', 120, 40, 0.3, 0.35); A.noise(0.25, 0.3, 500); break;
        case 'roar': A.tone('sawtooth', 110, 55, 1.0, 0.16); A.tone('sawtooth', 165, 70, 1.0, 0.1); A.noise(0.9, 0.2, 600, 1, 0, 'lowpass', 150); break;
        case 'down': A.tone('triangle', 440, 110, 0.7, 0.2); break;
        case 'revive': [0, 0.1, 0.2, 0.3].forEach((w, i) => A.tone('sine', [440, 554, 659, 880][i], [440, 554, 659, 880][i], 0.25, 0.14, w)); break;
        case 'charge': A.tone('sawtooth', 140, 260, 0.3, 0.08); break;
        case 'beam': A.tone('square', 520 + Math.random() * 60, 480, 0.06, 0.025); break;
        case 'warp': A.tone('sine', 200, 900, 0.5, 0.15); A.tone('sine', 300, 1300, 0.5, 0.08, 0.05); break;
        case 'gameover': [0, 0.3, 0.6].forEach((w, i) => A.tone('triangle', [330, 262, 196][i], [330, 262, 196][i] * 0.98, 0.5, 0.2, w)); break;
        case 'win': [0, 0.15, 0.3, 0.45, 0.6].forEach((w, i) => A.tone('triangle', [523, 659, 784, 1046, 1318][i], [523, 659, 784, 1046, 1318][i], 0.4, 0.15, w)); break;
        case 'blip': A.tone('square', 660, 660, 0.05, 0.06); break;
      }
    },

    // ===== Процедурная музыка: своя тема у этажей, лагеря, боссов и финала =====
    startMusic(floor = 1) {
      if (!A.ctx) return;
      if (A.musFloor !== floor) A.step = 0;
      A.musicOn = true; A.musFloor = floor;
      if (!A.nextNote || A.nextNote < A.ctx.currentTime) A.nextNote = A.ctx.currentTime + 0.1;
      if (!A._timer) A._timer = setInterval(A.schedule, 60);
    },
    stopMusic() { A.musicOn = false; },
    // низкий «удар бочки» и щелчок малого барабана — для боссов
    kick(t, v = 0.45) { A.tone('sine', 140, 38, 0.22, v, t, A.musGain); },
    snare(t, v = 0.12) {
      const c = A.ctx, at = c.currentTime + t;
      const src = c.createBufferSource(); src.buffer = A.noiseBuf;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.8;
      const g = c.createGain(); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.16);
      src.connect(f); f.connect(g); g.connect(A.musGain); src.start(at, Math.random() * 0.5); src.stop(at + 0.18);
    },
    hat(t, v = 0.03) {
      const c = A.ctx, at = c.currentTime + t;
      const src = c.createBufferSource(); src.buffer = A.noiseBuf;
      const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000;
      const g = c.createGain(); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
      src.connect(f); f.connect(g); g.connect(A.musGain); src.start(at, Math.random() * 0.5); src.stop(at + 0.06);
    },
    schedule() {
      if (!A.ctx || !A.musicOn) return;
      const th = A.musFloor;
      const boss = th === 'boss' || th === 'final', hub = th === 'hub';
      const bpm = th === 'final' ? 146 : boss ? 128 : hub ? 74 : 92, st = 60 / bpm / 2; // восьмые
      const progs = {
        1: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]],
        2: [[50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 49, 52]],
        3: [[52, 55, 59], [48, 52, 55], [50, 53, 57], [47, 51, 54]],
        // лагерь — тёплый мажор: до, ля-минор, фа, соль
        hub: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]],
        // босс — тяжёлый минор с полутоновым сдвигом
        boss: [[45, 48, 52], [46, 49, 53], [45, 48, 52], [44, 47, 51]],
        final: [[46, 49, 53], [47, 50, 54], [44, 47, 51], [43, 46, 50]],
      };
      const prog = progs[th] || progs[((th - 1) % 3) + 1] || progs[1];
      const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
      while (A.nextNote < A.ctx.currentTime + 0.25) {
        const s = A.step, t = A.nextNote - A.ctx.currentTime;
        const chord = prog[Math.floor(s / 16) % prog.length];
        if (hub) {
          // лагерь: мягкий пэд, неспешные переборы, треск костра
          if (s % 16 === 0) for (const n of chord) A.tone('sine', mtof(n), mtof(n), st * 15, 0.035, t, A.musGain);
          if (s % 8 === 0) A.tone('triangle', mtof(chord[0] - 24), mtof(chord[0] - 24), st * 7, 0.22, t, A.musGain);
          if (s % 2 === 0) {
            const up = [0, 1, 2, 1], n = chord[up[(s / 2) % 4]] + 12;
            A.tone('triangle', mtof(n), mtof(n), st * 1.8, 0.06, t, A.musGain);
          }
          if (s % 32 === 22) A.tone('sine', mtof(chord[2] + 24), mtof(chord[2] + 24), 1.4, 0.025, t, A.musGain); // светлячок
          if (Math.random() < 0.18) A.noise(0.03, 0.025, 3000 + Math.random() * 3000, 1, t, 'bandpass');
        } else if (boss) {
          // босс: бочка на каждую долю, малый на 2 и 4, гулкий бас восьмыми, резкие удары аккордов
          if (s % 2 === 0) A.kick(t, th === 'final' ? 0.5 : 0.42);
          if (s % 4 === 2) A.snare(t);
          A.hat(t, s % 2 ? 0.035 : 0.02);
          const bn = chord[0] - 24 + (s % 4 === 3 ? 12 : 0);
          A.tone('sawtooth', mtof(bn), mtof(bn), st * 0.8, 0.07, t, A.musGain);
          if ([0, 3, 6, 10].includes(s % 16)) for (const n of chord) A.tone('square', mtof(n + 12), mtof(n + 12), st * 0.7, 0.022, t, A.musGain);
          if (th === 'final' && s % 2 === 1) { const n = chord[(s >> 1) % 3] + 24; A.tone('sine', mtof(n), mtof(n), st * 0.6, 0.04, t, A.musGain); }
          if (s % 32 === 0) A.tone('sawtooth', mtof(chord[0] - 12), mtof(chord[0] - 13), st * 12, 0.05, t, A.musGain); // гул
        } else {
          // этажи: мрачное арпеджио
          if (s % 4 === 0) A.tone('triangle', mtof(chord[0] - 24), mtof(chord[0] - 24), st * 3.5, 0.35, t, A.musGain);
          const arp = [0, 1, 2, 1, 2, 0, 1, 2];
          const n = chord[arp[s % 8]] + (s % 16 >= 8 ? 12 : 0);
          A.tone('sine', mtof(n), mtof(n), st * 0.9, 0.09, t, A.musGain);
          if (s % 16 === 0) A.tone('sine', mtof(chord[2] + 12), mtof(chord[2] + 12), 1.6, 0.05, t, A.musGain);
          if (s % 4 === 2) A.noise(0.05, 0.05, 6000, 1, t, 'highpass');
        }
        A.nextNote += st; A.step++;
      }
    },
  };
})(window.G);
