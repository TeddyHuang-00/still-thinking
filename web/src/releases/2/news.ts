import Crt from '../../themes/previews/Crt.svelte'
import Terminal from '../../themes/previews/Terminal.svelte'
import type { News } from '../news'
import Skills from './Skills.svelte'
import Typing from './Typing.svelte'

const news: News = {
  name: {
    en: 'Terminal velocity',
    zh: '终端速度',
    ja: '終端速度',
    ko: '터미널 속도',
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
        zh: { heading: '终端主题', body: '标签、分屏，还有命令行。反正你也天天泡在里面。' },
        ja: {
          heading: 'ターミナル',
          body: 'タブに分割画面にコマンドライン。どうせ一日中そこにいる人へ。',
        },
        ko: {
          heading: '터미널',
          body: '탭, 분할 창, 명령줄까지. 어차피 하루 종일 거기 사는 분들께.',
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
        zh: { heading: '老得多的终端', body: '只有一种颜色，一切都由字符拼成。' },
        ja: {
          heading: 'ずっと古いターミナル',
          body: '色はひとつだけ。すべてが文字でできています。',
        },
        ko: { heading: '훨씬 오래된 터미널', body: '색은 하나뿐이고, 모든 게 글자로 되어 있어요.' },
      },
    },
    {
      Picture: Typing,
      words: {
        en: {
          heading: 'Type to play',
          body: 'In both, commands can do everything. Start with help. Not all of them are in there.',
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
      },
    },
  ],
}

export default news
