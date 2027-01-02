import type { Plain } from '../plain'
import type { Effect } from '../en'
import { count, duration, times } from '../format'
import { form } from './forms'

const robot = { name: 'Взять робота' }
const next = { name: 'Без остановки' }
const levels =
  (...each: string[]): Effect =>
  (now) =>
    each[now] ?? ''

/** Keep the same grammatical gender and endings where possible. Use a whole line
 * where the case changes, or a term like «версия» has more than one meaning. */
const words: Plain = {
  words: [
    [/агент/g, 'робот'],
    [/Агент/g, 'Робот'],
    [/автопилот/g, 'помощник'],
    [/Автопилот/g, 'Помощник'],
    [/хук/g, 'трюк'],
    [/Хук/g, 'Трюк'],
    [/параметр/g, 'балл'],
    [/Параметр/g, 'Балл'],
    [/Токены/g, 'Идеи'],
    [/токены/g, 'идеи'],
    [/токенов/g, 'идей'],
    [/Трафик/g, 'Вода'],
    [/трафика/g, 'воды'],
    [/Конвейер/g, 'Связка'],
    [/конвейера/g, 'связки'],
    [/Коммутатор/g, 'Водокачка'],
  ],
  text: {
    steps: {
      page: 'Успехи',
      edition: (number) => `Глава ${number}`,
      newEdition: 'Начать новую главу',
    },
    shop: {
      buyAll: (things) => `Купить всё (${things})`,
      upgrades: {
        minesCrew: robot,
        minesNext: next,
        mergeCrew: robot,
        mergeNext: next,
        towerCrew: robot,
        towerNext: next,
        snakeCrew: robot,
        snakeNext: next,
        sudokuCrew: robot,
        sudokuNext: next,
        pipesCrew: robot,
        pipesNext: next,
        nonogramCrew: robot,
        nonogramNext: next,
        arrowsCrew: robot,
        arrowsNext: next,
        mergeRescue: { name: 'Большая уборка' },
        towerGrip: { name: 'Крепкая хватка' },
        towerLoose: { name: 'Можно нарушить' },
        snakeBrake: { name: 'Тормоза' },
        snakeSkin: { name: 'Запасная жизнь' },
        snakeOpen: { name: 'Долой стены' },
        snakeReach: { name: 'Длинный язык' },
        nights: { name: 'Ночная смена' },
        overtime: { name: 'Свежие батарейки' },
        calendar: { name: 'Золотой век' },
        habits: {
          name: 'Всё с собой',
          tip: 'В каждой главе твои прежние инструменты покупаются сами, как только на них хватает ресурсов. Это улучшение останется навсегда.',
        },
        sudokuYield: { name: 'Свежие идеи' },
        sudokuLast: { name: 'Последний пробел' },
        sudokuHouse: { name: 'Полный набор' },
        sudokuDominoes: { name: 'Домино' },
        sudokuStamp: { name: 'Печать' },
        studyLines: { name: 'Зоркий глаз' },
        studyPairs: { name: 'Ещё одна мысль' },
        studyWings: { name: 'Дальновидность' },
        studyPractice: { name: 'Ловкие пальцы' },
        studyTempo: { name: 'Шустрые помощники' },
        studyOffices: { name: 'Ещё пара рук' },
        studyShifts: { name: 'Как по маслу' },
        studyReviews: { name: 'Полезный урок' },
        pipesDesk: { effect: () => 'Приносят воду' },
        pipesLogic: { name: 'Куда течёт вода' },
        pipesTurn: { name: 'В обе стороны' },
        pipesSnug: { name: 'Как влитые' },
        pipesWorks: {
          name: 'Большой водопровод',
          tip: (at) => `Выбирай размер ${at}. За большие поля платят гораздо больше.`,
        },
        pipesThrift: { name: 'Лёгкое касание' },
        pipesPressure: { name: 'Наводнение' },
        nonogramYield: { name: 'Тонкие кисти' },
        nonogramLines: { name: 'Полные ряды' },
        nonogramRunning: { name: 'Жидкая краска' },
        nonogramStart: { name: 'Первые мазки' },
        arrowsTrace: { name: 'Всё как на ладони' },
        arrowsFlush: { name: 'Все вместе' },
        arrowsGrace: { name: 'Право на промах' },
        arrowsChain: { name: 'Длинные цепочки' },
        arrowsBuffer: { name: 'Второй шанс' },
        hookEffects: {
          name: 'Новые трюки',
          effect: levels(
            'Трюки могут подгонять роботов',
            'Трюки могут включать турбо',
            'Трюки могут ходить за покупками',
            'Трюки могут вернуть тебе силы',
            'Трюки могут начинать новую главу',
          ),
        },
        hookEvents: {
          name: 'Чуткие уши',
          effect: levels(
            'Трюки замечают победы роботов',
            'Трюки замечают пять побед подряд',
            'Трюки замечают включение турбо',
            'Трюки замечают покупки',
            'Трюки замечают твоё возвращение',
            'Трюки замечают начало новой главы',
          ),
        },
        hookRelay: { name: 'Эффект домино' },
        mainStrength: { name: 'Вместе веселее' },
        reversiDesk: { effect: () => 'Платят тем, что приносила прошлая глава' },
        reversiHint: {
          effect: () => 'Показывает, куда пошёл бы твой робот',
          tip: 'Пунктиром отмечен совет робота. Он всегда уверен в себе. Иногда даже прав.',
        },
        reversiCorner: {
          tip: 'Угловую фишку уже не перевернуть. Робот из прошлой главы называет это жульничеством. Ты называешь это опытом.',
        },
        reversiHelper: {
          effect: () => 'Твой робот играет сам',
          tip: 'Играет партию за партией даже в твоё отсутствие. Сделай ход, и целую минуту робот не будет вмешиваться.',
        },
      },
    },
    bots: {
      momentum: (multiplier) => `Разминка ×${times(multiplier)}`,
      trained: (seconds) => `Учатся у тебя уже ${duration(seconds)}`,
    },
    power: { balanced: 'Заряд получают те, кто приносит больше всего' },
    chips: {
      focus: (seconds) => ({
        label: `Полно сил · ${duration(seconds)}`,
        about:
          'После отдыха твои партии приносят в 4 раза больше. Здесь видно, сколько ещё продлится бонус.',
      }),
      twist: (name, about) => ({ label: `Сюрприз «${name}»`, about }),
      grace: (taps) => ({
        label: `${taps} ${form(taps, 'промах', 'промаха', 'промахов')}`,
        about:
          'Столько раз ещё можно нажать на стрелку, путь которой перекрыт, и сохранить цепочку.',
      }),
      solved: (boards) => ({
        label: `Решено — ${count(boards)}`,
        about: 'Все пройденные поля за все главы. Победы помощника тоже считаются.',
      }),
    },
    away: {
      versions: (versions) =>
        versions === 1
          ? 'За это время началась новая глава.'
          : `За это время началось новых глав — ${versions}.`,
    },
    twists: {
      mines: { name: 'Без краёв' },
      merge: { name: 'По две' },
      tower: { name: 'Короткие шаги' },
      snake: { name: 'Всё наоборот' },
      sudoku: { name: 'Ещё одно правило' },
      pipes: { name: 'С чёрного хода' },
      nonogram: { name: 'Где подсказки?' },
      arrows: { name: 'Лучшие друзья' },
    },
  },

  later: {
    reversi: {
      duel: (version) =>
        `Робот из главы ${version} играет с роботом из главы ${version - 1}. Вступай в любой момент.`,
      thinking: (version) => `Робот из главы ${version} всё ещё думает`,
      passed: (version) => `У робота из главы ${version} нет хода. Снова твоя очередь.`,
      stuck: (version) => `У тебя нет хода. Снова ходит робот из главы ${version}.`,
      plays: (version) => `Ходит робот из главы ${version}`,
      hinted: (square) => `${square}, совет твоего робота`,
      prize: (version) => `Робот из главы ${version} передаёт тебе`,
    },
    tower: {
      loose: (left) => `Нарушить правила можно ${left} ${form(left, 'раз', 'раза', 'раз')}`,
    },
    hooks: {
      write: 'Добавить трюк',
      events: { edition: 'начинается новая глава' },
      effects: { focus: 'вернуть мне силы', edition: 'начать новую главу' },
      brings: { focus: (seconds) => `полно сил на ${duration(seconds)}` },
    },
    research: {
      branches: { 0: { name: 'Смекалка' }, 1: { name: 'Ловкость' }, 2: { name: 'Роботы' } },
    },
    progress: {
      refund: (price, repeat) =>
        `Забыть все навыки и сбросить накопленные бонусы? Ты получишь обратно ${price}. ${repeat ? 'Повторить сброс можно в любой момент.' : 'Сброс доступен раз за главу.'}`,
      branches: {
        0: { name: 'Удобство' },
        1: { name: 'Вручную' },
        2: { name: 'Без рук' },
        3: { name: 'Плечом к плечу' },
      },
      talent: {
        rested: { name: 'Полно сил' },
        nerve: { name: 'Подстраховка' },
        secondNature: {
          name: 'Ещё разок',
          about:
            'Предохранители, молотки, тормоза и прочие инструменты на каждом поле сработают ещё раз.',
        },
        momentum: { name: 'Разминка' },
        nightShift: { name: 'Ночные совы' },
        foreman: { name: 'Карманные деньги' },
        longHaul: {
          name: 'Всю ночь напролёт',
          about: 'Роботы продолжают разминаться и за сутки разгоняются до ×13.',
        },
        apprentices: { name: 'Личный пример' },
        sharedNotes: { name: 'Общие записи' },
        rounds: { name: 'Смена обстановки' },
        openLessons: { name: 'Открытый урок' },
        growth: { name: 'На вырост' },
        bulk: { name: 'Купить всё' },
        routine: {
          name: 'Как обычно',
          about: 'В каждой новой главе сохраняются твои размеры полей, подключения и очередь.',
        },
        finish: { name: 'Финишная прямая' },
        reflex: { name: 'Быстрая искра' },
        opening: { name: 'С разбега' },
        balance: { name: 'С умом' },
        printer: {
          name: 'Пока ты спишь',
          about:
            'В твоё отсутствие или после 10 минут бездействия начинает новую главу, если число баллов вырастет хотя бы вдвое. Останавливается у цели поколения.',
        },
        buyer: { name: 'За покупками' },
        headStart: { name: 'С возвращением!' },
        diploma: { name: 'Урок на будущее' },
      },
    },
    volume: {
      about: 'Поколение навсегда передаёт одну черту и оставляет один сюрприз.',
      twist: (pay, later) =>
        `Выбери сюрприз. Он останется навсегда. До следующего сюрприза доход в этой игре ×${times(pay)}, потом ×${times(later)}.`,
      noTwist: 'Теперь в каждой игре свой сюрприз. Удивлять больше нечем.',
      current: 'Сюрприз',
      stays: 'Воспоминания, наклейки, черты и сюрпризы останутся.',
      perks: {
        keepsakes: { name: 'На память', about: 'В каждой новой главе сохраняются инструменты.' },
        openDoors: { name: 'Двери нараспашку' },
        masters: { name: 'Прирождённые мастера' },
        guild: { name: 'Большие команды' },
        inForm: { name: 'В отличной форме', about: 'У тебя всегда полно сил, а роботы разогреты.' },
        renown: { name: 'Двойная слава' },
        echo: { name: 'Эхо' },
      },
    },
  },
  album: {
    stamps: {
      myMachine: { how: 'Возьми робота.' },
      shipIt: { how: 'Начни новую главу.' },
      dependencyHell: { how: 'Собери связку из семи игр.' },
      speedrun: { how: 'Закончи главу за 10 минут или быстрее.' },
      allOfThem: { how: 'Победи в семи играх за одну главу.' },
      ifThisThenThat: { how: 'Добавь трюк.' },
      boomer: { how: 'Выиграй в реверси у робота из прошлой главы.' },
      groundhogDay: { how: 'Начни 100 новых глав.' },
      plotTwist: { how: 'Закончи поколение со всеми сюрпризами.' },
      fridayDeploy: { how: 'Начни новую главу в пятницу.' },
      tableFlip: { how: 'Начни новую главу почти за бесценок.' },
    },
    sheets: { 0: { perk: 'Каждую главу ты начинаешь с 5 000 песка.' } },
    figures: {
      spans: { edition: 'Эта глава' },
      quickest: 'Самая быстрая глава',
      first: 'Главы',
      editions: 'Главы этого поколения',
      finished: (editions) =>
        editions === 1 ? 'Завершена 1 глава' : `Завершено глав — ${count(editions)}`,
    },
  },
  menu: {
    story: 'Пока ИИ думает над ответом, реши пару головоломок. Или поручи их роботам.',
    save: { versus: { parameters: 'Баллы', version: 'Глава' } },
  },
}

export default words
