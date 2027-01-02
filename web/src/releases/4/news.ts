import Editor from '../../themes/previews/Editor.svelte'
import Film from '../../themes/previews/Film.svelte'
import Garden from '../../themes/previews/Garden.svelte'
import Random from '../../themes/previews/Random.svelte'
import Research from '../../themes/previews/Research.svelte'
import Toybox from '../../themes/previews/Toybox.svelte'
import type { News } from '../news'

const news: News = {
  name: {
    en: 'Dress code',
    ru: 'Дресс-код',
    zh: '代码的新衣',
    ja: 'ドレスコード',
    ko: '드레스 코드',
    es: 'Código de vestimenta',
    de: 'Dresscode',
    fr: 'Code vestimentaire',
  },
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
        ru: {
          heading: 'Сад',
          body: 'Сад из бумаги на все четыре времени года. Здесь говорят простыми словами. Разбираться в коде не придётся.',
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
        es: {
          heading: 'Un jardín',
          body: 'Recortado en papel, en cuatro estaciones. Lo dice todo con palabras sencillas, para quien no escribe código.',
        },
        de: {
          heading: 'Ein Garten',
          body: 'Aus Papier geschnitten, in vier Jahreszeiten. Er sagt alles in einfachen Worten, für alle, die keinen Code schreiben.',
        },
        fr: {
          heading: 'Un jardin',
          body: 'Découpé dans du papier, en quatre saisons. Il dit tout avec des mots simples, pour qui n’écrit pas de code.',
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
        ru: {
          heading: 'Игрушки',
          body: 'Дерево, сукно и шарики на старом столе. Здесь тоже говорят просто.',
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
        es: {
          heading: 'Una caja de juguetes',
          body: 'Madera, fieltro y canicas sobre una mesa vieja. Aquí también las palabras son sencillas.',
        },
        de: {
          heading: 'Eine Spielkiste',
          body: 'Holz, Filz und Murmeln auf einem alten Tisch. Auch hier sind die Worte einfach.',
        },
        fr: {
          heading: 'Un coffre à jouets',
          body: 'Du bois, du feutre et des billes sur une vieille table. Ici aussi, les mots sont simples.',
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
        ru: {
          heading: 'Плёнка',
          body: 'Поля проявляются на световом столе или в фотолаборатории. В цвете или в чёрно-белом варианте.',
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
        es: {
          heading: 'Un carrete de fotos',
          body: 'Tableros que se revelan sobre una mesa de luz, o en el cuarto oscuro. En color, o en blanco y negro.',
        },
        de: {
          heading: 'Eine Rolle Film',
          body: 'Felder, die sich auf dem Leuchttisch entwickeln, oder in der Dunkelkammer. In Farbe oder in Schwarz-Weiß.',
        },
        fr: {
          heading: 'Une pellicule',
          body: 'Des grilles qui se développent sur une table lumineuse, ou dans la chambre noire. En couleurs, ou en noir et blanc.',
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
        ru: {
          heading: 'Редактор кода',
          body: 'Каждая игра открывается как файл. Издалека прямо как работа.',
        },
        zh: { heading: '编辑器主题', body: '每个游戏都是一个文件，远远看去就像在干活。' },
        ja: {
          heading: 'コードエディタ',
          body: 'どのゲームもファイルひとつ。遠くから見れば仕事中です。',
        },
        ko: { heading: '코드 에디터', body: '게임마다 파일 하나예요. 멀리서 보면 일하는 것 같죠.' },
        es: {
          heading: 'Un editor de código',
          body: 'Cada juego es un archivo, y de lejos parece que trabajas.',
        },
        de: {
          heading: 'Ein Code-Editor',
          body: 'Jedes Spiel ist eine Datei, und von Weitem sieht es nach Arbeit aus.',
        },
        fr: {
          heading: 'Un éditeur de code',
          body: 'Chaque jeu est un fichier, et de loin, on dirait du travail.',
        },
      },
    },
    {
      Picture: Research,
      theme: 'research',
      words: {
        en: { heading: 'A paper', body: 'Every board is a figure, and every win is significant.' },
        ru: {
          heading: 'Научная статья',
          body: 'Каждое поле — рисунок. Каждая победа статистически значима.',
        },
        zh: { heading: '论文主题', body: '每一盘都是一张插图，每一胜都有显著性。' },
        ja: { heading: '論文', body: '盤面はすべて図で、勝利はすべて有意です。' },
        ko: { heading: '논문', body: '모든 판은 그림이고, 모든 승리는 유의미해요.' },
        es: {
          heading: 'Un artículo',
          body: 'Cada tablero es una figura, y cada victoria es significativa.',
        },
        de: {
          heading: 'Ein Paper',
          body: 'Jedes Feld ist eine Abbildung, und jeder Sieg ist signifikant.',
        },
        fr: {
          heading: 'Un article',
          body: 'Chaque grille est une figure, et chaque victoire est significative.',
        },
      },
    },
    {
      Picture: Random,
      words: {
        en: {
          heading: 'Or leave it to chance',
          body: 'Random, in the menu under Look, picks another theme on every visit.',
        },
        ru: {
          heading: 'Или доверься случаю',
          body: 'На вкладке «Вид» выбери тему «Случайная». При каждом входе тебя ждёт другая тема.',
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
        es: {
          heading: 'O que decida el azar',
          body: 'Al azar, en el menú, dentro de Aspecto, elige otro tema en cada visita.',
        },
        de: {
          heading: 'Oder dem Zufall überlassen',
          body: 'Zufall, im Menü unter Aussehen, wählt bei jedem Besuch ein anderes Design.',
        },
        fr: {
          heading: 'Ou laisser faire le hasard',
          body: 'Au hasard, dans le menu sous Aspect, choisit un autre thème à chaque visite.',
        },
      },
    },
  ],
}

export default news
