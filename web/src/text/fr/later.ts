import type { Perk, SetView, Talent } from '../../engine/protocol'
import type { Effect } from '../en'
import type { Later } from '../en/later'
import { count, duration, price, times } from '../format'
import { multiplies } from '.'
import { spaced } from './spaces'

type Set = SetView['set']

/** For what may have grown as far as it goes. */
const gains =
  (what: string): Effect =>
  (now, next) =>
    now === next ? `×${times(now)} ${what}` : multiplies(what)(now, next)

const talents: Record<Talent, { name: string; about: string }> = {
  streak: { name: 'Série', about: 'Chaque point de série augmente tes gains de 5 %, jusqu’à ×2.' },
  rested: {
    name: 'Contexte frais',
    about:
      'Une minute après ton dernier coup, tu gagnes 1 s de gains ×4 pour 8 s de repos. Tu peux en garder jusqu’à 1 h.',
  },
  nerve: {
    name: 'try / catch',
    about:
      'Une mine n’emporte que la moitié du butin. Les victoires comptent double pour la série.',
  },
  secondNature: {
    name: 'Nouvel essai',
    about: 'Fusibles, marteaux, points d’arrêt et compagnie servent une fois de plus par grille.',
  },
  virtuoso: { name: 'État de flow', about: 'Ta série continue de monter jusqu’à ×3.' },
  momentum: {
    name: 'Cache chaud',
    about: 'Laissés tranquilles, les agents montent jusqu’à ×9 en 4 heures.',
  },
  nightShift: {
    name: 'Daemon',
    about: 'Les agents travaillent deux fois plus longtemps en ton absence.',
  },
  veterans: {
    name: 'Kit de démarrage',
    about:
      'Tu débutes avec les quatre premiers jeux ouverts et au moins deux agents par jeu principal débloqué.',
  },
  foreman: {
    name: 'Acceptation auto',
    about:
      'Achète les améliorations si chaque niveau coûte au plus 10 % de ton stock de chaque ressource. Les outils sont exclus.',
  },
  longHaul: {
    name: 'Nuit de calcul',
    about: 'Le cache continue de chauffer jusqu’à ×13 en une journée.',
  },
  apprentices: {
    name: 'Few-shot',
    about:
      'Chaque victoire ajoute 1 h de gains ×2,5 pour les agents de ce jeu. Cumulable jusqu’à 8 h.',
  },
  sharedNotes: {
    name: 'Contexte partagé',
    about: 'Si tu gagnes, tu touches aussi une minute des agents de ce jeu.',
  },
  rounds: {
    name: 'Changement de contexte',
    about:
      'Après une victoire, tes gains doublent dans les autres jeux jusqu’à ta prochaine victoire.',
  },
  openLessons: {
    name: 'Apprentissage par transfert',
    about: 'Si tu gagnes, les agents de tous les jeux s’entraînent.',
  },
  duet: {
    name: 'Regarde, sans les mains',
    about: 'Tes copilotes touchent la paie entière quand ils jouent seuls.',
  },
  growth: {
    name: 'Mise à jour auto',
    about:
      'Les nouvelles grilles prennent la meilleure taille. Choisis-en une autre, et elle reste.',
  },
  bulk: {
    name: 'Tout accepter',
    about:
      'Un clic pour tout acheter, les outils d’abord. Les ressources des outils en attente restent de côté.',
  },
  routine: {
    name: 'Synchro des réglages',
    about: 'Tailles, prises et file d’attente reviennent à chaque nouvelle version.',
  },
  finish: {
    name: 'Autocomplétion',
    about:
      'Un coup de pouce sur les 20 % de la fin quand tu joues. Pour les jeux principaux sauf 2048 et Snake.',
  },
  reflex: {
    name: 'Juste-à-temps',
    about: 'Déclenche un court turbo dans ton jeu si ça coûte au plus 10 % de ta charge.',
  },
  opening: {
    name: 'Code passe-partout',
    about:
      'Un coup de pouce sur les 20 % du début quand tu joues. Pour les jeux principaux sauf 2048 et Snake.',
  },
  balance: {
    name: 'Répartiteur de charge',
    about:
      'Quand tu joues, tes grilles ont la priorité. Les prises libres vont aux équipes qui rapportent le plus.',
  },
  printer: {
    name: 'Build nocturne',
    about:
      'En ton absence ou après 10 min d’inactivité, une nouvelle version démarre si elle double au moins tes paramètres. Arrêt à l’objectif de la génération.',
  },
  curator: {
    name: 'Mémoire photographique',
    about: 'Les souvenirs reviennent tout seuls, pour au plus la moitié de tes pixels.',
  },
  buyer: {
    name: 'Backlog',
    about:
      'Achète les outils en commençant par le moins cher et garde de quoi payer ceux en attente.',
  },
  headStart: {
    name: 'Prêt pour la relecture',
    about:
      'Après 10 min d’absence, essaie de remplir 60 % de chaque grille des jeux principaux, sauf 2048 et Snake.',
  },
  diploma: {
    name: 'Fine-tuning',
    about:
      'Chaque victoire ajoute désormais 2 h de gains ×2,5 pour les agents. Cumulable jusqu’à 16 h.',
  },
}

const words: Later = {
  merge: {
    lastTile: 'La dernière tuile reste en place. Il faut bien avoir quelque chose à faire glisser.',
    owed: (value) => ({
      label: `${price(value)} de silicium à rembourser`,
      about:
        'Tu as gardé le silicium du coup annulé. Les prochaines fusions de cette grille le remboursent en priorité.',
    }),
    highest: (tile) => `Plus haute tuile : ${tile}`,
    stuck: 'Plus rien ne glisse.',
    newBoard: (ore) => `Nouvelle grille pour ${price(ore)} de sable`,
    undo: (left) => `Annuler (${left})`,
    hammer: (left) => `Marteau (${left})`,
    smash: 'Choisis une tuile à casser.',
    tile: (value) => `Casser : ${value}`,
    wild: 'étoile',
    slide: {
      left: 'Glisser à gauche',
      up: 'Glisser vers le haut',
      down: 'Glisser vers le bas',
      right: 'Glisser à droite',
    },
    board: 'Grille de 2048',
    row: (row, cells) => `Ligne ${row} : ${cells.join(', ')}`,
    empty: 'vide',
  },
  tower: {
    playing: (moves, fewest) => `Coups ${count(moves)} · Objectif ${count(fewest)}`,
    done: (moves, fewest) =>
      moves < fewest
        ? `Fini en ${moves}, mieux que le minimum !`
        : moves === fewest
          ? `Parfait : fini en ${moves} coups`
          : `Fini en ${moves} coups. Le parfait, c’est ${fewest}.`,
    stamp: 'Empilé',
    newTower: 'Nouvelle tour',
    disks: (height) => `${height} disques`,
    fewer: 'Moins de disques',
    more: 'Plus de disques',
    undo: 'Annuler',
    loose: (left) => (left === 1 ? '1 force push' : `${left} force push`),
    board: 'Tour de Hanoï',
    peg: (number, disks, lifted, goal) =>
      `Piquet ${number}${goal ? ', le but' : ''}, ${disks.length === 0 ? 'vide' : `disques ${disks.join(', ')} à partir du bas`}${lifted ? ', disque du dessus soulevé' : ''}`,
    hint: { from: ', soulève ici maintenant', to: ', dépose ici maintenant' },
  },
  snake: {
    fresh: 'Choisis une direction pour partir.',
    bites: (bites) => (bites === 1 ? '1 bouchée' : `${count(bites)} bouchées`),
    paused: 'En pause. Vise une case libre pour repartir.',
    braked: 'Ouf ! Trouve une sortie.',
    shed: 'Ça repousse ! Choisis ta direction et bon appétit.',
    crashed: (bites) => `Aïe ! ${bites === 1 ? '1 bouchée' : `${bites} bouchées`} cette fois.`,
    full: 'Tu as rempli tout le terrain !',
    stamp: 'Plein',
    speed: 'Vitesse et paie par bouchée',
    speeds: {
      own: 'À mon rythme',
      slow: 'Lent',
      normal: 'Normal',
      fast: 'Rapide',
      frantic: 'Effréné',
    },
    choice: (speed, pay) => `${speed} ×${times(pay)}`,
    newRun: 'Nouvelle partie',
    pause: 'Pause',
    turn: {
      left: 'Tourner à gauche',
      up: 'Tourner vers le haut',
      down: 'Tourner vers le bas',
      right: 'Tourner à droite',
    },
    headings: { left: 'la gauche', up: 'le haut', down: 'le bas', right: 'la droite' },
    court: (side) => `Terrain de Snake, ${side} sur ${side}`,
    place: (row, column) => `ligne ${row}, colonne ${column}`,
    situation: (head, heading, food) =>
      `Tête en ${head}, vers ${heading}. À manger en ${food.join(' et en ')}.`,
  },
  sudoku: {
    playing: (empty) => (empty === 1 ? 'Encore 1 case' : `Encore ${empty} cases`),
    slips: (slips, most) => `${slips} erreurs sur ${most}`,
    won: 'Résolu !',
    lost: 'Trop d’erreurs. Ce que tu as écrit rapporte quand même un peu.',
    stamp: 'Résolu',
    newGrid: 'Nouvelle grille',
    size: 'Taille de la grille',
    sizes: { small: '4 × 4', medium: '6 × 6', large: '9 × 9' },
    grade: 'Difficulté',
    grades: ['Facile', 'Corsé', 'Difficile', 'Diabolique'],
    choice: (grade, pay) => (pay === 1 ? grade : `${grade} ×${times(pay)}`),
    pad: 'Chiffres',
    mode: 'Crayon',
    modes: { write: 'Écrire', cross: 'Barrer', stamp: (left) => `Tous (${left})` },
    digit: (digit, left) => (left === 0 ? `${digit}, complet` : `${digit}, encore ${left}`),
    board: (side) => `Grille de Sudoku, ${side} sur ${side}`,
    cell: (row, column, contents) => `Ligne ${row}, colonne ${column}, ${contents}`,
    contents: {
      given: (digit) => `${digit}, imprimé`,
      written: (digit) => `${digit}`,
      empty: 'vide',
      marks: (digits) => `vide, peut-être ${digits.join(', ')}`,
      wrong: (digits) => `pas ${digits.join(', ')}`,
    },
  },
  pipes: {
    playing: (dry, turns, fewest) =>
      `Encore ${dry} · Rotations ${count(turns)} · Objectif ${count(fewest)}`,
    done: (turns, fewest) =>
      turns < fewest
        ? `Fini en ${turns} tours au lieu de ${fewest} !`
        : turns === fewest
          ? `Parfait : fini en ${turns} tours`
          : `Fini en ${turns} tours. Le parfait, c’est ${fewest}.`,
    stamp: 'En ligne',
    newBoard: 'Nouvelle grille',
    size: 'Taille de la grille',
    sizes: { small: '5 × 5', medium: '7 × 9', large: '9 × 11', huge: '11 × 15' },
    tool: 'Outil',
    tools: { right: 'À droite', left: 'À gauche', rubber: (left) => `Adaptateur (${left})` },
    board: (width, height) => `Tuyaux, ${width} sur ${height}`,
    sides: ['le haut', 'la droite', 'le bas', 'la gauche'],
    leads: (sides) => `mène vers ${sides.join(', ')}`,
    rubber: 'adaptateur',
    dry: 'à sec',
    wet: 'en eau',
    cell: (row, column, pipe, state) => `Ligne ${row}, colonne ${column}, ${pipe}, ${state}`,
  },
  nonogram: {
    unmark: 'Barre à nouveau cette case pour effacer ta marque.',
    playing: (left) => `Encore ${left} à peindre`,
    unsure: 'Il manque des indices',
    slips: (slips, most) => `${slips} erreurs sur ${most}`,
    won: 'Peint !',
    lost: 'Trop d’erreurs. Ce que tu as peint rapporte quand même un peu.',
    stamp: 'Développé',
    hung: 'Retrouvé',
    newBoard: 'Nouvelle image',
    newPicture: 'Peindre le souvenir',
    size: 'Taille de l’image',
    // With thin spaces, all of them fit in one row.
    sizes: { small: '5 × 5', medium: '8 × 8', large: '10 × 10', huge: '15 × 15' },
    tool: 'Outil',
    tools: { fill: 'Peindre', cross: 'Barrer', roller: (left) => `Rouleau (${left})` },
    board: (side) => `Nonogramme, ${side} sur ${side}`,
    row: 'Ligne',
    column: 'Colonne',
    clue: (name, line, blocks) =>
      `${name} ${line} : ${blocks === null ? 'sans indice' : blocks.join(', ') || 'rien'}`,
    roll: (line) => `Passer le rouleau : ${line}`,
    cell: (row, column, contents) => `Ligne ${row}, colonne ${column}, ${contents}`,
    contents: {
      ink: 'peinte',
      empty: 'vide',
      guess: 'barrée par toi',
      slip: 'peinte à tort',
      blank: 'libre',
    },
  },
  arrows: {
    playing: (left, chain) =>
      `Encore ${left === 1 ? '1 flèche' : `${left} flèches`}${chain > 1 ? ` · chaîne de ${chain}` : ''}`,
    bumped: 'Quelque chose gêne.',
    done: (longest) => `Toutes parties ! Plus longue chaîne : ${longest}`,
    stamp: 'Dégagé',
    newBoard: 'Nouvelle grille',
    size: 'Taille de la grille',
    sizes: { small: '5 × 5', medium: '7 × 8', large: '9 × 11', huge: '12 × 15' },
    tool: 'Outil',
    tools: { launch: 'Lancer', force: (left) => `Forcer (${left})` },
    board: (width, height) => `Flèches, ${width} sur ${height}`,
    headings: { up: 'le haut', right: 'la droite', down: 'le bas', left: 'la gauche' },
    arrow: (heading, row, column, notes) =>
      `Pointe vers ${heading}, ligne ${row}, colonne ${column}${notes.map((note) => `, ${note}`).join('')}`,
    free: 'la voie est libre',
    link: 'poursuit la chaîne',
    tied: 'liée à une autre',
  },
  password: {
    pick: (empty, slots) =>
      empty === slots
        ? `Choisis ${slots} jeux différents, un par case`
        : empty === 1
          ? 'Choisis encore un jeu'
          : `Choisis encore ${empty} jeux`,
    ready: 'C’est peut-être ça. Essaie !',
    waiting: (left) =>
      left === 0
        ? 'Tout est gagné. Et que dit la serrure ?'
        : left === 1
          ? 'Encore 1 victoire. Ouvre la grille et aide !'
          : `Encore ${left} victoires. Ouvre une grille et aide !`,
    answer: (right, near) =>
      right + near === 0
        ? 'Aucun n’y figure. Ça aide aussi.'
        : `${right} à la bonne place, ${near} à la mauvaise`,
    takes: (slots) => `Il faut ${slots} jeux différents.`,
    tried: 'Celui-là, tu l’as déjà essayé.',
    opened: (guesses) =>
      guesses === 1
        ? 'Ouverte du premier coup. Le talent, rien d’autre !'
        : `Ouverte en ${guesses} essais !`,
    stamp: 'Ouverte',
    try: 'Essayer',
    next: 'Autre serrure',
    slots: 'Ton essai',
    slot: (number, game) => `Case ${number} : ${game}`,
    sticky: (number, game) => `Case ${number} : ${game}, dit le pense-bête`,
    out: (game, slot) => `${game}, pas dans la case ${slot}`,
    empty: 'vide',
    help: (game) => `${game}, pas encore gagné. Ouvrir la grille`,
    won: (game) => `${game}, gagné`,
    shelf: 'Jeux',
    past: 'Essais précédents',
    guess: (games, right, near) =>
      `${games.join(', ')} : ${right} à la bonne place, ${near} à la mauvaise`,
    legend: { right: 'bonne place', near: 'mauvaise place' },
    fill: 'Remplir',
    left: (codes) => ({
      label: codes === 1 ? 'Encore 1 code' : `Encore ${count(codes)} codes`,
      about:
        'Ce sont les ordres qui collent à tout ce que la serrure a dit jusqu’ici. L’un d’eux est le bon.',
    }),
    inside: (moves) => ({
      label: `Derrière : ${count(moves)} coups`,
      about:
        'Si ton prochain essai ouvre la serrure, chaque agent de ses jeux joue autant de coups d’un seul trait.',
    }),
    breaker: 'Décodeur',
    skills: {
      careless: 'Se souvient de ses deux derniers essais. Étudier les sudokus l’aiderait.',
      careful: 'Se souvient de chaque essai. Étudier les sudokus l’aiderait à anticiper.',
      clever: 'Se souvient de chaque essai et anticipe.',
    },
    par: (guesses) => ({
      label: `Par : ${guesses} essais`,
      about:
        'Moins d’essais, et il y a plus derrière la serrure, jusqu’au double. Plus d’essais, et il y a moins, jusqu’à la moitié.',
    }),
    alone: {
      label: 'Sans aide : ×4',
      about:
        'Ouvre une serrure avant que le décodeur n’essaie quoi que ce soit, et il y a quatre fois plus derrière.',
    },
    behind: 'Derrière la serrure',
    wants: {
      win: 'Le mot de passe attend une victoire ici',
      merge: (tile) => `Le mot de passe attend une tuile de ${tile} ou plus`,
      snake: (bites) =>
        bites === 1
          ? 'Le mot de passe attend encore une bouchée'
          : `Le mot de passe attend encore ${bites} bouchées`,
      won: 'Le mot de passe a déjà eu sa victoire ici',
      idle: 'Le mot de passe n’a besoin de rien ici',
    },
  },
  reversi: {
    yours: 'À toi de jouer',
    duel: (version) =>
      `La version ${version} contre la ${version - 1}. Prends la main quand tu veux.`,
    thinking: (version) => `La version ${version} réfléchit encore`,
    passed: (version) => `La version ${version} ne peut pas jouer. Encore à toi.`,
    stuck: (version) => `Tu ne peux pas jouer. La version ${version} continue.`,
    won: (yours, theirs) => `${yours} à ${theirs}. Tu gagnes !`,
    lost: (yours, theirs) => `${yours} à ${theirs}. Respecte tes aînés.`,
    drawn: (each) => `${each} partout. Match nul, et personne n’est vexé.`,
    stamps: { won: 'Gagné', lost: 'Perdu', drawn: 'Match nul' },
    next: 'Autre plateau',
    undo: (left) => `Annuler (${left})`,
    hinted: (square) => `${square}, cette version jouerait ici`,
    you: 'ton pion',
    them: 'pion adverse',
    empty: 'vide',
    turns: (discs) => (discs === 1 ? 'retourne 1 pion' : `retourne ${discs} pions`),
    score: (yours, theirs) =>
      `${yours} pion${yours > 1 ? 's' : ''} à toi, ${theirs} à l’adversaire`,
    plays: (version) => `La version ${version} joue`,
    styles: {
      any: 'Pose ses pions là où il y a de la place.',
      many: 'En retourne toujours le plus possible.',
      corners: 'Adore les coins. Personne ne les lui reprend jamais.',
      ahead: 'Réfléchit quelques coups à l’avance.',
    },
    opponent: 'Adversaire',
    tally: (won, played) => `Victoires : ${count(won)} sur ${count(played)}`,
    worth: 'Chaque pion vaut une seconde de travail de l’adversaire',
    about:
      'Si tu gagnes, chaque case rapporte, même vide. En cas d’égalité ou de défaite, tu touches quand même le gain de tes pions.',
    prize: (version) => `La version ${version} te cède`,
  },
  life: {
    empty: 'Rien ne vit ici, à part ce que tu y mets.',
    left: (cells) =>
      `Tu peux démarrer ou ajouter encore ${cells} cellule${cells === 1 ? '' : 's'}.`,
    ready: 'Tout est placé. Laisse-les vivre !',
    running: (step, of, alive) => `Étape ${step} sur ${of}, ${alive} en vie`,
    over: (alive, steps) =>
      alive === 0 ? 'Pas une n’a survécu.' : `${alive} en vie après ${steps} étapes`,
    start: 'Laisser vivre',
    stop: 'Arrêter',
    edit: 'Revenir au début',
    clear: 'Vider',
    again: 'L’équipe actuelle',
    hire: 'Embaucher celles-ci',
    hired: 'Au boulot !',
    noCrew: 'Aucune survivante',
    cell: (game) => `cellule de ${game}`,
    empties: 'vide',
    colours: 'Couleur de la prochaine cellule',
    gardener: {
      label: 'Jardinier',
      about:
        'Reprend l’équipe au travail, déplace ou ajoute une cellule ou deux, et croise les doigts.',
    },
    seeds: (cells, more) => ({
      label: `Cellules : ${cells}`,
      about: more
        ? `S’il en reste ${more} en vie à la fin, tu pourras en placer une de plus.`
        : 'Tu ne peux pas en placer plus. Il leur faut de la place.',
    }),
    hand: (percent) => ({
      label: `Une survivante : +${times(percent)} %`,
      about: `Chaque cellule au travail fait gagner ${times(percent)} % de plus aux agents de son jeu. Une équipe de taille égale ou supérieure prend automatiquement la relève. Tu peux aussi embaucher une équipe plus petite.`,
    }),
    work: 'Au travail',
    nobody: 'Personne pour l’instant.',
    cells: (cells) => (cells === 1 ? '1 cellule' : `${cells} cellules`),
    more: (percent) => `+${times(percent)} %`,
    best: (alive) => `Record de survivantes : ${alive}`,
  },
  hooks: {
    heading: 'Hooks',
    about: 'Ce que fait un hook peut en déclencher un autre.',
    title: (hook) => `Hook ${hook}`,
    when: 'Après',
    then: 'il faut',
    event: 'Ce qui arrive',
    effect: 'Ce qu’il faut faire',
    game: 'Jeu',
    events: {
      win: 'une victoire à moi :',
      clock: 'dix minutes',
      crew: 'une victoire d’agent :',
      streak: 'cinq victoires d’affilée',
      surge: 'le début d’un turbo',
      bought: 'un achat',
      back: 'mon retour',
      edition: 'le début d’une nouvelle version',
    },
    effects: {
      solve: 'résoudre une grille :',
      work: 'presser les agents :',
      surge: 'lancer un turbo :',
      buy: 'acheter ce que je peux payer',
      focus: 'rafraîchir mon contexte',
      edition: 'entraîner une nouvelle version',
    },
    brings: {
      solve: (amount) => `pour ×${times(amount)} de la paie`,
      work: (seconds) => `${duration(seconds)} de travail d’un coup`,
      surge: (seconds) => `pendant ${duration(seconds)}`,
      buy: () => 'le moins cher d’abord',
      focus: (seconds) => `${duration(seconds)} de contexte frais`,
      edition: () => 'dès que ça double tes paramètres',
    },
    hourly: 'par heure d’absence',
    next: (hook, relay) => `déclenche le hook ${hook}, +${times(relay * 100)} %`,
    rest: (seconds) => `se repose ${duration(seconds)}`,
    unknown: 'Il faut d’abord réapprendre ceci.',
    write: 'Écrire un hook',
    free: (hooks) => `encore ${hooks}`,
    full: 'Tes hooks doivent d’abord apprendre une chose de plus.',
    remove: (hook) => `Retirer le hook ${hook}`,
  },
  main: {
    heading: 'Pipeline',
    about: (strength) =>
      `Chaque agent en amont ajoute ${times(strength * 100)} % aux jeux qui suivent.`,
    pay: (pay) => `Paie ×${times(pay)}`,
    upstream: (bots) => (bots === 1 ? '1 agent en amont' : `${bots} agents en amont`),
    up: (game) => `Déplacer vers l’amont : ${game}`,
    down: (game) => `Déplacer vers l’aval : ${game}`,
    off: (game) => `Retirer du pipeline : ${game}`,
    connect: 'Connecter',
  },
  research: {
    heading: 'Recherche',
    about: 'Les tokens dépensés ici aident tous les jeux.',
    branches: [
      { name: 'Raisonnement', upgrades: ['studyLines', 'studyPairs', 'studyWings'] },
      { name: 'Interface', upgrades: ['studyPractice', 'studyTempo'] },
      { name: 'Échelle', upgrades: ['studyOffices', 'studyShifts'] },
      { name: 'Théorie', upgrades: ['studyReviews'] },
    ],
    done: 'Fait',
    after: (name) => `Après ${name}`,
  },
  progress: {
    acclaim: (points, pay) =>
      points === 0
        ? 'Pas encore de paramètres.'
        : `Paramètres : ${count(points)}. Tout paie ×${times(pay)}.`,
    about:
      'Repars de zéro pour changer tout ce que tu as gagné en paramètres, à dépenser en compétences.',
    next: 'Avancée vers le prochain',
    opening: (game, at) => `${game ?? 'Du nouveau'} : ouverture à ${count(at)} paramètres.`,
    gain: (points) => (points === 1 ? '1 prêt' : `${count(points)} prêts`),
    question: (gain, tools) =>
      `Repartir de zéro pour ${gain} ? Tes stocks, tes agents et tes améliorations reviennent à leur niveau de départ. Tu gardes tes compétences. ${tools}`,
    tools: {
      discount: 'Tu peux racheter tes outils à prix réduit.',
      free: 'Tu peux récupérer tes outils gratuitement.',
      keep: 'Tu gardes tes outils.',
    },
    coming: 'Nouveau la prochaine fois',
    cancel: 'Pas encore',
    talents: 'Compétences',
    unspent: (points) => `${count(points)} à dépenser`,
    price: (points) => (points === 1 ? '1 paramètre' : `${count(points)} paramètres`),
    known: 'Apprise',
    on: 'Activée',
    off: 'Désactivée',
    learnAll: 'Apprendre tout ceci',
    allKnown: 'Tout est appris',
    forget: 'Tout désapprendre',
    refund: (price, repeat) =>
      `Oublier toutes les compétences et effacer leurs bonus accumulés ? Tu récupères ${price}. ${repeat ? 'Tu peux recommencer quand tu veux.' : 'C’est possible une seule fois par version.'}`,
    branches: [
      { name: 'Outillage', about: 'Moins de clics, quelle que soit ta façon de jouer' },
      { name: 'Manuel', about: 'Pour jouer soi-même' },
      { name: 'Pilote automatique', about: 'Pour laisser tourner' },
      { name: 'Travail en binôme', about: 'Pour un peu des deux' },
    ],
    talent: talents,
  },
  edge: {
    heading: 'C’est tout pour l’instant',
    body: 'Il n’y a pas encore de nouveau jeu après celui-ci. À partir d’ici, les générations durent de plus en plus longtemps, exprès, pendant que la suite se prépare. Prends ton temps, rien ne s’épuise ici.',
    how: 'Pour être au courant : sur GitHub, choisis Watch, Custom, Releases. Une étoile aide les autres à trouver le jeu.',
    open: 'Ouvrir GitHub',
    close: 'Continuer',
    slow: 'Lent exprès. La suite arrive.',
    more: 'Suivre les nouveautés',
  },
  volume: {
    about: 'Elle transmet un trait pour toujours, et laisse un bug derrière elle.',
    acclaim: (have, needs) => `${count(have)} paramètres sur ${count(needs)}`,
    pay: (pay) => `Tout paie ×${times(pay)}, grâce aux générations précédentes.`,
    preview: 'Que faut-il transmettre ?',
    done: 'Cette génération a fait sa part.',
    perk: 'Choisis ce dont hérite la suivante. Ça reste pour toujours.',
    noPerk: 'Il n’y a plus rien à hériter.',
    twist: (pay, later) =>
      `Choisis un bug à laisser. Personne ne le corrigera jamais. Son jeu paie ×${times(pay)} jusqu’au bug suivant, puis ×${times(later)}.`,
    noTwist: 'Chaque jeu a son bug. Il n’y a plus rien à casser.',
    born: 'Son héritage, bugs compris',
    current: 'Bug',
    yours: 'Hérite de',
    next: (pay) => `À partir de là, tout paie ×${times(pay)}.`,
    reset:
      'Passer le relais ? Les stocks, les améliorations, les agents et les outils reviennent au niveau de départ. Les compétences et les paramètres sont remis à zéro.',
    stays: 'Tu gardes tes souvenirs, tes autocollants, les traits hérités et les bugs.',
    cancel: 'Pas encore',
    perks: {
      keepsakes: {
        name: 'Point de contrôle',
        about: 'Les outils restent à chaque nouvelle version.',
      },
      openDoors: { name: 'Accès root', about: 'Tous les jeux sont ouverts dès le début.' },
      masters: {
        name: 'Préentraînés',
        about: 'Les agents connaissent toutes les astuces dès le premier jour.',
      },
      guild: {
        name: 'Montée en charge',
        about: 'De la place pour quatre agents de plus dans chaque jeu.',
      },
      inForm: {
        name: 'Toujours actif',
        about: 'Le contexte reste frais, et le cache reste chaud.',
      },
      renown: { name: 'Surparamétré', about: 'Deux fois plus de paramètres.' },
      echo: { name: 'Récursion', about: 'Les hooks peuvent tourner en rond, deux fois.' },
    } satisfies Record<Perk, { name: string; about: string }>,
  },
  gallery: {
    heading: 'Mémoire',
    about:
      'Rappelle-toi une image, puis peins-la ou confie-la à un agent. Elle reste pour toujours.',
    next: 'Souvenir suivant',
    of: (set) => `de ${set}`,
    easel: 'En train de revenir',
    empty: 'Oublié',
    needs: (size) => `Il faut des images de ${size}`,
    all: (rule) => `Les six : ${rule}`,
    sets: {
      odds: {
        name: 'Bric-à-brac',
        effect: gains('pour les grilles à la main'),
        all: 'les erreurs n’entament pas ta série.',
        pictures: ['Cœur', 'Maison', 'Parapluie', 'Bateau', 'Fantôme', 'Lampe'],
      },
      garden: {
        name: 'Jardin',
        effect: gains('de tous les agents'),
        all: 'deux agents de plus dans chaque jeu.',
        pictures: ['Pomme', 'Sapin', 'Tulipe', 'Papillon', 'Cactus', 'Gland'],
      },
      animals: {
        name: 'Animaux',
        effect: gains('de vitesse pour les copilotes'),
        all: 'les outils qui s’épuisent servent une fois de plus par grille.',
        pictures: ['Chat', 'Lapin', 'Canard', 'Hibou', 'Grenouille', 'Éléphant'],
      },
      sea: {
        name: 'Mer',
        effect: (now, next) =>
          now === 0
            ? `Les agents continuent ${duration(next)} de plus en ton absence`
            : `Les agents continuent ${duration(now)}${now === next ? '' : ` → ${duration(next)}`} de plus en ton absence`,
        all: 'tes agents ne s’arrêtent jamais.',
        pictures: ['Poisson', 'Baleine', 'Crabe', 'Pieuvre', 'Ancre', 'Voilier'],
      },
      sky: {
        name: 'Ciel',
        effect: gains('par paramètre'),
        all: 'tes gains comptent double pour les paramètres.',
        pictures: ['Lune', 'Soleil', 'Fusée', 'Montgolfière', 'Pluie', 'Avion'],
      },
      town: {
        name: 'Ville',
        effect: gains('pour tout'),
        all: 'les outils que tu as déjà eus sont gratuits.',
        pictures: ['Château', 'Phare', 'Train', 'Moulin', 'Café', 'Horloge'],
      },
    } satisfies Record<Set, { name: string; effect: Effect; all: string; pictures: string[] }>,
  },
  howTo: {
    merge: {
      cards: [
        'Fais glisser toutes les tuiles à la fois. Une nouvelle grille coûte du sable.',
        'Deux tuiles identiques fusionnent et rapportent du silicium. Les grosses paient bien plus.',
        (goal) =>
          `À partir de ${goal}, chaque nouveau record sur cette grille vaut une victoire. Continue !`,
      ],
      mouse: [['Glisser', 'glisser']],
      keys: [
        ['←↑↓→ / WASD', 'glisser'],
        ['N', 'nouvelle grille'],
      ],
      touch: [['Balayer', 'glisser']],
    },
    tower: {
      cards: [
        'Transfère la tour sur la tige marquée, le plus grand disque en bas.',
        'Prends le disque du haut. Pose-le sur une tige vide ou un disque plus grand. Certains outils permettent des exceptions.',
        'Moins de coups, plus de puces. Tu peux continuer au-delà de l’objectif.',
      ],
      mouse: [['Cliquer sur les deux tiges ou glisser', 'soulever, puis déposer']],
      keys: [
        ['digits', 'soulever ou déposer à ce piquet'],
        ['N', 'nouvelle tour'],
      ],
      touch: [['Toucher les deux tiges ou glisser', 'soulever, puis déposer']],
    },
    snake: {
      cards: [
        'Choisis une direction pour partir. Avec « À mon rythme », tu avances case par case. Pas de demi-tour.',
        'Mange pour grandir et gagner plus de charge. Évite ton corps et les murs fermés. Même en cas de choc, tu gardes la charge.',
        (goal) =>
          `Chaque série de ${goal} bouchées en une partie vaut une victoire. Remplis la grille pour en gagner une de plus !`,
      ],
      mouse: [
        ['Glisser', 'diriger'],
        ['Clic', 'faire une pause ou rejouer après la partie'],
      ],
      keys: [
        ['←↑↓→ / WASD', 'diriger'],
        ['Espace', 'faire une pause ou rejouer après la partie'],
        ['N', 'nouvelle partie'],
      ],
      touch: [
        ['Balayer', 'diriger'],
        ['Toucher', 'faire une pause ou rejouer après la partie'],
      ],
    },
    sudoku: {
      cards: [
        'Place chaque chiffre une seule fois par ligne et par colonne.',
        'Même règle dans chaque bloc. Choisis une case vide, puis un chiffre.',
        'Trois erreurs et c’est fini. Les erreurs gommées ne comptent pas. Tout se résout par déduction.',
      ],
      mouse: [['Clic', 'choisir une case']],
      keys: [
        ['←↑↓→', 'se déplacer'],
        ['digits', 'écrire'],
        ['N', 'nouvelle grille'],
      ],
      touch: [['Toucher', 'choisir une case, puis un chiffre']],
    },
    pipes: {
      cards: [
        'Tourne les tuiles pour amener l’eau de la source à chaque tuile.',
        'Raccorde les tuyaux. Commence en haut ou en bas, là où les tuyaux ne peuvent pas sortir.',
        'Moins tu tournes, plus tu gagnes.',
      ],
      mouse: [['Clic', 'tourner une pièce']],
      keys: [
        ['←↑↓→', 'se déplacer'],
        ['Entrée', 'tourner'],
        ['N', 'nouvelle grille'],
      ],
      touch: [['Toucher', 'tourner une pièce']],
    },
    nonogram: {
      cards: [
        'Lis les indices dans l’ordre. Chaque nombre indique la longueur d’un bloc de cases peintes.',
        'Laisse au moins une case vide entre les blocs. Les croix sont facultatives. Barre à nouveau pour effacer ta marque.',
        'Trois cases mal peintes et c’est fini. Les erreurs gommées ne comptent pas.',
      ],
      mouse: [
        ['Clic ou glisser', 'utiliser l’outil choisi'],
        ['Clic droit', 'inverser Peindre et Barrer pour un coup'],
      ],
      keys: [
        ['←↑↓→', 'se déplacer'],
        ['Entrée', 'utiliser l’outil choisi'],
        ['X', 'mettre ou enlever une croix'],
        ['N', 'nouvelle image'],
      ],
      touch: [
        ['Toucher', 'utiliser l’outil choisi'],
        ['Maintenir', 'inverser Peindre et Barrer pour un coup'],
      ],
    },
    arrows: {
      cards: [
        'Fais sortir toutes les flèches. La pointe indique la direction à suivre.',
        'Dégage d’abord le passage. Un choc peut rompre la chaîne.',
        'Lance une flèche que tu viens de libérer pour continuer la chaîne. Chaque maillon rapporte plus.',
      ],
      mouse: [['Clic', 'lancer']],
      keys: [
        ['←↑↓→', 'se déplacer'],
        ['Entrée', 'lancer'],
        ['N', 'nouvelle grille'],
      ],
      touch: [['Toucher', 'lancer']],
    },
    password: {
      cards: [
        'Trouve les jeux dans le bon ordre. Un par case, sans répétition. Ouvre la serrure et les agents de ces jeux abattent une montagne de travail d’un coup.',
        'Valide ton essai. Il faut maintenant une victoire dans chaque jeu choisi. Laisse faire les agents ou ouvre un plateau pour les prendre de vitesse.',
        'La serrure indique combien de jeux sont à la bonne place et combien vont ailleurs. Lesquels ? Bien essayé.',
      ],
      mouse: [
        ['Clic', 'choisir une case, puis un jeu'],
        ['Glisser', 'déplacer un jeu'],
        ['Clic sur une grille', 'l’ouvrir et la gagner toi-même'],
      ],
      keys: [
        ['digits', 'placer un jeu'],
        ['←→', 'choisir une case'],
        ['Entrée', 'essayer'],
        ['Retour / Suppr', 'retirer un jeu'],
        ['N', 'passer au cadenas suivant après une victoire'],
      ],
      touch: [
        ['Toucher', 'choisir une case, puis un jeu'],
        ['Toucher une grille', 'l’ouvrir et la gagner toi-même'],
      ],
    },
    reversi: {
      cards: [
        'Coince au moins un pion adverse entre celui que tu poses et un autre des tiens. En ligne droite, même en diagonale !',
        'Tous les pions pris se retournent. Si tu ne peux pas jouer, tu passes ton tour automatiquement. Quand plus personne ne peut jouer, le camp qui a le plus de pions gagne.',
        'Chacun de tes pions te rapporte une seconde de travail de l’adversaire. Si tu gagnes, tu rafles tout le plateau, même les cases vides.',
      ],
      mouse: [
        ['Clic', 'poser un pion'],
        ['Survol', 'voir ce qui se retourne'],
      ],
      keys: [
        ['←↑↓→', 'se déplacer'],
        ['Entrée', 'poser un pion'],
        ['N', 'autre plateau'],
      ],
      touch: [['Toucher', 'poser un pion']],
    },
    life: {
      cards: [
        'Une cellule suffit pour démarrer. Sélectionne-la à nouveau avec la même couleur pour l’enlever, ou avec une autre pour la repeindre.',
        'Avec deux ou trois voisines, une cellule survit. Avec moins, elle meurt d’ennui. Avec plus, elle étouffe. Avec trois voisines pile, une case vide prend vie.',
        'Après 100 étapes, les survivantes peuvent aider les agents de leur jeu. Si elles sont au moins aussi nombreuses que l’équipe en poste, elles sont embauchées sans entretien !',
      ],
      mouse: [
        ['Clic', 'poser, recolorer ou enlever une cellule. En cours de partie, revenir au départ'],
      ],
      keys: [
        ['←↑↓→', 'se déplacer'],
        ['digits', 'choisir une couleur'],
        [
          'Entrée',
          'poser, recolorer ou enlever une cellule. En cours de partie, revenir au départ',
        ],
        ['S', 'laisser vivre, ou arrêter'],
      ],
      touch: [
        [
          'Toucher',
          'poser, recolorer ou enlever une cellule. En cours de partie, revenir au départ',
        ],
      ],
    },
  },
}

export default spaced(words)
