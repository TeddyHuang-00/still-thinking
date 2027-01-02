import type { Play } from '../../engine/games'
import type { GameId, SaveProblem } from '../../engine/protocol'
import type { Effect, Text } from '../en'
import { amount, count, duration, price, times } from '../format'

export const multiplies =
  (what: string): Effect =>
  (now, next) =>
    `${what} ×${times(now)} → ×${times(next)}`

/** What halves a streak, in the games where something does. */
const halves: Partial<Record<GameId, string>> = {
  mines: '판에서 지면 절반이 날아가요.',
  sudoku: '한 문제를 망치면 조용히 반으로 줄어요.',
  nonogram: '그림 하나를 망치면 반으로 줄어요. 예술의 세계는 냉정하거든요.',
}

const games: Record<Play, string> = {
  mines: '지뢰 찾기',
  merge: '2048',
  tower: '하노이',
  snake: '스네이크',
  sudoku: '스도쿠',
  pipes: '파이프',
  nonogram: '노노그램',
  arrows: '화살표',
  password: '비밀번호',
  reversi: '리버시',
  life: '생명 게임',
}

const places: Record<Play, string> = {
  mines: '채석장',
  merge: '제련소',
  tower: '반도체 공장',
  snake: '발전소',
  sudoku: '도서관',
  pipes: '교환국',
  nonogram: '암실',
  arrows: '관제실',
  password: '기록실',
  reversi: '경기장',
  life: '온실',
}

/** Why a save can't be opened. */
export const problems: Record<SaveProblem, string> = {
  unavailable:
    '저장 데이터 업데이트에 필요한 파일을 불러오지 못했어요. 연결을 확인하고 다시 시도해 주세요',
  notASave: '이 글은 저장 데이터가 아니에요',
  damaged: '저장 데이터가 손상됐어요',
  tooOld: '저장 데이터가 너무 오래돼서 이 버전에서는 열 수 없어요',
  storage: '브라우저에서 백업 설정을 바꾸지 못했어요. 저장 공간을 확인하고 다시 시도해 주세요',
  tooNew: '저장 데이터가 더 새로운 버전에서 왔어요',
}

const words: Text = {
  style: {
    names: { digits: 4, all: [...'만억조경해자양구간정재극'] },
    units: ['일', '시간', '분', '초'],
    gap: ' ',
  },
  title: '생각 중',
  kind: '방치형 퍼즐 게임',
  about: ['AI가 아직 생각 중인가요?', '한 판만 풀고 나머지는 에이전트에게 맡겨요.'],
  records: '기록',
  pages: '페이지',
  loading: '생각 중…',
  notSaving:
    '지금은 브라우저에 저장할 수 없어요. 게임을 닫기 전에 메뉴의 저장 화면에서 사본을 내려받으세요.',
  elsewhere: {
    heading: '다른 탭에서 이미 열려 있어요',
    body: '진행 상황이 어긋나지 않도록 한 번에 한 탭에서만 할 수 있어요.',
    action: '여기서 하기',
  },
  unreadable: {
    confirm: '이 저장 데이터 덮어쓰기',
    heading: '저장 데이터를 열지 못했어요',
    body: (problem) =>
      `${problems[problem]}. 아직 아무것도 바뀌지 않았어요. 새 게임을 시작하면 덮어쓰게 되니, 간직하고 싶다면 복사해 두세요.`,
    copy: '저장 데이터 복사',
    startOver: '새 게임 시작',
  },
  crashed: {
    heading: '게임이 멈췄어요',
    body: '새로고침하면 마지막으로 저장된 곳부터 이어서 해요. 방금 둔 수는 사라질 수 있어요.',
    action: '새로고침',
  },
  missing: {
    retry: '다시 시도',
    heading: '페이지를 받지 못했어요',
    body: '연결을 확인하고 다시 시도해 주세요.',
    action: '새로고침',
  },
  update: {
    heading: '새 버전',
    body: '게임의 새 버전이 나왔어요. 진행 상황은 그대로 이어져요.',
    action: '업데이트',
    later: '나중에',
  },
  menu: {
    report: '의견 보내기',
    open: '메뉴',
    close: '닫기',
    language: '언어',
    mute: '소리 끄기',
    unmute: '소리 켜기',
    copied: (file, at) => `${at}에 복사했어요: ${file}`,
    notCopied: (file) => `복사하지 못하고 있어요: ${file}`,
  },
  fetching: {
    theme: '테마를 가져오는 중',
    failed: '테마를 받지 못했어요. 오프라인인가요?',
  },
  games,
  place: (game, number) => `${places[game]} #${number}`,
  lead: (name) => `${name}. `,
  within: (name) => name,
  discard: {
    question: '아직 끝나지 않은 판을 버릴까요?',
    confirm: '버리기',
    cancel: '계속하기',
  },
  next: { board: (label) => `다음: ${label}`, now: '지금' },
  stock: {
    ore: '모래',
    alloy: '실리콘',
    hours: '칩',
    charge: '전력',
    insight: '토큰',
    flow: '대역폭',
    plates: '픽셀',
    signals: '신호',
  },
  rate: (each) => (each === 0 ? '' : `${each > 0 ? '+' : '−'}${amount(Math.abs(each))}/초`),
  amount,
  price,
  shop: {
    see: (name) => `첫 업그레이드 보기 · ${name}`,
    quartz: '모래도 몸값이 올랐어요!',
    tools: '도구',
    numbers: '업그레이드',
    owned: '사용 중',
    more: (tools) => `${tools}개 더 보기`,
    fewer: '도구 접기',
    affordable: (n) => `지금 ${n}개 구매 가능`,
    again: '복원',
    free: '무료',
    level: (level, highest) =>
      highest === null || highest > 6 ? `레벨 ${level}` : `${level} / ${highest}`,
    soon: (seconds) => `${duration(seconds)} 뒤`,
    buyAll: (things) => `모두 수락 (${things})`,
    queue: {
      heading: '대기열',
      remove: (name, game) => `대기열에서 빼기: ${name}, ${game}`,
      listed: (tool) => (tool ? '대기 중' : '계속 구매'),
    },
  },
  bots: {
    heading: (bots) => `에이전트 ${bots}명`,
    shift: (seconds) =>
      seconds === null ? '시간제한 없음' : `자리를 비워도 최대 ${duration(seconds)}`,
    waiting: '모래를 기다리는 중',
    boards: '당신이 하는 판을 그대로 따라 해요',
    merging: '새 판에 쓸 모래',
    mergingOptions: { yes: '써도 돼요', no: '아껴 두기' },
    momentum: (multiplier) => `따뜻한 캐시 ×${times(multiplier)}`,
    example: (multiplier) => `당신의 도구에서 배움 ×${times(multiplier)}`,
    main: (multiplier) => `파이프라인 ×${times(multiplier)}`,
    trained: (seconds) => `당신에게 배운 효과 ${duration(seconds)}`,
  },
  howTo: {
    open: '하는 법',
    close: '시작하기',
    tools: '가진 도구',
    mines: {
      cards: [
        '안전한 칸을 다 파면 모래를 받아요. 지뢰를 밟아도 판 만큼은 건져요.',
        '숫자는 대각선까지 합쳐서 주변에 있는 지뢰의 수예요.',
        '깃발은 안 꽂아도 돼요. 어느 판이든 찍지 않고 풀 수 있어요.',
      ],
      mouse: [
        ['클릭', '선택한 도구 사용'],
        ['오른쪽 클릭', '깃발'],
      ],
      keys: [
        ['←↑↓→', '이동'],
        ['Enter', '선택한 도구 사용'],
        ['F', '깃발'],
        ['N', '새 판'],
      ],
      touch: [
        ['탭', '선택한 도구 사용'],
        ['길게 누르기', '파기 모드에선 깃발, 그 외엔 파기'],
      ],
    },
  },
  tip: {
    close: '알겠어요',
    places: { above: '위', below: '아래', left: '왼쪽', right: '오른쪽', near: '이 페이지' },
  },
  noHelp: {
    label: '도움 없이',
    note: '이 판을 보고 있을 때만 적용돼요. 게임을 바꾸거나 탭을 떠나면 켜 둔 도우미가 이어서 플레이해요. 오프라인에서도 평소처럼 진행돼요.',
    off: '힌트와 특수 도구, 실수 방지가 꺼져요. 시작 보너스는 다음 판부터 빠져요.',
    tower: '새 탑에서 원반을 한 번에 하나씩 옮겨요. 자리를 뜨면 혼자 깨기 도전은 끝나요.',
    paused: '‘도움 없이’ 모드에서는 쉬어 가요.',
    fresh: '처음부터 시작',
  },
  helper: '코파일럿',
  power: {
    plugHand: '내 판에 전력 공급',
    plugCrew: '이 에이전트에 전력 공급',
    hand: (voltage, takes) => `보상 ×${times(voltage)}, 스네이크 전력의 ${takes * 100}% 사용`,
    crew: (voltage, takes) => `속도 ×${times(voltage)}, 스네이크 전력의 ${takes * 100}% 사용`,
    surge: (pay) => `터보 ×${times(pay)}`,
    forCharge: '전력으로',
    left: (seconds) => `${duration(seconds)} 남음`,
    length: (seconds) => (seconds < 60 ? `${seconds}초` : `${seconds / 60}분`),
    price,
    charge: ' 전력',
    balanced: '로드 밸런서가 알아서 정해요',
  },
  gained: (name, value) => `${name} +${amount(value)}`,
  chips: {
    pay: (by) => ({
      label: `보상 ×${times(by)}`,
      about: '당신이 직접 푼 판의 보상이에요. 업그레이드와 에이전트가 늘수록 커져요.',
    }),
    streak: (wins, risky) => ({
      label: `연승 점수 ${wins}`,
      about: `연승 점수가 1점 오를 때마다 내 판의 보상이 5%씩 늘어요. ${(risky && halves[risky]) ?? '여기서는 무슨 일이 있어도 줄지 않아요. 마음 놓으세요.'}`,
    }),
    focus: (seconds) => ({
      label: `새 컨텍스트 ${duration(seconds)}`,
      about: '푹 쉬었네요. 이 시간 동안 당신 판의 보상이 ×4예요.',
    }),
    eraser: (erasers) => ({
      label: `지우개 ${erasers}개`,
      about: '이 판에서 더 지울 수 있는 실수 횟수예요. 지운 실수는 보상에도 영향을 주지 않아요.',
    }),
    fuse: (fuses) => ({
      label: `신관 ${fuses}개`,
      about: '남은 신관 하나마다 밟은 지뢰 하나가 깃발로 바뀌어요.',
    }),
    combo: (by) => ({
      label: `콤보 ×${times(by)}`,
      about: '합쳐질 때마다 올라 최대 ×3이에요. 아무것도 안 합쳐지면 반으로 줄어요.',
    }),
    rescue: (rescues) => ({
      label: `청소 ${rescues}번`,
      about: '막힐 때마다 한 번씩 작은 타일을 치워요. 그전 수는 되돌릴 수 없어요.',
    }),
    stars: (highest) => ({
      label: `별은 ${highest}까지`,
      about: '별은 이 수까지만 합쳐져요. 더 큰 수는 넘볼 수 없고, 별끼리는 서로 양보를 안 해요.',
    }),
    flawless: (by) => ({
      label: `완벽 ×${times(by)}`,
      about:
        '목표 이내로 끝내면 다음 탑의 보너스가 최대 ×3까지 올라요. 목표를 넘겨 끝내면 초기화돼요.',
    }),
    twist: (name, about) => ({ label: `버그: ${name}`, about }),
    easel: { label: '기억', about: '이 그림을 끝내면 영원히 기억하게 돼요.' },
    patches: (tiles) => ({
      label: `패치 ${tiles}개`,
      about: '이만큼은 물이 안 통해도 판을 끝낼 수 있어요.',
    }),
    grace: (taps) => ({
      label: `소프트 페일 ${taps}번`,
      about: '가로막힌 화살표를 눌러도 연쇄가 끊기지 않는 남은 횟수예요.',
    }),
    solved: (boards) => ({
      label: `${count(boards)}판 완료`,
      about: '지금까지 모든 버전에서 깬 판 수예요. 코파일럿이 깬 판도 포함해요.',
    }),
    best: (tile) => ({ label: `최고 ${tile}`, about: '지금까지 만든 가장 큰 타일이에요.' }),
    longest: (bites) => ({
      label: `최고 ${bites}입`,
      about: '한 게임에서 가장 많이 먹은 기록이에요.',
    }),
    brakes: (stops) => ({
      label: `브레이크포인트 ${stops}번`,
      about: '부딪히기 직전에 멈출 수 있는 남은 횟수예요. 새로 시작하면 다시 채워져요.',
    }),
    skins: (skins) => ({
      label: `복구 ${skins}번`,
      about:
        '이번 판에 남은 복구 횟수예요. 움직일 수 있을 때까지 꼬리가 짧아져도 한 입당 보상은 그대로예요.',
    }),
  },
  away: {
    heading: '자리를 비운 동안',
    about: (seconds, worked) =>
      worked < seconds
        ? `${duration(seconds)} 동안 자리를 비웠어요. 에이전트는 그중 ${duration(worked)} 동안 일했어요.`
        : `${duration(seconds)} 동안 자리를 비웠고, 에이전트는 내내 일했어요.`,
    before: '구매 및 초기화 전 수입과 지출',
    spent: (sand) =>
      `에이전트가 2048 새 판에 모래 ${amount(sand)}만큼 썼어요. 위 금액에서 이미 뺀 값이에요.`,
    bought: '대신 산 것',
    versions: (versions) => `그사이 새 버전이 ${versions}번 시작됐어요.`,
    item: (name, times) => (times > 1 ? `${name} ×${times}` : name),
    close: '계속하기',
  },
  mines: {
    haul: (ore) => `수확: 모래 ${amount(ore)}`,
    bank: (ore) => `모래 ${amount(ore)} 챙기기`,
    next: (bonus) => `다음 판 보상 ×${times(bonus)}`,
    fresh: '아무 데나 파 보세요. 첫 칸은 안전해요.',
    playing: (safe, flags, mines) =>
      flags > mines
        ? `깃발이 너무 많아요 · ${flags}/${mines}`
        : `안전한 칸 ${safe}개 남음 · 깃발 ${flags}/${mines}`,
    won: '해결!',
    lost: '지뢰였어요.',
    stamp: '해결',
    size: '판 크기',
    sizes: { small: '소', medium: '중', large: '대', huge: '특대', expert: '전문가' },
    density: '지뢰',
    densities: { few: '적게', usual: '보통', many: '많이' },
    choice: (name, pay) => (pay === 1 ? name : `${name} ×${times(pay)}`),
    tool: '도구',
    tools: { dig: '파기', flag: '깃발' },
    blast: (left) => `폭파 (${left})`,
    newBoard: '새 판',
    board: (width, height) => `지뢰 찾기 판, ${width} × ${height}`,
    square: (row, column, contents) => `${row}행 ${column}열, ${contents}`,
    contents: {
      covered: '덮여 있음',
      glitter: '덮여 있는 수정',
      flag: '깃발',
      mine: '지뢰',
      exploded: '밟은 지뢰',
      wrongFlag: '잘못 꽂은 깃발',
      open: (near) => (near === 0 ? '비어 있음' : `${near}`),
    },
  },
  twists: {
    mines: { name: '경계 검사 없음', about: '마주 보는 가장자리가 이어지고, 숫자도 건너서 세요.' },
    merge: { name: '더블 클릭', about: '밀 때마다 새 타일이 두 개씩 나와요.' },
    tower: { name: '짧은 케이블', about: '원판은 바로 옆 기둥으로만 움직여요.' },
    snake: {
      name: '부호 오류',
      about:
        '먹이를 먹으면 꼬리에 탈출구가 있는 한 머리와 꼬리가 뒤바뀌어요. 바로 앞이 막혀 있으면 잠시 멈춰요.',
    },
    sudoku: { name: '요구 사항 추가', about: '두 대각선에도 모든 숫자가 한 번씩 들어가요.' },
    pipes: {
      name: '루프백',
      about: '왼쪽 끝과 오른쪽 끝이 이어져요. 위아래는 여전히 막혀 있어요.',
    },
    nonogram: {
      name: '누락된 데이터',
      about: '물음표는 단서가 가려졌다는 뜻이에요. 0으로 단정하지 말고 다른 단서를 살펴보세요.',
    },
    arrows: { name: '교착 상태', about: '둘씩 묶인 화살표가 있어서, 함께일 때만 나가요.' },
  },
  steps: {
    page: '학습',
    edition: (number) => `버전 ${number}`,
    newEdition: '새 버전 학습하기',
    volume: (number) => `${number}세대`,
    newVolume: (number) => `${number}세대에 넘겨주기`,
  },
  copied: '복사했어요',
  copyFailed: '브라우저가 복사를 막았어요',
}

export default words
