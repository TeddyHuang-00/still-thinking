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
    now === next ? `×${times(now)} ${what}` : multiplies(what)(now, next)

const talents: Record<Talent, { name: string; about: string }> = {
  streak: { name: 'Racha', about: 'Cada punto de racha te da un 5 % más, hasta ×2.' },
  rested: {
    name: 'Contexto fresco',
    about:
      'Tras un minuto sin jugar, cada 8 s de descanso guardas 1 s de ganancias ×4 para ti. Hasta 1 h.',
  },
  nerve: {
    name: 'try / catch',
    about: 'Una mina se lleva solo medio botín. Cada victoria cuenta doble para la racha.',
  },
  secondNature: {
    name: 'Reintento',
    about: 'Mechas, martillos, frenadas y demás funcionan una vez más en cada tablero.',
  },
  virtuoso: { name: 'Estado de flujo', about: 'Tu racha sigue subiendo hasta ×3.' },
  momentum: {
    name: 'Caché caliente',
    about: 'Si los dejas solos, los agentes llegan hasta ×9 en 4 horas.',
  },
  nightShift: {
    name: 'Daemon',
    about: 'Los agentes trabajan el doble de tiempo mientras no estás.',
  },
  veterans: {
    name: 'Kit de inicio',
    about:
      'Empiezas con los cuatro primeros juegos abiertos y al menos dos agentes en cada juego principal desbloqueado.',
  },
  foreman: {
    name: 'Autoaceptar',
    about:
      'Compra mejoras automáticamente si cada nivel cuesta como mucho el 10 % de cada recurso que tienes. No compra herramientas.',
  },
  longHaul: {
    name: 'Trabajo nocturno',
    about: 'La caché sigue calentándose hasta ×13 en un día.',
  },
  apprentices: {
    name: 'Few-shot',
    about:
      'Cada victoria añade 1 h de ganancias ×2,5 para los agentes de ese juego. Acumula hasta 8 h.',
  },
  sharedNotes: {
    name: 'Contexto compartido',
    about: 'Si ganas, cobras además un minuto de los agentes de ese juego.',
  },
  rounds: {
    name: 'Cambio de contexto',
    about: 'Tras ganar, cobras el doble en los demás juegos hasta tu próxima victoria.',
  },
  openLessons: {
    name: 'Aprendizaje por transferencia',
    about: 'Si ganas, entrenas a los agentes de todos los juegos.',
  },
  duet: {
    name: 'Mira, sin manos',
    about: 'Tus copilotos cobran la paga completa cuando juegan solos.',
  },
  growth: {
    name: 'Actualización automática',
    about: 'Los tableros nuevos toman el mejor tamaño que haya. Elige otro y se queda.',
  },
  bulk: {
    name: 'Aceptar todo',
    about:
      'Compra todo lo que puedas de una vez. Primero las herramientas, reservando recursos para las que están en cola.',
  },
  routine: {
    name: 'Ajustes sincronizados',
    about: 'Tus tamaños, enchufes y cola vuelven en cada versión nueva.',
  },
  finish: {
    name: 'Autocompletar',
    about:
      'Te echa una mano con el último 20 % mientras juegas. Funciona en los juegos principales salvo 2048 y Snake.',
  },
  reflex: {
    name: 'Just in time',
    about: 'Activa un turbo corto en el juego actual si cuesta como mucho el 10 % de tu carga.',
  },
  opening: {
    name: 'Código repetitivo',
    about:
      'Te echa una mano con el primer 20 % mientras juegas. Funciona en los juegos principales salvo 2048 y Snake.',
  },
  balance: {
    name: 'Balanceador de carga',
    about:
      'Mientras juegas, tus tableros tienen prioridad. Los enchufes libres van a los equipos que más ganan.',
  },
  printer: {
    name: 'Compilación nocturna',
    about:
      'En tu ausencia o tras 10 min de inactividad, empieza una versión nueva si al menos duplica tus parámetros. Para al llegar a la meta de la generación.',
  },
  curator: {
    name: 'Memoria fotográfica',
    about: 'Los recuerdos vuelven solos, por hasta la mitad de tus píxeles.',
  },
  buyer: {
    name: 'Backlog',
    about:
      'Compra herramientas de menor a mayor precio y reserva recursos para las que están en cola.',
  },
  headStart: {
    name: 'Listo para revisión',
    about:
      'Tras 10 min de ausencia, intenta completar el 60 % de cada tablero principal, salvo en 2048 y Snake.',
  },
  diploma: {
    name: 'Fine-tuning',
    about: 'Ahora cada victoria suma 2 h de ganancias ×2,5 para los agentes, hasta 16 h en total.',
  },
}

const words: Later = {
  merge: {
    lastTile: 'La última ficha se queda. Algo habrá que deslizar.',
    owed: (value) => ({
      label: `${price(value)} de silicio por devolver`,
      about:
        'Te quedaste con el silicio al deshacer la jugada. Las siguientes uniones de este tablero saldan la deuda primero.',
    }),
    highest: (tile) => `Ficha más alta: ${tile}`,
    stuck: 'Ya no puedes deslizar fichas.',
    newBoard: (ore) => `Tablero nuevo por ${price(ore)} de arena`,
    undo: (left) => `Deshacer (${left})`,
    hammer: (left) => `Martillo (${left})`,
    smash: 'Elige la ficha que quieres romper.',
    tile: (value) => `Romper: ${value}`,
    wild: 'estrella',
    slide: {
      left: 'Deslizar a la izquierda',
      up: 'Deslizar hacia arriba',
      down: 'Deslizar hacia abajo',
      right: 'Deslizar a la derecha',
    },
    board: 'Tablero de 2048',
    row: (row, cells) => `Fila ${row}: ${cells.join(', ')}`,
    empty: 'vacía',
  },
  tower: {
    playing: (moves, fewest) => `Movimientos ${count(moves)} · Meta ${count(fewest)}`,
    done: (moves, fewest) =>
      moves < fewest
        ? `¡Lista en ${moves}, menos que el mínimo!`
        : moves === fewest
          ? `Perfecta: lista en ${moves} movimientos`
          : `Lista en ${moves} movimientos. Lo perfecto son ${fewest}.`,
    stamp: 'Apilada',
    newTower: 'Torre nueva',
    disks: (height) => `${height} discos`,
    fewer: 'Menos discos',
    more: 'Más discos',
    undo: 'Deshacer',
    loose: (left) => (left === 1 ? '1 force push' : `${left} force push`),
    board: 'Torre de Hanói',
    peg: (number, disks, lifted, goal) =>
      `Varilla ${number}${goal ? ', la meta' : ''}, ${disks.length === 0 ? 'vacía' : `discos ${disks.join(', ')} desde abajo`}${lifted ? ', disco superior levantado' : ''}`,
    hint: { from: ', levanta aquí ahora', to: ', suelta aquí ahora' },
  },
  snake: {
    fresh: 'Elige una dirección para arrancar.',
    bites: (bites) => (bites === 1 ? '1 bocado' : `${count(bites)} bocados`),
    paused: 'En pausa. Gira hacia una casilla libre para seguir.',
    braked: '¡Uf! Busca una salida.',
    shed: '¡La cola vuelve a crecer! Elige rumbo y a comer.',
    crashed: (bites) => `¡Ay! Han sido ${bites === 1 ? '1 bocado' : `${bites} bocados`}.`,
    full: '¡Has llenado toda la pista!',
    stamp: 'Llena',
    speed: 'Velocidad y paga por bocado',
    speeds: {
      own: 'A mi ritmo',
      slow: 'Lento',
      normal: 'Normal',
      fast: 'Rápido',
      frantic: 'Frenético',
    },
    choice: (speed, pay) => `${speed} ×${times(pay)}`,
    newRun: 'Partida nueva',
    pause: 'Pausa',
    turn: {
      left: 'Girar a la izquierda',
      up: 'Girar hacia arriba',
      down: 'Girar hacia abajo',
      right: 'Girar a la derecha',
    },
    headings: { left: 'la izquierda', up: 'arriba', down: 'abajo', right: 'la derecha' },
    court: (side) => `Pista de Snake, ${side} por ${side}`,
    place: (row, column) => `fila ${row}, columna ${column}`,
    situation: (head, heading, food) =>
      `Cabeza en ${head}, hacia ${heading}. Comida en ${food.join(' y en ')}.`,
  },
  sudoku: {
    playing: (empty) => (empty === 1 ? 'Queda 1 casilla' : `Quedan ${empty} casillas`),
    slips: (slips, most) => `${slips} de ${most} errores`,
    won: '¡Resuelto!',
    lost: 'Demasiados errores. Lo que escribiste aún paga un poco.',
    stamp: 'Resuelto',
    newGrid: 'Sudoku nuevo',
    size: 'Tamaño del sudoku',
    sizes: { small: '4 × 4', medium: '6 × 6', large: '9 × 9' },
    grade: 'Dificultad',
    grades: ['Fácil', 'Complicado', 'Difícil', 'Diabólico'],
    choice: (grade, pay) => (pay === 1 ? grade : `${grade} ×${times(pay)}`),
    pad: 'Números',
    mode: 'Lápiz',
    modes: { write: 'Escribir', cross: 'Tachar', stamp: (left) => `Todos (${left})` },
    digit: (digit, left) => (left === 0 ? `${digit}, completo` : `${digit}, faltan ${left}`),
    board: (side) => `Sudoku, ${side} por ${side}`,
    cell: (row, column, contents) => `Fila ${row}, columna ${column}, ${contents}`,
    contents: {
      given: (digit) => `${digit}, impreso`,
      written: (digit) => `${digit}`,
      empty: 'vacía',
      marks: (digits) => `vacía, puede ser ${digits.join(', ')}`,
      wrong: (digits) => `no es ${digits.join(', ')}`,
    },
  },
  pipes: {
    playing: (dry, turns, fewest) =>
      `Faltan ${dry} · Giros ${count(turns)} · Meta ${count(fewest)}`,
    done: (turns, fewest) =>
      turns < fewest
        ? `¡Listo en ${turns} giros en vez de ${fewest}!`
        : turns === fewest
          ? `Perfecto: listo en ${turns} giros`
          : `Listo en ${turns} giros. Lo perfecto son ${fewest}.`,
    stamp: 'En línea',
    newBoard: 'Tablero nuevo',
    size: 'Tamaño del tablero',
    sizes: { small: '5 × 5', medium: '7 × 9', large: '9 × 11', huge: '11 × 15' },
    tool: 'Herramienta',
    tools: { right: 'Derecha', left: 'Izquierda', rubber: (left) => `Adaptador (${left})` },
    board: (width, height) => `Tuberías, ${width} por ${height}`,
    sides: ['arriba', 'derecha', 'abajo', 'izquierda'],
    leads: (sides) => `lleva a ${sides.join(', ')}`,
    rubber: 'adaptador',
    dry: 'seca',
    wet: 'con agua',
    cell: (row, column, pipe, state) => `Fila ${row}, columna ${column}, ${pipe}, ${state}`,
  },
  nonogram: {
    unmark: 'Vuelve a tachar la casilla para quitar tu marca.',
    playing: (left) => `${left} por pintar`,
    unsure: 'Faltan algunas pistas',
    slips: (slips, most) => `${slips} de ${most} errores`,
    won: '¡Pintado!',
    lost: 'Demasiados errores. Lo que pintaste aún paga un poco.',
    stamp: 'Revelado',
    hung: 'Recordado',
    newBoard: 'Dibujo nuevo',
    newPicture: 'Pintar el recuerdo',
    size: 'Tamaño del dibujo',
    // With thin spaces, all of them fit in one row.
    sizes: { small: '5 × 5', medium: '8 × 8', large: '10 × 10', huge: '15 × 15' },
    tool: 'Herramienta',
    tools: { fill: 'Pintar', cross: 'Tachar', roller: (left) => `Rodillo (${left})` },
    board: (side) => `Nonograma, ${side} por ${side}`,
    row: 'Fila',
    column: 'Columna',
    clue: (name, line, blocks) =>
      `${name} ${line}: ${blocks === null ? 'sin pista' : blocks.join(', ') || 'nada'}`,
    roll: (line) => `Pasar el rodillo: ${line}`,
    cell: (row, column, contents) => `Fila ${row}, columna ${column}, ${contents}`,
    contents: {
      ink: 'pintada',
      empty: 'vacía',
      guess: 'tachada por ti',
      slip: 'pintada por error',
      blank: 'libre',
    },
  },
  arrows: {
    playing: (left, chain) =>
      `${left === 1 ? 'Queda 1 flecha' : `Quedan ${left} flechas`}${chain > 1 ? ` · cadena de ${chain}` : ''}`,
    bumped: 'Hay algo en medio.',
    done: (longest) => `¡Todas fuera! Cadena más larga: ${longest}`,
    stamp: 'Despejado',
    newBoard: 'Tablero nuevo',
    size: 'Tamaño del tablero',
    sizes: { small: '5 × 5', medium: '7 × 8', large: '9 × 11', huge: '12 × 15' },
    tool: 'Herramienta',
    tools: { launch: 'Lanzar', force: (left) => `Forzar (${left})` },
    board: (width, height) => `Flechas, ${width} por ${height}`,
    headings: { up: 'arriba', right: 'la derecha', down: 'abajo', left: 'la izquierda' },
    arrow: (heading, row, column, notes) =>
      `Apunta hacia ${heading}, fila ${row}, columna ${column}${notes.map((note) => `, ${note}`).join('')}`,
    free: 'camino libre',
    link: 'sigue la cadena',
    tied: 'atada a otra',
  },
  password: {
    pick: (empty, slots) =>
      empty === slots
        ? `Elige ${slots} juegos distintos, uno para cada hueco`
        : empty === 1
          ? 'Elige un juego más'
          : `Elige ${empty} juegos más`,
    ready: 'Puede que sea este. ¡Prueba!',
    waiting: (left) =>
      left === 0
        ? 'Todo ganado. ¿Qué dirá la cerradura?'
        : left === 1
          ? 'Falta 1 victoria. ¡Abre el tablero y ayuda!'
          : `Faltan ${left} victorias. ¡Abre un tablero y ayuda!`,
    answer: (right, near) =>
      right + near === 0
        ? 'No sale ninguno. Eso también ayuda.'
        : `${right} en su sitio, ${near} en el hueco equivocado`,
    takes: (slots) => `Hacen falta ${slots} juegos distintos.`,
    tried: 'Ese ya lo has probado.',
    opened: (guesses) =>
      guesses === 1 ? 'Abierta al primer intento. ¡Pura maña!' : `¡Abierta en ${guesses} intentos!`,
    stamp: 'Abierta',
    try: 'Probar',
    next: 'Otra cerradura',
    slots: 'Tu intento',
    slot: (number, game) => `Hueco ${number}: ${game}`,
    sticky: (number, game) => `Hueco ${number}: ${game}, lo dice la nota adhesiva`,
    out: (game, slot) => `${game}, no va en el hueco ${slot}`,
    empty: 'vacío',
    help: (game) => `${game}, aún sin ganar. Abrir el tablero`,
    won: (game) => `${game}, ganado`,
    shelf: 'Juegos',
    past: 'Intentos anteriores',
    guess: (games, right, near) =>
      `${games.join(', ')}: ${right} en su sitio, ${near} en el hueco equivocado`,
    legend: { right: 'en su sitio', near: 'hueco equivocado' },
    fill: 'Autorrelleno',
    left: (codes) => ({
      label: codes === 1 ? 'Queda 1 código' : `Quedan ${count(codes)} códigos`,
      about:
        'Son los órdenes que encajan con todo lo que la cerradura ha dicho hasta ahora. Uno de ellos es el bueno.',
    }),
    inside: (moves) => ({
      label: `Dentro: ${count(moves)} jugadas`,
      about:
        'Si tu próximo intento abre la cerradura, cada agente de sus juegos hace de golpe todas estas jugadas.',
    }),
    breaker: 'Descifrador',
    skills: {
      careless: 'Recuerda sus dos últimos intentos. Investigar sudokus le vendría bien.',
      careful: 'Recuerda cada intento. Investigando sudokus aprendería a adelantarse.',
      clever: 'Recuerda cada intento y piensa por adelantado.',
    },
    par: (guesses) => ({
      label: `Par: ${guesses} intentos`,
      about:
        'Con menos intentos hay más tras la cerradura, hasta el doble. Con más hay menos, hasta la mitad.',
    }),
    alone: {
      label: 'Sin ayuda: ×4',
      about:
        'Abre una cerradura antes de que el descifrador pruebe nada y habrá cuatro veces más detrás.',
    },
    behind: 'Tras la cerradura',
    wants: {
      win: 'La contraseña necesita una victoria de aquí',
      merge: (tile) => `La contraseña necesita una ficha de ${tile} o más`,
      snake: (bites) =>
        bites === 1
          ? 'La contraseña necesita un bocado más'
          : `La contraseña necesita ${bites} bocados más`,
      won: 'La contraseña ya tiene su victoria de aquí',
      idle: 'La contraseña no necesita nada de aquí',
    },
  },
  reversi: {
    yours: 'Te toca',
    duel: (version) => `La versión ${version} contra la ${version - 1}. Métete cuando quieras.`,
    thinking: (version) => `La versión ${version} sigue pensando`,
    passed: (version) => `La versión ${version} no puede mover. Te toca otra vez.`,
    stuck: (version) => `No puedes mover. Sigue la versión ${version}.`,
    won: (yours, theirs) => `${yours} a ${theirs}. ¡Has ganado!`,
    lost: (yours, theirs) => `${yours} a ${theirs}. Más sabe el diablo por viejo.`,
    drawn: (each) => `${each} a ${each}. Empate, y todos tan contentos.`,
    stamps: { won: 'Victoria', lost: 'Derrota', drawn: 'Empate' },
    next: 'Otro tablero',
    undo: (left) => `Deshacer (${left})`,
    hinted: (square) => `${square}, aquí jugaría esta versión`,
    you: 'ficha tuya',
    them: 'ficha suya',
    empty: 'vacía',
    turns: (discs) => (discs === 1 ? 'gira 1 ficha' : `gira ${discs} fichas`),
    score: (yours, theirs) =>
      `${yours} ${yours === 1 ? 'ficha tuya' : 'fichas tuyas'}, ${theirs} del rival`,
    plays: (version) => `Juega la versión ${version}`,
    styles: {
      any: 'Pone sus fichas donde haya sitio.',
      many: 'Siempre gira todas las que puede.',
      corners: 'Adora las esquinas. Nadie se las quita nunca.',
      ahead: 'Piensa varias jugadas por delante.',
    },
    opponent: 'Rival',
    tally: (won, played) => `Victorias: ${count(won)} de ${count(played)}`,
    worth: 'Cada ficha vale un segundo de trabajo del rival',
    about:
      'Si ganas, cobras por todas las casillas, hasta las vacías. Si empatas o pierdes, cobras por tus fichas.',
    prize: (version) => `La versión ${version} entrega`,
  },
  life: {
    empty: 'Aquí no vive nada que no pongas tú.',
    left: (cells) =>
      `Ya puedes empezar o añadir ${cells} ${cells === 1 ? 'célula' : 'células'} más.`,
    ready: 'Ya están todas. ¡A vivir!',
    running: (step, of, alive) => `Paso ${step} de ${of}, ${alive} vivas`,
    over: (alive, steps) =>
      alive === 0 ? 'No ha quedado ni una.' : `${alive} vivas tras ${steps} pasos`,
    start: 'Dejarlas vivir',
    stop: 'Parar',
    edit: 'Volver al inicio',
    clear: 'Vaciar',
    again: 'El turno actual',
    hire: 'Contratar a estas',
    hired: '¡A trabajar!',
    noCrew: 'Sin supervivientes',
    cell: (game) => `célula de ${game}`,
    empties: 'vacía',
    colours: 'Color de la próxima célula',
    gardener: {
      label: 'Jardinero',
      about: 'Toma a las que están trabajando, mueve o añade una célula o dos y cruza los dedos.',
    },
    seeds: (cells, more) => ({
      label: `Células: ${cells}`,
      about: more
        ? `Si al final quedan ${more} vivas, podrás poner una más.`
        : 'No puedes poner más. También necesitan su espacio.',
    }),
    hand: (percent) => ({
      label: `Una superviviente: +${times(percent)}%`,
      about: `Cada célula en activo hace que los agentes de su juego ganen un ${times(percent)}% más. Si sobreviven tantas como las que trabajan o más, toman el relevo. Si son menos, tú decides.`,
    }),
    work: 'Trabajando',
    nobody: 'Nadie todavía.',
    cells: (cells) => (cells === 1 ? '1 célula' : `${cells} células`),
    more: (percent) => `+${times(percent)}%`,
    best: (alive) => `Récord de supervivientes: ${alive}`,
  },
  hooks: {
    heading: 'Ganchos',
    about: 'Lo que hace un gancho puede activar el siguiente.',
    title: (hook) => `Gancho ${hook}`,
    when: 'Cuando',
    then: 'entonces',
    event: 'Qué pasa',
    effect: 'Qué hacer',
    game: 'Juego',
    events: {
      win: 'gano en',
      clock: 'pasan diez minutos',
      crew: 'ganan los agentes en',
      streak: 'gano cinco seguidas',
      surge: 'empieza un turbo',
      bought: 'se compra algo',
      back: 'vuelvo',
      edition: 'empieza una versión nueva',
    },
    effects: {
      solve: 'resolver un tablero de',
      work: 'apurar a los agentes de',
      surge: 'turbo',
      buy: 'comprar lo que pueda pagar',
      focus: 'refrescar mi contexto',
      edition: 'entrenar una versión nueva',
    },
    brings: {
      solve: (amount) => `por ×${times(amount)} de la paga`,
      work: (seconds) => `${duration(seconds)} de trabajo de golpe`,
      surge: (seconds) => `durante ${duration(seconds)}`,
      buy: () => 'primero lo más barato',
      focus: (seconds) => `${duration(seconds)} de contexto fresco`,
      edition: () => 'en cuanto duplique tus parámetros',
    },
    hourly: 'por cada hora fuera',
    next: (hook, relay) => `activa el gancho ${hook}, +${times(relay * 100)}%`,
    rest: (seconds) => `descansa ${duration(seconds)}`,
    unknown: 'Antes hay que volver a aprender esto.',
    write: 'Escribir un gancho',
    free: (hooks) => (hooks === 1 ? 'queda 1' : `quedan ${hooks}`),
    full: 'Tus ganchos tienen que aprender antes una cosa más.',
    remove: (hook) => `Quitar el gancho ${hook}`,
  },
  main: {
    heading: 'Pipeline',
    about: (strength) =>
      `Cada agente aguas arriba suma un ${times(strength * 100)}% a los juegos que van detrás.`,
    pay: (pay) => `Paga ×${times(pay)}`,
    upstream: (bots) => (bots === 1 ? '1 agente aguas arriba' : `${bots} agentes aguas arriba`),
    up: (game) => `Mover aguas arriba: ${game}`,
    down: (game) => `Mover aguas abajo: ${game}`,
    off: (game) => `Sacar del pipeline: ${game}`,
    connect: 'Conectar',
  },
  research: {
    heading: 'Investigación',
    about: 'Los tokens que gastas aquí ayudan a todos los juegos.',
    branches: [
      { name: 'Razonamiento', upgrades: ['studyLines', 'studyPairs', 'studyWings'] },
      { name: 'Interfaz', upgrades: ['studyPractice', 'studyTempo'] },
      { name: 'Escala', upgrades: ['studyOffices', 'studyShifts'] },
      { name: 'Teoría', upgrades: ['studyReviews'] },
    ],
    done: 'Hecho',
    after: (name) => `Después de ${name}`,
  },
  progress: {
    acclaim: (points, pay) =>
      points === 0
        ? 'Aún no hay parámetros.'
        : `Parámetros: ${count(points)}. Todo paga ×${times(pay)}.`,
    about:
      'Empieza de nuevo para convertir todo lo ganado en parámetros, y gástalos en habilidades.',
    next: 'Lo que falta para el siguiente',
    opening: (game, at) => `${game ?? 'Algo nuevo'} se abre con ${count(at)} parámetros.`,
    gain: (points) => (points === 1 ? '1 listo' : `${count(points)} listos`),
    question: (gain, tools) =>
      `¿Empezar de nuevo a cambio de ${gain}? Los recursos, los agentes y las mejoras vuelven al estado inicial. Conservas tus habilidades. ${tools}`,
    tools: {
      discount: 'Puedes volver a comprar tus herramientas con descuento.',
      free: 'Puedes recuperar tus herramientas gratis.',
      keep: 'Conservas tus herramientas.',
    },
    coming: 'Nuevo la próxima vez',
    cancel: 'Aún no',
    talents: 'Habilidades',
    unspent: (points) => `${count(points)} por gastar`,
    price: (points) => (points === 1 ? '1 parámetro' : `${count(points)} parámetros`),
    known: 'Aprendida',
    on: 'Activa',
    off: 'Inactiva',
    learnAll: 'Aprender todas estas',
    allKnown: 'Todo aprendido',
    forget: 'Desaprenderlo todo',
    refund: (price, repeat) =>
      `¿Olvidar todas las habilidades y borrar sus bonificaciones acumuladas? Recuperas ${price}. ${repeat ? 'Puedes hacerlo tantas veces como quieras.' : 'Solo puedes hacerlo una vez por versión.'}`,
    branches: [
      { name: 'Utilidades', about: 'Menos clics, juegues como juegues' },
      { name: 'Manual', about: 'Para quien juega' },
      { name: 'Piloto automático', about: 'Para quien deja jugar' },
      { name: 'Programación en pareja', about: 'Para un poco de cada' },
    ],
    talent: talents,
  },
  edge: {
    heading: 'Hasta aquí llega, por ahora',
    body: 'Después de este juego aún no hay otro nuevo. A partir de aquí las generaciones tardan cada vez más, a propósito, mientras se prepara lo siguiente. Tómate tu tiempo: aquí no se acaba nada.',
    how: 'Para enterarte: en GitHub, elige Watch, Custom, Releases. Una estrella ayuda a que otros encuentren el juego.',
    open: 'Abrir GitHub',
    close: 'Seguir',
    slow: 'Lento a propósito. Hay más en camino.',
    more: 'Seguir las novedades',
  },
  volume: {
    about: 'Transmite un rasgo para siempre y deja un bug.',
    acclaim: (have, needs) => `${count(have)} de ${count(needs)} parámetros`,
    pay: (pay) => `Todo paga ×${times(pay)}, gracias a las generaciones anteriores.`,
    preview: '¿Qué se transmitirá?',
    done: 'Esta generación ha cumplido su parte.',
    perk: 'Elige lo que hereda la siguiente. Se queda para siempre.',
    noPerk: 'No queda nada por heredar.',
    twist: (pay, later) =>
      `Elige el bug que se queda. Nadie lo arreglará nunca. Su juego paga ×${times(pay)} hasta el próximo bug, y después ×${times(later)}.`,
    noTwist: 'Cada juego tiene su bug. No queda nada que romper.',
    born: 'Con qué nació',
    current: 'Bug',
    yours: 'Hereda',
    next: (pay) => `Desde entonces todo paga ×${times(pay)}.`,
    reset:
      '¿Dar paso a la siguiente generación? Los recursos, las mejoras, los agentes y las herramientas vuelven al estado inicial. Las habilidades y los parámetros se reinician.',
    stays: 'Conservas los recuerdos, las pegatinas, los rasgos heredados y los bugs.',
    cancel: 'Aún no',
    perks: {
      keepsakes: {
        name: 'Punto de control',
        about: 'Las herramientas se quedan en cada versión nueva.',
      },
      openDoors: {
        name: 'Acceso root',
        about: 'Todos los juegos están abiertos desde el principio.',
      },
      masters: {
        name: 'Preentrenados',
        about: 'Los agentes se saben todos los trucos desde el primer día.',
      },
      guild: { name: 'Escalado', about: 'Sitio para cuatro agentes más en cada juego.' },
      inForm: {
        name: 'Siempre activo',
        about: 'El contexto sigue fresco y la caché sigue caliente.',
      },
      renown: { name: 'Sobreparametrizado', about: 'El doble de parámetros.' },
      echo: { name: 'Recursión', about: 'Los ganchos pueden dar vueltas en círculo, dos veces.' },
    } satisfies Record<Perk, { name: string; about: string }>,
  },
  gallery: {
    heading: 'Memoria',
    about: 'Recuerda un dibujo y píntalo, o déjaselo a un agente. Se queda para siempre.',
    next: 'Siguiente recuerdo',
    of: (set) => `de ${set}`,
    easel: 'Está volviendo',
    empty: 'Olvidado',
    needs: (size) => `Necesita dibujos de ${size}`,
    all: (rule) => `Los seis: ${rule}`,
    sets: {
      odds: {
        name: 'Cachivaches',
        effect: gains('en tableros a mano'),
        all: 'los errores no cortan tu racha.',
        pictures: ['Corazón', 'Casa', 'Paraguas', 'Barco', 'Fantasma', 'Lámpara'],
      },
      garden: {
        name: 'Jardín',
        effect: gains('de todos los agentes'),
        all: 'dos agentes más en cada juego.',
        pictures: ['Manzana', 'Abeto', 'Tulipán', 'Mariposa', 'Cactus', 'Bellota'],
      },
      animals: {
        name: 'Animales',
        effect: gains('velocidad de los copilotos'),
        all: 'las herramientas que se gastan sirven una vez más por tablero.',
        pictures: ['Gato', 'Conejo', 'Pato', 'Búho', 'Rana', 'Elefante'],
      },
      sea: {
        name: 'Mar',
        effect: (now, next) =>
          now === 0
            ? `Los agentes siguen ${duration(next)} más mientras no estás`
            : `Los agentes siguen ${duration(now)}${now === next ? '' : ` → ${duration(next)}`} más mientras no estás`,
        all: 'tus agentes no paran nunca.',
        pictures: ['Pez', 'Ballena', 'Cangrejo', 'Pulpo', 'Ancla', 'Velero'],
      },
      sky: {
        name: 'Cielo',
        effect: gains('por cada parámetro'),
        all: 'lo que ganas cuenta doble para los parámetros.',
        pictures: ['Luna', 'Sol', 'Cohete', 'Globo', 'Lluvia', 'Avión'],
      },
      town: {
        name: 'Pueblo',
        effect: gains('en todo'),
        all: 'las herramientas que ya tuviste son gratis.',
        pictures: ['Castillo', 'Faro', 'Tren', 'Molino', 'Café', 'Reloj'],
      },
    } satisfies Record<Set, { name: string; effect: Effect; all: string; pictures: string[] }>,
  },
  howTo: {
    merge: {
      cards: [
        'Desliza todas las fichas a la vez. Un tablero nuevo cuesta arena.',
        'Une dos fichas iguales para ganar silicio. Cuanto más grandes, más ganas.',
        (goal) =>
          `A partir de ${goal}, cada nuevo récord del tablero cuenta como victoria. ¡Sigue!`,
      ],
      mouse: [['Arrastrar', 'deslizar']],
      keys: [
        ['←↑↓→ / WASD', 'deslizar'],
        ['N', 'tablero nuevo'],
      ],
      touch: [['Deslizar', 'mover las fichas']],
    },
    tower: {
      cards: [
        'Lleva la torre al poste marcado, con el disco más grande abajo.',
        'Toma el de arriba y déjalo en un poste vacío o sobre un disco mayor. Algunas herramientas permiten excepciones.',
        'Cuantos menos movimientos, más chips. Puedes seguir aunque superes la meta.',
      ],
      mouse: [['Clic en cada poste o arrastrar', 'levantar y soltar']],
      keys: [
        ['digits', 'levantar o soltar en esa varilla'],
        ['N', 'torre nueva'],
      ],
      touch: [['Tocar cada poste o arrastrar', 'levantar y soltar']],
    },
    snake: {
      cards: [
        'Elige dirección para salir. Con «A mi ritmo» avanzas paso a paso. Nada de dar media vuelta.',
        'Come para crecer y ganar más carga. Esquiva tu cuerpo y las paredes cerradas. Si chocas, conservas la carga.',
        (goal) =>
          `Cada ${goal} bocados en una partida cuentan como una victoria. ¡Llena el tablero para sumar otra!`,
      ],
      mouse: [
        ['Arrastrar', 'girar'],
        ['Clic', 'pausar o volver a jugar al terminar'],
      ],
      keys: [
        ['←↑↓→ / WASD', 'girar'],
        ['Espacio', 'pausar o volver a jugar al terminar'],
        ['N', 'partida nueva'],
      ],
      touch: [
        ['Deslizar', 'girar'],
        ['Tocar', 'pausar o volver a jugar al terminar'],
      ],
    },
    sudoku: {
      cards: [
        'Coloca cada cifra una vez en cada fila y columna.',
        'Lo mismo vale para cada bloque. Elige una casilla vacía y luego una cifra.',
        'Tres errores terminan la partida. Los que borra la goma no cuentan. Siempre hay una solución lógica.',
      ],
      mouse: [['Clic', 'elegir una casilla']],
      keys: [
        ['←↑↓→', 'moverse'],
        ['digits', 'escribir'],
        ['N', 'sudoku nuevo'],
      ],
      touch: [['Tocar', 'elegir una casilla y luego un número']],
    },
    pipes: {
      cards: [
        'Gira las piezas para llevar el agua desde la fuente hasta todas ellas.',
        'Une las bocas de las tuberías. Empieza arriba o abajo, por donde no pueden salir.',
        'Cuantos menos giros, más cobras.',
      ],
      mouse: [['Clic', 'girar una pieza']],
      keys: [
        ['←↑↓→', 'moverse'],
        ['Intro', 'girar'],
        ['N', 'tablero nuevo'],
      ],
      touch: [['Tocar', 'girar una pieza']],
    },
    nonogram: {
      cards: [
        'Lee las pistas en orden. Cada número indica cuántas casillas seguidas hay que pintar.',
        'Deja al menos un hueco entre bloques. Las cruces son opcionales. Tacha de nuevo para quitar tu marca.',
        'Tres casillas mal pintadas terminan el dibujo. Los errores borrados no cuentan.',
      ],
      mouse: [
        ['Clic o arrastrar', 'usar la herramienta elegida'],
        ['Clic derecho', 'alternar entre pintar y tachar una vez'],
      ],
      keys: [
        ['←↑↓→', 'moverse'],
        ['Intro', 'usar la herramienta elegida'],
        ['X', 'poner o quitar una cruz'],
        ['N', 'dibujo nuevo'],
      ],
      touch: [
        ['Tocar', 'usar la herramienta elegida'],
        ['Mantener', 'alternar entre pintar y tachar una vez'],
      ],
    },
    arrows: {
      cards: [
        'Saca todas las flechas del tablero. Fíjate en la dirección de la punta.',
        'Despeja el camino primero. Un choque puede romper la cadena.',
        'Lanza una flecha que acabas de liberar para seguir la cadena. Cada eslabón paga más.',
      ],
      mouse: [['Clic', 'lanzar']],
      keys: [
        ['←↑↓→', 'moverse'],
        ['Intro', 'lanzar'],
        ['N', 'tablero nuevo'],
      ],
      touch: [['Tocar', 'lanzar']],
    },
    password: {
      cards: [
        'Adivina el orden de los juegos. Uno por casilla, sin repetir. Al abrir la cerradura, los agentes de esos juegos adelantan un montón de trabajo.',
        'Envía tu combinación. Ahora hace falta una victoria en cada juego elegido. Puedes dejar que ganen los agentes o abrir un tablero y adelantarte.',
        'La cerradura te dice cuántos juegos están en su sitio y cuántos van en otra casilla. ¿Cuáles son? Buen intento.',
      ],
      mouse: [
        ['Clic', 'elegir un hueco y luego un juego'],
        ['Arrastrar', 'mover un juego'],
        ['Clic en un tablero', 'abrirlo y ganarlo tú'],
      ],
      keys: [
        ['digits', 'poner un juego'],
        ['←→', 'elegir un hueco'],
        ['Intro', 'probar'],
        ['Retroceso / Supr', 'quitar un juego'],
        ['N', 'siguiente candado tras acertar'],
      ],
      touch: [
        ['Tocar', 'elegir un hueco y luego un juego'],
        ['Tocar un tablero', 'abrirlo y ganarlo tú'],
      ],
    },
    reversi: {
      cards: [
        'Atrapa una o más fichas rivales entre la que colocas y otra tuya. Tienen que estar en línea recta. ¡Las diagonales también valen!',
        'Dales la vuelta a todas las que atrapes. Si no puedes jugar, pasas automáticamente. Cuando nadie puede jugar, gana quien tenga más fichas.',
        'Cada ficha tuya vale un segundo de trabajo del rival. Si ganas, te llevas el tablero entero, huecos incluidos.',
      ],
      mouse: [
        ['Clic', 'poner una ficha'],
        ['Pasar el ratón', 'ver cuáles giran'],
      ],
      keys: [
        ['←↑↓→', 'moverse'],
        ['Intro', 'poner una ficha'],
        ['N', 'otro tablero'],
      ],
      touch: [['Tocar', 'poner una ficha']],
    },
    life: {
      cards: [
        'Basta una célula para empezar. Vuelve a elegir la misma casilla con el mismo color para quitarla o con otro para cambiarle el color.',
        'Con dos o tres vecinas, una célula vive. Con menos, muere de aburrimiento. Con más, de agobio. Con justo tres, una casilla vacía cobra vida.',
        'Tras 100 pasos, las supervivientes pueden ayudar a los agentes de su juego. Si igualan o superan al equipo actual en número, ¡contratadas sin entrevista!',
      ],
      mouse: [['Clic', 'poner, cambiar de color o quitar. En marcha, volver al inicio']],
      keys: [
        ['←↑↓→', 'moverse'],
        ['digits', 'elegir un color'],
        ['Intro', 'poner, cambiar de color o quitar. En marcha, volver al inicio'],
        ['S', 'dejarlas vivir o parar'],
      ],
      touch: [['Tocar', 'poner, cambiar de color o quitar. En marcha, volver al inicio']],
    },
  },
}

export default words
