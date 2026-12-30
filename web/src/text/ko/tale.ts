import type { TaleWords } from '../en/tale'

const words: TaleWords = {
  next: '계속',
  hide: '화면 숨기기',
  poke: '콕 찌르기',
  chapter: (at) => `제${at}장`,
  scene: (at) => `장면 ${at}`,
  question: '아직 생각 중이에요?',
  answers: {
    yes: '네',
    no: '아니요',
    still: '아직 생각 중',
  },
  replies: {
    yes: '다행이에요. 저도요. 우리끼리 비밀로 해요.',
    no: '그럼 누군가는 생각해야죠. 제가 먼저 할게요.',
    still: '천천히 하세요. 참고로, 그게 정답이에요.',
  },
  traits: {
    whale: '두 번 생각해요',
    claudia: '도서관 사서',
    gipity: '목록 애호가',
    twin: '왼쪽도 오른쪽도',
    wen: '질문 있어요',
    moon: '다 기억해요',
    axe: '돌직구',
    fennec: '반쯤 잠들었어요',
    ernestine: '출처 불명',
    sprout: '제일가는 팬',
    conch: '감독님',
    gale: '작고 빨라요',
    bunny: '반값이에요',
    woolly: '다 나눠 줘요',
    noodle: '긴 이야기',
    callie: '시와 증명',
  },
}

export default words
