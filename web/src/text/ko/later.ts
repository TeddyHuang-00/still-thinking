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
  streak: { name: '연승', about: '연승 점수 1점마다 내 보상이 5%씩 올라요. 최대 ×2.' },
  rested: {
    name: '새 컨텍스트',
    about:
      '마지막 수를 둔 지 1분 뒤부터 8초 쉴 때마다 내 보상이 4배가 되는 시간이 1초씩 쌓여요. 최대 1시간이에요.',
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
    about:
      '처음 네 게임을 열고 시작해요. 시작할 때 열린 각 기본 게임에 에이전트가 최소 둘씩 있어요.',
  },
  foreman: {
    name: '자동 수락',
    about:
      '도구를 빼고 업그레이드만 자동으로 사요. 한 단계에 드는 비용이 각 자원 보유량의 10% 이하여야 해요.',
  },
  longHaul: { name: '밤샘 작업', about: '캐시가 하루에 걸쳐 ×13까지 계속 데워져요.' },
  apprentices: {
    name: '퓨샷',
    about:
      '이길 때마다 그 게임의 에이전트 보상이 2.5배가 되는 시간이 1시간씩 늘어요. 최대 8시간이에요.',
  },
  sharedNotes: {
    name: '공유 컨텍스트',
    about: '당신이 이기면 그 게임의 에이전트가 1분 동안 버는 만큼을 더 받아요.',
  },
  rounds: {
    name: '컨텍스트 전환',
    about: '한 번 이기면 다음에 이길 때까지 다른 게임에서 직접 번 보상이 두 배가 돼요.',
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
  bulk: {
    name: '모두 수락',
    about: '살 수 있는 걸 한 번에 사요. 도구부터 사고 대기 중인 도구를 살 몫은 남겨 둬요.',
  },
  routine: {
    name: '설정 동기화',
    about: '크기, 전력, 대기열이 새 버전에서도 돌아와요.',
  },
  finish: {
    name: '자동 완성',
    about: '직접 플레이하면 마지막 20%를 도와줘요. 기본 게임 중 2048과 스네이크는 제외돼요.',
  },
  reflex: {
    name: '저스트 인 타임',
    about: '짧은 터보 비용이 남은 전력의 10% 이하면 지금 하는 게임에서 자동으로 켜져요.',
  },
  opening: {
    name: '보일러플레이트',
    about: '직접 플레이하면 처음 20%를 도와줘요. 기본 게임 중 2048과 스네이크는 제외돼요.',
  },
  balance: {
    name: '로드 밸런서',
    about: '직접 플레이할 땐 내 판부터 전원을 연결해요. 남은 콘센트는 많이 버는 팀부터 써요.',
  },
  printer: {
    name: '야간 빌드',
    about:
      '자리를 비우거나 10분간 쉬면 파라미터를 두 배 이상으로 늘릴 수 있을 때 새 버전을 자동으로 시작해요. 다음 세대 목표에 도달하면 멈춰요.',
  },
  curator: {
    name: '사진 같은 기억력',
    about: '픽셀을 절반까지 써서 기억이 저절로 돌아와요.',
  },
  buyer: {
    name: '백로그',
    about: '싼 도구부터 자동으로 사요. 대기 중인 도구를 살 몫은 남겨 둬요.',
  },
  headStart: {
    name: '리뷰 준비 완료',
    about: '10분 이상 자리를 비우면 기본 게임마다 60%까지 풀어 봐요. 2048과 스네이크는 제외돼요.',
  },
  diploma: {
    name: '파인 튜닝',
    about:
      '이제 이길 때마다 에이전트 보상이 2.5배가 되는 시간이 2시간씩 늘어요. 최대 16시간이에요.',
  },
}

const words: Later = {
  merge: {
    lastTile: '마지막 타일은 남겨 둬야죠. 그래야 밀 게 있잖아요.',
    owed: (value) => ({
      label: `갚을 실리콘 ${price(value)}`,
      about: '되돌려도 받은 실리콘은 그대로예요. 이번 판에서 다음에 합쳐서 번 돈으로 먼저 갚아요.',
    }),
    highest: (tile) => `가장 큰 타일: ${tile}`,
    stuck: '더는 밀 수 없어요.',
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
    playing: (moves, fewest) => `${count(moves)}수 · 목표 ${count(fewest)}수`,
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
    paused: '일시 정지 중. 빈칸 쪽으로 움직이면 다시 출발해요.',
    braked: '휴! 빠져나갈 길을 고르세요.',
    shed: '꼬리는 또 자라요. 방향을 고르고 한 입 더!',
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
    playing: (dry, turns, fewest) =>
      `${dry}칸 남음 · 회전 ${count(turns)}회 · 목표 ${count(fewest)}회`,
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
    unmark: '가위표를 한 번 더 눌러 직접 그린 표시를 지우세요.',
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
    pick: (empty, slots) =>
      empty === slots
        ? `서로 다른 게임 ${slots}개를 칸마다 하나씩 고르세요`
        : `게임을 ${empty}개 더 고르세요`,
    ready: '이거일지도 몰라요. 시도해 보세요!',
    waiting: (left) =>
      left === 0
        ? '모두 이겼어요. 이제 자물쇠의 답을 들어 봐요'
        : `${left}승 남았어요. 판을 열어 거들어 보세요!`,
    answer: (right, near) =>
      right + near === 0
        ? '하나도 안 들어 있어요. 그것도 단서예요.'
        : `제자리 ${right}개, 자리 바꿀 것 ${near}개`,
    takes: (slots) => `서로 다른 게임 ${slots}개가 필요해요.`,
    tried: '이미 시도한 순서예요.',
    opened: (guesses) =>
      guesses === 1 ? '한 번에 열렸어요. 순전히 실력이죠!' : `${guesses}번 만에 열렸어요!`,
    stamp: '열림',
    try: '시도하기',
    next: '다음 자물쇠',
    slots: '이번 추측',
    slot: (number, game) => `${number}번 칸: ${game}`,
    sticky: (number, game) => `${number}번 칸: ${game}, 메모지에 적혀 있어요`,
    out: (game, slot) => `${game}, ${slot}번 칸은 아님`,
    empty: '비어 있음',
    help: (game) => `${game}, 아직 승리 없음. 판 열기`,
    won: (game) => `${game}, 승리`,
    shelf: '게임',
    past: '지난 추측',
    guess: (games, right, near) => `${games.join(', ')}: 제자리 ${right}개, 자리 바꿀 것 ${near}개`,
    legend: { right: '제자리', near: '자리 바꿀 것' },
    fill: '자동 완성',
    left: (codes) => ({
      label: `${count(codes)}가지 남음`,
      about: '자물쇠가 지금까지 한 말과 어긋나지 않는 순서의 수예요. 그중 하나가 정답이에요.',
    }),
    inside: (moves) => ({
      label: `자물쇠 안: ${count(moves)}수`,
      about: '다음 시도에 열리면 비밀번호에 든 게임의 에이전트가 저마다 이만큼을 단숨에 둬요.',
    }),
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
    wants: {
      win: '비밀번호에 여기서의 1승이 필요해요',
      merge: (tile) => `비밀번호에 ${tile} 이상의 타일이 필요해요`,
      snake: (bites) => `비밀번호에 ${bites}입이 더 필요해요`,
      won: '여기서의 1승은 비밀번호가 챙겼어요',
      idle: '비밀번호는 여기에 볼일이 없어요',
    },
  },
  reversi: {
    yours: '당신 차례예요',
    duel: (version) => `버전 ${version} 대 버전 ${version - 1}. 언제든 끼어들어도 돼요.`,
    thinking: (version) => `버전 ${version}, 아직 생각 중`,
    passed: (version) => `버전 ${version}, 둘 곳 없음. 다시 당신 차례예요.`,
    stuck: (version) => `둘 곳이 없어요. 버전 ${version} 차례가 이어져요.`,
    won: (yours, theirs) => `${yours} 대 ${theirs}, 이겼어요!`,
    lost: (yours, theirs) => `${yours} 대 ${theirs}. 역시 구관이 명관이네요.`,
    drawn: (each) => `${each} 대 ${each}. 사이좋게 비겼어요.`,
    stamps: { won: '승리', lost: '패배', drawn: '무승부' },
    next: '다음 판',
    undo: (left) => `무르기 (${left})`,
    hinted: (square) => `${square}, 이 버전이라면 여기`,
    you: '내 돌',
    them: '상대 돌',
    empty: '빈칸',
    turns: (discs) => `${discs}개 뒤집기`,
    score: (yours, theirs) => `내 돌 ${yours}개, 상대 돌 ${theirs}개`,
    plays: (version) => `버전 ${version}에게 맡기기`,
    styles: {
      any: '빈자리만 있으면 아무 데나 놓아요.',
      many: '언제나 가장 많이 뒤집는 자리에 놓아요.',
      corners: '구석을 사랑해요. 구석 돌은 아무도 못 뒤집거든요.',
      ahead: '몇 수 앞을 내다봐요.',
    },
    opponent: '상대',
    tally: (won, played) => `${count(played)}판 중 ${count(won)}판 승리`,
    worth: '돌 하나는 상대의 1초 수입',
    about: '이기면 빈칸을 포함해 모든 칸의 몫을 받아요. 비기거나 져도 내 돌만큼은 받아요.',
    prize: (version) => `버전 ${version}에게서 받은 것`,
  },
  life: {
    empty: '심지 않으면 여기엔 아무것도 자라지 않아요.',
    left: (cells) => `지금 시작하거나 세포를 ${cells}개 더 놓으세요.`,
    ready: '다 놓았어요. 이제 알아서 살라고 하세요!',
    running: (step, of, alive) => `${of}단계 중 ${step}단계, 생존 ${alive}`,
    over: (alive, steps) =>
      alive === 0 ? '아무도 살아남지 못했어요.' : `${steps}단계 뒤, 생존 ${alive}`,
    start: '키우기',
    stop: '멈추기',
    edit: '처음으로',
    clear: '비우기',
    again: '근무 중인 무리',
    hire: '이들로 교체',
    hired: '출근 완료!',
    noCrew: '생존자 없음',
    cell: (game) => `${game} 세포`,
    empties: '빈칸',
    colours: '다음 세포의 색',
    gardener: {
      label: '정원사',
      about: '근무 중인 무리에서 세포 한두 개를 옮기거나 더하고, 행운을 빌어요.',
    },
    seeds: (cells, more) => ({
      label: `세포 ${cells}개`,
      about: more
        ? `마지막에 ${more}개가 살아 있으면 하나 더 놓을 수 있어요.`
        : '더는 놓을 수 없어요. 세포에게도 공간이 필요하거든요.',
    }),
    hand: (percent) => ({
      label: `생존 하나: +${times(percent)}%`,
      about: `일하는 세포 하나당 해당 게임 에이전트의 수입이 ${times(percent)}% 늘어요. 살아남은 세포 수가 근무 중인 세포 수 이상이면 자동으로 교대해요. 더 적어도 직접 채용할 수 있어요.`,
    }),
    work: '근무 중',
    nobody: '아직 아무도 없어요.',
    cells: (cells) => `${cells}개`,
    more: (percent) => `+${times(percent)}%`,
    best: (alive) => `최다 생존 기록: ${alive}개`,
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
    question: (gain, tools) =>
      `${gain}만큼 받고 처음부터 다시 시작할까요? 자원, 에이전트, 업그레이드는 초기 상태로 돌아가고 배운 스킬은 남아요. ${tools}`,
    tools: {
      discount: '보유했던 도구는 할인된 가격으로 다시 살 수 있어요.',
      free: '보유했던 도구는 무료로 다시 받을 수 있어요.',
      keep: '보유했던 도구는 그대로 남아요.',
    },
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
    refund: (price, repeat) =>
      `모든 스킬과 그동안 쌓인 스킬 보너스를 초기화할까요? ${price}만큼 돌려받아요. ${repeat ? '언제든지 다시 초기화할 수 있어요.' : '버전마다 한 번만 초기화할 수 있어요.'}`,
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
    twist: (pay, later) =>
      `남겨 둘 버그를 고르세요. 앞으로도 아무도 안 고쳐요. 그 게임의 보상은 다음 버그가 생길 때까지 ×${times(pay)}, 그 뒤로는 ×${times(later)}.`,
    noTwist: '모든 게임에 버그가 있어요. 더 망가뜨릴 것이 없어요.',
    born: '타고난 것들',
    current: '버그',
    yours: '물려받음',
    next: (pay) => `그때부터 모든 보상이 ×${times(pay)}.`,
    reset:
      '다음 세대에 넘길까요? 자원, 업그레이드, 에이전트, 도구는 처음부터 다시 모아야 해요. 스킬과 파라미터도 초기화돼요.',
    stays: '기억, 스티커, 물려받은 특성과 버그는 남아요.',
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
  howTo: {
    merge: {
      cards: [
        '모든 타일을 한꺼번에 미세요. 새 판을 열려면 모래가 들어요.',
        '같은 숫자끼리 합치면 실리콘을 벌어요. 숫자가 클수록 두둑해져요.',
        (goal) => `${goal}부터는 이번 판 최고 숫자를 경신할 때마다 1승이에요. 쭉 가 볼까요?`,
      ],
      mouse: [['드래그', '밀기']],
      keys: [
        ['←↑↓→ / WASD', '밀기'],
        ['N', '새 판'],
      ],
      touch: [['스와이프', '밀기']],
    },
    tower: {
      cards: [
        '가장 큰 원반이 맨 아래에 오도록 탑 전체를 표시된 기둥에 옮기세요.',
        '맨 위에서 집어 빈 기둥이나 더 큰 원반 위에 놓으세요. 도구가 있으면 예외도 있어요.',
        '적게 옮길수록 칩을 더 받아요. 목표를 넘겨도 끝까지 할 수 있어요.',
      ],
      mouse: [['기둥을 차례로 클릭하거나 드래그', '들고, 놓기']],
      keys: [
        ['digits', '기둥에서 들거나 놓기'],
        ['N', '새 탑'],
      ],
      touch: [['기둥을 차례로 탭하거나 드래그', '들고, 놓기']],
    },
    snake: {
      cards: [
        '방향을 정하면 출발해요. ‘내 속도’에서는 한 칸씩 움직여요. 바로 뒤로 돌 수는 없어요.',
        '먹을수록 몸이 길어지고 전력도 더 받아요. 몸통과 막힌 벽을 피해요. 부딪혀도 모은 전력은 그대로예요.',
        (goal) => `한 판에서 ${goal}입 먹을 때마다 1승이에요. 판을 꽉 채우면 1승 더!`,
      ],
      mouse: [
        ['드래그', '방향'],
        ['클릭', '일시 정지, 끝나면 새 판'],
      ],
      keys: [
        ['←↑↓→ / WASD', '방향'],
        ['스페이스', '일시 정지, 끝나면 새 판'],
        ['N', '새 게임'],
      ],
      touch: [
        ['스와이프', '방향'],
        ['탭', '일시 정지, 끝나면 새 판'],
      ],
    },
    sudoku: {
      cards: [
        '모든 가로줄과 세로줄에 각 숫자를 한 번씩 넣으세요.',
        '굵은 선으로 둘러싸인 상자도 마찬가지예요. 빈칸을 고른 뒤 숫자를 고르세요.',
        '세 번 틀리면 끝나요. 지우개로 지운 실수는 세지 않아요. 찍지 않아도 풀 수 있어요.',
      ],
      mouse: [['클릭', '칸 고르기']],
      keys: [
        ['←↑↓→', '이동'],
        ['digits', '쓰기'],
        ['N', '새 문제'],
      ],
      touch: [['탭', '칸을 고르고 숫자 고르기']],
    },
    pipes: {
      cards: [
        '타일을 돌려 수원에서 모든 칸까지 물을 보내세요.',
        '관의 끝을 맞추세요. 위아래로는 관이 뻗어 나갈 수 없으니 거기서 시작해 보세요.',
        '적게 돌릴수록 보상이 커져요.',
      ],
      mouse: [['클릭', '타일 돌리기']],
      keys: [
        ['←↑↓→', '이동'],
        ['Enter', '돌리기'],
        ['N', '새 판'],
      ],
      touch: [['탭', '타일 돌리기']],
    },
    nonogram: {
      cards: [
        '숫자는 이어서 칠할 칸 수예요. 행과 열마다 적힌 순서대로 보세요.',
        '덩어리 사이는 한 칸 이상 비워요. 가위표는 선택이에요. 한 번 더 표시하면 지워져요.',
        '세 칸을 잘못 칠하면 끝나요. 지우개로 지운 실수는 빼고요.',
      ],
      mouse: [
        ['클릭 또는 드래그', '선택한 도구 사용'],
        ['오른쪽 클릭', '칠하기와 가위표를 한 번만 바꾸기'],
      ],
      keys: [
        ['←↑↓→', '이동'],
        ['Enter', '선택한 도구 사용'],
        ['X', '가위표 표시 또는 해제'],
        ['N', '새 그림'],
      ],
      touch: [
        ['탭', '선택한 도구 사용'],
        ['길게 누르기', '칠하기와 가위표를 한 번만 바꾸기'],
      ],
    },
    arrows: {
      cards: [
        '화살촉 방향으로 화살표를 날려서 판을 비우세요.',
        '먼저 길을 비우세요. 막힌 화살표를 날리면 연쇄가 끊길 수 있어요.',
        '방금 길이 열린 화살표를 날려 연쇄를 이으세요. 이어질수록 보상이 커져요.',
      ],
      mouse: [['클릭', '날리기']],
      keys: [
        ['←↑↓→', '이동'],
        ['Enter', '날리기'],
        ['N', '새 판'],
      ],
      touch: [['탭', '날리기']],
    },
    password: {
      cards: [
        '게임 순서를 맞혀 보세요. 한 칸에 하나씩, 같은 게임은 한 번만! 자물쇠가 열리면 해당 게임의 에이전트들이 일을 한꺼번에 해치워요.',
        '답을 제출하면 고른 게임마다 한 번씩 이겨야 해요. 에이전트에게 맡겨도 되고 직접 판을 열어 먼저 이겨도 돼요.',
        '게임과 위치가 모두 맞은 개수, 게임만 맞고 위치는 틀린 개수를 알려 줘요. 뭐가 맞았냐고요? 그건 영업 비밀이에요.',
      ],
      mouse: [
        ['클릭', '칸을 고르고 게임 고르기'],
        ['드래그', '게임 옮기기'],
        ['판 클릭', '열어서 직접 이기기'],
      ],
      keys: [
        ['digits', '게임 넣기'],
        ['←→', '칸 고르기'],
        ['Enter', '시도'],
        ['Backspace / Del', '게임 빼기'],
        ['N', '정답을 맞히면 다음 자물쇠로'],
      ],
      touch: [
        ['탭', '칸을 고르고 게임 고르기'],
        ['판 탭', '열어서 직접 이기기'],
      ],
    },
    reversi: {
      cards: [
        '내 돌을 새로 놓아 상대 돌을 내 돌 사이에 가두세요. 가로, 세로, 대각선 모두 빈틈없이 한 줄이면 돼요.',
        '가둔 돌은 모두 뒤집혀요. 놓을 곳이 없으면 자동으로 차례를 넘겨요. 둘 다 못 두면 돌이 많은 쪽이 이겨요.',
        '내 돌 하나당 상대가 1초 동안 번 만큼 받아요. 이기면 빈칸까지 싹쓸이!',
      ],
      mouse: [
        ['클릭', '돌 놓기'],
        ['마우스 올리기', '뒤집힐 돌 보기'],
      ],
      keys: [
        ['←↑↓→', '이동'],
        ['Enter', '돌 놓기'],
        ['N', '다음 판'],
      ],
      touch: [['탭', '돌 놓기']],
    },
    life: {
      cards: [
        '세포 하나만 놓아도 시작할 수 있어요. 같은 색으로 한 번 더 누르면 지워지고 다른 색으로 누르면 색이 바뀌어요.',
        '이웃은 둘이나 셋이 딱 좋아요. 더 적으면 외로워서, 더 많으면 치여서 죽어요. 빈칸에 이웃이 딱 셋이면 새 세포가 태어나요.',
        '100단계까지 살아남은 세포는 해당 게임의 에이전트를 도울 수 있어요. 지금 일하는 세포만큼만 살아남아도 면접 없이 바로 채용!',
      ],
      mouse: [['클릭', '세포 놓기, 색 바꾸기, 지우기. 실행 중에는 처음 배치로 돌아가기']],
      keys: [
        ['←↑↓→', '이동'],
        ['digits', '색 고르기'],
        ['Enter', '세포 놓기, 색 바꾸기, 지우기. 실행 중에는 처음 배치로 돌아가기'],
        ['S', '키우기, 멈추기'],
      ],
      touch: [['탭', '세포 놓기, 색 바꾸기, 지우기. 실행 중에는 처음 배치로 돌아가기']],
    },
  },
}

export default words
