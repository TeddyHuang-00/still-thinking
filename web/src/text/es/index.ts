import type { Play } from '../../engine/games'
import type { GameId, SaveProblem } from '../../engine/protocol'
import type { Effect, Text } from '../en'
import { amount, count, duration, price, times } from '../format'

export const multiplies =
  (what: string): Effect =>
  (now, next) =>
    `×${times(now)} → ×${times(next)} ${what}`

/** What halves a streak, in the games where something does. */
const halves: Partial<Record<GameId, string>> = {
  mines: 'Si pierdes la partida, la mitad salta por los aires.',
  sudoku: 'Un sudoku fallido se lleva la mitad, sin hacer ruido.',
  nonogram: 'Un dibujo fallido se lleva la mitad. El arte es cruel.',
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
  noHelp: {
    label: 'Sin ayuda',
    note: 'Solo mientras miras este tablero. Si cambias de juego o sales de la pestaña, tus ayudantes activos toman el relevo. Sin conexión sigues avanzando como siempre.',
    off: 'Sin pistas, herramientas especiales ni salvavidas. Los bonos iniciales se quitan en la próxima partida.',
    tower:
      'Empieza una torre nueva y mueve un disco por turno. Si te vas, termina el reto en solitario.',
    paused: 'En pausa mientras juegas sin ayuda.',
    fresh: 'Empezar de cero',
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
