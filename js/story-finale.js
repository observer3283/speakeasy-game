/* ============================================================
   ФИНАЛ · 02:30 · «Закрытие»
   Итоги ночи, Дима и выбор финала
   ============================================================ */
'use strict';

Object.assign(SCRIPT, {

  finale_start: [
    exit(), time('02:25'),
    chapter('02:30', 'Закрытие', 'Три часа ночи. Пора сдавать смену.'),
    bg('lounge'), phase('dawn'), music('dawn'), hide(),
    narr('02:30. За окнами город уже начинает просыпаться. Последние гости расходятся по домам: кто-то ловит такси, кто-то идёт пешком, кто-то ещё пытается допить свой коктейль, но и он уже сдался.'),
    narr('Ты выключаешь часть ламп, и зал погружается в мягкий синий свет. Оставшийся свет моргает, будто тоже устали за ночь. На стойке — стаканы, в голове — шум, в кассе - заработанные деньги за смену.'),
    jump('finale_bonus_liza')
  ],

  /* ---------- Отложенные последствия ночи ---------- */
  finale_bonus_liza: [
    jif(has('lizaVendetta'), 'fin_liza_case', 'fin_no_liza')
  ],
  fin_liza_case: [
    jif(has('vikaPosts'), 'fin_liza_countered', 'fin_liza_damage')
  ],
  fin_liza_countered: [
    fx({ rep: 3 }),
    narr('Телефон гудит: фотографии Вики с вечера разлетелись по соцсетям и собрали в разы больше просмотров, чем гневный сторис Лизы. В комментариях — «вернёмся в этот бар» и «блогерша, не позорься».'),
    jump('fin_max_case')
  ],
  fin_liza_damage: [
    fx({ rep: -4 }),
    narr('Телефон гудит: сторис Лизы «Бармен послал меня нахуй» разошёлся по пабликам. Половина комментариев — «ахаха, наконец-то кто-то это сделал», но вторая половина обещает обходить SpeakEasy стороной.'),
    jump('fin_max_case')
  ],
  fin_no_liza: [
    jif(has('lizaPositive'), 'fin_liza_positive', 'fin_max_case')
  ],
  fin_liza_positive: [
    fx({ rep: 2 }),
    narr('В ленте мелькает сторис Лизы: «Джин-тоник в SpeakEasy — топ, бармен — душка». Двенадцать тысяч подписчиков — не шутка, даже если половина из них боты.'),
    jump('fin_max_case')
  ],
  fin_max_case: [
    jif(has('vikaPosts'), 'fin_vika_bonus', 'fin_roast_case')
  ],
  fin_vika_bonus: [
    fx({ rep: 2 }),
    narr('Фотографии Вики уже разошлись по городским пабликам: тёплый свет, синий неон, твоя стойка и подпись «место, в которое хочется вернуться». Бар выглядит именно так, как и должен.'),
    jump('fin_roast_case')
  ],
  fin_roast_case: [
    jif(s => (s.stats.roastsOk || 0) >= 3, 'fin_roast_buzz', 'finale_dima')
  ],
  fin_roast_buzz: [
    fx({ rep: 2 }),
    narr('В городском анонимном паблике уже висит пост: «В SpeakEasy новый бармен, который посылает мажоров нахуй». Тысяча лайков, сотня комментариев и как минимум трое, кто собирается прийти «посмотреть на эту легенду».'),
    jump('finale_dima')
  ],

  /* ---------- Дима ---------- */
  finale_dima: [
    sfx('door'),
    narr('Дверь открывается. На пороге — Дима: черноволосый мужчина, с ровной бородой, идеальная укладка. В одном стакане кофе, в другом — телефон, по которому он кому-то говорит «позже перезвоню».'),
    enter('dima'), show('dima', 'center', 'neutral'),
    say('dima', 'Ну что, бро. Три часа ночи. Сдавай смену.'),
    mc('Касса, репутация, нервы — всё как ты просила. Ну, почти.'),
    say('dima', 'Сейчас посмотрим...'),
    jif(has('vladRoasted'), 'fin_dima_vlad_roast', 'fin_dima_vlad_other')
  ],

  fin_dima_vlad_roast: [
    say('dima', 'Геннадий Петрович мне уже звонил. Орал так, что я чуть подоглох. С одной стороны — ты защитил бар. С другой — аренда теперь может подорожать. Я пока не решил, аплодировать тебе или вычитать из зарплаты.'),
    jump('fin_dima_liza')
  ],
  fin_dima_vlad_other: [
    jif(has('vladRefused'), 'fin_dima_vlad_refused', 'fin_dima_vlad_fine')
  ],
  fin_dima_vlad_refused: [
    say('dima', 'Сын арендодателя, говорят, ушёл от тебя красный как рак. Геннадий Петрович таких вещей не прощает, так что готовься, но разговор с ним я беру на себя.'),
    jump('fin_dima_liza')
  ],
  fin_dima_vlad_fine: [
    say('dima', 'Сын арендодателя, кажется, остался жив и даже не жаловался. Уже что-то.'),
    jump('fin_dima_liza')
  ],
  fin_dima_liza: [
    jif(has('lizaVendetta'), 'fin_dima_liza_yes', 'fin_dima_sage')
  ],
  fin_dima_liza_yes: [
    jif(has('vikaPosts'), 'fin_dima_liza_ok', 'fin_dima_liza_bad')
  ],
  fin_dima_liza_ok: [
    say('dima', 'Эта твоя блогерша с кольцевой лампой весь интернет переполошила. Но фотографии Вики всё перекрыли — народ за тебя. Красиво разыграно, дружище.'),
    jump('fin_dima_sage')
  ],
  fin_dima_liza_bad: [
    say('dima', 'И эта блогерша... Лиза, кажется? Её сторис посмотрели все, кому не лень. «Бармен послал нахуй» — звучит как заголовок. Ладно, разберёмся.'),
    jump('fin_dima_sage')
  ],
  fin_dima_sage: [
    jif(has('sage_impressed'), 'fin_dima_sage_yes', 'fin_dima_lena')
  ],
  fin_dima_sage_yes: [
    say('dima', 'А это что за визитка на стойке?.. Так, подожди. Это же... Ох ты ж. Ты хоть понимаешь, кто это был? Это же Маэстро. Легенда. Он уже лет десять не заходит в бары просто так.'),
    jump('fin_dima_lena')
  ],
  fin_dima_lena: [
    jif(has('lena_hurt'), 'fin_dima_lena_bad', 'fin_dima_end')
  ],
  fin_dima_lena_bad: [
    say('dima', 'Только одно мне не нравится. Врача после суток ты чем-то обидел. Мне потом звонили из её клиники, между прочим. Нет, не спрашивай, откуда у них мой номер. Так нельзя, дружище.'),
    jump('fin_dima_end')
  ],
  fin_dima_end: [
    say('dima', 'Ладно. Давай сюда цифры — и посмотрим, что ты за бармен.'),
    jump('finale_calc')
  ],

  /* ---------- Выбор финала ---------- */
  finale_calc: [
    jif(s => s.rep <= 0, 'end_fired'),
    jif(s => s.nerves <= 0, 'end_breakdown'),
    jif(s => s.flags.sage_impressed && s.cash >= CASH_GOAL && s.rep >= REP_GOAL && s.stats.served >= 9, 'end_legend'),
    jif(s => (s.stats.roastsOk || 0) >= 3 && s.rep >= 30, 'end_roasthero'),
    jump('end_neutral')
  ],

  end_legend: [ ending('legend') ],
  end_roasthero: [ ending('roasthero') ],
  end_neutral: [ ending('neutral') ],
  end_fired: [ ending('fired') ],
  end_breakdown: [ ending('breakdown') ]

});
