'use strict';
/* Nghe bé đọc. Bộ nhận giọng Vosk tiếng Việt chạy ngay trong máy: bản Android ở Ears.kt, bản web dùng vosk.js. Tiếng của bé không ghi lại, không gửi đi đâu.
   Mỗi lượt máy chỉ được chọn trong một danh sách tiếng ngắn (choices trong words.js) nên nghe một tiếng ngắn chắc hơn nghe tự do. */
const Ears = (() => {
  const app = window.Android && window.Android.earsStart ? window.Android : null, grammar = (k) => JSON.stringify(choices(k));
  const HOLD = 350; // tiếng đúng phải giữ nguyên bấy nhiêu mili giây mới tính (bé đọc "hai" không bị nhận ngay thành "ha")
  let state = 'off', turn = null, level = 0; // state: off | loading | ready | denied | error
  const set = (s, p) => { state = s; Ears.onState(s, p); };

  // ---------- Một lượt bé đọc ----------
  const ok = (text) => text.split(' ').some((w) => turn.accept.includes(w)), spoke = (text) => /[^\s]/.test(text.replaceAll('[unk]', ''));
  const end = (r) => { const t = turn; if (!t) return; turn = null; clearTimeout(t.timer); clearTimeout(t.hold); engine.mute(true); t.done(r); };
  function partial(text) {
    if (!turn || performance.now() < turn.from) return; if (text === turn.last) return; turn.last = text; clearTimeout(turn.hold);
    if (ok(text)) turn.hold = setTimeout(() => end('yes'), HOLD);
  }
  function final(text) {
    if (!turn || performance.now() < turn.from) return; clearTimeout(turn.hold); turn.last = ''; if (!text) return;
    if (ok(text)) return end('yes'); turn.said = turn.said || spoke(text) || text.includes('[unk]');
    if (spoke(text)) turn.near++; if (turn.near) { clearTimeout(turn.timer); turn.timer = setTimeout(() => end('no'), 900); } // đọc chưa đúng: chờ thêm chút phòng khi bé tự đọc lại
  }

  // ---------- Android ----------
  window.onEar = (m) => {
    if (m.state === 'partial') partial(m.text); else if (m.state === 'final') final(m.text); else if (m.state === 'level') level = m.level;
    else { set({ loading: 'loading', ready: 'ready', denied: 'denied' }[m.state] || 'error'); if (m.state === 'ready') engine.mute(!turn); else if (m.state !== 'loading') end('silent'); }
  };
  const native = { open: () => app.earsStart(), ask: (k) => app.earsAsk(grammar(k)), close: () => app.earsStop(), mute: (on) => app.earsMute(on) };

  // ---------- Web ----------
  const MODEL = new URL('model/model.tar.gz', document.baseURI).href, FLAG = 'traicay-model'; // đủ địa chỉ vì vosk.js chạy trong worker
  let model = null, loading = null, rec = null, stream = null, nodes = [], deaf = true, ctx = null;
  const script = (src) => new Promise((y, n) => { const s = document.createElement('script'); s.src = src; s.onload = y; s.onerror = () => n(new Error(src)); document.head.append(s); });
  const loadModel = () => loading ||= (async () => {
    if (!window.Vosk) await script('vosk.js');
    let had = false; try { had = !!localStorage.getItem(FLAG); } catch { /* chế độ ẩn danh */ }
    if (!had) { // tải trước để hiện phần trăm; vosk.js lấy lại từ bộ nhớ đệm rồi tự cất vào máy
      const r = await fetch(MODEL); if (!r.ok) throw new Error('model ' + r.status); const all = +r.headers.get('Content-Length') || 33.6e6, rd = r.body.getReader(); let n = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (state === 'loading') set('loading', Math.min(0.99, n / all)); }
    }
    model = await Promise.race([window.Vosk.createModel(MODEL, -1), new Promise((_, n) => setTimeout(() => n(new Error('model: quá lâu')), 120000))]);
    try { localStorage.setItem(FLAG, '1'); } catch { /* chế độ ẩn danh */ }
  })().catch((e) => { loading = null; throw e; });
  const TAP = `registerProcessor('tap', class extends AudioWorkletProcessor { constructor() { super(); this.b = new Float32Array(2048); this.n = 0; }
    process(i) { const x = i[0][0]; if (x) for (let k = 0; k < x.length; k++) { this.b[this.n++] = x[k]; if (this.n === 2048) { this.port.postMessage(this.b.slice()); this.n = 0; } } return true; } })`;
  function feed(x) { let e = 0; for (let i = 0; i < x.length; i += 4) e += x[i] * x[i]; level = Math.min(1, Math.sqrt(e / (x.length / 4)) * 7); if (rec && !deaf) rec.acceptWaveformFloat(x, ctx.sampleRate); }
  function makeRec(rate, key) {
    if (rec) rec.remove(); const r = rec = new model.KaldiRecognizer(rate, grammar(key));
    r.on('partialresult', (m) => { if (r === rec) partial(m.result.partial || ''); }); r.on('result', (m) => { if (r === rec) final(m.result.text || ''); });
  }
  const session = (type) => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch { /* Safari cũ */ } };
  const web = {
    async open() {
      if (!navigator.mediaDevices || !window.WebAssembly) return set('error'); set('loading', 0); session('play-and-record');
      let mine; try { mine = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); } catch (e) { session('playback'); return state === 'loading' && set(e.name === 'NotAllowedError' ? 'denied' : 'error'); }
      const drop = () => mine.getTracks().forEach((t) => t.stop()); if (state !== 'loading') return drop();
      try {
        stream = mine; await loadModel(); if (stream !== mine) return drop();
        ctx = Ears.context(); await ctx.resume(); const src = ctx.createMediaStreamSource(mine); let tap;
        if (ctx.audioWorklet) { await (ctx.tapReady ||= ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([TAP], { type: 'text/javascript' })))); if (stream !== mine) return drop(); tap = new AudioWorkletNode(ctx, 'tap'); tap.port.onmessage = (e) => feed(e.data); }
        else { tap = ctx.createScriptProcessor(2048, 1, 1); tap.onaudioprocess = (e) => feed(e.inputBuffer.getChannelData(0).slice()); }
        const mute = ctx.createGain(); mute.gain.value = 0; src.connect(tap); tap.connect(mute); mute.connect(ctx.destination); nodes = [src, tap, mute];
        mine.getAudioTracks()[0].onended = () => { if (stream === mine) { web.close(); set('error'); end('silent'); } }; set('ready');
      } catch (e) { console.error(e); if (stream === mine) { web.close(); set('error'); } else drop(); }
    },
    close() { nodes.forEach((n) => n.disconnect()); nodes = []; if (stream) stream.getTracks().forEach((t) => { t.onended = null; t.stop(); }); stream = null; if (rec) rec.remove(); rec = null; session('playback'); },
    ask(k) { makeRec(ctx.sampleRate, k); },
    mute(on) { deaf = on; },
  };

  const engine = app ? native : web;
  return {
    onState() {}, context: () => null,
    get state() { return state; }, get level() { return level; }, get listening() { return !!turn; },
    open() { if (state !== 'ready' && state !== 'loading') { state = 'loading'; engine.open(); } },
    close() { end('silent'); if (state !== 'off') engine.close(); set('off'); },
    // Nghe trong `sec` giây. Trả về 'yes' (đúng) | 'no' (có đọc nhưng chưa đúng) | 'silent' (không nghe thấy gì)
    listen: (key, sec) => new Promise((done) => {
      end('silent'); if (state !== 'ready') return done('silent');
      turn = { accept: HEAR[key], done, near: 0, said: false, last: '', from: performance.now() + 120, timer: 0 };
      const late = () => end(turn.said ? 'no' : 'silent'); turn.timer = setTimeout(() => { if (turn.last) turn.timer = setTimeout(late, 1500); else late(); }, sec * 1000); // bé đang đọc dở thì chờ thêm
      engine.ask(key); engine.mute(false);
    }),
    cancel: () => end('silent'),
    // Cho bài đo: đưa thẳng âm thanh vào, trả về các tiếng máy nghe được
    async bench(rate) {
      await loadModel(); let r, left = 0, texts = [], done; const tick = (t) => { if (t) texts.push(t); if (!--left) done(texts.join(' ')); };
      return (key, x) => new Promise((y) => { if (r) r.remove(); r = new model.KaldiRecognizer(rate, grammar(key)); r.on('partialresult', () => tick('')); r.on('result', (m) => tick(m.result.text)); done = y; texts = []; const n = 2048; left = Math.ceil(x.length / n) + 1; for (let i = 0; i < x.length; i += n) r.acceptWaveformFloat(x.slice(i, i + n), rate); r.retrieveFinalResult(); });
    },
  };
})();
