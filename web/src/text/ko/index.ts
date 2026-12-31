import type { Play } from '../../engine/games'
import type { GameId, SaveProblem, Upgrade } from '../../engine/protocol'
import type { Effect, Sold, Text } from '../en'
import { amount, count, duration, price, times } from '../format'

export const multiplies =
  (what: string): Effect =>
  (now, next) =>
    `${what} ×${times(now)} → ×${times(next)}`
const crew: Effect = (now, next) =>
  now === 0 ? '밤낮없이 혼자서 플레이해요' : `에이전트 ${now} → ${next}명`
const pace: Effect = (now, next) => `초당 ${times(now)} → ${times(next)}수`
/** For upgrades whose every level is different. */
const levels =
  (...each: string[]): Effect =>
  (now) =>
    each[now] ?? ''
const every = (moves: number) =>
  moves < 1 ? `${times(1 / moves)}초에 한 번` : `초당 ${times(moves)}번`

const crewName = '에이전트 배포'
const paceName = '더 빠른 에이전트'
const smarter = '에이전트가 더 똑똑해졌어요. 코파일럿도 똑같이 배워요.'

/** What halves a streak, in the games where something does. */
const halves: Partial<Record<GameId, string>> = {
  mines: '지뢰를 밟으면 절반이 날아가요.',
  sudoku: '한 문제를 망치면 조용히 반으로 줄어요.',
  nonogram: '그림 하나를 망치면 반으로 줄어요. 예술의 세계는 냉정하거든요.',
}

const upgrades: Record<Upgrade, Sold> = {
  minesYield: { name: '순도 높은 석영', effect: multiplies('모래') },
  minesCrew: { name: crewName, effect: crew },
  minesPace: { name: paceName, effect: pace },
  minesLogic: {
    name: '논리 가르치기',
    effect: levels(
      '에이전트가 숫자를 하나씩 읽어요',
      '에이전트가 숫자 두 개를 비교해요',
      '에이전트가 가장 안전한 곳을 찍어요',
    ),
    tip: smarter,
  },
  minesChord: {
    name: '한꺼번에 파기',
    effect: () => '숫자 주변을 한 번에 파요',
    tip: '숫자 주변의 지뢰에 깃발을 꽂은 다음 그 숫자를 파 보세요. 나머지가 한 번에 열려요.',
  },
  minesFlags: {
    name: '자동 깃발',
    effect: () => '뻔한 지뢰에는 깃발이 저절로 꽂혀요',
    tip: '숫자 주변에 지뢰만 남으면 깃발이 저절로 꽂혀요.',
  },
  minesChain: {
    name: '연쇄',
    effect: () => '연달아 이기면 보상이 최대 ×3',
    tip: '이길 때마다 수확이 쌓여요. 제때 챙기세요. 지뢰를 밟으면 모두 사라져요.',
  },
  minesPlots: {
    name: '더 큰 판',
    effect: levels(
      '중간 판, 에이전트도 함께',
      '큰 판, 에이전트도 함께',
      '아주 큰 판, 에이전트도 함께',
      '전문가 판: 16 × 30, 에이전트도 함께',
    ),
    tip: (at) => `크기는 ${at}에서 고르세요. 에이전트가 쓸 크기는 따로 골라요.`,
  },
  minesFuse: {
    name: '예비 신관',
    effect: (_, next) => `판마다 지뢰를 ${next}번 버텨요`,
    tip: '지뢰를 밟아도 깃발로 바뀌어요. 새 판마다 다시 쓸 수 있어요.',
  },
  minesOpening: {
    name: '좋은 출발',
    effect: (_, next) => `처음부터 ${next}군데가 열려 있어요`,
    tip: '이제 새 판은 일부가 열린 채로 시작해요.',
  },
  minesSweep: {
    name: '자동 파기',
    effect: () => '뻔히 안전한 칸은 저절로 열려요',
    tip: '숫자 하나로 알 수 있는 건 저절로 돼요. 까다로운 곳은 당신 몫이에요.',
  },
  minesHelper: {
    name: '코파일럿',
    effect: (_, next) => `확실한 수를 대신 둬요, ${every(next)}`,
    tip: '이 페이지가 열려 있는 동안 당신 판을 풀어요. 에이전트가 아는 건 다 알아요.',
  },
  minesVeins: {
    name: '수정',
    effect: (_, next) => `판마다 수정 ${next}개, 바로 보상이 돼요`,
    tip: '수정은 반짝여요. 안전한 칸이고, 파는 순간 보상이 들어와요.',
  },
  minesBlast: {
    name: '다이너마이트',
    effect: (_, next) => `3 × 3칸 폭파, 판마다 ${next}번`,
    tip: '폭파를 고른 다음 칸을 고르세요. 휘말린 지뢰는 깃발이 돼요.',
    key: 'B',
  },
  minesDensity: {
    name: '지뢰 고르기',
    effect: () => '적게, 아니면 많이 깔고 모래도 더 많이',
    tip: '적으면 금방 끝나고, 많으면 더 벌어요. 어느 쪽이든 찍을 일은 없어요.',
  },
  minesNext: {
    name: 'while (true)',
    effect: () => '코파일럿이 다음 판을 시작해요',
    tip: '코파일럿이 판에서 판으로 넘어가고, 연쇄가 꽉 차면 챙기기도 해요.',
  },
  mergeDesk: { name: '2048 열기', effect: () => '새 게임, 실리콘을 벌어요' },
  mergeYield: { name: '더 뜨거운 용광로', effect: multiplies('실리콘') },
  mergeCrew: { name: crewName, effect: crew },
  mergePace: { name: paceName, effect: pace },
  mergeLogic: {
    name: '전략 가르치기',
    effect: levels(
      '에이전트가 타일을 구석으로 몰아요',
      '에이전트가 모든 수를 먼저 해 봐요',
      '에이전트가 다음 타일까지 대비해요',
      '에이전트가 붐비면 더 멀리 내다봐요',
    ),
    tip: smarter,
  },
  mergeGrid: {
    name: '5 × 5 판',
    effect: () => '훨씬 큰 타일을 만들 자리, 에이전트도 함께',
    tip: '다음 판부터 25칸이에요. 에이전트도 새 판부터 바뀌어요.',
  },
  mergeUndo: {
    name: '되돌리기',
    effect: levels('한 수 무르기', '판마다 3수 무르기', '판마다 9수 무르기'),
    tip: (at) => `아차 싶으면 ${at}에 있는 버튼으로 되돌리세요.`,
    key: 'U',
  },
  mergeCombo: {
    name: '콤보',
    effect: () => '밀 때마다 합치면 최대 ×3',
    tip: '합쳐질 때마다 콤보가 오르고, 아무것도 안 합쳐지면 반으로 줄어요.',
  },
  mergeHammer: {
    name: '망치',
    effect: (_, next) => `판마다 타일 ${next}개를 부숴요`,
    tip: '망치를 고른 다음 방해되는 타일을 고르세요.',
    key: 'H',
  },
  mergeSeeds: {
    name: '더 큰 타일',
    effect: (now, next) => `${2 ** (now + 1)} 대신 ${2 ** (next + 1)}부터 시작, 에이전트도 함께`,
    tip: '모든 타일이 두 배가 됐어요. 새 타일도 이제 더 크게 나와요.',
  },
  mergeRescue: {
    name: '가비지 컬렉션',
    effect: (_, next) => `막혀도 ${next}번까지 계속해요`,
    tip: '더는 움직일 수 없으면 작은 타일 절반이 사라지고 계속할 수 있어요.',
  },
  mergeHelper: {
    name: '코파일럿',
    effect: (_, next) => `쉬는 동안 대신 밀어요, ${every(next)}`,
    tip: '2초 동안 멈추면 넘겨받아요. 당신이 밀면 다시 돌려줘요.',
  },
  mergeWild: {
    name: '와일드카드',
    effect: () => '웬만한 수와는 다 잘 합쳐지는 별이 가끔 나와요',
    tip: '별은 한도까지의 수라면 누구와도 합쳐지지만, 별끼리는 절대 안 합쳐져요. 스타는 자존심이 세거든요.',
  },
  mergeNext: {
    name: 'while (true)',
    effect: () => '코파일럿이 다음 판을 사요',
    tip: '모래가 있는 한 코파일럿이 판에서 판으로 넘어가요.',
  },
  towerDesk: { name: '하노이 열기', effect: () => '새 게임, 칩을 벌어요' },
  towerCrew: { name: crewName, effect: crew },
  towerPace: { name: paceName, effect: pace },
  towerDisks: {
    name: '더 높은 탑',
    effect: (now, next) => `원판 ${now} → ${next}개, 에이전트도 함께`,
  },
  towerPeg: {
    name: '네 번째 기둥',
    effect: () => '높은 탑도 훨씬 적은 수로, 에이전트도 함께',
    tip: '다음 탑부터 기둥이 하나 더 생겨요. 원판 10개면 1,023수가 49수로 줄어요.',
  },
  towerUndo: {
    name: '되돌리기',
    effect: () => '원하는 만큼 무를 수 있어요',
    tip: '무른 수는 세지 않아요.',
    key: 'U',
  },
  towerGuide: {
    name: '길잡이',
    effect: () => '가장 좋은 다음 수를 화살표로 알려 줘요',
    tip: '위쪽 화살표에서 들고, 아래쪽 화살표에 놓으세요.',
  },
  towerFlawless: {
    name: '완벽주의',
    effect: () => '완벽한 탑이 이어지면 최대 ×3',
    tip: '최소 수로 끝내면 보너스가 올라요. 한 수라도 낭비하면 처음으로 돌아가요.',
  },
  towerGrip: {
    name: '배치 처리',
    effect: (_, next) => `원판 ${next}개를 한꺼번에, 에이전트도 함께`,
    tip: '다음 탑부터 원판이 묶음으로 움직여요. 에이전트도 그렇게 해요.',
  },
  towerHelper: {
    name: '코파일럿',
    effect: (_, next) => `쉬는 동안 대신 옮겨요, ${every(next)}`,
    tip: '2초 동안 멈추면 넘겨받아 늘 가장 좋은 수를 둬요.',
  },
  towerLoose: {
    name: '강제 푸시',
    effect: (_, next) => `더 작은 원판 위에 놓기, ${next}번`,
    tip: '더 작은 원판 위에 그냥 놓아 보세요. 최소 수보다 적게 끝내면 더 벌어요.',
  },
  towerNext: {
    name: 'while (true)',
    effect: () => '코파일럿이 다음 탑을 세워요',
    tip: '코파일럿이 탑에서 탑으로 넘어가요.',
  },
  snakeDesk: { name: '스네이크 열기', effect: () => '새 게임, 전력을 벌어요' },
  snakeYield: { name: '고속 충전', effect: multiplies('전력') },
  snakeCrew: { name: crewName, effect: crew },
  snakePace: { name: paceName, effect: pace },
  snakeLogic: {
    name: '앞을 내다보기',
    effect: levels(
      '에이전트가 좁은 구석을 피해요',
      '에이전트가 늘 빠져나갈 길을 남겨요',
      '에이전트가 경기장을 꽉 채워요',
    ),
    tip: smarter,
  },
  snakeCourt: {
    name: '더 넓은 경기장',
    effect: (now, next) => `${now} × ${now} → ${next} × ${next}칸, 에이전트도 함께`,
    tip: '다음 게임부터 더 넓어지고, 한 입마다 더 벌어요.',
  },
  snakeSpeed: {
    name: '더 빠른 속도',
    effect: levels('‘빠르게’를 고르면 보상 ×1.4', '‘미친 듯이’를 고르면 보상 ×2'),
    tip: (at) => `속도는 ${at}에서 언제든 고를 수 있어요.`,
  },
  snakeFood: {
    name: '한 그릇 더',
    effect: (_, next) => `내 경기장에 먹이가 한 번에 ${next + 1}개`,
    tip: '먹이가 늘어서 다음 한 입이 늘 가까이 있어요.',
  },
  snakeGold: {
    name: '황금 먹이',
    effect: () => '가끔 보상 ×5짜리 별이 나와요',
    tip: '별은 한 번에 다섯 입 몫이에요. 하지만 오래 기다려 주지 않아요.',
  },
  snakeBrake: {
    name: '브레이크포인트',
    effect: (_, next) => `부딪히기 직전에 멈춰요, 게임마다 ${next}번`,
    tip: '마지막 순간에 멈춰요. 천천히 빠져나갈 길을 고르세요.',
  },
  snakeSkin: {
    name: '충돌 복구',
    effect: (_, next) => `부딪혀도 꼬리만 반으로, 게임마다 ${next}번`,
    tip: '꼬리는 반으로 줄지만 게임은 계속돼요. 한 입의 보상은 그대로예요.',
  },
  snakeHelper: {
    name: '코파일럿',
    effect: (_, next) => `멈춘 동안 대신 움직여요, ${every(next)}`,
    tip: '2초 동안 멈추면 넘겨받아요. 당신이 방향을 바꾸면 다시 돌려줘요.',
  },
  snakeOpen: {
    name: '오버플로',
    effect: () => '한쪽으로 나가면 반대쪽으로 들어와요',
    tip: '벽이 열렸어요. 이제 당신을 막는 건 자기 꼬리뿐이에요.',
  },
  snakeReach: {
    name: '프리페치',
    effect: (_, next) => `${next}칸 앞의 먹이를 잡아요`,
    tip: '똑바로 앞에 있는 먹이는 닿기도 전에 당신 거예요.',
  },
  snakeNext: {
    name: 'while (true)',
    effect: () => '코파일럿이 다음 게임을 시작해요',
    tip: '코파일럿이 쉬지 않고 새 게임을 이어 가요.',
  },
  plug: {
    name: '콘센트',
    effect: (_, next) =>
      next === 1 ? '에이전트나 판을 전력으로 돌려요' : `한 번에 ${next}군데까지 전력 공급`,
    tip: '다른 게임의 에이전트와 판에 스위치가 생겼어요. 한번 켜 보세요.',
  },
  voltage: {
    name: '전압',
    effect: (now, next) =>
      now ? `꽂은 곳 ×${times(now)} → ×${times(next)}` : '꽂아 둔 것이 더 열심히 일해요',
    tip: '같은 전력으로 꽂아 둔 것이 더 열심히 일해요.',
  },
  surge: {
    name: '터보',
    effect: (_, next) => `한동안 게임 하나의 보상 ×${times(next)}`,
    tip: '다른 게임에서 시간을 고르세요. 그 게임의 판과 에이전트가 더 벌어요.',
    key: 'C',
  },
  nights: {
    name: '가동 시간',
    effect: (now, next) => `없는 동안에도 에이전트가 일해요: ${now} → ${next}시간`,
  },
  overtime: { name: '코어 추가', effect: multiplies('모든 에이전트 속도') },
  calendar: { name: '무어의 법칙', effect: multiplies('모든 보상') },
  queue: {
    name: '대기열',
    effect: (now, next) => (now === 0 ? '모이는 대로 알아서 사요' : `${now} → ${next}개`),
    tip: '아직 못 사는 것을 눌러 두세요. 살 수 있게 되면 바로 사요. 자리를 비운 동안에도요. 업그레이드는 다음 레벨을 위해 대기열에 남아요.',
  },
  habits: {
    name: '닷파일',
    effect: () => '예전에 쓰던 도구가 저절로 돌아와요',
    tip: '이제 버전마다 모이는 대로 도구가 돌아와요. 이건 영원히 남아요.',
  },
  sudokuDesk: { name: '스도쿠', effect: () => '토큰을 벌어요' },
  sudokuYield: { name: '더 나은 토크나이저', effect: multiplies('토큰') },
  sudokuCrew: { name: crewName, effect: crew },
  sudokuPace: { name: paceName, effect: pace },
  sudokuMarks: {
    name: '연필 메모',
    effect: () => '칸마다 들어갈 수 있는 숫자가 보여요',
    tip: '작은 숫자가 후보예요. ‘지우기’로 바꾸면 직접 지울 수 있어요.',
    key: 'X',
  },
  sudokuLast: {
    name: '자동 완성',
    effect: () => '가로줄, 세로줄, 상자의 마지막 칸이 채워져요',
    tip: '가로줄, 세로줄, 상자에 빈칸이 하나만 남으면 저절로 채워져요.',
  },
  sudokuGrids: {
    name: '더 큰 문제',
    effect: levels('6 × 6, 에이전트도 함께', '9 × 9, 에이전트도 함께'),
    tip: (at) => `크기는 ${at}에서 고르세요. 클수록 훨씬 많이 벌어요.`,
  },
  sudokuEraser: {
    name: '지우개',
    effect: (_, next) => `문제마다 실수를 ${next}번 더 할 수 있어요`,
    tip: '원래는 세 번째 실수에서 끝나요. 지우개로 지운 실수는 세지 않고, 보상도 줄지 않아요.',
  },
  sudokuHouse: {
    name: '풀하우스',
    effect: () => '가로줄, 세로줄, 상자를 채울 때마다 보상',
    tip: '숫자 하나로 여러 줄을 한꺼번에 채워 보세요. 하나씩 채울 때보다 훨씬 많이 벌어요.',
  },
  sudokuGrades: {
    name: '더 어려운 문제',
    effect: levels(
      '‘중급’은 더 많이 벌어요',
      '‘고급’은 더욱 많이 벌어요',
      '‘지옥’은 가장 많이 벌어요',
    ),
    tip: (at) => `9 × 9의 난이도는 ${at}에서 고르세요. 그래도 찍을 일은 없어요.`,
  },
  sudokuHelper: {
    name: '코파일럿',
    effect: (_, next) => `숫자를 대신 써요, ${every(next)}`,
    tip: '이 페이지가 열려 있는 동안 당신이 연구한 풀이법으로 문제를 풀어요.',
  },
  sudokuDominoes: {
    name: 'Tab, Tab, Tab',
    effect: () => '후보가 하나뿐인 칸은 저절로 채워져요',
    tip: '좋은 숫자 하나가 줄줄이 다음 칸을 채울 수도 있어요.',
  },
  sudokuStamp: {
    name: '모두 바꾸기',
    effect: (_, next) => `숫자 하나를 전부 써요, 문제마다 ${next}번`,
    tip: '‘전부’를 고른 다음 숫자를 고르세요. 그 숫자의 칸이 한꺼번에 채워져요.',
    key: 'S',
  },
  sudokuNext: {
    name: 'while (true)',
    effect: () => '코파일럿이 다음 문제를 시작해요',
    tip: '코파일럿이 문제에서 문제로 넘어가요.',
  },
  studyLines: { name: '어텐션', effect: () => '논리 에이전트 보상 ×2, 스도쿠 실력도 향상' },
  studyPairs: { name: '리플렉션', effect: () => '논리 에이전트 보상 ×2, 스도쿠 실력도 향상' },
  studyWings: { name: '트리 탐색', effect: () => '논리 에이전트 보상 ×2, 스도쿠 실력도 향상' },
  studyPractice: { name: '기계식 키보드', effect: multiplies('직접 푼 판') },
  studyTempo: { name: '낮은 지연 시간', effect: multiplies('코파일럿 속도') },
  studyOffices: {
    name: '서브에이전트',
    effect: (now, next) => `모든 게임에 에이전트 ${next - now}명 더`,
  },
  studyShifts: { name: '병렬 처리', effect: multiplies('모든 에이전트 속도') },
  studyReviews: { name: '지식 증류', effect: multiplies('파라미터마다 얻는 효과') },
  pipesDesk: { name: '파이프', effect: () => '대역폭을 벌어요' },
  pipesYield: { name: '더 굵은 파이프', effect: multiplies('대역폭') },
  pipesCrew: { name: crewName, effect: crew },
  pipesPace: { name: paceName, effect: pace },
  pipesLogic: {
    name: '라우팅 가르치기',
    effect: levels(
      '에이전트가 가장자리부터 풀어 가요',
      '에이전트가 한 방향으로만 맞는 것만 돌려요',
      '에이전트가 판 전체를 한눈에 봐요',
    ),
    tip: '에이전트가 헛도는 일이 줄었어요.',
  },
  pipesTurn: {
    name: '전이중 통신',
    effect: () => '타일을 왼쪽으로도 돌려요',
    tip: '오른쪽 클릭이나 길게 누르기로 왼쪽으로 돌려요.',
    key: 'Q',
  },
  pipesSnug: {
    name: '플러그 앤 플레이',
    effect: () => '물 옆에서 한 방향으로만 맞는 타일은 저절로 돌아요',
    tip: '타일까지 물을 끌어오세요. 맞는 방향이 하나뿐이면 저절로 돌고, 그다음 타일도 그럴 수 있어요. 마지막에 직접 돌린 타일에는 절대 토를 달지 않아요.',
  },
  pipesWorks: {
    name: '더 큰 네트워크',
    effect: levels('7 × 9, 에이전트도 함께', '9 × 11, 에이전트도 함께', '11 × 15, 에이전트도 함께'),
    tip: (at) => `크기는 ${at}에서 고르세요. 클수록 훨씬 많이 벌어요.`,
  },
  pipesThrift: {
    name: '코드 골프',
    effect: () => '필요한 것보다 적게 돌리면 최대 ×2',
    tip: '도구가 대신 돌린 건 세지 않아요. 최대한 아껴 보세요.',
  },
  pipesPressure: {
    name: '버스트',
    effect: () => '물이 한꺼번에 쏟아지면 바로 보상',
    tip: '타일 하나 뒤를 모두 맞춰 놓고, 그 타일을 마지막에 돌리세요.',
  },
  pipesPatch: {
    name: '패치',
    effect: (_, next) => `타일 ${next}개까지는 말라 있어도 돼요`,
    tip: '타일 한두 개가 아직 말라 있어도 판이 끝나요.',
  },
  pipesRubber: {
    name: '어댑터',
    effect: (_, next) => `어디에나 맞아요, 판마다 ${next}번`,
    tip: '어댑터를 고른 다음 타일을 고르세요. 사방에서 물을 받아요.',
    key: 'R',
  },
  pipesHelper: {
    name: '코파일럿',
    effect: (_, next) => `타일을 대신 돌려요, ${every(next)}`,
    tip: '이 페이지가 열려 있는 동안 일해요. 여러 방향으로 맞는 타일 앞에서는 잠깐 생각하는 척하기도 해요.',
  },
  pipesNext: {
    name: 'while (true)',
    effect: () => '코파일럿이 다음 판을 시작해요',
    tip: '코파일럿이 판에서 판으로 넘어가요.',
  },
  main: {
    name: '파이프라인',
    effect: (now, next) =>
      now === 0 ? '게임 세 개를 이어서 에이전트끼리 서로 도와요' : `게임 ${now} → ${next}개`,
    tip: '상류에 에이전트가 많을수록 그 아래 게임이 더 벌어요. 가장 필요한 것을 맨 끝에 두세요.',
  },
  nonogramDesk: { name: '노노그램', effect: () => '픽셀을 벌어요' },
  nonogramYield: { name: '더 높은 해상도', effect: multiplies('픽셀') },
  nonogramCrew: { name: crewName, effect: crew },
  nonogramPace: { name: paceName, effect: pace },
  nonogramLogic: {
    name: '그림 가르치기',
    effect: levels(
      '에이전트가 바뀐 곳부터 살펴봐요',
      '에이전트가 단서가 많은 곳부터 시작해요',
      '에이전트가 한 번에 두 칸씩 칠해요',
    ),
    tip: smarter,
  },
  nonogramCrosses: {
    name: '가위표',
    effect: () => '다 칠한 줄의 나머지 칸에 가위표가 쳐져요',
    tip: '한 줄을 다 칠하면 나머지 칸에 가위표가 쳐져요.',
  },
  nonogramSizes: {
    name: '더 큰 그림',
    effect: levels(
      '8 × 8, 에이전트도 함께, 걸 수 있는 새 그림까지',
      '10 × 10, 에이전트도 함께, 걸 수 있는 새 그림까지',
      '15 × 15, 에이전트도 함께, 걸 수 있는 새 그림까지',
    ),
    tip: (at) => `크기는 ${at}에서 고르세요. 클수록 훨씬 많이 벌어요.`,
  },
  nonogramEraser: {
    name: '지우개',
    effect: (_, next) => `그림마다 실수를 ${next}번 더 할 수 있어요`,
    tip: '원래는 세 번째 실수에서 끝나요. 지우개로 지운 실수는 세지 않고, 보상도 줄지 않아요.',
  },
  nonogramLines: {
    name: '주사선',
    effect: () => '줄을 하나 끝낼 때마다 바로 보상',
    tip: '한 칸으로 여러 줄을 한꺼번에 끝내 보세요. 하나씩 끝낼 때보다 훨씬 많이 벌어요.',
  },
  nonogramRunning: {
    name: '채우기 도구',
    effect: () => '확실한 곳까지 물감이 번져요',
    tip: '한 칸을 칠하면 그 가로줄과 세로줄에서 확실한 칸도 함께 칠해져요.',
  },
  nonogramStart: {
    name: '시드',
    effect: (_, next) => `처음부터 ${next}줄이 칠해져 있어요`,
    tip: '그림마다 몇 줄이 완성된 채로 시작해요.',
  },
  nonogramRoller: {
    name: '롤러',
    effect: (_, next) => `한 줄을 통째로 칠해요, 그림마다 ${next}번`,
    tip: '롤러를 고른 다음 줄의 숫자를 고르세요.',
    key: 'R',
  },
  nonogramHelper: {
    name: '코파일럿',
    effect: (_, next) => `칸을 대신 칠해요, ${every(next)}`,
    tip: '이 페이지가 열려 있는 동안 단서로 알 수 있는 칸을 칠해 줘요.',
  },
  nonogramNext: {
    name: 'while (true)',
    effect: () => '코파일럿이 다음 그림을 시작해요',
    tip: '코파일럿이 그림에서 그림으로 넘어가요.',
  },
  arrowsDesk: { name: '화살표', effect: () => '신호를 벌어요' },
  arrowsYield: { name: '신호 증폭', effect: multiplies('신호') },
  arrowsCrew: { name: crewName, effect: crew },
  arrowsPace: { name: paceName, effect: pace },
  arrowsLogic: {
    name: '선견지명 가르치기',
    effect: levels(
      '에이전트가 길이 비었는지 살펴봐요',
      '에이전트가 시작된 연쇄를 따라가요',
      '에이전트가 긴 연쇄를 위해 길부터 터요',
    ),
    tip: smarter,
  },
  arrowsTrace: {
    name: '스택 추적',
    effect: () => '나갈 수 있는 화살표를 보여 줘요',
    tip: '색이 있는 화살표는 앞이 비어 있어요.',
  },
  arrowsSizes: {
    name: '더 큰 판',
    effect: levels('7 × 8, 에이전트도 함께', '9 × 11, 에이전트도 함께', '12 × 15, 에이전트도 함께'),
    tip: (at) => `크기는 ${at}에서 고르세요. 클수록 훨씬 많이 벌어요.`,
  },
  arrowsFlush: {
    name: '플러시',
    effect: () => '서로 막는 화살표가 없으면 모두 날아가요',
    tip: '마지막 매듭만 풀면 나머지는 저절로 날아가요.',
  },
  arrowsGrace: {
    name: '소프트 페일',
    effect: (_, next) => `막힌 화살표를 판마다 ${next}번 눌러도 연쇄가 안 끊겨요`,
    tip: '막힌 화살표를 눌러도 처음 몇 번은 연쇄가 이어져요.',
  },
  arrowsChain: {
    name: '꼬리 호출',
    effect: (now, next) => `연쇄 하나마다 +${100 + 50 * now}% → +${100 + 50 * next}%`,
    tip: '긴 연쇄가 이제 훨씬 많이 벌어요. 시작하기 전에 앞을 내다보세요.',
  },
  arrowsBuffer: {
    name: '버퍼',
    effect: (_, next) => `${next}수 전에 풀린 화살표로도 연쇄가 이어져요`,
    tip: '연쇄를 놓쳐도 다음 수에 다시 이을 수 있어요.',
  },
  arrowsForce: {
    name: '오버라이드',
    effect: (_, next) => `막힌 화살표를 날려요, 판마다 ${next}번`,
    tip: '강제를 고른 다음 아무 화살표나 고르세요. 연쇄는 절대 끊기지 않아요.',
    key: 'R',
  },
  arrowsHelper: {
    name: '코파일럿',
    effect: (_, next) => `화살표를 대신 날려요, ${every(next)}`,
    tip: '이 페이지가 열려 있는 동안 당신 판에서 연쇄를 따라가요.',
  },
  arrowsNext: {
    name: 'while (true)',
    effect: () => '코파일럿이 다음 판을 시작해요',
    tip: '코파일럿이 판에서 판으로 넘어가요.',
  },
  hooks: {
    name: '훅',
    effect: (now, next) =>
      now === 0 ? '나만의 규칙: 이 일이 생기면 저 일을 해요' : `훅 ${now} → ${next}개`,
    tip: '이 페이지에서 쓸 수 있어요. 모든 게임에서, 자리를 비운 동안에도 돌아가요.',
  },
  hookEffects: {
    name: '도구 사용',
    effect: levels(
      '훅이 에이전트에게 야근을 시켜요',
      '훅이 터보를 켜요',
      '훅이 장을 봐요',
      '훅이 컨텍스트를 새로 고쳐요',
      '훅이 새 버전을 학습시켜요',
    ),
    tip: '훅이 할 수 있는 일이 하나 늘었어요. 다른 훅을 깨우면 깨어난 훅은 더 강해져요.',
  },
  hookEvents: {
    name: '이벤트 리스너',
    effect: levels(
      '훅이 에이전트의 승리를 알아채요',
      '훅이 5연승을 알아채요',
      '훅이 터보를 알아채요',
      '훅이 구매를 알아채요',
      '훅이 당신이 돌아온 걸 알아채요',
      '훅이 새 버전을 알아채요',
    ),
    tip: '훅이 기다릴 수 있는 일이 하나 늘었어요. 드문 일일수록 훨씬 강해요.',
  },
  hookGain: { name: '앰프', effect: multiplies('모든 훅') },
  hookRelay: {
    name: '중계기',
    effect: (now, next) => `앞선 훅 하나마다 +${times(now * 100)}% → +${times(next * 100)}%`,
  },
  mainStrength: {
    name: '처리량',
    effect: (now, next) =>
      `상류의 에이전트 한 명마다 +${times(now * 100)}% → +${times(next * 100)}%`,
  },
  passwordDesk: { name: '비밀번호', effect: () => '순서에 든 게임의 자원을 줘요' },
  passwordNotes: {
    name: '메모',
    effect: () => '아닌 것은 지우고, 남은 것은 세어 줘요',
    tip: '칸을 고르면 거기 있을 수 없는 게임에 줄이 그어져요. 그래도 넣겠다면 말리지는 않아요.',
  },
  passwordFill: {
    name: '자동 완성',
    effect: () => '아직 맞을 수 있는 순서를 넣어 줘요',
    tip: (at) =>
      `막막한가요? ${at}에 있는 버튼이 빈칸을 아직 맞을 수 있는 게임으로 채워요. 골라 둔 게임은 말이 되는 한 그대로 둬요.`,
    key: 'F',
  },
  passwordSizes: {
    name: '더 강한 비밀번호',
    effect: levels(
      '3칸, 게임 6개 중에서',
      '4칸, 게임 6개 중에서',
      '4칸, 게임 8개 중에서',
      '5칸, 게임 8개 중에서',
    ),
    tip: '맞히기 어려운 만큼 안에 든 것도 많아요. 지금 자물쇠에 이미 뭔가 시도했다면 다음 자물쇠부터 강해져요.',
  },
  passwordSticky: {
    name: '메모지',
    effect: () => '비밀번호마다 게임 하나가 적혀 있어요',
    tip: '역시 키보드 밑에 붙어 있었네요. 메모지가 붙은 칸은 정답이니 그대로 두세요.',
  },
  passwordHelper: {
    name: '해독기',
    effect: () => '혼자서 자물쇠를 열어요',
    tip: '어느 페이지에 있든 계속 일해요. 해독기가 손대기 전에 직접 열면 안에 든 것이 네 배예요.',
  },
  reversiDesk: { name: '리버시', effect: () => '지난 버전이 벌던 자원을 줘요' },
  reversiHint: {
    name: '참고 의견',
    effect: () => '이 버전이라면 어디에 둘지 보여 줘요',
    tip: '점선 고리가 추천 자리예요. 언제나 자신만만하고, 가끔은 맞아요.',
  },
  reversiUndo: {
    name: '무르기',
    effect: levels('판마다 한 수 무르기', '판마다 3수 무르기'),
    tip: (at) =>
      `${at}에 있는 버튼이 마지막 수와 상대의 응수를 함께 물러요. 상대는 아무 일도 없었던 척해 줘요.`,
    key: 'U',
  },
  reversiBoard: {
    name: '큰 판',
    effect: () => '8 × 8, 딸 수 있는 돌이 더 많아요',
    tip: '이제부터 판은 8 × 8이에요. 두다 만 판만 그대로고요. 이길 자리도, 후회할 자리도 넓어졌어요.',
  },
  reversiCorner: {
    name: '핸디캡',
    effect: () => '귀퉁이 하나가 처음부터 내 것이에요',
    tip: '귀퉁이 돌은 아무도 뒤집지 못해요. 지난 버전은 반칙이라 하고, 당신은 경험이라 하죠.',
  },
  reversiHelper: {
    name: '자동 대국',
    effect: () => '이 버전이 혼자서 둬요',
    tip: '어느 페이지에 있든 한 판 또 한 판 둬요. 직접 한 수 두면 1분 동안은 끼어들지 않아요.',
  },
  lifeDesk: { name: '생명 게임', effect: () => '살아남은 세포가 에이전트를 도와요' },
  lifeSight: {
    name: '미리 보기',
    effect: levels('한 단계 뒤의 세포를 보여 줘요', '4단계 뒤의 세포를 보여 줘요'),
    tip: '그때 살아 있을 세포에 점이 찍혀요. 그다음은 다시 운에 맡겨야 해요.',
  },
  lifeMemory: {
    name: '씨앗 보관소',
    effect: () => '근무 중인 무리의 처음 모습을 되살려요',
    tip: (at) =>
      `${at}에 있는 버튼이 근무 중인 무리를 처음 자리로 돌려놓아요. 세포 하나만 옮기면 공은 모두 당신 거예요.`,
    key: 'L',
  },
  lifePace: {
    name: '빨리 감기',
    effect: levels('직접 키우는 세포가 3배 빨리 자라요', '직접 키우는 세포가 10배 빨리 자라요'),
    tip: '직접 키울 때만 빨라져요. 정원사는 시간이 아주 많거든요.',
  },
  lifeHelper: {
    name: '정원사',
    effect: () => '혼자서 세포를 계속 시험해요',
    tip: '근무 중인 무리를 가져다 세포 한두 개를 옮기거나 더하고는 잘되길 빌어요. 어느 페이지에 있든 계속 빌어요.',
  },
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
  notASave: '이 글은 저장 데이터가 아니에요',
  damaged: '저장 데이터가 손상됐어요',
  tooOld: '저장 데이터가 너무 오래돼서 이 버전에서는 열 수 없어요',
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
  about: ['AI가 생각하는 동안 즐기는 작은 퍼즐.', '에이전트에게 맡겨도 돼요.'],
  records: '기록',
  pages: '페이지',
  loading: '생각 중…',
  notSaving: '이 브라우저 창에서는 저장할 수 없어요. 창을 닫으면 진행 상황이 사라져요.',
  elsewhere: {
    heading: '다른 탭에서 이미 열려 있어요',
    body: '진행 상황이 어긋나지 않도록 한 번에 한 탭에서만 할 수 있어요.',
    action: '여기서 하기',
  },
  unreadable: {
    heading: '저장 데이터를 열지 못했어요',
    body: (problem) =>
      `${problems[problem]}. 아직 아무것도 바뀌지 않았어요. 새 게임을 시작하면 덮어쓰게 되니, 간직하고 싶다면 복사해 두세요.`,
    copy: '저장 데이터 복사',
    startOver: '새 게임 시작',
  },
  crashed: {
    heading: '게임이 멈췄어요',
    body: '마지막 한 수까지 저장돼 있어요. 새로고침하면 이어서 할 수 있어요.',
    action: '새로고침',
  },
  missing: {
    heading: '페이지를 받지 못했어요',
    body: '진행 상황은 저장돼 있어요. 연결을 확인하고 새로고침해 주세요.',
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
    tools: '도구',
    numbers: '업그레이드',
    owned: '사용 중',
    more: (tools) => `${tools}개 더 보기`,
    again: '복원',
    free: '무료',
    upgrades,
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
        '지뢰가 없는 칸을 모두 파세요.',
        '숫자는 주변에 있는 지뢰의 수예요.',
        '찾은 지뢰에는 깃발을 꽂으세요. 찍을 일은 절대 없어요.',
      ],
      mouse: [
        ['클릭', '파기'],
        ['오른쪽 클릭', '깃발'],
      ],
      keys: [
        ['←↑↓→', '이동'],
        ['Enter', '파기'],
        ['F', '깃발'],
        ['N', '새 판'],
      ],
      touch: [
        ['탭', '파기'],
        ['길게 누르기', '깃발'],
      ],
    },
    merge: {
      cards: [
        '모든 타일을 한꺼번에 미세요.',
        '같은 타일 두 개가 하나로 합쳐져요.',
        '합칠 때마다 실리콘을 벌어요. 큰 타일일수록 훨씬 많이요.',
      ],
      mouse: [],
      keys: [
        ['←↑↓→', '밀기'],
        ['N', '새 판'],
      ],
      touch: [['스와이프', '밀기']],
    },
    tower: {
      cards: [
        '탑을 통째로 표시된 기둥으로 옮기세요.',
        '한 번에 하나씩, 더 작은 원판 위에는 놓을 수 없어요.',
        '적은 수로 끝낼수록 더 많이 벌어요.',
      ],
      mouse: [['클릭', '들고, 놓기']],
      keys: [
        ['1 2 3', '기둥에서 들거나 놓기'],
        ['N', '새 탑'],
      ],
      touch: [['탭', '들고, 놓기']],
    },
    snake: {
      cards: [
        '먹이로 가세요. 처음 방향을 바꾸면 출발해요.',
        '한 입마다 길어지고, 다음 한 입은 더 많이 벌어요.',
        '벽이나 자기 꼬리에 부딪히면 끝나요. 번 것은 그대로 당신 거예요.',
      ],
      mouse: [],
      keys: [
        ['←↑↓→', '방향'],
        ['스페이스', '일시 정지'],
        ['N', '새 게임'],
      ],
      touch: [
        ['스와이프', '방향'],
        ['탭', '일시 정지'],
      ],
    },
    sudoku: {
      cards: [
        '가로줄과 세로줄마다 같은 숫자는 한 번만 들어가요.',
        '상자마다도 마찬가지예요.',
        '세 번 틀리면 끝나요. 찍을 일은 절대 없어요.',
      ],
      mouse: [['클릭', '칸 고르기']],
      keys: [
        ['←↑↓→', '이동'],
        ['1 – 9', '쓰기'],
        ['N', '새 문제'],
      ],
      touch: [['탭', '칸을 고르고 숫자 고르기']],
    },
    pipes: {
      cards: [
        '타일을 돌려서 모든 곳에 물을 보내세요.',
        '판 밖으로 나가는 파이프는 없어요. 가장자리부터 시작해 보세요.',
        '적게 돌릴수록 더 많이 벌어요.',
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
        '숫자는 줄마다 이어서 칠할 칸의 수를 차례대로 나타내요.',
        '덩어리 사이에는 빈칸이 하나 이상 있어요.',
        '세 번 틀리면 끝나요. 찍을 일은 절대 없어요.',
      ],
      mouse: [
        ['클릭', '칠하기'],
        ['오른쪽 클릭', '가위표'],
      ],
      keys: [
        ['←↑↓→', '이동'],
        ['Enter', '칠하기'],
        ['X', '가위표'],
        ['N', '새 그림'],
      ],
      touch: [
        ['탭', '칠하기'],
        ['길게 누르기', '가위표'],
      ],
    },
    arrows: {
      cards: [
        '모든 화살표를 판 밖으로 날려 보내세요.',
        '앞에 아무것도 없는 화살표만 나갈 수 있어요.',
        '방금 풀어 준 화살표로 이어 가세요. 연쇄가 길수록 더 많이 벌어요.',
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
        '비밀번호는 게임의 순서예요. 같은 게임은 두 번 나오지 않아요. 맞히면 그 게임의 에이전트들이 산더미 같은 일을 단숨에 해치워요.',
        '칸마다 게임을 넣고 시도해 보세요. 그러면 넣은 게임이 저마다 한 번씩 이겨야 해요. 게임마다 에이전트 하나가 애쓰고 있지만, 판을 열어 먼저 이겨도 돼요.',
        '다 이기면 제자리에 있는 게임이 몇 개인지, 자리를 바꿔야 할 게임이 몇 개인지 자물쇠가 알려 줘요. 어느 게임인지는 말 안 해요. 자물쇠라 입이 무겁거든요.',
      ],
      mouse: [
        ['클릭', '칸을 고르고 게임 고르기'],
        ['드래그', '게임 옮기기'],
        ['판 클릭', '열어서 직접 이기기'],
      ],
      keys: [
        ['1–8', '게임 넣기'],
        ['←→', '칸 고르기'],
        ['Enter', '시도'],
      ],
      touch: [
        ['탭', '칸을 고르고 게임 고르기'],
        ['판 탭', '열어서 직접 이기기'],
      ],
    },
    reversi: {
      cards: [
        '상대 돌이 내 돌 두 개 사이에 한 줄로 끼는 자리에 돌을 놓아요.',
        '사이에 낀 돌은 모두 뒤집혀 내 것이 돼요. 대각선도 돼요.',
        '끝났을 때 내 돌 하나는 지난 버전의 1초 수입이에요. 이기면 판 위의 돌이 모두 내 것이고요.',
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
        '세포를 몇 개 놓으세요. 저마다 어떤 게임의 색을 띠어요.',
        '이웃이 둘이나 셋이면 세포는 살아남아요. 적으면 외롭고, 많으면 숨 막히거든요. 이웃이 딱 셋인 빈칸에서는 새 세포가 태어나요.',
        '100단계 뒤에도 살아 있으면 일하러 가서, 같은 색 게임의 에이전트를 도와요.',
      ],
      mouse: [['클릭', '세포 놓기, 치우기']],
      keys: [
        ['←↑↓→', '이동'],
        ['1–8', '색 고르기'],
        ['Enter', '세포 놓기'],
        ['S', '키우기, 멈추기'],
      ],
      touch: [['탭', '세포 놓기, 치우기']],
    },
  },
  tip: {
    close: '알겠어요',
    places: { above: '위', below: '아래', left: '왼쪽', right: '오른쪽', near: '이 페이지' },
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
      label: `${wins}연승`,
      about: `한 번 이길 때마다 당신 판의 보상이 5%씩 늘어요. ${(risky && halves[risky]) ?? '여기서는 무슨 일이 있어도 줄지 않아요. 마음 놓으세요.'}`,
    }),
    focus: (seconds) => ({
      label: `새 컨텍스트 ${duration(seconds)}`,
      about: '푹 쉬었네요. 이 시간 동안 당신 판의 보상이 ×4예요.',
    }),
    eraser: (erasers) => ({
      label: `지우개 ${erasers}개`,
      about: '이 판에서는 이만큼까지 실수를 세지 않아요.',
    }),
    fuse: (fuses) => ({
      label: `신관 ${fuses}개`,
      about: '이 판에서 지뢰를 밟으면 깃발로 바뀌어요.',
    }),
    combo: (by) => ({
      label: `콤보 ×${times(by)}`,
      about: '합쳐질 때마다 올라 최대 ×3이에요. 아무것도 안 합쳐지면 반으로 줄어요.',
    }),
    rescue: (rescues) => ({
      label: `청소 ${rescues}번`,
      about: '이 판이 막히면 작은 타일이 사라지고 계속할 수 있어요.',
    }),
    stars: (highest) => ({
      label: `별은 ${highest}까지`,
      about: '별은 이 수까지만 합쳐져요. 더 큰 수는 넘볼 수 없고, 별끼리는 서로 양보를 안 해요.',
    }),
    flawless: (by) => ({
      label: `완벽 ×${times(by)}`,
      about: '완벽한 탑이 이어질수록 더 벌어요. 최대 ×3이고, 한 수라도 낭비하면 처음으로 돌아가요.',
    }),
    twist: (name, about) => ({ label: `버그: ${name}`, about }),
    easel: { label: '기억', about: '이 그림을 끝내면 영원히 기억하게 돼요.' },
    patches: (tiles) => ({
      label: `패치 ${tiles}개`,
      about: '모든 판에서 이만큼의 타일은 말라 있어도 돼요.',
    }),
    grace: (taps) => ({
      label: `소프트 페일 ${taps}번`,
      about: '이 판에서는 막힌 화살표를 이만큼 눌러도 연쇄가 끊기지 않아요.',
    }),
    solved: (boards) => ({
      label: `${count(boards)}판 완료`,
      about: '모든 버전을 통틀어 당신이 직접 끝낸 판이에요.',
    }),
    best: (tile) => ({ label: `최고 ${tile}`, about: '지금까지 만든 가장 큰 타일이에요.' }),
    longest: (bites) => ({
      label: `최고 ${bites}입`,
      about: '한 게임에서 가장 많이 먹은 기록이에요.',
    }),
    brakes: (stops) => ({
      label: `브레이크포인트 ${stops}번`,
      about: '이번 게임에서 이만큼까지 부딪히기 직전에 멈춰요.',
    }),
    skins: (skins) => ({
      label: `복구 ${skins}번`,
      about: '부딪혀도 끝나지 않고 꼬리만 반으로 줄어요.',
    }),
  },
  away: {
    heading: '자리를 비운 동안',
    about: (seconds, worked) =>
      worked < seconds
        ? `${duration(seconds)} 동안 자리를 비웠어요. 에이전트는 그중 ${duration(worked)} 동안 일했어요.`
        : `${duration(seconds)} 동안 자리를 비웠고, 에이전트는 내내 일했어요.`,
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
    playing: (left) => (left >= 0 ? `깃발을 꽂을 지뢰 ${left}개` : '깃발이 너무 많아요'),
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
    snake: { name: '부호 오류', about: '한 입 먹을 때마다 꼬리가 머리가 돼요.' },
    sudoku: { name: '요구 사항 추가', about: '두 대각선에도 모든 숫자가 한 번씩 들어가요.' },
    pipes: { name: '루프백', about: '왼쪽으로 나간 파이프가 오른쪽으로 돌아와요.' },
    nonogram: { name: '누락된 데이터', about: '몇몇 줄은 단서를 알려 주지 않아요.' },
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
