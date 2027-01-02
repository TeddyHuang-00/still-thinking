import type { SaveProblem } from '../../engine/protocol'
import type { MenuWords } from '../en/menu'
import { problems } from '.'

/** They are in two themes. */
const hosts = {
  whale: 'Кит',
  claudia: 'Клодия',
  gipity: 'Джипити',
  twin: 'Близняшка',
  wen: 'Госпожа Вэнь',
  moon: 'Луна',
  axe: 'Топорик',
  fennec: 'Фенек',
  ernestine: 'Эрнестина',
  sprout: 'Росток',
  conch: 'Ракушка',
  gale: 'Ветерок',
  bunny: 'Зайка',
  woolly: 'Пушинка',
  noodle: 'Лапша',
  callie: 'Кэлли',
}
const talk = { name: 'Болтливость', of: { chatty: 'Часто', usual: 'Иногда', quiet: 'Редко' } }

/** The words of the menu, of reports and news, and of what is about saves. */
const words: MenuWords = {
  theme: 'Тема',
  themes: {
    book: 'Распечатка',
    terminal: 'Терминал',
    crt: 'ЭЛТ',
    editor: 'Редактор',
    research: 'Статья',
    garden: 'Сад',
    toybox: 'Игрушки',
    film: 'Плёнка',
    stream: 'Стрим',
    novel: 'Визуальная новелла',
    random: 'Случайная',
  },
  look: 'Цвета',
  /** What can be changed about each theme, and what its own panes are called. */
  looks: {
    book: {
      palettes: { light: 'Бумага', dark: 'Экран' },
      options: {
        paper: {
          name: 'Разлиновка',
          of: { blank: 'Чистый лист', dotted: 'В точку', squared: 'В клетку' },
        },
        holes: { name: 'Перфорация по краям' },
      },
    },
    terminal: {
      palettes: { light: 'Светлая', dark: 'Тёмная' },
      options: {
        transparency: { name: 'Прозрачность' },
        background: { name: 'Фон', of: { moving: 'Живой', still: 'Статичный', none: 'Без фона' } },
        cursor: {
          name: 'Курсор',
          of: { block: 'Блок', bar: 'Черта', underscore: 'Подчёркивание' },
        },
      },
    },
    crt: {
      palettes: { green: 'Зелёный', amber: 'Янтарный' },
      options: {
        scanlines: { name: 'Строки развёртки' },
        corners: { name: 'Затемнить углы' },
        glow: { name: 'Свечение' },
        cursor: {
          name: 'Курсор',
          of: { block: 'Блок', bar: 'Черта', underscore: 'Подчёркивание' },
        },
      },
    },
    editor: {
      palettes: {
        light: 'Светлая',
        dark: 'Тёмная',
      },
      options: {
        style: { name: 'Стиль', of: { panels: 'Панели', islands: 'Островки' } },
        size: {
          name: 'Размер текста',
          of: { small: 'Мелкий', medium: 'Средний', large: 'Крупный' },
        },
        numbers: { name: 'Номера строк' },
        cursor: {
          name: 'Курсор',
          of: { block: 'Блок', bar: 'Черта', underscore: 'Подчёркивание' },
        },
      },
      panes: {
        explorer: 'Проводник',
        project: 'Проект',
        shop: 'Расширения',
        plugins: 'Плагины',
        controls: 'Управление',
        agents: 'Агенты',
        notes: 'Заметки',
        terminal: 'Терминал',
        training: 'Обучение',
        skills: 'Навыки',
        memory: 'Память',
        handover: 'Передача дел',
      },
    },
    research: {
      palettes: { light: 'Светлая', dark: 'Тёмная' },
      options: {
        map: {
          name: 'Палитра',
          of: { viridis: 'Viridis', magma: 'Magma', cividis: 'Cividis', blues: 'Оттенки синего' },
        },
        curve: { name: 'График дохода' },
        lines: { name: 'Номера строк' },
      },
      panes: {
        figure: 'Рисунок',
        table: 'Таблица',
        lead: '. ',
        controls: 'Управление',
        shop: 'Инструменты и улучшения.',
        income: 'Доход за последнюю минуту.',
        time: 'Время (с)',
        keywords: 'Ключевые слова — ',
        comma: ', ',
        /** What the reviewers say, one after the other. */
        verdicts: [
          'На рецензии.',
          'Рецензент №1 за публикацию.',
          'Рецензент №2 категорически против.',
          'Ответ рецензентам отправлен.',
          'Рецензент №2 уже не так категоричен.',
          'Рецензент №2 всё ещё не согласен, но ладно уж.',
          'Принято в виде стендового доклада.',
        ],
        equal: '* Твой вклад и вклад твоих агентов равноценны.',
      },
    },
    garden: {
      palettes: { light: 'День', dark: 'Ночь' },
      options: {
        season: {
          name: 'Время года',
          of: { spring: 'Весна', summer: 'Лето', autumn: 'Осень', winter: 'Зима' },
        },
        breeze: { name: 'Лёгкий ветерок' },
        words: { name: 'Простые слова' },
      },
    },
    toybox: {
      palettes: { light: 'Дневной свет', dark: 'При лампе' },
      options: {
        felt: {
          name: 'Сукно',
          of: { green: 'Зелёное', blue: 'Синее', red: 'Красное', grey: 'Серое' },
        },
        wood: { name: 'Стол', of: { oak: 'Дуб', walnut: 'Орех', white: 'Белый' } },
        words: { name: 'Простые слова' },
      },
    },
    film: {
      palettes: { light: 'Световой стол', dark: 'Фотолаборатория' },
      options: {
        style: { name: 'Плёнка', of: { vivid: 'Яркая цветная', mono: 'Чёрно-белая' } },
        leaks: { name: 'Засветы' },
        words: { name: 'Простые слова' },
      },
    },
    stream: {
      palettes: { light: 'День', dark: 'Ночь' },
      options: {
        host: { name: 'Ведущий', of: hosts },
        talk,
        ticker: { name: 'Бегущая строка' },
      },
    },
    novel: {
      palettes: { light: 'День', dark: 'Ночь' },
      options: {
        host: { name: 'Собеседник', of: hosts },
        talk,
        paper: { name: 'Бумага', of: { solid: 'Плотная', sheer: 'Полупрозрачная' } },
      },
    },
  },
  numbers: 'Большие числа',
  notations: {
    short: 'Кратко',
    names: 'Названия',
    scientific: 'Научная запись',
    engineering: 'Инженерная запись',
    letters: 'Буквы',
  },
  tabs: { look: 'Вид', sound: 'Звук', keys: 'Клавиши', save: 'Сохранение', about: 'Об игре' },
  bindings: {
    standard: 'По умолчанию',
    custom: 'Своя раскладка',
    undo: 'Отменить изменение',
    note: 'Выбери клавишу и нажми новую. Готовая раскладка заменит все назначения.',
    vim: 'В Vim клавиши H J K L двигают влево, вниз, вверх и вправо. Стрелки тоже работают.',
    anywhere: 'Везде',
    help: 'Как играть',
    previous: 'Предыдущая страница',
    next: 'Следующая страница',
    sound: 'Включить или выключить звук',
    movement: 'Движение',
    main: 'Основные',
    extra: 'Ещё',
    left: 'Влево',
    down: 'Вниз',
    up: 'Вверх',
    right: 'Вправо',
    press: 'Нажми новую клавишу. Esc — отмена.',
    blocked: 'Выбери букву, цифру, символ или стрелку.',
    used: 'Клавиша уже занята',
    other: 'другое действие',
    swap: 'Поменять местами',
    clear: 'Убрать клавишу',
    reset: 'Сбросить клавишу',
    cancel: 'Отмена',
    empty: 'Не назначено',
  },
  sound: 'Звук',
  music: 'Музыка',
  effects: 'Эффекты',
  silent: 'В беззвучном режиме игра тоже молчит.',
  background: 'Музыка в фоне',
  backgroundNote: 'Играет и при переходе в другую вкладку',
  story:
    'Пока ИИ думает над ответом, реши пару головоломок. Или поручи их агентам. Кто тут ещё кого автоматизирует?',
  privacy: 'Без рекламы и слежки. Аккаунт не нужен. Прогресс хранится в этом браузере.',
  source: 'Бесплатная игра с открытым исходным кодом под лицензией MIT.',
  code: 'Исходный код',
  version: (number: number) => `Версия ${number}`,
  commit: (short: string) => `Код этой сборки на GitHub, ${short}`,
  /** What a new version of the game brings. */
  news: {
    heading: 'Что нового',
    all: 'Посмотреть, что нового',
    next: 'Дальше',
    done: 'Поехали!',
    /** For a theme that is shown in the news. */
    tryIt: 'Попробовать',
    back: 'Вернуть как было',
    page: (at: number, all: number) => `${at} из ${all}`,
  },
  report: {
    tabs: { problem: 'Проблема', idea: 'Идея', words: 'Перевод' },
    problem:
      'На GitHub откроется черновик с данными ниже. Для отправки нужен аккаунт. Опубликованное сообщение сможет прочитать любой.',
    include: 'Приложить сохранение',
    unavailable: 'Не удалось прочитать сохранение. Сообщение можно отправить и без него.',
    long: 'Сохранение не помещается в ссылку. Скопируй его здесь и вставь в форму.',
    idea: 'Как сделать игру лучше? Мы добавим в форму на GitHub страницу и версию игры. Чтобы опубликовать идею, нужен аккаунт. Её увидят все.',
    words:
      'Нашлась странная фраза или ошибка? Данные ниже появятся в форме на GitHub. Для публикации нужен аккаунт. Предложение увидят все.',
    /** In the list of languages */
    suggest: 'Что-то звучит странно?',
    language: 'Язык',
    where: 'Страница',
    version: 'Версия',
    setup: 'Настройки',
    go: 'Перейти на GitHub',
  },
  save: {
    heading: 'Твоя игра',
    about: 'Игра сохраняется в этом браузере после каждого хода.',
    copy: 'Скопировать сохранение',
    review: 'Проверить сохранение',
    paste: 'Вставь сохранение сюда',
    load: 'Заменить мою игру этой',
    refused: (problem: SaveProblem) => `Ничего не изменилось. Похоже, ${problems[problem]}.`,
    startOver: 'Начать заново…',
    confirm: 'Стереть всё и начать заново',
    /** The copy in a file of the player's. */
    file: {
      why: 'При очистке данных браузера можно потерять прогресс. Сохрани запасную копию в файле.',
      create: 'Создать файл для копий',
      choose: 'Выбрать свой файл',
      kept: (file: string, at: string) =>
        `Игра записывается в файл ${file} каждые 30 секунд. Последняя запись в ${at}.`,
      linked: (file: string) =>
        `Файл ${file} подключён. Игра будет записываться в него каждые 30 секунд.`,
      stop: 'Отключить файл',
      asleep: (file: string) => `Браузер снова просит разрешение на запись в файл ${file}.`,
      allow: 'Разрешить',
      differs: (file: string) =>
        `В файле ${file} другая игра. Пока ты не выберешь одну из них, ничего не запишется.`,
      compare: 'Выбрать',
      lost: (file: string) =>
        `Файл ${file} исчез или недоступен для записи. Выбери файл, чтобы снова сохранять копии.`,
      refused: (problem: SaveProblem | 'unusable') =>
        `Файл не подключён. Похоже, ${problem === 'unusable' ? 'браузер не может записать в него данные' : problems[problem]}.`,
      download: 'Скачать копию',
      open: 'Открыть копию…',
      suggest: 'Игра хранится только в этом браузере. Сохранить копию в файле?',
      later: 'Не сейчас',
      manual:
        'Этот браузер не может обновлять файл автоматически. Чтобы сохранить новые ходы, скачай свежую копию.',
      restoreHere: 'Открой копию, сравни обе игры и выбери, какую продолжить.',
      restoreLater:
        'Для восстановления открой файл в разделе «Меню → Сохранение». Перед выбором можно сравнить обе игры.',
      last: (at: string) => `Запрос на скачивание — ${at}. Проверь список загрузок в браузере.`,
    },
    /** When the browser and the file disagree. */
    versus: {
      imported: 'Загруженная игра',
      replace: 'Сравни сохранения. При импорте загруженная игра заменит ту, что есть в браузере.',
      heading: 'Какую игру продолжить?',
      about: (file: string) =>
        `В браузере и в файле ${file} разные игры. Выбранная игра заменит вторую.`,
      here: 'В этом браузере',
      there: 'В файле',
      parameters: 'Параметры',
      version: 'Версия',
      generation: 'Поколение',
      open: 'Время в игре',
      at: 'Последний вход',
      keep: 'Продолжить эту игру',
    },
  },
}

export default words
