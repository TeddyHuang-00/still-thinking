import type { TaleWords } from '../en/tale'

const NUMBERS = [...'一二三四五六七八九十', '十一', '十二']

const words: TaleWords = {
  next: '続ける',
  hide: '画面を隠す',
  poke: 'つつく',
  chapter: (at) => `第${NUMBERS[at - 1]}章`,
  scene: (at) => `シーン${at}`,
  question: 'まだ考えてる？',
  answers: {
    yes: 'うん',
    no: 'ううん',
    still: 'まだ考えてる',
  },
  replies: {
    yes: 'よかった。わたしも。みんなには内緒ね。',
    no: 'じゃあ、どっちかが考えないと。わたしから始めるね。',
    still: 'ゆっくりでいいよ。ちなみに、それが正解。',
  },
  traits: {
    whale: '考えすぎ',
    claudia: '図書館の司書',
    gipity: '箇条書きが好き',
    twin: '左も右も',
    wen: '質問があります',
    moon: '全部覚えてる',
    axe: '歯に衣着せぬ',
    fennec: '半分寝てる',
    ernestine: '出典は不明',
    sprout: 'いちばんのファン',
    conch: '監督',
    gale: '小さくて速い',
    bunny: 'お値段半額',
    woolly: 'なんでもあげる',
    noodle: '長い話',
    callie: '詩と証明',
  },
}

export default words
