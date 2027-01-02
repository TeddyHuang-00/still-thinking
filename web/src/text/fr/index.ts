import type { Play } from '../../engine/games'
import type { GameId, SaveProblem } from '../../engine/protocol'
import type { Effect, Text } from '../en'
import { amount, count, duration, price, times } from '../format'
import { spaced } from './spaces'

export const multiplies =
  (what: string): Effect =>
  (now, next) =>
    `×${times(now)} → ×${times(next)} ${what}`

/** What halves a streak, in the games where something does. */
const halves: Partial<Record<GameId, string>> = {
  mines: 'Si tu perds la partie, la moitié part en fumée.',
  sudoku: 'Un sudoku raté la divise par deux, sans bruit.',
  nonogram: 'Une image ratée la divise par deux. L’art est cruel.',
}

const games: Record<Play, string> = {
  mines: 'Démineur',
  merge: '2048',
  tower: 'Hanoï',
  snake: 'Snake',
  sudoku: 'Sudoku',
  pipes: 'Tuyaux',
  nonogram: 'Nonogramme',
  arrows: 'Flèches',
  password: 'Mot de passe',
  reversi: 'Reversi',
  life: 'Vie',
}

const places: Record<Play, string> = {
  mines: 'Carrière',
  merge: 'Raffinerie',
  tower: 'Usine à puces',
  snake: 'Centrale électrique',
  sudoku: 'Bibliothèque',
  pipes: 'Central',
  nonogram: 'Chambre noire',
  arrows: 'Salle de contrôle',
  password: 'Archives',
  reversi: 'Arène',
  life: 'Serre',
}

/** Why a save can't be opened. */
export const problems: Record<SaveProblem, string> = {
  unavailable:
    'la mise à jour de la sauvegarde n’a pas pu se charger. Vérifie ta connexion et réessaie',
  notASave: 'ce texte n’est pas une sauvegarde',
  damaged: 'la sauvegarde est abîmée',
  tooOld: 'la sauvegarde est trop ancienne pour cette version du jeu',
  storage:
    'le navigateur n’a pas pu modifier les réglages de la copie de secours. Vérifie l’espace disponible et réessaie',
  tooNew: 'la sauvegarde vient d’une version plus récente du jeu',
}

const words: Text = {
  style: {
    names: {
      digits: 3,
      all: [
        ...['k', 'M', 'Md', 'Bn', 'Bd', 'Tn', 'Td', 'Qa', 'Qd', 'Qi', 'Qid'],
        ...['Sx', 'Sxd', 'Sp', 'Spd', 'Oc', 'Ocd', 'No', 'Nod', 'Dc', 'Dcd'],
      ].map((name) => `\u00a0${name}`),
    },
    units: ['\u00a0j', '\u00a0h', '\u00a0min', '\u00a0s'],
    gap: ' ',
    marks: ['\u202f', ','],
  },
  title: 'Still Thinking',
  kind: 'jeu de réflexion idle',
  about: ['Ton IA réfléchit encore ?', 'À toi de jouer, puis à tes agents.'],
  records: 'Journal',
  pages: 'Pages',
  loading: 'Réflexion…',
  notSaving:
    'Le navigateur ne peut pas enregistrer ta partie pour le moment. Télécharge une copie depuis le menu avant de quitter le jeu.',
  elsewhere: {
    heading: 'Déjà ouvert dans un autre onglet',
    body: 'Un seul onglet peut jouer à la fois, pour que ta progression reste cohérente.',
    action: 'Jouer ici',
  },
  unreadable: {
    confirm: 'Remplacer cette sauvegarde',
    heading: 'Impossible d’ouvrir ta sauvegarde',
    body: (problem) =>
      `Il semble que ${problems[problem]}. Rien n’a été modifié. Copie la sauvegarde si tu veux la garder, car une nouvelle partie la remplacera.`,
    copy: 'Copier la sauvegarde',
    startOver: 'Commencer une nouvelle partie',
  },
  crashed: {
    heading: 'Le jeu s’est arrêté',
    body: 'Recharge pour reprendre à la dernière sauvegarde. Il manque peut-être les derniers coups.',
    action: 'Recharger',
  },
  missing: {
    retry: 'Réessayer',
    heading: 'Cette page n’est pas arrivée',
    body: 'Vérifie ta connexion et réessaie.',
    action: 'Recharger',
  },
  update: {
    heading: 'Nouvelle version',
    body: 'Il existe une version plus récente du jeu. Ta progression te suit.',
    action: 'Actualiser',
    later: 'Plus tard',
  },
  menu: {
    report: 'Retours',
    open: 'Menu',
    close: 'Fermer',
    language: 'Langue',
    mute: 'Couper le son',
    unmute: 'Activer le son',
    copied: (file, at) => `Copié dans ${file} à ${at}`,
    notCopied: (file) => `Pas copié dans ${file}`,
  },
  fetching: {
    theme: 'Chargement du thème',
    failed: 'Le thème n’est pas arrivé. Pas de connexion ?',
  },
  games,
  place: (game, number) => `${places[game]} n° ${number}`,
  lead: (name) => `${name}. `,
  within: (name) => name.toLowerCase(),
  discard: {
    question: 'Abandonner cette grille en cours ?',
    confirm: 'Abandonner',
    cancel: 'Continuer',
  },
  next: { board: (label) => `Ensuite : ${label}`, now: 'Illico' },
  stock: {
    ore: 'Sable',
    alloy: 'Silicium',
    hours: 'Puces',
    charge: 'Charge',
    insight: 'Tokens',
    flow: 'Débit',
    plates: 'Pixels',
    signals: 'Signaux',
  },
  rate: (each) => (each === 0 ? '' : `${each > 0 ? '+' : '−'}${amount(Math.abs(each))}/s`),
  amount,
  price,
  shop: {
    see: (name) => `Voir la première amélioration · ${name}`,
    quartz: 'Du sable de luxe !',
    tools: 'Outils',
    numbers: 'Améliorations',
    owned: 'En service',
    more: (tools) => `En montrer ${tools} de plus`,
    fewer: 'Voir moins d’outils',
    affordable: (n) => `${n} à ta portée`,
    again: 'Restaurer',
    free: 'Gratuit',
    level: (level, highest) =>
      highest === null || highest > 6 ? `Niveau ${level}` : `${level} sur ${highest}`,
    soon: (seconds) => `dans ${duration(seconds)}`,
    buyAll: (things) => `Tout accepter (${things})`,
    queue: {
      heading: 'File d’attente',
      remove: (name, game) => `Retirer de la file : ${name}, ${game}`,
      listed: (tool) => (tool ? 'En attente' : 'Achat continu'),
    },
  },
  bots: {
    heading: (bots) => (bots === 1 ? 'Ton agent' : `Tes ${bots} agents`),
    shift: (seconds) =>
      seconds === null ? 'Sans limite de temps' : `Jusqu’à ${duration(seconds)} sans toi`,
    waiting: 'En attente de sable',
    boards: 'Ils jouent à la même chose que toi',
    merging: 'Sable pour les nouvelles grilles',
    mergingOptions: { yes: 'Ils peuvent s’en servir', no: 'À garder' },
    momentum: (multiplier) => `Cache chaud ×${times(multiplier)}`,
    example: (multiplier) => `Appris de tes outils ×${times(multiplier)}`,
    main: (multiplier) => `Pipeline ×${times(multiplier)}`,
    trained: (seconds) => `Formés par toi, encore ${duration(seconds)}`,
  },
  howTo: {
    open: 'Comment jouer',
    close: 'C’est parti',
    tools: 'Tes outils',
    mines: {
      cards: [
        'Creuse toutes les cases sûres pour gagner du sable. Même si ça saute, les cases déjà ouvertes rapportent.',
        'Le chiffre compte les mines voisines, même en diagonale.',
        'Les drapeaux sont facultatifs. Chaque grille a une solution sans coup de poker.',
      ],
      mouse: [
        ['Clic', 'utiliser l’outil choisi'],
        ['Clic droit', 'marquer'],
      ],
      keys: [
        ['←↑↓→', 'se déplacer'],
        ['Entrée', 'utiliser l’outil choisi'],
        ['F', 'marquer'],
        ['N', 'nouvelle grille'],
      ],
      touch: [
        ['Toucher', 'utiliser l’outil choisi'],
        ['Maintenir', 'marquer en mode Creuser, sinon creuser'],
      ],
    },
  },
  tip: {
    close: 'Compris',
    places: {
      above: 'ci-dessus',
      below: 'ci-dessous',
      left: 'à gauche',
      right: 'à droite',
      near: 'sur cette page',
    },
  },
  noHelp: {
    label: 'Sans aide',
    note: 'Seulement tant que tu regardes ce plateau. Si tu changes de jeu ou quittes l’onglet, tes assistants activés prennent le relais. Hors ligne, tu progresses comme d’habitude.',
    off: 'Aucun indice, outil spécial ou filet de sécurité. Les bonus de départ disparaissent à la prochaine partie.',
    tower:
      'Repars de zéro, un disque à la fois. Si tu quittes le plateau, le défi en solo prend fin.',
    paused: 'En pause en mode « Sans aide ».',
    fresh: 'Repartir de zéro',
  },
  helper: 'Copilote',
  power: {
    plugHand: 'Brancher mes grilles',
    plugCrew: 'Brancher ces agents',
    hand: (voltage, takes) =>
      `Paie ×${times(voltage)}, pour ${takes * 100} % de la charge de tes serpents`,
    crew: (voltage, takes) =>
      `Vitesse ×${times(voltage)}, pour ${takes * 100} % de la charge de tes serpents`,
    surge: (pay) => `Turbo ×${times(pay)}`,
    forCharge: 'payé en charge',
    left: (seconds) => `encore ${duration(seconds)}`,
    length: (seconds) => (seconds < 60 ? `${seconds} s` : `${seconds / 60} min`),
    price,
    charge: ' de charge',
    balanced: 'C’est le répartiteur de charge qui décide',
  },
  gained: (name, value) => `+${amount(value)} ${name}`,
  chips: {
    pay: (by) => ({
      label: `Paie ×${times(by)}`,
      about: 'Ce que paient tes propres grilles. Ça grandit avec tes améliorations et tes agents.',
    }),
    streak: (wins, risky) => ({
      label: `Série ${wins}`,
      about: `Chaque point de série rapporte 5 % de plus sur tes grilles. ${(risky && halves[risky]) ?? 'Ici, rien ne peut l’abîmer. Profites-en.'}`,
    }),
    focus: (seconds) => ({
      label: `Contexte frais ${duration(seconds)}`,
      about: 'Le repos t’a fait du bien. Tes grilles paient ×4 pendant ce temps.',
    }),
    eraser: (erasers) => ({
      label: erasers === 1 ? '1 gomme' : `${erasers} gommes`,
      about: 'Erreurs que tu peux encore effacer sur cette grille. Elles ne te coûtent rien.',
    }),
    fuse: (fuses) => ({
      label: fuses === 1 ? '1 fusible' : `${fuses} fusibles`,
      about: 'Chaque fusible restant transforme une mine que tu touches en drapeau.',
    }),
    combo: (by) => ({
      label: `Combo ×${times(by)}`,
      about:
        'Les coups qui fusionnent le font monter, jusqu’à ×3. Un coup sans fusion le divise par deux.',
    }),
    rescue: (rescues) => ({
      label: rescues === 1 ? '1 nettoyage' : `${rescues} nettoyages`,
      about:
        'Si tu es bloqué, un nettoyage retire de petites tuiles. Tu ne peux plus annuler les coups précédents.',
    }),
    stars: (highest) => ({
      label: `Étoiles jusqu’à ${highest}`,
      about:
        'Les étoiles fusionnent jusqu’à ce nombre. Au-delà, elles ne font pas le poids, et entre elles, c’est la guerre.',
    }),
    flawless: (by) => ({
      label: `Sans faute ×${times(by)}`,
      about:
        'Atteins ou bats l’objectif pour augmenter le bonus de la tour suivante, jusqu’à ×3. Si tu finis au-dessus, il retombe.',
    }),
    twist: (name, about) => ({ label: `Bug : ${name}`, about }),
    easel: {
      label: 'Un souvenir',
      about: 'Finis cette image, et tu t’en souviendras pour toujours.',
    },
    patches: (tiles) => ({
      label: tiles === 1 ? '1 rustine' : `${tiles} rustines`,
      about: 'Tu peux finir la grille avec autant de pièces encore à sec.',
    }),
    grace: (taps) => ({
      label: taps === 1 ? '1 raté permis' : `${taps} ratés permis`,
      about: 'Appuis qu’il te reste sur les flèches bloquées avant de casser la chaîne.',
    }),
    solved: (boards) => ({
      label: boards === 1 ? '1 résolue' : `${count(boards)} résolues`,
      about: 'Grilles résolues au fil des versions, y compris celles de ton copilote.',
    }),
    best: (tile) => ({
      label: `Record ${tile}`,
      about: 'La plus haute tuile que tu aies jamais faite.',
    }),
    longest: (bites) => ({
      label: `Record ${bites}`,
      about: 'Le plus de bouchées que tu aies jamais prises en une partie.',
    }),
    brakes: (stops) => ({
      label: stops === 1 ? '1 point d’arrêt' : `${stops} points d’arrêt`,
      about:
        'Arrêts automatiques restants avant le choc. Tu les récupères à chaque nouvelle partie.',
    }),
    skins: (skins) => ({
      label: skins === 1 ? '1 reprise' : `${skins} reprises`,
      about:
        'Reprises restantes. Ta queue raccourcit jusqu’à te laisser passer. Chaque bouchée rapporte toujours autant.',
    }),
  },
  away: {
    heading: 'Pendant ton absence',
    about: (seconds, worked) =>
      worked < seconds
        ? `Ton absence a duré ${duration(seconds)}. Tes agents en ont travaillé ${duration(worked)}.`
        : `Ton absence a duré ${duration(seconds)}, et tes agents ont travaillé tout du long.`,
    before: 'Avant les achats et les remises à zéro',
    spent: (sand) =>
      `Tes agents ont dépensé ${amount(sand)} de sable pour les grilles de 2048. C’est déjà déduit.`,
    bought: 'Acheté pour toi',
    versions: (versions) =>
      versions === 1
        ? 'Une nouvelle version a commencé entre-temps.'
        : `${versions} nouvelles versions ont commencé entre-temps.`,
    item: (name, times) => (times > 1 ? `${name} ×${times}` : name),
    close: 'Continuer',
  },
  mines: {
    haul: (ore) => `Butin : ${amount(ore)} de sable`,
    bank: (ore) => `Encaisser ${amount(ore)} de sable`,
    next: (bonus) => `La prochaine grille paie ×${times(bonus)}`,
    fresh: 'Creuse où tu veux. La première fois est sans danger.',
    playing: (safe, flags, mines) =>
      flags > mines
        ? `Trop de drapeaux · ${flags}/${mines}`
        : `Encore ${safe} à creuser · Drapeaux ${flags}/${mines}`,
    won: 'Résolu !',
    lost: 'C’était une mine.',
    stamp: 'Résolu',
    size: 'Taille de la grille',
    sizes: {
      small: 'Petite',
      medium: 'Moyenne',
      large: 'Grande',
      huge: 'Énorme',
      expert: 'Experte',
    },
    density: 'Mines',
    densities: { few: 'Peu', usual: 'Normal', many: 'Beaucoup' },
    choice: (name, pay) => (pay === 1 ? name : `${name} ×${times(pay)}`),
    tool: 'Outil',
    tools: { dig: 'Creuser', flag: 'Marquer' },
    blast: (left) => `Dynamiter (${left})`,
    newBoard: 'Nouvelle grille',
    board: (width, height) => `Grille de Démineur, ${width} sur ${height}`,
    square: (row, column, contents) => `Ligne ${row}, colonne ${column}, ${contents}`,
    contents: {
      covered: 'couverte',
      glitter: 'cristal couvert',
      flag: 'marquée',
      mine: 'mine',
      exploded: 'la mine que tu as creusée',
      wrongFlag: 'marquée à tort',
      open: (near) => (near === 0 ? 'vide' : `${near}`),
    },
  },
  twists: {
    mines: {
      name: 'Bornes non vérifiées',
      about: 'Les bords opposés se touchent, et les chiffres comptent au travers.',
    },
    merge: { name: 'Double clic', about: 'Chaque coup apporte deux nouvelles tuiles.' },
    tower: { name: 'Câble trop court', about: 'Les disques ne vont qu’au piquet voisin.' },
    snake: {
      name: 'Erreur de signe',
      about:
        'Après un repas, la tête et la queue échangent leur place si la queue a une issue. Si la voie se bouche juste devant toi, le jeu se met en pause.',
    },
    sudoku: {
      name: 'Nouvelles exigences',
      about: 'Les deux diagonales aussi contiennent chaque chiffre une fois.',
    },
    pipes: {
      name: 'Loopback',
      about: 'Les bords gauche et droit communiquent. En haut et en bas, ça s’arrête toujours là.',
    },
    nonogram: {
      name: 'Données manquantes',
      about:
        'Un point d’interrogation cache un indice. Il ne signifie pas zéro. Aide-toi des autres indices.',
    },
    arrows: {
      name: 'Interblocage',
      about: 'Certaines flèches sont liées par deux et ne partent qu’ensemble.',
    },
  },
  steps: {
    page: 'Entraînement',
    edition: (number) => `Version ${number}`,
    newEdition: 'Entraîner une nouvelle version',
    volume: (number) => `Génération ${number}`,
    newVolume: (number) => `Passer le relais à la Génération ${number}`,
  },
  copied: 'Copié',
  copyFailed: 'Le navigateur a bloqué la copie',
}

export default spaced(words)
