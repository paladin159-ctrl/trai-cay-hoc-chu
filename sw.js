'use strict';
/* Bản web không lưu ngoại tuyến. File này chỉ để máy nào lỡ mở bản đầu (có lưu) thì tự dọn; game không còn nạp nó. */
addEventListener('install', () => skipWaiting());
addEventListener('activate', (e) => e.waitUntil(caches.delete('trai-cay-hoc-chu').then(() => registration.unregister())));
