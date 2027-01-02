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
          body: 'Change shortcuts in Menu → Keys. Vim adds HJKL alongside the arrow keys in any theme. No Keys tab? Press Tab on a keyboard.',
        },
        zh: {
          heading: '键盘听你的',
          body: '在「菜单 → 快捷键」里改键。所有主题都能用 Vim 的 HJKL，方向键也照常管用。找不到「快捷键」？接上键盘，按一下 Tab。',
        },
        ja: {
          heading: 'キーはお好みで',
          body: '設定は「メニュー → キー」から。Vim なら全テーマで HJKL と矢印キーが使えます。「キー」がなければキーボードで Tab を押してください。',
        },
        ko: {
          heading: '손에 딱 맞는 키',
          body: '메뉴 → 키에서 단축키를 바꿔요. Vim은 모든 테마에서 방향키와 HJKL을 지원해요. ‘키’ 탭이 안 보이면 키보드에서 Tab을 눌러요.',
        },
        es: {
          heading: 'Tú eliges las teclas',
          body: 'Cambia los atajos en Menú → Teclas. Con Vim puedes usar HJKL y las flechas en cualquier tema. ¿No ves Teclas? Pulsa Tab en el teclado.',
        },
        de: {
          heading: 'Tasten nach Maß',
          body: 'Ändere Kürzel unter Menü → Tasten. Mit Vim gehen HJKL und die Pfeiltasten in jedem Design. Fehlt der Reiter? Drück Tab.',
        },
        fr: {
          heading: 'Tes touches, ton jeu',
          body: 'Tes raccourcis se règlent dans Menu → Touches. Vim ajoute HJKL aux flèches dans tous les thèmes. Pas d’onglet\u00a0? Appuie sur Tab.',
        },
        ru: {
          heading: 'Клавиши под себя',
          body: 'Настрой управление в «Меню → Клавиши». С Vim в любой теме работают и HJKL, и стрелки. Не видишь вкладку? Нажми Tab на клавиатуре.',
        },
      },
    },
  ],
}

export default news
