import type { Play } from '../../engine/games'
import type { GameId, SaveProblem, Upgrade } from '../../engine/protocol'
import type { Effect, Sold, Text } from '../en'
import { amount, count, duration, price, times } from '../format'
import { spaced } from './spaces'

export const multiplies =
  (what: string): Effect =>
  (now, next) =>
    `×${times(now)} → ×${times(next)} ${what}`
const crew: Effect = (now, next) =>
  now === 0 ? 'Joue tout seul, jour et nuit' : `${now} → ${next} agents`
const pace: Effect = (now, next) => `${times(now)} → ${times(next)} coups par seconde`
/** For upgrades whose every level is different. */
const levels =
  (...each: string[]): Effect =>
  (now) =>
    each[now] ?? ''
const repeats = (count: number) => (count === 1 ? 'une fois' : `${count} fois`)
const every = (moves: number) =>
  moves < 1 ? `un toutes les ${times(1 / moves)} s` : `${times(moves)} par seconde`

const crewName = 'Déployer un agent'
const paceName = 'Agents plus rapides'
const smarter = 'Tes agents viennent de gagner en jugeote. Ton copilote apprend la même chose.'

/** What halves a streak, in the games where something does. */
const halves: Partial<Record<GameId, string>> = {
  mines: 'Une mine en fait sauter la moitié.',
  sudoku: 'Un sudoku raté la divise par deux, sans bruit.',
  nonogram: 'Une image ratée la divise par deux. L’art est cruel.',
}

const upgrades: Record<Upgrade, Sold> = {
  minesYield: { name: 'Quartz plus pur', effect: multiplies('de sable') },
  minesCrew: { name: crewName, effect: crew },
  minesPace: { name: paceName, effect: pace },
  minesLogic: {
    name: 'Enseigner la logique',
    effect: levels(
      'Les agents lisent un chiffre à la fois',
      'Les agents comparent deux chiffres',
      'Les agents parient là où c’est le plus sûr',
    ),
    tip: smarter,
  },
  minesChord: {
    name: 'Creusage rapide',
    effect: () => 'Creuse d’un coup tout autour d’un chiffre',
    tip: 'Marque les mines d’un chiffre, puis creuse le chiffre lui-même. Tout le reste s’ouvre autour.',
  },
  minesFlags: {
    name: 'Drapeaux auto',
    effect: () => 'Les mines évidentes se marquent toutes seules',
    tip: 'Quand il ne reste que des mines autour d’un chiffre, elles sont marquées pour toi.',
  },
  minesChain: {
    name: 'Série gagnante',
    effect: () => 'Les victoires d’affilée rapportent jusqu’à ×3',
    tip: 'Les victoires s’accumulent dans un butin. Encaisse-le à temps : une mine emporte tout.',
  },
  minesPlots: {
    name: 'Grilles plus grandes',
    effect: levels(
      'Grilles moyennes, pour toi et tes agents',
      'Grandes grilles, pour toi et tes agents',
      'Grilles énormes, pour toi et tes agents',
      'Grilles expertes (16 × 30), pour toi et tes agents',
    ),
    tip: (at) => `Choisis la taille ${at}. Tes agents ont leur propre choix.`,
  },
  minesFuse: {
    name: 'Fusible de rechange',
    effect: (_, next) => `Survis à ${next === 1 ? 'une mine' : `${next} mines`} par grille`,
    tip: 'Une mine touchée se change en drapeau. Ça remarche à chaque nouvelle grille.',
  },
  minesOpening: {
    name: 'Longueur d’avance',
    effect: (_, next) =>
      `Les grilles commencent avec ${next === 1 ? 'une zone ouverte' : `${next} zones ouvertes`}`,
    tip: 'Chaque nouvelle grille est désormais en partie ouverte.',
  },
  minesSweep: {
    name: 'Creusage auto',
    effect: () => 'Les cases sûres évidentes s’ouvrent toutes seules',
    tip: 'Ce qu’un seul chiffre prouve se fait maintenant tout seul. Les passages délicats sont pour toi.',
  },
  minesHelper: {
    name: 'Copilote',
    effect: (_, next) => `Joue pour toi les coups sûrs, ${every(next)}`,
    tip: 'Il joue ta grille tant que cette page est ouverte, et sait ce que savent tes agents.',
  },
  minesVeins: {
    name: 'Cristaux',
    effect: (_, next) =>
      next === 1
        ? 'Un cristal par grille, payé aussitôt'
        : `${next} cristaux par grille, payés aussitôt`,
    tip: 'Les cristaux scintillent. Ils sont sans danger et paient dès que tu les creuses.',
  },
  minesBlast: {
    name: 'Dynamite',
    effect: (_, next) => `Fait sauter 3 × 3 cases, ${repeats(next)} par grille`,
    tip: 'Choisis Dynamiter, puis une case. Les mines touchées deviennent des drapeaux.',
    key: 'B',
  },
  minesDensity: {
    name: 'Mines au choix',
    effect: () => 'Peu, ou beaucoup pour plus de sable',
    tip: 'Peu de mines, c’est rapide ; beaucoup, ça paie plus. Et il ne faut toujours jamais deviner.',
  },
  minesNext: {
    name: 'while (true)',
    effect: () => 'Ton copilote commence la grille suivante',
    tip: 'Ton copilote va maintenant de grille en grille et encaisse les séries complètes.',
  },
  mergeDesk: { name: 'Ouvrir 2048', effect: () => 'Un nouveau jeu, qui rapporte du silicium' },
  mergeYield: { name: 'Four plus chaud', effect: multiplies('de silicium') },
  mergeCrew: { name: crewName, effect: crew },
  mergePace: { name: paceName, effect: pace },
  mergeLogic: {
    name: 'Enseigner la stratégie',
    effect: levels(
      'Les agents poussent les tuiles dans un coin',
      'Les agents essaient d’abord chaque coup',
      'Les agents prévoient la tuile suivante',
      'Les agents voient plus loin quand ça se remplit',
    ),
    tip: smarter,
  },
  mergeGrid: {
    name: 'Grille de 5 × 5',
    effect: () => 'Des tuiles bien plus hautes, pour toi et tes agents',
    tip: 'Ta prochaine grille a 25 cases. Les agents changent aussi, dès qu’ils en commencent une.',
  },
  mergeUndo: {
    name: 'Annuler',
    effect: levels(
      'Reprends un coup',
      'Reprends 3 coups par grille',
      'Reprends 9 coups par grille',
    ),
    tip: (at) => `Un coup regretté ? Reprends-le avec le bouton ${at}.`,
    key: 'U',
  },
  mergeCombo: {
    name: 'Combo',
    effect: () => 'Fusionne à chaque coup, jusqu’à ×3',
    tip: 'Chaque coup qui fusionne fait monter le combo. Un coup sans fusion le divise par deux.',
  },
  mergeHammer: {
    name: 'Marteau',
    effect: (_, next) => `Casse ${next === 1 ? 'une tuile' : `${next} tuiles`} par grille`,
    tip: 'Choisis le marteau, puis la tuile qui te gêne.',
    key: 'H',
  },
  mergeSeeds: {
    name: 'Tuiles plus grosses',
    effect: (now, next) =>
      `Tu commences avec des ${2 ** (next + 1)} au lieu de ${2 ** (now + 1)}, tes agents aussi`,
    tip: 'Toutes les tuiles viennent de doubler, et les nouvelles partent désormais de plus haut.',
  },
  mergeRescue: {
    name: 'Ramasse-miettes',
    effect: (_, next) => `Les grilles bloquées continuent, ${repeats(next)}`,
    tip: 'Quand ça bloque, la moitié des tuiles, les plus petites, disparaît et tu continues.',
  },
  mergeHelper: {
    name: 'Copilote',
    effect: (_, next) => `Joue pendant tes pauses, ${every(next)}`,
    tip: 'Arrête-toi deux secondes et il prend la main. N’importe quel coup de ta part te la rend.',
  },
  mergeWild: {
    name: 'Jokers',
    effect: () => 'Des étoiles apparaissent et s’entendent avec presque tous les nombres',
    tip: 'Une étoile fusionne avec tout nombre jusqu’à sa limite, mais jamais avec une autre étoile. Question d’ego.',
  },
  mergeNext: {
    name: 'while (true)',
    effect: () => 'Ton copilote achète la grille suivante',
    tip: 'Ton copilote va maintenant de grille en grille, tant qu’il y a du sable.',
  },
  towerDesk: { name: 'Ouvrir Hanoï', effect: () => 'Un nouveau jeu, qui rapporte des puces' },
  towerCrew: { name: crewName, effect: crew },
  towerPace: { name: paceName, effect: pace },
  towerDisks: {
    name: 'Tours plus hautes',
    effect: (now, next) => `${now} → ${next} disques, pour toi et tes agents`,
  },
  towerPeg: {
    name: 'Quatrième piquet',
    effect: () => 'Beaucoup moins de coups, pour toi et tes agents',
    tip: 'Ta prochaine tour a un piquet de plus. 10 disques prennent 49 coups au lieu de 1023.',
  },
  towerUndo: {
    name: 'Annuler',
    effect: () => 'Reprends autant de coups que tu veux',
    tip: 'Les coups repris ne comptent pas.',
    key: 'U',
  },
  towerGuide: {
    name: 'Guide',
    effect: () => 'Des flèches montrent le meilleur coup',
    tip: 'Soulève là où la flèche pointe vers le haut, dépose là où elle pointe vers le bas.',
  },
  towerFlawless: {
    name: 'Sans faute',
    effect: () => 'Les tours parfaites d’affilée rapportent jusqu’à ×3',
    tip: 'Finis en un minimum de coups pour faire monter le bonus. Un coup de trop le remet à zéro.',
  },
  towerGrip: {
    name: 'Traitement par lots',
    effect: (_, next) => `Tu déplaces ${next} disques à la fois, tes agents aussi`,
    tip: 'Dès la prochaine tour, les disques voyagent par blocs. Tes agents font pareil.',
  },
  towerHelper: {
    name: 'Copilote',
    effect: (_, next) => `Joue pendant tes pauses, ${every(next)}`,
    tip: 'Arrête-toi deux secondes et il prend la main, toujours avec le meilleur coup.',
  },
  towerLoose: {
    name: 'Force push',
    effect: (_, next) => `Pose un disque sur un plus petit, ${repeats(next)}`,
    tip: 'Essaie donc : pose un disque sur un plus petit. Faire mieux que le minimum rapporte un extra.',
  },
  towerNext: {
    name: 'while (true)',
    effect: () => 'Ton copilote monte la tour suivante',
    tip: 'Ton copilote va maintenant de tour en tour.',
  },
  snakeDesk: { name: 'Ouvrir Snake', effect: () => 'Un nouveau jeu, qui rapporte de la charge' },
  snakeYield: { name: 'Charge rapide', effect: multiplies('de charge') },
  snakeCrew: { name: crewName, effect: crew },
  snakePace: { name: paceName, effect: pace },
  snakeLogic: {
    name: 'Enseigner l’anticipation',
    effect: levels(
      'Les agents évitent les recoins étroits',
      'Les agents se gardent toujours une sortie',
      'Les agents remplissent tout le terrain',
    ),
    tip: smarter,
  },
  snakeCourt: {
    name: 'Terrains plus grands',
    effect: (now, next) => `${now} × ${now} → ${next} × ${next} cases, pour toi et tes agents`,
    tip: 'Dès la prochaine partie, il y a plus de place, et chaque bouchée rapporte plus.',
  },
  snakeSpeed: {
    name: 'Plus de vitesse',
    effect: levels('Choisis Rapide, qui paie ×1,4', 'Choisis Effréné, qui paie ×2'),
    tip: (at) => `Choisis la vitesse ${at}, quand tu veux.`,
  },
  snakeFood: {
    name: 'Du rab',
    effect: (_, next) => `${next + 1} bouchées à la fois sur ton terrain`,
    tip: 'Il y a maintenant plus à manger, la prochaine bouchée n’est donc jamais loin.',
  },
  snakeGold: {
    name: 'Bouchées dorées',
    effect: () => 'De temps en temps, une étoile qui paie ×5',
    tip: 'Une étoile vaut cinq bouchées d’un coup, mais elle ne reste pas longtemps.',
  },
  snakeBrake: {
    name: 'Point d’arrêt',
    effect: (_, next) => `S’arrête juste avant un crash, ${repeats(next)} par partie`,
    tip: 'Ton serpent s’arrête au dernier moment. Prends ton temps et trouve une sortie.',
  },
  snakeSkin: {
    name: 'Reprise sur crash',
    effect: (_, next) => `Un crash coûte la moitié de la queue, ${repeats(next)} par partie`,
    tip: 'Tu perds la moitié de la queue mais tu continues, et les bouchées paient autant qu’avant.',
  },
  snakeHelper: {
    name: 'Copilote',
    effect: (_, next) => `Dirige pendant tes pauses, ${every(next)}`,
    tip: 'Arrête-toi deux secondes et il prend la main. N’importe quel virage de ta part te la rend.',
  },
  snakeOpen: {
    name: 'Dépassement',
    effect: () => 'Sors d’un côté, reviens par l’autre',
    tip: 'Les murs sont ouverts. Seule ta propre queue peut t’arrêter.',
  },
  snakeReach: {
    name: 'Préchargement',
    effect: (_, next) => `Attrape à manger ${next === 1 ? 'une case' : `${next} cases`} plus loin`,
    tip: 'Ce qui est droit devant toi est à toi avant que tu y sois.',
  },
  snakeNext: {
    name: 'while (true)',
    effect: () => 'Ton copilote commence la partie suivante',
    tip: 'Ton copilote enchaîne maintenant les parties.',
  },
  plug: {
    name: 'Prise',
    effect: (_, next) =>
      next === 1 ? 'Branche des agents ou des grilles' : `${next} choses branchées à la fois`,
    tip: 'Les autres jeux ont maintenant un interrupteur pour leurs agents et un pour leur grille. Essaies-en un.',
  },
  voltage: {
    name: 'Tension',
    effect: (now, next) =>
      now ? `Branché : ×${times(now)} → ×${times(next)}` : 'Ce qui est branché travaille plus',
    tip: 'Ce qui est branché travaille plus, pour la même charge.',
  },
  surge: {
    name: 'Turbo',
    effect: (_, next) => `Un jeu paie ×${times(next)} pendant un moment`,
    tip: 'Dans tout autre jeu, choisis la durée. Ses grilles et ses agents paient alors plus.',
    key: 'C',
  },
  nights: {
    name: 'Disponibilité',
    effect: (now, next) => `Les agents continuent sans toi : ${now} → ${next} h`,
  },
  overtime: { name: 'Plus de cœurs', effect: multiplies('de vitesse pour tous les agents') },
  calendar: { name: 'Loi de Moore', effect: multiplies('pour tout') },
  queue: {
    name: 'File d’attente',
    effect: (now, next) => (now === 0 ? 'Achète dès qu’il y a assez' : `${now} → ${next} places`),
    tip: 'Touche ce qui est encore trop cher. Ce sera acheté dès que possible, même en ton absence. Les améliorations restent dans la file pour leur prochain niveau.',
  },
  habits: {
    name: 'Dotfiles',
    effect: () => 'Les outils que tu as déjà eus reviennent tout seuls',
    tip: 'Chaque version récupère maintenant tes outils dès qu’il y a assez. Celui-ci reste pour toujours.',
  },
  sudokuDesk: { name: 'Sudoku', effect: () => 'Rapporte des tokens' },
  sudokuYield: { name: 'Meilleur tokenizer', effect: multiplies('de tokens') },
  sudokuCrew: { name: crewName, effect: crew },
  sudokuPace: { name: paceName, effect: pace },
  sudokuMarks: {
    name: 'Notes au crayon',
    effect: () => 'Chaque case montre ce qu’elle peut encore contenir',
    tip: 'Les petits chiffres montrent ce qui est possible. Passe à Barrer pour en retirer un.',
    key: 'X',
  },
  sudokuLast: {
    name: 'Autocomplétion',
    effect: () => 'Le dernier trou d’une ligne, colonne ou région se remplit seul',
    tip: 'Quand il ne reste qu’un trou dans une ligne, une colonne ou une région, il se comble tout seul.',
  },
  sudokuGrids: {
    name: 'Grilles plus grandes',
    effect: levels('6 × 6, pour toi et tes agents', '9 × 9, pour toi et tes agents'),
    tip: (at) => `Choisis la taille ${at}. Les grandes rapportent bien plus.`,
  },
  sudokuEraser: {
    name: 'Gomme',
    effect: (_, next) =>
      next === 1
        ? 'Permet une erreur de plus par grille'
        : `Permet ${next} erreurs de plus par grille`,
    tip: 'Sinon, la troisième erreur met fin à la grille. Gommées, les erreurs ne comptent pas et ne coûtent rien.',
  },
  sudokuHouse: {
    name: 'Full',
    effect: () => 'Chaque ligne, colonne et région complète paie aussitôt',
    tip: 'Complètes-en plusieurs avec un seul chiffre. Ça rapporte bien plus qu’une par une.',
  },
  sudokuGrades: {
    name: 'Grilles plus dures',
    effect: levels(
      'Les grilles corsées rapportent plus',
      'Les grilles difficiles rapportent plus',
      'Les grilles diaboliques rapportent le plus',
    ),
    tip: (at) =>
      `Choisis ${at} la difficulté des grilles de 9 × 9. Il ne faut toujours jamais deviner.`,
  },
  sudokuHelper: {
    name: 'Copilote',
    effect: (_, next) => `Écrit des chiffres pour toi, ${every(next)}`,
    tip: 'Il travaille sur ta grille tant que cette page est ouverte, avec les techniques que tu as étudiées.',
  },
  sudokuDominoes: {
    name: 'Tab, tab, tab',
    effect: () => 'Les cases avec un seul choix se remplissent seules',
    tip: 'Un bon chiffre peut maintenant en déclencher toute une rangée.',
  },
  sudokuStamp: {
    name: 'Tout remplacer',
    effect: (_, next) => `Écrit un chiffre partout, ${repeats(next)} par grille`,
    tip: 'Choisis Tous, puis un chiffre. Toutes ses cases se remplissent d’un coup.',
    key: 'S',
  },
  sudokuNext: {
    name: 'while (true)',
    effect: () => 'Ton copilote commence la grille suivante',
    tip: 'Ton copilote va maintenant de grille en grille.',
  },
  studyLines: {
    name: 'Attention',
    effect: () => 'Les agents logiques paient ×2 et progressent au Sudoku',
  },
  studyPairs: {
    name: 'Réflexion',
    effect: () => 'Les agents logiques paient ×2 et progressent au Sudoku',
  },
  studyWings: {
    name: 'Recherche arborescente',
    effect: () => 'Les agents logiques paient ×2 et progressent au Sudoku',
  },
  studyPractice: { name: 'Clavier mécanique', effect: multiplies('pour les grilles à la main') },
  studyTempo: { name: 'Faible latence', effect: multiplies('de vitesse pour les copilotes') },
  studyOffices: {
    name: 'Sous-agents',
    effect: (now, next) => `${next - now} agents de plus dans chaque jeu`,
  },
  studyShifts: { name: 'Parallélisme', effect: multiplies('de vitesse pour tous les agents') },
  studyReviews: { name: 'Distillation', effect: multiplies('par paramètre') },
  pipesDesk: { name: 'Tuyaux', effect: () => 'Rapporte du débit' },
  pipesYield: { name: 'Tuyaux plus larges', effect: multiplies('de débit') },
  pipesCrew: { name: crewName, effect: crew },
  pipesPace: { name: paceName, effect: pace },
  pipesLogic: {
    name: 'Enseigner le routage',
    effect: levels(
      'Les agents partent des bords',
      'Les agents ne tournent que ce qui va dans un seul sens',
      'Les agents voient toute la grille d’un coup',
    ),
    tip: 'Tes agents gaspillent maintenant moins de tours.',
  },
  pipesTurn: {
    name: 'Full duplex',
    effect: () => 'Les pièces tournent aussi à gauche',
    tip: 'Clic droit ou appui long sur une pièce pour la tourner à gauche.',
    key: 'Q',
  },
  pipesSnug: {
    name: 'Plug and play',
    effect: () => 'Près de l’eau, ce qui ne va que dans un sens tourne tout seul',
    tip: 'Amène l’eau à une pièce. Si elle ne va que dans un sens, elle tourne toute seule, et la suivante peut-être aussi. Celle que tu viens de tourner a toujours le dernier mot.',
  },
  pipesWorks: {
    name: 'Réseaux plus grands',
    effect: levels(
      '7 × 9, pour toi et tes agents',
      '9 × 11, pour toi et tes agents',
      '11 × 15, pour toi et tes agents',
    ),
    tip: (at) => `Choisis la taille ${at}. Les grands réseaux rapportent bien plus.`,
  },
  pipesThrift: {
    name: 'Code golf',
    effect: () => 'Moins de tours que nécessaire paient jusqu’à ×2',
    tip: 'Les tours qu’un outil fait pour toi ne comptent pas. Économises-en autant que possible.',
  },
  pipesPressure: {
    name: 'Rafale',
    effect: () => 'L’eau qui déferle dans beaucoup de pièces paie aussitôt',
    tip: 'Prépare tout derrière une pièce, puis tourne-la en dernier.',
  },
  pipesPatch: {
    name: 'Rustines',
    effect: (_, next) =>
      next === 1 ? 'Une pièce peut rester à sec' : `${next} pièces peuvent rester à sec`,
    tip: 'Une grille est finie même s’il reste une pièce ou deux à sec.',
  },
  pipesRubber: {
    name: 'Adaptateur',
    effect: (_, next) => `Va partout, ${repeats(next)} par grille`,
    tip: 'Choisis Adaptateur, puis une pièce. Elle prend l’eau de tous les côtés.',
    key: 'R',
  },
  pipesHelper: {
    name: 'Copilote',
    effect: (_, next) => `Tourne des pièces pour toi, ${every(next)}`,
    tip: 'Il travaille sur ta grille tant que cette page est ouverte. Si une pièce va dans plusieurs sens, il marque parfois une pause, l’air de réfléchir.',
  },
  pipesNext: {
    name: 'while (true)',
    effect: () => 'Ton copilote commence la grille suivante',
    tip: 'Ton copilote va maintenant de grille en grille.',
  },
  main: {
    name: 'Pipeline',
    effect: (now, next) =>
      now === 0 ? 'Relie trois jeux pour que les agents s’entraident' : `${now} → ${next} jeux`,
    tip: 'Chaque agent en amont fait monter la paie des jeux qui suivent. Mets en dernier ce dont tu as le plus besoin.',
  },
  nonogramDesk: { name: 'Nonogramme', effect: () => 'Rapporte des pixels' },
  nonogramYield: { name: 'Meilleure résolution', effect: multiplies('de pixels') },
  nonogramCrew: { name: crewName, effect: crew },
  nonogramPace: { name: paceName, effect: pace },
  nonogramLogic: {
    name: 'Enseigner le dessin',
    effect: levels(
      'Les agents vont là où quelque chose a changé',
      'Les agents commencent là où les indices en disent le plus',
      'Les agents peignent deux cases à chaque trait',
    ),
    tip: smarter,
  },
  nonogramCrosses: {
    name: 'Croix',
    effect: () => 'Les lignes et colonnes finies barrent ce qui reste',
    tip: 'Quand une ligne ou une colonne a toute sa peinture, le reste se remplit de croix.',
  },
  nonogramSizes: {
    name: 'Images plus grandes',
    effect: levels(
      '8 × 8 pour toi et tes agents, avec de nouvelles séries à accrocher',
      '10 × 10 pour toi et tes agents, avec de nouvelles séries à accrocher',
      '15 × 15 pour toi et tes agents, avec une nouvelle série à accrocher',
    ),
    tip: (at) => `Choisis la taille ${at}. Les grandes images rapportent bien plus.`,
  },
  nonogramEraser: {
    name: 'Gomme',
    effect: (_, next) =>
      next === 1
        ? 'Permet une erreur de plus par image'
        : `Permet ${next} erreurs de plus par image`,
    tip: 'Sinon, la troisième erreur met fin à l’image. Gommées, les erreurs ne comptent pas et ne coûtent rien.',
  },
  nonogramLines: {
    name: 'Lignes de balayage',
    effect: () => 'Chaque ligne et colonne finie paie aussitôt',
    tip: 'Finis-en plusieurs avec une seule case. Ça rapporte bien plus qu’une par une.',
  },
  nonogramRunning: {
    name: 'Pot de peinture',
    effect: () => 'La peinture coule jusqu’où c’est certain',
    tip: 'Une case peint maintenant ce qui est certain dans sa ligne et sa colonne.',
  },
  nonogramStart: {
    name: 'Seed',
    effect: (_, next) =>
      next === 1 ? 'Une ligne est déjà peinte' : `${next} lignes sont déjà peintes`,
    tip: 'Chaque image commence avec quelques lignes ou colonnes déjà faites.',
  },
  nonogramRoller: {
    name: 'Rouleau',
    effect: (_, next) => `Peint toute une ligne, ${repeats(next)} par image`,
    tip: 'Choisis Rouleau, puis l’indice d’une ligne ou d’une colonne.',
    key: 'R',
  },
  nonogramHelper: {
    name: 'Copilote',
    effect: (_, next) => `Peint des cases pour toi, ${every(next)}`,
    tip: 'Il travaille sur ton image tant que cette page est ouverte, partout où les indices le permettent.',
  },
  nonogramNext: {
    name: 'while (true)',
    effect: () => 'Ton copilote commence l’image suivante',
    tip: 'Ton copilote va maintenant d’image en image.',
  },
  arrowsDesk: { name: 'Flèches', effect: () => 'Rapporte des signaux' },
  arrowsYield: { name: 'Signal amplifié', effect: multiplies('de signaux') },
  arrowsCrew: { name: crewName, effect: crew },
  arrowsPace: { name: paceName, effect: pace },
  arrowsLogic: {
    name: 'Enseigner la prévoyance',
    effect: levels(
      'Les agents regardent si la voie est libre',
      'Les agents suivent une chaîne une fois lancée',
      'Les agents dégagent d’abord la voie pour une longue chaîne',
    ),
    tip: smarter,
  },
  arrowsTrace: {
    name: 'Trace de pile',
    effect: () => 'Montre quelles flèches peuvent partir',
    tip: 'Les flèches en couleur ont la voie libre.',
  },
  arrowsSizes: {
    name: 'Grilles plus grandes',
    effect: levels(
      '7 × 8, pour toi et tes agents',
      '9 × 11, pour toi et tes agents',
      '12 × 15, pour toi et tes agents',
    ),
    tip: (at) => `Choisis la taille ${at}. Les grandes rapportent bien plus.`,
  },
  arrowsFlush: {
    name: 'Flush',
    effect: () => 'Dès qu’aucune flèche n’en bloque une autre, toutes partent',
    tip: 'Défais le dernier nœud, et le reste part tout seul.',
  },
  arrowsGrace: {
    name: 'Échec en douceur',
    effect: (_, next) =>
      `${next === 1 ? 'Un raté' : `${next} ratés`} par grille ne ${next === 1 ? 'casse' : 'cassent'} pas la chaîne`,
    tip: 'Tes premiers appuis sur des flèches bloquées laissent la chaîne intacte.',
  },
  arrowsChain: {
    name: 'Récursion terminale',
    effect: (now, next) => `Chaque maillon ajoute +${100 + 50 * now} % → +${100 + 50 * next} %`,
    tip: 'Les longues chaînes rapportent maintenant bien plus. Regarde loin avant d’en lancer une.',
  },
  arrowsBuffer: {
    name: 'Tampon',
    effect: (_, next) =>
      next === 1
        ? 'Une flèche libérée un coup plus tôt poursuit aussi la chaîne'
        : `Une flèche libérée ${next} coups plus tôt aussi`,
    tip: 'Un maillon raté peut encore se rattraper au coup suivant.',
  },
  arrowsForce: {
    name: 'Passage en force',
    effect: (_, next) => `Lance une flèche bloquée, ${repeats(next)} par grille`,
    tip: 'Choisis Forcer, puis n’importe quelle flèche. La chaîne ne casse jamais.',
    key: 'R',
  },
  arrowsHelper: {
    name: 'Copilote',
    effect: (_, next) => `Lance des flèches pour toi, ${every(next)}`,
    tip: 'Il travaille sur ta grille tant que cette page est ouverte, et suit tes chaînes.',
  },
  arrowsNext: {
    name: 'while (true)',
    effect: () => 'Ton copilote commence la grille suivante',
    tip: 'Ton copilote va maintenant de grille en grille.',
  },
  hooks: {
    name: 'Hooks',
    effect: (now, next) =>
      now === 0 ? 'Ta propre règle : si ceci arrive, fais cela' : `${now} → ${next} hooks`,
    tip: 'Écris-les sur cette page. Ils marchent dans tous les jeux, même en ton absence.',
  },
  hookEffects: {
    name: 'Usage d’outils',
    effect: levels(
      'Les hooks peuvent faire faire des heures sup aux agents',
      'Les hooks peuvent lancer un turbo',
      'Les hooks peuvent faire des achats',
      'Les hooks peuvent rafraîchir ton contexte',
      'Les hooks peuvent entraîner une nouvelle version',
    ),
    tip: 'Tes hooks savent faire une chose de plus. S’il en déclenche un autre, cet autre est plus fort.',
  },
  hookEvents: {
    name: 'Écouteur d’événements',
    effect: levels(
      'Les hooks remarquent les victoires des agents',
      'Les hooks remarquent cinq victoires d’affilée',
      'Les hooks remarquent un turbo',
      'Les hooks remarquent les achats',
      'Les hooks remarquent ton retour',
      'Les hooks remarquent une nouvelle version',
    ),
    tip: 'Tes hooks peuvent guetter une chose de plus. Les plus rares sont bien plus fortes.',
  },
  hookGain: { name: 'Amplificateur', effect: multiplies('pour chaque hook') },
  hookRelay: {
    name: 'Répéteur',
    effect: (now, next) =>
      `+${times(now * 100)} % → +${times(next * 100)} % pour chaque hook précédent`,
  },
  mainStrength: {
    name: 'Haut débit',
    effect: (now, next) =>
      `+${times(now * 100)} % → +${times(next * 100)} % pour chaque agent en amont`,
  },
  passwordDesk: { name: 'Mot de passe', effect: () => 'Rapporte ce que font ses jeux' },
  passwordNotes: {
    name: 'Notes',
    effect: () => 'Barrent l’impossible et comptent le reste',
    tip: 'Choisis une case, et les jeux qui ne peuvent pas y être sont barrés. Si tu insistes, personne ne t’en empêche.',
  },
  passwordFill: {
    name: 'Remplissage auto',
    effect: () => 'Place un code qui peut encore être le bon',
    tip: (at) =>
      `En panne d’idées ? Le bouton ${at} remplit les cases vides avec des jeux encore possibles. Ce que tu as choisi reste, tant que ça se tient.`,
    key: 'F',
  },
  passwordSizes: {
    name: 'Mots de passe plus sûrs',
    effect: levels(
      '3 cases, 6 jeux au choix',
      '4 cases, 6 jeux au choix',
      '4 cases, 8 jeux au choix',
      '5 cases, 8 jeux au choix',
    ),
    tip: 'Plus dur à deviner, mais il y a plus derrière. Si tu as déjà essayé quelque chose sur cette serrure, c’est la suivante qui sera plus sûre.',
  },
  passwordSticky: {
    name: 'Pense-bête',
    effect: () => 'Un jeu de chaque mot de passe y est noté',
    tip: 'Il était sous le clavier, évidemment. La case au pense-bête est juste, alors laisse-la tranquille.',
  },
  passwordHelper: {
    name: 'Décodeur',
    effect: () => 'Ouvre les serrures tout seul',
    tip: 'Il continue où que tu sois. Ouvre une serrure avant qu’il n’essaie quoi que ce soit, et il y a quatre fois plus derrière.',
  },
  reversiDesk: { name: 'Reversi', effect: () => 'Rapporte ce que faisait la dernière version' },
  reversiHint: {
    name: 'Deuxième avis',
    effect: () => 'Montre où jouerait cette version',
    tip: 'L’anneau en pointillé, c’est son conseil. Elle est toujours sûre d’elle, et a parfois raison.',
  },
  reversiUndo: {
    name: 'Annuler',
    effect: levels('Reprends un coup par plateau', 'Reprends 3 coups par plateau'),
    tip: (at) =>
      `Le bouton ${at} reprend ton dernier coup, et la réponse avec. En face, on fait comme si de rien n’était.`,
    key: 'U',
  },
  reversiBoard: {
    name: 'Grand plateau',
    effect: () => '8 × 8, avec plus de pions à gagner',
    tip: 'Les plateaux font désormais 8 × 8, sauf celui que tu as commencé. Plus de place pour gagner, et pour regretter.',
  },
  reversiCorner: {
    name: 'Handicap',
    effect: () => 'Un coin est à toi dès le départ',
    tip: 'Personne ne peut retourner un coin. La dernière version parle de triche. Toi, d’expérience.',
  },
  reversiHelper: {
    name: 'Jeu automatique',
    effect: () => 'Cette version joue toute seule',
    tip: 'Elle enchaîne les plateaux où que tu sois. Joue un coup toi-même, et elle ne s’en mêle plus pendant une minute.',
  },
  lifeDesk: { name: 'Vie', effect: () => 'Les survivantes aident tes agents' },
  lifeSight: {
    name: 'Aperçu',
    effect: levels(
      'Montre tes cellules une étape plus tard',
      'Montre tes cellules 4 étapes plus tard',
    ),
    tip: 'Les points montrent qui sera encore en vie. Ensuite, c’est de nouveau le destin qui décide.',
  },
  lifeMemory: {
    name: 'Banque de graines',
    effect: () => 'Retrouve d’où est partie l’équipe actuelle',
    tip: (at) =>
      `Le bouton ${at} remet l’équipe actuelle à son point de départ. Déplace une cellule, et tout le mérite te revient.`,
    key: 'L',
  },
  lifePace: {
    name: 'Accéléré',
    effect: levels('Tes essais vont 3 fois plus vite', 'Tes essais vont 10 fois plus vite'),
    tip: 'Ça ne vaut que pour tes propres essais. Le jardinier a tout son temps.',
  },
  lifeHelper: {
    name: 'Jardinier',
    effect: () => 'Essaie sans cesse des cellules tout seul',
    tip: 'Il prend l’équipe actuelle, déplace ou ajoute une ou deux cellules, et croise les doigts. Où que tu sois, il les garde croisés.',
  },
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
  notASave: 'ce texte n’est pas une sauvegarde',
  damaged: 'la sauvegarde est abîmée',
  tooOld: 'la sauvegarde est trop ancienne pour cette version du jeu',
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
  about: ['Des petits casse-têtes pendant que l’IA réfléchit.', 'Ou laisse faire tes agents.'],
  records: 'Journal',
  pages: 'Pages',
  loading: 'Réflexion…',
  notSaving:
    'Cette fenêtre du navigateur n’autorise pas la sauvegarde. Ta progression sera perdue à la fermeture.',
  elsewhere: {
    heading: 'Déjà ouvert dans un autre onglet',
    body: 'Un seul onglet peut jouer à la fois, pour que ta progression reste cohérente.',
    action: 'Jouer ici',
  },
  unreadable: {
    heading: 'Impossible d’ouvrir ta sauvegarde',
    body: (problem) =>
      `Il semble que ${problems[problem]}. Rien n’a été modifié. Copie la sauvegarde si tu veux la garder, car une nouvelle partie la remplacera.`,
    copy: 'Copier la sauvegarde',
    startOver: 'Commencer une nouvelle partie',
  },
  crashed: {
    heading: 'Le jeu s’est arrêté',
    body: 'Ta progression est sauvegardée jusqu’au dernier coup. Recharge pour continuer.',
    action: 'Recharger',
  },
  missing: {
    heading: 'Cette page n’est pas arrivée',
    body: 'Ta progression est sauvegardée. Vérifie ta connexion, puis recharge.',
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
    tools: 'Outils',
    numbers: 'Améliorations',
    owned: 'En service',
    more: (tools) => `En montrer ${tools} de plus`,
    again: 'Restaurer',
    free: 'Gratuit',
    upgrades,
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
        'Creuse toutes les cases qui ne cachent pas de mine.',
        'Un chiffre compte les mines autour de lui.',
        'Marque les mines que tu trouves. Il ne faut jamais deviner.',
      ],
      mouse: [
        ['Clic', 'creuser'],
        ['Clic droit', 'marquer'],
      ],
      keys: [
        ['←↑↓→', 'se déplacer'],
        ['Entrée', 'creuser'],
        ['F', 'marquer'],
        ['N', 'nouvelle grille'],
      ],
      touch: [
        ['Toucher', 'creuser'],
        ['Maintenir', 'marquer'],
      ],
    },
    merge: {
      cards: [
        'Fais glisser toutes les tuiles d’un coup.',
        'Deux tuiles égales n’en font plus qu’une.',
        'Chaque fusion rapporte du silicium. Les hautes tuiles bien plus.',
      ],
      mouse: [],
      keys: [
        ['←↑↓→', 'glisser'],
        ['N', 'nouvelle grille'],
      ],
      touch: [['Balayer', 'glisser']],
    },
    tower: {
      cards: [
        'Amène toute la tour au piquet marqué.',
        'Un disque à la fois, jamais sur un plus petit.',
        'Moins de coups, meilleure paie.',
      ],
      mouse: [['Clic', 'soulever, puis déposer']],
      keys: [
        ['1 2 3', 'soulever ou déposer à ce piquet'],
        ['N', 'nouvelle tour'],
      ],
      touch: [['Toucher', 'soulever, puis déposer']],
    },
    snake: {
      cards: [
        'Va vers la nourriture. Tu pars à ton premier virage.',
        'Chaque bouchée t’allonge, et la suivante rapporte plus.',
        'Les murs et ta propre queue finissent la partie. Ce que tu as gagné est à toi.',
      ],
      mouse: [],
      keys: [
        ['←↑↓→', 'diriger'],
        ['Espace', 'pause'],
        ['N', 'nouvelle partie'],
      ],
      touch: [
        ['Balayer', 'diriger'],
        ['Toucher', 'pause'],
      ],
    },
    sudoku: {
      cards: [
        'Chaque ligne et chaque colonne contient chaque chiffre une fois.',
        'Chaque région aussi.',
        'Trois mauvais chiffres, et c’est fini. Il ne faut jamais deviner.',
      ],
      mouse: [['Clic', 'choisir une case']],
      keys: [
        ['←↑↓→', 'se déplacer'],
        ['1 – 9', 'écrire'],
        ['N', 'nouvelle grille'],
      ],
      touch: [['Toucher', 'choisir une case, puis un chiffre']],
    },
    pipes: {
      cards: [
        'Tourne les pièces jusqu’à ce que l’eau les atteigne toutes.',
        'Aucun tuyau ne sort de la grille : les bords sont un bon début.',
        'Moins de tours, meilleure paie.',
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
        'Les nombres sont les blocs peints de chaque ligne et colonne, dans l’ordre.',
        'Entre deux blocs, il y a au moins un vide.',
        'Trois cases fausses, et c’est fini. Il ne faut jamais deviner.',
      ],
      mouse: [
        ['Clic', 'peindre'],
        ['Clic droit', 'barrer'],
      ],
      keys: [
        ['←↑↓→', 'se déplacer'],
        ['Entrée', 'peindre'],
        ['X', 'barrer'],
        ['N', 'nouvelle image'],
      ],
      touch: [
        ['Toucher', 'peindre'],
        ['Maintenir', 'barrer'],
      ],
    },
    arrows: {
      cards: [
        'Fais partir toutes les flèches de la grille.',
        'Une flèche ne part que si rien ne la gêne.',
        'Continue avec celle que tu viens de libérer. Chaque maillon de la chaîne rapporte plus.',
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
        'Le mot de passe est un ordre de jeux, aucun en double. Devine-le, et leurs agents abattent d’un coup une montagne de travail.',
        'Choisis un jeu pour chaque case, puis essaie. Chacun doit alors gagner une fois. Partout, un agent s’en occupe, mais tu peux ouvrir une grille et gagner avant lui.',
        'La serrure te dit alors combien sont à la bonne place, et combien vont ailleurs. Lesquels ? Là-dessus, elle reste fermée.',
      ],
      mouse: [
        ['Clic', 'choisir une case, puis un jeu'],
        ['Glisser', 'déplacer un jeu'],
        ['Clic sur une grille', 'l’ouvrir et la gagner toi-même'],
      ],
      keys: [
        ['1–8', 'placer un jeu'],
        ['←→', 'choisir une case'],
        ['Entrée', 'essayer'],
      ],
      touch: [
        ['Toucher', 'choisir une case, puis un jeu'],
        ['Toucher une grille', 'l’ouvrir et la gagner toi-même'],
      ],
    },
    reversi: {
      cards: [
        'Pose un pion là où une rangée adverse se retrouve entre lui et un autre des tiens.',
        'Tous ceux du milieu se retournent et sont à toi. En diagonale aussi.',
        'À la fin, chacun de tes pions vaut une seconde du travail de la dernière version. Si tu gagnes, ils sont tous à toi.',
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
        'Place quelques cellules. Chacune a la couleur d’un jeu.',
        'Avec deux ou trois voisines, une cellule survit. Avec moins, elle meurt d’ennui ; avec plus, elle étouffe. Avec trois tout juste, une case vide prend vie.',
        'Celles qui vivent encore après 100 étapes vont travailler et aident les agents de leur jeu.',
      ],
      mouse: [['Clic', 'placer ou enlever une cellule']],
      keys: [
        ['←↑↓→', 'se déplacer'],
        ['1–8', 'choisir une couleur'],
        ['Entrée', 'placer une cellule'],
        ['S', 'laisser vivre, ou arrêter'],
      ],
      touch: [['Toucher', 'placer ou enlever une cellule']],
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
      about: `Victoires d’affilée. Chacune ajoute 5 % à tes grilles. ${(risky && halves[risky]) ?? 'Ici, rien ne peut l’abîmer. Profites-en.'}`,
    }),
    focus: (seconds) => ({
      label: `Contexte frais ${duration(seconds)}`,
      about: 'Le repos t’a fait du bien. Tes grilles paient ×4 pendant ce temps.',
    }),
    eraser: (erasers) => ({
      label: erasers === 1 ? '1 gomme' : `${erasers} gommes`,
      about: 'Sur cette grille, ce nombre d’erreurs ne compte pas.',
    }),
    fuse: (fuses) => ({
      label: fuses === 1 ? '1 fusible' : `${fuses} fusibles`,
      about: 'Une mine touchée sur cette grille se change en drapeau.',
    }),
    combo: (by) => ({
      label: `Combo ×${times(by)}`,
      about:
        'Les coups qui fusionnent le font monter, jusqu’à ×3. Un coup sans fusion le divise par deux.',
    }),
    rescue: (rescues) => ({
      label: rescues === 1 ? '1 nettoyage' : `${rescues} nettoyages`,
      about: 'Si cette grille se bloque, ses petites tuiles disparaissent et tu continues.',
    }),
    stars: (highest) => ({
      label: `Étoiles jusqu’à ${highest}`,
      about:
        'Les étoiles fusionnent jusqu’à ce nombre. Au-delà, elles ne font pas le poids, et entre elles, c’est la guerre.',
    }),
    flawless: (by) => ({
      label: `Sans faute ×${times(by)}`,
      about: 'Les tours parfaites d’affilée paient plus, jusqu’à ×3. Un coup de trop remet à zéro.',
    }),
    twist: (name, about) => ({ label: `Bug : ${name}`, about }),
    easel: {
      label: 'Un souvenir',
      about: 'Finis cette image, et tu t’en souviendras pour toujours.',
    },
    patches: (tiles) => ({
      label: tiles === 1 ? '1 rustine' : `${tiles} rustines`,
      about: 'Ce nombre de pièces peut rester à sec sur chaque grille.',
    }),
    grace: (taps) => ({
      label: taps === 1 ? '1 raté permis' : `${taps} ratés permis`,
      about: 'Ce nombre d’appuis sur des flèches bloquées ne casse pas la chaîne sur cette grille.',
    }),
    solved: (boards) => ({
      label: boards === 1 ? '1 résolue' : `${count(boards)} résolues`,
      about: 'Les grilles que tu as finies à la main, toutes versions confondues.',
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
      about: 'Ton serpent s’arrête juste avant un crash, ce nombre de fois dans cette partie.',
    }),
    skins: (skins) => ({
      label: skins === 1 ? '1 reprise' : `${skins} reprises`,
      about: 'Un crash coûte la moitié de la queue au lieu de la partie.',
    }),
  },
  away: {
    heading: 'Pendant ton absence',
    about: (seconds, worked) =>
      worked < seconds
        ? `Ton absence a duré ${duration(seconds)}. Tes agents en ont travaillé ${duration(worked)}.`
        : `Ton absence a duré ${duration(seconds)}, et tes agents ont travaillé tout du long.`,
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
    playing: (left) =>
      left === 1
        ? 'Encore 1 mine à marquer'
        : left >= 0
          ? `Encore ${left} mines à marquer`
          : 'Trop de drapeaux',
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
    snake: { name: 'Erreur de signe', about: 'À chaque bouchée, la queue devient la tête.' },
    sudoku: {
      name: 'Nouvelles exigences',
      about: 'Les deux diagonales aussi contiennent chaque chiffre une fois.',
    },
    pipes: { name: 'Loopback', about: 'Les tuyaux sortent à gauche et reviennent par la droite.' },
    nonogram: {
      name: 'Données manquantes',
      about: 'Certaines lignes et colonnes ne donnent pas leur indice.',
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
