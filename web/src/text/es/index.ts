import type { Play } from '../../engine/games'
import type { GameId, SaveProblem, Upgrade } from '../../engine/protocol'
import type { Effect, Sold, Text } from '../en'
import { amount, count, duration, price, times } from '../format'

export const multiplies =
  (what: string): Effect =>
  (now, next) =>
    `×${times(now)} → ×${times(next)} ${what}`
const crew: Effect = (now, next) =>
  now === 0 ? 'Juega por ti en su propio tablero' : `${now} → ${next} agentes`
const pace: Effect = (now, next) => `${times(now)} → ${times(next)} jugadas por segundo`
/** For upgrades whose every level is different. */
const levels =
  (...each: string[]): Effect =>
  (now) =>
    each[now] ?? ''
const repeats = (count: number) => (count === 1 ? 'una vez' : `${count} veces`)
const every = (moves: number) =>
  moves < 1 ? `una cada ${times(1 / moves)} s` : `${times(moves)} por segundo`

const crewName = 'Desplegar un agente'
const paceName = 'Agentes más rápidos'
const smarter = 'Tus agentes son ahora más listos. Tu copiloto aprende lo mismo.'

/** What halves a streak, in the games where something does. */
const halves: Partial<Record<GameId, string>> = {
  mines: 'Si pierdes la partida, la mitad salta por los aires.',
  sudoku: 'Un sudoku fallido se lleva la mitad, sin hacer ruido.',
  nonogram: 'Un dibujo fallido se lleva la mitad. El arte es cruel.',
}

const upgrades: Record<Upgrade, Sold> = {
  minesYield: { name: 'Cuarzo más puro', effect: multiplies('arena') },
  minesCrew: { name: crewName, effect: crew },
  minesPace: { name: paceName, effect: pace },
  minesLogic: {
    name: 'Enseñar lógica',
    effect: levels(
      'Los agentes leen un número cada vez',
      'Los agentes comparan dos números',
      'Los agentes arriesgan donde es más seguro',
    ),
    tip: smarter,
  },
  minesChord: {
    name: 'Excavación rápida',
    effect: () => 'Excava de golpe todo alrededor de un número',
    tip: 'Cuando haya tantas banderas alrededor como indica el número, excávalo para abrir el resto. Una bandera mal puesta y… ¡bum!',
  },
  minesFlags: {
    name: 'Banderas automáticas',
    effect: () => 'Las minas evidentes se marcan solas',
    tip: 'Cuando alrededor de un número solo quedan minas, se marcan por ti.',
  },
  minesChain: {
    name: 'Cadena de victorias',
    effect: () => 'Las victorias seguidas pagan hasta ×3',
    tip: 'Guarda el botín entre tableros. Una derrota te puede costar el botín. Si abandonas, solo rompes la racha.',
  },
  minesPlots: {
    name: 'Tableros más grandes',
    effect: levels(
      'Tableros medianos, para ti y tus agentes',
      'Tableros grandes, para ti y tus agentes',
      'Tableros enormes, para ti y tus agentes',
      'Tableros expertos (16 × 30), para ti y tus agentes',
    ),
    tip: (at) => `Elige el tamaño ${at}. Tus agentes tienen su propia opción.`,
  },
  minesFuse: {
    name: 'Mecha de repuesto',
    effect: (_, next) => `Sobrevives a ${next === 1 ? 'una mina' : `${next} minas`} por tablero`,
    tip: 'Si das con una mina, se convierte en bandera. Vuelve a funcionar en cada tablero nuevo.',
  },
  minesOpening: {
    name: 'Ventaja inicial',
    effect: (_, next) =>
      `Los tableros empiezan con ${next === 1 ? 'una zona abierta' : `${next} zonas abiertas`}`,
    tip: 'Ahora cada tablero nuevo empieza un poco abierto.',
  },
  minesSweep: {
    name: 'Excavación automática',
    effect: () => 'Las casillas claramente seguras se abren solas',
    tip: 'Lo que demuestra un solo número ahora ocurre solo. Lo difícil te lo quedas tú.',
  },
  minesHelper: {
    name: 'Copiloto',
    effect: (_, next) => `Hace por ti las jugadas seguras, ${every(next)}`,
    tip: 'Juega tu tablero mientras esta página está abierta, y sabe lo mismo que tus agentes.',
  },
  minesVeins: {
    name: 'Cristales',
    effect: (_, next) =>
      `${next === 1 ? 'Un cristal' : `${next} cristales`} por tablero, y pagan al momento`,
    tip: 'Los cristales brillan. Son seguros y pagan en cuanto los excavas.',
  },
  minesBlast: {
    name: 'Dinamita',
    effect: (_, next) => `Vuela 3 × 3 casillas, ${repeats(next)} por tablero`,
    tip: 'Abre las casillas seguras y marca las minas en un área de 3 × 3. La primera vez solo excavas y no gastas dinamita.',
  },
  minesDensity: {
    name: 'Minas a la carta',
    effect: () => 'Elige pocas, o muchas y más arena',
    tip: 'Pocas minas, tableros rápidos; muchas pagan más. Y nunca tienes que adivinar.',
  },
  minesNext: {
    name: 'while (true)',
    effect: () => 'Tu copiloto empieza el siguiente tablero',
    tip: 'Ahora tu copiloto va de tablero en tablero y guarda la cadena cuando está completa.',
  },
  mergeDesk: { name: 'Abrir 2048', effect: () => 'Un juego nuevo, que paga silicio' },
  mergeYield: { name: 'Horno más caliente', effect: multiplies('silicio') },
  mergeCrew: { name: crewName, effect: crew },
  mergePace: { name: paceName, effect: pace },
  mergeLogic: {
    name: 'Enseñar estrategia',
    effect: levels(
      'Los agentes llevan las fichas a una esquina',
      'Los agentes prueban antes cada jugada',
      'Los agentes cuentan con la próxima ficha',
      'Los agentes miran más lejos si hay poco sitio',
    ),
    tip: smarter,
  },
  mergeGrid: {
    name: 'Tablero de 5 × 5',
    effect: () => 'Fichas mucho más altas, para ti y tus agentes',
    tip: 'Tu próximo tablero tiene 25 casillas. Los agentes también cambian al empezar uno nuevo.',
  },
  mergeUndo: {
    name: 'Deshacer',
    effect: levels(
      'Deshaz un movimiento',
      'Deshaz 3 movimientos por tablero',
      'Deshaz 9 movimientos por tablero',
    ),
    tip: (at) =>
      `Deshaz la jugada con el botón ${at}. Conservas el silicio y lo devuelves con las próximas uniones de este tablero.`,
  },
  mergeCombo: {
    name: 'Combo',
    effect: () => 'Combina en cada movimiento, hasta ×3',
    tip: 'Cada movimiento que combina fichas sube el combo. Uno que no, lo parte por la mitad.',
  },
  mergeHammer: {
    name: 'Martillo',
    effect: (_, next) => `Rompe ${next === 1 ? 'una ficha' : `${next} fichas`} por tablero`,
    tip: 'Elige el martillo y luego una ficha. Al romperla pierdes el historial de jugadas. La última ficha se queda.',
  },
  mergeSeeds: {
    name: 'Fichas más grandes',
    effect: (now, next) =>
      `Empiezas con ${2 ** (next + 1)} en vez de ${2 ** (now + 1)}, y tus agentes también`,
    tip: 'Todas las fichas acaban de duplicarse, y las nuevas empiezan más altas.',
  },
  mergeRescue: {
    name: 'Recolector de basura',
    effect: (_, next) => `Los tableros atascados siguen, ${repeats(next)}`,
    tip: '¿Sin salida? La limpieza se lleva fichas pequeñas y borra el historial de jugadas.',
  },
  mergeHelper: {
    name: 'Copiloto',
    effect: (_, next) => `Mueve cuando paras, ${every(next)}`,
    tip: 'Para dos segundos y toma el control. Con cualquier movimiento tuyo lo recuperas.',
  },
  mergeWild: {
    name: 'Comodines',
    effect: () => 'Algunas fichas nuevas son estrellas y se llevan bien con casi todas',
    tip: 'Una estrella combina con cualquier número hasta su límite, pero nunca con otra estrella. Cosas del ego.',
  },
  mergeNext: {
    name: 'while (true)',
    effect: () => 'Tu copiloto compra el siguiente tablero',
    tip: 'Ahora tu copiloto va de tablero en tablero mientras quede arena.',
  },
  towerDesk: { name: 'Abrir Hanói', effect: () => 'Un juego nuevo, que paga chips' },
  towerCrew: { name: crewName, effect: crew },
  towerPace: { name: paceName, effect: pace },
  towerDisks: {
    name: 'Torres más altas',
    effect: (now, next) => `${now} → ${next} discos, para ti y tus agentes`,
  },
  towerPeg: {
    name: 'Cuarta varilla',
    effect: () => 'Muchos menos movimientos, para ti y tus agentes',
    tip: 'Tu próxima torre tiene una varilla más. 10 discos salen en 49 movimientos en vez de 1023.',
  },
  towerUndo: {
    name: 'Deshacer',
    effect: () => 'Deshaz hasta los últimos 100 movimientos',
    tip: 'Antes de terminar puedes deshacer hasta los últimos 100 movimientos. Se restan del total y recuperas los usos gastados para poner un disco sobre otro menor.',
  },
  towerGuide: {
    name: 'Guía',
    effect: () => 'Unas flechas muestran la mejor jugada',
    tip: 'Levanta donde la flecha apunta hacia arriba y suelta donde apunta hacia abajo.',
  },
  towerFlawless: {
    name: 'Impecable',
    effect: () => 'Las torres perfectas seguidas pagan hasta ×3',
    tip: 'Cumple la meta o mejórala y la próxima torre pagará más, hasta ×3. Si terminas por encima, el bonus se reinicia.',
  },
  towerGrip: {
    name: 'Por lotes',
    effect: (_, next) => `Mueves ${next} discos a la vez, y tus agentes también`,
    tip: 'Desde la próxima torre, los discos viajan en bloque. Tus agentes hacen lo mismo.',
  },
  towerHelper: {
    name: 'Copiloto',
    effect: (_, next) => `Mueve cuando paras, ${every(next)}`,
    tip: 'Para dos segundos y toma el control, siempre con la mejor jugada.',
  },
  towerLoose: {
    name: 'Force push',
    effect: (_, next) => `Pon un disco sobre otro menor, ${repeats(next)}`,
    tip: 'Al soltar un disco sobre otro menor gastas un uso. Mejora la meta para ganar más chips.',
  },
  towerNext: {
    name: 'while (true)',
    effect: () => 'Tu copiloto prepara la siguiente torre',
    tip: 'Ahora tu copiloto va de torre en torre.',
  },
  snakeDesk: { name: 'Abrir Snake', effect: () => 'Un juego nuevo, que paga carga' },
  snakeYield: { name: 'Carga rápida', effect: multiplies('carga') },
  snakeCrew: { name: crewName, effect: crew },
  snakePace: { name: paceName, effect: pace },
  snakeLogic: {
    name: 'Enseñar previsión',
    effect: levels(
      'Los agentes evitan los rincones estrechos',
      'Los agentes siempre se dejan una salida',
      'Los agentes llenan toda la pista',
    ),
    tip: smarter,
  },
  snakeCourt: {
    name: 'Pistas más grandes',
    effect: (now, next) => `${now} × ${now} → ${next} × ${next} casillas, para ti y tus agentes`,
    tip: 'Desde la próxima partida hay más sitio, y cada bocado paga más.',
  },
  snakeSpeed: {
    name: 'Más velocidad',
    effect: levels('Elige Rápido, que paga ×1,4', 'Elige Frenético, que paga ×2'),
    tip: (at) => `Elige la velocidad ${at}, cuando quieras.`,
  },
  snakeFood: {
    name: 'Repetir plato',
    effect: (_, next) => `${next + 1} trozos de comida a la vez en tu pista`,
    tip: 'Ahora hay más comida, así que el próximo bocado nunca queda lejos.',
  },
  snakeGold: {
    name: 'Comida dorada',
    effect: () => 'De vez en cuando, una estrella que paga ×5',
    tip: 'Las estrellas pagan cinco bocados de golpe, pero no se quedan mucho rato.',
  },
  snakeBrake: {
    name: 'Punto de interrupción',
    effect: (_, next) => `Frena justo antes de chocar, ${repeats(next)} por partida`,
    tip: 'Tu serpiente para en el último momento. Tómate tu tiempo y busca una salida.',
  },
  snakeSkin: {
    name: 'Recuperación de fallos',
    effect: (_, next) => `Sobrevive a un choque ${repeats(next)} por partida`,
    tip: 'Sueles perder media cola. Si sigues sin salida, pierdes un poco más. Cada bocado vale lo mismo.',
  },
  snakeHelper: {
    name: 'Copiloto',
    effect: (_, next) => `Conduce cuando paras, ${every(next)}`,
    tip: 'Para dos segundos y toma el control. Con cualquier giro tuyo lo recuperas.',
  },
  snakeOpen: {
    name: 'Desbordamiento',
    effect: () => 'Sales por un lado y entras por el otro',
    tip: 'Los muros están abiertos. Solo tu propia cola puede pararte.',
  },
  snakeReach: {
    name: 'Precarga',
    effect: (_, next) => `Atrapa comida a ${next === 1 ? 'una casilla' : `${next} casillas`}`,
    tip: 'La comida que tienes justo delante es tuya antes de llegar.',
  },
  snakeNext: {
    name: 'while (true)',
    effect: () => 'Tu copiloto empieza la siguiente partida',
    tip: 'Ahora tu copiloto va de partida en partida.',
  },
  plug: {
    name: 'Enchufe',
    effect: (_, next) =>
      next === 1 ? 'Agentes o tableros con carga' : `${next} cosas enchufadas a la vez`,
    tip: 'Los otros juegos tienen ahora un interruptor para sus agentes y otro para su tablero. Prueba uno.',
  },
  voltage: {
    name: 'Voltaje',
    effect: (now, next) =>
      now ? `Enchufado: ×${times(now)} → ×${times(next)}` : 'Lo enchufado trabaja más',
    tip: 'Lo que está enchufado trabaja más con la misma carga.',
  },
  surge: {
    name: 'Turbo',
    effect: (_, next) => `Un juego paga ×${times(next)} durante un rato`,
    tip: 'En cualquier otro juego, elige cuánto dura. Sus tableros y agentes pagan más mientras tanto.',
  },
  nights: {
    name: 'Disponibilidad',
    effect: (now, next) =>
      now === next ? 'Ya no hay límite de tiempo' : `Los agentes siguen sin ti: ${now} → ${next} h`,
  },
  overtime: { name: 'Más núcleos', effect: multiplies('velocidad de todos los agentes') },
  calendar: { name: 'Ley de Moore', effect: multiplies('en todo') },
  queue: {
    name: 'Cola',
    effect: (now, next) => (now === 0 ? 'Compra en cuanto alcanza' : `${now} → ${next} puestos`),
    tip: 'Toca lo que aún no puedas pagar. Se compra en cuanto puedas, incluso si no estás. Las mejoras se quedan en la cola para su siguiente nivel.',
  },
  habits: {
    name: 'Dotfiles',
    effect: () => 'Las herramientas que ya tuviste vuelven solas',
    tip: 'Cada versión recupera ahora tus herramientas en cuanto alcanza. Esto se queda para siempre.',
  },
  sudokuDesk: { name: 'Sudoku', effect: () => 'Paga tokens' },
  sudokuYield: { name: 'Mejor tokenizador', effect: multiplies('tokens') },
  sudokuCrew: { name: crewName, effect: crew },
  sudokuPace: { name: paceName, effect: pace },
  sudokuMarks: {
    name: 'Notas a lápiz',
    effect: () => 'Cada casilla muestra lo que aún puede contener',
    tip: 'Las cifras pequeñas son candidatas. En modo Tachar, elige una para ocultarla y vuelve a elegirla para recuperarla.',
  },
  sudokuLast: {
    name: 'Autocompletar',
    effect: () => 'El último hueco de fila, columna o caja se llena solo',
    tip: 'Cuando queda un único hueco en una fila, columna o caja, se cierra solo.',
  },
  sudokuGrids: {
    name: 'Sudokus más grandes',
    effect: levels('6 × 6, para ti y tus agentes', '9 × 9, para ti y tus agentes'),
    tip: (at) => `Elige el tamaño ${at}. Los grandes pagan mucho más.`,
  },
  sudokuEraser: {
    name: 'Goma de borrar',
    effect: (_, next) =>
      next === 1 ? 'Permite un error más por sudoku' : `Permite ${next} errores más por sudoku`,
    tip: 'Si no, el tercer error acaba el sudoku. Los borrados no cuentan ni bajan la paga.',
  },
  sudokuHouse: {
    name: 'Casa llena',
    effect: () => 'Cada fila, columna y caja completa paga al momento',
    tip: 'Completa varias a la vez con un solo número. Paga mucho más que una a una.',
  },
  sudokuGrades: {
    name: 'Sudokus más difíciles',
    effect: levels(
      'Los complicados pagan más',
      'Los difíciles pagan más',
      'Los diabólicos pagan más que nadie',
    ),
    tip: (at) => `Elige ${at} la dificultad de los de 9 × 9. Sigues sin tener que adivinar.`,
  },
  sudokuHelper: {
    name: 'Copiloto',
    effect: (_, next) => `Escribe números por ti, ${every(next)}`,
    tip: 'Trabaja en tu sudoku mientras esta página está abierta, con las técnicas que has investigado.',
  },
  sudokuDominoes: {
    name: 'Tab, tab, tab',
    effect: () => 'Las casillas con una sola opción se llenan solas',
    tip: 'Ahora un buen número puede desencadenar toda una hilera.',
  },
  sudokuStamp: {
    name: 'Reemplazar todo',
    effect: (_, next) => `Escribe un número en todas partes, ${repeats(next)} por sudoku`,
    tip: 'Elige Todos y luego un número. Todas sus casillas se llenan a la vez.',
  },
  sudokuNext: {
    name: 'while (true)',
    effect: () => 'Tu copiloto empieza el siguiente sudoku',
    tip: 'Ahora tu copiloto va de sudoku en sudoku.',
  },
  studyLines: {
    name: 'Atención',
    effect: () => 'Los agentes de lógica pagan ×2 y mejoran en el sudoku',
  },
  studyPairs: {
    name: 'Reflexión',
    effect: () => 'Los agentes de lógica pagan ×2 y mejoran en el sudoku',
  },
  studyWings: {
    name: 'Búsqueda en árbol',
    effect: () => 'Los agentes de lógica pagan ×2 y mejoran en el sudoku',
  },
  studyPractice: { name: 'Teclado mecánico', effect: multiplies('en tableros a mano') },
  studyTempo: { name: 'Baja latencia', effect: multiplies('velocidad de los copilotos') },
  studyOffices: {
    name: 'Subagentes',
    effect: (now, next) => `${next - now} agentes más en cada juego`,
  },
  studyShifts: { name: 'Paralelismo', effect: multiplies('velocidad de todos los agentes') },
  studyReviews: { name: 'Destilación', effect: multiplies('por cada parámetro') },
  pipesDesk: { name: 'Tuberías', effect: () => 'Paga banda' },
  pipesYield: { name: 'Tubos más anchos', effect: multiplies('banda') },
  pipesCrew: { name: crewName, effect: crew },
  pipesPace: { name: paceName, effect: pace },
  pipesLogic: {
    name: 'Enseñar enrutamiento',
    effect: levels(
      'Los agentes empiezan por los bordes',
      'Los agentes solo giran lo que encaja de una forma',
      'Los agentes ven todo el tablero a la vez',
    ),
    tip: 'Tus agentes malgastan ahora menos giros.',
  },
  pipesTurn: {
    name: 'Full duplex',
    effect: () => 'Las piezas también giran a la izquierda',
    tip: 'Haz clic derecho o mantén pulsado para invertir el giro elegido. El atajo siempre gira a la izquierda.',
  },
  pipesSnug: {
    name: 'Plug and play',
    effect: () => 'Junto al agua, lo que encaja de una sola forma gira solo',
    tip: 'Lleva agua hasta una pieza. Si solo encaja de una forma, gira sola, y quizá también la siguiente. La última que has girado tú no se discute.',
  },
  pipesWorks: {
    name: 'Redes más grandes',
    effect: levels(
      '7 × 9, para ti y tus agentes',
      '9 × 11, para ti y tus agentes',
      '11 × 15, para ti y tus agentes',
    ),
    tip: (at) => `Elige el tamaño ${at}. Las redes grandes pagan mucho más.`,
  },
  pipesThrift: {
    name: 'Code golf',
    effect: () => 'Menos giros de los necesarios pagan hasta ×2',
    tip: 'Los giros que hace una herramienta por ti no cuentan. Ahorra tantos como puedas.',
  },
  pipesPressure: {
    name: 'Ráfaga',
    effect: () => 'El agua que inunda muchas piezas paga al momento',
    tip: 'Prepáralo todo detrás de una pieza y gírala la última.',
  },
  pipesPatch: {
    name: 'Parches',
    effect: (_, next) =>
      next === 1 ? 'Una pieza puede quedar seca' : `${next} piezas pueden quedar secas`,
    tip: 'Cada parche te permite dejar una pieza más sin agua. El contador ya lo tiene en cuenta.',
  },
  pipesRubber: {
    name: 'Adaptador',
    effect: (_, next) => `Encaja en todas partes, ${repeats(next)} por tablero`,
    tip: 'Elige Adaptador y luego una pieza. Recibe agua por todos los lados.',
  },
  pipesHelper: {
    name: 'Copiloto',
    effect: (_, next) => `Gira piezas por ti, ${every(next)}`,
    tip: 'Trabaja en tu tablero mientras esta página está abierta. Si una pieza encaja de varias formas, a veces se para un momento a hacerse el interesante.',
  },
  pipesNext: {
    name: 'while (true)',
    effect: () => 'Tu copiloto empieza el siguiente tablero',
    tip: 'Ahora tu copiloto va de tablero en tablero.',
  },
  main: {
    name: 'Pipeline',
    effect: (now, next) =>
      now === 0 ? 'Une tres juegos para que los agentes se ayuden' : `${now} → ${next} juegos`,
    tip: 'Cada agente aguas arriba sube la paga de los juegos que van detrás. Pon al final lo que más necesites.',
  },
  nonogramDesk: { name: 'Nonograma', effect: () => 'Paga píxeles' },
  nonogramYield: { name: 'Más resolución', effect: multiplies('píxeles') },
  nonogramCrew: { name: crewName, effect: crew },
  nonogramPace: { name: paceName, effect: pace },
  nonogramLogic: {
    name: 'Enseñar a dibujar',
    effect: levels(
      'Los agentes van donde algo ha cambiado',
      'Los agentes empiezan donde las pistas dicen más',
      'Los agentes pintan dos casillas por trazo',
    ),
    tip: smarter,
  },
  nonogramCrosses: {
    name: 'Cruces',
    effect: () => 'Las filas y columnas acabadas tachan lo que queda',
    tip: 'Cuando una fila o columna tiene toda su pintura, el resto se llena de cruces.',
  },
  nonogramSizes: {
    name: 'Dibujos más grandes',
    effect: levels(
      '8 × 8 para ti y tus agentes, con nuevas series que colgar',
      '10 × 10 para ti y tus agentes, con nuevas series que colgar',
      '15 × 15 para ti y tus agentes, con una nueva serie que colgar',
    ),
    tip: (at) => `Elige el tamaño ${at}. Los dibujos grandes pagan mucho más.`,
  },
  nonogramEraser: {
    name: 'Goma de borrar',
    effect: (_, next) =>
      next === 1 ? 'Permite un error más por dibujo' : `Permite ${next} errores más por dibujo`,
    tip: 'Si no, el tercer error acaba el dibujo. Los borrados no cuentan ni bajan la paga.',
  },
  nonogramLines: {
    name: 'Líneas de barrido',
    effect: () => 'Cada fila y columna acabada paga al momento',
    tip: 'Acaba varias con una sola casilla. Paga mucho más que una a una.',
  },
  nonogramRunning: {
    name: 'Relleno',
    effect: () => 'La pintura sigue hasta donde es seguro',
    tip: 'Ahora una casilla pinta también lo que es seguro en su fila y su columna.',
  },
  nonogramStart: {
    name: 'Semilla',
    effect: (_, next) =>
      next === 1 ? 'Una línea ya viene pintada' : `${next} líneas ya vienen pintadas`,
    tip: 'Cada dibujo empieza con algunas filas o columnas hechas.',
  },
  nonogramRoller: {
    name: 'Rodillo',
    effect: (_, next) => `Pinta una línea entera, ${repeats(next)} por dibujo`,
    tip: 'Elige el rodillo y luego una pista para completar la fila o la columna. Si eliges una casilla, pintas su fila.',
  },
  nonogramHelper: {
    name: 'Copiloto',
    effect: (_, next) => `Pinta casillas por ti, ${every(next)}`,
    tip: 'Trabaja en tu dibujo mientras esta página está abierta, donde las pistas lo permiten.',
  },
  nonogramNext: {
    name: 'while (true)',
    effect: () => 'Tu copiloto empieza el siguiente dibujo',
    tip: 'Ahora tu copiloto va de dibujo en dibujo.',
  },
  arrowsDesk: { name: 'Flechas', effect: () => 'Paga señales' },
  arrowsYield: { name: 'Señal amplificada', effect: multiplies('señales') },
  arrowsCrew: { name: crewName, effect: crew },
  arrowsPace: { name: paceName, effect: pace },
  arrowsLogic: {
    name: 'Enseñar a anticipar',
    effect: levels(
      'Los agentes miran si el camino está libre',
      'Los agentes siguen una cadena empezada',
      'Los agentes despejan antes una cadena larga',
    ),
    tip: smarter,
  },
  arrowsTrace: {
    name: 'Traza de pila',
    effect: () => 'Muestra qué flechas pueden salir',
    tip: 'Las flechas en color tienen el camino libre.',
  },
  arrowsSizes: {
    name: 'Tableros más grandes',
    effect: levels(
      '7 × 8, para ti y tus agentes',
      '9 × 11, para ti y tus agentes',
      '12 × 15, para ti y tus agentes',
    ),
    tip: (at) => `Elige el tamaño ${at}. Los grandes pagan mucho más.`,
  },
  arrowsFlush: {
    name: 'Flush',
    effect: () => 'Cuando ninguna flecha estorba a otra, salen todas',
    tip: 'Deshaz el último nudo y el resto se va solo.',
  },
  arrowsGrace: {
    name: 'Fallo leve',
    effect: (_, next) =>
      `${next === 1 ? 'Un toque' : `${next} toques`} en flechas bloqueadas no ${next === 1 ? 'rompe' : 'rompen'} la cadena`,
    tip: 'Si chocas durante una cadena, gastas un uso para mantenerla.',
  },
  arrowsChain: {
    name: 'Recursión de cola',
    effect: (now, next) => `Cada eslabón suma +${100 + 50 * now}% → +${100 + 50 * next}%`,
    tip: 'Las cadenas largas pagan ahora mucho más. Mira bien antes de empezar una.',
  },
  arrowsBuffer: {
    name: 'Búfer',
    effect: (_, next) =>
      next === 1
        ? 'Una flecha liberada un turno antes también sigue la cadena'
        : `También una liberada ${next} turnos antes`,
    tip: 'Mientras dure la cadena, también puedes continuarla con una flecha que liberaste hace poco.',
  },
  arrowsForce: {
    name: 'Anulación',
    effect: (_, next) => `Lanza una flecha bloqueada, ${repeats(next)} por tablero`,
    tip: 'Fuerza la salida de una flecha bloqueada para seguir la cadena. Si el camino está libre, no gastas usos y se aplican las reglas habituales.',
  },
  arrowsHelper: {
    name: 'Copiloto',
    effect: (_, next) => `Lanza flechas por ti, ${every(next)}`,
    tip: 'Trabaja en tu tablero mientras esta página está abierta y sigue tus cadenas.',
  },
  arrowsNext: {
    name: 'while (true)',
    effect: () => 'Tu copiloto empieza el siguiente tablero',
    tip: 'Ahora tu copiloto va de tablero en tablero.',
  },
  hooks: {
    name: 'Ganchos',
    effect: (now, next) =>
      now === 0 ? 'Una regla tuya: si pasa esto, haz aquello' : `${now} → ${next} ganchos`,
    tip: 'Escríbelos en esta página. Funcionan en todos los juegos, también cuando no estás.',
  },
  hookEffects: {
    name: 'Uso de herramientas',
    effect: levels(
      'Los ganchos pueden mandar horas extra',
      'Los ganchos pueden encender un turbo',
      'Los ganchos pueden ir de compras',
      'Los ganchos pueden refrescar tu contexto',
      'Los ganchos pueden entrenar una versión nueva',
    ),
    tip: 'Tus ganchos pueden hacer una cosa más. Si uno activa a otro, ese otro es más fuerte.',
  },
  hookEvents: {
    name: 'Escucha de eventos',
    effect: levels(
      'Los ganchos notan cuándo ganan los agentes',
      'Los ganchos notan cinco victorias seguidas',
      'Los ganchos notan un turbo',
      'Los ganchos notan lo que se compra',
      'Los ganchos notan tu regreso',
      'Los ganchos notan una versión nueva',
    ),
    tip: 'Tus ganchos pueden esperar una cosa más. Las que son raras valen mucho más.',
  },
  hookGain: { name: 'Amplificador', effect: multiplies('en cada gancho') },
  hookRelay: {
    name: 'Repetidor',
    effect: (now, next) =>
      `+${times(now * 100)}% → +${times(next * 100)}% por cada gancho anterior`,
  },
  mainStrength: {
    name: 'Rendimiento',
    effect: (now, next) =>
      `+${times(now * 100)}% → +${times(next * 100)}% por cada agente aguas arriba`,
  },
  passwordDesk: { name: 'Contraseña', effect: () => 'Paga en lo que hacen sus juegos' },
  passwordNotes: {
    name: 'Notas',
    effect: () => 'Tachan lo que no puede ser y cuentan lo demás',
    tip: 'Elige un hueco y se tachan los juegos que no pueden ir ahí. Si insistes, nadie te lo impide.',
  },
  passwordFill: {
    name: 'Autorrelleno',
    effect: () => 'Pone un código que aún puede ser el bueno',
    tip: (at) =>
      `Usa el botón ${at} para rellenar los huecos. Conserva tu selección si encaja con las pistas. Si no encaja o ya has llenado todas las casillas, elige una combinación nueva.`,
  },
  passwordSizes: {
    name: 'Contraseñas más seguras',
    effect: levels(
      '3 huecos, 6 juegos para elegir',
      '4 huecos, 6 juegos para elegir',
      '4 huecos, 8 juegos para elegir',
      '5 huecos, 8 juegos para elegir',
    ),
    tip: 'Cuesta más acertar, pero hay más premio. Si ya has colocado un juego o has hecho un intento, la mejora se aplica a la próxima cerradura.',
  },
  passwordSticky: {
    name: 'Nota adhesiva',
    effect: () => 'Lleva escrito un juego de cada contraseña',
    tip: 'Debajo del teclado, cómo no. El juego de la nota está en su sitio. Si ya has empezado a probar combinaciones, busca la nota en la próxima cerradura.',
  },
  passwordHelper: {
    name: 'Descifrador',
    effect: () => 'Abre cerraduras por su cuenta',
    tip: 'Sigue trabajando estés donde estés. Abre una cerradura antes de que él pruebe nada y dentro habrá cuatro veces más.',
  },
  reversiDesk: { name: 'Reversi', effect: () => 'Paga en lo que hacía la versión anterior' },
  reversiHint: {
    name: 'Segunda opinión',
    effect: () => 'Muestra dónde jugaría esta versión',
    tip: 'El aro discontinuo es su sugerencia. Siempre está segura y a veces acierta.',
  },
  reversiUndo: {
    name: 'Deshacer',
    effect: levels('Deshaz una jugada por tablero', 'Deshaz 3 jugadas por tablero'),
    tip: (at) =>
      `El botón que hay ${at} deshace tu última jugada y también la respuesta. El otro lado hace como si nada.`,
  },
  reversiBoard: {
    name: 'Tablero completo',
    effect: () => '8 × 8, con más fichas que ganar',
    tip: 'Desde ahora los tableros son de 8 × 8, salvo el que tengas a medias. Más sitio para ganar y para arrepentirse.',
  },
  reversiCorner: {
    name: 'Ventaja',
    effect: () => 'Una esquina es tuya desde el principio',
    tip: 'Nadie puede darle la vuelta a una esquina. La versión anterior lo llama trampa. Tú lo llamas experiencia.',
  },
  reversiHelper: {
    name: 'Juego automático',
    effect: () => 'Esta versión juega sola',
    tip: 'Sigue jugando aunque cambies de juego. Si haces o deshaces una jugada, te deja un minuto para pensar. El minuto sigue corriendo aunque cierres la página.',
  },
  lifeDesk: { name: 'Vida', effect: () => 'Las supervivientes ayudan a tus agentes' },
  lifeSight: {
    name: 'Vista previa',
    effect: levels('Muestra tus células un paso después', 'Muestra tus células 4 pasos después'),
    tip: 'Los puntos muestran quién seguirá con vida. A partir de ahí, vuelve a decidir el destino.',
  },
  lifeMemory: {
    name: 'Banco de semillas',
    effect: () => 'Recupera de dónde salieron las que trabajan',
    tip: (at) =>
      `El botón que hay ${at} devuelve a las que trabajan a su punto de partida. Mueve una célula y el mérito será todo tuyo.`,
  },
  lifePace: {
    name: 'Cámara rápida',
    effect: levels('Tus partidas van 3 veces más rápido', 'Tus partidas van 10 veces más rápido'),
    tip: 'Solo vale para las tuyas. El jardinero tiene todo el tiempo del mundo.',
  },
  lifeHelper: {
    name: 'Jardinero',
    effect: () => 'Prueba células sin parar y por su cuenta',
    tip: 'Toma a las que están trabajando, mueve o añade una célula o dos y cruza los dedos. Estés donde estés, los sigue cruzando.',
  },
}

const games: Record<Play, string> = {
  mines: 'Buscaminas',
  merge: '2048',
  tower: 'Hanói',
  snake: 'Snake',
  sudoku: 'Sudoku',
  pipes: 'Tuberías',
  nonogram: 'Nonograma',
  arrows: 'Flechas',
  password: 'Contraseña',
  reversi: 'Reversi',
  life: 'Vida',
}

const places: Record<Play, string> = {
  mines: 'Cantera',
  merge: 'Refinería',
  tower: 'Fábrica de chips',
  snake: 'Central eléctrica',
  sudoku: 'Biblioteca',
  pipes: 'Centralita',
  nonogram: 'Cuarto oscuro',
  arrows: 'Sala de control',
  password: 'Archivo',
  reversi: 'Arena',
  life: 'Invernadero',
}

/** Why a save can't be opened. */
export const problems: Record<SaveProblem, string> = {
  unavailable:
    'no se pudo cargar la actualización de la partida. Comprueba la conexión e inténtalo de nuevo',
  notASave: 'este texto no es una partida guardada',
  damaged: 'la partida guardada está dañada',
  tooOld: 'la partida guardada es demasiado antigua para esta versión del juego',
  storage:
    'el navegador no pudo actualizar los ajustes de la copia de seguridad. Revisa el espacio disponible y vuelve a intentarlo',
  tooNew: 'la partida guardada viene de una versión más nueva del juego',
}

const words: Text = {
  style: {
    names: {
      digits: 3,
      all: ['', 'M', 'B', 'T', 'C', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'].flatMap((name) =>
        name ? [`\u00a0${name}`, `\u00a0mil\u00a0${name}`] : ['\u00a0mil'],
      ),
    },
    units: ['\u00a0d', '\u00a0h', '\u00a0min', '\u00a0s'],
    gap: ' ',
    marks: ['.', ','],
  },
  title: 'Still Thinking',
  kind: 'juego idle de puzles',
  about: ['¿Tu IA sigue pensando?', 'Resuelve un puzle. Tus agentes se encargan del resto.'],
  records: 'Registro',
  pages: 'Páginas',
  loading: 'Pensando…',
  notSaving:
    'El navegador no puede guardar la partida ahora. Descarga una copia desde el menú antes de cerrar el juego.',
  elsewhere: {
    heading: 'Ya está abierto en otra pestaña',
    body: 'Solo se puede jugar en una pestaña a la vez, para que tu progreso no se descuadre.',
    action: 'Jugar aquí',
  },
  unreadable: {
    confirm: 'Sobrescribir esta partida',
    heading: 'No se pudo abrir tu partida',
    body: (problem) =>
      `Parece que ${problems[problem]}. No se ha cambiado nada. Copia la partida si quieres conservarla, porque una nueva la reemplazará.`,
    copy: 'Copiar la partida',
    startOver: 'Empezar una nueva',
  },
  crashed: {
    heading: 'El juego ha dejado de funcionar',
    body: 'Recarga para volver al último guardado. Puede que falten las últimas jugadas.',
    action: 'Recargar',
  },
  missing: {
    retry: 'Reintentar',
    heading: 'Esta página no ha llegado',
    body: 'Comprueba tu conexión y vuelve a intentarlo.',
    action: 'Recargar',
  },
  update: {
    heading: 'Nueva versión',
    body: 'Hay una versión más nueva del juego. Tu progreso se viene contigo.',
    action: 'Actualizar',
    later: 'Luego',
  },
  menu: {
    report: 'Comentarios',
    open: 'Menú',
    close: 'Cerrar',
    language: 'Idioma',
    mute: 'Quitar el sonido',
    unmute: 'Poner el sonido',
    copied: (file, at) => `Copiado en ${file} a las ${at}`,
    notCopied: (file) => `Sin copiar en ${file}`,
  },
  fetching: {
    theme: 'Descargando el tema',
    failed: 'El tema no ha llegado. ¿Tienes conexión?',
  },
  games,
  place: (game, number) => `${places[game]} #${number}`,
  lead: (name) => `${name}. `,
  within: (name) => name.toLowerCase(),
  discard: {
    question: '¿Descartar este tablero sin acabar?',
    confirm: 'Descartarlo',
    cancel: 'Seguir jugando',
  },
  next: { board: (label) => `Siguiente: ${label}`, now: '¿Ya?' },
  stock: {
    ore: 'Arena',
    alloy: 'Silicio',
    hours: 'Chips',
    charge: 'Carga',
    insight: 'Tokens',
    flow: 'Banda',
    plates: 'Píxeles',
    signals: 'Señales',
  },
  rate: (each) => (each === 0 ? '' : `${each > 0 ? '+' : '−'}${amount(Math.abs(each))}/s`),
  amount,
  price,
  shop: {
    see: (name) => `Ver primera mejora · ${name}`,
    quartz: '¡Arena de lujo!',
    tools: 'Herramientas',
    numbers: 'Mejoras',
    owned: 'En uso',
    more: (tools) => `Mostrar ${tools} más`,
    fewer: 'Ver menos herramientas',
    affordable: (n) => `Puedes comprar ${n}`,
    again: 'Restaurar',
    free: 'Gratis',
    upgrades,
    level: (level, highest) =>
      highest === null || highest > 6 ? `Nivel ${level}` : `${level} de ${highest}`,
    soon: (seconds) => `en ${duration(seconds)}`,
    buyAll: (things) => `Aceptar todo (${things})`,
    queue: {
      heading: 'Cola',
      remove: (name, game) => `Sacar de la cola: ${name}, ${game}`,
      listed: (tool) => (tool ? 'En cola' : 'Sigue comprando'),
    },
  },
  bots: {
    heading: (bots) => (bots === 1 ? 'Tu agente' : `Tus ${bots} agentes`),
    shift: (seconds) =>
      seconds === null ? 'Sin límite de tiempo' : `Hasta ${duration(seconds)} en tu ausencia`,
    waiting: 'Esperando arena',
    boards: 'Juegan a lo mismo que tú',
    merging: 'Arena para tableros nuevos',
    mergingOptions: { yes: 'Pueden usarla', no: 'Ahorrarla' },
    momentum: (multiplier) => `Caché caliente ×${times(multiplier)}`,
    example: (multiplier) => `Aprendido de tus herramientas ×${times(multiplier)}`,
    main: (multiplier) => `Pipeline ×${times(multiplier)}`,
    trained: (seconds) => `Entrenados por ti ${duration(seconds)}`,
  },
  howTo: {
    open: 'Cómo se juega',
    close: 'A jugar',
    tools: 'Tus herramientas',
    mines: {
      cards: [
        'Excava todas las casillas seguras para ganar arena. Si explotas, cobras por lo que ya excavaste.',
        'El número cuenta las minas vecinas, también en diagonal.',
        'Las banderas son opcionales. Siempre hay una solución sin jugar a la lotería.',
      ],
      mouse: [
        ['Clic', 'usar la herramienta elegida'],
        ['Clic derecho', 'marcar'],
      ],
      keys: [
        ['←↑↓→', 'moverse'],
        ['Intro', 'usar la herramienta elegida'],
        ['F', 'marcar'],
        ['N', 'tablero nuevo'],
      ],
      touch: [
        ['Tocar', 'usar la herramienta elegida'],
        ['Mantener', 'marcar en modo Excavar, excavar en los demás'],
      ],
    },
  },
  tip: {
    close: 'Entendido',
    places: {
      above: 'arriba',
      below: 'abajo',
      left: 'a la izquierda',
      right: 'a la derecha',
      near: 'en esta página',
    },
  },
  helper: 'Copiloto',
  power: {
    plugHand: 'Enchufar mis tableros',
    plugCrew: 'Enchufar estos agentes',
    hand: (voltage, takes) =>
      `Paga ×${times(voltage)} por el ${takes * 100}% de la carga de tus serpientes`,
    crew: (voltage, takes) =>
      `Velocidad ×${times(voltage)} por el ${takes * 100}% de la carga de tus serpientes`,
    surge: (pay) => `Turbo ×${times(pay)}`,
    forCharge: 'por carga',
    left: (seconds) => `quedan ${duration(seconds)}`,
    length: (seconds) => (seconds < 60 ? `${seconds} s` : `${seconds / 60} min`),
    price,
    charge: ' de carga',
    balanced: 'Lo decide el balanceador de carga',
  },
  gained: (name, value) => `+${amount(value)} ${name}`,
  chips: {
    pay: (by) => ({
      label: `Paga ×${times(by)}`,
      about: 'Lo que pagan tus propios tableros. Crece con tus mejoras y con tus agentes.',
    }),
    streak: (wins, risky) => ({
      label: `Racha ${wins}`,
      about: `Cada punto de racha suma un 5 % a lo que ganas en tus tableros. ${(risky && halves[risky]) ?? 'Aquí nada puede romperla. Disfruta.'}`,
    }),
    focus: (seconds) => ({
      label: `Contexto fresco ${duration(seconds)}`,
      about: 'Has descansado bien. Tus tableros pagan ×4 durante este tiempo.',
    }),
    eraser: (erasers) => ({
      label: erasers === 1 ? '1 goma' : `${erasers} gomas`,
      about: 'Errores que aún puedes borrar en este tablero. Si los borras, cobras lo mismo.',
    }),
    fuse: (fuses) => ({
      label: fuses === 1 ? '1 mecha' : `${fuses} mechas`,
      about: 'Cada mecha que te queda convierte una mina que pises en una bandera.',
    }),
    combo: (by) => ({
      label: `Combo ×${times(by)}`,
      about:
        'Sube con cada movimiento que combina, hasta ×3. Uno que no combina lo parte por la mitad.',
    }),
    rescue: (rescues) => ({
      label: rescues === 1 ? '1 limpieza' : `${rescues} limpiezas`,
      about:
        'Cada limpieza quita fichas pequeñas si te atascas. También borra el historial de movimientos.',
    }),
    stars: (highest) => ({
      label: `Estrellas hasta ${highest}`,
      about:
        'Las estrellas combinan hasta este número. Lo demás les queda grande, y entre ellas no se soportan.',
    }),
    flawless: (by) => ({
      label: `Impecable ×${times(by)}`,
      about:
        'Cumple la meta o mejórala y la próxima torre pagará más, hasta ×3. Si terminas por encima, el bonus se reinicia.',
    }),
    twist: (name, about) => ({ label: `Bug: ${name}`, about }),
    easel: {
      label: 'Un recuerdo',
      about: 'Acaba este dibujo y lo recordarás para siempre.',
    },
    patches: (tiles) => ({
      label: tiles === 1 ? '1 parche' : `${tiles} parches`,
      about: 'Puedes terminar con este número de piezas sin agua.',
    }),
    grace: (taps) => ({
      label: taps === 1 ? '1 fallo leve' : `${taps} fallos leves`,
      about: 'Toques que te quedan en flechas bloqueadas sin romper la cadena.',
    }),
    solved: (boards) => ({
      label: boards === 1 ? '1 resuelto' : `${count(boards)} resueltos`,
      about: 'Tableros resueltos en todas las versiones, incluidos los que resolvió tu copiloto.',
    }),
    best: (tile) => ({
      label: `Récord ${tile}`,
      about: 'La ficha más alta que has conseguido.',
    }),
    longest: (bites) => ({
      label: `Récord ${bites}`,
      about: 'Lo máximo que has comido en una partida.',
    }),
    brakes: (stops) => ({
      label: stops === 1 ? '1 frenada' : `${stops} frenadas`,
      about: 'Frenadas automáticas que te quedan. Las recuperas al empezar otra partida.',
    }),
    skins: (skins) => ({
      label: skins === 1 ? '1 recuperación' : `${skins} recuperaciones`,
      about:
        'Recuperaciones que te quedan. La cola se acorta hasta abrirte paso y cada bocado vale lo mismo.',
    }),
  },
  away: {
    heading: 'Mientras no estabas',
    about: (seconds, worked) =>
      worked < seconds
        ? `Has estado fuera ${duration(seconds)}. Tus agentes han trabajado ${duration(worked)} de ese tiempo.`
        : `Has estado fuera ${duration(seconds)}, y tus agentes han trabajado todo el rato.`,
    before: 'Antes de compras y reinicios',
    spent: (sand) =>
      `Tus agentes gastaron ${amount(sand)} de arena en tableros de 2048. Ya está descontado.`,
    bought: 'Comprado para ti',
    versions: (versions) =>
      versions === 1
        ? 'Mientras tanto ha empezado una versión nueva.'
        : `Mientras tanto han empezado ${versions} versiones nuevas.`,
    item: (name, times) => (times > 1 ? `${name} ×${times}` : name),
    close: 'Seguir',
  },
  mines: {
    haul: (ore) => `Botín: ${amount(ore)} de arena`,
    bank: (ore) => `Guardar ${amount(ore)} de arena`,
    next: (bonus) => `El siguiente paga ×${times(bonus)}`,
    fresh: 'Excava donde quieras. La primera vez es segura.',
    playing: (safe, flags, mines) =>
      flags > mines
        ? `Sobran banderas · ${flags}/${mines}`
        : `Quedan ${safe} por abrir · Banderas ${flags}/${mines}`,
    won: '¡Resuelto!',
    lost: 'Eso era una mina.',
    stamp: 'Resuelto',
    size: 'Tamaño del tablero',
    sizes: {
      small: 'Pequeño',
      medium: 'Mediano',
      large: 'Grande',
      huge: 'Enorme',
      expert: 'Experto',
    },
    density: 'Minas',
    densities: { few: 'Pocas', usual: 'Normal', many: 'Muchas' },
    choice: (name, pay) => (pay === 1 ? name : `${name} ×${times(pay)}`),
    tool: 'Herramienta',
    tools: { dig: 'Excavar', flag: 'Marcar' },
    blast: (left) => `Volar (${left})`,
    newBoard: 'Tablero nuevo',
    board: (width, height) => `Tablero de Buscaminas, ${width} por ${height}`,
    square: (row, column, contents) => `Fila ${row}, columna ${column}, ${contents}`,
    contents: {
      covered: 'tapada',
      glitter: 'cristal tapado',
      flag: 'marcada',
      mine: 'mina',
      exploded: 'la mina que excavaste',
      wrongFlag: 'marcada por error',
      open: (near) => (near === 0 ? 'vacía' : `${near}`),
    },
  },
  twists: {
    mines: {
      name: 'Sin control de límites',
      about: 'Los bordes opuestos se tocan, y los números cuentan a través de ellos.',
    },
    merge: { name: 'Doble clic', about: 'Cada movimiento trae dos fichas nuevas.' },
    tower: { name: 'Cable corto', about: 'Los discos solo pasan a una varilla vecina.' },
    snake: {
      name: 'Error de signo',
      about:
        'Al comer se intercambian la cabeza y la cola si esta tiene salida. Si queda poco espacio delante, el juego se pausa.',
    },
    sudoku: {
      name: 'Nuevos requisitos',
      about: 'Las dos diagonales también tienen cada número una vez.',
    },
    pipes: {
      name: 'Loopback',
      about:
        'Los extremos izquierdo y derecho se conectan entre sí. Por arriba y por abajo no se puede salir.',
    },
    nonogram: {
      name: 'Datos perdidos',
      about:
        'La interrogación oculta una pista. No significa cero. Usa las demás pistas para deducir lo que falta.',
    },
    arrows: {
      name: 'Interbloqueo',
      about: 'Algunas flechas van atadas de dos en dos y solo salen juntas.',
    },
  },
  steps: {
    page: 'Entrenar',
    edition: (number) => `Versión ${number}`,
    newEdition: 'Entrenar una versión nueva',
    volume: (number) => `Generación ${number}`,
    newVolume: (number) => `Ceder el paso a la Generación ${number}`,
  },
  copied: 'Copiado',
  copyFailed: 'El navegador ha bloqueado la copia',
}

export default words
