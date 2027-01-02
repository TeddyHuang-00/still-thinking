import Crt from '../../themes/previews/Crt.svelte'
import Terminal from '../../themes/previews/Terminal.svelte'
import type { News } from '../news'
import Skills from './Skills.svelte'
import Typing from './Typing.svelte'

const news: News = {
  name: {
    en: 'Terminal velocity',
    ru: 'Предельная скорость',
    zh: '终端速度',
    ja: '終端速度',
    ko: '터미널 속도',
    es: 'Velocidad terminal',
    de: 'Terminalgeschwindigkeit',
    fr: 'Vitesse terminale',
  },
  date: '2026-12-27',
  items: [
    {
      about: 'versions',
      Picture: Skills,
      words: {
        en: {
          heading: 'Twelve new skills',
          body: 'Some for every way to play. They do the clicking that nobody will miss, and most of them can be switched off again.',
        },
        ru: {
          heading: 'Двенадцать новых навыков',
          body: 'Есть из чего выбрать при любом стиле игры. Навыки возьмут на себя скучные нажатия. Большинство можно отключить.',
        },
        zh: {
          heading: '十二项新技能',
          body: '怎么玩都用得上。那些谁也不会想念的点击，就交给它们吧。大多数还能随时关掉。',
        },
        ja: {
          heading: '新しいスキル12種',
          body: 'どんな遊び方にも合うものがあります。誰も惜しまないクリックを引き受けてくれて、たいていはまたオフにできます。',
        },
        ko: {
          heading: '새로운 스킬 열두 가지',
          body: '어떻게 하든 어울리는 게 있어요. 아무도 그리워하지 않을 클릭을 대신해 주고, 대부분은 다시 끌 수 있어요.',
        },
        es: {
          heading: 'Doce habilidades nuevas',
          body: 'Hay para todas las formas de jugar. Se encargan de los clics que nadie echará de menos, y casi todas se pueden volver a desactivar.',
        },
        de: {
          heading: 'Zwölf neue Skills',
          body: 'Für jede Art zu spielen ist etwas dabei. Sie übernehmen die Klicks, die niemand vermissen wird, und die meisten lassen sich wieder ausschalten.',
        },
        fr: {
          heading: 'Douze nouvelles compétences',
          body: 'Il y en a pour toutes les façons de jouer. Elles se chargent des clics que personne ne regrettera, et la plupart peuvent être désactivées.',
        },
      },
    },
    {
      Picture: Terminal,
      theme: 'terminal',
      words: {
        en: {
          heading: 'A terminal',
          body: 'Tabs, panes and a command line, for those who live in one anyway.',
        },
        ru: {
          heading: 'Терминал',
          body: 'Вкладки, панели и командная строка для тех, кто и так из неё не выходит.',
        },
        zh: { heading: '终端主题', body: '标签、分屏，还有命令行。反正你也天天泡在里面。' },
        ja: {
          heading: 'ターミナル',
          body: 'タブに分割画面にコマンドライン。どうせ一日中そこにいる人へ。',
        },
        ko: {
          heading: '터미널',
          body: '탭, 분할 창, 명령줄까지. 어차피 하루 종일 거기 사는 분들께.',
        },
        es: {
          heading: 'Una terminal',
          body: 'Pestañas, paneles y una línea de comandos, para quien ya vive en una.',
        },
        de: {
          heading: 'Ein Terminal',
          body: 'Tabs, geteilte Fenster und eine Befehlszeile, für alle, die ohnehin darin wohnen.',
        },
        fr: {
          heading: 'Un terminal',
          body: 'Des onglets, des volets et une ligne de commande, pour qui y vit déjà.',
        },
      },
    },
    {
      Picture: Crt,
      theme: 'crt',
      words: {
        en: {
          heading: 'A much older terminal',
          body: 'One colour, and everything is made of characters.',
        },
        ru: { heading: 'Ещё более старый терминал', body: 'Один цвет, всё из символов.' },
        zh: { heading: '老得多的终端', body: '只有一种颜色，一切都由字符拼成。' },
        ja: {
          heading: 'ずっと古いターミナル',
          body: '色はひとつだけ。すべてが文字でできています。',
        },
        ko: { heading: '훨씬 오래된 터미널', body: '색은 하나뿐이고, 모든 게 글자로 되어 있어요.' },
        es: {
          heading: 'Una terminal mucho más vieja',
          body: 'Un solo color, y todo está hecho de caracteres.',
        },
        de: {
          heading: 'Ein viel älteres Terminal',
          body: 'Nur eine Farbe, und alles besteht aus Zeichen.',
        },
        fr: {
          heading: 'Un terminal bien plus vieux',
          body: 'Une seule couleur, et tout est fait de caractères.',
        },
      },
    },
    {
      Picture: Typing,
      words: {
        en: {
          heading: 'Type to play',
          body: 'In both, commands can do everything. Start with help. Not all of them are in there.',
        },
        ru: {
          heading: 'Играй с клавиатуры',
          body: 'В обоих терминалах команды умеют всё. Начни с help. Кое о чём справка умалчивает.',
        },
        zh: {
          heading: '打字也能玩',
          body: '在这两个主题里，什么都能用命令完成。先输入 help 看看。有些命令，它可不会告诉你。',
        },
        ja: {
          heading: '打って遊ぶ',
          body: 'どちらのテーマでも、コマンドで何でもできます。まずは help から。そこに載っていないものもあります。',
        },
        ko: {
          heading: '타자로 하는 게임',
          body: '두 테마 모두 명령으로 무엇이든 할 수 있어요. help부터 시작하세요. 거기에 없는 것도 있어요.',
        },
        es: {
          heading: 'Jugar tecleando',
          body: 'En ambas, los comandos pueden con todo. Empieza por help. No están todos ahí.',
        },
        de: {
          heading: 'Spielen durch Tippen',
          body: 'In beiden können Befehle alles. Fang mit help an. Nicht alle stehen dort.',
        },
        fr: {
          heading: 'Jouer au clavier',
          body: 'Dans les deux, les commandes savent tout faire. Commence par help. Elles n’y sont pas toutes.',
        },
      },
    },
  ],
}

export default news
