'use strict';
/* Giữ game trong máy để chơi khi mất mạng. FILES do make-web.mjs điền: đường dẫn -> mã nội dung; bản mới chỉ tải file đã đổi. */
const FILES = {"audio/a.mp3":"3119e66f4371526e","audio/aa.mp3":"c1ad6877680ca75a","audio/aw.mp3":"987f6eb52c039c59","audio/b.mp3":"4e402ee9b928182c","audio/c.mp3":"ac9fea1b6287918b","audio/d.mp3":"aa675f70433b0ca4","audio/dd.mp3":"0404850bd895c20d","audio/e.mp3":"e1b95499e090c4e3","audio/ee.mp3":"252152292a094fce","audio/g.mp3":"963832f1841974b7","audio/good1.mp3":"dc3d950b0767b20e","audio/good2.mp3":"22f8b78e46dd997d","audio/good3.mp3":"029213e617d101cd","audio/h.mp3":"3af00366ad304924","audio/hello.mp3":"05df58a2b8c68add","audio/i.mp3":"057ec69dcc3aa5c9","audio/k.mp3":"6f234a5303a24250","audio/l.mp3":"bea112836ba0a90c","audio/m.mp3":"90b527ae947d5691","audio/n.mp3":"5bde9432d293e8e7","audio/n0.mp3":"9138c6394a955dee","audio/n1.mp3":"80b98e7722b4d446","audio/n2.mp3":"e4920bc42ee9d7db","audio/n3.mp3":"26d033e8a68aa99c","audio/n4.mp3":"bac93b117e4169f4","audio/n5.mp3":"61d2193c04c361cd","audio/n6.mp3":"6a69bb68eac5bf73","audio/n7.mp3":"a7f21b0da805a8f5","audio/n8.mp3":"a4d34e6961c26747","audio/n9.mp3":"0e2c6b05ff48ef1c","audio/o.mp3":"25212cf095918fdf","audio/oo.mp3":"0ea4ac868db650b1","audio/ow.mp3":"b76065dd3e4fccbd","audio/p.mp3":"8db308089a73b76d","audio/q.mp3":"e13180c7e3fc235e","audio/r.mp3":"aa675f70433b0ca4","audio/s.mp3":"73451a35b84d925d","audio/t.mp3":"86583b91260e9281","audio/u.mp3":"37cef3650f70a2ec","audio/uw.mp3":"a08463e951090b9f","audio/v.mp3":"cb369645c12abea1","audio/x.mp3":"73451a35b84d925d","audio/y.mp3":"5b09fdb0979b53a4","fruits.js":"ffbfd2f81df17e7d","game.js":"8175f469e84cfc10","icon-180.png":"93a0ff1651a9292c","icon-192.png":"e4cffd62f3ea821a","icon-512.png":"8fb8d3c34a332a04","icon-mask.png":"04502b8b576a8c6c","img/cam-cat.webp":"a89eacf2ad8b5e54","img/cam.webp":"ced5eb397e42752f","img/chanh-cat.webp":"b83d2748634af499","img/chanh.webp":"ae5d5f3bc813a468","img/dao-cat.webp":"b14fdea14a84de6f","img/dao.webp":"47cebf39e4cb3eb6","img/dau-cat.webp":"50d96abd179df180","img/dau.webp":"019c1bf54886e367","img/duahau-cat.webp":"f955995f80efaf3b","img/duahau.webp":"0a4d6965461ca7be","img/kiwi-cat.webp":"c2647fd6f4e1dfe2","img/kiwi.webp":"88999de2d3b43096","img/le-cat.webp":"4fb90c2e8f21fb22","img/le.webp":"f5535be54ef1cbdd","img/tao-cat.webp":"c7392c0c3dda1bcc","img/tao.webp":"d8e00a60cad3b365","img/thanhlong-cat.webp":"0d3cacc11d861ed2","img/thanhlong.webp":"847466c523c502c0","img/wood.webp":"d762040dc443e72b","img/xoai-cat.webp":"de0890a9a272a0f0","img/xoai.webp":"a03deec32455a3af","index.html":"0d62f3cd7fd59597","letters.js":"ccc28f4c31e79c73","manifest.webmanifest":"266ab3e1a17a14db","shell.js":"4a9606042da715b1","style.css":"8968496d041f09c4","words.js":"f97a837ed54d6bee"};
const STORE = 'trai-cay-hoc-chu';
const key = (p) => new URL(`${p}?h=${FILES[p]}`, registration.scope).href;
const later = (p) => p.startsWith('audio/');
async function hash(buf) { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join(''); }
// Máy chủ có thể còn trả file cũ vài phút sau khi đăng: sai mã thì không cất
async function grab(c, p) {
  const r = await fetch(key(p), { cache: 'no-cache' }); if (!r.ok) throw new Error(`${r.status} ${p}`);
  if (await hash(await r.clone().arrayBuffer()) !== FILES[p]) throw new Error(`stale ${p}`);
  await c.put(key(p), r);
}
async function fill(list) {
  const c = await caches.open(STORE), have = new Set((await c.keys()).map((r) => r.url)), left = list.filter((p) => !have.has(key(p))); let bad = null;
  await Promise.all(Array.from({ length: 8 }, async () => { while (left.length) { const p = left.shift(); try { await grab(c, p); } catch (e) { bad = e; } } }));
  if (bad) throw bad;
}
addEventListener('install', (e) => e.waitUntil(fill(Object.keys(FILES).filter((p) => !later(p))).then(() => skipWaiting())));
addEventListener('activate', (e) => e.waitUntil((async () => {
  const c = await caches.open(STORE), want = new Set(Object.keys(FILES).map(key));
  for (const r of await c.keys()) if (!want.has(r.url)) await c.delete(r);
  await clients.claim();
})()));
addEventListener('message', (e) => { if (e.data === 'fill') e.waitUntil(fill(Object.keys(FILES)).catch(() => {})); });
addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(registration.scope)) return;
  const p = u.href.slice(registration.scope.length).replace(/[?#].*$/, '') || 'index.html'; if (!Object.hasOwn(FILES, p)) return;
  e.respondWith((async () => {
    const c = await caches.open(STORE); let r = await c.match(key(p));
    if (!r) { try { await grab(c, p); r = await c.match(key(p)); } catch { return fetch(e.request); } }
    return r;
  })());
});
