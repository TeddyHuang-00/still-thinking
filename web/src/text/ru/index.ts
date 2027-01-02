import type { Play } from '../../engine/games'
import type { GameId, SaveProblem } from '../../engine/protocol'
import type { Effect, HowTo, Text } from '../en'
import { amount, count, duration, english, price, times } from '../format'
import { afterCount, form } from './forms'

export const multiplies =
  (what: string): Effect =>
  (now, next) =>
    `×${times(now)} → ×${times(next)} ${what}`

const halves: Partial<Record<GameId, string>> = {
  mines: 'Взорвёшься — половина серии взлетит на воздух.',
  sudoku: 'Если проиграешь в судоку, серия тихо сократится вдвое.',
  nonogram: 'За испорченную картину придётся отдать половину серии. Кругом критики.',
}

const games: Record<Play, string> = {
  mines: 'Сапёр',
  merge: '2048',
  tower: 'Ханой',
  snake: 'Змейка',
  sudoku: 'Судоку',
  pipes: 'Трубы',
  nonogram: 'Нонограмма',
  arrows: 'Стрелки',
  password: 'Пароль',
  reversi: 'Реверси',
  life: 'Жизнь',
}

const places: Record<Play, string> = {
  mines: 'Карьер',
  merge: 'Плавильня',
  tower: 'Фабрика',
  snake: 'Электростанция',
  sudoku: 'Библиотека',
  pipes: 'Коммутатор',
  nonogram: 'Фотолаборатория',
  arrows: 'Диспетчерская',
  password: 'Архив',
  reversi: 'Арена',
  life: 'Оранжерея',
}

export const problems: Record<SaveProblem, string> = {
  unavailable:
    'не удалось загрузить обновление для сохранения. Проверь подключение и попробуй ещё раз',
  notASave: 'это не сохранение игры',
  damaged: 'сохранение повреждено',
  tooOld: 'сохранение слишком старое для этой версии игры',
  storage:
    'браузер не смог обновить настройки резервного копирования. Проверь свободное место и попробуй ещё раз',
  tooNew: 'сохранение сделано в более новой версии игры',
}

/** Prices are rounded up. Above 99 999 a number includes a scale such as «млн». */
function within(name: string, cost?: number): string {
  if (cost === undefined) return name.toLowerCase()
  const n = Math.ceil(cost)
  switch (name) {
    case 'Песок':
      return 'песка'
    case 'Кремний':
      return 'кремния'
    case 'Чипы':
      return afterCount(n, 'чип', 'чипа', 'чипов')
    case 'Заряд':
      return 'заряда'
    case 'Токены':
      return afterCount(n, 'токен', 'токена', 'токенов')
    case 'Трафик':
      return 'трафика'
    case 'Пиксели':
      return afterCount(n, 'пиксель', 'пикселя', 'пикселей')
    case 'Сигналы':
      return afterCount(n, 'сигнал', 'сигнала', 'сигналов')
    case 'Идеи':
      return afterCount(n, 'идея', 'идеи', 'идей')
    case 'Вода':
      return 'воды'
    default:
      return name.toLowerCase()
  }
}

const words: Text = {
  /** How numbers and times are written. */
  style: {
    names: {
      digits: 3,
      all: [
        ...['тыс.', 'млн', 'млрд', 'трлн'].map((name) => `\u00a0${name}`),
        ...english.names.all.slice(4),
      ],
    },
    units: ['\u00a0д', '\u00a0ч', '\u00a0мин', '\u00a0с'],
    gap: ' ',
    marks: ['\u00a0', ','],
  },
  title: 'Всё ещё думает',
  /** What it is, for tabs and search results. */
  kind: 'головоломки с автоматизацией',
  /** Two lines for the picture that other sites show. */
  about: ['ИИ всё ещё думает?', 'Реши задачку. Дальше пусть потеют агенты.'],
  records: 'Журнал',
  pages: 'Страницы',
  loading: 'Думаю…',
  notSaving:
    'Сейчас браузер не может сохранить игру. Прежде чем закрыть страницу, скачай копию в меню «Сохранение».',
  elsewhere: {
    heading: 'Игра открыта в другой вкладке',
    body: 'Играть можно только в одной вкладке за раз. Так две копии игры не перезапишут друг друга.',
    action: 'Играть здесь',
  },
  unreadable: {
    confirm: 'Заменить сохранение',
    heading: 'Не удалось открыть сохранение',
    body: (problem: SaveProblem) =>
      `Похоже, ${problems[problem]}. Мы ничего не меняли. Новая игра заменит это сохранение. Скопируй его, если хочешь оставить.`,
    copy: 'Скопировать сохранение',
    startOver: 'Начать новую игру',
  },
  crashed: {
    heading: 'Игра остановилась',
    body: 'Перезагрузи страницу, чтобы продолжить с последнего удачного сохранения. Несколько последних ходов могли не сохраниться.',
    action: 'Перезагрузить',
  },
  missing: {
    retry: 'Ещё раз',
    heading: 'Страница не загрузилась',
    body: 'Проверь подключение к интернету и попробуй ещё раз.',
    action: 'Перезагрузить',
  },
  /** For those who keep the game open for days. */
  update: {
    heading: 'Есть обновление',
    body: 'Вышла новая версия игры. Твой прогресс сохранится.',
    action: 'Обновить',
    later: 'Позже',
  },
  menu: {
    /** For problems, and for better words. */
    report: 'Обратная связь',
    open: 'Меню',
    close: 'Закрыть',
    language: 'Язык',
    mute: 'Выключить звук',
    unmute: 'Включить звук',
    /** How the copy in a file of the player's is doing. */
    copied: (file: string, at: string) => `Копия в файле ${file} обновлена в ${at}`,
    notCopied: (file: string) => `Не удалось записать копию в ${file}`,
  },
  /** While the parts of a theme are on their way. */
  fetching: {
    theme: 'Загружаю тему',
    failed: 'Тема не загрузилась. Интернет на месте?',
  },
  games,
  place: (game: Play, number: number) => `${places[game]} №${number}`,
  /** Leads up to a sentence about something. */
  lead: (name: string) => `${name}. `,
  /** A name in the middle of a line. German has capitals there, too. */
  within,
  discard: {
    question: 'Бросить незавершённую партию?',
    confirm: 'Бросить',
    cancel: 'Продолжить',
  },
  /** For the size of a board, while the last one isn't over */
  next: { board: (label: string) => `Дальше — ${label}`, now: 'Уже сейчас?' },
  stock: {
    ore: 'Песок',
    alloy: 'Кремний',
    hours: 'Чипы',
    charge: 'Заряд',
    insight: 'Токены',
    flow: 'Трафик',
    plates: 'Пиксели',
    signals: 'Сигналы',
  },
  rate: (each: number) => (each === 0 ? '' : `${each > 0 ? '+' : '−'}${amount(Math.abs(each))}/с`),
  amount,
  price,
  shop: {
    see: (name: string) => `Первое улучшение · ${name}`,
    quartz: 'Теперь песок элитный!',
    tools: 'Инструменты',
    numbers: 'Улучшения',
    owned: 'Уже есть',
    more: (tools: number) => `Показать ещё ${tools}`,
    fewer: 'Свернуть инструменты',
    affordable: (n: number) => `Доступно — ${n}`,
    /** Marks a tool that an earlier version had, and which is cheap now. */
    again: 'Вернуть',
    free: 'Бесплатно',
    level: (level: number, highest: number | null) =>
      highest === null || highest > 6 ? `Уровень ${level}` : `${level} из ${highest}`,
    soon: (seconds: number) => `через ${duration(seconds)}`,
    buyAll: (things: number) => `Принять все (${things})`,
    queue: {
      heading: 'Очередь',
      remove: (name: string, game: string) => `Убрать из очереди «${name}» (${game})`,
      /** Tools are bought once, numbers again and again. */
      listed: (tool: boolean): string => (tool ? 'В очереди' : 'Покупать дальше'),
    },
  },
  bots: {
    heading: (bots: number) => (bots === 1 ? 'Твой агент' : `Агенты (${bots})`),
    shift: (seconds: number | null) =>
      seconds === null ? 'Без ограничения времени' : `До ${duration(seconds)} без тебя`,
    waiting: 'Ждут песок',
    boards: 'Играют на таких же полях',
    merging: 'Песок на новые поля',
    mergingOptions: { yes: 'Разрешить тратить', no: 'Поберечь' },
    momentum: (multiplier: number) => `Прогретый кэш ×${times(multiplier)}`,
    example: (multiplier: number) => `Освоили твои инструменты ×${times(multiplier)}`,
    main: (multiplier: number) => `Конвейер ×${times(multiplier)}`,
    trained: (seconds: number) => `Время обучения с тобой — ${duration(seconds)}`,
  },
  howTo: {
    open: 'Как играть',
    close: 'Поехали!',
    tools: 'Твои инструменты',
    mines: {
      cards: [
        'Открой все безопасные клетки и получи песок. Даже если подорвёшься, за раскопанные клетки заплатят.',
        'Цифра показывает, сколько мин рядом, в том числе по диагонали.',
        'Флажки ставить необязательно. Любое поле можно пройти без угадывания.',
      ],
      mouse: [
        ['Щелчок', 'применить выбранный инструмент'],
        ['Правая кнопка', 'поставить или снять флажок'],
      ],
      keys: [
        ['←↑↓→', 'переместиться'],
        ['Enter', 'применить выбранный инструмент'],
        ['F', 'поставить или снять флажок'],
        ['N', 'новое поле'],
      ],
      touch: [
        ['Касание', 'применить выбранный инструмент'],
        ['Удержание', 'в режиме «Копать» переключить флажок, иначе копать'],
      ],
    },
  } satisfies { open: string; close: string; tools: string; mines: HowTo },
  tip: {
    close: 'Понятно',
    places: {
      above: 'выше',
      below: 'ниже',
      left: 'слева',
      right: 'справа',
      near: 'на этой странице',
    },
  },
  noHelp: {
    label: 'Без помощи',
    note: 'Только пока ты на этом поле. Сменишь игру или уйдёшь с вкладки — включённые помощники продолжат за тебя. Офлайн всё идёт как обычно.',
    off: 'Подсказки, особые инструменты и страховка отключены. Стартовых бонусов не будет со следующей партии.',
    tower:
      'Начни новую башню и переноси по одному диску. Уйдёшь с поля — попытка пройти в одиночку закончится.',
    paused: 'Не работает в режиме «Без помощи».',
    fresh: 'Начать заново',
  },
  helper: 'Автопилот',
  power: {
    plugHand: 'Подключить мои поля',
    plugCrew: 'Подключить этих агентов',
    hand: (voltage: number, takes: number) =>
      `Доход ×${times(voltage)} за ${times(takes * 100)}% заряда от твоих змеек`,
    crew: (voltage: number, takes: number) =>
      `Скорость ×${times(voltage)} за ${times(takes * 100)}% заряда от твоих змеек`,
    surge: (pay: number) => `Турбо ×${times(pay)}`,
    forCharge: 'за заряд',
    left: (seconds: number) => `Осталось ${duration(seconds)}`,
    length: (seconds: number) => (seconds < 60 ? `${seconds} с` : `${seconds / 60} мин`),
    price,
    charge: ' заряда',
    /** While a skill does the plugging. */
    balanced: 'Управляет балансировщик нагрузки',
  },
  gained: (name: string, value: number) => `${name} +${amount(value)}`,
  /** Small notes on what is at work. Each opens a line that explains it. */
  chips: {
    pay: (by: number) => ({
      label: `Доход ×${times(by)}`,
      about: 'Столько приносят твои партии. С улучшениями и новыми агентами доход растёт.',
    }),
    streak: (wins: number, risky?: GameId) => ({
      label: `Серия ${wins}`,
      about: `Каждое очко серии добавляет 5% к доходу от твоих партий. ${(risky && halves[risky]) ?? 'Здесь твоей серии ничто не угрожает. Наслаждайся!'}`,
    }),
    focus: (seconds: number) => ({
      label: `Свежий контекст · ${duration(seconds)}`,
      about:
        'После отдыха твои партии приносят в 4 раза больше. Здесь видно, сколько ещё продлится бонус.',
    }),
    eraser: (erasers: number) => ({
      label: `${erasers} ${form(erasers, 'ластик', 'ластика', 'ластиков')}`,
      about: 'Каждый оставшийся ластик стирает одну ошибку вместе со штрафом за неё.',
    }),
    fuse: (fuses: number) => ({
      label: `${fuses} ${form(fuses, 'предохранитель', 'предохранителя', 'предохранителей')}`,
      about: 'Каждый оставшийся предохранитель заменит одну задетую мину флажком.',
    }),
    combo: (by: number) => ({
      label: `Комбо ×${times(by)}`,
      about: 'Ход со слиянием повышает комбо до ×3. Ход без слияния уменьшает его вдвое.',
    }),
    rescue: (rescues: number) => ({
      label: `${rescues} ${form(rescues, 'уборка', 'уборки', 'уборок')}`,
      about: 'Если ходы закончатся, уборка уберёт мелкие плитки и сотрёт историю ходов.',
    }),
    stars: (highest: number) => ({
      label: `Звёзды до ${highest}`,
      about:
        'Звёзды сливаются с числами до этого значения включительно. Числа побольше им не по зубам, а друг друга они на дух не переносят.',
    }),
    flawless: (by: number) => ({
      label: `Безупречно ×${times(by)}`,
      about:
        'Уложись в цель или сделай ещё меньше ходов, и за следующую башню получишь бонус до ×3. Превысишь цель — бонус сгорит.',
    }),
    twist: (name: string, about: string) => ({ label: `Баг «${name}»`, about }),
    easel: {
      label: 'Воспоминание',
      about: 'Дорисуй картину, и она навсегда останется в памяти.',
    },
    patches: (tiles: number) => ({
      label: `${tiles} ${form(tiles, 'заплатка', 'заплатки', 'заплаток')}`,
      about: 'Столько плиток можно оставить без воды и всё равно закончить партию.',
    }),
    grace: (taps: number) => ({
      label: `${taps} ${form(taps, 'мягкий сбой', 'мягких сбоя', 'мягких сбоев')}`,
      about: 'Столько раз ещё можно нажать на заблокированную стрелку и сохранить цепочку.',
    }),
    solved: (boards: number) => ({
      label: `Решено — ${count(boards)}`,
      about: 'Все пройденные поля за все версии. Успехи автопилота тоже считаются.',
    }),
    best: (tile: number) => ({
      label: `Рекорд ${tile}`,
      about: 'Самая крупная плитка за всё время.',
    }),
    longest: (bites: number) => ({
      label: `Рекорд ${bites}`,
      about: 'Больше всего кусочков еды за один забег.',
    }),
    brakes: (stops: number) => ({
      label: `${stops} ${form(stops, 'торможение', 'торможения', 'торможений')}`,
      about:
        'Столько раз змейка ещё успеет затормозить перед аварией. В начале забега запас полный.',
    }),
    skins: (skins: number) => ({
      label: `${skins} ${form(skins, 'спасение', 'спасения', 'спасений')}`,
      about:
        'Запас спасений на этот забег. Змейка сбросит часть хвоста, чтобы снова ползти. Награда за еду не изменится.',
    }),
  },
  away: {
    heading: 'Пока тебя не было',
    about: (seconds: number, worked: number) =>
      worked < seconds
        ? `Тебя не было ${duration(seconds)}. Из них агенты работали ${duration(worked)}.`
        : `Тебя не было ${duration(seconds)}. Агенты работали всё это время.`,
    before: 'До покупок и сбросов',
    spent: (sand: number) =>
      `Агенты потратили на поля 2048 столько песка — ${amount(sand)}. Расход уже учтён.`,
    bought: 'Куплено за тебя',
    versions: (versions: number) =>
      versions === 1
        ? 'За это время началась новая версия.'
        : `За это время запущено новых версий — ${versions}.`,
    item: (name: string, times: number) => (times > 1 ? `${name} ×${times}` : name),
    close: 'Продолжить',
  },
  mines: {
    haul: (ore: number) => `Добыча · ${amount(ore)} песка`,
    bank: (ore: number) => `Забрать ${amount(ore)} песка`,
    next: (bonus: number) => `За следующее поле ×${times(bonus)}`,
    fresh: 'Копай где угодно. Первый ход безопасен.',
    playing: (safe: number, flags: number, mines: number) =>
      flags > mines
        ? `Слишком много флажков · ${flags}/${mines}`
        : `Безопасных клеток — ${safe} · Флажки ${flags}/${mines}`,
    won: 'Готово!',
    lost: 'А там мина.',
    stamp: 'Готово',
    size: 'Размер поля',
    sizes: {
      small: 'Малое',
      medium: 'Среднее',
      large: 'Большое',
      huge: 'Огромное',
      expert: 'Эксперт',
    },
    density: 'Мины',
    densities: { few: 'Мало', usual: 'Обычно', many: 'Много' },
    choice: (name: string, pay: number) => (pay === 1 ? name : `${name} ×${times(pay)}`),
    tool: 'Инструмент',
    tools: { dig: 'Копать', flag: 'Флажок' },
    blast: (left: number) => `Взрыв (${left})`,
    newBoard: 'Новое поле',
    board: (width: number, height: number) => `Поле «Сапёра», ${width} на ${height}`,
    square: (row: number, column: number, contents: string) =>
      `Строка ${row}, столбец ${column}, ${contents}`,
    contents: {
      covered: 'закрыто',
      glitter: 'скрытый кристалл',
      flag: 'флажок',
      mine: 'мина',
      exploded: 'взорвавшаяся мина',
      wrongFlag: 'ошибочный флажок',
      open: (near: number) => (near === 0 ? 'пусто' : `${near}`),
    },
  },
  /** Another rule for each game. */
  twists: {
    mines: {
      name: 'За пределами массива',
      about: 'Противоположные края соприкасаются. Цифры учитывают мины и по ту сторону.',
    },
    merge: { name: 'Двойной щелчок', about: 'После каждого сдвига появляются две новые плитки.' },
    tower: {
      name: 'Короткий кабель',
      about: 'Переносить диски можно только на соседний стержень.',
    },
    snake: {
      name: 'Ошибка знака',
      about:
        'После еды голова и хвост меняются местами, если у хвоста есть выход. Если впереди мало места, жди паузу.',
    },
    sudoku: {
      name: 'Разрастание требований',
      about: 'На каждой из двух диагоналей тоже должны стоять все цифры без повторов.',
    },
    pipes: {
      name: 'Петля',
      about: 'Левый и правый края поля соединены. Верхний и нижний остаются на месте.',
    },
    nonogram: {
      name: 'Потеря данных',
      about: 'За вопросительным знаком спрятана подсказка. Восстанови её по остальным.',
    },
    arrows: {
      name: 'Взаимная блокировка',
      about: 'Некоторые стрелки связаны попарно и могут улететь только вместе.',
    },
  } satisfies Record<GameId, { name: string; about: string }>,
  /** The big steps. */
  steps: {
    page: 'Обучение',
    /** One playthrough between two resets */
    edition: (number: number) => `Версия ${number}`,
    newEdition: 'Обучить новую версию',
    /** Many of them, up to the big reset */
    volume: (number: number) => `Поколение ${number}`,
    newVolume: (number: number) => `Передать дела поколению ${number}`,
  },
  copied: 'Скопировано',
  copyFailed: 'Браузер запретил копирование',
}

export default words
