import type { News } from '../news'
import Hello from './Hello.svelte'
import Keys from './Keys.svelte'

const news: News = {
  name: {
    en: 'Just your type',
    zh: '说你的话，按你的键',
    ja: 'あなた好みで',
    ko: '취향대로',
    es: 'A tu manera',
    de: 'Wie für dich getippt',
    fr: 'À ta façon',
    ru: 'На твоём языке',
  },
  date: '2027-01-02',
  items: [
    {
      Picture: Hello,
      words: {
        en: {
          heading: 'Now in Russian',
          body: 'Pick Русский under Language. Even the chat has been practising.',
        },
        zh: {
          heading: '现在支持俄语了',
          body: '在「语言」里选择 Русский。连弹幕都偷偷学会了俄语。',
        },
        ja: {
          heading: 'ロシア語が仲間入り',
          body: '「言語」で Русский を選べます。チャットのみんなも、こっそり練習していました。',
        },
        ko: {
          heading: '러시아어가 왔어요',
          body: '‘언어’에서 Русский를 골라 보세요. 채팅창까지 몰래 러시아어를 연습했대요.',
        },
        es: {
          heading: 'Ya hablamos ruso',
          body: 'Elige Русский en Idioma. Hasta el chat ha estado practicando a escondidas.',
        },
        de: {
          heading: 'Jetzt auf Russisch',
          body: 'Wähle unter „Sprache“ Русский aus. Sogar der Chat hat heimlich geübt.',
        },
        fr: {
          heading: 'Le jeu parle russe',
          body: 'Choisis Русский dans « Langue ». Même le chat a pris des cours en douce.',
        },
        ru: {
          heading: 'Теперь и по-русски',
          body: 'В разделе «Язык» выбери «Русский». Даже чат выучил русский. Ну, почти.',
        },
      },
    },
    {
      Picture: Keys,
      words: {
        en: {
          heading: 'Your keys, your call',
          body: 'Use Menu → Keys to change shortcuts or try Vim’s H J K L in any theme. The arrow keys still work.',
        },
        zh: {
          heading: '键盘听你的',
          body: '在「菜单 → 快捷键」里改键，或者试试 Vim 的 H J K L。所有主题都能用，方向键也照常管用。',
        },
        ja: {
          heading: 'キーはお好みで',
          body: '「メニュー → キー」でキー割り当てを変更できます。どのテーマでも Vim の H J K L が使えて、矢印キーもそのままです。',
        },
        ko: {
          heading: '손에 딱 맞는 키',
          body: '메뉴 → 키에서 단축키를 바꾸거나 Vim의 H J K L을 써 보세요. 어떤 테마에서든 쓸 수 있고 방향키도 그대로예요.',
        },
        es: {
          heading: 'Tú eliges las teclas',
          body: 'En Menú → Teclas puedes cambiar los atajos o probar H J K L al estilo Vim con cualquier tema. Las flechas siguen funcionando.',
        },
        de: {
          heading: 'Deine Tasten, deine Wahl',
          body: 'Unter Menü → Tasten kannst du Kürzel ändern oder in jedem Design H J K L wie in Vim nutzen. Die Pfeiltasten gehen weiterhin.',
        },
        fr: {
          heading: 'À toi de choisir les touches',
          body: 'Dans Menu → Touches, change tes raccourcis ou essaie H J K L à la Vim, quel que soit le thème. Les flèches fonctionnent toujours.',
        },
        ru: {
          heading: 'Клавиши под себя',
          body: 'В «Меню → Клавиши» можно переназначить клавиши или включить H J K L как в Vim. Работает в любой теме, стрелки тоже остаются.',
        },
      },
    },
  ],
}

export default news
