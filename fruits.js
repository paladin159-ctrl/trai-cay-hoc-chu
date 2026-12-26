'use strict';
/* Trái cây do Gemini vẽ (tools/make-art.mjs cắt ra): img/<tên>.webp là quả nguyên, img/<tên>-cat.webp là mặt cắt. Màu = nước bắn ra khi chém.
   Thêm quả mới: bỏ hai ảnh 520×520 vào www/img rồi thêm một dòng ở đây. */
const FRUITS = { duahau: '#ff4f59', cam: '#ffa52b', tao: '#ffe9a0', kiwi: '#9bd62f', dau: '#ff4d55', thanhlong: '#ff6fae', xoai: '#ffbf2b', chanh: '#ffe640', dao: '#ffb05e', le: '#e3ef86' };
const SPRITE = 520 / 220; // cạnh ảnh so với bán kính quả
const picture = (name) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { console.error('Thiếu ảnh', name); ok(null); }; i.src = `img/${name}.webp`; });
const ART = {}; // tên -> { whole, cut }
let WOOD = null;
const artReady = Promise.all([
  picture('wood').then((i) => { WOOD = i; }),
  ...Object.keys(FRUITS).map(async (n) => { const [whole, cut] = await Promise.all([picture(n), picture(n + '-cat')]); if (whole && cut) ART[n] = { whole, cut }; }),
]);
