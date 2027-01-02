import Novel from '../../themes/previews/Novel.svelte'
import Stream from '../../themes/previews/Stream.svelte'
import type { News } from '../news'
import Company from './Company.svelte'

const news: News = {
  name: {
    en: 'Good company',
    ru: 'В хорошей компании',
    zh: '良伴',
    ja: 'いい仲間',
    ko: '좋은 벗',
    es: 'Buena compañía',
    de: 'Gute Gesellschaft',
    fr: 'Bonne compagnie',
  },
  date: '2026-12-30',
  items: [
    {
      Picture: Stream,
      theme: 'stream',
      words: {
        en: {
          heading: 'A livestream',
          body: 'Somebody watches you play, and has something to say about it. So does the chat.',
        },
        ru: { heading: 'Стрим', body: 'За твоей игрой наблюдают. И комментируют. И чат тоже.' },
        zh: { heading: '直播间主题', body: '有人看着你玩，还总忍不住说两句。弹幕也一样。' },
        ja: {
          heading: 'ライブ配信',
          body: '誰かがプレイを見ていて、つい口を出します。チャット欄も黙っていません。',
        },
        ko: {
          heading: '라이브 방송',
          body: '누군가 플레이를 지켜보며 한마디씩 해요. 채팅창도 가만있지 않아요.',
        },
        es: {
          heading: 'Un directo',
          body: 'Alguien te ve jugar y tiene algo que decir. El chat también.',
        },
        de: {
          heading: 'Ein Livestream',
          body: 'Jemand sieht dir zu und redet gern mit. Der Chat auch.',
        },
        fr: {
          heading: 'Un direct',
          body: 'Quelqu’un te regarde jouer et a son mot à dire. Le chat aussi.',
        },
      },
    },
    {
      Picture: Novel,
      theme: 'novel',
      words: {
        en: {
          heading: 'A visual novel',
          body: 'The same company, one line at a time. Tap for the next one.',
        },
        ru: {
          heading: 'Визуальная новелла',
          body: 'Та же компания, по одной реплике за раз. Нажми, чтобы услышать следующую.',
        },
        zh: { heading: '视觉小说主题', body: '还是那些人，只是一次只说一句。点一下，看下一句。' },
        ja: {
          heading: 'ノベルゲーム',
          body: '顔ぶれは同じで、一度にひとこと。タップすると次のセリフへ進みます。',
        },
        ko: {
          heading: '비주얼 노벨',
          body: '같은 얼굴들이 한 번에 한마디씩 해요. 누르면 다음 대사로 넘어가요.',
        },
        es: {
          heading: 'Una novela visual',
          body: 'La misma compañía, frase a frase. Toca para leer la siguiente.',
        },
        de: {
          heading: 'Eine Visual Novel',
          body: 'Dieselbe Gesellschaft, Satz für Satz. Tippe für den nächsten.',
        },
        fr: {
          heading: 'Un roman visuel',
          body: 'La même compagnie, phrase par phrase. Touche l’écran pour la suivante.',
        },
      },
    },
    {
      Picture: Company,
      words: {
        en: {
          heading: 'Sixteen to choose from',
          body: 'Each has a room, a colour and opinions. Find them in the menu, under Look.',
        },
        ru: {
          heading: 'Шестнадцать на выбор',
          body: 'У каждого своя комната, свой цвет и своё мнение. Загляни на вкладку «Вид» в меню.',
        },
        zh: {
          heading: '十六位任你选',
          body: '每位都有自己的房间、颜色和脾气。在菜单的外观里换人。',
        },
        ja: {
          heading: '16人から選べます',
          body: '部屋も色も意見も人それぞれ。メニューの「外観」で選べます。',
        },
        ko: {
          heading: '열여섯 명 중에서',
          body: '방도 색도 생각도 저마다 달라요. 메뉴의 ‘모양’에서 골라 보세요.',
        },
        es: {
          heading: 'Dieciséis para elegir',
          body: 'Cada cual con su cuarto, su color y sus opiniones. Están en el menú, dentro de Aspecto.',
        },
        de: {
          heading: 'Sechzehn zur Auswahl',
          body: 'Alle mit eigenem Zimmer und eigener Meinung. Im Menü unter Aussehen.',
        },
        fr: {
          heading: 'Seize au choix',
          body: 'Chacun a sa pièce, sa couleur et son avis. Dans le menu, sous Aspect.',
        },
      },
    },
  ],
}

export default news
