/* ============================================================
   SpeakEasy — Ночная смена · движок визуальной новеллы
   Часть 1: состояние, HUD, сцена, диалог, выборы, посыл, стойка, VM
   ============================================================ */
(function () {
  'use strict';

  /* ---------- DOM ---------- */
  const $ = id => document.getElementById(id);
  const el = {};
  ['startScreen', 'nameInput', 'btnNew', 'btnContinue', 'btnGalleryStart', 'btnPrivacy', 'startVersion', 'hud', 'hudCash', 'hudRep', 'hudNerves',
    'cashVal', 'repFill', 'repNum', 'nervesFill', 'nervesNum', 'clockVal', 'chapterNow', 'dayNow', 'btnNotebook', 'btnBacklog', 'btnMenu',
    'stage', 'bgA', 'bgB', 'chapterLabel', 'tasksCard', 'taskGuests', 'taskCash', 'taskRep', 'tGuestsVal', 'tCashVal', 'tRepVal',
    'guestLayer', 'stageFlash', 'chapterOverlay', 'chTime', 'chTitle', 'chSub', 'dialogueWrap', 'dialogueBox', 'portraitFrame',
    'guestName', 'guestTag', 'guestSpeech', 'advanceHint', 'choicesBox', 'barStation', 'shakerBar', 'shakerLabel', 'shakerItems',
    'btnClear', 'btnServe', 'btnHint', 'ingredientsGrid', 'toast', 'modalRoast', 'roastSub', 'roastList', 'btnRoastRandom', 'btnRoastCancel',
    'modalEnding', 'endIcon', 'endKicker', 'endTitle', 'endSub', 'endDesc', 'endStats', 'btnEndAgain', 'btnEndNext', 'btnEndShare', 'btnEndMenu',
    'modalMenu', 'menuResume', 'menuSave', 'menuLoad', 'menuSettings', 'menuNotebook', 'menuBacklog', 'menuGallery', 'menuToTitle',
    'modalSettings', 'setSpeed', 'setAuto', 'setMusic', 'setSfx', 'setVol', 'setHints', 'modalSave', 'saveTitle', 'saveSlots',
    'modalNotebook', 'notebookIntro', 'notebookList', 'modalBacklog', 'backlogList', 'modalGallery', 'galleryTabs', 'galleryIntro', 'galleryList',
    'modalConfirm', 'confirmTitle', 'confirmText', 'confirmYes', 'confirmNo',
    'modal18plus', 'ageTitle', 'ageText', 'ageRow', 'ageBlockedRow', 'ageYes', 'ageNo', 'ageBack', 'modalPrivacy',
    'modalDelivery', 'deliverySub', 'deliveryTimer', 'deliveryCount', 'deliveryTimerFill', 'deliveryZones', 'deliveryItems',
    'deliveryTruckLabel', 'deliverySel', 'deliveryResult',
    'modalInventory', 'invSub', 'invTimer', 'invCount', 'invTimerFill', 'invBody', 'invDots', 'invResult',
    'modalFridge', 'frSub', 'frTimer', 'frCount', 'frTimerFill', 'frStage', 'frSteps', 'frResult',
    'modalTasting', 'tastingSub', 'tastingTimer', 'tastingCount', 'tastingTimerFill', 'tastingStage', 'tastingSteps', 'tastingResult'
  ].forEach(id => { el[id] = $(id); });

  /* ---------- Хранилище ---------- */
  const STORE = 'speaeasy_v6_';
  function storeGet(key, def) {
    try { const raw = localStorage.getItem(STORE + key); return raw ? JSON.parse(raw) : def; } catch (e) { return def; }
  }
  function storeSet(key, val) {
    try { localStorage.setItem(STORE + key, JSON.stringify(val)); return true; } catch (e) { return false; }
  }
  function storeDel(key) { try { localStorage.removeItem(STORE + key); } catch (e) { /* ignore */ } }

  const SPEED_MS = { slow: 42, normal: 22, fast: 10, instant: 0 };
  let settings = Object.assign({ speed: 'normal', auto: false, music: true, sfx: true, vol: 60, hints: true }, storeGet('settings', {}));

  /* ---------- Состояние ---------- */
  let state = null;
  let view = null;          // { type: 'say'|'choice'|'chapter'|'mix'|'ending', ... }
  let mxList = [];          // ингредиенты в шейкере
  let typing = null;        // { full, i, timer }
  let autoTimer = null;
  let bgCur = 'A';
  let saveMode = 'save';
  let confirmCb = null;
  let forceAutoEnd = null;
  let startDay = 'fri';     // выбранная на стартовом экране смена
  let galleryDay = 'fri';   // вкладка в галерее финалов
  let mini = null;          // активная мини-игра (приёмка поставки)
  let miniTimer = null;

  function dayCfg(id) { return (typeof DAYS !== 'undefined' && DAYS[id]) || DAYS.fri; }
  function curDay() { return dayCfg(state && state.day); }
  function nextDayOf(day) { return day === 'fri' ? 'sat' : day === 'sat' ? 'sun' : day === 'sun' ? 'mon' : day === 'mon' ? 'fin' : null; }

  /* «Эхо субботы»: краткая сводка прошедшей субботней смены.
     Нужна воскресенью, чтобы вспоминать реальные события предыдущего дня. */
  function readCarry() { const c = storeGet('carry', null); return (c && typeof c === 'object') ? c : null; }
  function buildCarry() {
    if (!state) return null;
    const f = state.flags || {};
    const st = state.stats || {};
    const fridgeFixed = !!(f.fridgeResult && f.fridgeResult !== 'none') ||
      ['sun_sonya', 'sun_roza', 'sun_alone'].indexOf(state.ended) >= 0;
    const prevL = (state.prev && state.prev.legacy) || {};
    const legacy = {
      vladExposed: !!(prevL.vladExposed || f.vlad_exposed),
      vladRoasted: !!(prevL.vladRoasted || f.vladRoasted),
      vladRefused: !!(prevL.vladRefused || f.vladRefused),
      sageImpressed: !!(prevL.sageImpressed || f.sage_impressed || f.sage_sat_impressed || f.sage_chat || f.sage_sat_chat),
      sageRefused: !!(prevL.sageRefused || f.sage_refused || f.sage_sat_refused),
      lizaVendetta: !!(prevL.lizaVendetta || f.lizaVendetta),
      vikaPosts: !!(prevL.vikaPosts || f.vikaPosts),
      vikaFriend: !!(prevL.vikaFriend || f.vika_friend || f.vika_helps),
      artemFriend: !!(prevL.artemFriend || f.sun_artem_friend || f.sun_artem_chat || (f.artem_chat && !f.artem_hurt)),
      artemHurt: !!(prevL.artemHurt || f.artem_hurt),
      lenaHurt: !!(prevL.lenaHurt || f.lena_hurt),
      eduardFriend: !!(prevL.eduardFriend || f.eduard_friend || f.eduard_chat),
      eduardEnemy: !!(prevL.eduardEnemy || f.eduardRoasted),
      reginaFriend: !!(prevL.reginaFriend || f.regina_friend || f.critic_rave || f.critic_positive),
      criticRave: !!(prevL.criticRave || f.critic_rave),
      criticPositive: !!(prevL.criticPositive || f.critic_positive),
      criticBad: !!(prevL.criticBad || f.critic_bad),
      sonyaWarm: !!(prevL.sonyaWarm || f.sun_sonya_chat || f.sun_sonya_deep || f.sun_sonya_draw || f.sun_sonya_music || f.sun_sonya_helped),
      rozaWarm: !!(prevL.rozaWarm || f.roza_friend || f.roza_chat || state.ended === 'sun_roza'),
      roastsOkTotal: (prevL.roastsOkTotal || 0) + (st.roastsOk || 0)
    };
    const girl = f.prev_sun_sonya ? 'sonya' : f.prev_sun_roza ? 'roza'
      : state.ended === 'sun_sonya' ? 'sonya' : state.ended === 'sun_roza' ? 'roza' : 'none';
    return {
      day: state.day, ending: state.ended || null, at: Date.now(),
      legacy: legacy, girl: girl,
      critic: f.critic_rave ? 'rave' : (f.regina_roast ? 'roast' : (f.critic_positive ? 'positive' : (f.critic_bad ? 'bad' : 'none'))),
      sage: f.sage_sat_impressed ? 'impressed' : (f.sage_sat_refused ? 'refused' : 'none'),
      roza: f.rozaRoasted ? 'roasted' : (f.roza_friend ? 'friend' : (f.roza_chat ? 'chat' : (f.roza_bad ? 'bad' : 'none'))),
      delivery: f.deliveryResult || 'none',
      roastsOk: st.roastsOk || 0, roastsTotal: st.roastsTotal || 0,
      snezhanaRoasted: !!f.snezhanaRoasted, matvey_hurt: !!f.matvey_hurt, milana_hurt: !!f.milana_hurt, alla_hurt: !!f.alla_hurt,
      /* Воскресенье → понедельник: чем закончилась ночь и как прошёл ремонт */
      sonyaRoasted: !!(f.sun_sonya_roasted || f.roasted_sonya), sonyaPresent: !!f.sun_sonya_present,
      sonyaChem: f.sonya_chem || 0, rozaChem: f.roza_chem || 0,
      sunFix: f.sun_fix_clever ? 'clever' : (f.sun_fix_knock ? 'knock' : 'none'),
      fridgeFixed: fridgeFixed, fridgeResult: f.fridgeResult || 'none',
      inventoryResult: f.inventoryResult || 'none',
      cash: state.cash, rep: state.rep, nerves: state.nerves, served: st.served || 0, name: state.name
    };
  }
  function applyCarryToState(s) {
    const c = readCarry();
    if (!c) {
      /* Прямой старт понедельника без воскресного переноса: считаем, что холодильник починен на совесть. */
      if (s.day === 'mon') { s.flags.prev_fridge_fixed = true; s.flags.prev_fridge_good = true; }
      /* Прямой старт тайной ночи: нейтральный перенос — инвентаризация прошла нормально, девушки и союзников нет. */
      if (s.day === 'fin') { s.flags.prev_inventory_result = 'good'; s.flags.prev_inventory_good = true; }
      return;
    }
    /* Воскресенье продолжает субботу, понедельник — воскресенье, тайная ночь — понедельник. Чужие переносы игнорируем. */
    if (s.day === 'sun' && c.day !== 'sat') return;
    if (s.day === 'mon' && c.day !== 'sun') return;
    if (s.day === 'fin' && c.day !== 'mon') { s.flags.prev_inventory_result = 'good'; s.flags.prev_inventory_good = true; return; }
    s.prev = c;
    const f = s.flags;
    if (c.ending) f.prev_ending = c.ending;
    if (c.ending === 'sat_fired') f.prev_sat_fired = true;
    if (c.ending === 'sat_breakdown') f.prev_sat_breakdown = true;
    if (c.ending === 'sat_legend') f.prev_sat_legend = true;
    if (c.critic === 'rave') f.prev_critic_rave = true;
    else if (c.critic === 'roast') f.prev_critic_roast = true;
    else if (c.critic === 'positive') f.prev_critic_positive = true;
    else if (c.critic === 'bad') f.prev_critic_bad = true;
    if (c.sage === 'impressed') f.prev_sage_impressed = true;
    if (c.sage === 'refused') f.prev_sage_refused = true;
    if (c.roza === 'roasted') f.prev_roza_roasted = true;
    else if (c.roza === 'friend') f.prev_roza_friend = true;
    else if (c.roza === 'chat') f.prev_roza_chat = true;
    else if (c.roza === 'bad') f.prev_roza_bad = true;
    if (c.delivery === 'bad') f.prev_delivery_bad = true;
    if (c.snezhanaRoasted) f.prev_snezhana_roasted = true;
    if (c.matvey_hurt) f.prev_matvey_hurt = true;
    if (c.milana_hurt) f.prev_milana_hurt = true;
    if (c.alla_hurt) f.prev_alla_hurt = true;
    if ((c.roastsOk || 0) >= 3) f.prev_roasts_many = true;
    if ((c.roastsOk || 0) >= 1) f.prev_roasts_some = true;
    /* Отголоски воскресенья для понедельника */
    if (c.ending === 'sun_sonya') f.prev_sun_sonya = true;
    else if (c.ending === 'sun_roza') f.prev_sun_roza = true;
    else if (c.ending === 'sun_alone') f.prev_sun_alone = true;
    else if (c.ending === 'sun_fired') f.prev_sun_fired = true;
    else if (c.ending === 'sun_breakdown') f.prev_sun_breakdown = true;
    if (c.sunFix === 'clever') f.prev_sun_fix_clever = true;
    else if (c.sunFix === 'knock') f.prev_sun_fix_knock = true;
    if (c.fridgeFixed) f.prev_fridge_fixed = true;
    if (c.fridgeResult && c.fridgeResult !== 'none') {
      f.prev_fridge_result = c.fridgeResult;
      if (c.fridgeResult === 'perfect') f.prev_fridge_perfect = true;
      else if (c.fridgeResult === 'good') f.prev_fridge_good = true;
      else if (c.fridgeResult === 'meh') f.prev_fridge_meh = true;
      else if (c.fridgeResult === 'bad') f.prev_fridge_bad = true;
    }
    if (c.sonyaRoasted) f.prev_sonya_roasted = true;
    if (c.sonyaPresent) f.prev_sonya_present = true;
    if ((c.sonyaChem || 0) >= 2) f.prev_sonya_chem = true;
    if ((c.rozaChem || 0) >= 2) f.prev_roza_chem = true;
    /* Тайная ночь: перенос из понедельника — инвентаризация, девушка и наследие прошлых смен */
    if (s.day === 'fin') {
      const inv = c.inventoryResult || 'good';
      f.prev_inventory_result = inv;
      if (inv === 'perfect') f.prev_inventory_perfect = true;
      else if (inv === 'good') f.prev_inventory_good = true;
      else if (inv === 'meh') f.prev_inventory_meh = true;
      else if (inv === 'bad') f.prev_inventory_bad = true;
      if (c.girl === 'sonya') f.prev_girl_sonya = true;
      else if (c.girl === 'roza') f.prev_girl_roza = true;
      const L = c.legacy || {};
      f.prev_legacy = L;
      if (L.vladExposed) f.prev_vlad_exposed = true;
      if (L.vladRoasted) f.prev_vlad_roasted = true;
      if (L.sageImpressed) f.prev_sage_impressed = true;
      if (L.sageRefused) f.prev_sage_refused = true;
      if (L.lizaVendetta) f.prev_liza_vendetta = true;
      if (L.vikaPosts) f.prev_vika_posts = true;
      if (L.vikaFriend) f.prev_vika_friend = true;
      if (L.artemFriend) f.prev_artem_friend = true;
      if (L.artemHurt) f.prev_artem_hurt = true;
      if (L.lenaHurt) f.prev_lena_hurt = true;
      if (L.eduardFriend) f.prev_eduard_friend = true;
      if (L.eduardEnemy) f.prev_eduard_enemy = true;
      if (L.reginaFriend) f.prev_regina_friend = true;
      if (L.criticRave) f.prev_critic_rave = true;
      if (L.criticPositive) f.prev_critic_positive = true;
      if (L.criticBad) f.prev_critic_bad = true;
      if (L.sonyaWarm) f.prev_sonya_warm = true;
      if (L.rozaWarm) f.prev_roza_warm = true;
    }
  }
  function freshState(name, dayId) {
    const d = dayCfg(dayId);
    const st = d.start || START_STATS;
    const s = {
      v: 10, day: d.id, name: (name || 'Бармен').trim().slice(0, 16) || 'Бармен', label: d.startLabel, pc: 0,
      nerves: st.nerves, rep: st.rep, cash: st.cash,
      time: d.startTime || '15:00', phase: 'night', bg: 'counter', cameo: null, music: 'lounge', chapter: '',
      flags: {}, recipes: {},
      stats: { served: 0, perfect: 0, ok: 0, bad: 0, roastsTotal: 0, roastsOk: 0, roastFail: 0, earned: 0 },
      mix: null, ended: null, backlog: []
    };
    if (d.id === 'sun' || d.id === 'mon' || d.id === 'fin') applyCarryToState(s);
    return s;
  }
  function normalizeState(s) {
    if (!s || typeof s !== 'object' || !s.label) return null;
    s.day = (typeof DAYS !== 'undefined' && DAYS[s.day]) ? s.day : 'fri';
    s.stats = Object.assign({ served: 0, perfect: 0, ok: 0, bad: 0, roastsTotal: 0, roastsOk: 0, roastFail: 0, earned: 0 }, s.stats || {});
    s.flags = s.flags || {}; s.recipes = s.recipes || {}; s.backlog = s.backlog || [];
    s.mix = s.mix || null; s.cameo = s.cameo || null; s.ended = s.ended || null;
    s.pc = Number.isInteger(s.pc) ? s.pc : 0;
    return s;
  }
  function saveAutosave() { if (state) storeSet('autosave', state); }

  /* ---------- Мелкие утилиты ---------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmt = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function hexToRgb(hex) {
    let h = String(hex || '#ffb648').replace('#', '');
    if (h.length === 3) h = h.split('').map(x => x + x).join('');
    const n = parseInt(h, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  function rgba(hex, a) { const c = hexToRgb(hex); return `rgba(${c.r},${c.g},${c.b},${a})`; }
  function shadeHex(hex, percent) {
    const c = hexToRgb(hex); const t = percent < 0 ? 0 : 255; const p = Math.abs(percent) / 100;
    const f = v => Math.round((t - v) * p + v);
    return `rgb(${f(c.r)},${f(c.g)},${f(c.b)})`;
  }
  function fmtText(t) { return String(t == null ? '' : t).replace(/\{name\}/g, (state && state.name) || 'Бармен'); }
  function anyModalOpen() { return !!document.querySelector('.modal-overlay.active'); }
  function sfx(id) { if (settings.sfx && window.SEAudio) window.SEAudio.play(id); }
  function syncAudio() {
    if (!window.SEAudio) return;
    window.SEAudio.configure(settings);
    if (state && state.music) window.SEAudio.setMood(state.music);
  }

  /* ---------- Тост ---------- */
  let toastTimer = null;
  function showToast(text, color) {
    el.toast.textContent = text;
    el.toast.style.borderColor = color || 'var(--amber)';
    el.toast.style.color = color ? '#fff' : '#ffe6c2';
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2800);
  }

  /* ---------- HUD ---------- */
  function setRow(node, cls) {
    if (!node) return;
    node.classList.remove('done', 'warn', 'ok', 'mid');
    if (cls) node.classList.add(cls);
  }
  function pulseEl(node, dir) {
    if (!node) return;
    const cls = dir > 0 ? 'pulse-up' : 'pulse-down';
    node.classList.remove('pulse-up', 'pulse-down');
    void node.offsetWidth;
    node.classList.add(cls);
    setTimeout(() => node.classList.remove(cls), 950);
  }
  function updateHUD(pulse) {
    if (!state) return;
    const d = curDay();
    el.cashVal.textContent = fmt(state.cash) + ' ₽';
    el.repNum.textContent = state.rep;
    el.nervesNum.textContent = state.nerves;
    el.repFill.style.width = clamp(state.rep, 0, 100) + '%';
    el.nervesFill.style.width = clamp(state.nerves, 0, 100) + '%';
    el.repFill.style.background = state.rep >= d.repGoal ? 'linear-gradient(90deg,#2c8fe6,#43c9ff)'
      : state.rep >= 35 ? 'linear-gradient(90deg,#3a7bd5,#6fb3ff)' : 'linear-gradient(90deg,#b23a58,#ff6b84)';
    el.nervesFill.style.background = state.nerves > 40 ? 'linear-gradient(90deg,#26b56e,#40e391)'
      : state.nerves > 20 ? 'linear-gradient(90deg,#d99a1e,#ffcf5c)' : 'linear-gradient(90deg,#c22a44,#ff5d77)';
    el.clockVal.textContent = state.time;
    el.chapterNow.textContent = state.time;
    if (el.dayNow) el.dayNow.textContent = d.label;
    el.tGuestsVal.textContent = d.guestTotal > 0 ? state.stats.served + ' / ' + d.guestTotal : 'сегодня без гостей';
    el.tCashVal.textContent = fmt(state.cash) + ' / ' + fmt(d.cashGoal) + ' ₽';
    el.tRepVal.textContent = 'цель ' + d.repGoal + ' · сейчас ' + state.rep;
    setRow(el.taskGuests, d.guestTotal <= 0 ? 'ok' : state.stats.served >= d.guestTotal - 3 ? 'done' : state.stats.served >= d.guestTotal - 8 ? 'mid' : '');
    setRow(el.taskCash, state.cash >= d.cashGoal ? 'ok' : 'mid');
    setRow(el.taskRep, state.rep >= d.repGoal ? 'ok' : state.rep < 25 ? 'warn' : 'mid');
    if (pulse) {
      if (pulse.cash > 0) pulseEl(el.hudCash, 1); else if (pulse.cash < 0) pulseEl(el.hudCash, -1);
      if (pulse.rep > 0) pulseEl(el.hudRep, 1); else if (pulse.rep < 0) pulseEl(el.hudRep, -1);
      if (pulse.nerves > 0) pulseEl(el.hudNerves, 1); else if (pulse.nerves < 0) pulseEl(el.hudNerves, -1);
    }
  }

  /* ---------- Эффекты состояния ---------- */
  function applyFx(o) {
    if (!state || !o) return null;
    const before = { cash: state.cash, rep: state.rep, nerves: state.nerves };
    if (typeof o.cash === 'number') {
      state.cash = Math.max(0, state.cash + o.cash);
      if (o.cash > 0) state.stats.earned = (state.stats.earned || 0) + o.cash;
    }
    if (typeof o.rep === 'number') state.rep = clamp(state.rep + o.rep, 0, 100);
    if (typeof o.nerves === 'number') state.nerves = clamp(state.nerves + o.nerves, 0, 100);
    if (o.flags) for (const k in o.flags) state.flags[k] = o.flags[k];
    if (o.learn) (Array.isArray(o.learn) ? o.learn : [o.learn]).forEach(id => { state.recipes[id] = true; });
    if (o.roastOk) { state.stats.roastsOk++; state.flags.roastSuccess = true; }
    if (o.roastFail) { state.stats.roastFail++; }
    if (o.toast) showToast(o.toast, o.color);
    if (o.shake) shakeStage();
    if (o.flash) doFlash(o.flash);
    if (o.sfx) sfx(o.sfx);
    if (o.bg) applyBg(o.bg, false);
    if (o.phase) setPhase(o.phase);
    if (o.time) setTime(o.time);
    updateHUD({ cash: state.cash - before.cash, rep: state.rep - before.rep, nerves: state.nerves - before.nerves });
    if (state.rep <= 0) return 'fired';
    if (state.nerves <= 0) return 'breakdown';
    return null;
  }

  /* ---------- Сцена: фон, фаза, время ---------- */
  function applyBg(id, instant) {
    const meta = BACKGROUNDS[id];
    if (!meta) return;
    state.bg = id;
    const src = 'url("' + meta.src + '")';
    const A = el.bgA, B = el.bgB;
    if (instant) {
      A.style.backgroundImage = src; A.classList.add('active');
      B.classList.remove('active'); B.style.backgroundImage = '';
      bgCur = 'A';
      return;
    }
    const old = bgCur === 'A' ? A : B;
    const target = bgCur === 'A' ? B : A;
    if (old.classList.contains('active') && old.style.backgroundImage === src) return;
    target.style.backgroundImage = src;
    void target.offsetWidth;
    target.classList.add('active');
    old.classList.remove('active');
    bgCur = bgCur === 'A' ? 'B' : 'A';
  }
  function setPhase(p) { if (!state) return; state.phase = p; el.stage.dataset.phase = p; }
  function setTime(t) { if (!state) return; state.time = t; el.clockVal.textContent = t; el.chapterNow.textContent = t; }

  function shakeStage() {
    el.stage.classList.remove('shake'); void el.stage.offsetWidth; el.stage.classList.add('shake');
    setTimeout(() => el.stage.classList.remove('shake'), 550);
  }
  let flashTimer = null;
  function doFlash(color) {
    const cls = color === 'white' ? 'flash-white' : color === 'amber' ? 'flash-amber' : 'flash-red';
    el.stageFlash.className = 'stage-flash';
    void el.stageFlash.offsetWidth;
    el.stageFlash.classList.add(cls);
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { el.stageFlash.className = 'stage-flash'; }, 220);
  }

  /* ---------- Камео-портрет гостя ---------- */
  function cameoVars(ch) {
    const c = ch.color || '#ffb648';
    return '--cameo-line:' + shadeHex(c, 28) + ';--cameo-glow:' + rgba(c, 0.4) + ';--cameo-shadow:' + rgba(c, 0.3) +
      ';--cameo-bg1:' + rgba(c, 0.34) + ';--cameo-bg2:rgba(11,13,21,0.96)';
  }
  function renderCameo(animate) {
    const layer = el.guestLayer;
    layer.querySelectorAll('.cameo.leaving').forEach(n => n.remove());
    const c = state && state.cameo;
    if (!c || !CHARACTERS[c.who]) { layer.innerHTML = ''; return; }
    const ch = CHARACTERS[c.who];
    const existing = layer.querySelector('.cameo');
    if (existing && existing.dataset.who === c.who) {
      existing.className = 'cameo pos-' + (c.pos || 'center') + ' mood-' + (c.mood || 'neutral');
      return;
    }
    layer.innerHTML = '';
    const div = document.createElement('div');
    div.className = 'cameo pos-' + (c.pos || 'center') + ' mood-' + (c.mood || 'neutral');
    div.dataset.who = c.who;
    div.setAttribute('style', cameoVars(ch));
    div.innerHTML = '<div class="cameo-glow"></div>' +
      '<div class="cameo-arch"><img alt="" src="' + esc(ch.avatar || '') + '"><span class="cameo-emoji-fallback">' + (ch.emoji || '🍸') + '</span></div>' +
      '<div class="cameo-plate"><span class="cameo-name">' + esc(ch.name || '') + '</span><span class="cameo-role">' + esc(ch.role || ch.tag || '') + '</span></div>';
    const img = div.querySelector('img');
    if (!ch.avatar) { img.remove(); div.classList.add('no-img'); }
    else img.addEventListener('error', () => { img.remove(); div.classList.add('no-img'); });
    layer.appendChild(div);
  }
  function clearCameo(instant) {
    if (!state) return;
    state.cameo = null;
    const node = el.guestLayer.querySelector('.cameo');
    if (!node) return;
    if (instant) { node.remove(); return; }
    node.classList.add('leaving');
    setTimeout(() => { if (node.parentNode) node.remove(); }, 340);
  }
  function setMood(m) {
    if (!state || !state.cameo) return;
    state.cameo.mood = m || 'neutral';
    const node = el.guestLayer.querySelector('.cameo');
    if (!node) return;
    node.classList.remove('mood-angry', 'mood-smile', 'mood-shock', 'mood-neutral', 'mood-rage');
    void node.offsetWidth;
    node.classList.add('mood-' + state.cameo.mood);
  }
  function syncDlgHeight() {
    if (!el.dialogueWrap) return;
    const h = el.dialogueWrap.offsetHeight || 120;
    document.documentElement.style.setProperty('--dlg-h', h + 'px');
  }

  /* ---------- Портрет в диалоговом окне ---------- */
  function renderPortrait(who, kind, ch) {
    const f = el.portraitFrame;
    f.className = 'portrait-frame';
    if (who === 'mc' || kind === 'thought') f.classList.add('is-mc');
    if (who === 'narr') f.classList.add('is-narr');
    if (kind === 'phone') f.classList.add('is-phone');
    if (kind === 'roast') f.classList.add('is-roast');
    f.innerHTML = '';
    const emoji = who === 'mc' ? '🍸' : who === 'narr' ? '🌙' : (ch.emoji || '🍸');
    if (ch.avatar && who !== 'mc' && who !== 'narr') {
      const img = document.createElement('img');
      img.alt = ch.name || ''; img.src = ch.avatar;
      img.addEventListener('error', () => { f.innerHTML = ''; const s = document.createElement('span'); s.textContent = emoji; f.appendChild(s); });
      f.appendChild(img);
    } else {
      const s = document.createElement('span'); s.textContent = emoji; f.appendChild(s);
    }
  }

  /* ---------- Журнал ---------- */
  function addBacklog(item) {
    if (!state) return;
    const last = state.backlog[state.backlog.length - 1];
    if (last && last.who === item.who && last.text === item.text && last.kind === item.kind) return;
    state.backlog.push(item);
    if (state.backlog.length > 180) state.backlog.splice(0, state.backlog.length - 180);
  }

  /* ---------- Печатная машинка ---------- */
  function clearAuto() { if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; } }
  function stopTyping() { if (typing) { clearInterval(typing.timer); typing = null; } }
  function scheduleAuto() {
    clearAuto();
    if (!settings.auto || !state || state.ended || !view || view.type !== 'say') return;
    const len = (view.text || '').length;
    autoTimer = setTimeout(() => {
      if (!settings.auto || !state || state.ended || !view || view.type !== 'say' || typing || anyModalOpen()) return;
      advance();
    }, 1200 + len * 24);
  }
  function typeText(text) {
    stopTyping();
    clearAuto();
    el.guestSpeech.textContent = '';
    el.advanceHint.classList.remove('visible');
    const speed = SPEED_MS[settings.speed] != null ? SPEED_MS[settings.speed] : 22;
    if (speed <= 0) { el.guestSpeech.textContent = text; onTypeDone(); return; }
    const stepChars = text.length > 240 ? 2 : 1;
    typing = { full: text, i: 0, timer: null };
    typing.timer = setInterval(() => {
      if (!typing) return;
      typing.i = Math.min(text.length, typing.i + stepChars);
      el.guestSpeech.textContent = text.slice(0, typing.i);
      if (typing.i >= text.length) onTypeDone();
    }, speed);
  }
  function onTypeDone() {
    if (typing) { clearInterval(typing.timer); typing = null; }
    el.advanceHint.classList.add('visible');
    scheduleAuto();
  }
  function finishTyping() {
    if (!typing) return;
    const full = typing.full;
    clearInterval(typing.timer); typing = null;
    el.guestSpeech.textContent = full;
    el.advanceHint.classList.add('visible');
    scheduleAuto();
  }

  /* ---------- Реплика ---------- */
  function sayName(who, kind) {
    if (who === 'mc') return state.name;
    if (who === 'narr') return 'SpeakEasy';
    const ch = CHARACTERS[who];
    return ch ? ch.name : who;
  }
  function renderSay(op) {
    const ch = CHARACTERS[op.who] || { name: op.who, tag: '', emoji: '🍸', color: '#9ea4ba' };
    const kind = op.kind || (op.who === 'mc' ? 'mc' : op.who === 'narr' ? 'narr' : 'guest');
    const text = fmtText(op.text);
    view = { type: 'say', who: op.who, text, kind };
    const box = el.dialogueBox;
    box.className = 'dialogue-box' + (kind === 'thought' ? ' kind-thought' : kind === 'narr' ? ' kind-narr'
      : kind === 'phone' ? ' kind-phone' : kind === 'shout' ? ' kind-shout' : kind === 'roast' ? ' kind-roast' : '');
    const name = sayName(op.who, kind);
    let tag = '';
    if (op.who === 'mc') tag = kind === 'thought' ? 'мысли вслух' : 'за стойкой';
    else if (op.who !== 'narr') tag = kind === 'phone' ? 'звонок · ' + (ch.tag || '') : (ch.tag || '');
    el.guestName.textContent = name;
    el.guestTag.textContent = tag;
    el.guestTag.style.display = tag ? '' : 'none';
    renderPortrait(op.who, kind, ch);
    el.choicesBox.innerHTML = '';
    el.dialogueWrap.classList.add('no-choices');
    typeText(text);
    addBacklog({ who: op.who, name, text, kind });
    syncDlgHeight();
  }

  /* ---------- Выборы и посыл ---------- */
  function presentChoice(op) {
    view = { type: 'choice', op };
    stopTyping(); clearAuto();
    el.advanceHint.classList.remove('visible');
    el.dialogueWrap.classList.remove('no-choices');
    const box = el.choicesBox;
    box.innerHTML = '';
    const opts = (op.options || []).filter(o => !o.if || o.if(state));
    opts.forEach((o, i) => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn ' + (o.style ? o.style + '-choice' : '');
      btn.innerHTML = '<span class="num">' + (i + 1) + '</span><span class="choice-text"></span>';
      btn.querySelector('.choice-text').textContent = fmtText(o.text);
      btn.addEventListener('click', () => selectChoice(o));
      box.appendChild(btn);
    });
    const who = state.cameo && state.cameo.who;
    const ch = who && CHARACTERS[who];
    if (op.roast && ch && ch.roasts && ch.roasts.length) {
      const rb = document.createElement('button');
      rb.className = 'choice-btn roast-choice';
      rb.innerHTML = '<span class="num">🔥</span><span class="choice-text">Послать нахуй</span>';
      rb.title = 'Выбрать, что именно сказать гостю';
      rb.addEventListener('click', openRoastModal);
      box.appendChild(rb);
    }
    syncDlgHeight();
    if (!box.children.length) { state.pc++; runVM(); }
  }
  function selectChoice(o) {
    if (!state || !view || view.type !== 'choice') return;
    if (o.locked) { showToast(o.lockedText || 'Сейчас это недоступно'); return; }
    sfx('tap');
    addBacklog({ who: 'choice', kind: 'choice', text: fmtText(o.text) });
    if (o.do) {
      const auto = applyFx(o.do);
      if (auto) { finishEnding(auto); return; }
    }
    if (o.to) { state.label = o.to; state.pc = 0; runVM(); }
    else { state.pc++; runVM(); }
  }
  function openRoastModal() {
    if (!state || !view || view.type !== 'choice') return;
    const who = state.cameo && state.cameo.who;
    const ch = who && CHARACTERS[who];
    if (!ch || !ch.roasts || !ch.roasts.length) { showToast('Здесь некого посылать — перед тобой не гость'); return; }
    el.roastSub.innerHTML = '<b>' + esc(ch.name) + '</b> — ' + esc(ch.role || ch.tag || '') +
      '. Выбери, что именно ты скажешь. Помни: у каждого «нахуй» своя цена.';
    el.roastList.innerHTML = '';
    ch.roasts.forEach(r => {
      const b = document.createElement('button');
      b.className = 'roast-pick-btn';
      b.textContent = r.text;
      b.addEventListener('click', () => doRoast(r));
      el.roastList.appendChild(b);
    });
    el.modalRoast.classList.add('active');
  }
  function doRoast(r) {
    if (!state || !r) return;
    closeModal('modalRoast');
    sfx('tap');
    state.stats.roastsTotal++;
    const who = state.cameo && state.cameo.who;
    if (who) state.flags['roasted_' + who] = true;
    addBacklog({ who: 'mc', name: state.name, kind: 'roast', text: '🔥 ' + r.text });
    if (r.to) { state.label = r.to; state.pc = 0; runVM(); }
    else { state.pc++; runVM(); }
  }
  function randomRoast() {
    const who = state.cameo && state.cameo.who;
    const ch = who && CHARACTERS[who];
    if (!ch || !ch.roasts || !ch.roasts.length) { closeModal('modalRoast'); return; }
    doRoast(ch.roasts[Math.floor(Math.random() * ch.roasts.length)]);
  }

  /* ---------- Глава ---------- */
  function presentChapter(op) {
    view = { type: 'chapter', op };
    stopTyping(); clearAuto();
    el.advanceHint.classList.remove('visible');
    el.choicesBox.innerHTML = '';
    el.dialogueWrap.classList.add('no-choices');
    el.chTime.textContent = op.time;
    el.chTitle.textContent = fmtText(op.title);
    el.chSub.textContent = fmtText(op.sub || '');
    el.chapterOverlay.classList.add('show');
    el.chapterLabel.innerHTML = '<b>' + esc(op.time) + '</b>' + esc(fmtText(op.title));
    el.chapterLabel.classList.add('show');
    state.chapter = op.time + ' · ' + op.title;
    setTime(op.time);
    sfx('tap');
    syncDlgHeight();
  }
  function advanceChapter() {
    if (!view || view.type !== 'chapter') return;
    el.chapterOverlay.classList.remove('show');
    state.pc++;
    runVM();
  }

  /* ---------- Продвижение диалога ---------- */
  function advance() {
    if (!state || !view || anyModalOpen()) return;
    if (view.type === 'chapter') { advanceChapter(); return; }
    if (view.type !== 'say') return;
    if (typing) { finishTyping(); return; }
    clearAuto();
    state.pc++;
    runVM();
  }

  /* ---------- Барная стойка ---------- */
  function buildIngredients() {
    el.ingredientsGrid.innerHTML = '';
    INGREDIENTS.forEach(ing => {
      const b = document.createElement('button');
      b.className = 'ing-btn';
      b.type = 'button';
      b.dataset.id = ing.id;
      b.innerHTML = '<span class="ing-emoji">' + ing.emoji + '</span><span class="ing-name">' + esc(ing.name) + '</span>';
      b.addEventListener('click', () => toggleIngredient(ing.id));
      el.ingredientsGrid.appendChild(b);
    });
  }
  function ingName(id) {
    const ing = INGREDIENTS.find(i => i.id === id);
    return ing ? ing.name : id;
  }
  function updateStation() {
    const mixing = !!(state && state.mix);
    el.ingredientsGrid.classList.toggle('disabled', !mixing);
    el.shakerBar.classList.toggle('active', mixing);
    el.barStation.classList.toggle('station-active', mixing);
    if (mixing) {
      const rec = RECIPES[state.mix.recipe];
      el.shakerLabel.textContent = 'Заказ';
      let html = '<span class="shaker-order">' + esc(rec ? rec.name : state.mix.recipe) + '</span>';
      if (mxList.length) html += mxList.map(id => '<span class="ing-pill">' + esc(ingName(id)) + '</span>').join('');
      else html += '<span class="shaker-empty">· выбери ингредиенты</span>';
      el.shakerItems.innerHTML = html;
    } else {
      el.shakerLabel.textContent = 'Шейкер';
      el.shakerItems.innerHTML = '<span class="shaker-empty">— пусто. Прими заказ у гостя</span>';
    }
    el.btnServe.classList.toggle('disabled', !mixing || !mxList.length);
    el.ingredientsGrid.querySelectorAll('.ing-btn').forEach(b => {
      b.classList.toggle('in-mix', mixing && mxList.indexOf(b.dataset.id) !== -1);
    });
  }
  function toggleIngredient(id) {
    if (!state) return;
    sfx('tap');
    if (!state.mix) { showToast('Сначала прими заказ у гостя — и услышишь рецепт'); return; }
    const i = mxList.indexOf(id);
    if (i === -1) mxList.push(id); else mxList.splice(i, 1);
    updateStation();
  }
  function clearMix() {
    if (!state) return;
    if (!state.mix) { showToast('Шейкер и так пуст'); return; }
    mxList = []; sfx('tap'); updateStation();
  }
  function showOrderHint() {
    if (!state || !state.mix) { showToast('Сейчас нет активного заказа'); return; }
    const rec = RECIPES[state.mix.recipe];
    if (!rec) return;
    showToast('«' + rec.name + '»: ' + rec.ing.map(ingName).join(', '), '#43c9ff');
  }
  function enterMix(op) {
    state.mix = { guest: op.guest, recipe: op.recipe, perfect: op.perfect, ok: op.ok, bad: op.bad };
    state.recipes[op.recipe] = true;
    mxList = [];
    view = { type: 'mix', op };
    stopTyping(); clearAuto();
    el.advanceHint.classList.remove('visible');
    el.choicesBox.innerHTML = '';
    el.dialogueWrap.classList.add('no-choices');
    const rec = RECIPES[op.recipe];
    updateStation();
    showToast('🍸 Собери заказ: «' + (rec ? rec.name : op.recipe) + '»', '#ffb648');
    sfx('tap');
    syncDlgHeight();
  }
  function serveMix() {
    if (!state || !state.mix) { showToast('Сейчас никто не ждёт напиток'); return; }
    if (!mxList.length) { showToast('Шейкер пуст — добавь ингредиенты'); return; }
    const mix = state.mix;
    const rec = RECIPES[mix.recipe];
    if (!rec) { state.mix = null; updateStation(); return; }
    const expected = rec.ing.slice().sort();
    const chosen = mxList.slice().sort();
    let result;
    if (expected.join('|') === chosen.join('|')) result = 'perfect';
    else {
      const pool = chosen.slice(); let matched = 0;
      expected.forEach(id => { const k = pool.indexOf(id); if (k !== -1) { matched++; pool.splice(k, 1); } });
      const missing = expected.length - matched;
      const extra = chosen.length - matched;
      result = (missing <= 1 && extra <= 1 && matched >= 1) ? 'ok' : 'bad';
    }
    state.stats.served++;
    state.stats[result] = (state.stats[result] || 0) + 1;
    sfx('serve');
    const to = mix[result];
    state.mix = null;
    mxList = [];
    updateStation();
    state.label = to; state.pc = 0;
    runVM();
  }

  /* ---------- Мини-игры: приёмка поставки, инвентаризация, ремонт холодильника ---------- */
  function deliveryQuality(m) {
    if (!m) return 'bad';
    const total = m.items.length;
    const sorted = total - m.left.length;
    if (sorted === total && m.mistakes === 0) return 'perfect';
    if (sorted >= total - 1 && m.mistakes <= 2) return 'good';
    if (sorted >= Math.ceil(total / 2)) return 'meh';
    return 'bad';
  }
  const MINI_MODALS = { delivery: 'modalDelivery', inventory: 'modalInventory', fridge: 'modalFridge', tasting: 'modalTasting' };
  function closeMiniModals() {
    Object.keys(MINI_MODALS).forEach(g => { const m = $(MINI_MODALS[g]); if (m) m.classList.remove('active'); });
  }
  function abortMini() {
    if (miniTimer) { clearInterval(miniTimer); miniTimer = null; }
    mini = null;
    closeMiniModals();
  }
  function tickMini() {
    if (!mini || mini.finished) return;
    if (mini.game === 'delivery') tickDelivery();
    else if (mini.game === 'inventory') tickInventory();
    else if (mini.game === 'fridge') tickFridge();
    else if (mini.game === 'tasting') tickTasting();
  }
  function updateDeliveryHud() {
    if (!mini || mini.game !== 'delivery') return;
    const total = mini.items.length;
    const sorted = total - mini.left.length;
    const t = Math.max(0, mini.time);
    el.deliveryTimer.textContent = Math.ceil(t) + 'с';
    el.deliveryTimerFill.style.width = Math.max(0, Math.min(100, (t / mini.total) * 100)) + '%';
    el.deliveryTimerFill.classList.toggle('low', t <= 10);
    el.deliveryCount.textContent = 'Разложено ' + sorted + ' / ' + total + (mini.mistakes ? ' · ошибок: ' + mini.mistakes : '');
    const sel = mini.selected && mini.items.find(i => i.id === mini.selected);
    el.deliverySel.textContent = sel ? 'выбрано: ' + sel.emoji + ' ' + sel.name : '— выбери товар';
    el.deliverySel.classList.toggle('on', !!sel);
  }
  function renderDelivery() {
    if (!mini) return;
    el.deliveryZones.innerHTML = DELIVERY_ZONES.map(z => {
      const placed = mini.items.filter(it => mini.placed[it.id] === z.id);
      const chips = placed.length
        ? placed.map(it => '<span class="dz-chip">' + it.emoji + ' ' + esc(it.name) + '</span>').join('')
        : '<span class="dz-empty">пусто</span>';
      return '<button type="button" class="delivery-zone zone-' + z.id + '" data-zone="' + z.id + '">' +
        '<span class="dz-count">' + placed.length + '</span>' +
        '<span class="dz-head"><span class="dz-emoji">' + z.emoji + '</span><span class="dz-titles"><span class="dz-name">' + esc(z.name) + '</span>' +
        '<span class="dz-hint">' + esc(z.hint) + '</span></span></span>' +
        '<span class="dz-items">' + chips + '</span></button>';
    }).join('');
    el.deliveryZones.querySelectorAll('.delivery-zone').forEach(b => b.addEventListener('click', () => placeDelivery(b.dataset.zone)));
    el.deliveryItems.innerHTML = mini.left.map(id => {
      const it = mini.items.find(x => x.id === id);
      return '<button type="button" class="delivery-item' + (mini.selected === id ? ' sel' : '') + '" data-item="' + id + '">' +
        '<span class="di-emoji">' + it.emoji + '</span><span class="di-name">' + esc(it.name) + '</span></button>';
    }).join('');
    el.deliveryItems.querySelectorAll('.delivery-item').forEach(b => b.addEventListener('click', () => selectDeliveryItem(b.dataset.item)));
    updateDeliveryHud();
  }
  function selectDeliveryItem(id) {
    if (!mini || mini.finished) return;
    if (mini.left.indexOf(id) === -1) return;
    mini.selected = mini.selected === id ? null : id;
    sfx('tap');
    renderDelivery();
  }
  function placeDelivery(zoneId) {
    if (!mini || mini.finished) return;
    if (!mini.selected) { showToast('Сначала выбери товар в кузове, потом полку'); return; }
    const it = mini.items.find(x => x.id === mini.selected);
    if (!it) return;
    if (it.zone === zoneId) {
      mini.placed[it.id] = zoneId;
      mini.left = mini.left.filter(x => x !== it.id);
      mini.selected = null;
      sfx('tap');
      renderDelivery();
      const zAfter = el.deliveryZones.querySelector('.delivery-zone[data-zone="' + zoneId + '"]');
      if (zAfter) { zAfter.classList.add('ok'); setTimeout(() => zAfter.classList.remove('ok'), 320); }
      if (!mini.left.length) endDelivery('done');
    } else {
      mini.mistakes++;
      mini.time = Math.max(0.05, mini.time - DELIVERY_MISTAKE_PENALTY);
      sfx('glass');
      const zEl = el.deliveryZones.querySelector('.delivery-zone[data-zone="' + zoneId + '"]');
      if (zEl) { zEl.classList.add('bad'); setTimeout(() => zEl.classList.remove('bad'), 360); }
      showToast('❌ «' + it.name + '» — не сюда! −' + DELIVERY_MISTAKE_PENALTY + ' сек', '#ff4d68');
      updateDeliveryHud();
      if (mini.time <= 0.05) endDelivery('time');
    }
  }
  function tickDelivery() {
    if (!mini || mini.finished) return;
    mini.time -= 0.1;
    if (mini.time <= 0) { mini.time = 0; updateDeliveryHud(); endDelivery('time'); return; }
    updateDeliveryHud();
  }
  function prepareMiniView(id) {
    abortMini();
    stopTyping(); clearAuto();
    el.advanceHint.classList.remove('visible');
    el.choicesBox.innerHTML = '';
    el.dialogueWrap.classList.add('no-choices');
    view = { type: 'mini', id: id };
  }
  function startMini(op) {
    if (!op) { state.pc++; runVM(); return; }
    if (op.id === 'delivery' && typeof DELIVERY_ITEMS !== 'undefined') return startDeliveryMini(op);
    if (op.id === 'inventory' && typeof INVENTORY_ITEMS !== 'undefined') return startInventoryMini(op);
    if (op.id === 'fridge' && typeof FRIDGE_STEPS !== 'undefined') return startFridgeMini(op);
    if (op.id === 'tasting' && typeof TASTING_ROUNDS !== 'undefined') return startTastingMini(op);
    console.warn('[SpeakEasy] Неизвестная мини-игра', op); state.pc++; runVM();
  }

  /* --- Приёмка поставки --- */
  function startDeliveryMini(op) {
    prepareMiniView('delivery');
    mini = {
      game: 'delivery', items: DELIVERY_ITEMS.map(i => ({ id: i.id, name: i.name, emoji: i.emoji, zone: i.zone })),
      left: DELIVERY_ITEMS.map(i => i.id), placed: {}, selected: null,
      mistakes: 0, time: DELIVERY_SECONDS, total: DELIVERY_SECONDS, finished: false, reason: null, quality: null
    };
    el.deliveryResult.hidden = true;
    el.deliveryResult.innerHTML = '';
    el.deliverySub.textContent = 'Гоша привёз товар и уже поглядывает на часы: разложи всё по полкам, пока он не уехал. Ошибка — минус ' +
      DELIVERY_MISTAKE_PENALTY + ' секунды.';
    el.deliveryZones.hidden = false;
    el.deliveryItems.hidden = false;
    el.deliveryTruckLabel.hidden = false;
    renderDelivery();
    openModal('modalDelivery');
    sfx('door');
    saveAutosave();
    miniTimer = setInterval(tickMini, 100);
  }
  function endDelivery(reason) {
    if (!mini || mini.game !== 'delivery' || mini.finished) return;
    mini.finished = true;
    mini.reason = reason || 'time';
    if (miniTimer) { clearInterval(miniTimer); miniTimer = null; }
    const q = deliveryQuality(mini);
    mini.quality = q;
    const total = mini.items.length;
    const sorted = total - mini.left.length;
    state.flags.deliveryResult = q;
    state.flags.deliverySorted = sorted;
    state.flags.deliveryMistakes = mini.mistakes;
    const texts = {
      perfect: { icon: '🏆', title: 'Идеальная приёмка!', color: '#40e391', sub: 'Всё на своих местах, ни одной ошибки. Гоша в шоке.' },
      good: { icon: '👍', title: 'Неплохо!', color: '#ffb648', sub: 'Почти идеально: пара шероховатостей, но склад в порядке.' },
      meh: { icon: '😬', title: 'Так себе приёмка', color: '#ffb648', sub: 'Половина товара так и осталась в кузове. Гоша качает головой.' },
      bad: { icon: '💥', title: 'Приёмка провалена', color: '#ff4d68', sub: 'Гоша уехал, а бар остался с носом. Дима будет недоволен.' }
    };
    const t = texts[q];
    el.deliveryZones.hidden = true;
    el.deliveryItems.hidden = true;
    el.deliveryTruckLabel.hidden = true;
    el.deliveryResult.hidden = false;
    el.deliveryResult.innerHTML =
      '<div class="dr-icon">' + t.icon + '</div>' +
      '<div class="dr-title" style="color:' + t.color + '">' + esc(t.title) + '</div>' +
      '<div class="dr-sub">' + esc(t.sub) + '</div>' +
      '<div class="dr-stats"><span>Разложено: <b>' + sorted + ' / ' + total + '</b></span><span>Ошибок: <b>' + mini.mistakes + '</b></span>' +
      '<span>Осталось времени: <b>' + Math.ceil(Math.max(0, mini.time)) + ' с</b></span></div>' +
      '<button type="button" class="btn-primary" id="deliveryNext">Дальше ▶</button>';
    const btn = $('deliveryNext');
    if (btn) btn.addEventListener('click', finishMini);
    if (q === 'perfect' || q === 'good') sfx('cash'); else sfx('glass');
  }

  /* --- Инвентаризация: пересчитать полку и записать реальное количество --- */
  function inventoryQuality(m) {
    if (!m) return 'bad';
    const total = m.items.length;
    const checked = total - m.left.length;
    if (checked === total && m.mistakes === 0) return 'perfect';
    if (checked >= total - 1 && m.mistakes <= 2) return 'good';
    if (checked >= Math.ceil(total / 2)) return 'meh';
    return 'bad';
  }
  function invCurrent(m) {
    if (!m || !m.left.length) return null;
    return m.items.find(it => it.id === m.left[0]) || null;
  }
  function updateInventoryHud() {
    if (!mini || mini.game !== 'inventory') return;
    const total = mini.items.length;
    const checked = total - mini.left.length;
    const t = Math.max(0, mini.time);
    el.invTimer.textContent = Math.ceil(t) + 'с';
    el.invTimerFill.style.width = Math.max(0, Math.min(100, (t / mini.total) * 100)) + '%';
    el.invTimerFill.classList.toggle('low', t <= 12);
    el.invCount.textContent = 'Проверено ' + checked + ' / ' + total + (mini.mistakes ? ' · ошибок: ' + mini.mistakes : '');
  }
  function renderInventory() {
    if (!mini || mini.game !== 'inventory') return;
    const total = mini.items.length;
    const checked = total - mini.left.length;
    const it = invCurrent(mini);
    if (!it) return;
    let units = '';
    for (let i = 0; i < it.fact; i++) units += '<span class="inv-unit">' + it.emoji + '</span>';
    el.invBody.innerHTML =
      '<div class="inv-item-head">' +
        '<span class="inv-pos">Позиция ' + (checked + 1) + ' из ' + total + '</span>' +
        '<span class="inv-name">' + it.emoji + ' ' + esc(it.name) + '</span>' +
        '<span class="inv-book">По учёту: <b>' + it.book + '</b> шт</span>' +
      '</div>' +
      '<div class="inv-shelf" aria-label="Полка с товаром">' + units + '</div>' +
      '<div class="inv-controls">' +
        '<span class="inv-count-label">Сколько на полке?</span>' +
        '<div class="inv-stepper">' +
          '<button type="button" class="inv-step" id="invMinus" aria-label="Минус один">−</button>' +
          '<span class="inv-num" id="invNum">' + mini.entry + '</span>' +
          '<button type="button" class="inv-step" id="invPlus" aria-label="Плюс один">+</button>' +
        '</div>' +
        '<button type="button" class="inv-confirm" id="invConfirm">✓ Записать</button>' +
      '</div>';
    el.invBody.querySelector('#invMinus').addEventListener('click', () => stepInventory(-1));
    el.invBody.querySelector('#invPlus').addEventListener('click', () => stepInventory(1));
    el.invBody.querySelector('#invConfirm').addEventListener('click', confirmInventory);
    el.invDots.innerHTML = mini.items.map(it2 => {
      const done = mini.left.indexOf(it2.id) === -1;
      const cur = it2.id === it.id;
      const res = done ? mini.results[it2.id] : null;
      const cls = 'inv-dot' + (done ? ' done' : '') + (cur ? ' cur' : '') + (res && res.diff ? ' diff' : '');
      const tip = done ? (it2.name + ' — ' + (res && res.diff ? 'расхождение' : 'сошлось')) : it2.name;
      return '<span class="' + cls + '" title="' + esc(tip) + '">' + (done ? (res && res.diff ? '!' : '✓') : it2.emoji) + '</span>';
    }).join('');
    updateInventoryHud();
  }
  function stepInventory(d) {
    if (!mini || mini.game !== 'inventory' || mini.finished) return;
    mini.entry = Math.max(0, Math.min(15, mini.entry + d));
    const n = $('invNum'); if (n) n.textContent = mini.entry;
    sfx('tap');
  }
  function confirmInventory() {
    if (!mini || mini.game !== 'inventory' || mini.finished) return;
    const it = invCurrent(mini);
    if (!it) return;
    if (mini.entry === it.fact) {
      const diff = it.fact - it.book;
      mini.results[it.id] = { fact: it.fact, book: it.book, diff: diff };
      if (diff) mini.discrepancies++;
      mini.left = mini.left.filter(x => x !== it.id);
      mini.entry = 0;
      sfx('tap');
      if (!mini.left.length) { endInventory('done'); return; }
      renderInventory();
      el.invBody.classList.remove('ok'); void el.invBody.offsetWidth; el.invBody.classList.add('ok');
    } else {
      mini.mistakes++;
      mini.time = Math.max(0.05, mini.time - INVENTORY_MISTAKE_PENALTY);
      sfx('glass');
      el.invBody.classList.remove('bad'); void el.invBody.offsetWidth; el.invBody.classList.add('bad');
      showToast('❌ Не сходится! Пересчитай внимательнее. −' + INVENTORY_MISTAKE_PENALTY + ' сек', '#ff4d68');
      updateInventoryHud();
      if (mini.time <= 0.05) endInventory('time');
    }
  }
  function tickInventory() {
    if (!mini || mini.finished) return;
    mini.time -= 0.1;
    if (mini.time <= 0) { mini.time = 0; updateInventoryHud(); endInventory('time'); return; }
    updateInventoryHud();
  }
  function startInventoryMini(op) {
    prepareMiniView('inventory');
    mini = {
      game: 'inventory', items: INVENTORY_ITEMS.map(i => Object.assign({}, i)),
      left: INVENTORY_ITEMS.map(i => i.id), entry: 0, results: {}, discrepancies: 0,
      mistakes: 0, time: INVENTORY_SECONDS, total: INVENTORY_SECONDS, finished: false, reason: null, quality: null
    };
    el.invResult.hidden = true;
    el.invResult.innerHTML = '';
    el.invSub.textContent = 'Пересчитай каждую позицию на полке и запиши реальное количество. Если цифра не сойдётся — ошибка и минус ' +
      INVENTORY_MISTAKE_PENALTY + ' секунды.';
    el.invBody.hidden = false;
    el.invDots.hidden = false;
    el.invBody.classList.remove('ok', 'bad');
    renderInventory();
    openModal('modalInventory');
    sfx('door');
    saveAutosave();
    miniTimer = setInterval(tickMini, 100);
  }
  function endInventory(reason) {
    if (!mini || mini.game !== 'inventory' || mini.finished) return;
    mini.finished = true;
    mini.reason = reason || 'time';
    if (miniTimer) { clearInterval(miniTimer); miniTimer = null; }
    const q = inventoryQuality(mini);
    mini.quality = q;
    const total = mini.items.length;
    const checked = total - mini.left.length;
    state.flags.inventoryResult = q;
    state.flags.inventoryChecked = checked;
    state.flags.inventoryMistakes = mini.mistakes;
    state.flags.inventoryDiff = mini.discrepancies;
    const texts = {
      perfect: { icon: '🏆', title: 'Идеальный учёт!', color: '#40e391', sub: 'Все позиции пересчитаны, ни одной ошибки. Даже расхождения найдены точно.' },
      good: { icon: '👍', title: 'Учёт почти без ошибок', color: '#ffb648', sub: 'Почти весь склад пересчитан. Пара помарок — не страшно.' },
      meh: { icon: '😬', title: 'Половина склада', color: '#ffb648', sub: 'Ты пересчитал не весь склад или слишком часто ошибался. Дима будет ворчать.' },
      bad: { icon: '💥', title: 'Инвентаризация провалена', color: '#ff4d68', sub: 'Большая часть склада так и осталась непосчитанной.' }
    };
    const t = texts[q];
    el.invBody.hidden = true;
    el.invDots.hidden = true;
    el.invResult.hidden = false;
    el.invResult.innerHTML =
      '<div class="dr-icon">' + t.icon + '</div>' +
      '<div class="dr-title" style="color:' + t.color + '">' + esc(t.title) + '</div>' +
      '<div class="dr-sub">' + esc(t.sub) + '</div>' +
      '<div class="dr-stats"><span>Проверено: <b>' + checked + ' / ' + total + '</b></span><span>Ошибок: <b>' + mini.mistakes + '</b></span>' +
      '<span>Расхождений: <b>' + mini.discrepancies + '</b></span>' +
      '<span>Осталось времени: <b>' + Math.ceil(Math.max(0, mini.time)) + ' с</b></span></div>' +
      '<button type="button" class="btn-primary" id="invNext">Дальше ▶</button>';
    const btn = $('invNext');
    if (btn) btn.addEventListener('click', finishMini);
    if (q === 'perfect' || q === 'good') sfx('cash'); else sfx('glass');
  }
  function solveInventoryDebug(want) {
    const total = mini.items.length;
    const checkN = n => {
      let c = 0;
      mini.items.forEach(it => {
        if (c < n && mini.left.indexOf(it.id) !== -1) {
          const diff = it.fact - it.book;
          mini.results[it.id] = { fact: it.fact, book: it.book, diff: diff };
          if (diff) mini.discrepancies++;
          mini.left = mini.left.filter(x => x !== it.id);
          c++;
        }
      });
    };
    if (want === 'perfect') checkN(total);
    else if (want === 'good') checkN(total - 1);
    else if (want === 'meh') checkN(Math.ceil(total / 2));
    else if (want === 'bad') checkN(1);
    else if (want === 'timeout') checkN(2);
    endInventory(mini.left.length ? 'time' : 'done');
    return mini.quality;
  }

  /* --- Ремонт холодильника: пошаговый выбор действий --- */
  function fridgeQuality(m) {
    const total = m.steps.length;
    const done = Math.min(m.step, total);
    if (done >= total) {
      if (m.mistakes === 0) return 'perfect';
      if (m.mistakes <= 2) return 'good';
      return 'meh';
    }
    return done >= Math.ceil(total / 2) ? 'meh' : 'bad';
  }
  function updateFridgeHud() {
    if (!mini || mini.game !== 'fridge') return;
    const total = mini.steps.length;
    const t = Math.max(0, mini.time);
    el.frTimer.textContent = Math.ceil(t) + 'с';
    el.frTimerFill.style.width = Math.max(0, Math.min(100, (t / mini.total) * 100)) + '%';
    el.frTimerFill.classList.toggle('low', t <= 10);
    el.frCount.textContent = 'Шаг ' + Math.min(mini.step + 1, total) + ' / ' + total + (mini.mistakes ? ' · ошибок: ' + mini.mistakes : '');
  }
  function renderFridge() {
    if (!mini || mini.game !== 'fridge') return;
    const steps = mini.steps, total = steps.length, idx = mini.step;
    const st = steps[idx];
    if (!st) return;
    el.frStage.innerHTML =
      '<div class="fr-visual"><span class="fr-emoji">' + st.visual + '</span>' +
        '<span class="fr-method">' + (mini.path === 'clever' ? 'Метод: аккуратный' : 'Метод: по-русски') + '</span></div>' +
      '<div class="fr-step-label">Шаг ' + (idx + 1) + ' из ' + total + ' · ' + esc(st.title) + '</div>' +
      '<div class="fr-question">' + esc(st.q) + '</div>' +
      '<div class="fr-options">' + st.options.map((o, i) => '<button type="button" class="fr-opt" data-idx="' + i + '">' + esc(o.text) + '</button>').join('') + '</div>' +
      '<div class="fr-feedback" id="frFeedback"></div>';
    el.frStage.querySelectorAll('.fr-opt').forEach(b => b.addEventListener('click', () => answerFridge(Number(b.dataset.idx), b)));
    el.frSteps.innerHTML = steps.map((s, i) =>
      '<span class="fr-pip' + (i < idx ? ' done' : '') + (i === idx ? ' cur' : '') + '"><b>' + (i + 1) + '</b>' + esc(s.title) + '</span>').join('');
    updateFridgeHud();
  }
  function answerFridge(idx, btn) {
    if (!mini || mini.game !== 'fridge' || mini.finished || mini.locked) return;
    const st = mini.steps[mini.step];
    if (!st) return;
    const opt = st.options[idx];
    if (!opt) return;
    const fb = $('frFeedback');
    if (opt.ok) {
      mini.locked = true;
      if (btn) btn.classList.add('ok');
      if (fb) { fb.textContent = '✅ ' + opt.feedback; fb.className = 'fr-feedback ok'; }
      sfx('tap');
      const stepAt = mini.step;
      const okFeedback = opt.feedback;
      setTimeout(() => {
        if (!mini || mini.game !== 'fridge' || mini.finished || mini.step !== stepAt) return;
        mini.locked = false;
        mini.step++;
        if (mini.step >= mini.steps.length) { endFridge('done'); return; }
        renderFridge();
        const fb2 = $('frFeedback');
        if (fb2) { fb2.textContent = '✅ ' + okFeedback; fb2.className = 'fr-feedback ok'; }
      }, 480);
    } else {
      mini.mistakes++;
      mini.time = Math.max(0.05, mini.time - FRIDGE_MISTAKE_PENALTY);
      if (btn) { btn.classList.add('bad'); btn.disabled = true; }
      if (fb) { fb.textContent = '❌ ' + opt.feedback; fb.className = 'fr-feedback bad'; }
      sfx('glass');
      showToast('❌ Не то! −' + FRIDGE_MISTAKE_PENALTY + ' сек', '#ff4d68');
      updateFridgeHud();
      if (mini.time <= 0.05) endFridge('time');
    }
  }
  function tickFridge() {
    if (!mini || mini.finished) return;
    mini.time -= 0.1;
    if (mini.time <= 0) { mini.time = 0; updateFridgeHud(); endFridge('time'); return; }
    updateFridgeHud();
  }
  function startFridgeMini(op) {
    const path = (op && op.path === 'knock') ? 'knock' : 'clever';
    const base = FRIDGE_STEPS[path];
    if (!base || !base.length) { console.warn('[SpeakEasy] Нет шагов ремонта для пути', path); state.pc++; runVM(); return; }
    prepareMiniView('fridge');
    const steps = base.map(s => {
      const options = s.options.map(o => Object.assign({}, o));
      for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = options[i]; options[i] = options[j]; options[j] = tmp;
      }
      return { title: s.title, visual: s.visual, q: s.q, options: options };
    });
    mini = {
      game: 'fridge', path: path, steps: steps, step: 0, mistakes: 0,
      time: FRIDGE_SECONDS, total: FRIDGE_SECONDS, finished: false, reason: null, quality: null, locked: false
    };
    el.frResult.hidden = true;
    el.frResult.innerHTML = '';
    el.frSub.textContent = path === 'clever'
      ? 'Аккуратный метод: найди причину, зачисти контакты и запусти компрессор. Ошибка — минус ' + FRIDGE_MISTAKE_PENALTY + ' секунд.'
      : 'Народный метод: подготовься, стукни по компрессору и дождись результата. Ошибка — минус ' + FRIDGE_MISTAKE_PENALTY + ' секунд.';
    el.frStage.hidden = false;
    el.frSteps.hidden = false;
    renderFridge();
    openModal('modalFridge');
    sfx('door');
    saveAutosave();
    miniTimer = setInterval(tickMini, 100);
  }
  function endFridge(reason) {
    if (!mini || mini.game !== 'fridge' || mini.finished) return;
    mini.finished = true;
    mini.reason = reason || 'time';
    mini.locked = false;
    if (miniTimer) { clearInterval(miniTimer); miniTimer = null; }
    const q = fridgeQuality(mini);
    mini.quality = q;
    const total = mini.steps.length;
    const done = Math.min(mini.step, total);
    state.flags.fridgeResult = q;
    state.flags.fridgeMistakes = mini.mistakes;
    state.flags.fridgeSteps = done;
    const texts = {
      perfect: { icon: '🏆', title: 'Идеальный ремонт!', color: '#40e391', sub: 'Ни одного лишнего движения. Холодильник заурчал, как новый.' },
      good: { icon: '👍', title: 'Ремонт удался!', color: '#ffb648', sub: 'Пара шероховатостей, но компрессор урчит уверенно.' },
      meh: { icon: '😅', title: 'Ремонт на честном слове', color: '#ffb648', sub: 'Пришлось попотеть, но холод всё-таки пошёл.' },
      bad: { icon: '🔧', title: 'Ремонт кувалдой', color: '#ff4d68', sub: 'Времени не хватило, но в конце что-то щёлкнуло — и он завёлся. Бывает.' }
    };
    const t = texts[q];
    el.frStage.hidden = true;
    el.frSteps.hidden = true;
    el.frResult.hidden = false;
    el.frResult.innerHTML =
      '<div class="dr-icon">' + t.icon + '</div>' +
      '<div class="dr-title" style="color:' + t.color + '">' + esc(t.title) + '</div>' +
      '<div class="dr-sub">' + esc(t.sub) + '</div>' +
      '<div class="dr-stats"><span>Пройдено шагов: <b>' + done + ' / ' + total + '</b></span><span>Ошибок: <b>' + mini.mistakes + '</b></span>' +
      '<span>Осталось времени: <b>' + Math.ceil(Math.max(0, mini.time)) + ' с</b></span></div>' +
      '<button type="button" class="btn-primary" id="frNext">Дальше ▶</button>';
    const btn = $('frNext');
    if (btn) btn.addEventListener('click', finishMini);
    if (q === 'perfect' || q === 'good') sfx('cash'); else sfx('glass');
  }
  function solveFridgeDebug(want) {
    const total = mini.steps.length;
    let step = total, mistakes = 0;
    if (want === 'good') mistakes = 1;
    else if (want === 'meh') mistakes = 3;
    else if (want === 'bad') { step = 1; mistakes = 0; }
    else if (want === 'timeout') { step = Math.ceil(total / 2); mistakes = 0; }
    mini.step = step;
    mini.mistakes = mistakes;
    endFridge(step >= total ? 'done' : 'time');
    return mini.quality;
  }

  /* --- Слепая дегустация: угадать коктейль под настроение гостя --- */
  function tastingQuality(m) {
    const total = m.rounds.length;
    const done = Math.min(m.roundDone, total);
    if (done >= total) {
      if (m.mistakes === 0) return 'perfect';
      if (m.mistakes <= 2) return 'good';
      return 'meh';
    }
    return done >= Math.ceil(total / 2) ? 'meh' : 'bad';
  }
  function updateTastingHud() {
    if (!mini || mini.game !== 'tasting') return;
    const total = mini.rounds.length;
    const t = Math.max(0, mini.time);
    el.tastingTimer.textContent = Math.ceil(t) + 'с';
    el.tastingTimerFill.style.width = Math.max(0, Math.min(100, (t / mini.total) * 100)) + '%';
    el.tastingTimerFill.classList.toggle('low', t <= 10);
    el.tastingCount.textContent = 'Раунд ' + Math.min(mini.round + 1, total) + ' / ' + total + (mini.mistakes ? ' · ошибок: ' + mini.mistakes : '');
  }
  function renderTasting() {
    if (!mini || mini.game !== 'tasting') return;
    const rounds = mini.rounds, total = rounds.length, idx = mini.round;
    const r = rounds[idx];
    if (!r) return;
    const ch = (typeof CHARACTERS !== 'undefined' && CHARACTERS[r.guest]) || { name: 'Гость', emoji: r.emoji || '🍸' };
    el.tastingStage.innerHTML =
      '<div class="tst-guest">' +
        '<span class="tst-emoji">' + (ch.emoji || r.emoji || '🍸') + '</span>' +
        '<span class="tst-who"><b>' + esc(ch.name) + '</b>' + (ch.tag ? '<span class="tst-role">' + esc(ch.tag) + '</span>' : '') + '</span>' +
      '</div>' +
      '<div class="tst-mood">' + esc(r.moodText) + '</div>' +
      '<div class="tst-question">Какой коктейль ты поставишь перед гостем?</div>' +
      '<div class="tst-options">' + r.options.map((o, i) => '<button type="button" class="tst-opt" data-idx="' + i + '">' + esc(o.text) + '</button>').join('') + '</div>' +
      '<div class="tst-feedback" id="tstFeedback"></div>';
    el.tastingStage.querySelectorAll('.tst-opt').forEach(b => b.addEventListener('click', () => answerTasting(Number(b.dataset.idx), b)));
    el.tastingSteps.innerHTML = rounds.map((rr, i) => {
      const c = (typeof CHARACTERS !== 'undefined' && CHARACTERS[rr.guest]) || { name: 'Гость' };
      return '<span class="tst-pip' + (i < idx ? ' done' : '') + (i === idx ? ' cur' : '') + '"><b>' + (i + 1) + '</b>' + esc(c.name) + '</span>';
    }).join('');
    updateTastingHud();
  }
  function answerTasting(idx, btn) {
    if (!mini || mini.game !== 'tasting' || mini.finished || mini.locked) return;
    const r = mini.rounds[mini.round];
    if (!r) return;
    const opt = r.options[idx];
    if (!opt) return;
    const fb = $('tstFeedback');
    if (opt.ok) {
      mini.locked = true;
      if (btn) btn.classList.add('ok');
      if (fb) { fb.textContent = '✅ ' + opt.feedback; fb.className = 'tst-feedback ok'; }
      sfx('tap');
      const roundAt = mini.round;
      setTimeout(() => {
        if (!mini || mini.game !== 'tasting' || mini.finished || mini.round !== roundAt) return;
        mini.locked = false;
        mini.roundDone++;
        mini.round++;
        if (mini.round >= mini.rounds.length) { endTasting('done'); return; }
        renderTasting();
      }, 520);
    } else {
      mini.mistakes++;
      mini.time = Math.max(0.05, mini.time - TASTING_MISTAKE_PENALTY);
      if (btn) { btn.classList.add('bad'); btn.disabled = true; }
      if (fb) { fb.textContent = '❌ ' + opt.feedback; fb.className = 'tst-feedback bad'; }
      sfx('glass');
      showToast('❌ Не то! −' + TASTING_MISTAKE_PENALTY + ' сек', '#ff4d68');
      updateTastingHud();
      if (mini.time <= 0.05) endTasting('time');
    }
  }
  function tickTasting() {
    if (!mini || mini.finished) return;
    mini.time -= 0.1;
    if (mini.time <= 0) { mini.time = 0; updateTastingHud(); endTasting('time'); return; }
    updateTastingHud();
  }
  function startTastingMini(op) {
    const base = TASTING_ROUNDS;
    if (!base || !base.length) { console.warn('[SpeakEasy] Нет раундов дегустации'); state.pc++; runVM(); return; }
    prepareMiniView('tasting');
    const rounds = base.map(r => {
      const options = r.options.map(o => Object.assign({}, o));
      for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = options[i]; options[i] = options[j]; options[j] = tmp;
      }
      return { guest: r.guest, emoji: r.emoji, moodText: r.moodText, options: options };
    });
    mini = {
      game: 'tasting', rounds: rounds, round: 0, roundDone: 0, mistakes: 0,
      time: TASTING_SECONDS, total: TASTING_SECONDS, finished: false, reason: null, quality: null, locked: false
    };
    el.tastingResult.hidden = true;
    el.tastingResult.innerHTML = '';
    el.tastingSub.textContent = 'Постоянники описывают настроение — выбери коктейль без подсказок в блокноте. Ошибка — минус ' + TASTING_MISTAKE_PENALTY + ' секунды.';
    el.tastingStage.hidden = false;
    el.tastingSteps.hidden = false;
    renderTasting();
    openModal('modalTasting');
    sfx('door');
    saveAutosave();
    miniTimer = setInterval(tickMini, 100);
  }
  function endTasting(reason) {
    if (!mini || mini.game !== 'tasting' || mini.finished) return;
    mini.finished = true;
    mini.reason = reason || 'time';
    mini.locked = false;
    if (miniTimer) { clearInterval(miniTimer); miniTimer = null; }
    const q = tastingQuality(mini);
    mini.quality = q;
    const total = mini.rounds.length;
    const done = Math.min(mini.roundDone, total);
    state.flags.tastingResult = q;
    state.flags.tastingMistakes = mini.mistakes;
    state.flags.tastingRounds = done;
    const texts = {
      perfect: { icon: '🏆', title: 'Идеальная дегустация!', color: '#40e391', sub: 'Ни одного промаха. Ты читаешь настроение гостя с полуслова — зал в восторге.' },
      good: { icon: '👍', title: 'Дегустация удалась!', color: '#ffb648', sub: 'Пара промахов, но постоянники довольны: ты знаешь, кому что налить.' },
      meh: { icon: '😅', title: 'Дегустация на ощупь', color: '#ffb648', sub: 'Не всё угадано, но без стакана никто не ушёл.' },
      bad: { icon: '🥃', title: 'Слепая — значит вслепую', color: '#ff4d68', sub: 'Времени не хватило, и половина зала осталась со своим настроением наедине.' }
    };
    const t = texts[q];
    el.tastingStage.hidden = true;
    el.tastingSteps.hidden = true;
    el.tastingResult.hidden = false;
    el.tastingResult.innerHTML =
      '<div class="dr-icon">' + t.icon + '</div>' +
      '<div class="dr-title" style="color:' + t.color + '">' + esc(t.title) + '</div>' +
      '<div class="dr-sub">' + esc(t.sub) + '</div>' +
      '<div class="dr-stats"><span>Угадано раундов: <b>' + done + ' / ' + total + '</b></span><span>Ошибок: <b>' + mini.mistakes + '</b></span>' +
      '<span>Осталось времени: <b>' + Math.ceil(Math.max(0, mini.time)) + ' с</b></span></div>' +
      '<button type="button" class="btn-primary" id="tastNext">Дальше ▶</button>';
    const btn = $('tastNext');
    if (btn) btn.addEventListener('click', finishMini);
    if (q === 'perfect' || q === 'good') sfx('cash'); else sfx('glass');
  }
  function solveTastingDebug(want) {
    const total = mini.rounds.length;
    let done = total, mistakes = 0;
    if (want === 'good') mistakes = 1;
    else if (want === 'meh') { done = Math.ceil(total / 2); mistakes = 0; }
    else if (want === 'bad') { done = 1; mistakes = 0; }
    else if (want === 'timeout') { done = 0; mistakes = 0; }
    mini.roundDone = done;
    mini.round = Math.min(done, total - 1);
    mini.mistakes = mistakes;
    endTasting(done >= total ? 'done' : 'time');
    return mini.quality;
  }

  function finishMini() {
    if (!mini) return;
    closeModal(MINI_MODALS[mini.game] || 'modalDelivery');
    mini = null;
    if (!state) return;
    state.pc++;
    runVM();
  }
  function solveMiniDebug(mode) {
    if (!mini || mini.finished) return null;
    const want = mode || 'perfect';
    if (mini.game === 'inventory') return solveInventoryDebug(want);
    if (mini.game === 'fridge') return solveFridgeDebug(want);
    if (mini.game === 'tasting') return solveTastingDebug(want);
    const total = mini.items.length;
    const placeCorrect = n => {
      let c = 0;
      mini.items.forEach(it => {
        if (c < n && mini.left.indexOf(it.id) !== -1) {
          mini.placed[it.id] = it.zone;
          mini.left = mini.left.filter(x => x !== it.id);
          c++;
        }
      });
    };
    if (want === 'perfect') placeCorrect(total);
    else if (want === 'good') placeCorrect(total - 1);
    else if (want === 'meh') placeCorrect(Math.ceil(total / 2));
    else if (want === 'bad') placeCorrect(1);
    else if (want === 'timeout') placeCorrect(2);
    mini.selected = null;
    endDelivery(mini.left.length ? 'time' : 'done');
    return mini.quality;
  }

  /* ---------- Виртуальная машина сценария ---------- */
  function runVM() {
    if (!state) return;
    clearAuto();
    if (state.ended) { finishEnding(state.ended, true); return; }
    forceAutoEnd = null;
    let guard = 0;
    while (state) {
      if (++guard > 20000) { scriptError('Сценарий зациклился'); return; }
      const seq = SCRIPT[state.label];
      if (!seq) { scriptError('Не найден фрагмент сценария: ' + state.label); return; }
      if (state.pc >= seq.length) { scriptError('Тупик сценария: ' + state.label + ' (pc ' + state.pc + ')'); return; }
      const op = seq[state.pc];
      switch (op.op) {
        case 'say': renderSay(op); saveAutosave(); return;
        case 'choice': presentChoice(op); saveAutosave(); return;
        case 'chapter': presentChapter(op); saveAutosave(); return;
        case 'mix': enterMix(op); saveAutosave(); return;
        case 'mini': startMini(op); return;
        case 'ending': finishEnding(op.id); return;
        case 'jump': state.label = op.to; state.pc = 0; break;
        case 'jumpIf':
          if (op.cond(state)) { state.label = op.to; state.pc = 0; }
          else if (op.elseTo) { state.label = op.elseTo; state.pc = 0; }
          else state.pc++;
          break;
        case 'fx':
          forceAutoEnd = applyFx(op);
          state.pc++;
          if (forceAutoEnd) { finishEnding(forceAutoEnd); return; }
          break;
        case 'do':
          try { op.fn(state); } catch (e) { console.error(e); }
          state.pc++; updateHUD(); break;
        case 'bg': applyBg(op.id, false); state.pc++; break;
        case 'phase': setPhase(op.p); state.pc++; break;
        case 'music':
          state.music = op.m; if (window.SEAudio) window.SEAudio.setMood(op.m);
          state.pc++; break;
        case 'time': setTime(op.time); state.pc++; break;
        case 'enter': if (op.who) sfx('door'); state.pc++; break;
        case 'show':
          if (CHARACTERS[op.who]) { state.cameo = { who: op.who, pos: op.pos || 'center', mood: op.mood || 'neutral' }; renderCameo(); }
          state.pc++; break;
        case 'mood': setMood(op.m); state.pc++; break;
        case 'hide': clearCameo(true); state.pc++; break;
        case 'exit': clearCameo(false); state.pc++; break;
        case 'toast': showToast(fmtText(op.text), op.color); state.pc++; break;
        case 'shake': shakeStage(); state.pc++; break;
        case 'flash': doFlash(op.color); state.pc++; break;
        case 'sfx': sfx(op.id); state.pc++; break;
        case 'wait': state.pc++; break;
        default: console.warn('Неизвестная операция', op); state.pc++;
      }
    }
  }
  function scriptError(msg) {
    console.error('[SpeakEasy]', msg);
    view = { type: 'say', who: 'narr', text: 'Ошибка сценария: ' + msg, kind: 'narr' };
    el.dialogueBox.className = 'dialogue-box kind-narr';
    el.guestName.textContent = 'SpeakEasy'; el.guestTag.style.display = 'none';
    el.portraitFrame.className = 'portrait-frame is-narr';
    el.portraitFrame.innerHTML = '<span>🌙</span>';
    el.guestSpeech.textContent = view.text;
    el.choicesBox.innerHTML = '';
    el.dialogueWrap.classList.add('no-choices');
    el.advanceHint.classList.add('visible');
    typing = null;
  }

  /* ---------- Модальные окна ---------- */
  function openModal(id) {
    const m = $(id);
    if (!m) return;
    m.classList.add('active');
    if (el.startScreen && !el.startScreen.classList.contains('hidden')) m.classList.add('modal-above');
    else m.classList.remove('modal-above');
  }
  function closeModal(id) { const m = $(id); if (m) m.classList.remove('active'); }
  function closeAllModals() { document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active')); }
  function topModalOpen() { const mods = document.querySelectorAll('.modal-overlay.active'); return mods.length ? mods[mods.length - 1] : null; }
  function confirmAction(title, text, cb) {
    el.confirmTitle.textContent = title;
    el.confirmText.textContent = text;
    confirmCb = cb;
    openModal('modalConfirm');
  }

  /* ---------- Подтверждение 18+ ---------- */
  const AGE_TEXT_Q = '«SpeakEasy — Ночная смена» — история для взрослых: мат, алкоголь, чёрный юмор и откровенные темы. Игра предназначена только для лиц старше 18 лет.';
  function ageConfirmed() { return storeGet('age18', null) === 'yes'; }
  function showAgeQuestion() {
    if (el.ageTitle) el.ageTitle.textContent = 'Тебе уже есть 18?';
    if (el.ageText) el.ageText.textContent = AGE_TEXT_Q;
    if (el.ageRow) el.ageRow.hidden = false;
    if (el.ageBlockedRow) el.ageBlockedRow.hidden = true;
  }
  function answerAge(ok) {
    storeSet('age18', ok ? 'yes' : 'no');
    if (ok) { closeModal('modal18plus'); showToast('🍸 Добро пожаловать в SpeakEasy'); return; }
    if (el.ageTitle) el.ageTitle.textContent = 'Доступ закрыт';
    if (el.ageText) el.ageText.textContent = 'Игра предназначена только для лиц старше 18 лет. Пожалуйста, закрой эту страницу.';
    if (el.ageRow) el.ageRow.hidden = true;
    if (el.ageBlockedRow) el.ageBlockedRow.hidden = false;
  }
  function initAgeGate() {
    if (ageConfirmed()) return;
    showAgeQuestion();
    openModal('modal18plus');
  }

  /* ---------- «Поделиться результатом» ---------- */
  function buildShareText() {
    if (!state) return '';
    const d = dayCfg(state.day);
    const e = state.ended && ENDINGS[state.ended] ? ENDINGS[state.ended] : null;
    const st = state.stats || {};
    const lines = [
      '🍸 SpeakEasy — Ночная смена',
      'Бармен: ' + (state.name || 'Бармен'),
      'Смена: ' + d.name,
      'Касса: ' + fmt(state.cash || 0) + ' ₽',
      'Посылов: ' + (st.roastsOk || 0) + ' / ' + (st.roastsTotal || 0) + ' удачных'
    ];
    if (e) lines.push('Финал: ' + e.icon + ' ' + e.title + ' — ' + e.sub);
    return lines.join('\n');
  }
  function legacyCopy(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
      document.body.appendChild(ta);
      ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      document.body.removeChild(ta);
      return ok;
    } catch (err) { return false; }
  }
  function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text).then(() => true, () => legacyCopy(text));
      }
    } catch (err) { /* ignore */ }
    return Promise.resolve(legacyCopy(text));
  }
  function shareResult() {
    const text = buildShareText();
    if (!text) return;
    copyText(text).then(ok => {
      if (ok) showToast('📋 Результат скопирован — вставь его в чат или соцсеть');
      else window.prompt('Не удалось скопировать автоматически. Скопируй текст вручную:', text);
    });
  }

  /* ---------- Финалы ---------- */
  function getGallery() { const g = storeGet('gallery', {}); return g && typeof g === 'object' ? g : {}; }
  function unlockEnding(id) {
    const g = getGallery();
    if (!g[id]) { g[id] = Date.now(); storeSet('gallery', g); }
  }
  function renderEnding(id) {
    const e = ENDINGS[id] || ENDINGS.neutral;
    const d = curDay();
    el.endIcon.textContent = e.icon;
    el.endKicker.textContent = 'финал смены · ' + d.name.toLowerCase();
    el.endTitle.textContent = e.title;
    el.endSub.textContent = e.sub;
    el.endDesc.textContent = fmtText(e.desc);
    const st = state.stats;
    const cells = [
      ['Касса', fmt(state.cash) + ' ₽'],
      ['Репутация', state.rep],
      ['Нервы', state.nerves],
      ['Гостей обслужено', st.served + ' / ' + d.guestTotal],
      ['Удачных посылов', st.roastsOk + ' / ' + st.roastsTotal],
      ['Идеальных коктейлей', st.perfect]
    ];
    el.endStats.innerHTML = cells.map(c => '<div class="end-stat"><b>' + esc(c[1]) + '</b><span>' + esc(c[0]) + '</span></div>').join('');
    if (el.btnEndNext) {
      const nextDay = nextDayOf(state.day);
      el.btnEndNext.hidden = !nextDay;
      if (nextDay) el.btnEndNext.textContent = '▶ Следующая смена: ' + dayCfg(nextDay).name.toLowerCase();
    }
  }
  function finishEnding(id, fromLoad) {
    if (!state) return;
    let eid = id;
    if (state.day === 'sat' && ENDINGS['sat_' + eid]) eid = 'sat_' + eid;
    if (state.day === 'sun' && ENDINGS['sun_' + eid]) eid = 'sun_' + eid;
    if (state.day === 'mon' && ENDINGS['mon_' + eid]) eid = 'mon_' + eid;
    if (state.day === 'fin' && ENDINGS['fin_' + eid]) eid = 'fin_' + eid;
    if (!ENDINGS[eid]) eid = 'neutral';
    state.ended = eid;
    if (state.day === 'sat' || state.day === 'sun' || state.day === 'mon') storeSet('carry', buildCarry());
    view = { type: 'ending', id: eid };
    stopTyping(); clearAuto();
    if (window.SEAudio) window.SEAudio.setMood('dawn');
    unlockEnding(eid);
    renderEnding(eid);
    saveAutosave();
    if (!fromLoad) sfx('ending');
    openModal('modalEnding');
  }
  function renderGallery() {
    const d = dayCfg(galleryDay);
    const order = d.endings;
    const g = getGallery();
    const count = order.filter(id => g[id]).length;
    if (el.galleryTabs) el.galleryTabs.querySelectorAll('.gallery-tab').forEach(b => b.classList.toggle('active', b.dataset.gday === d.id));
    const intro = d.id === 'sat' ? 'Суббота — продолжение пятничной смены: новые гости, приёмка поставки и свои поводы послать нахуй.'
      : d.id === 'sun' ? 'Воскресенье — самая тихая смена и самая долгая ночь: молодые гости, Соня с наушниками, Роза с шампанским и один сломанный холодильник. Кто останется после закрытия — решают твои ответы.'
      : d.id === 'mon' ? 'Понедельник — день без гостей и без открытия: утро после воскресной ночи, разговор с Димой и инвентаризация склада. Чем точнее учёт — тем лучше финал.'
      : d.id === 'fin' ? 'Тайная ночь — закрытие сезона: вход по спискам и паролю, старая гвардия за стойкой, ночной наезд и последний выбор. Кем ты выйдешь из SpeakEasy на рассвете — решают твоя репутация, союзники и девушка рядом.'
      : 'Одна ночь — пять разных судеб.';
    el.galleryIntro.textContent = 'Открыто ' + count + ' из ' + order.length + ' финалов · ' + d.label + '. ' + intro;
    el.galleryList.innerHTML = order.map(id => {
      const e = ENDINGS[id]; const open = !!g[id];
      return '<div class="gallery-item ' + (open ? '' : 'locked') + '">' +
        '<div class="gallery-icon">' + (open ? e.icon : '🔒') + '</div>' +
        '<div class="gallery-info"><div class="gallery-title">' + (open ? esc(e.title) : '??? — финал не открыт') + '</div>' +
        '<div class="gallery-desc">' + (open ? '<b>' + esc(e.sub) + '.</b> ' + esc(fmtText(e.desc)) : esc(e.hint || '')) + '</div></div></div>';
    }).join('');
  }
  function openGallery(day) {
    galleryDay = dayCfg(day || (state ? curDay().id : startDay)).id;
    renderGallery();
    openModal('modalGallery');
  }

  /* ---------- Блокнот ---------- */
  function renderNotebook() {
    el.notebookIntro.textContent = 'Рецепты, которые ты узнал за смену. Гости сами называют ингредиенты, а блокнот помогает не перепутать. Внизу у стойки есть кнопка «👁 Рецепт» — она подсказывает состав текущего заказа.';
    const ids = Object.keys(RECIPES);
    const known = ids.filter(id => state && state.recipes[id]);
    const unknown = ids.filter(id => !(state && state.recipes[id]));
    let html = known.map(id => {
      const r = RECIPES[id];
      const tags = r.ing.map(i => '<span class="recipe-tag">' + esc(ingName(i)) + '</span>').join('');
      return '<div class="recipe-card recipe-night"><div class="recipe-name">🍸 ' + esc(r.name) + '</div>' +
        '<div class="recipe-ings">' + tags + '</div><div class="recipe-note">' + esc(r.note) + '</div></div>';
    }).join('');
    html += unknown.map(() => '<div class="recipe-card unknown"><div class="recipe-name">???</div>' +
      '<div class="recipe-ings"><span class="recipe-tag unknown">рецепт ещё не открыт</span></div></div>').join('');
    el.notebookList.innerHTML = html || '<div class="bl-empty">Пока пусто.</div>';
  }

  /* ---------- Журнал ---------- */
  function renderBacklog() {
    const items = state ? state.backlog.slice(-140) : [];
    if (!items.length) { el.backlogList.innerHTML = '<div class="bl-empty">Журнал пока пуст. Начни смену — и здесь появится всё, что было сказано.</div>'; return; }
    el.backlogList.innerHTML = items.map(b => {
      let cls = '', who = '';
      if (b.kind === 'narr' || b.who === 'narr') { cls = 'bl-narr'; who = 'SpeakEasy'; }
      else if (b.kind === 'choice' || b.who === 'choice') { cls = 'bl-choice'; who = 'Твой выбор'; }
      else if (b.kind === 'roast' || b.who === 'roast') { cls = 'bl-roast'; who = esc(b.name || (state && state.name) || 'Ты') + ' · послал(а) нахуй'; }
      else if (b.who === 'mc' || b.kind === 'thought') { cls = 'bl-mc'; who = esc(b.name || (state && state.name) || 'Ты') + (b.kind === 'thought' ? ' · мысли' : ' · за стойкой'); }
      else { cls = ''; who = esc(b.name || sayName(b.who, b.kind)); }
      return '<div class="bl-item ' + cls + '"><div class="bl-who">' + who + '</div><div class="bl-text">' + esc(b.text) + '</div></div>';
    }).join('');
    el.backlogList.scrollTop = el.backlogList.scrollHeight;
  }

  /* ---------- Сохранения ---------- */
  function slotMeta(s) {
    return dayCfg(s.day).short + ' · ' + (s.name || 'Бармен') + ' · ' + (s.time || '') + (s.chapter ? ' · ' + s.chapter : '') +
      ' · 💵 ' + fmt(s.cash || 0) + ' ₽ · ⭐ ' + s.rep + ' · 🧠 ' + s.nerves;
  }
  function openSaveModal(mode) {
    saveMode = mode;
    el.saveTitle.textContent = mode === 'save' ? '💾 Сохранить смену' : '📂 Загрузить смену';
    let html = '';
    ['1', '2', '3'].forEach(n => {
      const raw = storeGet('slot' + n, null);
      const data = normalizeState(raw);
      const date = data && data.savedAt ? new Date(data.savedAt).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
      html += '<button class="save-slot ' + (data ? '' : 'empty') + '" data-slot="slot' + n + '">' +
        '<div class="slot-main"><div class="slot-title">Слот ' + n + (data ? ' · ' + esc(dayCfg(data.day).name) : '') + (data && data.ended ? ' · финал' : '') + '</div>' +
        '<div class="slot-meta">' + (data ? esc(slotMeta(data)) : '— пусто —') + '</div></div>' +
        '<div class="slot-date">' + date + '</div></button>';
    });
    el.saveSlots.innerHTML = html;
    el.saveSlots.querySelectorAll('.save-slot').forEach(b => b.addEventListener('click', () => onSlotClick(b.dataset.slot)));
    openModal('modalSave');
  }
  function onSlotClick(key) {
    if (saveMode === 'save') {
      if (!state) return;
      const copy = JSON.parse(JSON.stringify(state));
      copy.savedAt = Date.now();
      if (storeSet(key, copy)) { showToast('💾 Смена сохранена в слот ' + key.slice(-1)); openSaveModal('save'); }
      else showToast('Не удалось сохранить: хранилище недоступно');
    } else {
      const s = normalizeState(storeGet(key, null));
      if (!s) { showToast('Слот пуст'); return; }
      closeAllModals();
      loadState(s);
    }
  }

  /* ---------- Загрузка состояния в сцену ---------- */
  function prepareScene() {
    stopTyping(); clearAuto(); mxList = [];
    abortMini();
    el.modalEnding.classList.remove('active');
    el.chapterOverlay.classList.remove('show');
    el.choicesBox.innerHTML = '';
    el.guestSpeech.textContent = '';
    el.guestName.textContent = ''; el.guestTag.textContent = '';
    el.advanceHint.classList.remove('visible');
    el.dialogueWrap.classList.add('no-choices');
    state.mix = null;
    applyBg(state.bg || 'counter', true);
    el.stage.dataset.phase = state.phase || 'night';
    updateHUD();
    renderCameo(false);
    updateStation();
    if (state.chapter) {
      const parts = state.chapter.split(' · ');
      el.chapterLabel.innerHTML = '<b>' + esc(parts[0]) + '</b>' + esc(parts.slice(1).join(' · '));
      el.chapterLabel.classList.add('show');
    } else el.chapterLabel.classList.remove('show');
    el.dialogueBox.className = 'dialogue-box';
    syncDlgHeight();
  }
  function loadState(s) {
    if (!normalizeState(s)) return;
    state = s;
    closeAllModals();
    el.startScreen.classList.add('hidden');
    prepareScene();
    if (window.SEAudio) window.SEAudio.start();
    syncAudio();
    sfx('tap');
    if (state.ended) { finishEnding(state.ended, true); return; }
    runVM();
  }
  function startNew(name, dayId) {
    closeAllModals();
    abortMini();
    if (window.SEAudio) window.SEAudio.start();
    const nm = (name || '').trim().slice(0, 16) || 'Бармен';
    const d = dayCfg(dayId || startDay);
    startDay = d.id;
    state = freshState(nm, d.id);
    settings.lastName = nm; settings.lastDay = d.id; storeSet('settings', settings);
    el.startScreen.classList.add('hidden');
    prepareScene();
    syncAudio();
    sfx('tap');
    runVM();
  }
  function continueGame() {
    const s = normalizeState(storeGet('autosave', null));
    if (!s) { showToast('Сохранение не найдено'); refreshStart(); return; }
    loadState(s);
  }
  function goTitle() {
    abortMini();
    closeAllModals();
    stopTyping(); clearAuto();
    el.modalEnding.classList.remove('active');
    el.chapterOverlay.classList.remove('show');
    el.startScreen.classList.remove('hidden');
    if (window.SEAudio) window.SEAudio.start();
    refreshStart();
  }
  function syncStartDayUI() {
    const g = getGallery();
    document.querySelectorAll('.day-card').forEach(card => {
      const id = card.dataset.day;
      const d = dayCfg(id);
      card.classList.toggle('active', id === startDay);
      card.setAttribute('aria-pressed', id === startDay ? 'true' : 'false');
      const prog = $('dayProg-' + id);
      if (prog) {
        const n = d.endings.filter(e => g[e]).length;
        prog.textContent = n ? '🏆 финалов открыто: ' + n + ' / ' + d.endings.length : 'финалы ещё не открыты';
      }
    });
    if (el.btnNew) el.btnNew.textContent = '▶ Начать смену: ' + dayCfg(startDay).name.toLowerCase();
    const cont = storeGet('autosave', null);
    if (cont && DAYS[cont.day] && el.btnContinue) {
      el.btnContinue.textContent = '⏵ Продолжить смену · ' + dayCfg(cont.day).short + ', ' + (cont.time || '');
    }
  }
  function refreshStart() {
    const hasSave = !!storeGet('autosave', null);
    el.btnContinue.hidden = !hasSave;
    if (!el.nameInput.value && settings.lastName) el.nameInput.value = settings.lastName;
    syncStartDayUI();
  }

  /* ---------- Настройки ---------- */
  function loadSettingsUI() {
    el.setSpeed.value = settings.speed;
    el.setAuto.checked = !!settings.auto;
    el.setMusic.checked = !!settings.music;
    el.setSfx.checked = !!settings.sfx;
    el.setVol.value = settings.vol;
    el.setHints.checked = !!settings.hints;
  }
  function onSettingChange() {
    settings.speed = el.setSpeed.value;
    settings.auto = el.setAuto.checked;
    settings.music = el.setMusic.checked;
    settings.sfx = el.setSfx.checked;
    settings.vol = Number(el.setVol.value);
    settings.hints = el.setHints.checked;
    storeSet('settings', settings);
    syncAudio();
    if (!settings.auto) clearAuto();
    else if (state && view && view.type === 'say' && !typing) scheduleAuto();
  }
  function toggleAuto() {
    settings.auto = !settings.auto;
    el.setAuto.checked = settings.auto;
    storeSet('settings', settings);
    if (!settings.auto) clearAuto();
    else if (state && view && view.type === 'say' && !typing) scheduleAuto();
    showToast(settings.auto ? '▶ Авто-режим включён' : '⏸ Авто-режим выключен');
  }

  /* ---------- События ---------- */
  function onKeyDown(e) {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      if (e.key === 'Escape') e.target.blur();
      return;
    }
    if (view && view.type === 'mini') return; // мини-игру нельзя закрыть с клавиатуры
    const top = topModalOpen();
    if (e.key === 'Escape') {
      if (top) {
        if (top.id === 'modalEnding' || top.id === 'modal18plus') return;
        if (top.id === 'modalConfirm') { closeModal('modalConfirm'); confirmCb = null; return; }
        closeModal(top.id);
      } else if (state && !state.ended) openModal('modalMenu');
      return;
    }
    if (top) return;
    if (!state || !el.startScreen.classList.contains('hidden')) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); advance(); return; }
    if (view && view.type === 'choice') {
      if (/^[1-5]$/.test(e.key)) {
        const btns = el.choicesBox.querySelectorAll('.choice-btn:not(.roast-choice)');
        const b = btns[Number(e.key) - 1];
        if (b) { e.preventDefault(); b.click(); }
      } else if (e.key === 'r' || e.key === 'R' || e.key === 'к' || e.key === 'К') {
        const rb = el.choicesBox.querySelector('.roast-choice');
        if (rb) { e.preventDefault(); rb.click(); }
      }
      return;
    }
    const k = e.key.toLowerCase();
    if (k === 'b' || k === 'и') { e.preventDefault(); renderNotebook(); openModal('modalNotebook'); }
    else if (k === 'l' || k === 'д') { e.preventDefault(); renderBacklog(); openModal('modalBacklog'); }
    else if (k === 'a' || k === 'ф') { e.preventDefault(); toggleAuto(); }
  }

  function bindEvents() {
    el.dialogueBox.addEventListener('click', advance);
    el.chapterOverlay.addEventListener('click', advanceChapter);
    el.btnNew.addEventListener('click', () => startNew(el.nameInput.value));
    el.btnContinue.addEventListener('click', continueGame);
    el.nameInput.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); startNew(el.nameInput.value); } });
    el.btnGalleryStart.addEventListener('click', () => openGallery(startDay));
    if (el.btnPrivacy) el.btnPrivacy.addEventListener('click', () => openModal('modalPrivacy'));
    el.btnNotebook.addEventListener('click', () => { if (view && view.type === 'mini') return; renderNotebook(); openModal('modalNotebook'); });
    el.btnBacklog.addEventListener('click', () => { if (view && view.type === 'mini') return; renderBacklog(); openModal('modalBacklog'); });
    el.btnMenu.addEventListener('click', () => { if (state && !(view && view.type === 'mini')) openModal('modalMenu'); });
    document.querySelectorAll('.day-card').forEach(card => card.addEventListener('click', () => {
      const id = card.dataset.day;
      if (!DAYS[id]) return;
      startDay = id;
      settings.lastDay = id; storeSet('settings', settings);
      syncStartDayUI();
    }));
    if (el.galleryTabs) el.galleryTabs.querySelectorAll('.gallery-tab').forEach(b => b.addEventListener('click', () => {
      if (!DAYS[b.dataset.gday]) return;
      galleryDay = b.dataset.gday;
      renderGallery();
    }));
    el.menuResume.addEventListener('click', closeAllModals);
    el.menuSave.addEventListener('click', () => openSaveModal('save'));
    el.menuLoad.addEventListener('click', () => openSaveModal('load'));
    el.menuSettings.addEventListener('click', () => { loadSettingsUI(); openModal('modalSettings'); });
    el.menuNotebook.addEventListener('click', () => { renderNotebook(); openModal('modalNotebook'); });
    el.menuBacklog.addEventListener('click', () => { renderBacklog(); openModal('modalBacklog'); });
    el.menuGallery.addEventListener('click', () => openGallery(state ? curDay().id : startDay));
    el.menuToTitle.addEventListener('click', () => {
      closeModal('modalMenu');
      confirmAction('Выйти в главное меню?', 'Смена автоматически сохраняется после каждой реплики. Ты сможешь продолжить её с этого же места кнопкой «Продолжить смену».', goTitle);
    });
    document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => closeModal(b.dataset.close)));
    document.querySelectorAll('.modal-overlay').forEach(m => m.addEventListener('mousedown', e => {
      if (e.target !== m) return;
      if (m.id === 'modalEnding' || m.id === 'modal18plus' || m.id === 'modalConfirm' || m.id === 'modalDelivery' || m.id === 'modalInventory' || m.id === 'modalFridge' || m.id === 'modalTasting') return;
      closeModal(m.id);
    }));
    el.btnRoastRandom.addEventListener('click', randomRoast);
    el.btnRoastCancel.addEventListener('click', () => closeModal('modalRoast'));
    el.btnEndAgain.addEventListener('click', () => {
      const nm = state ? state.name : (el.nameInput.value || 'Бармен');
      const day = state ? state.day : startDay;
      closeModal('modalEnding');
      startNew(nm, day);
    });
    if (el.btnEndNext) el.btnEndNext.addEventListener('click', () => {
      const nm = state ? state.name : (el.nameInput.value || 'Бармен');
      const from = state ? state.day : 'fri';
      const nextDay = nextDayOf(from);
      if (!nextDay) return;
      closeModal('modalEnding');
      startNew(nm, nextDay);
    });
    el.btnEndMenu.addEventListener('click', () => { closeModal('modalEnding'); goTitle(); });
    el.btnClear.addEventListener('click', clearMix);
    el.btnServe.addEventListener('click', serveMix);
    el.btnHint.addEventListener('click', showOrderHint);
    ['setSpeed', 'setAuto', 'setMusic', 'setSfx', 'setVol', 'setHints'].forEach(k => {
      if (!el[k]) return;
      el[k].addEventListener('change', onSettingChange);
      if (k === 'setVol') el[k].addEventListener('input', onSettingChange);
    });
    el.confirmYes.addEventListener('click', () => { closeModal('modalConfirm'); const cb = confirmCb; confirmCb = null; if (cb) cb(); });
    el.confirmNo.addEventListener('click', () => { closeModal('modalConfirm'); confirmCb = null; });
    if (el.ageYes) el.ageYes.addEventListener('click', () => answerAge(true));
    if (el.ageNo) el.ageNo.addEventListener('click', () => answerAge(false));
    if (el.ageBack) el.ageBack.addEventListener('click', () => { showAgeQuestion(); });
    if (el.btnEndShare) el.btnEndShare.addEventListener('click', shareResult);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('beforeunload', () => { if (state) saveAutosave(); });
    window.addEventListener('resize', () => { syncDlgHeight(); });
    if (window.ResizeObserver && el.dialogueWrap) new ResizeObserver(syncDlgHeight).observe(el.dialogueWrap);
    if (window.matchMedia && window.matchMedia('(hover: hover)').matches) {
      let raf = 0;
      el.stage.addEventListener('pointermove', e => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          const r = el.stage.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width - 0.5) * -16;
          const y = ((e.clientY - r.top) / r.height - 0.5) * -9;
          [el.bgA, el.bgB].forEach(b => { b.style.setProperty('--px', x.toFixed(1) + 'px'); b.style.setProperty('--py', y.toFixed(1) + 'px'); });
        });
      });
    }
  }

  function initApp() {
    buildIngredients();
    bindEvents();
    loadSettingsUI();
    if (DAYS[settings.lastDay]) startDay = settings.lastDay;
    Object.keys(BACKGROUNDS).forEach(k => { const im = new Image(); im.src = BACKGROUNDS[k].src; });
    Object.keys(CHARACTERS).forEach(k => { const av = CHARACTERS[k] && CHARACTERS[k].avatar; if (av) { const im = new Image(); im.src = av; } });
    if (el.startVersion && typeof GAME_VERSION !== 'undefined') el.startVersion.textContent = 'v' + GAME_VERSION;
    const initBg = BACKGROUNDS.counter;
    if (initBg) { el.bgA.style.backgroundImage = 'url("' + initBg.src + '")'; el.bgA.classList.add('active'); }
    el.advanceHint.classList.remove('visible');
    refreshStart();
    updateStation();
    syncDlgHeight();
    initAgeGate();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initApp);
  else initApp();

  /* Отладочный доступ (только чтение) — для автотестов и отладки сценария */
  window.__SE = {
    getState: () => state,
    getView: () => view,
    getMix: () => mxList.slice(),
    getDay: () => curDay().id,
    getMini: () => {
      if (!mini) return null;
      const base = {
        game: mini.game, mistakes: mini.mistakes, time: mini.time, total: mini.total,
        finished: mini.finished, quality: mini.quality, reason: mini.reason
      };
      if (mini.game === 'inventory') {
        return Object.assign(base, {
          items: mini.items.length, left: mini.left.slice(), entry: mini.entry,
          results: Object.assign({}, mini.results), discrepancies: mini.discrepancies
        });
      }
      if (mini.game === 'fridge') {
        return Object.assign(base, { path: mini.path, steps: mini.steps.length, step: mini.step, locked: mini.locked });
      }
      if (mini.game === 'tasting') {
        return Object.assign(base, { rounds: mini.rounds.length, round: mini.round, done: mini.roundDone, locked: mini.locked });
      }
      return Object.assign(base, {
        items: mini.items.length, left: mini.left.slice(), placed: Object.assign({}, mini.placed), selected: mini.selected
      });
    },
    solveMini: solveMiniDebug,
    abortMini
  };
})();
