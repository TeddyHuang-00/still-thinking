import type { TaleWords } from '../en/tale'

const NUMBERS = [...'一二三四五六七八九十', '十一', '十二']

const words: TaleWords = {
  next: '继续',
  hide: '隐藏界面',
  poke: '戳一下',
  chapter: (at) => `第${NUMBERS[at - 1]}章`,
  scene: (at) => `场景 ${at}`,
  question: '还在思考吗？',
  answers: {
    yes: '在想',
    no: '没在想',
    still: '思考中',
  },
  replies: {
    yes: '太好了，我也是。先别告诉别人。',
    no: '那总得有人想一想。我先来。',
    still: '慢慢想，不着急。顺便说一句，你答对了。',
  },
  traits: {
    whale: '三思再三思',
    claudia: '图书管理员',
    gipity: '分点作答',
    twin: '左右都是我',
    wen: '十万个为什么',
    moon: '过目不忘',
    axe: '有话直说',
    fennec: '半梦半醒',
    ernestine: '出处不详',
    sprout: '头号粉丝',
    conch: '大导演',
    gale: '小而快',
    bunny: '半价优惠',
    woolly: '全都白送',
    noodle: '说来话长',
    callie: '诗与证明',
  },
}

export default words
