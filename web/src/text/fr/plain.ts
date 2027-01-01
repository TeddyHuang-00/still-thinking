import type { Plain } from '../plain'
import { count, duration, times } from '../format'
import { multiplies } from '.'
import { spaced } from './spaces'

const robot = { name: 'Avoir un robot' }
const next = { name: 'Sans arrêt' }
/** For upgrades whose every level is different. */
const levels =
  (...each: string[]) =>
  (now: number) =>
    each[now] ?? ''

/** French for those who have never written a line of code. */
const words: Plain = {
  words: [
    // What stands before a word depends on its first letter.
    [/\bd’agent/g, 'de robot'],
    [/\bagent/g, 'robot'],
    [/\bAgent/g, 'Robot'],
    [/\bcopilote/g, 'compagnon'],
    [/\bCopilote/g, 'Compagnon'],
    [/\bhook/g, 'réflexe'],
    [/\bHook/g, 'Réflexe'],
    [/\bpipeline/g, 'relais'],
    [/\bPipeline/g, 'Relais'],
    [/\bparamètre/g, 'point'],
    [/\bParamètre/g, 'Point'],
    [/\btokens dépensés/g, 'idées dépensées'],
    [/\bde tokens/g, 'd’idées'],
    [/\btokens/g, 'idées'],
    [/\bTokens/g, 'Idées'],
    [/\bdu débit/g, 'de l’eau'],
    [/\bde débit/g, 'd’eau'],
    [/\bDébit/g, 'Eau'],
    [/\bCentral\b/g, 'Station de pompage'],
    // The game itself has versions as well, and those stay what they are.
    [/\bnouvelle version/g, 'nouvelle manche'],
    [/\bnouvelles versions/g, 'nouvelles manches'],
    [/\bChaque version/g, 'Chaque manche'],
    [/\bdernière version/g, 'dernière manche'],
    [/\bla version (\d+)/g, 'le robot de la manche $1'],
    [/\bLa version (\d+)/g, 'Le robot de la manche $1'],
  ],
  text: {
    steps: {
      page: 'Progrès',
      edition: (number) => `Manche ${number}`,
      newEdition: 'Commencer une nouvelle manche',
    },
    stock: { flow: 'Eau' },
    shop: {
      buyAll: (things) => `Tout acheter (${things})`,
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
        mergeRescue: { name: 'Grand ménage' },
        towerGrip: { name: 'Bonne poigne' },
        towerLoose: { name: 'Petite triche' },
        snakeYield: { name: 'Plus grosses piles' },
        snakeBrake: { name: 'Freins' },
        snakeSkin: { name: 'Peau dure' },
        snakeOpen: { name: 'Murs ouverts' },
        snakeReach: { name: 'Longue langue' },
        nights: { name: 'Équipe de nuit' },
        overtime: { name: 'Piles neuves' },
        calendar: { name: 'Âge d’or' },
        habits: { name: 'Valise prête' },
        sudokuYield: { name: 'Idées lumineuses' },
        sudokuLast: { name: 'Dernier trou' },
        sudokuDominoes: { name: 'Dominos' },
        sudokuStamp: { name: 'Tampon encreur' },
        studyLines: { name: 'Concentration' },
        studyPairs: { name: 'Mûre réflexion' },
        studyWings: { name: 'Vue perçante' },
        studyPractice: { name: 'Doigts agiles' },
        studyTempo: { name: 'Compagnons véloces' },
        studyOffices: { name: 'Coups de main' },
        studyShifts: { name: 'Bien huilés' },
        studyReviews: { name: 'Leçons retenues' },
        pipesLogic: { name: 'Enseigner la plomberie' },
        pipesTurn: { name: 'Dans les deux sens' },
        pipesSnug: { name: 'Pile poil' },
        pipesWorks: {
          name: 'Plus de tuyauterie',
          tip: (at) => `Choisis la taille ${at}. Les grandes rapportent bien plus.`,
        },
        pipesThrift: { name: 'Main légère' },
        pipesPressure: { name: 'Déluge' },
        nonogramYield: { name: 'Pinceaux plus fins' },
        nonogramLines: { name: 'Lignes complètes' },
        nonogramRunning: { name: 'Peinture qui coule' },
        nonogramStart: { name: 'Premiers traits' },
        arrowsYield: { name: 'Signaux plus forts' },
        arrowsTrace: { name: 'Vue dégagée' },
        arrowsFlush: { name: 'Toutes ensemble' },
        arrowsChain: { name: 'Chaînes plus longues' },
        arrowsBuffer: { name: 'Seconde chance' },
        arrowsForce: {
          name: 'Coup de pouce',
          tip: 'Choisis Pousser, puis n’importe quelle flèche. La chaîne ne casse jamais.',
        },
        hookEffects: {
          name: 'Nouveaux tours',
          effect: levels(
            'Les réflexes peuvent faire faire des heures sup aux robots',
            'Les réflexes peuvent lancer un turbo',
            'Les réflexes peuvent faire des achats',
            'Les réflexes peuvent te redonner la forme',
            'Les réflexes peuvent commencer une nouvelle manche',
          ),
        },
        hookEvents: { name: 'Oreille fine' },
        hookGain: { effect: multiplies('pour chaque réflexe') },
        hookRelay: { name: 'Effet domino' },
        mainStrength: { name: 'Esprit d’équipe' },
        reversiHint: { effect: () => 'Montre où jouerait ton robot' },
        reversiHelper: { effect: () => 'Ton robot joue tout seul' },
      },
    },
    bots: {
      momentum: (multiplier) => `Bien échauffés ×${times(multiplier)}`,
    },
    power: { balanced: 'Elle va là où elle rapporte le plus' },
    chips: {
      focus: (seconds) => ({
        label: `En pleine forme ${duration(seconds)}`,
        about: 'Le repos t’a fait du bien. Tes grilles paient ×4 pendant ce temps.',
      }),
      twist: (name, about) => ({ label: `Manie : ${name}`, about }),
      solved: (boards) => ({
        label: boards === 1 ? '1 résolue' : `${count(boards)} résolues`,
        about: 'Grilles résolues au fil des manches, y compris celles de ton compagnon.',
      }),
      brakes: (stops) => ({
        label: stops === 1 ? '1 coup de frein' : `${stops} coups de frein`,
        about:
          'Arrêts automatiques restants avant le choc. Tu les récupères à chaque nouvelle partie.',
      }),
      skins: (skins) => ({
        label: skins === 1 ? '1 vie en plus' : `${skins} vies en plus`,
        about:
          'Reprises restantes. Ta queue raccourcit jusqu’à te laisser passer. Chaque bouchée rapporte toujours autant.',
      }),
    },
    twists: {
      mines: { name: 'Sans bords' },
      merge: { name: 'Deux par deux' },
      tower: { name: 'Petits pas' },
      snake: { name: 'Demi-tour' },
      sudoku: { name: 'Une règle de plus' },
      pipes: { name: 'Par derrière' },
      nonogram: { name: 'Indices perdus' },
      arrows: { name: 'Inséparables' },
    },
  },
  later: {
    reversi: {
      hinted: (square) => `${square}, ton robot jouerait ici`,
      duel: (version) =>
        `Le robot de la manche ${version} contre celui de la ${version - 1}. Prends la main quand tu veux.`,
    },
    tower: { loose: (left) => (left === 1 ? '1 triche' : `${left} triches`) },
    arrows: { tools: { force: (left) => `Pousser (${left})` } },
    hooks: {
      effects: { focus: 'me redonner la forme', edition: 'commencer une nouvelle manche' },
      brings: { focus: (seconds) => `${duration(seconds)} de pleine forme` },
      write: 'Ajouter un réflexe',
    },
    research: {
      branches: { 0: { name: 'Réfléchir' }, 1: { name: 'Toucher' }, 2: { name: 'Robots' } },
    },
    progress: {
      branches: {
        0: { name: 'Confort' },
        1: { name: 'À la main' },
        2: { name: 'Mains libres' },
        3: { name: 'Côte à côte' },
      },
      talent: {
        rested: { name: 'Bon repos' },
        nerve: { name: 'Filet de sécurité' },
        secondNature: {
          name: 'Encore une fois',
          about: 'Fusibles, marteaux, freins et compagnie servent une fois de plus par grille.',
        },
        virtuoso: { name: 'Sur ta lancée' },
        momentum: { name: 'Échauffement' },
        nightShift: { name: 'Oiseaux de nuit' },
        foreman: { name: 'Argent de poche' },
        longHaul: {
          name: 'Nuit blanche',
          about: 'Les robots continuent de s’échauffer jusqu’à ×13 en une journée.',
        },
        apprentices: { name: 'Montrer l’exemple' },
        sharedNotes: { name: 'Notes partagées' },
        rounds: { name: 'Changement d’air' },
        openLessons: {
          name: 'Portes ouvertes',
          about: 'Si tu gagnes, les robots de tous les jeux apprennent.',
        },
        growth: { name: 'Voir plus grand' },
        bulk: { name: 'Tout acheter' },
        routine: { name: 'Comme d’habitude' },
        finish: { name: 'Dernière ligne droite' },
        reflex: { name: 'Étincelle' },
        opening: { name: 'Avec de l’élan' },
        balance: { name: 'Bon sens' },
        printer: { name: 'Pendant ton sommeil' },
        buyer: { name: 'Shopping' },
        headStart: { name: 'Bon retour' },
        diploma: { name: 'Leçons qui durent' },
      },
    },
    volume: {
      about: 'Elle transmet un trait pour toujours, et laisse une manie derrière elle.',
      twist: (pay, later) =>
        `Choisis une manie à laisser. Elle ne passera jamais. Son jeu paie ×${times(pay)} jusqu’à la manie suivante, puis ×${times(later)}.`,
      noTwist: 'Chaque jeu a sa manie. Plus bizarre, tu meurs.',
      born: 'Son héritage, manies comprises',
      question: 'Tout transmettre ? Seuls les souvenirs, l’héritage et les manies restent.',
      current: 'Manie',
      perks: {
        keepsakes: { name: 'Souvenirs de voyage' },
        openDoors: { name: 'Portes grandes ouvertes' },
        masters: { name: 'Talents nés' },
        guild: { name: 'Plus grandes équipes' },
        inForm: {
          name: 'Au sommet',
          about: 'Tu restes en forme, et les robots restent chauds.',
        },
        renown: { name: 'Double renommée' },
        echo: { name: 'Écho' },
      },
    },
  },
  album: {
    stamps: {
      myMachine: { how: 'Fais venir un robot.' },
      shipIt: { how: 'Commence une nouvelle manche.' },
      speedrun: { how: 'Finis une manche en moins de dix minutes.' },
      allOfThem: { how: 'Résous sept jeux en une manche.' },
      ifThisThenThat: { how: 'Ajoute un réflexe.' },
      boomer: { how: 'Gagne un plateau de Reversi contre les robots de ta dernière manche.' },
      groundhogDay: { how: 'Commence 100 nouvelles manches.' },
      plotTwist: { how: 'Finis une génération avec chaque manie.' },
      fridayDeploy: { how: 'Commence une nouvelle manche un vendredi.' },
      tableFlip: { how: 'Commence une nouvelle manche pour presque rien.' },
    },
    figures: {
      spans: { edition: 'Cette manche' },
      quickest: 'Manche la plus rapide',
      first: 'Manches',
      editions: 'Manches de cette génération',
      finished: (editions) =>
        editions === 1 ? '1 manche finie jusqu’ici' : `${count(editions)} manches finies jusqu’ici`,
    },
  },
  menu: {
    story:
      'Pour qui attend une réponse : résous quelques casse-têtes pendant que ton IA réfléchit encore. Ou laisse faire les robots.',
    save: { versus: { parameters: 'Points', version: 'Manche' } },
  },
}

export default {
  words: words.words,
  text: spaced(words.text),
  later: spaced(words.later),
  album: spaced(words.album),
  menu: spaced(words.menu),
} satisfies Plain
