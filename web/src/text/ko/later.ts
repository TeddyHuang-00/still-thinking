import type { Perk, SetView, Talent } from '../../engine/protocol'
import type { Effect } from '../en'
import type { Later } from '../en/later'
import { count, duration, price, times } from '../format'
import { multiplies } from '.'

type Set = SetView['set']

/** For what may have grown as far as it goes. */
const gains =
  (what: string): Effect =>
  (now, next) =>
    now === next ? `${what} ×${times(now)}` : multiplies(what)(now, next)

const talents: Record<Talent, { name: string; about: string }> = {
  streak: { name: '연승', about: '한 번 이길 때마다 당신의 보상이 5%씩 늘어요. 최대 ×2.' },
  rested: {
    name: '새 컨텍스트',
    about: '하룻밤 쉬면 한 시간 동안 당신 판의 보상이 ×4.',
  },
  nerve: {
    name: 'try / catch',
    about: '지뢰를 밟아도 수확의 절반만 잃어요. 1승이 연승 두 번으로 쳐져요.',
  },
  secondNature: {
    name: '재시도',
    about: '신관, 망치, 브레이크포인트 같은 도구를 판마다 한 번 더 써요.',
  },
  virtuoso: { name: '몰입 상태', about: '연승 효과가 최대 ×3까지 커져요.' },
  momentum: {
    name: '따뜻한 캐시',
    about: '내버려 두면 에이전트가 4시간에 걸쳐 ×9까지 빨라져요.',
  },
  nightShift: { name: '데몬', about: '자리를 비운 동안 에이전트가 두 배 오래 일해요.' },
  veterans: {
    name: '스타터 키트',
    about: '모든 게임이 열린 채, 에이전트 두 명씩 데리고 시작해요.',
  },
  foreman: { name: '자동 수락', about: '값이 쌀 때는 업그레이드를 알아서 사요.' },
  longHaul: { name: '밤샘 작업', about: '캐시가 하루에 걸쳐 ×13까지 계속 데워져요.' },
  apprentices: {
    name: '퓨샷',
    about: '당신이 이기면 그 게임의 에이전트가 한 시간 동안 ×2.5를 벌어요.',
  },
  sharedNotes: {
    name: '공유 컨텍스트',
    about: '당신이 이기면 그 게임의 에이전트가 1분 동안 버는 만큼을 더 받아요.',
  },
  rounds: {
    name: '컨텍스트 전환',
    about: '게임을 바꾸면 이길 때까지 당신 판의 보상이 ×2.',
  },
  openLessons: {
    name: '전이 학습',
    about: '당신이 이기면 모든 게임의 에이전트가 배워요.',
  },
  duet: { name: '두 손 놓고', about: '코파일럿 혼자 풀어도 보상을 전부 받아요.' },
  growth: {
    name: '자동 업데이트',
    about: '새 판이 가장 좋은 크기로 나와요. 다른 크기를 고르면 그대로 유지돼요.',
  },
  bulk: { name: '모두 수락', about: '버튼 하나로 살 수 있는 걸 전부 사요.' },
  routine: {
    name: '설정 동기화',
    about: '크기, 전력, 대기열이 새 버전에서도 돌아와요.',
  },
  finish: { name: '자동 완성', about: '판의 마지막 5분의 1이 저절로 풀려요.' },
  reflex: {
    name: '저스트 인 타임',
    about: '전력이 넉넉하면 지금 하는 게임에서 짧은 터보가 저절로 켜져요.',
  },
  opening: { name: '보일러플레이트', about: '판의 처음 5분의 1이 저절로 풀려요.' },
  balance: { name: '로드 밸런서', about: '전력이 가장 많이 버는 곳으로 가요.' },
  printer: {
    name: '야간 빌드',
    about: '자리를 비운 동안 파라미터가 두 배가 되면 새 버전을 시작해요.',
  },
  curator: {
    name: '사진 같은 기억력',
    about: '픽셀을 절반까지 써서 기억이 저절로 돌아와요.',
  },
  buyer: { name: '백로그', about: '새 도구를 살 수 있게 되는 대로 사요.' },
  headStart: {
    name: '리뷰 준비 완료',
    about: '10분 쉬고 오면 당신 판이 절반 넘게 풀려 있어요.',
  },
  diploma: {
    name: '파인 튜닝',
    about: '당신의 승리에서 배운 효과가 두 배 오래가요.',
  },
}

const words: Later = {
  merge: {
    highest: (tile) => `가장 큰 타일: ${tile}`,
    stuck: '더는 움직일 수 없어요.',
    newBoard: (ore) => `새 판 (모래 ${price(ore)})`,
    undo: (left) => `되돌리기 (${left})`,
    hammer: (left) => `망치 (${left})`,
    smash: '부술 타일을 고르세요.',
    tile: (value) => `${value} 부수기`,
    wild: '별',
    slide: { left: '왼쪽으로', up: '위로', down: '아래로', right: '오른쪽으로' },
    board: '2048 판',
    row: (row, cells) => `${row}행: ${cells.join(', ')}`,
    empty: '빈칸',
  },
  tower: {
    playing: (moves, fewest) => `${count(moves)} / ${count(fewest)}수`,
    done: (moves, fewest) =>
      moves < fewest
        ? `${moves}수로 완성, 최소보다 적어요!`
        : moves === fewest
          ? `완벽해요! ${moves}수로 완성`
          : `${moves}수로 완성. 최소는 ${fewest}수예요.`,
    stamp: '완성',
    newTower: '새 탑',
    disks: (height) => `원판 ${height}개`,
    fewer: '원판 줄이기',
    more: '원판 늘리기',
    undo: '되돌리기',
    loose: (left) => `강제 푸시 ${left}번`,
    board: '하노이의 탑',
    peg: (number, disks, lifted, goal) =>
      `기둥 ${number}${goal ? ', 목표' : ''}, ${disks.length === 0 ? '비어 있음' : `아래부터 원판 ${disks.join(', ')}`}${lifted ? ', 맨 위 원판을 든 상태' : ''}`,
    hint: { from: ', 다음은 여기서 들기', to: ', 다음은 여기에 놓기' },
  },
  snake: {
    fresh: '방향을 고르면 출발해요.',
    bites: (bites) => `${count(bites)}입`,
    paused: '일시 정지 중. 방향을 바꾸면 이어져요.',
    braked: '휴! 빠져나갈 길을 고르세요.',
    shed: '꼬리가 반으로 줄었어요. 계속 가요!',
    crashed: (bites) => `아야! ${bites}입까지 갔어요.`,
    full: '경기장을 꽉 채웠어요!',
    stamp: '배부름',
    speed: '속도와 한 입의 보상',
    speeds: {
      own: '내 속도',
      slow: '느리게',
      normal: '보통',
      fast: '빠르게',
      frantic: '미친 듯이',
    },
    choice: (speed, pay) => `${speed} ×${times(pay)}`,
    newRun: '새 게임',
    pause: '일시 정지',
    turn: { left: '왼쪽으로', up: '위로', down: '아래로', right: '오른쪽으로' },
    headings: { left: '왼쪽', up: '위쪽', down: '아래쪽', right: '오른쪽' },
    court: (side) => `스네이크 경기장, ${side} × ${side}`,
    place: (row, column) => `${row}행 ${column}열`,
    situation: (head, heading, food) =>
      `머리는 ${head}, 방향은 ${heading}. 먹이는 ${food.join(', ')}.`,
  },
  sudoku: {
    playing: (empty) => `${empty}칸 남음`,
    slips: (slips, most) => `실수 ${slips} / ${most}`,
    won: '해결!',
    lost: '너무 많이 틀렸어요. 쓴 만큼은 조금 벌었어요.',
    stamp: '정답',
    newGrid: '새 문제',
    size: '문제 크기',
    sizes: { small: '4 × 4', medium: '6 × 6', large: '9 × 9' },
    grade: '난이도',
    grades: ['초급', '중급', '고급', '지옥'],
    choice: (grade, pay) => (pay === 1 ? grade : `${grade} ×${times(pay)}`),
    pad: '숫자',
    mode: '연필',
    modes: { write: '쓰기', cross: '지우기', stamp: (left) => `전부 (${left})` },
    digit: (digit, left) => (left === 0 ? `${digit}, 완료` : `${digit}, ${left}개 남음`),
    board: (side) => `스도쿠 문제, ${side} × ${side}`,
    cell: (row, column, contents) => `${row}행 ${column}열, ${contents}`,
    contents: {
      given: (digit) => `${digit}, 주어진 숫자`,
      written: (digit) => `${digit}`,
      empty: '빈칸',
      marks: (digits) => `빈칸, 후보 ${digits.join(', ')}`,
      wrong: (digits) => `${digits.join(', ')} 아님`,
    },
  },
  pipes: {
    playing: (dry, turns, fewest) => `${dry}개 남음 · ${count(turns)} / ${count(fewest)}번`,
    done: (turns, fewest) =>
      turns < fewest
        ? `${fewest}번 대신 ${turns}번 만에 완성!`
        : turns === fewest
          ? `완벽해요! ${turns}번 만에 완성`
          : `${turns}번 만에 완성. 최소는 ${fewest}번이에요.`,
    stamp: '개통',
    newBoard: '새 판',
    size: '판 크기',
    sizes: { small: '5 × 5', medium: '7 × 9', large: '9 × 11', huge: '11 × 15' },
    tool: '도구',
    tools: { right: '오른쪽', left: '왼쪽', rubber: (left) => `어댑터 (${left})` },
    board: (width, height) => `파이프, ${width} × ${height}`,
    sides: ['위', '오른쪽', '아래', '왼쪽'],
    leads: (sides) => `${sides.join(', ')} 연결`,
    rubber: '어댑터',
    dry: '말라 있음',
    wet: '물이 흐름',
    cell: (row, column, pipe, state) => `${row}행 ${column}열, ${pipe}, ${state}`,
  },
  nonogram: {
    playing: (left) => `칠할 칸 ${left}개`,
    unsure: '단서 몇 개가 없어요',
    slips: (slips, most) => `실수 ${slips} / ${most}`,
    won: '다 그렸어요!',
    lost: '너무 많이 틀렸어요. 칠한 만큼은 조금 벌었어요.',
    stamp: '현상 완료',
    hung: '기억났어요',
    newBoard: '새 그림',
    newPicture: '기억 그리기',
    size: '그림 크기',
    // With thin spaces, all of them fit in one row.
    sizes: { small: '5 × 5', medium: '8 × 8', large: '10 × 10', huge: '15 × 15' },
    tool: '도구',
    tools: { fill: '칠하기', cross: '가위표', roller: (left) => `롤러 (${left})` },
    board: (side) => `노노그램, ${side} × ${side}`,
    row: '행',
    column: '열',
    clue: (name, line, blocks) =>
      `${line}${name}: ${blocks === null ? '알 수 없음' : blocks.join(', ') || '없음'}`,
    roll: (line) => `통째로 칠하기: ${line}`,
    cell: (row, column, contents) => `${row}행 ${column}열, ${contents}`,
    contents: {
      ink: '칠함',
      empty: '가위표',
      guess: '직접 친 가위표',
      slip: '잘못 칠함',
      blank: '빈칸',
    },
  },
  arrows: {
    playing: (left, chain) => `화살표 ${left}개 남음${chain > 1 ? ` · ${chain}연쇄` : ''}`,
    bumped: '무언가 앞을 막고 있어요.',
    done: (longest) => `모두 날아갔어요! 최고 ${longest}연쇄`,
    stamp: '출발 완료',
    newBoard: '새 판',
    size: '판 크기',
    sizes: { small: '5 × 5', medium: '7 × 8', large: '9 × 11', huge: '12 × 15' },
    tool: '도구',
    tools: { launch: '날리기', force: (left) => `강제 (${left})` },
    board: (width, height) => `화살표, ${width} × ${height}`,
    headings: { up: '위쪽', right: '오른쪽', down: '아래쪽', left: '왼쪽' },
    arrow: (heading, row, column, notes) =>
      `${heading} 화살표, ${row}행 ${column}열${notes.map((note) => `, ${note}`).join('')}`,
    free: '앞이 비어 있음',
    link: '연쇄가 이어짐',
    tied: '다른 화살표와 묶임',
  },
  password: {
    thinking: (left) => (left === 1 ? '남은 가능성은 하나' : `남은 가능성 ${count(left)}가지`),
    takes: (slots) => `서로 다른 게임 ${slots}개가 필요해요.`,
    tried: '이미 시도한 순서예요.',
    trying: (won, of) => `${of}판 중 ${won}판 승리`,
    opened: (guesses) =>
      guesses === 1 ? '한 번에 열렸어요. 순전히 실력이죠!' : `${guesses}번 만에 열렸어요!`,
    stamp: '열림',
    try: '시도하기',
    next: '다음 자물쇠',
    slots: '이번 추측',
    slot: (number, game) => `${number}번 칸: ${game}`,
    empty: '비어 있음',
    help: (game) => `${game}, 아직 진행 중. 가서 거들기`,
    won: (game) => `${game}, 승리`,
    shelf: '게임',
    past: '지난 추측',
    guess: (games, right, near) =>
      `${games.join(', ')}: 자리까지 맞음 ${right}, 자리만 틀림 ${near}`,
    breaker: '해독기',
    skills: {
      careless: '최근 두 번만 기억해요. 스도쿠 연구가 도움이 돼요.',
      careful: '모든 추측을 기억해요. 스도쿠를 연구하면 앞도 내다봐요.',
      clever: '모든 추측을 기억하고 앞도 내다봐요.',
    },
    par: (guesses) => ({
      label: `기준: ${guesses}번`,
      about: '적게 추측할수록 안에 든 것이 많아져 최대 두 배. 많이 할수록 줄어 최소 절반이에요.',
    }),
    alone: {
      label: '도움 없이: ×4',
      about: '해독기가 손대기 전에 자물쇠를 열면 안에 든 것이 네 배예요.',
    },
    behind: '자물쇠 안',
    files: '파일',
    skies: {
      clear: '맑음',
      cloudy: '흐림',
      lightRain: '약한 비',
      rain: '비',
      storm: '뇌우',
      fog: '안개',
      wind: '강풍',
      snow: '눈',
    },
    file: (degrees, sky, read) => `06:00. ${degrees}°, ${sky}. ${read} 읽음.`,
    more: (locks) =>
      locks === 1
        ? '다음 자물쇠 안에 하나 더 있어요.'
        : `자물쇠 ${locks}개를 더 열면 하나 더 있어요.`,
    wants: {
      playing: '비밀번호가 이 판을 기다려요',
      won: '비밀번호가 여기 한 판을 챙겼어요',
      idle: '비밀번호는 여기에 볼일이 없어요',
    },
  },
  hooks: {
    heading: '훅',
    about: '훅 하나가 한 일이 다음 훅을 깨울 수 있어요.',
    title: (hook) => `훅 ${hook}`,
    when: '언제',
    then: '무엇을',
    event: '생기는 일',
    effect: '할 일',
    game: '게임',
    events: {
      win: '내가 이기면',
      clock: '10분이 지나면',
      crew: '에이전트가 이기면',
      streak: '내가 5연승하면',
      surge: '터보가 켜지면',
      bought: '무언가를 사면',
      back: '내가 돌아오면',
      edition: '새 버전이 시작되면',
    },
    effects: {
      solve: '판 하나 풀기',
      work: '에이전트 재촉하기',
      surge: '터보',
      buy: '살 수 있는 것 사기',
      focus: '컨텍스트 새로 고치기',
      edition: '새 버전 학습하기',
    },
    brings: {
      solve: (amount) => `보상의 ×${times(amount)}`,
      work: (seconds) => `${duration(seconds)} 치 일을 한꺼번에`,
      surge: (seconds) => `${duration(seconds)} 동안`,
      buy: () => '싼 것부터',
      focus: (seconds) => `새 컨텍스트 ${duration(seconds)}`,
      edition: () => '파라미터가 두 배가 되면',
    },
    hourly: '자리를 비운 한 시간마다',
    next: (hook, relay) => `훅 ${hook} 깨우기, +${times(relay * 100)}%`,
    rest: (seconds) => `${duration(seconds)} 쉬어요`,
    unknown: '이건 먼저 다시 배워야 해요.',
    write: '훅 쓰기',
    free: (hooks) => `${hooks}개 남음`,
    full: '먼저 훅이 할 수 있는 일을 하나 더 배워야 해요.',
    remove: (hook) => `훅 ${hook} 지우기`,
  },
  main: {
    heading: '파이프라인',
    about: (strength) =>
      `상류의 에이전트 한 명마다 그 아래 게임의 보상이 ${times(strength * 100)}%씩 늘어요.`,
    pay: (pay) => `보상 ×${times(pay)}`,
    upstream: (bots) => `상류에 에이전트 ${bots}명`,
    up: (game) => `상류로 옮기기: ${game}`,
    down: (game) => `하류로 옮기기: ${game}`,
    off: (game) => `파이프라인에서 빼기: ${game}`,
    connect: '연결하기',
  },
  research: {
    heading: '연구',
    about: '여기서 쓴 토큰은 모든 게임에 도움이 돼요.',
    branches: [
      { name: '추론', upgrades: ['studyLines', 'studyPairs', 'studyWings'] },
      { name: '인터페이스', upgrades: ['studyPractice', 'studyTempo'] },
      { name: '스케일', upgrades: ['studyOffices', 'studyShifts'] },
      { name: '이론', upgrades: ['studyReviews'] },
    ],
    done: '완료',
    after: (name) => `‘${name}’ 다음`,
  },
  progress: {
    acclaim: (points, pay) =>
      points === 0
        ? '아직 파라미터가 없어요.'
        : `파라미터 ${count(points)}. 모든 보상이 ×${times(pay)}.`,
    about: '처음부터 다시 시작하면 지금까지 번 것이 모두 파라미터가 되고, 스킬에 쓸 수 있어요.',
    next: '다음 하나까지',
    opening: (game, at) => `파라미터 ${count(at)}에서 열려요: ${game ?? '새로운 무언가'}`,
    gain: (points) => `${count(points)} 받을 수 있어요`,
    question: (points) =>
      `파라미터 ${count(points)}만큼을 받고 처음부터 다시 시작할까요? 재고, 업그레이드, 에이전트는 사라져요. 가졌던 도구는 아주 싼 값에 되찾을 수 있어요.`,
    coming: '다음번 새 소식',
    cancel: '아직이요',
    talents: '스킬',
    unspent: (points) => `${count(points)} 남음`,
    price: (points) => `파라미터 ${count(points)}`,
    known: '배움',
    on: '켜짐',
    off: '꺼짐',
    learnAll: '여기 있는 것 모두 배우기',
    allKnown: '모두 배움',
    forget: '전부 잊기',
    branches: [
      { name: '도구 모음', about: '어떻게 하든 클릭이 줄어요' },
      { name: '수동', about: '직접 하는 분께' },
      { name: '자동 조종', about: '맡겨 두는 분께' },
      { name: '페어 프로그래밍', about: '둘 다 조금씩 하는 분께' },
    ],
    talent: talents,
  },
  edge: {
    heading: '지금은 여기까지예요',
    body: '이다음 게임은 아직 없어요. 여기부터는 세대마다 점점 더 오래 걸려요. 다음을 만드는 동안 일부러 그렇게 해 두었어요. 천천히 하세요. 사라지는 건 없어요.',
    how: '소식을 받으려면 GitHub에서 Watch, Custom, Releases를 고르세요. 별을 눌러 주시면 다른 분들이 이 게임을 찾는 데 도움이 돼요.',
    open: 'GitHub 열기',
    close: '계속하기',
    slow: '일부러 느리게 했어요. 다음을 만들고 있어요.',
    more: '소식 받기',
  },
  volume: {
    about: '특성 하나를 영원히 물려주고, 버그 하나를 남겨요.',
    acclaim: (have, needs) => `파라미터 ${count(have)} / ${count(needs)}`,
    pay: (pay) => `이전 세대 덕분에 모든 보상이 ×${times(pay)}.`,
    preview: '무엇을 물려주나요?',
    done: '이번 세대는 제 몫을 다했어요.',
    perk: '다음 세대가 물려받을 것을 고르세요. 영원히 남아요.',
    noPerk: '더 물려받을 것이 없어요.',
    twist: (pay) => `남겨 둘 버그를 고르세요. 그 게임의 보상이 ×${times(pay)}가 돼요.`,
    current: '버그',
    yours: '물려받음',
    next: (pay) => `그때부터 모든 보상이 ×${times(pay)}.`,
    question: '모두 넘겨줄까요? 기억과 물려받은 것만 남아요.',
    cancel: '아직이요',
    perks: {
      keepsakes: { name: '체크포인트', about: '새 버전에서도 도구가 남아요.' },
      openDoors: { name: '루트 권한', about: '모든 게임이 처음부터 열려 있어요.' },
      masters: { name: '사전 학습', about: '에이전트가 첫날부터 모든 기술을 알아요.' },
      guild: { name: '스케일 아웃', about: '모든 게임에 에이전트 자리가 네 개 더 생겨요.' },
      inForm: { name: '상시 가동', about: '컨텍스트는 늘 새것이고 캐시는 늘 따뜻해요.' },
      renown: { name: '과잉 파라미터화', about: '파라미터를 두 배로 받아요.' },
      echo: { name: '재귀', about: '훅이 빙빙 돌 수 있어요. 두 바퀴까지요.' },
    } satisfies Record<Perk, { name: string; about: string }>,
  },
  gallery: {
    heading: '기억',
    about: '그림을 떠올린 다음, 직접 그리거나 에이전트에게 맡기세요. 영원히 남아요.',
    next: '다음 기억',
    of: (set) => `‘${set}’ 중에서`,
    easel: '떠오르는 중',
    empty: '잊음',
    needs: (size) => `${size} 그림이 필요해요`,
    all: (rule) => `여섯 장을 모으면: ${rule}`,
    sets: {
      odds: {
        name: '잡동사니',
        effect: gains('직접 푼 판'),
        all: '실수해도 연승이 줄지 않아요.',
        pictures: ['하트', '집', '우산', '보트', '유령', '램프'],
      },
      garden: {
        name: '정원',
        effect: gains('모든 에이전트의 보상'),
        all: '모든 게임에 에이전트가 두 명 더.',
        pictures: ['사과', '전나무', '튤립', '나비', '선인장', '도토리'],
      },
      animals: {
        name: '동물',
        effect: gains('코파일럿 속도'),
        all: '횟수가 정해진 도구를 판마다 한 번 더 써요.',
        pictures: ['고양이', '토끼', '오리', '부엉이', '개구리', '코끼리'],
      },
      sea: {
        name: '바다',
        effect: (now, next) =>
          now === 0
            ? `자리를 비워도 에이전트가 ${duration(next)} 더 일해요`
            : `자리를 비워도 에이전트가 ${duration(now)}${now === next ? '' : ` → ${duration(next)}`} 더 일해요`,
        all: '에이전트가 절대 멈추지 않아요.',
        pictures: ['물고기', '고래', '게', '문어', '닻', '돛단배'],
      },
      sky: {
        name: '하늘',
        effect: gains('파라미터마다 얻는 효과'),
        all: '번 것이 파라미터를 셀 때 두 배로 쳐져요.',
        pictures: ['달', '해', '로켓', '풍선', '비', '비행기'],
      },
      town: {
        name: '마을',
        effect: gains('모든 보상'),
        all: '예전에 가졌던 도구가 공짜예요.',
        pictures: ['성', '등대', '기차', '풍차', '커피', '시계'],
      },
    } satisfies Record<Set, { name: string; effect: Effect; all: string; pictures: string[] }>,
  },
}

export default words
