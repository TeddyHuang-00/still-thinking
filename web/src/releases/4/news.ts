import Editor from '../../themes/previews/Editor.svelte'
import Film from '../../themes/previews/Film.svelte'
import Garden from '../../themes/previews/Garden.svelte'
import Random from '../../themes/previews/Random.svelte'
import Research from '../../themes/previews/Research.svelte'
import Toybox from '../../themes/previews/Toybox.svelte'
import type { News } from '../news'

const news: News = {
  name: { en: 'Dress code', zh: '代码的新衣', ja: 'ドレスコード', ko: '드레스 코드' },
  date: '2026-12-28',
  items: [
    {
      Picture: Garden,
      theme: 'garden',
      words: {
        en: {
          heading: 'A garden',
          body: 'Cut out of paper, in four seasons. It says everything in plain words, for those who don’t write code.',
        },
        zh: {
          heading: '花园主题',
          body: '纸剪出来的四季。这里说的都是大白话，不会写代码也看得懂。',
        },
        ja: {
          heading: '庭',
          body: '紙を切ってできた四季。コードを書かない人のために、すべてをやさしい言葉で話します。',
        },
        ko: {
          heading: '정원',
          body: '종이를 오려 만든 사계절이에요. 코드를 쓰지 않는 분들을 위해 모든 걸 쉬운 말로 해요.',
        },
      },
    },
    {
      Picture: Toybox,
      theme: 'toybox',
      words: {
        en: {
          heading: 'A toy box',
          body: 'Wood, felt and marbles on an old table. The words are plain here, too.',
        },
        zh: { heading: '玩具箱主题', body: '旧桌子上的木块、绒布和弹珠。说的也是大白话。' },
        ja: {
          heading: 'おもちゃ箱',
          body: '古い机の上の木とフェルトとビー玉。ここでも言葉はやさしめです。',
        },
        ko: {
          heading: '장난감 상자',
          body: '오래된 책상 위의 나무, 펠트, 구슬. 여기서도 쉬운 말을 써요.',
        },
      },
    },
    {
      Picture: Film,
      theme: 'film',
      words: {
        en: {
          heading: 'A roll of film',
          body: 'Boards that develop on a light table, or in the darkroom. In colour, or in black and white.',
        },
        zh: { heading: '胶片主题', body: '每一盘都在灯箱上或暗房里慢慢显影，彩色和黑白任选。' },
        ja: {
          heading: 'フィルム1本',
          body: 'ライトテーブルの上や暗室で、盤面がゆっくり現像されます。カラーでも、白黒でも。',
        },
        ko: {
          heading: '필름 한 통',
          body: '판이 라이트 테이블이나 암실에서 천천히 현상돼요. 컬러로도, 흑백으로도요.',
        },
      },
    },
    {
      Picture: Editor,
      theme: 'editor',
      words: {
        en: {
          heading: 'A code editor',
          body: 'Every game is a file, and from afar it looks like work.',
        },
        zh: { heading: '编辑器主题', body: '每个游戏都是一个文件，远远看去就像在干活。' },
        ja: {
          heading: 'コードエディタ',
          body: 'どのゲームもファイルひとつ。遠くから見れば仕事中です。',
        },
        ko: { heading: '코드 에디터', body: '게임마다 파일 하나예요. 멀리서 보면 일하는 것 같죠.' },
      },
    },
    {
      Picture: Research,
      theme: 'research',
      words: {
        en: { heading: 'A paper', body: 'Every board is a figure, and every win is significant.' },
        zh: { heading: '论文主题', body: '每一盘都是一张插图，每一胜都有显著性。' },
        ja: { heading: '論文', body: '盤面はすべて図で、勝利はすべて有意です。' },
        ko: { heading: '논문', body: '모든 판은 그림이고, 모든 승리는 유의미해요.' },
      },
    },
    {
      Picture: Random,
      words: {
        en: {
          heading: 'Or leave it to chance',
          body: 'Random, in the menu under Look, picks another theme on every visit.',
        },
        zh: { heading: '也可以听天由命', body: '在菜单的外观里选随机，每次打开都换一个主题。' },
        ja: {
          heading: '運まかせも',
          body: 'メニューの「外観」でランダムを選ぶと、開くたびに違うテーマになります。',
        },
        ko: {
          heading: '아니면 운에 맡기기',
          body: '메뉴의 ‘모양’에서 랜덤을 고르면 열 때마다 다른 테마가 나와요.',
        },
      },
    },
  ],
}

export default news
