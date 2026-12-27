/* ============================================================
   СМЕНА 2 · СУББОТА · ФИНАЛ · 02:30 «Закрытие»
   Отложенные последствия субботы, Дима и выбор финала
   ============================================================ */
'use strict';

Object.assign(SCRIPT, {

  sat_finale_start: [
    exit(), time('02:25'),
    chapter('02:30', 'Закрытие', 'Суббота закрывается. Пора сдавать смену.'),
    bg('lounge'), phase('dawn'), music('dawn'), hide(),
    narr('02:30. За окнами город уже начинает светлеть. Последние гости расходятся по домам: кто-то ловит такси, кто-то идёт пешком, а Снежана с подружками всё-таки находит серёжку под столом и объявляет это добрым знаком.'),
    narr('Ты выключаешь часть ламп, и SpeakEasy погружается в мягкий синий свет. На стойке — стаканы, в голове — шум, в кассе — всё, что удалось заработать за субботу.'),
    jump('sat_fin_critic_case')
  ],

  /* ---------- Отложенные последствия субботы ---------- */
  sat_fin_critic_case: [
    jif(has('critic_rave'), 'sat_fin_critic_rave', 'sat_fin_critic_other')
  ],

  sat_fin_critic_rave: [
    fx({ rep: 4 }),
    narr('Телефон гудит. На почту приходит письмо с темой «Согласование цитаты». Регина пишет: «В понедельник выйдет колонка. Заголовок: „Место, где суббота пахнет людьми, а не деньгами“. Спасибо за вечер». Ты перечитываешь письмо три раза.'),
    jump('sat_fin_snezhana')
  ],

  sat_fin_critic_other: [
    jif(has('regina_roast'), 'sat_fin_critic_roast', 'sat_fin_critic_none')
  ],

  sat_fin_critic_roast: [
    fx({ rep: -6 }),
    narr('Телефон гудит. В городском паблике уже висит пост Регины: «Как бармен из SpeakEasy послал нахуй гастрообозревателя». Тысяча комментариев, и половина из них — «ахаха, бывает», а вторая половина обещает обходить бар стороной.'),
    jump('sat_fin_snezhana')
  ],

  sat_fin_critic_none: [
    jif(has('critic_positive'), 'sat_fin_critic_positive', 'sat_fin_critic_silence')
  ],

  sat_fin_critic_positive: [
    narr('В почте — короткое письмо без подписи: «Космо был хорош. Упоминание в колонке — в понедельник. Р.». Кажется, критик всё-таки осталась довольна, пусть и не в полном восторге.'),
    jump('sat_fin_snezhana')
  ],

  sat_fin_critic_silence: [
    narr('Женщина с блокнотом так и не дала о себе знать. Может, напишет. А может, блокнот отправится в мусорку вместе с заметками. Ты не знаешь.'),
    jump('sat_fin_snezhana')
  ],

  sat_fin_snezhana: [
    jif(has('snezhanaRoasted'), 'sat_fin_snezhana_video', 'sat_fin_roasts')
  ],

  sat_fin_snezhana_video: [
    jif(has('kirill_roast'), 'sat_fin_snezhana_bad', 'sat_fin_snezhana_meh')
  ],

  sat_fin_snezhana_bad: [
    fx({ rep: -5 }),
    narr('В соцсетях разлетается видео: «Бармен из SpeakEasy послал нахуй невесту и её жениха». Кирилл, судя по всему, всё-таки написал жалобу. Комментарии недобрые.'),
    jump('sat_fin_roasts')
  ],

  sat_fin_snezhana_meh: [
    fx({ rep: -3 }),
    narr('В соцсетях всё-таки всплывает видео с девичника: «Бармен послал невесту нахуй». Снежана в кадре плачет, подружки комментируют. Кирилл, кажется, всё уладил, но осадочек остался.'),
    jump('sat_fin_roasts')
  ],

  sat_fin_roasts: [
    jif(s => (s.stats.roastsOk || 0) >= 3, 'sat_fin_roast_buzz', 'sat_finale_dima')
  ],

  sat_fin_roast_buzz: [
    fx({ rep: 2 }),
    narr('В городском анонимном паблике уже висит подборка: «Лучшие фразы бармена из SpeakEasy за субботу». Тысячи лайков, сотни репостов и как минимум трое, кто собирается прийти в воскресенье «посмотреть на того самого».'),
    jump('sat_finale_dima')
  ],

  /* ---------- Дима ---------- */
  sat_finale_dima: [
    sfx('door'),
    narr('Дверь открывается. На пороге — Дима: в идеально свежей рубашке, будто и не было рабочего дня. Как всегда в одном стакане кофе, в другом — телефон.'),
    enter('dima'), show('dima', 'center', 'neutral'),
    say('dima', 'Ну что, бро. Три часа ночи. Сдавай смену.'),
    mc('Касса, репутация, нервы — всё как ты просил. Ну, почти.'),
    say('dima', 'Сейчас посмотрим...'),
    jif(has('critic_rave'), 'sat_dima_critic_rave', 'sat_dima_critic_other')
  ],

  sat_dima_critic_rave: [
    say('dima', 'Мне уже позвонила Регина. Между нами: она мне никогда раньше не звонила. Говорит, что ты «вернул ей веру в профессию». Ты понимаешь, что это значит? У нас очередь будет до конца месяца. Может, до конца года.'),
    jump('sat_dima_sage')
  ],

  sat_dima_critic_other: [
    jif(has('regina_roast'), 'sat_dima_critic_bad', 'sat_dima_critic_neutral')
  ],

  sat_dima_critic_bad: [
    say('dima', 'Мне звонили из журнала. Регина. Гастрообозреватель, между прочим, с миллионной аудиторией. Ты послал её нахуй. Ты понимаешь, что ты натворил, дружище?'),
    mc('Она сама напрашивалась...'),
    say('dima', 'Она писала статью о баре, а не просила её посылать. Ладно. Дослушаем остальное.'),
    jump('sat_dima_sage')
  ],

  sat_dima_critic_neutral: [
    say('dima', 'Критик ушла, ничего мне не написав. Может, статья выйдет, может, нет. Не люблю неизвестность, но что есть — то есть.'),
    jump('sat_dima_sage')
  ],

  sat_dima_sage: [
    jif(has('sage_sat_impressed'), 'sat_dima_sage_yes', 'sat_dima_kirill')
  ],

  sat_dima_sage_yes: [
    say('dima', 'А это что за записка на визитке?.. «Теперь я спокоен за профессию». Подожди. Это же Маэстро! Он был здесь сегодня? Опять?! Да он в прошлом году в трёх местах был, и то по приглашению. А к тебе два дня подряд.'),
    jump('sat_dima_kirill')
  ],

  sat_dima_kirill: [
    jif(has('alla_hurt'), 'sat_dima_alla_bad', 'sat_dima_delivery')
  ],

  sat_dima_alla_bad: [
    say('dima', 'Только вот что. Мне звонили из школы, где работает учительница Алла. Говорят, она пришла домой в слезах и сказала, что больше никогда не пойдёт в бары. Что ты ей такого сказал? Не отвечай. Я не хочу знать. Так нельзя, дружище.'),
    jump('sat_dima_delivery')
  ],

  sat_dima_delivery: [
    jif(s => s.flags.deliveryResult === 'bad', 'sat_dima_delivery_bad', 'sat_dima_end')
  ],

  sat_dima_delivery_bad: [
    say('dima', 'И приёмка. Гоша сказал, что ты половину кузова оставил ему на совесть. Он, конечно, не в восторге. Придётся в понедельник разбираться, что где лежит.'),
    jump('sat_dima_end')
  ],

  sat_dima_end: [
    say('dima', 'Ладно. Давай сюда цифры — и посмотрим, что ты за бармен.'),
    jump('sat_finale_calc')
  ],

  /* ---------- Выбор финала ---------- */
  sat_finale_calc: [
    jif(s => s.rep <= 0, 'sat_end_fired'),
    jif(s => s.nerves <= 0, 'sat_end_breakdown'),
    jif(s => s.flags.critic_rave && s.flags.sage_sat_impressed && s.cash >= DAYS.sat.cashGoal && s.rep >= DAYS.sat.repGoal && s.stats.served >= 10, 'sat_end_legend'),
    jif(s => (s.stats.roastsOk || 0) >= 3 && s.rep >= 30, 'sat_end_roasthero'),
    jump('sat_end_neutral')
  ],

  sat_end_legend: [ ending('sat_legend') ],
  sat_end_roasthero: [ ending('sat_roasthero') ],
  sat_end_neutral: [ ending('sat_neutral') ],
  sat_end_fired: [ ending('sat_fired') ],
  sat_end_breakdown: [ ending('sat_breakdown') ]

});
