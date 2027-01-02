import type { SaveProblem } from '../../engine/protocol'
import type { MenuWords } from '../en/menu'
import { problems } from '.'

const cursor = {
  name: 'Cursor',
  of: { block: 'Block', bar: 'Strich', underscore: 'Unterstrich' },
}

const hosts = {
  whale: 'Wal',
  claudia: 'Claudia',
  gipity: 'Gipity',
  twin: 'Zwilling',
  wen: 'Fräulein Wen',
  moon: 'Mond',
  axe: 'Axt',
  fennec: 'Fennek',
  ernestine: 'Ernestine',
  sprout: 'Spross',
  conch: 'Muschel',
  gale: 'Brise',
  bunny: 'Häschen',
  woolly: 'Wolli',
  noodle: 'Nudel',
  callie: 'Kalliope',
}
const talk = { name: 'Redet', of: { chatty: 'Oft', usual: 'Manchmal', quiet: 'Selten' } }

const words: MenuWords = {
  theme: 'Design',
  themes: {
    book: 'Ausdruck',
    terminal: 'Terminal',
    crt: 'CRT',
    editor: 'Editor',
    research: 'Paper',
    garden: 'Garten',
    toybox: 'Spielkiste',
    film: 'Film',
    stream: 'Livestream',
    novel: 'Visual Novel',
    random: 'Zufall',
  },
  look: 'Farben',
  looks: {
    book: {
      palettes: { light: 'Papier', dark: 'Bildschirm' },
      options: {
        paper: { name: 'Muster', of: { blank: 'Blanko', dotted: 'Punkte', squared: 'Karos' } },
        holes: { name: 'Löcher an den Rändern' },
      },
    },
    terminal: {
      palettes: { light: 'Hell', dark: 'Dunkel' },
      options: {
        transparency: { name: 'Transparenz' },
        background: {
          name: 'Hintergrund',
          of: { moving: 'Bewegt', still: 'Still', none: 'Keiner' },
        },
        cursor,
      },
    },
    crt: {
      palettes: { green: 'Grün', amber: 'Bernstein' },
      options: {
        scanlines: { name: 'Bildzeilen' },
        corners: { name: 'Dunkle Ecken' },
        glow: { name: 'Leuchten' },
        cursor,
      },
    },
    editor: {
      palettes: { light: 'Hell', dark: 'Dunkel' },
      options: {
        style: { name: 'Stil', of: { panels: 'Flächen', islands: 'Inseln' } },
        size: { name: 'Schriftgröße', of: { small: 'Klein', medium: 'Mittel', large: 'Groß' } },
        numbers: { name: 'Zeilennummern' },
        cursor,
      },
      panes: {
        explorer: 'Explorer',
        project: 'Projekt',
        shop: 'Erweiterungen',
        plugins: 'Plugins',
        controls: 'Steuerung',
        agents: 'Agenten',
        notes: 'Notizen',
        terminal: 'Terminal',
        training: 'Training',
        skills: 'Skills',
        memory: 'Gedächtnis',
        handover: 'Übergabe',
      },
    },
    research: {
      palettes: { light: 'Hell', dark: 'Dunkel' },
      options: {
        map: {
          name: 'Farbskala',
          of: { viridis: 'Viridis', magma: 'Magma', cividis: 'Cividis', blues: 'Blautöne' },
        },
        curve: { name: 'Einnahmenkurve' },
        lines: { name: 'Zeilennummern' },
      },
      panes: {
        figure: 'Abbildung',
        table: 'Tabelle',
        lead: ': ',
        controls: 'Steuerung',
        shop: 'Werkzeuge und Upgrades.',
        income: 'Einnahmen der letzten Minute.',
        time: 'Zeit (s)',
        keywords: 'Stichwörter: ',
        comma: ', ',
        verdicts: [
          'Wird begutachtet.',
          'Reviewer 1: annehmen.',
          'Reviewer 2: klar ablehnen.',
          'Erwiderung abgeschickt.',
          'Reviewer 2: eher ablehnen.',
          'Reviewer 2: Ich bin immer noch dagegen, aber gut.',
          'Als Poster angenommen.',
        ],
        equal: '* Du und deine Agenten haben zu gleichen Teilen beigetragen.',
      },
    },
    garden: {
      palettes: { light: 'Tag', dark: 'Nacht' },
      options: {
        season: {
          name: 'Jahreszeit',
          of: { spring: 'Frühling', summer: 'Sommer', autumn: 'Herbst', winter: 'Winter' },
        },
        breeze: { name: 'Eine leichte Brise' },
        words: { name: 'Einfache Worte' },
      },
    },
    toybox: {
      palettes: { light: 'Tageslicht', dark: 'Lampenlicht' },
      options: {
        felt: { name: 'Filz', of: { green: 'Grün', blue: 'Blau', red: 'Rot', grey: 'Grau' } },
        wood: { name: 'Tisch', of: { oak: 'Eiche', walnut: 'Nussbaum', white: 'Weiß' } },
        words: { name: 'Einfache Worte' },
      },
    },
    film: {
      palettes: { light: 'Leuchttisch', dark: 'Dunkelkammer' },
      options: {
        style: { name: 'Film', of: { vivid: 'Kräftige Farben', mono: 'Schwarz-Weiß' } },
        leaks: { name: 'Lichteinfall' },
        words: { name: 'Einfache Worte' },
      },
    },
    stream: {
      palettes: { light: 'Tag', dark: 'Nacht' },
      options: {
        host: { name: 'Gastgeberin', of: hosts },
        talk,
        ticker: { name: 'Laufband' },
      },
    },
    novel: {
      palettes: { light: 'Tag', dark: 'Nacht' },
      options: {
        host: { name: 'Figur', of: hosts },
        talk,
        paper: { name: 'Papier', of: { solid: 'Deckend', sheer: 'Durchscheinend' } },
      },
    },
  },
  numbers: 'Große Zahlen',
  notations: {
    short: 'Kurz',
    names: 'Namen',
    scientific: 'Wissenschaftlich',
    engineering: 'Technisch',
    letters: 'Buchstaben',
  },
  tabs: { look: 'Aussehen', sound: 'Ton', keys: 'Tasten', save: 'Spielstand', about: 'Über' },
  bindings: {
    standard: 'Standard',
    custom: 'Eigene Belegung',
    undo: 'Änderung zurücknehmen',
    note: 'Wähle eine Taste und drücke die neue. Eine Vorlage ersetzt die gesamte Belegung.',
    vim: 'Mit Vim geht es per H J K L nach links, unten, oben und rechts. Die Pfeiltasten funktionieren weiterhin.',
    anywhere: 'Überall',
    help: 'Spielregeln',
    previous: 'Vorige Seite',
    next: 'Nächste Seite',
    sound: 'Ton an oder aus',
    movement: 'Bewegung',
    main: 'Haupttasten',
    extra: 'Zusatz',
    left: 'Links',
    down: 'Unten',
    up: 'Oben',
    right: 'Rechts',
    press: 'Drücke eine Taste. Esc bricht ab.',
    blocked: 'Nimm einen Buchstaben, eine Zahl, ein Zeichen oder eine Pfeiltaste.',
    used: 'Taste belegt',
    other: 'anderes Tastenkürzel',
    swap: 'Tasten tauschen',
    clear: 'Belegung löschen',
    reset: 'Taste zurücksetzen',
    cancel: 'Abbrechen',
    empty: 'Nicht belegt',
  },
  sound: 'Ton',
  music: 'Musik',
  effects: 'Effekte',
  silent: 'Der Stummmodus schaltet auch das Spiel stumm.',
  background: 'Musik im Hintergrund',
  backgroundNote: 'Sie spielt weiter, während du in einem anderen Tab bist',
  story:
    'Für alle, die auf eine Antwort warten: Löse ein paar Rätsel, während deine KI noch nachdenkt. Oder lass die Agenten ran.',
  privacy:
    'Keine Werbung, kein Tracking. Du spielst ohne Konto. Dein Browser speichert den Spielstand lokal.',
  source: 'Kostenlos und quelloffen, unter der MIT-Lizenz.',
  code: 'Quellcode',
  version: (number) => `Version ${number}`,
  commit: (short) => `Der Quellcode dieser Version, ${short}`,
  news: {
    heading: 'Neuigkeiten',
    all: 'Neuigkeiten ansehen',
    next: 'Weiter',
    done: 'Los geht’s',
    tryIt: 'Ausprobieren',
    back: 'Zurückwechseln',
    page: (at, all) => `${at} von ${all}`,
  },
  report: {
    tabs: { problem: 'Ein Problem', idea: 'Eine Idee', words: 'Bessere Worte' },
    problem:
      'GitHub öffnet einen Entwurf mit den Angaben unten. Zum Abschicken brauchst du ein Konto. Danach können alle deinen Bericht lesen.',
    include: 'Meinen Spielstand mitsenden',
    unavailable: 'Der Spielstand ließ sich nicht lesen. Du kannst den Fehler auch ohne ihn melden.',
    long: 'Dein Spielstand passt nicht in den Link. Kopiere ihn hier und füge ihn ins Formular ein.',
    idea: 'Was würde das Spiel noch besser machen? Seite und Version stehen schon im Formular. Um deine Idee auf GitHub zu veröffentlichen, brauchst du ein Konto.',
    words:
      'Klingt etwas seltsam oder ist es falsch? Die Angaben unten stehen schon im Formular. Um deinen Vorschlag auf GitHub zu veröffentlichen, brauchst du ein Konto.',
    suggest: 'Klingt etwas schief?',
    language: 'Sprache',
    where: 'Seite',
    version: 'Version',
    setup: 'Umgebung',
    go: 'Zu GitHub',
  },
  save: {
    heading: 'Dein Spielstand',
    about: 'Das Spiel speichert sich nach jedem Zug in diesem Browser.',
    copy: 'Spielstand kopieren',
    review: 'Spielstand prüfen',
    paste: 'Hier einen Spielstand einfügen',
    load: 'Mein Spiel damit ersetzen',
    refused: (problem: SaveProblem) => `Es wurde nichts ersetzt. ${problems[problem]}.`,
    startOver: 'Von vorn beginnen …',
    confirm: 'Alles löschen und von vorn beginnen',
    file: {
      why: 'Beim Löschen der Browserdaten kann dein Spielstand verloren gehen. Leg eine Kopie in einer Datei an.',
      create: 'Kopie in einer Datei führen',
      choose: 'Vorhandene Datei nehmen',
      kept: (file, at) => `Alle 30 Sekunden nach ${file} kopiert, zuletzt um ${at}.`,
      linked: (file) => `Verbunden. ${file} bekommt alle 30 Sekunden eine neue Kopie.`,
      stop: 'Nicht mehr kopieren',
      asleep: (file) => `Der Browser möchte, dass du ${file} noch einmal erlaubst.`,
      allow: 'Erlauben',
      differs: (file) => `In ${file} steckt ein anderes Spiel. Kopiert wird erst, wenn du wählst.`,
      compare: 'Wählen',
      lost: (file) =>
        `${file} fehlt oder lässt sich nicht beschreiben. Wähle eine Datei für weitere Sicherungen.`,
      refused: (problem) =>
        `Diese Datei wurde nicht genommen. ${problem === 'unusable' ? 'Der Browser kann sie nicht beschreiben' : problems[problem]}.`,
      download: 'Kopie herunterladen',
      open: 'Kopie öffnen …',
      suggest: 'Nur dieser Browser hat dein Spiel. Eine Kopie in einer Datei führen?',
      later: 'Jetzt nicht',
      manual:
        'Dieser Browser kann die Datei nicht automatisch aktualisieren. Lade für den neuesten Spielstand eine frische Kopie herunter.',
      restoreHere:
        'Öffne eine Kopie, vergleiche beide Spielstände und wähle aus, mit welchem du weiterspielen möchtest.',
      restoreLater:
        'Öffne die Datei unter Menü → Spielstand. Dann kannst du beide Spielstände vergleichen und einen auswählen.',
      last: (at) => `Kopie angefordert am ${at}. Schau in den Downloads deines Browsers nach.`,
    },
    versus: {
      imported: 'Spielstand zum Importieren',
      replace:
        'Vergleiche die beiden Spielstände. Beim Import wird der Spielstand in diesem Browser ersetzt.',
      heading: 'Welches Spiel geht weiter?',
      about: (file) =>
        `In diesem Browser und in ${file} stecken verschiedene Spiele. Das andere wird ersetzt.`,
      here: 'In diesem Browser',
      there: 'In der Datei',
      parameters: 'Parameter',
      version: 'Version',
      generation: 'Generation',
      open: 'Spielzeit',
      at: 'Zuletzt gespielt',
      keep: 'Damit weiterspielen',
    },
  },
}

export default words
