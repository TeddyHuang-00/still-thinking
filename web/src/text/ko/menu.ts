import type { MenuWords } from '../en/menu'
import { problems } from '.'

const cursor = { name: '커서', of: { block: '블록', bar: '세로줄', underscore: '밑줄' } }
const lightAndDark = { light: '밝게', dark: '어둡게' }
const plainWords = { name: '쉬운 말' }

const hosts = {
  whale: '고래',
  claudia: '클로디아',
  gipity: '지피티',
  twin: '쌍둥이',
  wen: '미스 원',
  moon: '달님',
  axe: '액스',
  fennec: '페넥',
  ernestine: '어니스틴',
  sprout: '새싹',
  conch: '소라',
  gale: '게일',
  bunny: '토끼',
  woolly: '복슬이',
  noodle: '누들',
  callie: '칼리오페',
}
const talk = { name: '말하는 빈도', of: { chatty: '자주', usual: '가끔', quiet: '드물게' } }

const words: MenuWords = {
  theme: '테마',
  themes: {
    book: '출력물',
    terminal: '터미널',
    crt: '브라운관',
    editor: '에디터',
    research: '논문',
    garden: '정원',
    toybox: '장난감 상자',
    film: '필름',
    stream: '라이브 방송',
    novel: '비주얼 노벨',
    random: '랜덤',
  },
  look: '색상',
  looks: {
    book: {
      palettes: { light: '종이', dark: '화면' },
      options: {
        paper: { name: '무늬', of: { blank: '무지', dotted: '점', squared: '모눈' } },
        holes: { name: '양쪽 구멍' },
      },
    },
    terminal: {
      palettes: lightAndDark,
      options: {
        transparency: { name: '투명도' },
        background: { name: '배경', of: { moving: '움직임', still: '정지', none: '없음' } },
        cursor,
      },
    },
    crt: {
      palettes: { green: '초록', amber: '호박색' },
      options: {
        scanlines: { name: '주사선' },
        corners: { name: '어두운 모서리' },
        glow: { name: '번짐' },
        cursor,
      },
    },
    editor: {
      palettes: lightAndDark,
      options: {
        style: { name: '스타일', of: { panels: '패널', islands: '아일랜드' } },
        size: { name: '글자 크기', of: { small: '작게', medium: '중간', large: '크게' } },
        numbers: { name: '줄 번호' },
        cursor,
      },
      panes: {
        explorer: '탐색기',
        project: '프로젝트',
        shop: '확장',
        plugins: '플러그인',
        controls: '조작',
        agents: '에이전트',
        notes: '메모',
        terminal: '터미널',
        training: '학습',
        skills: '스킬',
        memory: '기억',
        handover: '인계',
      },
    },
    research: {
      palettes: lightAndDark,
      options: {
        map: {
          name: '컬러맵',
          of: { viridis: 'Viridis', magma: 'Magma', cividis: 'Cividis', blues: '파랑' },
        },
        curve: { name: '수입 곡선' },
        lines: { name: '줄 번호' },
      },
      panes: {
        figure: '그림',
        table: '표',
        lead: '. ',
        controls: '조작',
        shop: '도구와 업그레이드.',
        income: '최근 1분간의 수입.',
        time: '시간 (초)',
        keywords: '주제어: ',
        comma: ', ',
        verdicts: [
          '심사 중.',
          '심사위원 1: 게재 가.',
          '심사위원 2: 절대 불가.',
          '답변서 제출함.',
          '심사위원 2: 약한 불가.',
          '심사위원 2: 여전히 동의하지 않지만, 좋습니다.',
          '포스터로 게재 확정.',
        ],
        equal: '* 당신과 에이전트는 동등하게 기여하였음.',
      },
    },
    garden: {
      palettes: { light: '낮', dark: '밤' },
      options: {
        season: {
          name: '계절',
          of: { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' },
        },
        breeze: { name: '산들바람' },
        words: plainWords,
      },
    },
    toybox: {
      palettes: { light: '햇빛', dark: '등불' },
      options: {
        felt: { name: '펠트', of: { green: '초록', blue: '파랑', red: '빨강', grey: '회색' } },
        wood: { name: '책상', of: { oak: '참나무', walnut: '호두나무', white: '흰색' } },
        words: plainWords,
      },
    },
    film: {
      palettes: { light: '라이트 테이블', dark: '암실' },
      options: {
        style: { name: '필름', of: { vivid: '선명한 컬러', mono: '흑백' } },
        leaks: { name: '빛샘' },
        words: plainWords,
      },
    },
    stream: {
      palettes: { light: '낮', dark: '밤' },
      options: {
        host: { name: '방송인', of: hosts },
        talk,
        ticker: { name: '자막 띠' },
      },
    },
    novel: {
      palettes: { light: '낮', dark: '밤' },
      options: {
        host: { name: '등장인물', of: hosts },
        talk,
        paper: { name: '종이', of: { solid: '불투명', sheer: '반투명' } },
      },
    },
  },
  numbers: '큰 수',
  notations: {
    short: '짧게',
    names: '단위 이름',
    scientific: '과학적',
    engineering: '공학적',
    letters: '알파벳',
  },
  tabs: { look: '모양', sound: '소리', keys: '키', save: '저장', about: '정보' },
  keys: '키',
  keysAbout: '도구의 키는 각 게임의 하는 법에도 있어요.',
  anywhere: '어디서나',
  global: [
    ['?', '하는 법'],
    ['[ ]', '이전 또는 다음 페이지'],
    ['M', '소리 켜기와 끄기'],
  ],
  sound: '소리',
  music: '음악',
  effects: '효과음',
  silent: '무음 모드에서는 게임 소리도 나지 않아요.',
  background: '배경에서도 음악',
  backgroundNote: '다른 탭에 있는 동안에도 계속 나와요',
  story:
    '답을 기다리는 모든 분께. AI가 생각하는 동안 퍼즐 몇 개 풀어 보세요. 에이전트에게 맡겨도 좋고요.',
  privacy: '광고도 추적도 없어요. 가입할 필요도 없고요. 진행 상황은 이 브라우저에 저장돼요.',
  source: '무료 오픈 소스이고, MIT 라이선스를 따라요.',
  code: '소스 코드',
  version: (number) => `버전 ${number}`,
  commit: (short) => `이 버전의 소스 코드, ${short}`,
  news: {
    heading: '새로운 소식',
    all: '새로운 소식 보기',
    next: '다음',
    done: '시작하기',
    tryIt: '써 보기',
    back: '되돌리기',
    page: (at, all) => `${at} / ${all}`,
  },
  report: {
    tabs: { problem: '문제 신고', idea: '아이디어', words: '더 나은 표현' },
    problem:
      '아래 정보가 입력된 GitHub 양식이 열려요. 제출하려면 계정이 필요해요. 제출한 내용은 누구나 볼 수 있어요.',
    include: '내 저장 데이터 첨부',
    unavailable: '저장 데이터를 불러오지 못했어요. 첨부하지 않고도 신고할 수 있어요.',
    long: '저장 데이터가 너무 길어서 링크에 들어가지 않아요. 여기서 복사한 다음 양식에 붙여 넣어 주세요.',
    idea: '더 재미있게 만들 아이디어가 있나요? 페이지와 버전은 미리 입력돼요. GitHub 계정으로 게시하면 누구나 볼 수 있어요.',
    words:
      '어색하거나 틀린 표현이 있나요? 아래 정보는 미리 입력돼요. GitHub 계정으로 게시하면 누구나 볼 수 있어요.',
    suggest: '어색한 표현이 있나요?',
    language: '언어',
    where: '페이지',
    version: '버전',
    setup: '환경',
    go: 'GitHub로 가기',
  },
  save: {
    heading: '저장 데이터',
    about: '한 수 둘 때마다 이 브라우저에 저절로 저장돼요.',
    copy: '저장 데이터 복사',
    review: '저장 데이터 확인',
    paste: '저장 데이터를 여기에 붙여 넣으세요',
    load: '내 게임을 이걸로 바꾸기',
    refused: (problem) => `아무것도 바꾸지 않았어요. ${problems[problem]}.`,
    startOver: '처음부터 다시…',
    confirm: '모두 지우고 다시 시작',
    file: {
      why: '브라우저 데이터를 지우면 저장한 게임도 사라질 수 있어요. 파일로도 사본을 남겨 두세요.',
      create: '파일에 사본 두기',
      choose: '가진 파일 쓰기',
      kept: (file, at) => `30초마다 복사해요: ${file}, 마지막은 ${at}.`,
      linked: (file) => `연결했어요. ${file}에 30초마다 새로 복사해요.`,
      stop: '복사 그만하기',
      asleep: (file) => `브라우저가 한 번 더 허락을 구해요: ${file}`,
      allow: '허락하기',
      differs: (file) =>
        `${file}에는 다른 게임이 들어 있어요. 고를 때까지 아무것도 복사하지 않아요.`,
      compare: '고르기',
      lost: (file) =>
        `${file} 파일을 찾을 수 없거나 쓸 수 없어요. 백업을 다시 시작하려면 파일을 골라 주세요.`,
      refused: (problem) =>
        `그 파일은 쓰지 않았어요. ${problem === 'unusable' ? '브라우저가 파일에 쓸 수 없어요' : problems[problem]}.`,
      download: '사본 내려받기',
      open: '사본 열기…',
      suggest: '게임이 이 브라우저에만 있어요. 파일에 사본을 둘까요?',
      later: '나중에',
      manual:
        '이 브라우저에서는 저장 파일을 자동으로 갱신할 수 없어요. 이후 진행 상황도 남기려면 사본을 다시 받아 주세요.',
      restore: '복원하려면 메뉴 → 저장에서 파일을 여세요. 두 기록을 비교한 다음 고를 수 있어요.',
      last: (at) => `${at}에 사본을 요청했어요. 브라우저 다운로드 목록에서 파일을 확인해 주세요.`,
    },
    versus: {
      imported: '불러올 데이터',
      replace: '두 기록을 비교해 보세요. 불러오면 이 브라우저에 저장된 게임을 덮어써요.',
      heading: '어느 게임을 이어 갈까요?',
      about: (file) =>
        `이 브라우저와 ${file}에 서로 다른 게임이 들어 있어요. 고르지 않은 쪽은 덮어쓰게 돼요.`,
      here: '이 브라우저',
      there: '파일',
      parameters: '파라미터',
      version: '버전',
      generation: '세대',
      open: '플레이한 시간',
      at: '마지막으로 한 때',
      keep: '이걸로 계속하기',
    },
  },
}

export default words
