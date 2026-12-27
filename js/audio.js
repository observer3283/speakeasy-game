/* ============================================================
   SpeakEasy — Ночная смена · синтезированный звук (Web Audio)
   Никаких внешних файлов: лаунж-эмбиент и эффекты генерируются на лету.
   ============================================================ */
(function () {
  'use strict';
  const SA = {
    ctx: null, master: null, music: null, sfxBus: null, noiseBuf: null,
    timer: null, step: 0, mood: 'lounge', cfg: { music: true, sfx: true, vol: 60 }
  };
  const AC = window.AudioContext || window.webkitAudioContext;
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);

  const PROGS = {
    lounge: [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62]],
    deep:   [[57, 60, 64, 67], [50, 53, 57, 60], [55, 58, 62, 65], [52, 55, 59, 62]],
    tense:  [[45, 48, 52, 55], [46, 50, 53, 57], [45, 48, 52, 55], [44, 47, 51, 54]],
    dawn:   [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]]
  };
  const PLUCK_SCALE = [69, 72, 74, 76, 79, 81, 84, 86];

  function init() {
    if (!AC) return null;
    if (SA.ctx) return SA.ctx;
    try {
      const c = new AC();
      SA.ctx = c;
      SA.master = c.createGain();
      SA.master.connect(c.destination);
      SA.music = c.createGain();
      SA.music.gain.value = 0.3;
      SA.music.connect(SA.master);
      SA.sfxBus = c.createGain();
      SA.sfxBus.gain.value = 0.85;
      SA.sfxBus.connect(SA.master);
      // буфер шума для «винила» и эффектов
      const len = Math.floor(c.sampleRate * 2);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      SA.noiseBuf = buf;
      applyGains();
    } catch (e) {
      SA.ctx = null;
    }
    return SA.ctx;
  }

  function applyGains() {
    if (!SA.ctx || !SA.master) return;
    const v = Math.max(0, Math.min(100, Number(SA.cfg.vol) || 0)) / 100;
    SA.master.gain.setTargetAtTime(v * 0.9, SA.ctx.currentTime, 0.05);
  }

  function configure(s) {
    SA.cfg.music = !!s.music;
    SA.cfg.sfx = !!s.sfx;
    SA.cfg.vol = s.vol;
    if (SA.ctx) {
      applyGains();
      if (SA.cfg.music) start(); else stop();
    }
  }

  function makeVinyl() {
    const c = SA.ctx;
    if (!c || !SA.noiseBuf) return;
    const src = c.createBufferSource();
    src.buffer = SA.noiseBuf; src.loop = true;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400;
    const g = c.createGain(); g.gain.value = 0.035;
    src.connect(f); f.connect(g); g.connect(SA.music);
    src.start();
  }

  /* ---------- аккорды и пэды ---------- */
  function pad(notes, when, dur, vol) {
    const c = SA.ctx;
    const g = c.createGain();
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = 0.4;
    g.connect(f); f.connect(SA.music);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(vol, when + 1.2);
    g.gain.setValueAtTime(vol, when + Math.max(1.3, dur - 1.4));
    g.gain.linearRampToValueAtTime(0.0001, when + dur);
    notes.forEach((n, i) => {
      for (let k = 0; k < 2; k++) {
        const o = c.createOscillator();
        o.type = k ? 'sine' : 'triangle';
        o.frequency.value = midi(n);
        o.detune.value = k ? 5 : -4;
        const og = c.createGain();
        og.gain.value = (k ? 0.5 : 0.32) / notes.length;
        o.connect(og); og.connect(g);
        o.start(when); o.stop(when + dur + 0.1);
      }
    });
  }

  function bass(note, when, dur, vol) {
    const c = SA.ctx;
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = midi(note);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(vol, when + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g); g.connect(SA.music);
    o.start(when); o.stop(when + dur + 0.05);
  }

  function pluck(note, when, vol) {
    const c = SA.ctx;
    const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = midi(note);
    const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = midi(note + 12) * 1.002;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(vol, when + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 1.1);
    let out = g;
    if (c.createStereoPanner) {
      const p = c.createStereoPanner(); p.pan.value = Math.random() * 1.2 - 0.6;
      g.connect(p); out = p;
    }
    o.connect(g); o2.connect(g);
    out.connect(SA.music);
    o.start(when); o.stop(when + 1.2); o2.start(when); o2.stop(when + 1.2);
  }

  function tick() {
    const c = SA.ctx;
    if (!c || !SA.cfg.music || c.state !== 'running') return;
    const now = c.currentTime + 0.06;
    const prog = PROGS[SA.mood] || PROGS.lounge;
    const chord = prog[SA.step % prog.length];
    pad(chord, now, 3.5, 0.2);
    bass(chord[0] - 24, now, 3.0, 0.15);
    const plucks = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < plucks; i++) {
      if (Math.random() < 0.72) {
        const note = PLUCK_SCALE[Math.floor(Math.random() * PLUCK_SCALE.length)];
        pluck(note, now + 0.5 + Math.random() * 2.5, 0.035 + Math.random() * 0.025);
      }
    }
    SA.step++;
  }

  function start() {
    if (!SA.cfg.music) return;
    const c = init();
    if (!c) return;
    if (c.state === 'suspended') c.resume().catch(() => {});
    if (SA.timer) return;
    if (!SA._vinyl) { SA._vinyl = true; makeVinyl(); }
    tick();
    SA.timer = setInterval(tick, 3200);
  }

  function stop() {
    if (SA.timer) { clearInterval(SA.timer); SA.timer = null; }
  }

  function setMood(m) {
    if (!PROGS[m]) m = 'lounge';
    if (SA.mood !== m) { SA.mood = m; SA.step = 0; }
  }

  /* ---------- эффекты ---------- */
  function tone(o) {
    const c = SA.ctx; const t0 = c.currentTime + (o.when || 0);
    const osc = c.createOscillator(); osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.freq, t0);
    if (o.freq2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.freq2), t0 + o.dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(o.vol || 0.1, t0 + (o.attack || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    osc.connect(g); g.connect(SA.sfxBus);
    osc.start(t0); osc.stop(t0 + o.dur + 0.05);
  }

  function noise(o) {
    const c = SA.ctx; const t0 = c.currentTime + (o.when || 0);
    const src = c.createBufferSource(); src.buffer = SA.noiseBuf; src.loop = true;
    const f = c.createBiquadFilter(); f.type = o.type || 'bandpass';
    f.frequency.setValueAtTime(o.f0 || 1000, t0);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t0 + o.dur);
    f.Q.value = o.q || 1;
    const g = c.createGain();
    const v = o.vol || 0.15;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(v, t0 + (o.attack || 0.02));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    src.connect(f); f.connect(g); g.connect(SA.sfxBus);
    src.start(t0); src.stop(t0 + o.dur + 0.05);
  }

  const FX = {
    tap() { tone({ freq: 1200, freq2: 900, type: 'sine', dur: 0.05, vol: 0.05 }); },
    door() {
      tone({ freq: 1318, type: 'sine', dur: 0.5, vol: 0.09 });
      tone({ freq: 1760, type: 'sine', dur: 0.45, vol: 0.07, when: 0.09 });
      tone({ freq: 2093, type: 'sine', dur: 0.35, vol: 0.05, when: 0.18 });
    },
    cash() {
      tone({ freq: 1568, type: 'square', dur: 0.1, vol: 0.05 });
      tone({ freq: 2093, type: 'square', dur: 0.22, vol: 0.045, when: 0.07 });
      tone({ freq: 2637, type: 'sine', dur: 0.35, vol: 0.07, when: 0.11 });
    },
    glass() {
      tone({ freq: 2200, type: 'sine', dur: 0.2, vol: 0.09 });
      tone({ freq: 3100, type: 'sine', dur: 0.12, vol: 0.05, when: 0.02 });
      noise({ f0: 3200, q: 4, dur: 0.18, vol: 0.1 });
    },
    cheer() {
      noise({ f0: 700, f1: 1500, q: 0.7, dur: 1.5, vol: 0.2, attack: 0.25 });
      noise({ f0: 2400, q: 1.2, dur: 0.9, vol: 0.08, attack: 0.15, when: 0.1 });
      tone({ freq: 392, freq2: 523, type: 'triangle', dur: 0.4, vol: 0.05, when: 0.05 });
      tone({ freq: 523, freq2: 659, type: 'triangle', dur: 0.5, vol: 0.045, when: 0.25 });
    },
    whoosh() { noise({ f0: 2600, f1: 280, q: 1.4, dur: 0.42, vol: 0.22, attack: 0.04 }); },
    phone() {
      for (let i = 0; i < 2; i++) {
        const w = i * 0.32;
        tone({ freq: 175, type: 'sawtooth', dur: 0.2, vol: 0.06, when: w, attack: 0.02 });
        tone({ freq: 178, type: 'square', dur: 0.2, vol: 0.025, when: w, attack: 0.02 });
      }
    },
    serve() {
      noise({ f0: 1700, f1: 620, q: 2.2, dur: 0.5, vol: 0.12, attack: 0.04 });
      noise({ f0: 4800, q: 3, dur: 0.28, vol: 0.05, when: 0.12, attack: 0.05 });
      tone({ freq: 1760, type: 'sine', dur: 0.45, vol: 0.06, when: 0.32 });
    },
    sax() {
      const notes = [62, 65, 69, 72, 74, 72, 69];
      notes.forEach((n, i) => {
        const when = i * 0.28 + (i === 3 ? 0.12 : 0);
        tone({ freq: midi(n), type: 'sawtooth', dur: i === notes.length - 1 ? 1.1 : 0.34, vol: 0.045, when, attack: 0.05 });
        tone({ freq: midi(n) * 1.004, type: 'triangle', dur: i === notes.length - 1 ? 1.1 : 0.34, vol: 0.04, when, attack: 0.05 });
      });
    },
    ending() {
      [72, 76, 79, 84].forEach((n, i) => {
        tone({ freq: midi(n), type: 'triangle', dur: 1.0, vol: 0.08, when: i * 0.16 });
        tone({ freq: midi(n) * 2, type: 'sine', dur: 0.7, vol: 0.03, when: i * 0.16 });
      });
    }
  };

  function play(id) {
    if (!SA.cfg.sfx) return;
    const c = init();
    if (!c) return;
    if (c.state === 'suspended') c.resume().catch(() => {});
    const fn = FX[id];
    if (fn) { try { fn(); } catch (e) { /* звук не критичен */ } }
  }

  window.SEAudio = { configure, start, stop, setMood, play };
})();
