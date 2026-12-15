'use strict';
// ===== Площадка: CrazyGames SDK v3 или обычный веб =====
// На CrazyGames: реклама между забегами, события «идёт игра», облачные сохранения,
// язык и «выключить звук» с сайта. Везде ещё — заглушки, игра работает как раньше.
(function (G) {
  const SDK_URL = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';

  // Хранилище с API как у localStorage. До init — localStorage, на CrazyGames — SDK.data
  const local = {
    getItem(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    setItem(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    removeItem(k) { try { localStorage.removeItem(k); } catch (e) {} },
  };
  G.Store = local;

  function wantCrazy() {
    const h = location.hostname;
    return /(^|\.)crazygames\./.test(h) || /[?&]cg=1\b/.test(location.search) ||
      ((h === 'localhost' || h === '127.0.0.1') && !/[?&]cg=0\b/.test(location.search));
  }
  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = () => rej(new Error('load ' + src));
      document.head.appendChild(s);
    });
  }

  const P = G.Platform = {
    name: 'web',        // 'crazygames' (в т.ч. локальный режим SDK) или 'web'
    sdk: null,
    sdkMuted: false,    // сайт просит выключить звук
    adPlaying: false,   // идёт видеореклама: игра на паузе, звук выключен
    adBusy: false,      // запрос рекламы — интерфейс заблокирован до ответа
    locale: null,
    playing: false,

    async init() {
      if (!wantCrazy()) return;
      try {
        await loadScript(SDK_URL);
        const SDK = window.CrazyGames && window.CrazyGames.SDK;
        if (!SDK) return;
        await SDK.init();
        if (SDK.environment === 'disabled') return;
        P.sdk = SDK; P.name = 'crazygames';
        try { SDK.game.loadingStart(); } catch (e) {}
        if (SDK.data) G.Store = SDK.data;
        try { P.locale = SDK.user.systemInfo && SDK.user.systemInfo.locale; } catch (e) {}
        const applySettings = (s) => { P.sdkMuted = !!(s && s.muteAudio); P.applyAudio(); };
        applySettings(SDK.game.settings);
        SDK.game.addSettingsChangeListener(applySettings);
      } catch (e) {
        console.warn('CrazyGames SDK недоступен, обычный режим:', e);
        P.sdk = null; P.name = 'web'; G.Store = local;
      }
    },
    loadingDone() { if (P.sdk) try { P.sdk.game.loadingStop(); } catch (e) {} },

    // Звук: учитываем и кнопку в игре (Audio.muted), и сайт, и рекламу
    applyAudio() { if (G.Audio && G.Audio.applyMute) G.Audio.applyMute(); },
    silent() { return P.sdkMuted || P.adPlaying; },

    // Вызывается каждый кадр: сообщает сайту, идёт ли сейчас игра. Без повторов и не чаще
    // раза в 1.1 с (SDK отбрасывает более частые вызовы) — итоговое состояние всё равно дойдёт.
    sentAt: 0,
    setPlaying(on) {
      on = !!on && !P.adBusy;
      if (on === P.playing) return;
      const now = performance.now();
      if (P.sdk && now - P.sentAt < 1100) return;
      P.playing = on; P.sentAt = now;
      if (!P.sdk) return;
      try { on ? P.sdk.game.gameplayStart() : P.sdk.game.gameplayStop(); } catch (e) {}
    },

    // Реклама между забегами. done() вызывается всегда — показали, отказали или ошибка
    midgame(done) {
      if (!P.sdk || P.adBusy) { done && done(); return; }
      P.adBusy = true; P.setPlaying(false);
      let fin = false;
      const finish = () => {
        if (fin) return; fin = true;
        P.adBusy = false; P.adPlaying = false; P.applyAudio();
        done && done();
      };
      try {
        P.sdk.ad.requestAd('midgame', {
          adStarted: () => { P.adPlaying = true; P.applyAudio(); },
          adFinished: finish,
          adError: finish,
        });
      } catch (e) { finish(); }
      setTimeout(finish, 60000); // страховка: игра не должна зависнуть
    },

    happytime() { if (P.sdk) try { P.sdk.game.happytime(); } catch (e) {} },
  };
})(window.G);
