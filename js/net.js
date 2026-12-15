'use strict';
// ===== Сеть: онлайн через WebRTC (PeerJS) или локальный тест между вкладками (BroadcastChannel) =====
// Единый интерфейс:
//   Хост:   G.Net.host(code, transport, {onConn(conn), onReady(), onError(msg)})
//           conn: {id, send(obj), onmsg(fn), onclose(fn), close()}
//   Клиент: G.Net.join(code, transport, {onOpen(conn), onError(msg)})
(function (G) {
  const PREFIX = 'rogatiki-coop-v1-';

  function makeConn(id, sendFn, closeFn) {
    const c = {
      id, open: true, _msg: () => {}, _close: () => {},
      send(o) { if (c.open) { try { sendFn(o); } catch (e) { console.warn(e); } } },
      onmsg(fn) { c._msg = fn; }, onclose(fn) { c._close = fn; },
      close() { if (!c.open) return; c.open = false; try { closeFn && closeFn(); } catch (e) {} c._close(); },
      _recv(o) { c._msg(o); },
      _closed() { if (!c.open) return; c.open = false; c._close(); },
    };
    return c;
  }

  const Net = G.Net = {
    peer: null, bc: null,

    host(code, transport, h) {
      Net.shutdown();
      if (transport === 'local') {
        const bc = Net.bc = new BroadcastChannel(PREFIX + code);
        const conns = new Map();
        bc.onmessage = (e) => {
          const m = e.data;
          if (!m || m.to !== 'host') return;
          if (m.ping) { bc.postMessage({ from: 'host', to: m.from, pong: true }); return; }
          let c = conns.get(m.from);
          if (m.bye) { if (c) { conns.delete(m.from); c._closed(); } return; }
          if (!c) {
            c = makeConn(m.from, (o) => bc.postMessage({ from: 'host', to: m.from, d: o }),
              () => bc.postMessage({ from: 'host', to: m.from, bye: true }));
            conns.set(m.from, c);
            h.onConn(c);
          }
          if (m.d !== undefined) c._recv(m.d);
        };
        setTimeout(() => h.onReady(), 0);
        return;
      }
      if (!window.Peer) { h.onError(G.t('Не загрузилась сетевая библиотека PeerJS (нужен интернет).')); return; }
      const peer = Net.peer = new Peer(PREFIX + code, { debug: 1 });
      peer.on('open', () => h.onReady());
      peer.on('error', (err) => {
        if (err.type === 'unavailable-id') h.onError(G.t('Комната с таким кодом уже существует.'));
        else if (err.type === 'network' || err.type === 'server-error' || err.type === 'socket-error') h.onError(G.t('Нет связи с сервером соединений: {e}', { e: err.type }));
        else console.warn('peer error', err.type, err);
      });
      peer.on('connection', (dc) => {
        const c = makeConn(dc.peer, (o) => dc.send(o), () => dc.close());
        dc.on('open', () => h.onConn(c));
        dc.on('data', (d) => c._recv(d));
        dc.on('close', () => c._closed());
        dc.on('error', () => c._closed());
      });
      peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
    },

    join(code, transport, h) {
      Net.shutdown();
      if (transport === 'local') {
        const myId = 'c' + Math.random().toString(36).slice(2, 9);
        const bc = Net.bc = new BroadcastChannel(PREFIX + code);
        let c = null, ok = false;
        bc.onmessage = (e) => {
          const m = e.data;
          if (!m || m.to !== myId) return;
          if (m.pong && !ok) {
            ok = true;
            c = makeConn('host', (o) => bc.postMessage({ from: myId, to: 'host', d: o }),
              () => bc.postMessage({ from: myId, to: 'host', bye: true }));
            h.onOpen(c);
            return;
          }
          if (!c) return;
          if (m.bye) { c._closed(); return; }
          if (m.d !== undefined) c._recv(m.d);
        };
        bc.postMessage({ from: myId, to: 'host', ping: true });
        addEventListener('beforeunload', () => bc.postMessage({ from: myId, to: 'host', bye: true }));
        setTimeout(() => { if (!ok) h.onError(G.t('Комната не найдена (откройте хост в другой вкладке этого же браузера).')); }, 1500);
        return;
      }
      if (!window.Peer) { h.onError(G.t('Не загрузилась сетевая библиотека PeerJS (нужен интернет).')); return; }
      const peer = Net.peer = new Peer({ debug: 1 });
      let opened = false;
      peer.on('open', () => {
        const dc = peer.connect(PREFIX + code, { serialization: 'json', reliable: true });
        const c = makeConn('host', (o) => dc.send(o), () => dc.close());
        dc.on('open', () => { opened = true; h.onOpen(c); });
        dc.on('data', (d) => c._recv(d));
        dc.on('close', () => c._closed());
        dc.on('error', () => c._closed());
        setTimeout(() => { if (!opened) h.onError(G.t('Не удалось подключиться. Проверьте код комнаты.')); }, 12000);
      });
      peer.on('error', (err) => {
        if (err.type === 'peer-unavailable') h.onError(G.t('Комната не найдена. Проверьте код.'));
        else if (!opened) h.onError(G.t('Ошибка сети: {e}', { e: err.type }));
      });
    },

    shutdown() {
      if (Net.peer) { try { Net.peer.destroy(); } catch (e) {} Net.peer = null; }
      if (Net.bc) { try { Net.bc.close(); } catch (e) {} Net.bc = null; }
    },
  };
})(window.G);
