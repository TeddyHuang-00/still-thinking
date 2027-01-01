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
  streak: { name: 'Serie', about: 'Jeder Punkt deiner Serie bringt dir 5 % mehr, bis zu ×2.' },
  rested: {
    name: 'Frischer Kontext',
    about:
      'Eine Minute nach deinem letzten Zug sparst du alle 8 s Pause 1 s mit vierfachem Ertrag für dich an. Bis zu 1 Stunde.',
  },
  nerve: {
    name: 'try / catch',
    about: 'Eine Mine nimmt nur die halbe Beute. Siege zählen für die Serie doppelt.',
  },
  secondNature: {
    name: 'Retry',
    about: 'Zünder, Hammer, Haltepunkte und Ähnliches gehen auf jedem Feld einmal öfter.',
  },
  virtuoso: { name: 'Flow', about: 'Deine Serie steigt weiter bis ×3.' },
  momentum: {
    name: 'Warmer Cache',
    about: 'In Ruhe gelassen, kommen Agenten in 4 Stunden auf bis zu ×9.',
  },
  nightShift: { name: 'Daemon', about: 'Agenten arbeiten doppelt so lange, wenn du weg bist.' },
  veterans: {
    name: 'Starterpaket',
    about:
      'Du startest mit den ersten vier Spielen und mindestens zwei Agenten in jedem freigeschalteten Hauptspiel.',
  },
  foreman: {
    name: 'Auto-Accept',
    about:
      'Kauft automatisch Upgrades, keine Werkzeuge. Jede Stufe darf höchstens 10 % deines Vorrats je Ressource kosten.',
  },
  longHaul: { name: 'Nachtlauf', about: 'Der Cache wird innerhalb eines Tages bis ×13 wärmer.' },
  apprentices: {
    name: 'Few-Shot',
    about:
      'Nach jedem Sieg verdienen die Agenten dieses Spiels 1 Stunde lang das 2,5-Fache. Bis zu 8 Stunden auf Vorrat.',
  },
  sharedNotes: {
    name: 'Geteilter Kontext',
    about: 'Gewinnst du, gibt es eine Minute Agentenarbeit in diesem Spiel dazu.',
  },
  rounds: {
    name: 'Kontextwechsel',
    about:
      'Nach einem Sieg verdienst du in allen anderen Spielen doppelt so viel, bis du wieder gewinnst.',
  },
  openLessons: {
    name: 'Transfer Learning',
    about: 'Gewinnst du, trainiert das die Agenten aller Spiele.',
  },
  duet: {
    name: 'Freihändig',
    about: 'Deine Copiloten verdienen vollen Ertrag, wenn sie allein spielen.',
  },
  growth: {
    name: 'Auto-Update',
    about: 'Neue Felder nehmen die beste Größe. Wähl eine andere, und sie bleibt.',
  },
  bulk: {
    name: 'Alle annehmen',
    about:
      'Ein Klick kauft, was du dir leisten kannst. Werkzeuge zuerst. Für Werkzeuge in der Warteschlange bleibt etwas reserviert.',
  },
  routine: {
    name: 'Einstellungs-Sync',
    about: 'Größen, Stecker und Warteschlange kommen in jeder neuen Version zurück.',
  },
  finish: {
    name: 'Autovervollständigung',
    about:
      'Hilft dir beim Spielen mit den letzten 20 %. Gilt für alle Hauptspiele außer 2048 und Snake.',
  },
  reflex: {
    name: 'Just in time',
    about:
      'Startet beim Spielen automatisch einen kurzen Turbo, wenn er höchstens 10 % deiner Ladung kostet.',
  },
  opening: {
    name: 'Boilerplate',
    about:
      'Hilft dir beim Spielen mit den ersten 20 %. Gilt für alle Hauptspiele außer 2048 und Snake.',
  },
  balance: {
    name: 'Load-Balancer',
    about:
      'Beim Spielen bekommen deine Felder zuerst Strom. Freie Steckdosen gehen an die Teams mit dem höchsten Ertrag.',
  },
  printer: {
    name: 'Nightly Builds',
    about:
      'In deiner Abwesenheit oder nach 10 Minuten Leerlauf startet eine neue Version, wenn sie deine Parameter mindestens verdoppelt. Das endet am Generationsziel.',
  },
  curator: {
    name: 'Fotografisches Gedächtnis',
    about: 'Erinnerungen kommen von selbst zurück, für bis zur Hälfte deiner Pixel.',
  },
  buyer: {
    name: 'Backlog',
    about:
      'Kauft automatisch die günstigsten Werkzeuge zuerst und spart für die in der Warteschlange.',
  },
  headStart: {
    name: 'Bereit zum Review',
    about:
      'Nach 10 Minuten Abwesenheit versucht die Hilfe, jedes Hauptspiel zu 60 % zu lösen. Ausgenommen sind 2048 und Snake.',
  },
  diploma: {
    name: 'Fine-Tuning',
    about:
      'Pro Sieg verdienen die Agenten jetzt 2 Stunden lang das 2,5-Fache. Bis zu 16 Stunden auf Vorrat.',
  },
}

const words: Later = {
  merge: {
    lastTile: 'Die letzte Kachel bleibt. Irgendwas musst du ja schieben.',
    owed: (value) => ({
      label: `${price(value)} Silizium offen`,
      about:
        'Das Silizium aus dem zurückgenommenen Zug hast du behalten. Die nächsten Paare auf diesem Brett gleichen das zuerst aus.',
    }),
    highest: (tile) => `Höchste Kachel: ${tile}`,
    stuck: 'Nichts lässt sich mehr schieben.',
    newBoard: (ore) => `Neues Brett für ${price(ore)} Sand`,
    undo: (left) => `Rückgängig (${left})`,
    hammer: (left) => `Hammer (${left})`,
    smash: 'Wähl eine Kachel zum Zerschlagen.',
    tile: (value) => `Zerschlagen: ${value}`,
    wild: 'Stern',
    slide: {
      left: 'Nach links schieben',
      up: 'Nach oben schieben',
      down: 'Nach unten schieben',
      right: 'Nach rechts schieben',
    },
    board: '2048-Brett',
    row: (row, cells) => `Zeile ${row}: ${cells.join(', ')}`,
    empty: 'leer',
  },
  tower: {
    playing: (moves, fewest) => `Züge ${count(moves)} · Ziel ${count(fewest)}`,
    done: (moves, fewest) =>
      moves < fewest
        ? `Fertig in ${moves}, weniger als die wenigsten!`
        : moves === fewest
          ? `Perfekt: fertig in ${moves} Zügen`
          : `Fertig in ${moves} Zügen. Perfekt sind ${fewest}.`,
    stamp: 'Gestapelt',
    newTower: 'Neuer Turm',
    disks: (height) => `${height} Scheiben`,
    fewer: 'Weniger Scheiben',
    more: 'Mehr Scheiben',
    undo: 'Rückgängig',
    loose: (left) => (left === 1 ? '1 Force-Push' : `${left} Force-Pushes`),
    board: 'Turm von Hanoi',
    peg: (number, disks, lifted, goal) =>
      `Stab ${number}${goal ? ', das Ziel' : ''}, ${disks.length === 0 ? 'leer' : `von unten Scheiben ${disks.join(', ')}`}${lifted ? ', oberste Scheibe angehoben' : ''}`,
    hint: { from: ', hier als Nächstes anheben', to: ', hier als Nächstes ablegen' },
  },
  snake: {
    fresh: 'Wähl eine Richtung, um loszulegen.',
    bites: (bites) => (bites === 1 ? '1 Bissen' : `${count(bites)} Bissen`),
    paused: 'Pause. Lenke in ein freies Feld, um weiterzuspielen.',
    braked: 'Puh! Such dir einen Ausweg.',
    shed: 'Wächst wieder nach! Wähl eine Richtung und schnapp zu.',
    crashed: (bites) => `Autsch! Das ${bites === 1 ? 'war 1' : `waren ${bites}`} Bissen.`,
    full: 'Du hast das ganze Gehege gefüllt!',
    stamp: 'Voll',
    speed: 'Tempo und Ertrag je Bissen',
    speeds: {
      own: 'Mein Tempo',
      slow: 'Langsam',
      normal: 'Normal',
      fast: 'Schnell',
      frantic: 'Irrwitzig',
    },
    choice: (speed, pay) => `${speed} ×${times(pay)}`,
    newRun: 'Neuer Lauf',
    pause: 'Pause',
    turn: {
      left: 'Nach links lenken',
      up: 'Nach oben lenken',
      down: 'Nach unten lenken',
      right: 'Nach rechts lenken',
    },
    headings: { left: 'links', up: 'oben', down: 'unten', right: 'rechts' },
    court: (side) => `Snake-Gehege, ${side} mal ${side}`,
    place: (row, column) => `Zeile ${row}, Spalte ${column}`,
    situation: (head, heading, food) =>
      `Kopf bei ${head}, Richtung ${heading}. Futter bei ${food.join(' und bei ')}.`,
  },
  sudoku: {
    playing: (empty) => (empty === 1 ? 'Noch 1 Feld' : `Noch ${empty} Felder`),
    slips: (slips, most) => `${slips} von ${most} Fehlern`,
    won: 'Gelöst!',
    lost: 'Zu viele Fehler. Für das Geschriebene gibt es trotzdem etwas.',
    stamp: 'Gelöst',
    newGrid: 'Neues Gitter',
    size: 'Gittergröße',
    sizes: { small: '4 × 4', medium: '6 × 6', large: '9 × 9' },
    grade: 'Schwierigkeit',
    grades: ['Leicht', 'Knifflig', 'Schwer', 'Teuflisch'],
    choice: (grade, pay) => (pay === 1 ? grade : `${grade} ×${times(pay)}`),
    pad: 'Ziffern',
    mode: 'Stift',
    modes: { write: 'Schreiben', cross: 'Streichen', stamp: (left) => `Alle (${left})` },
    digit: (digit, left) => (left === 0 ? `${digit}, komplett` : `${digit}, noch ${left}`),
    board: (side) => `Sudoku-Gitter, ${side} mal ${side}`,
    cell: (row, column, contents) => `Zeile ${row}, Spalte ${column}, ${contents}`,
    contents: {
      given: (digit) => `${digit}, gedruckt`,
      written: (digit) => `${digit}`,
      empty: 'leer',
      marks: (digits) => `leer, möglich: ${digits.join(', ')}`,
      wrong: (digits) => `nicht ${digits.join(', ')}`,
    },
  },
  pipes: {
    playing: (dry, turns, fewest) =>
      `Noch ${dry} · Drehungen ${count(turns)} · Ziel ${count(fewest)}`,
    done: (turns, fewest) =>
      turns < fewest
        ? `Fertig in ${turns} statt ${fewest} Drehungen!`
        : turns === fewest
          ? `Perfekt: fertig in ${turns} Drehungen`
          : `Fertig in ${turns} Drehungen. Perfekt sind ${fewest}.`,
    stamp: 'Online',
    newBoard: 'Neues Feld',
    size: 'Feldgröße',
    sizes: { small: '5 × 5', medium: '7 × 9', large: '9 × 11', huge: '11 × 15' },
    tool: 'Werkzeug',
    tools: { right: 'Rechts', left: 'Links', rubber: (left) => `Adapter (${left})` },
    board: (width, height) => `Rohre, ${width} mal ${height}`,
    sides: ['oben', 'rechts', 'unten', 'links'],
    leads: (sides) => `führt nach ${sides.join(', ')}`,
    rubber: 'Adapter',
    dry: 'trocken',
    wet: 'hat Wasser',
    cell: (row, column, pipe, state) => `Zeile ${row}, Spalte ${column}, ${pipe}, ${state}`,
  },
  nonogram: {
    unmark: 'Streich das Feld erneut, um dein Kreuz zu löschen.',
    playing: (left) => `Noch ${left} zu malen`,
    unsure: 'Manche Zahlen fehlen',
    slips: (slips, most) => `${slips} von ${most} Fehlern`,
    won: 'Gemalt!',
    lost: 'Zu viele Fehler. Für das Gemalte gibt es trotzdem etwas.',
    stamp: 'Entwickelt',
    hung: 'Erinnert',
    newBoard: 'Neues Bild',
    newPicture: 'Erinnerung malen',
    size: 'Bildgröße',
    // With thin spaces, all of them fit in one row.
    sizes: { small: '5 × 5', medium: '8 × 8', large: '10 × 10', huge: '15 × 15' },
    tool: 'Werkzeug',
    tools: { fill: 'Malen', cross: 'Streichen', roller: (left) => `Rolle (${left})` },
    board: (side) => `Nonogramm, ${side} mal ${side}`,
    row: 'Zeile',
    column: 'Spalte',
    clue: (name, line, blocks) =>
      `${name} ${line}: ${blocks === null ? 'unbekannt' : blocks.join(', ') || 'nichts'}`,
    roll: (line) => `Farbrolle über ${line}`,
    cell: (row, column, contents) => `Zeile ${row}, Spalte ${column}, ${contents}`,
    contents: {
      ink: 'gemalt',
      empty: 'leer',
      guess: 'von dir gestrichen',
      slip: 'zu Unrecht gemalt',
      blank: 'offen',
    },
  },
  arrows: {
    playing: (left, chain) =>
      `Noch ${left === 1 ? '1 Pfeil' : `${left} Pfeile`}${chain > 1 ? ` · Kette ${chain}` : ''}`,
    bumped: 'Da ist etwas im Weg.',
    done: (longest) => `Alle weg! Längste Kette: ${longest}`,
    stamp: 'Geräumt',
    newBoard: 'Neues Feld',
    size: 'Feldgröße',
    sizes: { small: '5 × 5', medium: '7 × 8', large: '9 × 11', huge: '12 × 15' },
    tool: 'Werkzeug',
    tools: { launch: 'Losschicken', force: (left) => `Override (${left})` },
    board: (width, height) => `Pfeile, ${width} mal ${height}`,
    headings: { up: 'oben', right: 'rechts', down: 'unten', left: 'links' },
    arrow: (heading, row, column, notes) =>
      `Zeigt nach ${heading}, Zeile ${row}, Spalte ${column}${notes.map((note) => `, ${note}`).join('')}`,
    free: 'freie Bahn',
    link: 'setzt die Kette fort',
    tied: 'hängt an einem anderen',
  },
  password: {
    pick: (empty, slots) =>
      empty === slots
        ? `Wähl ${slots} verschiedene Spiele, eins für jeden Platz`
        : empty === 1
          ? 'Wähl noch ein Spiel'
          : `Wähl noch ${empty} Spiele`,
    ready: 'Das könnte es sein. Probier es aus!',
    waiting: (left) =>
      left === 0
        ? 'Alles gewonnen. Und was sagt das Schloss?'
        : left === 1
          ? 'Noch 1 Sieg. Öffne das Feld und hilf mit!'
          : `Noch ${left} Siege. Öffne ein Feld und hilf mit!`,
    answer: (right, near) =>
      right + near === 0
        ? 'Keins davon kommt vor. Auch das hilft.'
        : `${right} am richtigen Platz, ${near} am falschen`,
    takes: (slots) => `Es braucht ${slots} verschiedene Spiele.`,
    tried: 'Das hast du schon probiert.',
    opened: (guesses) =>
      guesses === 1
        ? 'Beim ersten Versuch offen. Reines Können!'
        : `Nach ${guesses} Versuchen offen!`,
    stamp: 'Offen',
    try: 'Ausprobieren',
    next: 'Nächstes Schloss',
    slots: 'Dein Tipp',
    slot: (number, game) => `Platz ${number}: ${game}`,
    sticky: (number, game) => `Platz ${number}: ${game}, sagt der Klebezettel`,
    out: (game, slot) => `${game}, nicht auf Platz ${slot}`,
    empty: 'leer',
    help: (game) => `${game}, noch kein Sieg. Feld öffnen`,
    won: (game) => `${game}, gewonnen`,
    shelf: 'Spiele',
    past: 'Frühere Tipps',
    guess: (games, right, near) =>
      `${games.join(', ')}: ${right} am richtigen Platz, ${near} am falschen`,
    legend: { right: 'richtiger Platz', near: 'falscher Platz' },
    fill: 'Ausfüllen',
    left: (codes) => ({
      label: codes === 1 ? 'Noch 1 Code' : `Noch ${count(codes)} Codes`,
      about:
        'So viele Reihenfolgen passen zu allem, was das Schloss bisher gesagt hat. Eine davon stimmt.',
    }),
    inside: (moves) => ({
      label: `Dahinter: ${count(moves)} Züge`,
      about:
        'Öffnet dein nächster Versuch das Schloss, macht jeder Agent seiner Spiele so viele Züge auf einmal.',
    }),
    breaker: 'Codeknacker',
    skills: {
      careless: 'Merkt sich seine letzten zwei Tipps. Sudoku-Forschung würde helfen.',
      careful: 'Merkt sich jeden Tipp. Mit Sudoku-Forschung dächte er auch voraus.',
      clever: 'Merkt sich jeden Tipp und denkt voraus.',
    },
    par: (guesses) => ({
      label: `Par: ${guesses} Versuche`,
      about:
        'Je weniger Versuche, desto mehr liegt hinter dem Schloss, bis zum Doppelten. Je mehr, desto weniger, bis zur Hälfte.',
    }),
    alone: {
      label: 'Ohne Hilfe: ×4',
      about:
        'Knack ein Schloss, bevor der Codeknacker etwas probiert, und dahinter liegt das Vierfache.',
    },
    behind: 'Hinter dem Schloss',
    wants: {
      win: 'Das Passwort braucht einen Sieg von hier',
      merge: (tile) => `Das Passwort braucht eine Kachel ab ${tile}`,
      snake: (bites) =>
        bites === 1
          ? 'Das Passwort braucht noch einen Bissen'
          : `Das Passwort braucht noch ${bites} Bissen`,
      won: 'Das Passwort hat seinen Sieg von hier schon',
      idle: 'Das Passwort braucht hier gerade nichts',
    },
  },
  reversi: {
    yours: 'Du bist dran',
    duel: (version) => `Version ${version} gegen Version ${version - 1}. Misch dich ruhig ein.`,
    thinking: (version) => `Version ${version} denkt noch nach`,
    passed: (version) => `Version ${version} kann nicht ziehen. Du bist noch mal dran.`,
    stuck: (version) => `Du kannst nicht ziehen. Version ${version} macht weiter.`,
    won: (yours, theirs) => `${yours} zu ${theirs}. Du gewinnst!`,
    lost: (yours, theirs) => `${yours} zu ${theirs}. Früher war eben alles besser.`,
    drawn: (each) => `${each} zu ${each}. Unentschieden, und keiner ist beleidigt.`,
    stamps: { won: 'Gewonnen', lost: 'Verloren', drawn: 'Remis' },
    next: 'Nächstes Brett',
    undo: (left) => `Rückgängig (${left})`,
    hinted: (square) => `${square}, das würde diese Version tun`,
    you: 'dein Stein',
    them: 'fremder Stein',
    empty: 'leer',
    turns: (discs) => (discs === 1 ? 'dreht 1 Stein um' : `dreht ${discs} Steine um`),
    score: (yours, theirs) =>
      `${yours} ${yours === 1 ? 'Stein' : 'Steine'} für dich, ${theirs} für den Gegner`,
    plays: (version) => `Version ${version} spielt`,
    styles: {
      any: 'Legt Steine, wo gerade Platz ist.',
      many: 'Dreht immer möglichst viele Steine um.',
      corners: 'Liebt Ecken. Was dort liegt, bleibt liegen.',
      ahead: 'Denkt ein paar Züge voraus.',
    },
    opponent: 'Gegner',
    tally: (won, played) => `${count(won)} von ${count(played)} gewonnen`,
    worth: 'Jeder Stein bringt, was der Gegner in einer Sekunde verdient',
    about:
      'Bei einem Sieg zählt jedes Feld, auch ein leeres. Bei einem Unentschieden oder einer Niederlage bekommst du den Ertrag deiner Steine.',
    prize: (version) => `Version ${version} rückt heraus`,
  },
  life: {
    empty: 'Hier lebt nichts, was du nicht hinsetzt.',
    left: (cells) =>
      `Jetzt starten oder noch ${cells} ${cells === 1 ? 'Zelle setzen' : 'Zellen setzen'}.`,
    ready: 'Alle gesetzt. Lass sie leben!',
    running: (step, of, alive) => `Schritt ${step} von ${of}, ${alive} am Leben`,
    over: (alive, steps) =>
      alive === 0 ? 'Es hat niemand geschafft.' : `Nach ${steps} Schritten ${alive} am Leben`,
    start: 'Leben lassen',
    stop: 'Anhalten',
    edit: 'Zurück zum Anfang',
    clear: 'Leeren',
    again: 'Aktuelle Truppe',
    hire: 'Lieber diese einstellen',
    hired: 'Im Dienst!',
    noCrew: 'Keine Überlebenden',
    cell: (game) => `Zelle von ${game}`,
    empties: 'leer',
    colours: 'Farbe der nächsten Zelle',
    gardener: {
      label: 'Gärtner',
      about: 'Nimmt die Truppe bei der Arbeit, versetzt oder ergänzt ein, zwei Zellen und hofft.',
    },
    seeds: (cells, more) => ({
      label: `Zellen: ${cells}`,
      about: more
        ? `Wenn am Ende ${more} leben, darfst du eine mehr setzen.`
        : 'Mehr darfst du nicht setzen. Sie brauchen auch Platz.',
    }),
    hand: (percent) => ({
      label: `Pro Überlebender: +${times(percent)}\u00a0%`,
      about: `Für jede arbeitende Zelle verdienen die Agenten ihres Spiels ${times(percent)} % mehr. Eine gleich große oder größere Truppe übernimmt automatisch. Eine kleinere kannst du selbst einstellen.`,
    }),
    work: 'Bei der Arbeit',
    nobody: 'Noch niemand.',
    cells: (cells) => (cells === 1 ? '1 Zelle' : `${cells} Zellen`),
    more: (percent) => `+${times(percent)}\u00a0%`,
    best: (alive) => `Rekord der Überlebenden: ${alive}`,
  },
  hooks: {
    heading: 'Hooks',
    about: 'Was ein Hook tut, kann den nächsten auslösen.',
    title: (hook) => `Hook ${hook}`,
    when: 'Nach',
    then: 'dann',
    event: 'Was passiert',
    effect: 'Was zu tun ist',
    game: 'Spiel',
    events: {
      win: 'einem Sieg von mir in',
      clock: 'zehn Minuten',
      crew: 'einem Agentensieg in',
      streak: 'fünf Siegen in Folge',
      surge: 'dem Start eines Turbos',
      bought: 'einem Kauf',
      back: 'meiner Rückkehr',
      edition: 'dem Start einer neuen Version',
    },
    effects: {
      solve: 'löse ein Feld in',
      work: 'treib die Agenten an in',
      surge: 'starte einen Turbo in',
      buy: 'kauf, was ich bezahlen kann',
      focus: 'frisch meinen Kontext auf',
      edition: 'trainier eine neue Version',
    },
    brings: {
      solve: (amount) => `für ×${times(amount)} des Ertrags`,
      work: (seconds) => `${duration(seconds)} Arbeit auf einmal`,
      surge: (seconds) => `für ${duration(seconds)}`,
      buy: () => 'das Billigste zuerst',
      focus: (seconds) => `${duration(seconds)} frischer Kontext`,
      edition: () => 'sobald das deine Parameter verdoppelt',
    },
    hourly: 'für jede Stunde, die du weg warst',
    next: (hook, relay) => `löst Hook ${hook} aus, +${times(relay * 100)}\u00a0%`,
    rest: (seconds) => `ruht ${duration(seconds)}`,
    unknown: 'Das muss erst wieder gelernt werden.',
    write: 'Hook schreiben',
    free: (hooks) => `noch ${hooks}`,
    full: 'Deine Hooks müssen erst noch etwas lernen.',
    remove: (hook) => `Hook ${hook} entfernen`,
  },
  main: {
    heading: 'Pipeline',
    about: (strength) =>
      `Jeder Agent weiter vorn bringt den Spielen dahinter ${times(strength * 100)}\u00a0% mehr.`,
    pay: (pay) => `Ertrag ×${times(pay)}`,
    upstream: (bots) => (bots === 1 ? '1 Agent weiter vorn' : `${bots} Agenten weiter vorn`),
    up: (game) => `${game} nach vorn`,
    down: (game) => `${game} nach hinten`,
    off: (game) => `${game} aus der Pipeline nehmen`,
    connect: 'Anschließen',
  },
  research: {
    heading: 'Forschung',
    about: 'Hier ausgegebene Tokens helfen jedem Spiel.',
    branches: [
      { name: 'Reasoning', upgrades: ['studyLines', 'studyPairs', 'studyWings'] },
      { name: 'Interface', upgrades: ['studyPractice', 'studyTempo'] },
      { name: 'Skalierung', upgrades: ['studyOffices', 'studyShifts'] },
      { name: 'Theorie', upgrades: ['studyReviews'] },
    ],
    done: 'Fertig',
    after: (name) => `Nach ${name}`,
  },
  progress: {
    acclaim: (points, pay) =>
      points === 0
        ? 'Noch keine Parameter.'
        : `Parameter: ${count(points)}. Alles bringt ×${times(pay)}.`,
    about:
      'Fang neu an, um alles Verdiente in Parameter zu verwandeln, und gib sie für Skills aus.',
    next: 'Bis zum nächsten',
    opening: (game, at) => `${game ?? 'Etwas Neues'} öffnet sich bei ${count(at)} Parametern.`,
    gain: (points) => `${count(points)} bereit`,
    question: (gain, tools) =>
      `Für ${gain} neu anfangen? Vorräte, Agenten und Upgrades gehen auf den Startwert zurück. Deine Fähigkeiten bleiben. ${tools}`,
    tools: {
      discount: 'Bisherige Werkzeuge kannst du günstiger zurückkaufen.',
      free: 'Bisherige Werkzeuge kannst du dir kostenlos zurückholen.',
      keep: 'Deine Werkzeuge behältst du.',
    },
    coming: 'Neu beim nächsten Mal',
    cancel: 'Noch nicht',
    talents: 'Skills',
    unspent: (points) => `${count(points)} auszugeben`,
    price: (points) => (points === 1 ? '1 Parameter' : `${count(points)} Parameter`),
    known: 'Gelernt',
    on: 'An',
    off: 'Aus',
    learnAll: 'Alle davon lernen',
    allKnown: 'Alles gelernt',
    forget: 'Alles verlernen',
    refund: (price, repeat) =>
      `Alle Fähigkeiten und ihre angesammelten Boni zurücksetzen? Du bekommst ${price} zurück. ${repeat ? 'Das geht beliebig oft.' : 'Das geht nur einmal pro Version.'}`,
    branches: [
      { name: 'Tooling', about: 'Weniger Klicks, wie auch immer du spielst' },
      { name: 'Handbetrieb', about: 'Zum Selberspielen' },
      { name: 'Autopilot', about: 'Zum Laufenlassen' },
      { name: 'Pair Programming', about: 'Für ein bisschen von beidem' },
    ],
    talent: talents,
  },
  edge: {
    heading: 'Weiter geht es vorerst nicht',
    body: 'Nach diesem Spiel kommt noch kein neues. Von hier an dauern Generationen mit Absicht immer länger, während mehr entsteht. Lass dir Zeit, hier läuft nichts ab.',
    how: 'Willst du davon hören? Wähl auf GitHub Watch, Custom, Releases. Ein Stern hilft anderen, das Spiel zu finden.',
    open: 'GitHub öffnen',
    close: 'Weiterspielen',
    slow: 'Mit Absicht langsam. Mehr ist unterwegs.',
    more: 'Auf dem Laufenden bleiben',
  },
  volume: {
    about: 'Sie gibt eine Eigenschaft für immer weiter und lässt einen Bug zurück.',
    acclaim: (have, needs) => `${count(have)} von ${count(needs)} Parametern`,
    pay: (pay) => `Alles bringt ×${times(pay)}, dank früherer Generationen.`,
    preview: 'Was wird weitergegeben?',
    done: 'Diese Generation hat ihren Teil getan.',
    perk: 'Wähl, was die nächste erbt. Es bleibt für immer.',
    noPerk: 'Es gibt nichts mehr zu erben.',
    twist: (pay, later) =>
      `Wähl einen Bug, der drinbleibt. Den behebt auch später keiner. Sein Spiel bringt ×${times(pay)} bis zum nächsten Bug, danach ×${times(later)}.`,
    noTwist: 'Jedes Spiel hat seinen Bug. Mehr kaputt geht nicht.',
    born: 'Was ihr in die Wiege gelegt wurde',
    current: 'Bug',
    yours: 'Erbt',
    next: (pay) => `Von da an bringt alles ×${times(pay)}.`,
    reset:
      'An die nächste Generation übergeben? Vorräte, Upgrades, Agenten und Werkzeuge starten von vorn. Fähigkeiten und Parameter werden zurückgesetzt.',
    stays: 'Erinnerungen, Sticker, vererbte Eigenschaften und Bugs bleiben.',
    cancel: 'Noch nicht',
    perks: {
      keepsakes: { name: 'Checkpoint', about: 'Werkzeuge bleiben in jeder neuen Version.' },
      openDoors: { name: 'Root-Zugriff', about: 'Jedes Spiel ist von Anfang an offen.' },
      masters: { name: 'Vortrainiert', about: 'Agenten können vom ersten Tag an alles.' },
      guild: { name: 'Scale-out', about: 'Platz für vier weitere Agenten in jedem Spiel.' },
      inForm: {
        name: 'Always on',
        about: 'Der Kontext bleibt frisch, und der Cache bleibt warm.',
      },
      renown: { name: 'Überparametrisiert', about: 'Doppelt so viele Parameter.' },
      echo: { name: 'Rekursion', about: 'Hooks dürfen im Kreis laufen, zweimal.' },
    } satisfies Record<Perk, { name: string; about: string }>,
  },
  gallery: {
    heading: 'Gedächtnis',
    about:
      'Ruf dir ein Bild in Erinnerung und mal es, oder überlass es einem Agenten. Es bleibt für immer.',
    next: 'Nächste Erinnerung',
    of: (set) => `aus ${set}`,
    easel: 'Kommt zurück',
    empty: 'Vergessen',
    needs: (size) => `Braucht Bilder mit ${size}`,
    all: (rule) => `Alle sechs: ${rule}`,
    sets: {
      odds: {
        name: 'Krimskrams',
        effect: gains('für eigene Felder'),
        all: 'Fehler verkürzen deine Serie nicht.',
        pictures: ['Herz', 'Haus', 'Regenschirm', 'Boot', 'Gespenst', 'Lampe'],
      },
      garden: {
        name: 'Garten',
        effect: gains('von allen Agenten'),
        all: 'zwei Agenten mehr in jedem Spiel.',
        pictures: ['Apfel', 'Tanne', 'Tulpe', 'Schmetterling', 'Kaktus', 'Eichel'],
      },
      animals: {
        name: 'Tiere',
        effect: gains('Tempo für Copiloten'),
        all: 'Werkzeuge, die sich aufbrauchen, gehen auf jedem Feld einmal öfter.',
        pictures: ['Katze', 'Hase', 'Ente', 'Eule', 'Frosch', 'Elefant'],
      },
      sea: {
        name: 'Meer',
        effect: (now, next) =>
          now === 0
            ? `Agenten machen ${duration(next)} länger weiter, wenn du weg bist`
            : `Agenten machen ${duration(now)}${now === next ? '' : ` → ${duration(next)}`} länger weiter, wenn du weg bist`,
        all: 'deine Agenten hören nie auf.',
        pictures: ['Fisch', 'Wal', 'Krabbe', 'Krake', 'Anker', 'Segelboot'],
      },
      sky: {
        name: 'Himmel',
        effect: gains('aus jedem Parameter'),
        all: 'Verdientes zählt für Parameter doppelt.',
        pictures: ['Mond', 'Sonne', 'Rakete', 'Ballon', 'Regen', 'Flugzeug'],
      },
      town: {
        name: 'Stadt',
        effect: gains('für alles'),
        all: 'Werkzeuge, die du schon hattest, sind gratis.',
        pictures: ['Burg', 'Leuchtturm', 'Zug', 'Windmühle', 'Kaffee', 'Uhr'],
      },
    } satisfies Record<Set, { name: string; effect: Effect; all: string; pictures: string[] }>,
  },
  howTo: {
    merge: {
      cards: [
        'Schieb alle Kacheln auf einmal. Ein neues Brett kostet Sand.',
        'Gleiche Kacheln verschmelzen und bringen Silizium. Große bringen besonders viel.',
        (goal) =>
          `Ab ${goal} zählt jeder neue Höchstwert auf diesem Brett als Sieg. Weiter geht’s!`,
      ],
      mouse: [['Ziehen', 'schieben']],
      keys: [
        ['←↑↓→ / WASD', 'schieben'],
        ['N', 'neues Brett'],
      ],
      touch: [['Wischen', 'schieben']],
    },
    tower: {
      cards: [
        'Versetze den Turm auf den markierten Stab. Die größte Scheibe gehört nach unten.',
        'Nimm die oberste Scheibe. Setz sie auf einen freien Stab oder eine größere Scheibe. Manche Werkzeuge erlauben Ausnahmen.',
        'Je weniger Züge, desto mehr Chips. Auch über dem Ziel kannst du weiterspielen.',
      ],
      mouse: [['Stäbe anklicken oder ziehen', 'anheben, dann ablegen']],
      keys: [
        ['digits', 'am Stab anheben oder ablegen'],
        ['N', 'neuer Turm'],
      ],
      touch: [['Stäbe antippen oder ziehen', 'anheben, dann ablegen']],
    },
    snake: {
      cards: [
        'Lenke zum Start. Mit „Mein Tempo“ ziehst du Schritt für Schritt. Kein direktes Umdrehen.',
        'Jeder Happen macht dich länger und bringt mehr Ladung. Weiche dir selbst und festen Wänden aus. Die Ladung behältst du auch beim Crash.',
        (goal) =>
          `Alle ${goal} Happen in einem Lauf gibt’s einen Sieg. Füll das Brett für einen weiteren!`,
      ],
      mouse: [
        ['Ziehen', 'lenken'],
        ['Klick', 'pausieren, nach dem Lauf neu starten'],
      ],
      keys: [
        ['←↑↓→ / WASD', 'lenken'],
        ['Leertaste', 'pausieren, nach dem Lauf neu starten'],
        ['N', 'neuer Lauf'],
      ],
      touch: [
        ['Wischen', 'lenken'],
        ['Tippen', 'pausieren, nach dem Lauf neu starten'],
      ],
    },
    sudoku: {
      cards: [
        'Jede Ziffer kommt in jeder Zeile und Spalte genau einmal vor.',
        'In jedem Block gilt das auch. Wähle ein leeres Feld und dann eine Ziffer.',
        'Nach drei Fehlern ist Schluss. Radierte Fehler zählen nicht. Raten musst du nie.',
      ],
      mouse: [['Klick', 'ein Feld wählen']],
      keys: [
        ['←↑↓→', 'bewegen'],
        ['digits', 'schreiben'],
        ['N', 'neues Gitter'],
      ],
      touch: [['Tippen', 'ein Feld wählen, dann eine Ziffer']],
    },
    pipes: {
      cards: [
        'Dreh die Kacheln, bis das Wasser von der Quelle zu allen Kacheln fließt.',
        'Verbinde die Rohrenden. Oben und unten führen keine Rohre vom Brett. Fang dort an.',
        'Weniger Drehungen bringen mehr ein.',
      ],
      mouse: [['Klick', 'eine Kachel drehen']],
      keys: [
        ['←↑↓→', 'bewegen'],
        ['Enter', 'drehen'],
        ['N', 'neues Feld'],
      ],
      touch: [['Tippen', 'eine Kachel drehen']],
    },
    nonogram: {
      cards: [
        'Lies die Hinweise der Reihe nach. Jede Zahl steht für die Länge eines ausgemalten Blocks.',
        'Zwischen zwei Blöcken bleibt mindestens ein Feld frei. Kreuze sind freiwillig. Noch ein Kreuz löscht die Markierung.',
        'Nach drei falsch bemalten Feldern ist Schluss. Radierte Fehler zählen nicht.',
      ],
      mouse: [
        ['Klicken oder ziehen', 'gewähltes Werkzeug benutzen'],
        ['Rechtsklick', 'einmal zwischen Malen und Streichen wechseln'],
      ],
      keys: [
        ['←↑↓→', 'bewegen'],
        ['Enter', 'gewähltes Werkzeug benutzen'],
        ['X', 'Kreuz setzen oder entfernen'],
        ['N', 'neues Bild'],
      ],
      touch: [
        ['Tippen', 'gewähltes Werkzeug benutzen'],
        ['Halten', 'einmal zwischen Malen und Streichen wechseln'],
      ],
    },
    arrows: {
      cards: [
        'Schick alle Pfeile vom Brett. Die Spitze zeigt die Richtung.',
        'Mach erst den Weg frei. Ein Zusammenstoß kann die Kette unterbrechen.',
        'Schick einen gerade befreiten Pfeil los, um die Kette fortzusetzen. Jedes Glied bringt mehr ein.',
      ],
      mouse: [['Klick', 'losschicken']],
      keys: [
        ['←↑↓→', 'bewegen'],
        ['Enter', 'losschicken'],
        ['N', 'neues Feld'],
      ],
      touch: [['Tippen', 'losschicken']],
    },
    password: {
      cards: [
        'Errate die Reihenfolge der Spiele. Eins pro Platz, keines doppelt. Knackst du das Schloss, erledigen die Agenten dieser Spiele einen ganzen Berg Arbeit auf einmal.',
        'Gib deinen Tipp ab. Jetzt brauchst du in jedem gewählten Spiel einen Sieg. Lass die Agenten ran oder öffne ein Spielfeld und komm ihnen zuvor.',
        'Das Schloss verrät, wie viele Spiele richtig sitzen und wie viele woanders hingehören. Welche genau? Netter Versuch.',
      ],
      mouse: [
        ['Klick', 'erst einen Platz wählen, dann ein Spiel'],
        ['Ziehen', 'ein Spiel verschieben'],
        ['Klick auf ein Feld', 'öffnen und selbst gewinnen'],
      ],
      keys: [
        ['digits', 'ein Spiel einsetzen'],
        ['←→', 'einen Platz wählen'],
        ['Enter', 'ausprobieren'],
        ['Rücktaste / Entf', 'Spiel entfernen'],
        ['N', 'nach dem Knacken zum nächsten Schloss'],
      ],
      touch: [
        ['Tippen', 'erst einen Platz wählen, dann ein Spiel'],
        ['Auf ein Feld tippen', 'öffnen und selbst gewinnen'],
      ],
    },
    reversi: {
      cards: [
        'Schließe gegnerische Steine zwischen deinem neuen Stein und einem deiner anderen ein. In gerader Linie, auch diagonal.',
        'Alle eingeschlossenen Steine drehen sich um. Wer nicht ziehen kann, setzt automatisch aus. Können beide nicht mehr ziehen, gewinnt die Seite mit mehr Steinen.',
        'Jeder deiner Steine bringt dir den Verdienst des Gegners für eine Sekunde. Bei einem Sieg kassierst du für das ganze Brett, sogar für die leeren Felder.',
      ],
      mouse: [
        ['Klick', 'einen Stein legen'],
        ['Darüberfahren', 'sehen, was sich umdreht'],
      ],
      keys: [
        ['←↑↓→', 'bewegen'],
        ['Enter', 'einen Stein legen'],
        ['N', 'nächstes Brett'],
      ],
      touch: [['Tippen', 'einen Stein legen']],
    },
    life: {
      cards: [
        'Eine Zelle reicht zum Starten. Wähle sie mit derselben Farbe erneut aus, um sie zu entfernen. Mit einer anderen färbst du sie um.',
        'Eine Zelle braucht zwei oder drei Nachbarn. Sonst stirbt sie an Einsamkeit oder Platzmangel. Auf einem leeren Feld mit genau drei Nachbarn entsteht neues Leben.',
        'Wer 100 Schritte überlebt, kann den Agenten seines Spiels helfen. Ist die neue Truppe mindestens so groß wie die alte, spart sie sich das Vorstellungsgespräch und legt gleich los.',
      ],
      mouse: [
        ['Klick', 'Zelle setzen, umfärben oder entfernen. Im laufenden Spiel zurück zum Anfang'],
      ],
      keys: [
        ['←↑↓→', 'bewegen'],
        ['digits', 'eine Farbe wählen'],
        ['Enter', 'Zelle setzen, umfärben oder entfernen. Im laufenden Spiel zurück zum Anfang'],
        ['S', 'leben lassen oder anhalten'],
      ],
      touch: [
        ['Tippen', 'Zelle setzen, umfärben oder entfernen. Im laufenden Spiel zurück zum Anfang'],
      ],
    },
  },
}

export default words
