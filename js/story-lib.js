/* ============================================================
   SpeakEasy — Ночная смена · мини-язык сценария
   ============================================================ */
'use strict';

window.SCRIPT = window.SCRIPT || {};

/* Реплики */
const say    = (who, text, kind) => ({ op: 'say', who, text, kind });
const narr   = (text)            => ({ op: 'say', who: 'narr', text, kind: 'narr' });
const thought= (text)            => ({ op: 'say', who: 'mc', text, kind: 'thought' });
const mc     = (text)            => ({ op: 'say', who: 'mc', text });
const phone  = (who, text)       => ({ op: 'say', who, text, kind: 'phone' });
const shout  = (who, text)       => ({ op: 'say', who, text, kind: 'shout' });

/* Сцена */
const bg     = (id)              => ({ op: 'bg', id });
const phase  = (p)               => ({ op: 'phase', p });
const music  = (m)               => ({ op: 'music', m });
const time   = (t)               => ({ op: 'time', time: t });
const back   = (id)              => ({ op: 'bg', id }); // алиас

/* Гость */
const enter  = (who)             => ({ op: 'enter', who });
const show   = (who, pos = 'center', mood = 'neutral') => ({ op: 'show', who, pos, mood });
const mood   = (m)               => ({ op: 'mood', m });
const hide   = ()                => ({ op: 'hide' });
const exit   = ()                => ({ op: 'exit' });

/* Повествование и эффекты */
const chapter = (time, title, sub = '') => ({ op: 'chapter', time, title, sub });
const fx      = (o)              => ({ op: 'fx', ...o });
const learn   = (...ids)         => ({ op: 'fx', learn: ids });
const flags   = (o)              => ({ op: 'fx', flags: o });
const toast   = (text, color)    => ({ op: 'toast', text, color });
const jump    = (to)             => ({ op: 'jump', to });
const jif     = (cond, to, elseTo) => ({ op: 'jumpIf', cond, to, elseTo: elseTo || null });
const doFn    = (fn)             => ({ op: 'do', fn });
const choice  = (options, extra = {}) => ({ op: 'choice', options, ...extra });
const wait    = (ms)             => ({ op: 'wait', ms });
const shake   = ()               => ({ op: 'shake' });
const flash   = (color = 'red')  => ({ op: 'flash', color });
const sfx     = (id)             => ({ op: 'sfx', id });
const ending  = (id)             => ({ op: 'ending', id });
const order   = (guest, recipe, perfect, ok, bad) => ({ op: 'mix', guest, recipe, perfect, ok, bad });
const mini    = (id, extra = {}) => ({ op: 'mini', id, ...extra });

/* Часто используемые проверки */
const has  = (flag) => (s) => !!s.flags[flag];
const rep  = (v) => (s) => s.rep >= v;
const cash = (v) => (s) => s.cash >= v;
const roastsOk = (v) => (s) => (s.stats.roastsOk || 0) >= v;
