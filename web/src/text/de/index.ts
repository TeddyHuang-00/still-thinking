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
  mines: 'Verlierst du das Spiel, fliegt die Hälfte in die Luft.',
  sudoku: 'Ein verpatztes Gitter halbiert die Serie, ganz leise.',
  nonogram: 'Ein verpatztes Bild halbiert die Serie. Kunst ist grausam.',
}

const games: Record<Play, string> = {
  mines: 'Minesweeper',
  merge: '2048',
  tower: 'Hanoi',
  snake: 'Snake',
  sudoku: 'Sudoku',
  pipes: 'Rohre',
  nonogram: 'Nonogramm',
  arrows: 'Pfeile',
  password: 'Passwort',
  reversi: 'Reversi',
  life: 'Leben',
}

const places: Record<Play, string> = {
  mines: 'Steinbruch',
  merge: 'Raffinerie',
  tower: 'Chipfabrik',
  snake: 'Kraftwerk',
  sudoku: 'Bibliothek',
  pipes: 'Vermittlung',
  nonogram: 'Dunkelkammer',
  arrows: 'Leitstand',
  password: 'Archiv',
  reversi: 'Arena',
  life: 'Gewächshaus',
}

/** Why a save can't be opened. */
export const problems: Record<SaveProblem, string> = {
  unavailable:
    'Die Datei zum Aktualisieren des Spielstands fehlt. Prüfe die Verbindung und versuche es noch einmal',
  notASave: 'Dieser Text ist kein Spielstand',
  damaged: 'Der Spielstand ist beschädigt',
  tooOld: 'Der Spielstand ist zu alt für diese Version des Spiels',
  storage:
    'Der Browser konnte die Einstellungen für die Sicherung nicht ändern. Prüfe den freien Speicherplatz und versuch es noch mal',
  tooNew: 'Der Spielstand stammt aus einer neueren Version des Spiels',
}

const words: Text = {
  style: {
    names: {
      digits: 3,
      all: [
        ...['Tsd.', 'Mio.', 'Mrd.', 'Bio.', 'Brd.', 'Trio.', 'Trd.', 'Quad.', 'Qrd.', 'Quint.'],
        ...['Qnrd.', 'Sext.', 'Sxrd.', 'Sept.', 'Sprd.', 'Okt.', 'Okrd.', 'Non.', 'Nord.'],
        ...['Dez.', 'Dzrd.'],
      ].map((name) => `\u00a0${name}`),
    },
    units: ['\u00a0d', '\u00a0h', '\u00a0min', '\u00a0s'],
    gap: ' ',
    marks: ['.', ','],
  },
  title: 'Still Thinking',
  kind: 'Idle-Puzzlespiel',
  about: ['Deine KI grübelt noch?', 'Knack ein Rätsel. Dann sind deine Agenten dran.'],
  records: 'Logbuch',
  pages: 'Seiten',
  loading: 'Denkt nach …',
  notSaving:
    'Der Browser kann gerade nicht speichern. Lade vor dem Schließen im Menü eine Kopie herunter.',
  elsewhere: {
    heading: 'Schon in einem anderen Tab offen',
    body: 'Es kann immer nur ein Tab spielen, damit dein Fortschritt nicht durcheinanderkommt.',
    action: 'Hier spielen',
  },
  unreadable: {
    confirm: 'Diesen Spielstand ersetzen',
    heading: 'Dein Spielstand ließ sich nicht öffnen',
    body: (problem) =>
      `${problems[problem]}. Es wurde nichts verändert. Kopier den Spielstand, wenn du ihn behalten willst, denn ein neues Spiel ersetzt ihn.`,
    copy: 'Spielstand kopieren',
    startOver: 'Neues Spiel beginnen',
  },
  crashed: {
    heading: 'Das Spiel ist abgestürzt',
    body: 'Lade das Spiel neu, um beim letzten Speicherstand weiterzuspielen. Die letzten Züge fehlen womöglich.',
    action: 'Neu laden',
  },
  missing: {
    retry: 'Erneut versuchen',
    heading: 'Diese Seite ist nicht angekommen',
    body: 'Prüfe deine Verbindung und versuch es noch mal.',
    action: 'Neu laden',
  },
  update: {
    heading: 'Neue Version',
    body: 'Es gibt eine neuere Version des Spiels. Dein Fortschritt kommt mit.',
    action: 'Neu laden',
    later: 'Später',
  },
  menu: {
    report: 'Feedback',
    open: 'Menü',
    close: 'Schließen',
    language: 'Sprache',
    mute: 'Ton aus',
    unmute: 'Ton an',
    copied: (file, at) => `Um ${at} nach ${file} kopiert`,
    notCopied: (file) => `Nicht nach ${file} kopiert`,
  },
  fetching: {
    theme: 'Das Design wird geladen',
    failed: 'Das Design ist nicht angekommen. Bist du offline?',
  },
  games,
  place: (game, number) => `${places[game]} Nr. ${number}`,
  lead: (name) => `${name}. `,
  within: (name) => name,
  discard: {
    question: 'Dieses angefangene Feld verwerfen?',
    confirm: 'Verwerfen',
    cancel: 'Weiterspielen',
  },
  next: { board: (label) => `Als Nächstes: ${label}`, now: 'Jetzt?' },
  stock: {
    ore: 'Sand',
    alloy: 'Silizium',
    hours: 'Chips',
    charge: 'Ladung',
    insight: 'Tokens',
    flow: 'Bandbreite',
    plates: 'Pixel',
    signals: 'Signale',
  },
  rate: (each) => (each === 0 ? '' : `${each > 0 ? '+' : '−'}${amount(Math.abs(each))}/s`),
  amount,
  price,
  shop: {
    see: (name) => `Erstes Upgrade ansehen · ${name}`,
    quartz: 'Feinster Sand!',
    tools: 'Werkzeuge',
    numbers: 'Upgrades',
    owned: 'In Gebrauch',
    more: (tools) => (tools === 1 ? '1 weiteres zeigen' : `${tools} weitere zeigen`),
    fewer: 'Weniger Werkzeuge zeigen',
    affordable: (n) => `${n} bezahlbar`,
    again: 'Zurückholen',
    free: 'Gratis',
    level: (level, highest) =>
      highest === null || highest > 6 ? `Stufe ${level}` : `${level} von ${highest}`,
    soon: (seconds) => `in ${duration(seconds)}`,
    buyAll: (things) => `Alle annehmen (${things})`,
    queue: {
      heading: 'Warteschlange',
      remove: (name, game) => `Aus der Warteschlange nehmen: ${name}, ${game}`,
      listed: (tool) => (tool ? 'Vorgemerkt' : 'Kauft weiter'),
    },
  },
  bots: {
    heading: (bots) => (bots === 1 ? 'Dein Agent' : `Deine ${bots} Agenten`),
    shift: (seconds) =>
      seconds === null ? 'Ohne Zeitlimit' : `Bis zu ${duration(seconds)} ohne dich`,
    waiting: 'Wartet auf Sand',
    boards: 'Spielen, was du spielst',
    merging: 'Sand für neue Bretter',
    mergingOptions: { yes: 'Agenten dürfen ihn nehmen', no: 'Aufheben' },
    momentum: (multiplier) => `Warmer Cache ×${times(multiplier)}`,
    example: (multiplier) => `Von deinen Werkzeugen gelernt ×${times(multiplier)}`,
    main: (multiplier) => `Pipeline ×${times(multiplier)}`,
    trained: (seconds) => `Von dir trainiert, noch ${duration(seconds)}`,
  },
  howTo: {
    open: 'So geht’s',
    close: 'Los geht’s',
    tools: 'Deine Werkzeuge',
    mines: {
      cards: [
        'Grab alle sicheren Felder auf und kassier Sand. Selbst wenn’s knallt, bekommst du etwas für die aufgedeckten Felder.',
        'Die Zahl zählt alle benachbarten Minen, auch diagonal.',
        'Flaggen sind freiwillig. Du kannst jedes Brett ohne Raten lösen.',
      ],
      mouse: [
        ['Klick', 'gewähltes Werkzeug benutzen'],
        ['Rechtsklick', 'markieren'],
      ],
      keys: [
        ['←↑↓→', 'bewegen'],
        ['Enter', 'gewähltes Werkzeug benutzen'],
        ['F', 'markieren'],
        ['N', 'neues Feld'],
      ],
      touch: [
        ['Tippen', 'gewähltes Werkzeug benutzen'],
        ['Halten', 'beim Graben markieren, sonst graben'],
      ],
    },
  },
  tip: {
    close: 'Alles klar',
    places: {
      above: 'oben',
      below: 'unten',
      left: 'links',
      right: 'rechts',
      near: 'auf dieser Seite',
    },
  },
  noHelp: {
    label: 'Ohne Hilfe',
    note: 'Gilt nur, solange du dieses Brett vor dir hast. Wechselst du das Spiel oder verlässt du den Tab, übernehmen deine aktiven Helfer. Offline geht’s wie gewohnt weiter.',
    off: 'Tipps, Spezialwerkzeuge und Pannenhilfe sind aus. Startboni entfallen ab der nächsten Runde.',
    tower: 'Neuer Turm, eine Scheibe pro Zug. Verlässt du das Brett, endet dein Solo-Versuch.',
    paused: 'Im Modus „Ohne Hilfe“ pausiert.',
    fresh: 'Neu anfangen',
  },
  helper: 'Copilot',
  power: {
    plugHand: 'Eigene Felder am Strom',
    plugCrew: 'Diese Agenten am Strom',
    hand: (voltage, takes) =>
      `Ertrag ×${times(voltage)} für ${takes * 100}\u00a0% der Ladung deiner Schlangen`,
    crew: (voltage, takes) =>
      `Tempo ×${times(voltage)} für ${takes * 100}\u00a0% der Ladung deiner Schlangen`,
    surge: (pay) => `Turbo ×${times(pay)}`,
    forCharge: 'für Ladung',
    left: (seconds) => `noch ${duration(seconds)}`,
    length: (seconds) => (seconds < 60 ? `${seconds} s` : `${seconds / 60} min`),
    price,
    charge: ' Ladung',
    balanced: 'Das regelt der Load-Balancer',
  },
  gained: (name, value) => `+${amount(value)} ${name}`,
  chips: {
    pay: (by) => ({
      label: `Ertrag ×${times(by)}`,
      about: 'Was deine eigenen Felder bringen. Es wächst mit deinen Upgrades und deinen Agenten.',
    }),
    streak: (wins, risky) => ({
      label: `Serie ${wins}`,
      about: `Jeder Punkt deiner Serie bringt dir auf deinen Feldern 5\u00a0% mehr. ${(risky && halves[risky]) ?? 'Hier kann der Serie nichts passieren. Genieß es.'}`,
    }),
    focus: (seconds) => ({
      label: `Frischer Kontext ${duration(seconds)}`,
      about: 'Du bist gut ausgeruht. So lange bringen deine Felder ×4.',
    }),
    eraser: (erasers) => ({
      label: erasers === 1 ? '1 Radierer' : `${erasers} Radierer`,
      about: 'So viele Fehler kannst du auf diesem Feld noch wegradieren. Sie kosten dich nichts.',
    }),
    fuse: (fuses) => ({
      label: fuses === 1 ? '1 Zünder' : `${fuses} Zünder`,
      about: 'Jeder übrige Zünder verwandelt eine Mine, die du triffst, in eine Flagge.',
    }),
    combo: (by) => ({
      label: `Combo ×${times(by)}`,
      about: 'Züge, die verbinden, heben sie auf bis zu ×3. Ein Zug ohne Paar halbiert sie.',
    }),
    rescue: (rescues) => ({
      label: rescues === 1 ? '1 Aufräumen' : `${rescues} × Aufräumen`,
      about:
        'Sitzt du fest, räumt eine Rettung kleine Kacheln ab. Frühere Züge kannst du dann nicht mehr zurücknehmen.',
    }),
    stars: (highest) => ({
      label: `Sterne bis ${highest}`,
      about:
        'Bis zu dieser Zahl verbinden sich Sterne. Alles darüber spielt in einer anderen Liga, und einander können sie nicht leiden.',
    }),
    flawless: (by) => ({
      label: `Makellos ×${times(by)}`,
      about:
        'Schaffst du das Ziel oder bist schneller, steigt der Bonus für den nächsten Turm auf bis zu ×3. Brauchst du mehr Züge, fällt er zurück.',
    }),
    twist: (name, about) => ({ label: `Bug: ${name}`, about }),
    easel: {
      label: 'Eine Erinnerung',
      about: 'Mal dieses Bild fertig, und du erinnerst dich für immer daran.',
    },
    patches: (tiles) => ({
      label: tiles === 1 ? '1 Patch' : `${tiles} Patches`,
      about: 'So viele Kacheln dürfen trocken bleiben, wenn du das Feld abschließt.',
    }),
    grace: (taps) => ({
      label: taps === 1 ? '1 Soft Fail' : `${taps} Soft Fails`,
      about: 'So oft kannst du noch blockierte Pfeile antippen, ohne die Kette zu unterbrechen.',
    }),
    solved: (boards) => ({
      label: `${count(boards)} gelöst`,
      about: 'Gelöste Felder aus allen Versionen. Die deines Copiloten zählen mit.',
    }),
    best: (tile) => ({
      label: `Rekord ${tile}`,
      about: 'Die höchste Kachel, die du je hattest.',
    }),
    longest: (bites) => ({
      label: `Rekord ${bites}`,
      about: 'Die meisten Bissen, die du je in einem Lauf hattest.',
    }),
    brakes: (stops) => ({
      label: stops === 1 ? '1 Haltepunkt' : `${stops} Haltepunkte`,
      about:
        'So oft bremst die Schlange noch vor einem Aufprall. Beim nächsten Lauf sind alle Bremsungen wieder da.',
    }),
    skins: (skins) => ({
      label: skins === 1 ? '1 Recovery' : `${skins} Recoveries`,
      about:
        'So oft kannst du noch weiterspielen. Der Schwanz schrumpft, bis du Platz hast. Pro Bissen gibt’s genauso viel.',
    }),
  },
  away: {
    heading: 'Während du weg warst',
    about: (seconds, worked) =>
      worked < seconds
        ? `Du warst ${duration(seconds)} weg. Deine Agenten haben davon ${duration(worked)} gearbeitet.`
        : `Du warst ${duration(seconds)} weg, und deine Agenten haben die ganze Zeit gearbeitet.`,
    before: 'Vor Käufen und Neustarts',
    spent: (sand) =>
      `Deine Agenten haben ${amount(sand)} Sand für neue 2048-Bretter ausgegeben. Das ist schon abgezogen.`,
    bought: 'Für dich gekauft',
    versions: (versions) =>
      versions === 1
        ? 'Inzwischen hat eine neue Version begonnen.'
        : `Inzwischen haben ${versions} neue Versionen begonnen.`,
    item: (name, times) => (times > 1 ? `${name} ×${times}` : name),
    close: 'Weiter',
  },
  mines: {
    haul: (ore) => `Beute: ${amount(ore)} Sand`,
    bank: (ore) => `${amount(ore)} Sand sichern`,
    next: (bonus) => `Das nächste Feld bringt ×${times(bonus)}`,
    fresh: 'Grab irgendwo. Das erste Mal ist sicher.',
    playing: (safe, flags, mines) =>
      flags > mines
        ? `Zu viele Flaggen · ${flags}/${mines}`
        : `Noch ${safe} aufzudecken · Flaggen ${flags}/${mines}`,
    won: 'Gelöst!',
    lost: 'Das war eine Mine.',
    stamp: 'Gelöst',
    size: 'Feldgröße',
    sizes: { small: 'Klein', medium: 'Mittel', large: 'Groß', huge: 'Riesig', expert: 'Experte' },
    density: 'Minen',
    densities: { few: 'Wenige', usual: 'Normal', many: 'Viele' },
    choice: (name, pay) => (pay === 1 ? name : `${name} ×${times(pay)}`),
    tool: 'Werkzeug',
    tools: { dig: 'Graben', flag: 'Flagge' },
    blast: (left) => `Sprengen (${left})`,
    newBoard: 'Neues Feld',
    board: (width, height) => `Minesweeper-Feld, ${width} mal ${height}`,
    square: (row, column, contents) => `Zeile ${row}, Spalte ${column}, ${contents}`,
    contents: {
      covered: 'verdeckt',
      glitter: 'verdeckter Kristall',
      flag: 'markiert',
      mine: 'Mine',
      exploded: 'die Mine, die du ausgegraben hast',
      wrongFlag: 'zu Unrecht markiert',
      open: (near) => (near === 0 ? 'frei' : `${near}`),
    },
  },
  twists: {
    mines: {
      name: 'Keine Bereichsprüfung',
      about: 'Gegenüberliegende Ränder berühren sich, und Zahlen zählen darüber hinweg.',
    },
    merge: { name: 'Doppelklick', about: 'Jeder Zug bringt zwei neue Kacheln.' },
    tower: { name: 'Kurzes Kabel', about: 'Scheiben kommen nur zum Stab nebenan.' },
    snake: {
      name: 'Vorzeichenfehler',
      about:
        'Nach dem Fressen tauschen Kopf und Schwanz die Rollen, wenn der Schwanz Platz hat. Wird es vorn gleich eng, hält die Schlange an.',
    },
    sudoku: {
      name: 'Neue Anforderungen',
      about: 'Auch in beiden Diagonalen steht jede Ziffer einmal.',
    },
    pipes: {
      name: 'Loopback',
      about: 'Der linke und der rechte Rand sind verbunden. Oben und unten ist weiter Schluss.',
    },
    nonogram: {
      name: 'Fehlende Daten',
      about:
        'Ein Fragezeichen verdeckt einen Hinweis. Es bedeutet keine Null. Nutze die übrigen Hinweise.',
    },
    arrows: {
      name: 'Deadlock',
      about: 'Manche Pfeile hängen zu zweit zusammen und fliegen nur gemeinsam los.',
    },
  },
  steps: {
    page: 'Training',
    edition: (number) => `Version ${number}`,
    newEdition: 'Neue Version trainieren',
    volume: (number) => `Generation ${number}`,
    newVolume: (number) => `An Generation ${number} übergeben`,
  },
  copied: 'Kopiert',
  copyFailed: 'Der Browser hat das Kopieren blockiert',
}

export default words
