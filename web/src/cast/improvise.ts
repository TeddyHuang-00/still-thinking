import type { Language } from '../text/speech.svelte'
import type { Line, Lines } from './lines'

/** A short script that travels with the stage in case the host’s own lines never arrive. */
const spare: Record<
  Language,
  [opening: string, first: string, second: string, poke: string, again: string]
> = {
  en: [
    'My lines didn’t load. Quick, act natural.',
    'Do you come to this loading screen often?',
    'That pause? Dramatic effect. Obviously.',
    'Hey! The poke button works.',
    'Yep, still tickles.',
  ],
  zh: [
    '台词没加载出来。别慌，我现编。',
    '第一次来这个加载界面吗？我常来。',
    '刚才那段沉默，是我特意留的白。',
    '好消息，戳我这个功能没坏。',
    '别试了，痒！',
  ],
  ja: [
    '台本が読み込めない。ここからアドリブでいきます。',
    'この読み込み画面、よく来るんですか？',
    '今の沈黙は演出です。たぶん。',
    'あ、つつく機能は生きてる。',
    'くすぐったいってば！',
  ],
  ko: [
    '대본이 안 뜨네. 지금부터 애드리브로 갈게요.',
    '이 로딩 화면에 자주 오세요?',
    '방금 그 침묵은 다 연출이에요. 진짜로요.',
    '아, 콕 찌르는 건 잘 되네요.',
    '그만요, 간지러워요!',
  ],
  es: [
    'No se ha cargado el guion. Tú disimula, que yo improviso.',
    '¿Vienes mucho por esta pantalla de carga?',
    'Ese silencio era para darle suspense. Ha colado, ¿no?',
    '¡Eh! El botón de dar toques sí que funciona.',
    '¡Que tengo cosquillas!',
  ],
  de: [
    'Mein Text lädt nicht. Tu einfach so, als wär das hier geplant.',
    'Na, auch öfter auf diesem Ladebildschirm?',
    'Die Pause war Absicht. Nennt sich Dramaturgie.',
    'Na toll. Anstupsen geht noch.',
    'Ja, kitzelt immer noch.',
  ],
  ru: [
    'Мои реплики не загрузились. Быстро, сделай вид, что всё по плану!',
    'Ты часто бываешь на этом экране загрузки?',
    'Эта пауза? Для драматического эффекта. Разумеется.',
    'Ой! Кнопка «Тыкнуть» точно работает.',
    'Ага, всё ещё щекотно.',
  ],
  fr: [
    'Mon texte ne s’affiche pas. Vite, on improvise !',
    'Tu viens souvent sur cet écran de chargement ?',
    'Ce silence, c’était pour le suspense. Si, si.',
    'Tiens, le bouton pour m’embêter, lui, il marche !',
    'Arrête, ça chatouille !',
  ],
}

export function improvise(language: Language): Partial<Lines> {
  const [opening, first, second, poke, again] = spare[language]
  const greeting: Line[] = [['shy', opening]]
  return {
    hello: greeting,
    meet: greeting,
    back: greeting,
    think: [
      ['calm', first],
      ['smile', second],
    ],
    poke: [
      ['wow', poke],
      ['laugh', again],
    ],
  }
}
