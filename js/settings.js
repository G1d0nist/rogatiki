'use strict';
// ===== Настройки игрока (хранятся в браузере) =====
(function (G) {
  const KEY = 'rogatiki.settings.v1';
  const DEF_KEYS = {
    up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD',
    shootUp: 'ArrowUp', shootDown: 'ArrowDown', shootLeft: 'ArrowLeft', shootRight: 'ArrowRight',
    roll: 'Space', use: 'KeyE', mute: 'KeyM',
  };
  G.ACTIONS = [
    ['up', 'Идти вверх'], ['down', 'Идти вниз'], ['left', 'Идти влево'], ['right', 'Идти вправо'],
    ['shootUp', 'Стрелять вверх'], ['shootDown', 'Стрелять вниз'], ['shootLeft', 'Стрелять влево'], ['shootRight', 'Стрелять вправо'],
    ['roll', 'Перекат'], ['use', 'Построить / улучшить'], ['mute', 'Вкл/выкл звук'],
  ];
  const DEF = {
    showStats: true, showItemInfo: true, showItems: true, showNames: true, shake: true, vibrate: true,
    sfx: 80, music: 60,
  };

  const S = G.Settings = {
    data: null,
    load() {
      let d = {};
      try { d = JSON.parse(G.Store.getItem(KEY)) || {}; } catch (e) {}
      S.data = Object.assign({}, DEF, d);
      S.data.keys = Object.assign({}, DEF_KEYS, d.keys || {});
    },
    save() {
      try { G.Store.setItem(KEY, JSON.stringify(S.data)); } catch (e) {}
      S.apply();
    },
    apply() { if (G.Audio && G.Audio.setVolumes) G.Audio.setVolumes(S.data.sfx / 100, S.data.music / 100); },
    resetKeys() { S.data.keys = Object.assign({}, DEF_KEYS); S.save(); },
    // Назначить клавишу; если она занята другим действием — меняем их местами
    bind(action, code) {
      const k = S.data.keys;
      const other = Object.keys(k).find((a) => a !== action && k[a] === code);
      if (other) k[other] = k[action];
      k[action] = code;
      S.save();
    },
    keyName(code) {
      if (!code) return '—';
      const map = {
        Space: 'Пробел', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
        ShiftLeft: 'Л.Shift', ShiftRight: 'П.Shift', ControlLeft: 'Л.Ctrl', ControlRight: 'П.Ctrl',
        AltLeft: 'Л.Alt', AltRight: 'П.Alt', Enter: 'Enter', Tab: 'Tab', Backspace: 'Backspace',
        CapsLock: 'Caps', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']',
        Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\',
      };
      if (map[code]) return G.t ? G.t(map[code]) : map[code];
      if (code.startsWith('Key')) return code.slice(3);
      if (code.startsWith('Digit')) return code.slice(5);
      if (code.startsWith('Numpad')) return 'Num ' + code.slice(6);
      return code;
    },
    // на сенсорном экране «действие» — это кнопка с ладонью
    k(action) { return action === 'use' && G.Touch && G.Touch.on ? '✋' : S.keyName(S.data.keys[action]); },
  };
  S.load();
})(window.G);
