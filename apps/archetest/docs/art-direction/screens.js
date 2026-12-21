// Данные Анны и Марка вымышлены. Порядок осей соответствует характеру и гексаграмме Архетеста.
const axes = [
  ['PAR', 'Бдительность', 46, 68, 'Насколько вы насторожены в общении и замечаете возможный подтекст.'],
  [
    'SZD',
    'Самодостаточность',
    82,
    39,
    'Насколько вам привычно опираться на себя и восстанавливать силы в одиночестве.',
  ],
  ['SZT', 'Необычные связи', 54, 41, 'Склонность замечать неожиданные связи, образы и совпадения.'],
  ['ANT', 'Отношение к риску', 27, 31, 'Готовность рисковать и учитывать последствия своих действий для других.'],
  ['BOR', 'Сила переживаний', 62, 75, 'Как ярко могут ощущаться перемены настроения и вероятность отвержения.'],
  ['HIS', 'Выразительность', 32, 78, 'Насколько естественно показывать чувства и искать эмоциональный отклик.'],
  ['NAR', 'Признание', 46, 57, 'Как много для вас значит, что другие замечают и ценят ваши достижения.'],
  ['AVD', 'Чувствительность к оценке', 67, 35, 'Насколько желание избежать критики может мешать первому шагу.'],
  ['DEP', 'Опора на близких', 35, 72, 'Насколько вам важно получить поддержку при принятии решения.'],
  ['OBC', 'Добросовестность', 74, 64, 'Внимание к деталям, срокам и договорённостям.'],
]
const triads = [
  ['HUM', 'Гуманизм', 84, 76, 'Внимание к чувствам и достоинству других людей.'],
  [
    'MAC',
    'Макиавеллизм',
    28,
    46,
    'Склонность продумывать реакции других людей и использовать влияние для своих целей.',
  ],
  ['FAI', 'Вера в людей', 49, 69, 'Склонность доверять людям и ожидать от них добрых намерений.'],
  ['ANT', 'Психопатия', 27, 31, 'Отношение к социальным правилам, риску и последствиям своих поступков для других.'],
  [
    'KAN',
    'Кантианство',
    73,
    86,
    'Готовность уважать чужой выбор и придерживаться принципов, даже когда это требует усилий.',
  ],
  ['NAR', 'Нарциссизм', 46, 57, 'Значимость признания, восхищения и ощущения собственной исключительности.'],
  ['SAD', 'Садизм', 12, 18, 'Отношение к чужому дискомфорту, в том числе в шутках и соперничестве.'],
  ['MAS', 'Мазохизм', 54, 39, 'Готовность терпеть неудобства и откладывать свои потребности ради других.'],
]
const stories = [
  {
    title: 'После ссоры',
    headline: ['Мне нужно время', 'Как прервать молчание?'],
    thought: ['Я уже знаю, что хочу сказать. Трудно начать.', 'Я даю ей время. Вдруг сейчас только помешаю?'],
    lead: [
      'Возможно, вам проще сначала обдумать разговор в тишине. Пока вы подбираете слова, близкий человек может решить, что вы отдаляетесь.',
      'Анна может ждать приглашения к разговору, а Марк — бояться нарушить её тишину. Так оба хотят помириться и оба продолжают ждать.',
    ],
    good: [
      'Пауза помогает подобрать слова и заметить, что вас задело.',
      'Анна умеет брать время на размышление. Марк может помочь начать разговор, когда слова уже нашлись.',
    ],
    risk: [
      'Чем дольше длится тишина, тем труднее бывает заговорить первой.',
      'Без общей договорённости тишина может казаться одному заботой, а другому — безразличием.',
    ],
    step: [
      'Назовите время, когда выйдете на связь. Если сказать трудно, отправьте короткое сообщение.',
      'Оставьте Анне время. В условленный час мягко предложите начать, даже если вы оба ещё не во всём разобрались.',
    ],
    say: [
      'Я хочу поговорить. Мне нужна пауза. Я сама напишу тебе сегодня в восемь.',
      'Я рядом. Я всё ещё тебя люблю. Можем поговорить, когда тебе будет комфортно.',
    ],
    later: 'В восемь достаточно дать о себе знать. Если сил на разговор пока нет, предложите другое время.',
    axis: 1,
  },
  {
    title: 'Время наедине',
    headline: ['Восстановить силы', 'Рядом в своём ритме'],
    thought: [
      'Хочу побыть одна, а потом рассказать, как прошёл день.',
      'Я скучаю. Хорошо бы знать, когда мы увидимся.',
    ],
    lead: [
      'Возможно, вам легче восстановиться в одиночестве. Скажите заранее, когда будете рады компании.',
      'Анне может хотеться тишины, а Марку — времени вместе. Обозначьте, когда заканчивается пауза и начинается общий вечер.',
    ],
    good: [
      'В тишине можно отдохнуть и понять, чего хочется сейчас.',
      'Вы можете чередовать тишину и живой разговор, сохраняя близость.',
    ],
    risk: [
      'Отказ от встречи без пояснения может задеть близкого.',
      'Предложение побыть порознь можно принять за потерю интереса.',
    ],
    step: [
      'Скажите, как вы хотели бы отдохнуть, и предложите конкретный совместный план.',
      'Уточните, подойдёт ли тихое соседство, и дайте возможность выбрать.',
    ],
    say: [
      'Я на полчаса останусь одна. Потом давай вместе поужинаем?',
      'Я почитаю рядом, если хочешь. Или лучше встретимся за ужином?',
    ],
    later: 'Договоритесь, кто предложит перейти от своих дел к общим.',
    axis: 8,
  },
  {
    title: 'Обратная связь',
    headline: ['Сначала дослушать', 'Как сказать о важном?'],
    thought: ['Мне легче услышать замечание наедине.', 'Хочу сказать сразу, пока хорошо помню детали.'],
    lead: [
      'Если критика долго не выходит из головы, попросите назвать конкретный эпизод. Так будет легче понять, что можно изменить.',
      'Анна может услышать оценку себя целиком там, где Марк хотел обсудить один поступок. Начните с того, что произошло.',
    ],
    good: [
      'Вы замечаете нюансы и можете обдумать обратную связь.',
      'Открытость Марка и внимание Анны к деталям могут помочь найти выход.',
    ],
    risk: [
      'Из опасения услышать критику можно откладывать важный вопрос.',
      'Резкое начало может закрыть разговор до того, как прозвучит просьба.',
    ],
    step: [
      'Уточните, что именно задело собеседника.',
      'Спросите, удобно ли говорить сейчас. Опишите событие и желаемое изменение.',
    ],
    say: [
      'Я хочу тебя понять. Можешь привести один пример?',
      'Можем обсудить вчерашний ужин? Мне хотелось договорить.',
    ],
    later: 'Выберите одно изменение, которое можно заметить уже в следующем разговоре.',
    axis: 7,
  },
]
const symbols = {
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  down: 'M12 3v17m-6-6 6 6 6-6',
  plus: 'M12 4v16M4 12h16',
  close: 'm6 6 12 12M6 18 18 6',
  chart: 'M12 2 22 9 18 21H6L2 9Z M12 6 19 10 15 17H9L5 10Z',
  sun: 'M12 1v4m0 14v4M1 12h4m14 0h4M4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  copy: 'M8 8h12v13H8zM4 16V3h11',
  check: 'm4 12 5 5L20 6',
  people: 'M12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M1 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8m1 2q5 0 6 7',
  chat: 'M21 11a9 8 0 0 1-10 8l-7 2 1-5A9 8 0 1 1 21 11ZM8 11h.2m3.8 0h.2m3.8 0h.2',
  moon: 'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z',
  heart: 'M12 21 3 12C-3 4 8 0 12 7 16 0 27 4 21 12Z',
}
const ico = (k) =>
  `<svg class="ico" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${
    symbols[k]
  }"/></svg>`
const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
function plot(series, pair, isTriad, active, night) {
  const list = series.slice(0, isTriad ? 6 : 10)
  const len = list.length
  const pos = (i, r) =>
    [Math.sin(i * 2 * Math.PI / len) * r, -Math.cos(i * 2 * Math.PI / len) * r].map((x) => x.toFixed(2))
  const pts = (ids, key) => ids.map((i) => pos(i, 170 * list[i][key] / 100)).join(' ')
  const ids = list.map((_, i) => i)
  const groups = isTriad ? [[0, 2, 4], [1, 3, 5]] : [ids]
  const line = (i, r, end) =>
    `<line x1="${pos(i, r)[0]}" y1="${pos(i, r)[1]}" x2="${pos(i, end)[0]}" y2="${pos(i, end)[1]}"/>`
  return `<svg viewBox="-226 -220 452 440" class="plot" role="img" aria-label="${
    isTriad ? 'Триады' : 'Радар характера'
  } · ${pair ? 'Анна и Марк' : 'Анна'}. Все значения приведены в списке.">
 <defs><radialGradient id="halo"><stop offset="0%" stop-color="var(--a)" stop-opacity=".01"/><stop offset="100%" stop-color="var(--a)" stop-opacity=".27"/></radialGradient></defs>
 <g fill="none" stroke="currentColor" opacity=".21">${
    seq(5, (j) =>
      night ? `<circle r="${34 * (j + 1)}"/>` : `<polygon points="${
        ids.map((i) => pos(i, 34 * (j + 1))).join(' ')
      }"/>`)
  }
 ${seq(len, (i) => line(i, 0, 181))}</g>
 ${
    night
      ? `<circle r="181" fill="none" stroke="currentColor" opacity=".45" stroke-dasharray="1 6"/><circle r="176" fill="none" stroke="currentColor" opacity=".5" stroke-width="6" stroke-dasharray="1 16.28"/>`
      : ''
  }
 ${active < len ? `<g stroke="var(--a)" opacity=".85" stroke-dasharray="3 4">${line(active, 0, 182)}</g>` : ''}
 ${
    seq(pair ? 2 : 1, (j) =>
      `<g class="series user${j}">${
        groups.map((group) =>
          `<polygon class="shape" stroke-width="2.5" stroke-linejoin="round" stroke="currentColor" stroke-dasharray="${
            j ? '7 4' : 'none'
          }" fill="${j ? 'currentColor' : 'url(#halo)'}" fill-opacity="${j ? '.13' : '1'}" points="${
            pts(group, 2 + j)
          }"/>`
        ).join('')
      }
 ${
        seq(len, (i) =>
          `<g transform="translate(${pos(i, 170 * list[i][2 + j] / 100)})">${
            i === active ? '<circle r="13" fill="currentColor" opacity=".23"/>' : ''
          }${j ? '<path d="M-5 0 0-5 5 0 0 5Z" fill="currentColor"/>' : '<circle r="4.6" fill="currentColor"/>'}</g>`)
      }</g>`)
  }
 ${
    seq(len, (i) =>
      `<text data-point="${list[i][0]}" text-anchor="middle" dominant-baseline="central" x="${pos(i, 204)[0]}" y="${
        pos(i, 201)[1]
      }" fill="${active === i ? 'var(--a)' : 'currentColor'}" font-size="17" font-weight="${
        active === i ? 800 : 550
      }">${list[i][0]}</text>`)
  }
 </svg>`
}

// Формы на плакате и персонажи служат иллюстрациями. Данные рисует только plot.
function printMark(pair) {
  const wave = (x, y, c, flip) =>
    `<g transform="translate(${x} ${y}) scale(${flip} 1)" fill="none" stroke="${c}" stroke-width="6">${
      seq(16, (i) => `<ellipse transform="rotate(${(i - 8) * 6})" cy="-31" rx="${38 + i * 2}" ry="104"/>`)
    }</g>`
  return `<svg class="op" viewBox="0 0 500 280" aria-hidden="true"><g transform="rotate(-12 250 140)">${
    wave(pair ? 152 : 241, 175, '#1539fd', 1)
  }${pair ? wave(343, 143, '#ff5729', -1) : ''}</g></svg>`
}
function friend(which) {
  const gold = which === 1
  return `<svg aria-hidden="true" class="friend f${which}" viewBox="0 0 200 186" fill="none" stroke-linecap="round">
 <ellipse cx="96" cy="174" rx="62" ry="7" fill="#2a1941" opacity=".09"/>
 <g stroke="#301d37" stroke-width="6"><path d="M78 130q8 15-3 38h-15M117 130q-5 18 8 38h15"/></g>
 <g transform="${gold ? 'translate(200 0) scale(-1 1)' : ''}">
 <path d="M65 88Q9 83 17 125m110-35q53 22 54-34m0 0-6-7m6 7 5-9m-5 9 9-2" stroke="#301d37" stroke-width="4"/>
 <g transform="rotate(${gold ? 10 : -9} 94 88)">
 ${
    gold
      ? `<path d="M39 132Q18 113 40 87L73 30Q96-7 119 27L162 92Q187 145 122 146L78 147Q53 146 39 132Z" fill="#ffb642"/>`
      : `<path d="M70 34C45 8 13 34 33 66C2 70 13 112 38 111C26 142 59 156 80 137C93 167 132 154 129 128C167 145 183 104 161 86C191 59 162 24 134 38C126 4 79 1 70 34" fill="#8b6cec"/>`
  }
 <g fill="#fffdf7"><ellipse cx="92" cy="71" rx="17" ry="23"/><ellipse cx="126" cy="67" rx="16" ry="22"/></g>
 <g fill="#2a1933"><ellipse cx="99" cy="72" rx="7" ry="11"/><ellipse cx="133" cy="68" rx="7" ry="11"/></g>
 <path stroke="#2a1933" stroke-width="4" d="M96 102q18 17 32-3"/>
 <g fill="#fa705c" opacity=".7"><ellipse cx="69" cy="94" rx="10" ry="6"/><ellipse cx="147" cy="91" rx="8" ry="5"/></g>
 </g></g></svg>`
}
window.mountScreen = function mountScreen(doc, n, pair, navigate) {
  const body = doc.body
  const get = (sel) => doc.querySelector(sel)
  const names = pair ? ['Анна', 'Марк'] : ['Анна']
  const title = pair ? 'Анна и Марк' : 'Профиль Анны'
  const caption = pair ? 'Совместимость · Отношения' : 'Результаты теста'
  const to = (id, text, cls = '') => `<button data-to="${id}" class="${cls}">${text}</button>`
  const go = to('reading', (pair ? 'Как понять друг друга' : 'Читать разбор') + ico('down'), 'go')
  const linkChart = to('graphs', ico('chart') + 'Графики', 'toPlot')
  const mark = [
    `<svg viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.6">${
      seq(6, (i) => `<ellipse rx="7" ry="17" cx="22" cy="21" transform="rotate(${i * 30} 22 22)"/>`)
    }</svg>`,
    `<svg viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.55">${
      seq(3, (i) => `<ellipse rx="10" ry="21" cx="22" cy="22" transform="rotate(${i * 60} 22 22)"/>`)
    }<circle cx="22" cy="22" r="3.5" fill="currentColor"/></svg>`,
    '<svg viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="22" cy="22" r="20"/><path d="M5 28 17 15l7 9 5-6 11 12M9 33h25"/><circle cx="26" cy="11" r="2.5" fill="currentColor"/></svg>',
    '<svg viewBox="0 0 44 44" fill="currentColor"><path d="M0 42 14 2h10L10 42zm16 0L30 2l14 40H33l-4-14-3 14Z"/></svg>',
    '<svg viewBox="0 0 44 44" fill="currentColor"><circle cx="14" cy="18" r="13"/><circle cx="30" cy="18" r="13"/><circle cx="22" cy="29" r="13"/><path stroke="white" stroke-width="3" stroke-linecap="round" d="M15 15v5m13-5v5m-12 6q5 6 11 0" fill="none"/></svg>',
    `<svg viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
    <circle cx="22" cy="22" r="17"/><ellipse cx="22" cy="22" rx="8" ry="22" transform="rotate(45 22 22)"/>
    <path fill="currentColor" stroke="none" d="M22 7Q23 21 35 22Q23 23 22 37Q21 23 9 22Q21 21 22 7"/><circle cx="35" cy="11" r="2" fill="currentColor"/></svg>`,
  ][n - 1]
  const header = `<header class="wrap"><div class="brand">${mark}Архетест</div><nav>${
    ['Результаты', 'Совместимость'].map((s, i) =>
      `<button data-page="${i}" aria-pressed="${i === +pair}">${s}</button>`
    ).join('')
  }</nav><div class="identity">${linkChart}<div class="avatar" title="Анна">А</div></div></header>`
  const sceneNav = () =>
    `<div class="switch scenes" role="group" aria-label="Жизненные ситуации">${
      stories.map((o, i) =>
        `<button data-scene="${i}" aria-pressed="${i === 0}">${
          n === 5 ? ico(['chat', 'moon', 'heart'][i]) : ''
        }${o.title}</button>`
      ).join('')
    }</div>`
  const legend = `<div class="legend">${
    names.map((nm, j) => `<span class="user${j}"><i></i>${nm}</span>`).join('')
  }</div>`
  const charts = `<section id="graphs" class="wrap" tabindex="-1">
 <div class="sectionTitle"><div><div class="eyebrow">${n === 2 ? caption : 'По ответам на тест'}</div><${
    n === 2 ? 'h1' : 'h2'
  }>${n === 2 ? title : pair ? 'Профили рядом' : 'Карта характера'}</${n === 2 ? 'h1' : 'h2'}></div>
 <div class="switch"><button data-chart="0" aria-pressed="true">${
    ico('chart')
  }Радар</button><button data-chart="1" aria-pressed="false">Триады</button></div></div>
 <div class="plotlayout">
 <div class="drawing"><div class="drawingTitle">${legend}<span class="scaleUnit">Шкала 0–100%</span></div><div class="diagram"></div></div>
 ${
    n === 6
      ? '<details class="readings"><summary class="readingsTitle"></summary><div class="list"></div></details>'
      : '<div class="readings"><div class="readingsTitle">Шкалы характера</div><div class="list"></div></div>'
  }
 <div class="interpret"><div class="interpretText" aria-live="polite"></div>${
    n === 2 ? go : n === 6 ? '' : to('reading', 'К ситуации ' + ico('arrow'), 'textlink')
  }</div>
 </div>
 <div class="help">Проценты показывают баллы по отдельным шкалам. ${
    pair ? 'У пары нет общего процента совместимости.' : 'Это пример самоотчёта. Он не устанавливает диагноз.'
  } <span class="triadInfo"></span></div>
 </section>`
  const reading = `<section id="reading" class="wrap" tabindex="-1">${
    n === 5
      ? ''
      : `<div class="sectionTitle"><div><div class="eyebrow">${
        n === 3 ? 'Глава II · Разбор ситуации' : 'Разбор ситуации'
      }</div><h2>${pair ? 'Как нам вместе' : 'Как это бывает'}</h2></div>${sceneNav()}</div>`
  }<div class="story"></div></section>`
  const footer = `<footer class="wrap"><span>Архетест &nbsp; · &nbsp; Вымышленный пример</span>${
    to('start', 'Наверх ↑')
  }</footer>`
  const entry = stories[0]
  const editorial = `<div class="wrap cover"><div class="copy"><div class="eyebrow"><b></b>${caption}</div>
 <h1>${pair ? 'Понять <em>друг друга</em>' : 'Искусство <em>быть собой</em>'}</h1>
 <div class="byline">${pair ? 'Анна и Марк' : 'Анна'} <span>✳</span> ${
    pair ? 'Два взгляда на близость' : 'Психологический портрет'
  }</div>
 <p>${entry.lead[+pair]}</p><div class="actions">${go}${linkChart}</div></div>
 <figure><img src="${pair ? 'together.webp' : '../../public/reflection.webp'}" alt="" /></figure></div>
 <div class="strip wrap">${
    (pair
      ? [['Общее', 'Внимание к чувствам'], ['Различие', 'Потребность в тишине'], ['Попробуйте', 'Назначить время']]
      : [['Сильная сторона', 'Самостоятельность'], ['Уязвимое место', 'Страх оценки'], [
        'Попробуйте',
        'Обозначить паузу',
      ]]).map(([l, t], j) =>
        to(
          j === 0 ? (pair ? 'hum' : 'szd') : 'reading',
          `<div><small>${l}</small><strong>${t}</strong></div>${ico('arrow')}`,
        )
      ).join('')
  }</div>`
  const cinematic = `<div class="vista"><div class="chapter"><div class="eyebrow">${caption} &nbsp; / &nbsp; ${
    pair ? 'Анна и Марк' : 'Анна'
  }</div><h1>${pair ? 'Два берега тишины' : 'Наедине с собой'}</h1></div>
 <div class="horizon">${to('reading', ico('down') + 'Читать дальше')}</div></div>
 <div class="prose wrap"><div class="eyebrow">Глава I &nbsp; · &nbsp; После ссоры</div><p>${
    entry.lead[+pair]
  }</p>${linkChart}</div>`
  const block = `<div class="wrap printIntro"><div class="poster">
 <div class="eyebrow">${caption}</div><h1>${pair ? 'Анна<br>и Марк' : 'Профиль<br>Анны'}<span>.</span></h1>${
    printMark(pair)
  }
 <div class="posterBar"><span>${pair ? 'A × M' : 'А / 01'}</span> ${to('reading', 'Разбор ' + ico('arrow'))}</div></div>
 <div class="datagrid"><div class="eyebrow">${
    pair ? 'Сравнение шкал' : 'Черты характера'
  } ${legend}</div><div class="barRows"></div>${to('graphs', 'Радар и триады ' + ico('down'), 'flatlink')}</div>
 <div class="brief"><span>${pair ? 'Разный ритм' : 'Своя пауза'}</span><p>${entry.lead[+pair]}</p></div></div>`
  const dialog = `<div class="wrap lobby"><div class="eyebrow">${caption}</div><h1>${
    pair ? 'Анна и Марк' : 'Анна, узнаёте себя?'
  }</h1>${sceneNav()}<div class="conversation"></div></div>`
  const horizon = `<div class="sky"><div class="wrap">
    <div class="eyebrow">${caption}</div>
    <h1>${pair ? 'Анна <em>и Марк</em>' : 'Профиль <em>Анны</em>'}</h1>
    <p></p>
    <div class="actions">${to('reading', 'Читать историю' + ico('down'), 'go')}${
    to('words', ico('chat') + 'Что сказать?', 'sayLink')
  }</div>
  </div></div>
  <section id="reading" class="wrap chronicle" tabindex="-1">
    <div class="storyPane"><div class="eyebrow">Глава I &nbsp; / &nbsp; ${pair ? 'Два взгляда' : 'Ваши реакции'}</div>
      ${sceneNav()}<div class="story" aria-live="polite"></div>
    </div>${charts}
  </section>
  <section id="words" tabindex="-1"><div class="wrap"><div class="eyebrow">Глава II &nbsp; / &nbsp; Практика</div>
    <h2>${pair ? 'Шаг навстречу' : 'С чего начать разговор'}</h2><div class="letters"></div>
  </div></section>`
  const book = [
    editorial + reading + charts,
    charts + reading,
    cinematic + reading + charts,
    block + reading + charts,
    dialog + reading + charts,
    horizon,
  ]
  body.innerHTML = `<div id="start"></div>${header}<main>${book[n - 1]}</main>${footer}`
  let tri = false, selected = 1, scene = 0
  const show = (id) => {
    const node = get('#' + id)
    node.focus({ preventScroll: true })
    node.scrollIntoView({
      block: 'start',
      behavior: doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
  const bars = (rows, poster = false) =>
    rows.map((r) => {
      const [code, label, x, y] = r
      return `<button class="${poster ? 'barItem' : 'measure'}" data-axis="${code}" aria-pressed="${
        r === (tri ? triads : axes)[selected]
      }"><span class="axisName"><small>${code}</small> ${label}</span><span class="track">${
        names.map((_, j) => `<i class="user${j}" style="width:${j ? y : x}%"></i>`).join('')
      }</span><span class="num user0">${x}%</span>${pair ? `<span class="num user1">${y}%</span>` : ''}</button>`
    }).join('')
  function draw() {
    const data = tri ? triads : axes
    const [code, label, x, y, description] = data[selected]
    const sorted = [...data].sort((a, b) => b[2] - a[2])
    if (!get('.measure') || get('.list').dataset.mode !== String(tri)) {
      get('.list').innerHTML = bars(sorted)
      get('.list').dataset.mode = String(tri)
    }
    get('.readingsTitle').textContent = tri ? 'Шкалы триад' : 'Шкалы характера'
    get('.diagram').innerHTML = plot(data, pair, tri, selected, n === 2 || n === 6)
    get('.triadInfo').textContent = tri
      ? 'Верхний треугольник показывает светлую триаду, нижний — тёмную. SAD и MAS приведены отдельно.'
      : ''
    get('.interpretText').innerHTML = `<div class="eyebrow">${code} &nbsp; / &nbsp; ${
      tri
        ? (['HUM', 'FAI', 'KAN'].includes(code)
          ? 'Светлая триада'
          : selected >= 6
          ? 'Отдельная шкала'
          : 'Тёмная триада')
        : 'Характер'
    }</div><h3>${label}</h3>
  <div class="scores">${
      names.map((name, j) =>
        `<div class="user${j}"><strong>${j ? y : x}<small>%</small></strong><span>${name}</span></div>`
      ).join('')
    }</div>
  <p>${description}</p>${
      n === 6 ? '' : !tri && code === 'SZD'
        ? `<div class="insight"><b>После ссоры</b><p>${entry.lead[+pair]}</p></div>`
        : tri && code === 'HUM'
        ? `<div class="insight"><b>В разговоре</b><p>${
          pair
            ? 'Вы оба можете ценить бережность. Уточните, что сейчас поможет — тишина или слова поддержки.'
            : 'Если хочется поддержать близкого, сначала спросите, какая помощь ему нужна.'
        }</p></div>`
        : ''
    }`
    if (n === 4 && !get('.barItem')) {
      get('.barRows').innerHTML = bars([axes[1], axes[9], axes[7], axes[4], axes[5], axes[8]], true)
    }
    doc.querySelectorAll('[data-axis]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.axis === code))
    doc.querySelectorAll('[data-chart]').forEach((b) =>
      b.setAttribute('aria-pressed', Number(b.dataset.chart) === +tri)
    )
  }
  function tell() {
    const s = stories[scene]
    const voices = names.map((name, j) =>
      `<article class="voice voice${j}">${n === 5 ? friend(j) : ''}<div><small>${name}</small><blockquote>«${
        s.thought[j]
      }»</blockquote></div></article>`
    ).join('')
    if (n === 5) {
      get('.conversation').innerHTML = `<div class="voices">${voices}</div><div class="bridge"><div><h2>${
        s.headline[+pair]
      }</h2><p>${s.lead[+pair]}</p></div>${to('reading', 'Что сказать? ' + ico('down'), 'go')}</div>`
    }
    get('.story').innerHTML = `<div class="narrative">
   ${
      n === 5
        ? ''
        : `<h3>${s.headline[+pair]}</h3><p>${
          scene === 0
            ? (pair
              ? 'Она ищет подходящий момент. Он ждёт сигнала, что уже можно подойти. Вот как мог бы звучать их внутренний разговор.'
              : 'Вспомните вечер, когда вы несколько раз набирали сообщение и стирали его. Что помогло бы вам отправить первую строчку?')
            : s.lead[+pair]
        }</p><div class="voices">${voices}</div>`
    }
   <div class="reasons"><div><b>${ico('sun')}На что опереться</b><p>${s.good[+pair]}</p></div><div><b>${
      ico('moon')
    }Что может помешать</b><p>${s.risk[+pair]}</p></div></div>
   <button class="textlink" data-source="${s.axis}">${ico('chart')} ${axes[s.axis][1]} · ${axes[s.axis][2]}%${
      pair ? ' и ' + axes[s.axis][3] + '%' : ''
    } ${ico('arrow')}</button>
   </div><div class="practice"><div class="eyebrow">Попробуйте ${pair ? 'вместе' : 'сегодня'}</div>
   ${
      names.map((nm, j) =>
        `<div class="phrase"><h3>${pair ? j ? 'Марку' : 'Анне' : 'Что сказать'}</h3><p>${s.step[j]}</p><blockquote>«${
          s.say[j]
        }»</blockquote><button data-copy="${j}" class="copyPhrase">${ico('copy')}Скопировать фразу</button></div>`
      ).join('')
    }
   <div class="later">${s.later}</div></div>`
    if (n === 6) {
      // Рассказ, график и практические реплики относятся к одной выбранной ситуации.
      get('.sky p').textContent = scene === 0
        ? (pair
          ? 'Иногда двое хотят помириться. Она ждёт, когда он заговорит. Он ждёт, когда она будет готова.'
          : 'В тишине легче найти нужные слова. Иногда труднее всего сказать первое.')
        : s.lead[+pair]
      get('.letters').replaceChildren(get('.practice'))
      const narrative = get('.narrative')
      narrative.querySelector('.voices').before(narrative.querySelector('[data-source]'))
      narrative.insertAdjacentHTML('beforeend', to('words', 'Что сказать' + ico('down'), 'sayLink'))
      tri = false
      selected = s.axis
      draw()
    }
    doc.querySelectorAll('[data-scene]').forEach((b) =>
      b.setAttribute('aria-pressed', Number(b.dataset.scene) === scene)
    )
  }
  body.addEventListener('click', async (e) => {
    const point = e.target.closest('[data-point]')
    if (point) {
      selected = (tri ? triads : axes).findIndex((r) => r[0] === point.dataset.point)
      draw()
      return
    }
    const btn = e.target.closest('button')
    if (!btn) { return }
    const data = btn.dataset
    if ('page' in data && Number(data.page) !== +pair) { navigate(data.page) }
    if (data.to === 'hum' || data.to === 'szd') {
      tri = data.to === 'hum'
      selected = tri ? 0 : 1
      draw()
      show('graphs')
    } else if ('to' in data) { show(data.to) }
    if ('scene' in data) {
      scene = Number(data.scene)
      tell()
    }
    if ('chart' in data) {
      tri = Boolean(Number(data.chart))
      selected = tri ? 0 : n === 6 ? stories[scene].axis : 1
      draw()
    }
    if ('source' in data) {
      tri = false
      selected = Number(data.source)
      draw()
      show('graphs')
    }
    if ('axis' in data) {
      const top = btn.classList.contains('barItem')
      if (top) { tri = false }
      selected = (tri ? triads : axes).findIndex((r) => r[0] === data.axis)
      draw()
      if (top) { show('graphs') }
      else if (body.clientWidth < 980) { get('.interpret').scrollIntoView({ block: 'nearest' }) }
    }
    if ('copy' in data) {
      try {
        await doc.defaultView.navigator.clipboard.writeText(stories[scene].say[Number(data.copy)])
        btn.innerHTML = ico('check') + 'Скопировано'
      } catch {
        const selection = doc.getSelection()
        selection.selectAllChildren(btn.previousElementSibling)
        btn.textContent = 'Фраза выделена. Скопируйте её'
      }
    }
  })
  if (n !== 6) { draw() }
  tell()
  return (target, align) => {
    if (n === 6 && target === 'reading') { target = 'words' }
    // В парном просмотре последней главе нужен запас высоты, чтобы обе начинались на одной линии.
    for (const section of doc.querySelectorAll('section')) { section.style.minHeight = '' }
    if (align && target !== 'start') {
      get(target === 'reading' || target === 'words' ? '#' + target : '#graphs').style.minHeight = '100vh'
    }
    if (target === 'triads' || target === 'radar') {
      tri = target === 'triads'
      selected = tri ? 0 : n === 6 ? stories[scene].axis : 1
      draw()
      show('graphs')
    } else { show(target) }
  }
}
