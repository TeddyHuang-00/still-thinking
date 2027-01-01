import type { Plain } from '../plain'
import { count, duration, times } from '../format'
import { multiplies } from '.'

const robot = { name: '로봇 부르기' }
const next = { name: '쉬지 않고' }
/** For upgrades whose every level is different. */
const levels =
  (...each: string[]) =>
  (now: number) =>
    each[now] ?? ''

/** Korean for those who have never written a line of code. */
const words: Plain = {
  words: [
    [/버전마다 한 번만 초기화할 수 있어요\./g, '라운드마다 한 번만 초기화할 수 있어요.'],
    // What follows a word depends on its last sound.
    [/에이전트가/g, '로봇이'],
    [/에이전트를/g, '로봇을'],
    [/에이전트는/g, '로봇은'],
    [/에이전트와/g, '로봇과'],
    [/에이전트/g, '로봇'],
    [/코파일럿/g, '짝꿍'],
    [/훅/g, '약속'],
    [/파이프라인/g, '협동 작업'],
    [/파라미터/g, '점수'],
    [/토큰/g, '영감'],
    [/대역폭/g, '물'],
    [/대기열/g, '장보기 목록'],
    [/터보/g, '전력 질주'],
    [/반도체 공장/g, '칩 공장'],
    [/교환국/g, '펌프장'],
    [/지난 버전/g, '지난 라운드'],
    [/버전 (\d+)/g, '$1라운드 로봇'],
  ],
  text: {
    steps: {
      page: '성장',
      edition: (number) => `${number}라운드`,
      newEdition: '새 라운드 시작하기',
    },
    stock: { flow: '물' },
    shop: {
      buyAll: (things) => `모두 사기 (${things})`,
      upgrades: {
        minesCrew: robot,
        mergeCrew: robot,
        towerCrew: robot,
        snakeCrew: robot,
        sudokuCrew: robot,
        pipesCrew: robot,
        nonogramCrew: robot,
        arrowsCrew: robot,
        minesNext: next,
        mergeNext: next,
        towerNext: next,
        snakeNext: next,
        sudokuNext: next,
        pipesNext: next,
        nonogramNext: next,
        arrowsNext: next,
        mergeRescue: { name: '대청소' },
        towerGrip: { name: '억센 손' },
        towerLoose: { name: '반칙 허용' },
        snakeYield: { name: '더 큰 배터리' },
        snakeBrake: { name: '급브레이크' },
        snakeSkin: { name: '두꺼운 가죽' },
        snakeOpen: { name: '열린 벽' },
        snakeReach: { name: '긴 혀' },
        nights: { name: '야간 근무' },
        overtime: { name: '새 배터리' },
        calendar: { name: '황금기' },
        habits: {
          name: '챙겨 둔 가방',
          tip: '이제 라운드마다 모이는 대로 도구가 돌아와요. 이건 영원히 남아요.',
        },
        sudokuYield: { name: '번뜩이는 머리' },
        sudokuLast: { name: '마지막 한 칸' },
        sudokuDominoes: { name: '도미노' },
        sudokuStamp: { name: '도장' },
        studyLines: { name: '집중' },
        studyPairs: { name: '다시 생각하기' },
        studyWings: { name: '멀리 내다보기' },
        studyPractice: { name: '날랜 손가락' },
        studyTempo: { name: '재빠른 짝꿍' },
        studyOffices: { name: '일손 늘리기' },
        studyShifts: { name: '기름칠' },
        studyReviews: { name: '경험의 힘' },
        pipesTurn: { name: '양방향' },
        pipesSnug: { name: '딱 맞춤' },
        pipesWorks: { name: '더 큰 수도' },
        pipesThrift: { name: '가벼운 손길' },
        pipesPressure: { name: '홍수' },
        nonogramYield: { name: '더 가는 붓' },
        nonogramLines: { name: '꽉 찬 줄' },
        nonogramRunning: { name: '번지는 물감' },
        nonogramStart: { name: '밑그림' },
        arrowsYield: { name: '더 큰 신호' },
        arrowsTrace: { name: '탁 트인 시야' },
        arrowsFlush: { name: '다 함께' },
        arrowsGrace: { name: '봐주기' },
        arrowsChain: { name: '더 긴 연쇄' },
        arrowsBuffer: { name: '두 번째 기회' },
        arrowsForce: { name: '밀기' },
        hookEffects: {
          name: '새로운 재주',
          effect: levels(
            '약속이 로봇에게 야근을 시켜요',
            '약속이 전력 질주를 시작해요',
            '약속이 장을 봐요',
            '약속이 기운을 되찾아 줘요',
            '약속이 새 라운드를 시작해요',
          ),
        },
        hookEvents: {
          name: '밝은 귀',
          effect: levels(
            '약속이 로봇의 승리를 알아채요',
            '약속이 5연승을 알아채요',
            '약속이 전력 질주를 알아채요',
            '약속이 구매를 알아채요',
            '약속이 당신이 돌아온 걸 알아채요',
            '약속이 새 라운드를 알아채요',
          ),
        },
        hookGain: { name: '힘센 약속', effect: multiplies('모든 약속') },
        hookRelay: { name: '연쇄 반응' },
        mainStrength: { name: '팀워크' },
        reversiHint: { effect: () => '내 로봇이라면 어디에 둘지 보여 줘요' },
        reversiHelper: { effect: () => '내 로봇이 혼자서 둬요' },
      },
    },
    bots: {
      momentum: (multiplier) => `몸이 풀림 ×${times(multiplier)}`,
      trained: (seconds) => `당신에게 배운 효과 ${duration(seconds)}`,
    },
    power: { balanced: '가장 많이 버는 곳으로 알아서 가요' },
    chips: {
      focus: (seconds) => ({
        label: `기운 가득 ${duration(seconds)}`,
        about: '푹 쉬었네요. 이 시간 동안 당신 판의 보상이 ×4예요.',
      }),
      twist: (name, about) => ({ label: `별난 점: ${name}`, about }),
      grace: (taps) => ({
        label: `봐주기 ${taps}번`,
        about: '가로막힌 화살표를 눌러도 연쇄가 끊기지 않는 남은 횟수예요.',
      }),
      solved: (boards) => ({
        label: `${count(boards)}판 완료`,
        about: '지금까지 모든 라운드에서 깬 판 수예요. 짝꿍이 깬 판도 포함해요.',
      }),
      brakes: (stops) => ({
        label: `브레이크 ${stops}번`,
        about: '부딪히기 직전에 멈출 수 있는 남은 횟수예요. 새로 시작하면 다시 채워져요.',
      }),
      skins: (skins) => ({
        label: `여분 목숨 ${skins}개`,
        about:
          '이번 판에 남은 복구 횟수예요. 움직일 수 있을 때까지 꼬리가 짧아져도 한 입당 보상은 그대로예요.',
      }),
    },
    away: {
      versions: (versions) => `그사이 새 라운드가 ${versions}번 시작됐어요.`,
    },
    twists: {
      mines: { name: '끝이 없는 땅' },
      merge: { name: '둘씩 둘씩' },
      tower: { name: '짧은 걸음' },
      snake: { name: '뒤바뀜' },
      sudoku: { name: '규칙 하나 더' },
      pipes: { name: '뒤로 돌아서' },
      nonogram: { name: '잃어버린 단서' },
      arrows: { name: '단짝' },
    },
  },
  later: {
    reversi: {
      hinted: (square) => `${square}, 내 로봇이라면 여기`,
      worth: '돌 하나는 그 로봇의 1초 수입',
      duel: (version) => `${version}라운드 로봇 대 지난 라운드 로봇. 언제든 끼어들어도 돼요.`,
    },
    tower: { loose: (left) => `반칙 ${left}번` },
    arrows: { tools: { force: (left) => `밀기 (${left})` } },
    hooks: {
      events: { edition: '새 라운드가 시작되면' },
      effects: { focus: '기운 되찾기', edition: '새 라운드 시작하기' },
      brings: { focus: (seconds) => `기운 가득 ${duration(seconds)}` },
      write: '약속 정하기',
    },
    research: {
      branches: { 0: { name: '생각' }, 1: { name: '손맛' }, 2: { name: '로봇' } },
    },
    progress: {
      branches: {
        0: { name: '편하게' },
        1: { name: '직접' },
        2: { name: '맡기기' },
        3: { name: '나란히' },
      },
      talent: {
        rested: { name: '푹 쉬기' },
        nerve: { name: '안전망' },
        secondNature: {
          name: '한 번 더',
          about: '신관, 망치, 브레이크 같은 도구를 판마다 한 번 더 써요.',
        },
        virtuoso: { name: '물오른 솜씨' },
        momentum: { name: '몸풀기' },
        nightShift: { name: '올빼미' },
        foreman: { name: '용돈' },
        longHaul: { name: '밤샘', about: '로봇이 하루에 걸쳐 ×13까지 계속 몸을 풀어요.' },
        apprentices: { name: '솔선수범' },
        sharedNotes: { name: '노트 나눠 보기' },
        rounds: { name: '기분 전환' },
        openLessons: {
          name: '공개 수업',
          about: '당신이 이기면 모든 게임의 로봇이 배워요.',
        },
        growth: { name: '한 단계 위로' },
        bulk: { name: '모두 사기' },
        routine: {
          name: '늘 하던 대로',
          about: '크기, 전력, 장보기 목록이 새 라운드에서도 돌아와요.',
        },
        finish: { name: '막판 스퍼트' },
        reflex: { name: '번쩍' },
        opening: { name: '도움닫기' },
        balance: { name: '살림꾼' },
        printer: {
          name: '자는 동안에',
          about:
            '자리를 비우거나 10분간 쉬면 점수를 두 배 이상으로 늘릴 수 있을 때 새 라운드를 자동으로 시작해요. 다음 세대 목표에 도달하면 멈춰요.',
        },
        buyer: { name: '충동구매' },
        headStart: { name: '어서 와요' },
        diploma: { name: '몸에 밴 배움' },
      },
    },
    volume: {
      about: '특성 하나를 영원히 물려주고, 별난 점 하나를 남겨요.',
      twist: (pay, later) =>
        `물려줄 별난 점을 고르세요. 고쳐지지 않아요. 그 게임의 보상은 다음 별난 점이 생길 때까지 ×${times(pay)}, 그 뒤로는 ×${times(later)}.`,
      noTwist: '모든 게임이 별나요. 더 별날 수는 없어요.',
      stays: '기억, 스티커, 물려받은 특성과 별난 점은 남아요.',
      current: '별난 점',
      perks: {
        keepsakes: { name: '기념품', about: '새 라운드에서도 도구가 남아요.' },
        openDoors: { name: '열린 문' },
        masters: { name: '타고난 고수' },
        guild: { name: '대식구' },
        inForm: {
          name: '최상의 상태',
          about: '당신은 늘 기운 가득하고, 로봇은 늘 몸이 풀려 있어요.',
        },
        renown: { name: '두 배의 명성' },
        echo: { name: '메아리' },
      },
    },
  },
  album: {
    stamps: {
      myMachine: { how: '로봇 부르기.' },
      shipIt: { how: '새 라운드 시작하기.' },
      speedrun: { how: '라운드를 10분 안에 끝내기.' },
      allOfThem: { how: '한 라운드에서 게임 7개 풀기.' },
      ifThisThenThat: { how: '약속 정하기.' },
      boomer: { how: '리버시에서 지난 라운드의 로봇 이기기.' },
      groundhogDay: { how: '새 라운드를 100번 시작하기.' },
      plotTwist: { how: '모든 별난 점으로 세대 끝내기.' },
      fridayDeploy: { how: '금요일에 새 라운드 시작하기.' },
      tableFlip: { how: '거의 얻는 것 없이 새 라운드 시작하기.' },
    },
    sheets: { 0: { perk: '라운드마다 모래 5,000으로 시작해요.' } },
    figures: {
      spans: { edition: '이번 라운드' },
      quickest: '가장 빠른 라운드',
      first: '라운드',
      editions: '이번 세대의 라운드',
      finished: (editions) => `지금까지 끝낸 라운드 ${count(editions)}번`,
    },
  },
  menu: {
    story:
      '답을 기다리는 모든 분께. AI가 생각하는 동안 퍼즐 몇 개 풀어 보세요. 로봇에게 맡겨도 좋고요.',
    save: { versus: { parameters: '점수', version: '라운드' } },
  },
}

export default words
