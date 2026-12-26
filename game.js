'use strict';
/* Luật chơi: mỗi lần MỘT quả rơi xuống; bé quẹt tay chém đôi; chữ hiện ra, máy đọc, chờ bé đọc theo, máy đọc lại; rồi quả tiếp theo mới rơi. */
const FALL = 7;        // số giây một quả rơi hết màn hình
const WAIT_CHILD = 2.2; // số giây chờ bé đọc theo sau mỗi lần máy đọc
const PRAISE_EVERY = 5; // cứ chém bấy nhiêu quả thì khen một câu

const $ = (s) => document.querySelector(s), cv = $('#c'), g = cv.getContext('2d'), rand = (a, b) => a + Math.random() * (b - a);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const COLORS = ['#e0303d', '#1f7fd6', '#2c9a3e', '#8a3fc4', '#e06a00', '#d42a86', '#0f8f93'];
let W, H, D, R, wood, art = {}; // art: ảnh đã thu về đúng cỡ màn hình

// ---------- Âm thanh ----------
const ac = new (window.AudioContext || window.webkitAudioContext)(), bank = {}; let talking = null;
const load = (k) => (bank[k] ||= fetch(`audio/${k}.mp3`).then((r) => { if (!r.ok) throw new Error(k); return r.arrayBuffer(); }).then((b) => ac.decodeAudioData(b)));
function hush() { if (talking) { talking.onended = null; try { talking.stop(); } catch { /* đã dừng */ } talking = null; } }
let turn = 0;
async function say(k) { // trả về độ dài câu, tính bằng giây
  const my = ++turn; hush(); let b; try { b = await load(k); } catch { delete bank[k]; return 0.6; }
  if (my !== turn) return 0;
  const s = talking = ac.createBufferSource(); s.buffer = b; s.connect(ac.destination); s.start(); return b.duration;
}
const noise = (() => { const b = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })();
function whoosh(f0, f1, len, vol, type = 'bandpass', at = 0) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(), t = ac.currentTime + at; s.buffer = noise; f.type = type; f.Q.value = 1.2;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + len * 0.25); v.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(v).connect(ac.destination); s.start(t); s.stop(t + len);
}
function pop() { const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + 0.12; o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(880, t + 0.12); v.gain.setValueAtTime(0.18, t); v.gain.exponentialRampToValueAtTime(0.001, t + 0.22); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + 0.24); }

// ---------- Khung hình ----------
function size() {
  const w0 = W, h0 = H; D = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  if (w0 && game && game.fruit) { game.fruit.x *= W / w0; game.fruit.y *= H / h0; } // xoay máy giữa chừng
  cv.width = W * D; cv.height = H * D; R = Math.min(W * 0.27, H * 0.16);
  const px = Math.round(R * SPRITE * D), fit = (img) => { const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = px; q.imageSmoothingQuality = 'high'; q.drawImage(img, 0, 0, px, px); return c; };
  const dark = (c) => { const q = c.getContext('2d'); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#1a080466'; q.fillRect(0, 0, px, px); return c; };
  for (const n in ART) art[n] = { whole: fit(ART[n].whole), cut: fit(ART[n].cut), shadow: dark(fit(ART[n].whole)) };
  wood = document.createElement('canvas'); wood.width = W * D; wood.height = H * D; const q = wood.getContext('2d'), k = WOOD ? Math.max(wood.width / WOOD.width, wood.height / WOOD.height) : 0;
  q.fillStyle = '#5b2f1e'; q.fillRect(0, 0, wood.width, wood.height); if (WOOD) q.drawImage(WOOD, (wood.width - WOOD.width * k) / 2, (wood.height - WOOD.height * k) / 2, WOOD.width * k, WOOD.height * k);
}
const put = (img, x, y, a, k = 1) => { const s = R * SPRITE * k; g.save(); g.translate(x, y); g.rotate(a); g.drawImage(img, -s / 2, -s / 2, s, s); g.restore(); };

// ---------- Trận chơi ----------
let game = null;
class Game {
  constructor(set) {
    this.set = { abc: LETTERS, 123: NUMBERS, all: [...LETTERS, ...NUMBERS] }[set]; this.deck = []; this.baskets = []; this.n = 0; this.t = 0;
    this.halves = []; this.drops = []; this.stains = []; this.fruit = this.card = null; this.tasks = []; this.missed = 1; // quả đầu tiên có bàn tay chỉ cách chém
    say('hello'); this.after(1.6, () => this.next());
  }
  after(s, f) { this.tasks.push([this.t + s, f]); }
  next() {
    if (!this.deck.length) { const last = this.item; this.deck = shuffle([...this.set]); if (this.deck.at(-1) === last) this.deck.reverse(); }
    if (!this.baskets.length) this.baskets = shuffle(Object.keys(ART));
    this.item = this.deck.pop(); load(this.item[1]).catch(() => { delete bank[this.item[1]]; }); this.drop(this.baskets.pop());
  }
  drop(kind) { this.fruit = { kind, x: rand(W * 0.32, W * 0.68), y: -R * 1.3, a: rand(-0.4, 0.4), spin: rand(-0.35, 0.35) }; }
  slice(angle) {
    const f = this.fruit; this.fruit = null; this.missed = 0; this.n++; showCount(this.n);
    let a = angle; if (Math.cos(a) < 0) a += Math.PI; // nửa trên luôn là nửa trên
    for (const s of [-1, 1]) this.halves.push({ kind: f.kind, x: f.x, y: f.y, a: 0, cut: a, rot: f.a, s, vx: -Math.sin(a) * s * 190 + s * 60, vy: Math.cos(a) * s * 130 - 190, w: s * rand(0.7, 1.3), t: 0 });
    const c = FRUITS[f.kind];
    for (let i = 0; i < 26; i++) { const d = rand(0, 7), v = rand(80, 420); this.drops.push({ x: f.x, y: f.y, vx: Math.cos(d) * v, vy: Math.sin(d) * v - 120, r: rand(3, 10) * R / 100, c, t: 0 }); }
    this.stains.push({ x: f.x, y: f.y, c, t: 0, blobs: Array.from({ length: 9 }, (_, i) => [Math.cos(i * 2.4) * rand(0.2, 1.1), Math.sin(i * 2.4) * rand(0.2, 1), rand(0.12, 0.42)]) });
    this.flash = { x: f.x, y: f.y, a, t: 0 };
    whoosh(3800, 900, 0.16, 0.5); whoosh(900, 180, 0.28, 0.7, 'lowpass', 0.04); pop();
    this.card = { c: this.item[0], color: COLORS[this.n % COLORS.length], x: f.x, y: f.y, t: 0, out: 0, talk: 9 };
    this.lesson(0.45, 2);
  }
  // Đọc `times` lần, sau mỗi lần chờ bé đọc theo
  lesson(delay, times) {
    this.tasks = []; const card = this.card;
    this.after(delay, async () => {
      const len = await say(this.item[1]); if (game !== this || this.card !== card || card.out) return; card.talk = 0;
      this.tasks = [];
      this.after(len + WAIT_CHILD, () => {
        if (times > 1) return this.lesson(0, times - 1);
        const wow = this.n % PRAISE_EVERY === 0; if (wow) say('good' + (1 + (this.n / PRAISE_EVERY - 1) % 3));
        card.out = 0.001; this.after(wow ? 1.3 : 0.55, () => { this.card = null; this.next(); });
      });
    });
  }
  tap(x, y) { const c = this.card; if (c && !c.out && c.t > 0.5 && Math.hypot(x - W / 2, y - H * 0.45) < this.cardR()) this.lesson(0, 1); } // chạm vào chữ để nghe lại
  cardR() { return Math.min(W * 0.41, H * 0.27); }
  step(dt) {
    this.t += dt; const due = this.tasks.filter((x) => x[0] <= this.t); this.tasks = this.tasks.filter((x) => x[0] > this.t); due.forEach((x) => x[1]());
    const f = this.fruit;
    if (f) {
      f.y += (H + R * 2.6) / (FALL + Math.min(3, this.missed) * 1.2) * dt; f.a += f.spin * dt;
      if (f.y > H + R * 1.2) { this.missed++; this.drop(f.kind); } // chưa chém được: vẫn quả ấy rơi lại, không phạt
    }
    for (const h of this.halves) { h.t += dt; h.vy += 1050 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.a += h.w * dt; } this.halves = this.halves.filter((h) => h.y < H + R * 2);
    for (const d of this.drops) { d.t += dt; d.vy += 900 * dt; d.x += d.vx * dt; d.y += d.vy * dt; } this.drops = this.drops.filter((d) => d.t < 1.1);
    for (const s of this.stains) s.t += dt; this.stains = this.stains.filter((s) => s.t < 5);
    if (this.flash && (this.flash.t += dt) > 0.22) this.flash = null;
    if (this.card) { this.card.t += dt; this.card.talk += dt; if (this.card.out) this.card.out += dt; }
  }
  draw() {
    for (const s of this.stains) { g.globalAlpha = 0.4 * Math.min(1, (5 - s.t) / 2); g.fillStyle = s.c; g.beginPath(); for (const [x, y, r] of s.blobs) { g.moveTo(s.x + x * R, s.y + y * R); g.arc(s.x + x * R, s.y + y * R, r * R, 0, 7); } g.fill(); } g.globalAlpha = 1;
    const f = this.fruit;
    if (f) { put(art[f.kind].shadow, f.x + R * 0.08, f.y + R * 0.13, f.a); put(art[f.kind].whole, f.x, f.y, f.a); if (this.missed && f.y > H * 0.12) this.hand(f); }
    if (this.card) this.drawCard(this.card);
    for (const h of this.halves) { // mỗi nửa là mặt cắt bị che đi một bên theo đường chém
      g.save(); g.translate(h.x, h.y); g.rotate(h.a + h.cut); g.beginPath(); g.rect(-R * 2, h.s < 0 ? -R * 2 : 0, R * 4, R * 2); g.clip(); g.rotate(-h.cut); put(art[h.kind].cut, 0, 0, h.rot); g.restore();
    }
    for (const d of this.drops) { g.globalAlpha = Math.min(1, (1.1 - d.t) * 2); g.fillStyle = d.c; g.beginPath(); g.arc(d.x, d.y, d.r, 0, 7); g.fill(); } g.globalAlpha = 1;
    if (this.flash) { const { x, y, a, t } = this.flash, k = 1 - t / 0.22; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, R * 2.1, R * 0.09 * k, 0, 0, 7); g.fill(); g.restore(); }
  }
  drawCard(c) {
    const p = Math.min(1, c.t / 0.45), e = 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2, m = 1 - (1 - p) ** 3, q = Math.min(1, c.out / 0.4);
    const x = c.x + (W / 2 - c.x) * m, y = c.y + (H * 0.45 - c.y) * m - q * q * H * 0.8, r = this.cardR() * Math.max(0.01, e);
    const beat = c.talk < 0.6 ? Math.sin(c.talk / 0.6 * Math.PI) * 0.12 : 0;
    g.fillStyle = '#1a080455'; g.beginPath(); g.arc(x, y + r * 0.07, r, 0, 7); g.fill(); g.fillStyle = c.color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(x, y, r * 0.93, 0, 7); g.fill();
    drawGlyph(g, c.c, x, y, r * (1 + beat) / 100, c.color, 18);
  }
  hand(f) { // bàn tay quẹt ngang qua quả
    const p = (this.t % 1.5) / 1.1; if (p > 1) return; const k = p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2, x = f.x + (k * 2 - 1) * R * 1.35, y = f.y + R * 0.1;
    g.globalAlpha = Math.min(1, p * 6, (1 - p) * 6); g.lineCap = 'round'; g.strokeStyle = '#ffffffaa'; g.lineWidth = R * 0.1; g.beginPath(); g.moveTo(f.x - R * 1.35, y); g.lineTo(x, y); g.stroke();
    g.save(); g.translate(x, y); g.scale(R / 100, R / 100); g.rotate(-0.25); const h = new Path2D('M-10 0C-10-14 12-14 12 0V38C14 30 30 30 31 41C34 35 48 36 49 47C53 43 65 46 65 56V84C65 108 50 120 28 120C6 120-4 112-14 96L-34 66C-40 54-24 46-16 56L-10 64Z');
    g.fillStyle = '#ffd9b0'; g.strokeStyle = '#7a4327'; g.lineWidth = 5; g.lineJoin = 'round'; g.fill(h); g.stroke(h); g.restore(); g.globalAlpha = 1;
  }
}

// ---------- Ngón tay ----------
const trails = new Map(); // mỗi ngón một vệt
const from = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy); };
cv.addEventListener('pointerdown', (e) => { ac.resume(); trails.set(e.pointerId, { pts: [{ x: e.clientX, y: e.clientY, t: performance.now() }], far: 0 }); });
addEventListener('pointermove', (e) => {
  const tr = trails.get(e.pointerId); if (!tr || !game) return; const now = performance.now(), b = { x: e.clientX, y: e.clientY, t: now }, a = tr.pts.at(-1); tr.pts.push(b); tr.far += Math.hypot(b.x - a.x, b.y - a.y);
  const f = game.fruit, start = tr.pts.find((p) => now - p.t < 160) || a, dx = b.x - start.x, dy = b.y - start.y;
  // Vùng chém rộng hơn quả một chút cho tay bé; chỉ cần quẹt một đoạn ngắn
  if (f && f.y > -R * 0.6 && Math.hypot(dx, dy) > R * 0.3 && from(f, a, b) < R * 1.05) game.slice(Math.atan2(dy, dx));
});
const lift = (e) => { const tr = trails.get(e.pointerId); if (tr) { tr.up = true; if (e.type === 'pointerup' && tr.far < 14 && game) game.tap(e.clientX, e.clientY); } };
addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
function drawTrails() {
  const now = performance.now(); g.lineCap = g.lineJoin = 'round';
  for (const [id, tr] of trails) {
    const p = tr.pts.filter((q) => now - q.t < 180); if (tr.up && !p.length) { trails.delete(id); continue; } if (tr.pts.length > 60) tr.pts = tr.pts.slice(-30);
    for (let i = 1; i < p.length; i++) { const k = i / p.length; g.strokeStyle = '#ffe27a88'; g.lineWidth = 20 * k; g.beginPath(); g.moveTo(p[i - 1].x, p[i - 1].y); g.lineTo(p[i].x, p[i].y); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 9 * k; g.stroke(); }
  }
}

// ---------- Màn hình ----------
const num = document.createTextNode('0');
function showCount(n) { num.data = n; }
function drawBowl() {
  const c = $('#bowl'), q = c.getContext('2d'); q.clearRect(0, 0, 720, 440);
  for (const [n, x, y, s, a, cut] of [['thanhlong', 190, 130, 240, -0.4], ['duahau', 365, 140, 290, 0.1], ['le', 540, 140, 250, 0.35], ['cam', 95, 285, 230, -0.2], ['tao', 615, 285, 230, 0.2], ['kiwi', 260, 310, 230, -0.15, 1], ['dau', 455, 310, 215, 0.15]]) { q.save(); q.translate(x, y); q.rotate(a); q.drawImage(ART[n][cut ? 'cut' : 'whole'], -s / 2, -s / 2, s, s); q.restore(); }
}
function start(set) { ac.resume(); $('#home').hidden = true; $('#back').hidden = $('#count').hidden = false; showCount(0); game = new Game(set); }
function home() { turn++; hush(); game = null; $('#home').hidden = false; $('#back').hidden = $('#count').hidden = true; }
window.onBack = () => { if (!game) return false; home(); return true; };
$('nav').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) start(b.dataset.set); });
$('#back').addEventListener('click', home);
addEventListener('resize', () => { if (wood) size(); }); addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) ac.suspend(); else if (game) ac.resume(); });
$('#count').append(Object.assign(new Image(), { src: 'img/tao.webp', alt: '' }), num);

let last = 0;
function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(wood, 0, 0); g.setTransform(D, 0, 0, D, 0, 0);
  if (game) { game.step(dt); if (game) game.draw(); drawTrails(); }
  requestAnimationFrame(frame);
}
artReady.then(() => { size(); drawBowl(); document.body.classList.add('ready'); requestAnimationFrame(frame); });
