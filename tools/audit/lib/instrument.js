// tools/audit/lib/instrument.js — runs in the page before any site script (Playwright addInitScript).
// Counts the things a station can leave behind: listeners on the long-lived targets, observers, timers,
// animation frames, WebGL / WebGPU contexts and audio nodes. Read the numbers with window.__audit.snapshot().
(() => {
  if (window.__audit) return;
  const A = (window.__audit = {
    global: new Map(),           // 'window:resize' -> live count (window, document, html, body, visualViewport, MediaQueryList)
    observers: { ResizeObserver: 0, IntersectionObserver: 0, MutationObserver: 0 },
    intervals: new Set(), timeouts: new Set(), rafs: new Set(),
    rafCalls: 0, rafByStack: new Map(),
    gl: { created: 0, lost: 0, canvases: [] }, gpu: { configured: 0 },
    audio: { contexts: 0, nodes: 0, started: 0, ended: 0, ctxRefs: [] },
    rejections: [],
  });

  // ---- listeners on long-lived targets
  const longLived = (t) => (t === window ? 'window' : t === document ? 'document' : t === document.documentElement ? 'html'
    : t === document.body ? 'body' : (window.visualViewport && t === window.visualViewport) ? 'visualViewport'
    : (typeof MediaQueryList !== 'undefined' && t instanceof MediaQueryList) ? 'mql'
    : (t && t.fonts === undefined && typeof FontFaceSet !== 'undefined' && t instanceof FontFaceSet) ? 'fonts' : null);
  const reg = new WeakMap();    // target -> Map(type -> Map(listener -> Set(capture)))
  const add = EventTarget.prototype.addEventListener;
  const rem = EventTarget.prototype.removeEventListener;
  const cap = (o) => (typeof o === 'boolean' ? o : !!(o && o.capture));
  EventTarget.prototype.addEventListener = function (type, fn, opts) {
    const name = longLived(this);
    if (name && fn) {
      let byType = reg.get(this); if (!byType) reg.set(this, (byType = new Map()));
      let byFn = byType.get(type); if (!byFn) byType.set(type, (byFn = new Map()));
      let caps = byFn.get(fn); if (!caps) byFn.set(fn, (caps = new Set()));
      const c = cap(opts);
      if (!caps.has(c)) {
        caps.add(c);
        const key = `${name}:${type}`;
        A.global.set(key, (A.global.get(key) || 0) + 1);
        const once = opts && typeof opts === 'object' && opts.once;
        const signal = opts && typeof opts === 'object' && opts.signal;
        const drop = () => { if (caps.delete(c)) A.global.set(key, A.global.get(key) - 1); if (!caps.size) byFn.delete(fn); };
        if (once) { const self = this; add.call(self, type, function h() { rem.call(self, type, h, c); drop(); }, c); }
        if (signal) add.call(signal, 'abort', drop, { once: true });
      }
    }
    return add.call(this, type, fn, opts);
  };
  EventTarget.prototype.removeEventListener = function (type, fn, opts) {
    const name = longLived(this);
    if (name && fn) {
      const byFn = reg.get(this) && reg.get(this).get(type);
      const caps = byFn && byFn.get(fn);
      const c = cap(opts);
      if (caps && caps.delete(c)) { const key = `${name}:${type}`; A.global.set(key, A.global.get(key) - 1); }
      if (caps && !caps.size) byFn.delete(fn);        // do not keep the listener (and the page it closes over) alive
    }
    return rem.call(this, type, fn, opts);
  };
  // MediaQueryList.addListener (the old API)
  if (typeof MediaQueryList !== 'undefined' && MediaQueryList.prototype.addListener) {
    const al = MediaQueryList.prototype.addListener; const rl = MediaQueryList.prototype.removeListener;
    MediaQueryList.prototype.addListener = function (fn) { A.global.set('mql:legacy', (A.global.get('mql:legacy') || 0) + 1); return al.call(this, fn); };
    MediaQueryList.prototype.removeListener = function (fn) { A.global.set('mql:legacy', (A.global.get('mql:legacy') || 0) - 1); return rl.call(this, fn); };
  }

  // ---- observers
  for (const name of Object.keys(A.observers)) {
    const Native = window[name];
    if (!Native) continue;
    window[name] = class extends Native {
      constructor(...a) { super(...a); this.__live = false; }
      observe(...a) { if (!this.__live) { this.__live = true; A.observers[name]++; } return super.observe(...a); }
      disconnect() { if (this.__live) { this.__live = false; A.observers[name]--; } return super.disconnect(); }
    };
  }

  // ---- timers and frames
  const si = window.setInterval, ci = window.clearInterval, st = window.setTimeout, ct = window.clearTimeout;
  const raf = window.requestAnimationFrame, caf = window.cancelAnimationFrame;
  window.setInterval = function (fn, ms, ...a) { const id = si.call(window, fn, ms, ...a); A.intervals.add(id); return id; };
  window.clearInterval = function (id) { A.intervals.delete(id); return ci.call(window, id); };
  window.setTimeout = function (fn, ms, ...a) {
    const id = st.call(window, function (...b) { A.timeouts.delete(id); return typeof fn === 'function' ? fn.apply(this, b) : undefined; }, ms, ...a);
    A.timeouts.add(id); return id;
  };
  window.clearTimeout = function (id) { A.timeouts.delete(id); return ct.call(window, id); };
  A.traceRaf = false;
  window.requestAnimationFrame = function (fn) {
    let where = null;
    if (A.traceRaf) { const s = (new Error().stack || '').split('\n').slice(2, 5).map((l) => l.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+\//, '')).join(' < '); where = s; }
    const id = raf.call(window, function (t) {
      A.rafs.delete(id); A.rafCalls++;
      if (where) A.rafByStack.set(where, (A.rafByStack.get(where) || 0) + 1);
      return fn(t);
    });
    A.rafs.add(id); return id;
  };
  window.cancelAnimationFrame = function (id) { A.rafs.delete(id); return caf.call(window, id); };

  // ---- GL and GPU contexts
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...a) {
    const had = this.__auditCtx;
    const ctx = gc.call(this, kind, ...a);
    if (ctx && !had && /^(webgl|webgl2|experimental-webgl)$/.test(kind)) {
      this.__auditCtx = kind; A.gl.created++; A.gl.canvases.push(new WeakRef(this));
      const ge = ctx.getExtension.bind(ctx);
      ctx.getExtension = (n) => {
        const ext = ge(n);
        if (ext && n === 'WEBGL_lose_context' && !ext.__audit) { ext.__audit = true; const l = ext.loseContext.bind(ext); ext.loseContext = () => { A.gl.lost++; this.__auditLost = true; return l(); }; }
        return ext;
      };
    }
    if (ctx && !had && kind === 'webgpu') { this.__auditCtx = kind; A.gpu.configured++; }
    return ctx;
  };

  // ---- audio
  for (const name of ['AudioContext', 'webkitAudioContext']) {
    const Native = window[name];
    if (!Native) continue;
    window[name] = class extends Native { constructor(...a) { super(...a); A.audio.contexts++; A.audio.ctxRefs.push(this); } };
  }
  if (typeof AudioNode !== 'undefined') {
    for (const m of ['createOscillator', 'createGain', 'createBiquadFilter', 'createStereoPanner', 'createPanner', 'createBufferSource', 'createDelay',
      'createDynamicsCompressor', 'createWaveShaper', 'createConvolver', 'createAnalyser', 'createChannelMerger', 'createChannelSplitter', 'createConstantSource']) {
      const f = BaseAudioContext.prototype[m];
      if (!f) continue;
      BaseAudioContext.prototype[m] = function (...a) {
        const n = f.apply(this, a); A.audio.nodes++;
        if (typeof n.start === 'function') { const s = n.start.bind(n); n.start = (...b) => { A.audio.started++; n.addEventListener('ended', () => { A.audio.ended++; }, { once: true }); return s(...b); }; }
        return n;
      };
    }
  }

  window.addEventListener('unhandledrejection', (e) => { A.rejections.push(String(e.reason && e.reason.stack ? e.reason.stack : e.reason).slice(0, 400)); });

  A.snapshot = () => {
    const global = {}; let globalTotal = 0;
    for (const [k, v] of A.global) if (v) { global[k] = v; globalTotal += v; }
    const liveGl = A.gl.canvases.map((r) => r.deref()).filter((c) => c && !c.__auditLost);
    return {
      global, globalTotal,
      observers: { ...A.observers },
      intervals: A.intervals.size, timeouts: A.timeouts.size, rafsPending: A.rafs.size, rafCalls: A.rafCalls,
      glCreated: A.gl.created, glLost: A.gl.lost,
      glAliveNotLost: liveGl.length, glAliveConnected: liveGl.filter((c) => c.isConnected).length,
      gpuConfigured: A.gpu.configured,
      audioContexts: A.audio.contexts, audioState: A.audio.ctxRefs.map((c) => c.state).join(','),
      audioNodes: A.audio.nodes, audioPlaying: A.audio.started - A.audio.ended,
      domNodes: document.getElementsByTagName('*').length,
      styleTags: document.querySelectorAll('style').length,
      headNodes: document.head.childElementCount,
      bodyChildren: document.body.childElementCount,
    };
  };
})();
