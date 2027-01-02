import type { SaveProblem } from '../../engine/protocol'
import type { MenuWords } from '../en/menu'
import { problems } from '.'
import { spaced } from './spaces'

const cursor = {
  name: 'Curseur',
  of: { block: 'Bloc', bar: 'Barre', underscore: 'Souligné' },
}

const hosts = {
  whale: 'Baleine',
  claudia: 'Claudia',
  gipity: 'Gipity',
  twin: 'Jumelle',
  wen: 'Mlle Wen',
  moon: 'Lune',
  axe: 'Hache',
  fennec: 'Fennec',
  ernestine: 'Ernestine',
  sprout: 'Pousse',
  conch: 'Conque',
  gale: 'Brise',
  bunny: 'Lapine',
  woolly: 'Laineuse',
  noodle: 'Nouille',
  callie: 'Calliope',
}
const talk = { name: 'Parle', of: { chatty: 'Souvent', usual: 'Parfois', quiet: 'Rarement' } }

const words: MenuWords = {
  theme: 'Thème',
  themes: {
    book: 'Listing',
    terminal: 'Terminal',
    crt: 'CRT',
    editor: 'Éditeur',
    research: 'Article',
    garden: 'Jardin',
    toybox: 'Jouets',
    film: 'Pellicule',
    stream: 'Direct',
    novel: 'Roman visuel',
    random: 'Au hasard',
  },
  look: 'Couleurs',
  looks: {
    book: {
      palettes: { light: 'Papier', dark: 'Écran' },
      options: {
        paper: { name: 'Motif', of: { blank: 'Uni', dotted: 'Points', squared: 'Carreaux' } },
        holes: { name: 'Trous sur les bords' },
      },
    },
    terminal: {
      palettes: { light: 'Clair', dark: 'Sombre' },
      options: {
        transparency: { name: 'Transparence' },
        background: { name: 'Fond', of: { moving: 'Animé', still: 'Fixe', none: 'Aucun' } },
        cursor,
      },
    },
    crt: {
      palettes: { green: 'Vert', amber: 'Ambre' },
      options: {
        scanlines: { name: 'Lignes de balayage' },
        corners: { name: 'Coins sombres' },
        glow: { name: 'Halo' },
        cursor,
      },
    },
    editor: {
      palettes: { light: 'Clair', dark: 'Sombre' },
      options: {
        style: { name: 'Style', of: { panels: 'Panneaux', islands: 'Îlots' } },
        size: {
          name: 'Taille du texte',
          of: { small: 'Petite', medium: 'Moyenne', large: 'Grande' },
        },
        numbers: { name: 'Numéros de ligne' },
        cursor,
      },
      panes: {
        explorer: 'Explorateur',
        project: 'Projet',
        shop: 'Extensions',
        plugins: 'Plugins',
        controls: 'Commandes',
        agents: 'Agents',
        notes: 'Notes',
        terminal: 'Terminal',
        training: 'Entraînement',
        skills: 'Compétences',
        memory: 'Mémoire',
        handover: 'Relais',
      },
    },
    research: {
      palettes: { light: 'Clair', dark: 'Sombre' },
      options: {
        map: {
          name: 'Palette',
          of: { viridis: 'Viridis', magma: 'Magma', cividis: 'Cividis', blues: 'Bleus' },
        },
        curve: { name: 'Courbe des revenus' },
        lines: { name: 'Numéros de ligne' },
      },
      panes: {
        figure: 'Figure',
        table: 'Tableau',
        lead: '. ',
        controls: 'Commandes',
        shop: 'Outils et améliorations.',
        income: 'Revenus de la dernière minute.',
        time: 'Temps (s)',
        keywords: 'Mots-clés : ',
        comma: ', ',
        verdicts: [
          'En cours d’évaluation.',
          'Relecteur 1 : accepter.',
          'Relecteur 2 : refus catégorique.',
          'Réponse envoyée.',
          'Relecteur 2 : refus, sans conviction.',
          'Relecteur 2 : toujours pas d’accord, mais soit.',
          'Accepté comme poster.',
        ],
        equal: '* Contribution égale : toi et tes agents.',
      },
    },
    garden: {
      palettes: { light: 'Jour', dark: 'Nuit' },
      options: {
        season: {
          name: 'Saison',
          of: { spring: 'Printemps', summer: 'Été', autumn: 'Automne', winter: 'Hiver' },
        },
        breeze: { name: 'Une légère brise' },
        words: { name: 'Mots simples' },
      },
    },
    toybox: {
      palettes: { light: 'Lumière du jour', dark: 'Lampe' },
      options: {
        felt: { name: 'Feutre', of: { green: 'Vert', blue: 'Bleu', red: 'Rouge', grey: 'Gris' } },
        wood: { name: 'Table', of: { oak: 'Chêne', walnut: 'Noyer', white: 'Blanche' } },
        words: { name: 'Mots simples' },
      },
    },
    film: {
      palettes: { light: 'Table lumineuse', dark: 'Chambre noire' },
      options: {
        style: { name: 'Pellicule', of: { vivid: 'Couleurs vives', mono: 'Noir et blanc' } },
        leaks: { name: 'Fuites de lumière' },
        words: { name: 'Mots simples' },
      },
    },
    stream: {
      palettes: { light: 'Jour', dark: 'Nuit' },
      options: {
        host: { name: 'Animatrice', of: hosts },
        talk,
        ticker: { name: 'Bandeau' },
      },
    },
    novel: {
      palettes: { light: 'Jour', dark: 'Nuit' },
      options: {
        host: { name: 'Personnage', of: hosts },
        talk,
        paper: { name: 'Papier', of: { solid: 'Opaque', sheer: 'Translucide' } },
      },
    },
  },
  numbers: 'Grands nombres',
  notations: {
    short: 'Courts',
    names: 'Noms',
    scientific: 'Scientifique',
    engineering: 'Ingénieur',
    letters: 'Lettres',
  },
  tabs: {
    look: 'Aspect',
    sound: 'Son',
    keys: 'Touches',
    save: 'Sauvegarde',
    about: 'À propos',
  },
  bindings: {
    standard: 'Par défaut',
    custom: 'Personnalisé',
    undo: 'Annuler la modification',
    note: 'Choisis une touche, puis appuie sur la nouvelle. Un préréglage remplace toutes les affectations.',
    vim: 'Avec Vim, H J K L déplacent le curseur vers la gauche, le bas, le haut et la droite. Les flèches restent actives.',
    anywhere: 'Partout',
    help: 'Comment jouer',
    previous: 'Page précédente',
    next: 'Page suivante',
    sound: 'Activer ou couper le son',
    movement: 'Déplacements',
    main: 'Principal',
    extra: 'Autre',
    left: 'Gauche',
    down: 'Bas',
    up: 'Haut',
    right: 'Droite',
    press: 'Appuie sur une touche. Échap pour annuler.',
    blocked: 'Utilise une lettre, un chiffre, un symbole ou une flèche.',
    used: 'Touche déjà utilisée',
    other: 'un autre raccourci',
    swap: 'Échanger les touches',
    clear: 'Retirer la touche',
    reset: 'Rétablir la touche',
    cancel: 'Annuler',
    empty: 'Non attribuée',
  },
  sound: 'Son',
  music: 'Musique',
  effects: 'Effets',
  silent: 'Le mode silencieux coupe aussi le son du jeu.',
  background: 'Musique en arrière-plan',
  backgroundNote: 'Elle continue quand tu es dans un autre onglet',
  story:
    'Pour qui attend une réponse : résous quelques casse-têtes pendant que ton IA réfléchit encore. Ou laisse faire les agents.',
  privacy:
    'Ni pub ni pistage. Pas besoin de compte pour jouer. Ton navigateur sauvegarde ta partie sur cet appareil.',
  source: 'Gratuit et open source, sous licence MIT.',
  code: 'Code source',
  version: (number) => `Version ${number}`,
  commit: (short) => `Le code source de cette version, ${short}`,
  news: {
    heading: 'Nouveautés',
    all: 'Voir les nouveautés',
    next: 'Suivant',
    done: 'C’est parti',
    tryIt: 'Essayer',
    back: 'Revenir en arrière',
    page: (at, all) => `${at} sur ${all}`,
  },
  report: {
    tabs: { problem: 'Un problème', idea: 'Une idée', words: 'Mieux dit' },
    problem:
      'Un brouillon va s’ouvrir sur GitHub avec les informations ci-dessous. Il te faut un compte pour le publier. Tout le monde pourra alors le lire.',
    include: 'Joindre ma sauvegarde',
    unavailable: 'Impossible de lire ta sauvegarde. Tu peux quand même signaler le problème.',
    long: 'Ta sauvegarde est trop longue pour le lien. Copie-la ici, puis colle-la dans le formulaire.',
    idea: 'Une idée pour améliorer le jeu ? La page et la version sont déjà indiquées dans le formulaire. Il te faut un compte GitHub pour publier ton idée.',
    words:
      'Une erreur ou une tournure bizarre ? Les informations ci-dessous figurent déjà dans le formulaire. Il te faut un compte GitHub pour publier ta suggestion.',
    suggest: 'Quelque chose sonne bizarre ?',
    language: 'Langue',
    where: 'Page',
    version: 'Version',
    setup: 'Configuration',
    go: 'Aller sur GitHub',
  },
  save: {
    heading: 'Ta sauvegarde',
    about: 'Le jeu se sauvegarde tout seul dans ce navigateur après chaque coup.',
    copy: 'Copier la sauvegarde',
    review: 'Vérifier la sauvegarde',
    paste: 'Colle une sauvegarde ici',
    load: 'Remplacer ma partie par celle-ci',
    refused: (problem: SaveProblem) => `Rien n’a été remplacé : ${problems[problem]}.`,
    startOver: 'Tout recommencer…',
    confirm: 'Tout effacer et recommencer',
    file: {
      why: 'Si tu effaces les données du navigateur, tu risques de perdre ta partie. Garde une copie dans un fichier.',
      create: 'Tenir une copie dans un fichier',
      choose: 'Utiliser un fichier existant',
      kept: (file, at) => `Copié dans ${file} toutes les 30 secondes, la dernière fois à ${at}.`,
      linked: (file) => `C’est lié. ${file} reçoit une nouvelle copie toutes les 30 secondes.`,
      stop: 'Arrêter de copier',
      asleep: (file) => `Le navigateur veut que tu autorises ${file} encore une fois.`,
      allow: 'Autoriser',
      differs: (file) =>
        `${file} contient une autre partie. Rien n’est copié tant que tu n’as pas choisi.`,
      compare: 'Choisir',
      lost: (file) =>
        `Le fichier ${file} est introuvable ou inaccessible en écriture. Choisis un fichier pour reprendre les sauvegardes.`,
      refused: (problem) =>
        `Ce fichier n’a pas été utilisé : ${problem === 'unusable' ? 'le navigateur ne peut pas y écrire' : problems[problem]}.`,
      download: 'Télécharger une copie',
      open: 'Ouvrir une copie…',
      suggest: 'Seul ce navigateur a ta partie. Tenir une copie dans un fichier ?',
      later: 'Pas maintenant',
      manual:
        'Ce navigateur ne peut pas mettre le fichier à jour tout seul. Télécharge une nouvelle copie pour garder tes derniers progrès.',
      restoreHere:
        'Ouvre une copie pour comparer les deux parties, puis choisis celle que tu veux garder.',
      restoreLater:
        'Pour reprendre une partie, ouvre le fichier dans Menu → Sauvegarde. Tu pourras comparer les deux parties avant de choisir.',
      last: (at) => `Copie demandée le ${at}. Vérifie les téléchargements de ton navigateur.`,
    },
    versus: {
      imported: 'Sauvegarde à importer',
      replace:
        'Compare les deux parties. Si tu importes cette sauvegarde, elle remplacera celle de ce navigateur.',
      heading: 'Quelle partie continue ?',
      about: (file) =>
        `Ce navigateur et ${file} contiennent des parties différentes. L’autre sera remplacée.`,
      here: 'Dans ce navigateur',
      there: 'Dans le fichier',
      parameters: 'Paramètres',
      version: 'Version',
      generation: 'Génération',
      open: 'Temps de jeu',
      at: 'Dernière fois',
      keep: 'Continuer avec celle-ci',
    },
  },
}

export default spaced(words)
