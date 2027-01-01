import type { Plain } from '../plain'
import { count, duration, times } from '../format'
import { multiplies } from '.'

const robot = { name: 'Conseguir un robot' }
const next = { name: 'Sin parar' }
/** For upgrades whose every level is different. */
const levels =
  (...each: string[]) =>
  (now: number) =>
    each[now] ?? ''

/** Spanish for those who have never written a line of code. */
const words: Plain = {
  words: [
    [/Solo puedes hacerlo una vez por versión\./g, 'Solo puedes hacerlo una vez por ronda.'],
    [/\bagente/g, 'robot'],
    [/\bAgente/g, 'Robot'],
    [/\bcopiloto/g, 'ayudante'],
    [/\bCopiloto/g, 'Ayudante'],
    [/\bgancho/g, 'hábito'],
    [/\bGancho/g, 'Hábito'],
    [/\bpipeline/g, 'equipo'],
    [/\bPipeline/g, 'Equipo'],
    [/\bparámetro/g, 'punto'],
    [/\bParámetro/g, 'Punto'],
    [/\bLos tokens/g, 'Las ideas'],
    [/\btokens/g, 'ideas'],
    [/\bTokens/g, 'Ideas'],
    [/\bbanda/g, 'agua'],
    [/\bBanda/g, 'Agua'],
    [/\bCentralita\b/g, 'Casa de bombas'],
    // The game itself has versions as well, and those stay what they are.
    [/\bversión nueva/g, 'ronda nueva'],
    [/\bCada versión/g, 'Cada ronda'],
    [/\bversión anterior/g, 'ronda anterior'],
    [/\bla versión (\d+)/g, 'el robot de la ronda $1'],
    [/\bLa versión (\d+)/g, 'El robot de la ronda $1'],
  ],
  text: {
    steps: {
      page: 'Progreso',
      edition: (number) => `Ronda ${number}`,
      newEdition: 'Empezar una ronda nueva',
    },
    stock: { flow: 'Agua' },
    shop: {
      buyAll: (things) => `Comprar todo (${things})`,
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
        mergeRescue: { name: 'Limpieza general' },
        towerGrip: { name: 'Mano firme' },
        towerLoose: { name: 'Hacer trampa' },
        snakeYield: { name: 'Pilas más grandes' },
        snakeBrake: { name: 'Frenos' },
        snakeSkin: { name: 'Piel dura' },
        snakeOpen: { name: 'Muros abiertos' },
        snakeReach: { name: 'Lengua larga' },
        nights: { name: 'Turno de noche' },
        overtime: { name: 'Pilas nuevas' },
        calendar: { name: 'Edad de oro' },
        habits: { name: 'Maleta hecha' },
        sudokuYield: { name: 'Ideas brillantes' },
        sudokuLast: { name: 'El último hueco' },
        sudokuDominoes: { name: 'Dominó' },
        sudokuStamp: { name: 'Sello de goma' },
        studyLines: { name: 'Concentración' },
        studyPairs: { name: 'Pensarlo dos veces' },
        studyWings: { name: 'Vista larga' },
        studyPractice: { name: 'Dedos ágiles' },
        studyTempo: { name: 'Ayudantes veloces' },
        studyOffices: { name: 'Muchas manos' },
        studyShifts: { name: 'Bien engrasados' },
        studyReviews: { name: 'Lección aprendida' },
        pipesTurn: { name: 'A ambos lados' },
        pipesSnug: { name: 'Encaje justo' },
        pipesWorks: {
          name: 'Más cañerías',
          tip: (at) => `Elige el tamaño ${at}. Los grandes pagan mucho más.`,
        },
        pipesThrift: { name: 'Mano ligera' },
        pipesPressure: { name: 'Inundación' },
        nonogramYield: { name: 'Pinceles más finos' },
        nonogramLines: { name: 'Líneas completas' },
        nonogramRunning: { name: 'Pintura que corre' },
        nonogramStart: { name: 'Primeros trazos' },
        arrowsYield: { name: 'Señales más fuertes' },
        arrowsTrace: { name: 'Vista despejada' },
        arrowsFlush: { name: 'Todas a una' },
        arrowsGrace: { name: 'Fallos gratis' },
        arrowsChain: { name: 'Cadenas más largas' },
        arrowsBuffer: { name: 'Segunda oportunidad' },
        arrowsForce: { name: 'Empujón' },
        hookEffects: {
          name: 'Trucos nuevos',
          effect: levels(
            'Los hábitos pueden mandar horas extra',
            'Los hábitos pueden encender un turbo',
            'Los hábitos pueden ir de compras',
            'Los hábitos pueden darte un respiro',
            'Los hábitos pueden empezar una ronda',
          ),
        },
        hookEvents: { name: 'Buen oído' },
        hookGain: { effect: multiplies('en cada hábito') },
        hookRelay: { name: 'Efecto dominó' },
        mainStrength: { name: 'Trabajo en equipo' },
        reversiHint: { effect: () => 'Muestra dónde jugaría tu robot' },
        reversiHelper: { effect: () => 'Tu robot juega solo' },
      },
    },
    bots: {
      momentum: (multiplier) => `Ya en calor ×${times(multiplier)}`,
      trained: (seconds) => `Han aprendido de ti: ${duration(seconds)}`,
    },
    power: { balanced: 'Va a donde más rinde' },
    chips: {
      focus: (seconds) => ({
        label: `Con energía ${duration(seconds)}`,
        about: 'Has descansado bien. Tus tableros pagan ×4 durante este tiempo.',
      }),
      twist: (name, about) => ({ label: `Rareza: ${name}`, about }),
      grace: (taps) => ({
        label: taps === 1 ? '1 fallo gratis' : `${taps} fallos gratis`,
        about: 'Toques que te quedan en flechas bloqueadas sin romper la cadena.',
      }),
      solved: (boards) => ({
        label: boards === 1 ? '1 resuelto' : `${count(boards)} resueltos`,
        about: 'Tableros resueltos en todas las rondas, incluidos los que resolvió tu ayudante.',
      }),
      skins: (skins) => ({
        label: skins === 1 ? '1 vida extra' : `${skins} vidas extra`,
        about:
          'Recuperaciones que te quedan. La cola se acorta hasta abrirte paso y cada bocado vale lo mismo.',
      }),
    },
    away: {
      versions: (versions) =>
        versions === 1
          ? 'Mientras tanto ha empezado una ronda nueva.'
          : `Mientras tanto han empezado ${versions} rondas nuevas.`,
    },
    twists: {
      mines: { name: 'Sin bordes' },
      merge: { name: 'De dos en dos' },
      tower: { name: 'Pasos cortos' },
      snake: { name: 'Media vuelta' },
      sudoku: { name: 'Una regla más' },
      pipes: { name: 'Por detrás' },
      nonogram: { name: 'Pistas perdidas' },
      arrows: { name: 'Inseparables' },
    },
  },
  later: {
    reversi: {
      hinted: (square) => `${square}, aquí jugaría tu robot`,
      duel: (version) =>
        `El robot de la ronda ${version} contra el de la ${version - 1}. Métete cuando quieras.`,
    },
    tower: { loose: (left) => (left === 1 ? '1 trampa' : `${left} trampas`) },
    arrows: { tools: { force: (left) => `Empujar (${left})` } },
    hooks: {
      effects: { focus: 'darme un respiro', edition: 'empezar una ronda nueva' },
      brings: { focus: (seconds) => `${duration(seconds)} con energía` },
      write: 'Añadir un hábito',
    },
    research: {
      branches: { 0: { name: 'Pensar' }, 1: { name: 'Tacto' }, 2: { name: 'Robots' } },
    },
    progress: {
      branches: {
        0: { name: 'Comodidad' },
        1: { name: 'A mano' },
        2: { name: 'Sin manos' },
        3: { name: 'Codo con codo' },
      },
      talent: {
        rested: { name: 'Buen descanso' },
        nerve: { name: 'Red de seguridad' },
        secondNature: { name: 'Una vez más' },
        virtuoso: { name: 'En racha' },
        momentum: { name: 'Calentamiento' },
        nightShift: { name: 'Aves nocturnas' },
        foreman: { name: 'Dinero de bolsillo' },
        longHaul: {
          name: 'Toda la noche',
          about: 'Los robots siguen entrando en calor hasta ×13 en un día.',
        },
        apprentices: { name: 'Dar ejemplo' },
        sharedNotes: { name: 'Apuntes compartidos' },
        rounds: { name: 'Cambio de aires' },
        openLessons: {
          name: 'Clases abiertas',
          about: 'Si ganas, aprenden los robots de todos los juegos.',
        },
        growth: { name: 'Subir de nivel' },
        bulk: { name: 'Comprar todo' },
        routine: { name: 'Lo de siempre' },
        finish: { name: 'Recta final' },
        reflex: { name: 'Chispazo' },
        opening: { name: 'Con carrerilla' },
        balance: { name: 'Sentido común' },
        printer: { name: 'Mientras duermes' },
        buyer: { name: 'De compras' },
        headStart: { name: 'Qué bien que vuelvas' },
        diploma: { name: 'Lecciones que duran' },
      },
    },
    volume: {
      about: 'Transmite un rasgo para siempre y deja una rareza.',
      twist: (pay, later) =>
        `Elige la rareza que se queda. No se cura nunca. Su juego paga ×${times(pay)} hasta la próxima rareza, y después ×${times(later)}.`,
      noTwist: 'Cada juego tiene su rareza. Más raro, imposible.',
      stays: 'Conservas los recuerdos, las pegatinas, los rasgos heredados y las rarezas.',
      current: 'Rareza',
      perks: {
        keepsakes: {
          name: 'Recuerdos de viaje',
          about: 'Las herramientas se quedan en cada ronda nueva.',
        },
        openDoors: { name: 'Puertas abiertas' },
        masters: { name: 'Talento de cuna' },
        guild: { name: 'Equipos más grandes' },
        inForm: {
          name: 'En plena forma',
          about: 'Nunca te falta energía, y los robots nunca se enfrían.',
        },
        renown: { name: 'Doble fama' },
        echo: { name: 'Eco' },
      },
    },
  },
  album: {
    stamps: {
      myMachine: { how: 'Consigue un robot.' },
      shipIt: { how: 'Empieza una ronda nueva.' },
      speedrun: { how: 'Acaba una ronda en menos de diez minutos.' },
      allOfThem: { how: 'Resuelve siete juegos en una ronda.' },
      ifThisThenThat: { how: 'Añade un hábito.' },
      boomer: { how: 'Gana una partida de Reversi contra los robots de la ronda anterior.' },
      groundhogDay: { how: 'Empieza 100 rondas nuevas.' },
      plotTwist: { how: 'Acaba una generación con cada rareza.' },
      fridayDeploy: { how: 'Empieza una ronda nueva un viernes.' },
      tableFlip: { how: 'Empieza una ronda nueva por casi nada.' },
    },
    sheets: { 0: { perk: 'Cada ronda empieza con 5000 de arena.' } },
    figures: {
      spans: { edition: 'Esta ronda' },
      quickest: 'Ronda más rápida',
      first: 'Rondas',
      editions: 'Rondas de esta generación',
      finished: (editions) =>
        editions === 1
          ? '1 ronda acabada hasta ahora'
          : `${count(editions)} rondas acabadas hasta ahora`,
    },
  },
  menu: {
    story:
      'Para quien espera una respuesta: resuelve unos puzles mientras tu IA sigue pensando. O déjaselos a los robots.',
    save: { versus: { parameters: 'Puntos', version: 'Ronda' } },
  },
}

export default words
