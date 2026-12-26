'use strict';
/* Phần riêng của bản web: chơi khi mất mạng, tự lấy bản mới, tiếng và cử chỉ trên iPad. Nạp trước game.js */
(() => {
  // iPad gạt im lặng vẫn nghe được tiếng đọc (Safari 16.4 trở lên)
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* Safari cũ */ }
  // Safari không cho kéo, phóng to trang khi bé quẹt nhiều ngón
  for (const n of ['touchmove', 'gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(n, (e) => e.preventDefault(), { passive: false });
  if ('serviceWorker' in navigator) {
    const sw = navigator.serviceWorker, had = !!sw.controller; let fresh = false;
    // Bản mới tải xong thì dùng khi đang ở trang đầu, không cắt ngang lúc bé chơi
    sw.addEventListener('controllerchange', () => { if (had) fresh = true; });
    setInterval(() => { if (fresh && !document.querySelector('#home').hidden) location.reload(); }, 1500);
    addEventListener('load', () => sw.register('sw.js', { updateViaCache: 'none' }).then(() => sw.ready).then((r) => r.active && r.active.postMessage('fill')).catch(() => {}));
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  // Android: toàn màn hình và khoá dọc khi bắt đầu chơi. iPad thì thêm vào màn hình chính là toàn màn hình.
  const alone = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;
  if (/Android/.test(navigator.userAgent) && !alone) document.addEventListener('click', async () => {
    if (document.fullscreenElement) return; try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('portrait'); } catch { /* máy không cho */ }
  }, { once: true });
})();
