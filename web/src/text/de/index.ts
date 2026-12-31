import type { Play } from '../../engine/games'
import type { GameId, SaveProblem, Upgrade } from '../../engine/protocol'
import type { Effect, Sold, Text } from '../en'
import { amount, count, duration, price, times } from '../format'

export const multiplies =
  (what: string): Effect =>
  (now, next) =>
    `×${times(now)} → ×${times(next)} ${what}`
const crew: Effect = (now, next) =>
  now === 0 ? 'Spielt allein, Tag und Nacht' : `${now} → ${next} Agenten`
const pace: Effect = (now, next) => `${times(now)} → ${times(next)} Züge pro Sekunde`
/** For upgrades whose every level is different. */
const levels =
  (...each: string[]): Effect =>
  (now) =>
    each[now] ?? ''
const repeats = (count: number) => (count === 1 ? 'einmal' : `${count}\u00a0Mal`)
const every = (moves: number) =>
  moves < 1
    ? `alle ${times(1 / moves)} s`
    : `${moves === 1 ? 'einmal' : `${times(moves)}\u00a0Mal`} pro Sekunde`

const crewName = 'Agenten starten'
const paceName = 'Schnellere Agenten'
const smarter = 'Deine Agenten sind jetzt schlauer. Dein Copilot lernt das Gleiche.'

/** What halves a streak, in the games where something does. */
const halves: Partial<Record<GameId, string>> = {
  mines: 'Eine Mine sprengt die Hälfte weg.',
  sudoku: 'Ein verpatztes Gitter halbiert die Serie, ganz leise.',
  nonogram: 'Ein verpatztes Bild halbiert die Serie. Kunst ist grausam.',
}

const upgrades: Record<Upgrade, Sold> = {
  minesYield: { name: 'Reinerer Quarz', effect: multiplies('Sand') },
  minesCrew: { name: crewName, effect: crew },
  minesPace: { name: paceName, effect: pace },
  minesLogic: {
    name: 'Logik beibringen',
    effect: levels(
      'Agenten lesen eine Zahl nach der anderen',
      'Agenten vergleichen zwei Zahlen',
      'Agenten raten, wo es am sichersten ist',
    ),
    tip: smarter,
  },
  minesChord: {
    name: 'Rundum graben',
    effect: () => 'Gräbt auf einmal rund um eine Zahl',
    tip: 'Markiere die Minen einer Zahl und grab dann die Zahl selbst an. Der Rest drum herum öffnet sich.',
  },
  minesFlags: {
    name: 'Autoflagge',
    effect: () => 'Klare Minen bekommen ihre Flagge von allein',
    tip: 'Sind um eine Zahl nur noch Minen übrig, werden sie für dich markiert.',
  },
  minesChain: {
    name: 'Siegesserie',
    effect: () => 'Siege in Folge bringen bis zu ×3',
    tip: 'Siege häufen jetzt Beute an. Sichere sie rechtzeitig: Eine Mine kostet alles.',
  },
  minesPlots: {
    name: 'Größere Felder',
    effect: levels(
      'Mittlere Felder, für dich und die Agenten',
      'Große Felder, für dich und die Agenten',
      'Riesige Felder, für dich und die Agenten',
      'Expertenfelder (16 × 30), für dich und die Agenten',
    ),
    tip: (at) => `Wähl ${at} die Größe. Für die Agenten wählst du sie extra.`,
  },
  minesFuse: {
    name: 'Ersatzzünder',
    effect: (_, next) => `Übersteh ${next === 1 ? 'eine Mine' : `${next} Minen`} auf jedem Feld`,
    tip: 'Triffst du eine Mine, wird sie zur Flagge. Klappt auf jedem Feld von Neuem.',
  },
  minesOpening: {
    name: 'Vorsprung',
    effect: (_, next) =>
      `Felder beginnen mit ${next === 1 ? 'einer offenen Stelle' : `${next} offenen Stellen`}`,
    tip: 'Jedes neue Feld ist jetzt zum Teil schon offen.',
  },
  minesSweep: {
    name: 'Autograben',
    effect: () => 'Klar sichere Kästchen öffnen sich allein',
    tip: 'Was eine einzige Zahl beweist, geschieht jetzt von selbst. Die kniffligen Stellen gehören dir.',
  },
  minesHelper: {
    name: 'Copilot',
    effect: (_, next) => `Macht für dich sichere Züge, ${every(next)}`,
    tip: 'Er spielt dein Feld, solange diese Seite offen ist, und weiß, was deine Agenten wissen.',
  },
  minesVeins: {
    name: 'Kristalle',
    effect: (_, next) =>
      next === 1 ? 'Ein Kristall je Feld zahlt sofort' : `${next} Kristalle je Feld zahlen sofort`,
    tip: 'Kristalle glitzern. Sie sind sicher und zahlen, sobald du sie ausgräbst.',
  },
  minesBlast: {
    name: 'Dynamit',
    effect: (_, next) => `Sprengt 3 × 3 Kästchen, ${repeats(next)} je Feld`,
    tip: 'Wähl Sprengen und dann ein Kästchen. Getroffene Minen werden zu Flaggen.',
    key: 'B',
  },
  minesDensity: {
    name: 'Minen nach Wahl',
    effect: () => 'Wenige, oder viele für mehr Sand',
    tip: 'Wenige Minen gehen schnell, viele zahlen mehr. Raten musst du weiterhin nie.',
  },
  minesNext: {
    name: 'while (true)',
    effect: () => 'Dein Copilot beginnt das nächste Feld',
    tip: 'Dein Copilot geht jetzt von Feld zu Feld und sichert volle Serien.',
  },
  mergeDesk: { name: '2048 öffnen', effect: () => 'Ein neues Spiel, das Silizium bringt' },
  mergeYield: { name: 'Heißerer Ofen', effect: multiplies('Silizium') },
  mergeCrew: { name: crewName, effect: crew },
  mergePace: { name: paceName, effect: pace },
  mergeLogic: {
    name: 'Strategie beibringen',
    effect: levels(
      'Agenten schieben Kacheln in eine Ecke',
      'Agenten probieren jeden Zug erst aus',
      'Agenten planen die nächste Kachel ein',
      'Agenten denken weiter, wenn es eng wird',
    ),
    tip: smarter,
  },
  mergeGrid: {
    name: '5 × 5 Felder',
    effect: () => 'Weit höhere Kacheln, für dich und die Agenten',
    tip: 'Dein nächstes Brett hat 25 Felder. Auch die Agenten wechseln, sobald sie ein neues beginnen.',
  },
  mergeUndo: {
    name: 'Rückgängig',
    effect: levels(
      'Nimm einen Zug zurück',
      'Nimm 3 Züge je Brett zurück',
      'Nimm 9 Züge je Brett zurück',
    ),
    tip: (at) => `Einen Zug bereut? Nimm ihn ${at} mit dem Knopf zurück.`,
    key: 'U',
  },
  mergeCombo: {
    name: 'Combo',
    effect: () => 'Verbinde bei jedem Zug, für bis zu ×3',
    tip: 'Jeder Zug, der Kacheln verbindet, hebt die Combo. Einer ohne halbiert sie.',
  },
  mergeHammer: {
    name: 'Hammer',
    effect: (_, next) => `Zerschlag ${next === 1 ? 'eine Kachel' : `${next} Kacheln`} je Brett`,
    tip: 'Wähl den Hammer und dann die Kachel, die dir im Weg ist.',
    key: 'H',
  },
  mergeSeeds: {
    name: 'Größere Kacheln',
    effect: (now, next) =>
      `Du und die Agenten beginnt mit ${2 ** (next + 1)} statt ${2 ** (now + 1)}`,
    tip: 'Alle Kacheln haben sich verdoppelt, und neue fangen ab jetzt höher an.',
  },
  mergeRescue: {
    name: 'Garbage Collector',
    effect: (_, next) => `Volle Bretter gehen weiter, ${repeats(next)}`,
    tip: 'Geht nichts mehr, verschwindet die kleinere Hälfte der Kacheln und du spielst weiter.',
  },
  mergeHelper: {
    name: 'Copilot',
    effect: (_, next) => `Schiebt, wenn du pausierst, ${every(next)}`,
    tip: 'Halt zwei Sekunden still und er übernimmt. Mit jedem Zug holst du dir die Kontrolle zurück.',
  },
  mergeWild: {
    name: 'Joker',
    effect: () => 'Manche Kacheln sind Sterne und vertragen sich mit fast jeder Zahl',
    tip: 'Ein Stern verbindet sich mit jeder Zahl bis zu seiner Grenze, aber nie mit einem anderen Stern. Starallüren eben.',
  },
  mergeNext: {
    name: 'while (true)',
    effect: () => 'Dein Copilot kauft das nächste Brett',
    tip: 'Dein Copilot geht jetzt von Brett zu Brett, solange Sand da ist.',
  },
  towerDesk: { name: 'Hanoi öffnen', effect: () => 'Ein neues Spiel, das Chips bringt' },
  towerCrew: { name: crewName, effect: crew },
  towerPace: { name: paceName, effect: pace },
  towerDisks: {
    name: 'Höhere Türme',
    effect: (now, next) => `${now} → ${next} Scheiben, für dich und die Agenten`,
  },
  towerPeg: {
    name: 'Vierter Stab',
    effect: () => 'Weit weniger Züge, für dich und die Agenten',
    tip: 'Dein nächster Turm hat einen Stab mehr. 10 Scheiben brauchen 49 Züge statt 1023.',
  },
  towerUndo: {
    name: 'Rückgängig',
    effect: () => 'Nimm so viele Züge zurück, wie du willst',
    tip: 'Züge, die du zurücknimmst, zählen nicht.',
    key: 'U',
  },
  towerGuide: {
    name: 'Wegweiser',
    effect: () => 'Pfeile zeigen den besten nächsten Zug',
    tip: 'Heb an, wo der Pfeil nach oben zeigt, und leg ab, wo er nach unten zeigt.',
  },
  towerFlawless: {
    name: 'Makellos',
    effect: () => 'Perfekte Türme in Folge bringen bis zu ×3',
    tip: 'Mit den wenigsten Zügen steigt der Bonus. Ein Zug zu viel setzt ihn zurück.',
  },
  towerGrip: {
    name: 'Stapelverarbeitung',
    effect: (_, next) => `Du und die Agenten bewegt ${next} Scheiben auf einmal`,
    tip: 'Ab dem nächsten Turm reisen Scheiben in Blöcken. Deine Agenten machen es genauso.',
  },
  towerHelper: {
    name: 'Copilot',
    effect: (_, next) => `Zieht, wenn du pausierst, ${every(next)}`,
    tip: 'Halt zwei Sekunden still und er übernimmt, immer mit dem besten Zug.',
  },
  towerLoose: {
    name: 'Force-Push',
    effect: (_, next) => `Leg eine Scheibe auf eine kleinere, ${repeats(next)}`,
    tip: 'Probier es: Leg eine Scheibe auf eine kleinere. Weniger Züge als die wenigsten zahlen extra.',
  },
  towerNext: {
    name: 'while (true)',
    effect: () => 'Dein Copilot baut den nächsten Turm auf',
    tip: 'Dein Copilot geht jetzt von Turm zu Turm.',
  },
  snakeDesk: { name: 'Snake öffnen', effect: () => 'Ein neues Spiel, das Ladung bringt' },
  snakeYield: { name: 'Schnellladen', effect: multiplies('Ladung') },
  snakeCrew: { name: crewName, effect: crew },
  snakePace: { name: paceName, effect: pace },
  snakeLogic: {
    name: 'Voraussicht beibringen',
    effect: levels(
      'Agenten meiden enge Ecken',
      'Agenten lassen sich immer einen Ausweg',
      'Agenten füllen das ganze Gehege',
    ),
    tip: smarter,
  },
  snakeCourt: {
    name: 'Größere Gehege',
    effect: (now, next) => `${now} × ${now} → ${next} × ${next} Kästchen, für dich und die Agenten`,
    tip: 'Ab dem nächsten Lauf ist mehr Platz, und jeder Bissen bringt mehr.',
  },
  snakeSpeed: {
    name: 'Mehr Tempo',
    effect: levels('Wähl Schnell, das ×1,4 bringt', 'Wähl Irrwitzig, das ×2 bringt'),
    tip: (at) => `Wähl ${at} das Tempo, wann immer du willst.`,
  },
  snakeFood: {
    name: 'Nachschlag',
    effect: (_, next) => `${next + 1} Stück Futter auf einmal in deinem Gehege`,
    tip: 'Es liegt jetzt mehr Futter herum, der nächste Bissen ist also nie weit.',
  },
  snakeGold: {
    name: 'Goldenes Futter',
    effect: () => 'Alle paar Bissen ein Stern, der ×5 bringt',
    tip: 'Sterne zählen wie fünf Bissen, bleiben aber nicht lange.',
  },
  snakeBrake: {
    name: 'Haltepunkt',
    effect: (_, next) => `Hält kurz vor dem Crash an, ${repeats(next)} je Lauf`,
    tip: 'Deine Schlange hält im letzten Moment an. Lass dir Zeit und such dir einen Ausweg.',
  },
  snakeSkin: {
    name: 'Crash-Recovery',
    effect: (_, next) => `Ein Crash kostet den halben Schwanz, ${repeats(next)} je Lauf`,
    tip: 'Du verlierst den halben Schwanz, aber es geht weiter, und Bissen bringen so viel wie zuvor.',
  },
  snakeHelper: {
    name: 'Copilot',
    effect: (_, next) => `Lenkt, wenn du pausierst, ${every(next)}`,
    tip: 'Halt zwei Sekunden still und er übernimmt. Mit jeder Wendung holst du dir die Kontrolle zurück.',
  },
  snakeOpen: {
    name: 'Überlauf',
    effect: () => 'Auf einer Seite hinaus, auf der anderen herein',
    tip: 'Die Wände sind jetzt offen. Nur dein eigener Schwanz kann dich aufhalten.',
  },
  snakeReach: {
    name: 'Prefetch',
    effect: (_, next) => `Schnappt Futter ${next === 1 ? 'ein' : next} Kästchen voraus`,
    tip: 'Futter direkt vor dir gehört dir, bevor du dort bist.',
  },
  snakeNext: {
    name: 'while (true)',
    effect: () => 'Dein Copilot beginnt den nächsten Lauf',
    tip: 'Dein Copilot geht jetzt von Lauf zu Lauf.',
  },
  plug: {
    name: 'Stecker',
    effect: (_, next) =>
      next === 1 ? 'Agenten oder Felder mit Ladung betreiben' : `${next} Dinge zugleich am Strom`,
    tip: 'Die anderen Spiele haben jetzt einen Schalter bei ihren Agenten und ihrem Feld. Probier einen aus.',
  },
  voltage: {
    name: 'Spannung',
    effect: (now, next) =>
      now ? `Am Strom: ×${times(now)} → ×${times(next)}` : 'Was am Strom hängt, schafft mehr',
    tip: 'Was am Strom hängt, schafft mit der gleichen Ladung mehr.',
  },
  surge: {
    name: 'Turbo',
    effect: (_, next) => `Ein Spiel bringt eine Weile ×${times(next)}`,
    tip: 'Wähl in jedem anderen Spiel, wie lange. Eigene Felder und Agenten dieses Spiels bringen dann mehr.',
    key: 'C',
  },
  nights: {
    name: 'Uptime',
    effect: (now, next) => `Agenten laufen ohne dich weiter: ${now} → ${next} h`,
  },
  overtime: { name: 'Mehr Kerne', effect: multiplies('Tempo für alle Agenten') },
  calendar: { name: 'Mooresches Gesetz', effect: multiplies('für alles') },
  queue: {
    name: 'Warteschlange',
    effect: (now, next) => (now === 0 ? 'Kauft, sobald es reicht' : `${now} → ${next} Plätze`),
    tip: 'Tipp an, was noch zu teuer ist. Es wird gekauft, sobald es reicht, auch wenn du weg bist. Upgrades bleiben für die nächste Stufe in der Schlange.',
  },
  habits: {
    name: 'Dotfiles',
    effect: () => 'Werkzeuge, die du schon hattest, kommen von selbst zurück',
    tip: 'Jede Version holt dir jetzt deine Werkzeuge zurück, sobald es reicht. Das hier bleibt für immer.',
  },
  sudokuDesk: { name: 'Sudoku', effect: () => 'Bringt Tokens' },
  sudokuYield: { name: 'Besserer Tokenizer', effect: multiplies('Tokens') },
  sudokuCrew: { name: crewName, effect: crew },
  sudokuPace: { name: paceName, effect: pace },
  sudokuMarks: {
    name: 'Notizen',
    effect: () => 'Jedes Feld zeigt, was noch hineinpasst',
    tip: 'Kleine Ziffern zeigen, was möglich ist. Mit Streichen entfernst du selbst eine.',
    key: 'X',
  },
  sudokuLast: {
    name: 'Autovervollständigung',
    effect: () => 'Die letzte Lücke in Zeile, Spalte oder Block füllt sich allein',
    tip: 'Bleibt in Zeile, Spalte oder Block nur eine Lücke, schließt sie sich von selbst.',
  },
  sudokuGrids: {
    name: 'Größere Gitter',
    effect: levels('6 × 6, für dich und die Agenten', '9 × 9, für dich und die Agenten'),
    tip: (at) => `Wähl ${at} die Größe. Große Gitter bringen weit mehr.`,
  },
  sudokuEraser: {
    name: 'Radiergummi',
    effect: (_, next) => `Erlaubt ${next === 1 ? 'einen' : next} Fehler mehr je Gitter`,
    tip: 'Sonst ist beim dritten Fehler Schluss. Wegradierte zählen nicht mit und kosten auch nichts.',
  },
  sudokuHouse: {
    name: 'Full House',
    effect: () => 'Jede volle Zeile, Spalte und jeder Block zahlt sofort',
    tip: 'Mach mit einer Ziffer mehrere auf einmal voll. Das bringt weit mehr als eins nach dem anderen.',
  },
  sudokuGrades: {
    name: 'Schwerere Gitter',
    effect: levels(
      'Knifflige Gitter bringen mehr',
      'Schwere Gitter bringen mehr',
      'Teuflische Gitter bringen am meisten',
    ),
    tip: (at) => `Wähl ${at}, wie schwer Gitter mit 9 × 9 sind. Raten musst du weiterhin nie.`,
  },
  sudokuHelper: {
    name: 'Copilot',
    effect: (_, next) => `Schreibt Ziffern für dich, ${every(next)}`,
    tip: 'Er arbeitet an deinem Gitter, solange diese Seite offen ist, mit allem, was du erforscht hast.',
  },
  sudokuDominoes: {
    name: 'Tab, Tab, Tab',
    effect: () => 'Felder mit nur einer Möglichkeit füllen sich allein',
    tip: 'Eine gute Ziffer kann jetzt eine ganze Reihe anderer auslösen.',
  },
  sudokuStamp: {
    name: 'Alle ersetzen',
    effect: (_, next) => `Schreibt eine Ziffer überall hin, ${repeats(next)} je Gitter`,
    tip: 'Wähl Alle und dann eine Ziffer. Jedes ihrer Felder wird auf einmal gefüllt.',
    key: 'S',
  },
  sudokuNext: {
    name: 'while (true)',
    effect: () => 'Dein Copilot beginnt das nächste Gitter',
    tip: 'Dein Copilot geht jetzt von Gitter zu Gitter.',
  },
  studyLines: {
    name: 'Attention',
    effect: () => 'Logik-Agenten bringen ×2 und werden in Sudoku besser',
  },
  studyPairs: {
    name: 'Reflexion',
    effect: () => 'Logik-Agenten bringen ×2 und werden in Sudoku besser',
  },
  studyWings: {
    name: 'Baumsuche',
    effect: () => 'Logik-Agenten bringen ×2 und werden in Sudoku besser',
  },
  studyPractice: { name: 'Mechanische Tastatur', effect: multiplies('für eigene Felder') },
  studyTempo: { name: 'Geringe Latenz', effect: multiplies('Tempo für Copiloten') },
  studyOffices: {
    name: 'Subagenten',
    effect: (now, next) => `${next - now} Agenten mehr für jedes Spiel`,
  },
  studyShifts: { name: 'Parallelisierung', effect: multiplies('Tempo für alle Agenten') },
  studyReviews: { name: 'Destillation', effect: multiplies('aus jedem Parameter') },
  pipesDesk: { name: 'Rohre', effect: () => 'Bringt Bandbreite' },
  pipesYield: { name: 'Dickere Rohre', effect: multiplies('Bandbreite') },
  pipesCrew: { name: crewName, effect: crew },
  pipesPace: { name: paceName, effect: pace },
  pipesLogic: {
    name: 'Routing beibringen',
    effect: levels(
      'Agenten arbeiten sich vom Rand nach innen',
      'Agenten drehen nur, was eindeutig passt',
      'Agenten sehen das ganze Feld auf einmal',
    ),
    tip: 'Deine Agenten verschwenden jetzt weniger Drehungen.',
  },
  pipesTurn: {
    name: 'Vollduplex',
    effect: () => 'Kacheln drehen sich auch nach links',
    tip: 'Rechtsklick oder lang drücken dreht eine Kachel nach links.',
    key: 'Q',
  },
  pipesSnug: {
    name: 'Plug and Play',
    effect: () => 'Neben Wasser dreht sich von selbst, was eindeutig passt',
    tip: 'Führ Wasser an eine Kachel. Passt sie nur auf eine Art, dreht sie sich von selbst, und vielleicht auch die nächste. Was du zuletzt gedreht hast, stellt niemand infrage.',
  },
  pipesWorks: {
    name: 'Größere Netze',
    effect: levels(
      '7 × 9, für dich und die Agenten',
      '9 × 11, für dich und die Agenten',
      '11 × 15, für dich und die Agenten',
    ),
    tip: (at) => `Wähl ${at} die Größe. Große Netze bringen weit mehr.`,
  },
  pipesThrift: {
    name: 'Code Golf',
    effect: () => 'Weniger Drehungen als nötig bringen bis zu ×2',
    tip: 'Was ein Werkzeug für dich dreht, zählt nicht. Spar so viele Drehungen, wie du kannst.',
  },
  pipesPressure: {
    name: 'Burst',
    effect: () => 'Wasser, das in viele Kacheln schießt, zahlt sofort',
    tip: 'Bereite hinter einer Kachel alles vor und dreh sie zuletzt.',
  },
  pipesPatch: {
    name: 'Patches',
    effect: (_, next) =>
      next === 1 ? 'Eine Kachel darf trocken bleiben' : `${next} Kacheln dürfen trocken bleiben`,
    tip: 'Ein Feld ist fertig, auch wenn noch eine oder zwei Kacheln trocken sind.',
  },
  pipesRubber: {
    name: 'Adapter',
    effect: (_, next) => `Passt überall, ${repeats(next)} je Feld`,
    tip: 'Wähl Adapter und dann eine Kachel. Sie nimmt Wasser von allen Seiten auf.',
    key: 'R',
  },
  pipesHelper: {
    name: 'Copilot',
    effect: (_, next) => `Dreht Kacheln für dich, ${every(next)}`,
    tip: 'Er arbeitet an deinem Feld, solange diese Seite offen ist. Passt eine Kachel auf mehrere Arten, hält er manchmal kurz inne und tut, als würde er nachdenken.',
  },
  pipesNext: {
    name: 'while (true)',
    effect: () => 'Dein Copilot beginnt das nächste Feld',
    tip: 'Dein Copilot geht jetzt von Feld zu Feld.',
  },
  main: {
    name: 'Pipeline',
    effect: (now, next) =>
      now === 0
        ? 'Verbindet drei Spiele, damit Agenten einander helfen'
        : `${now} → ${next} Spiele`,
    tip: 'Jeder Agent weiter vorn hebt den Ertrag der Spiele dahinter. Setz ans Ende, was du am meisten brauchst.',
  },
  nonogramDesk: { name: 'Nonogramm', effect: () => 'Bringt Pixel' },
  nonogramYield: { name: 'Höhere Auflösung', effect: multiplies('Pixel') },
  nonogramCrew: { name: crewName, effect: crew },
  nonogramPace: { name: paceName, effect: pace },
  nonogramLogic: {
    name: 'Zeichnen beibringen',
    effect: levels(
      'Agenten gehen dorthin, wo sich etwas getan hat',
      'Agenten beginnen, wo die Zahlen am meisten verraten',
      'Agenten malen mit jedem Strich zwei Kästchen',
    ),
    tip: smarter,
  },
  nonogramCrosses: {
    name: 'Kreuze',
    effect: () => 'Fertige Zeilen und Spalten streichen den Rest',
    tip: 'Hat eine Zeile oder Spalte all ihre Farbe, bekommt der Rest seine Kreuze.',
  },
  nonogramSizes: {
    name: 'Größere Bilder',
    effect: levels(
      '8 × 8 für dich und die Agenten, mit neuen Reihen zum Aufhängen',
      '10 × 10 für dich und die Agenten, mit neuen Reihen zum Aufhängen',
      '15 × 15 für dich und die Agenten, mit einer neuen Reihe zum Aufhängen',
    ),
    tip: (at) => `Wähl ${at} die Größe. Große Bilder bringen weit mehr.`,
  },
  nonogramEraser: {
    name: 'Radiergummi',
    effect: (_, next) => `Erlaubt ${next === 1 ? 'einen' : next} Fehler mehr je Bild`,
    tip: 'Sonst ist beim dritten Fehler Schluss. Wegradierte zählen nicht mit und kosten auch nichts.',
  },
  nonogramLines: {
    name: 'Bildzeilen',
    effect: () => 'Jede fertige Zeile und Spalte zahlt sofort',
    tip: 'Mach mit einem Kästchen mehrere fertig. Das bringt weit mehr als eine nach der anderen.',
  },
  nonogramRunning: {
    name: 'Füllwerkzeug',
    effect: () => 'Farbe läuft weiter, wo es eindeutig ist',
    tip: 'Ein Kästchen malt jetzt mit, was in seiner Zeile und Spalte sicher ist.',
  },
  nonogramStart: {
    name: 'Seed',
    effect: (_, next) =>
      next === 1 ? 'Eine Linie ist schon gemalt' : `${next} Linien sind schon gemalt`,
    tip: 'Bei jedem Bild sind ein paar Zeilen oder Spalten schon fertig.',
  },
  nonogramRoller: {
    name: 'Farbrolle',
    effect: (_, next) => `Malt eine ganze Linie, ${repeats(next)} je Bild`,
    tip: 'Wähl Rolle und dann die Zahlen einer Zeile oder Spalte.',
    key: 'R',
  },
  nonogramHelper: {
    name: 'Copilot',
    effect: (_, next) => `Malt Kästchen für dich, ${every(next)}`,
    tip: 'Er arbeitet an deinem Bild, solange diese Seite offen ist, überall, wo die Zahlen es hergeben.',
  },
  nonogramNext: {
    name: 'while (true)',
    effect: () => 'Dein Copilot beginnt das nächste Bild',
    tip: 'Dein Copilot geht jetzt von Bild zu Bild.',
  },
  arrowsDesk: { name: 'Pfeile', effect: () => 'Bringt Signale' },
  arrowsYield: { name: 'Signalverstärkung', effect: multiplies('Signale') },
  arrowsCrew: { name: crewName, effect: crew },
  arrowsPace: { name: paceName, effect: pace },
  arrowsLogic: {
    name: 'Weitsicht beibringen',
    effect: levels(
      'Agenten schauen, ob der Weg frei ist',
      'Agenten folgen einer Kette, sobald sie beginnt',
      'Agenten räumen erst den Weg für eine lange Kette',
    ),
    tip: smarter,
  },
  arrowsTrace: {
    name: 'Stacktrace',
    effect: () => 'Zeigt, welche Pfeile wegkönnen',
    tip: 'Farbige Pfeile haben freie Bahn.',
  },
  arrowsSizes: {
    name: 'Größere Felder',
    effect: levels(
      '7 × 8, für dich und die Agenten',
      '9 × 11, für dich und die Agenten',
      '12 × 15, für dich und die Agenten',
    ),
    tip: (at) => `Wähl ${at} die Größe. Große Felder bringen weit mehr.`,
  },
  arrowsFlush: {
    name: 'Flush',
    effect: () => 'Steht kein Pfeil mehr im Weg, fliegen alle los',
    tip: 'Lös den letzten Knoten, und der Rest geht von allein.',
  },
  arrowsGrace: {
    name: 'Soft Fail',
    effect: (_, next) =>
      `${next === 1 ? 'Ein Fehltipp' : `${next} Fehltipps`} je Feld ${next === 1 ? 'bricht' : 'brechen'} keine Kette`,
    tip: 'Tippst du anfangs auf blockierte Pfeile, bleibt die Kette heil.',
  },
  arrowsChain: {
    name: 'Endrekursion',
    effect: (now, next) =>
      `Jedes Glied bringt +${100 + 50 * now}\u00a0% → +${100 + 50 * next}\u00a0%`,
    tip: 'Lange Ketten bringen jetzt weit mehr. Schau voraus, bevor du eine beginnst.',
  },
  arrowsBuffer: {
    name: 'Puffer',
    effect: (_, next) =>
      next === 1
        ? 'Auch ein Pfeil, der einen Zug früher frei wurde, setzt die Kette fort'
        : `Auch einer, der ${next} Züge früher frei wurde`,
    tip: 'Verpasst du ein Glied, kannst du es mit dem nächsten Zug noch aufnehmen.',
  },
  arrowsForce: {
    name: 'Override',
    effect: (_, next) => `Schickt einen blockierten Pfeil los, ${repeats(next)} je Feld`,
    tip: 'Wähl Override und dann irgendeinen Pfeil. Die Kette bricht dabei nie.',
    key: 'R',
  },
  arrowsHelper: {
    name: 'Copilot',
    effect: (_, next) => `Schickt Pfeile für dich los, ${every(next)}`,
    tip: 'Er arbeitet an deinem Feld, solange diese Seite offen ist, und folgt deinen Ketten.',
  },
  arrowsNext: {
    name: 'while (true)',
    effect: () => 'Dein Copilot beginnt das nächste Feld',
    tip: 'Dein Copilot geht jetzt von Feld zu Feld.',
  },
  hooks: {
    name: 'Hooks',
    effect: (now, next) =>
      now === 0 ? 'Deine eigene Regel: Wenn dies passiert, tu das' : `${now} → ${next} Hooks`,
    tip: 'Schreib sie auf dieser Seite. Sie wirken in jedem Spiel, auch wenn du weg bist.',
  },
  hookEffects: {
    name: 'Tool Use',
    effect: levels(
      'Hooks können Agenten Überstunden machen lassen',
      'Hooks können einen Turbo starten',
      'Hooks können einkaufen gehen',
      'Hooks können deinen Kontext auffrischen',
      'Hooks können eine neue Version trainieren',
    ),
    tip: 'Deine Hooks können etwas Neues. Löst einer den nächsten aus, ist der stärker.',
  },
  hookEvents: {
    name: 'Event-Listener',
    effect: levels(
      'Hooks merken, wenn Agenten gewinnen',
      'Hooks merken fünf Siege in Folge',
      'Hooks merken einen Turbo',
      'Hooks merken, was gekauft wird',
      'Hooks merken, wenn du zurückkommst',
      'Hooks merken eine neue Version',
    ),
    tip: 'Deine Hooks können auf etwas Neues warten. Was selten ist, wirkt weit stärker.',
  },
  hookGain: { name: 'Verstärker', effect: multiplies('für jeden Hook') },
  hookRelay: {
    name: 'Repeater',
    effect: (now, next) =>
      `+${times(now * 100)}\u00a0% → +${times(next * 100)}\u00a0% für jeden Hook davor`,
  },
  mainStrength: {
    name: 'Durchsatz',
    effect: (now, next) =>
      `+${times(now * 100)}\u00a0% → +${times(next * 100)}\u00a0% für jeden Agenten weiter vorn`,
  },
  passwordDesk: { name: 'Passwort', effect: () => 'Zahlt aus, was seine Spiele bringen' },
  passwordNotes: {
    name: 'Notizen',
    effect: () => 'Streichen, was nicht sein kann, und zählen den Rest',
    tip: 'Wähl einen Platz, und jedes Spiel, das dort nicht sein kann, ist durchgestrichen. Darauf bestehen darfst du trotzdem.',
  },
  passwordFill: {
    name: 'Ausfüllhilfe',
    effect: () => 'Setzt einen Code ein, der noch stimmen kann',
    tip: (at) =>
      `Ratlos? Der Knopf ${at} füllt die leeren Plätze mit Spielen, die noch stimmen können. Was du gewählt hast, bleibt stehen, solange das Sinn ergibt.`,
    key: 'F',
  },
  passwordSizes: {
    name: 'Stärkere Passwörter',
    effect: levels(
      '3 Plätze, 6 Spiele zur Auswahl',
      '4 Plätze, 6 Spiele zur Auswahl',
      '4 Plätze, 8 Spiele zur Auswahl',
      '5 Plätze, 8 Spiele zur Auswahl',
    ),
    tip: 'Schwerer zu erraten, aber es liegt auch mehr dahinter. Hast du an diesem Schloss schon etwas probiert, wird erst das nächste stärker.',
  },
  passwordSticky: {
    name: 'Klebezettel',
    effect: () => 'Ein Spiel jedes Passworts steht darauf',
    tip: 'Er klebte unter der Tastatur, wo sonst. Der Platz mit dem Zettel stimmt, also lass ihn in Ruhe.',
  },
  passwordHelper: {
    name: 'Codeknacker',
    effect: () => 'Knackt Schlösser von allein',
    tip: 'Er macht weiter, egal, wo du bist. Knackst du ein Schloss, bevor er etwas probiert, liegt viermal so viel dahinter.',
  },
  reversiDesk: { name: 'Reversi', effect: () => 'Zahlt aus, was die letzte Version gemacht hat' },
  reversiHint: {
    name: 'Zweite Meinung',
    effect: () => 'Zeigt, wo diese Version legen würde',
    tip: 'Der gestrichelte Ring ist ihr Vorschlag. Sie ist sich immer sicher und hat manchmal recht.',
  },
  reversiUndo: {
    name: 'Rückgängig',
    effect: levels('Nimm einen Zug je Brett zurück', 'Nimm 3 Züge je Brett zurück'),
    tip: (at) =>
      `Der Knopf ${at} nimmt deinen letzten Zug zurück und die Antwort darauf gleich mit. Die andere Seite tut, als wäre nichts gewesen.`,
    key: 'U',
  },
  reversiBoard: {
    name: 'Großes Brett',
    effect: () => '8 × 8, mit mehr Steinen zum Gewinnen',
    tip: 'Bretter sind ab jetzt 8 × 8, nur ein angefangenes bleibt, wie es ist. Mehr Platz zum Gewinnen und zum Ärgern.',
  },
  reversiCorner: {
    name: 'Vorgabe',
    effect: () => 'Eine Ecke gehört dir von Anfang an',
    tip: 'Eine Ecke dreht niemand mehr um. Die letzte Version nennt es Schummeln. Du nennst es Erfahrung.',
  },
  reversiHelper: {
    name: 'Autoplay',
    effect: () => 'Diese Version spielt von allein',
    tip: 'Sie spielt ein Brett nach dem anderen, egal, wo du bist. Machst du selbst einen Zug, hält sie sich eine Minute lang raus.',
  },
  lifeDesk: { name: 'Leben', effect: () => 'Überlebende helfen deinen Agenten' },
  lifeSight: {
    name: 'Vorschau',
    effect: levels(
      'Zeigt deine Zellen einen Schritt später',
      'Zeigt deine Zellen 4 Schritte später',
    ),
    tip: 'Die Punkte zeigen, wer dann noch lebt. Danach entscheidet wieder das Schicksal.',
  },
  lifeMemory: {
    name: 'Saatgutbank',
    effect: () => 'Holt zurück, woraus die aktuelle Truppe gewachsen ist',
    tip: (at) =>
      `Der Knopf ${at} setzt die aktuelle Truppe wieder an ihren Anfang. Versetz eine Zelle, und der ganze Ruhm gehört dir.`,
    key: 'L',
  },
  lifePace: {
    name: 'Zeitraffer',
    effect: levels('Deine Läufe sind dreimal so schnell', 'Deine Läufe sind zehnmal so schnell'),
    tip: 'Das gilt nur für deine eigenen Läufe. Der Gärtner hat alle Zeit der Welt.',
  },
  lifeHelper: {
    name: 'Gärtner',
    effect: () => 'Probiert von allein immer neue Zellen aus',
    tip: 'Er nimmt die aktuelle Truppe, versetzt oder ergänzt ein, zwei Zellen und hofft. Egal, wo du bist, er hofft weiter.',
  },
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
  notASave: 'Dieser Text ist kein Spielstand',
  damaged: 'Der Spielstand ist beschädigt',
  tooOld: 'Der Spielstand ist zu alt für diese Version des Spiels',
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
  about: ['Kleine Rätsel für die Zeit, in der die KI nachdenkt.', 'Oder lass deine Agenten ran.'],
  records: 'Logbuch',
  pages: 'Seiten',
  loading: 'Denkt nach …',
  notSaving:
    'In diesem Browserfenster kann das Spiel nicht speichern. Dein Fortschritt geht verloren, wenn du es schließt.',
  elsewhere: {
    heading: 'Schon in einem anderen Tab offen',
    body: 'Es kann immer nur ein Tab spielen, damit dein Fortschritt nicht durcheinanderkommt.',
    action: 'Hier spielen',
  },
  unreadable: {
    heading: 'Dein Spielstand ließ sich nicht öffnen',
    body: (problem) =>
      `${problems[problem]}. Es wurde nichts verändert. Kopier den Spielstand, wenn du ihn behalten willst, denn ein neues Spiel ersetzt ihn.`,
    copy: 'Spielstand kopieren',
    startOver: 'Neues Spiel beginnen',
  },
  crashed: {
    heading: 'Das Spiel ist abgestürzt',
    body: 'Dein Fortschritt ist bis zum letzten Zug gespeichert. Lade neu, um weiterzuspielen.',
    action: 'Neu laden',
  },
  missing: {
    heading: 'Diese Seite ist nicht angekommen',
    body: 'Dein Fortschritt ist gespeichert. Prüf deine Verbindung und lade dann neu.',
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
    tools: 'Werkzeuge',
    numbers: 'Upgrades',
    owned: 'In Gebrauch',
    more: (tools) => (tools === 1 ? '1 weiteres zeigen' : `${tools} weitere zeigen`),
    again: 'Zurückholen',
    free: 'Gratis',
    upgrades,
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
        'Grab jedes Kästchen auf, unter dem keine Mine liegt.',
        'Eine Zahl zählt die Minen um sie herum.',
        'Markiere gefundene Minen. Raten musst du nie.',
      ],
      mouse: [
        ['Klick', 'graben'],
        ['Rechtsklick', 'markieren'],
      ],
      keys: [
        ['←↑↓→', 'bewegen'],
        ['Enter', 'graben'],
        ['F', 'markieren'],
        ['N', 'neues Feld'],
      ],
      touch: [
        ['Tippen', 'graben'],
        ['Halten', 'markieren'],
      ],
    },
    merge: {
      cards: [
        'Schieb alle Kacheln auf einmal.',
        'Zwei gleiche Kacheln werden zu einer.',
        'Jedes Paar bringt Silizium. Hohe Kacheln bringen weit mehr.',
      ],
      mouse: [],
      keys: [
        ['←↑↓→', 'schieben'],
        ['N', 'neues Brett'],
      ],
      touch: [['Wischen', 'schieben']],
    },
    tower: {
      cards: [
        'Bring den ganzen Turm zum markierten Stab.',
        'Immer nur eine Scheibe, und nie auf eine kleinere.',
        'Je weniger Züge, desto mehr springt heraus.',
      ],
      mouse: [['Klick', 'anheben, dann ablegen']],
      keys: [
        ['1 2 3', 'am Stab anheben oder ablegen'],
        ['N', 'neuer Turm'],
      ],
      touch: [['Tippen', 'anheben, dann ablegen']],
    },
    snake: {
      cards: [
        'Lenk zum Futter. Mit der ersten Wendung geht es los.',
        'Jeder Bissen macht dich länger, und der nächste bringt mehr.',
        'Wände und dein eigener Schwanz beenden den Lauf. Was du verdient hast, bleibt dir.',
      ],
      mouse: [],
      keys: [
        ['←↑↓→', 'lenken'],
        ['Leertaste', 'Pause'],
        ['N', 'neuer Lauf'],
      ],
      touch: [
        ['Wischen', 'lenken'],
        ['Tippen', 'Pause'],
      ],
    },
    sudoku: {
      cards: [
        'In jeder Zeile und jeder Spalte steht jede Ziffer einmal.',
        'In jedem Block auch.',
        'Nach drei falschen Ziffern ist Schluss. Raten musst du nie.',
      ],
      mouse: [['Klick', 'ein Feld wählen']],
      keys: [
        ['←↑↓→', 'bewegen'],
        ['1 – 9', 'schreiben'],
        ['N', 'neues Gitter'],
      ],
      touch: [['Tippen', 'ein Feld wählen, dann eine Ziffer']],
    },
    pipes: {
      cards: [
        'Dreh die Kacheln, bis das Wasser alle erreicht.',
        'Kein Rohr führt aus dem Feld heraus, der Rand ist also ein guter Anfang.',
        'Je weniger Drehungen, desto mehr springt heraus.',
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
        'Die Zahlen sind die gemalten Blöcke jeder Zeile und Spalte, der Reihe nach.',
        'Zwischen zwei Blöcken ist mindestens eine Lücke.',
        'Nach drei falschen Kästchen ist Schluss. Raten musst du nie.',
      ],
      mouse: [
        ['Klick', 'malen'],
        ['Rechtsklick', 'streichen'],
      ],
      keys: [
        ['←↑↓→', 'bewegen'],
        ['Enter', 'malen'],
        ['X', 'streichen'],
        ['N', 'neues Bild'],
      ],
      touch: [
        ['Tippen', 'malen'],
        ['Halten', 'streichen'],
      ],
    },
    arrows: {
      cards: [
        'Schick jeden Pfeil vom Feld.',
        'Ein Pfeil fliegt nur los, wenn nichts im Weg ist.',
        'Mach mit dem weiter, den du gerade befreit hast. Jedes Glied der Kette bringt mehr.',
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
        'Das Passwort ist eine Reihenfolge von Spielen, keins davon doppelt. Errate sie, und ihre Agenten erledigen auf einen Schlag einen Berg Arbeit.',
        'Wähl für jeden Platz ein Spiel und probier es aus. Jetzt muss jedes davon einmal gewinnen. Überall ist ein Agent dran, aber du darfst ein Feld öffnen und ihm zuvorkommen.',
        'Dann sagt das Schloss, wie viele am richtigen Platz sind und wie viele an einen anderen gehören. Welche das sind, sagt es nicht. Es ist da eher verschlossen.',
      ],
      mouse: [
        ['Klick', 'erst einen Platz wählen, dann ein Spiel'],
        ['Ziehen', 'ein Spiel verschieben'],
        ['Klick auf ein Feld', 'öffnen und selbst gewinnen'],
      ],
      keys: [
        ['1–8', 'ein Spiel einsetzen'],
        ['←→', 'einen Platz wählen'],
        ['Enter', 'ausprobieren'],
      ],
      touch: [
        ['Tippen', 'erst einen Platz wählen, dann ein Spiel'],
        ['Auf ein Feld tippen', 'öffnen und selbst gewinnen'],
      ],
    },
    reversi: {
      cards: [
        'Leg einen Stein so, dass fremde Steine in einer Reihe zwischen ihm und einem anderen von dir liegen.',
        'Alles dazwischen dreht sich um und gehört dir. Auch schräg.',
        'Am Ende ist jeder deiner Steine eine Sekunde Arbeit der letzten Version wert. Wenn du gewinnst, gehören dir alle.',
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
        'Setz ein paar Zellen. Jede hat die Farbe eines Spiels.',
        'Mit zwei oder drei Nachbarn lebt eine Zelle weiter. Mit weniger geht sie ein, mit mehr wird es ihr zu eng. Mit genau drei entsteht auf einem leeren Platz eine neue.',
        'Wer nach 100 Schritten noch lebt, geht zur Arbeit und hilft den Agenten seines Spiels.',
      ],
      mouse: [['Klick', 'eine Zelle setzen oder wegnehmen']],
      keys: [
        ['←↑↓→', 'bewegen'],
        ['1–8', 'eine Farbe wählen'],
        ['Enter', 'eine Zelle setzen'],
        ['S', 'leben lassen oder anhalten'],
      ],
      touch: [['Tippen', 'eine Zelle setzen oder wegnehmen']],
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
      about: `Siege in Folge. Jeder bringt deinen Feldern 5\u00a0% mehr. ${(risky && halves[risky]) ?? 'Hier kann der Serie nichts passieren. Genieß es.'}`,
    }),
    focus: (seconds) => ({
      label: `Frischer Kontext ${duration(seconds)}`,
      about: 'Du bist gut ausgeruht. So lange bringen deine Felder ×4.',
    }),
    eraser: (erasers) => ({
      label: erasers === 1 ? '1 Radierer' : `${erasers} Radierer`,
      about: 'So viele Fehler zählen auf diesem Feld nicht.',
    }),
    fuse: (fuses) => ({
      label: fuses === 1 ? '1 Zünder' : `${fuses} Zünder`,
      about: 'Eine Mine, die du auf diesem Feld triffst, wird zur Flagge.',
    }),
    combo: (by) => ({
      label: `Combo ×${times(by)}`,
      about: 'Züge, die verbinden, heben sie auf bis zu ×3. Ein Zug ohne Paar halbiert sie.',
    }),
    rescue: (rescues) => ({
      label: rescues === 1 ? '1 Aufräumen' : `${rescues} × Aufräumen`,
      about:
        'Geht auf diesem Brett nichts mehr, verschwinden die kleinen Kacheln und du spielst weiter.',
    }),
    stars: (highest) => ({
      label: `Sterne bis ${highest}`,
      about:
        'Bis zu dieser Zahl verbinden sich Sterne. Alles darüber spielt in einer anderen Liga, und einander können sie nicht leiden.',
    }),
    flawless: (by) => ({
      label: `Makellos ×${times(by)}`,
      about: 'Perfekte Türme in Folge bringen mehr, bis zu ×3. Ein Zug zu viel setzt das zurück.',
    }),
    twist: (name, about) => ({ label: `Bug: ${name}`, about }),
    easel: {
      label: 'Eine Erinnerung',
      about: 'Mal dieses Bild fertig, und du erinnerst dich für immer daran.',
    },
    patches: (tiles) => ({
      label: tiles === 1 ? '1 Patch' : `${tiles} Patches`,
      about: 'So viele Kacheln dürfen auf jedem Feld trocken bleiben.',
    }),
    grace: (taps) => ({
      label: taps === 1 ? '1 Soft Fail' : `${taps} Soft Fails`,
      about:
        'So oft darfst du auf diesem Feld blockierte Pfeile antippen, ohne die Kette zu brechen.',
    }),
    solved: (boards) => ({
      label: `${count(boards)} gelöst`,
      about: 'Felder, die du selbst gelöst hast, in allen Versionen.',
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
      about: 'So oft hält deine Schlange in diesem Lauf kurz vor einem Crash an.',
    }),
    skins: (skins) => ({
      label: skins === 1 ? '1 Recovery' : `${skins} Recoverys`,
      about: 'Ein Crash kostet den halben Schwanz statt des Laufs.',
    }),
  },
  away: {
    heading: 'Während du weg warst',
    about: (seconds, worked) =>
      worked < seconds
        ? `Du warst ${duration(seconds)} weg. Deine Agenten haben davon ${duration(worked)} gearbeitet.`
        : `Du warst ${duration(seconds)} weg, und deine Agenten haben die ganze Zeit gearbeitet.`,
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
    playing: (left) =>
      left === 1
        ? 'Noch 1 Mine zu markieren'
        : left >= 0
          ? `Noch ${left} Minen zu markieren`
          : 'Zu viele Flaggen',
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
    snake: { name: 'Vorzeichenfehler', about: 'Mit jedem Bissen wird der Schwanz zum Kopf.' },
    sudoku: {
      name: 'Neue Anforderungen',
      about: 'Auch in beiden Diagonalen steht jede Ziffer einmal.',
    },
    pipes: { name: 'Loopback', about: 'Rohre gehen links hinaus und kommen rechts wieder herein.' },
    nonogram: {
      name: 'Fehlende Daten',
      about: 'Manche Zeilen und Spalten verraten ihre Zahlen nicht.',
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
