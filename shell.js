'use strict';
/* Phần riêng của bản web: tiếng và cử chỉ trên iPad. Nạp trước game.js */
(() => {
  // iPad gạt im lặng vẫn nghe được tiếng đọc (Safari 16.4 trở lên); ears.js đổi kiểu khi mở micro
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* Safari cũ */ }
  // Safari không cho kéo, phóng to trang khi bé quẹt nhiều ngón
  for (const n of ['touchmove', 'gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(n, (e) => e.preventDefault(), { passive: false });
  // Android: toàn màn hình và khoá dọc khi bắt đầu chơi. iPad thì thêm vào màn hình chính là toàn màn hình.
  const alone = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;
  if (/Android/.test(navigator.userAgent) && !alone) document.addEventListener('click', async () => {
    if (document.fullscreenElement) return; try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('portrait'); } catch { /* máy không cho */ }
  }, { once: true });
})();
