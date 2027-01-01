import type { Plain } from '../plain'
import { count, duration, times } from '../format'
import { multiplies } from '.'

const robot = { name: 'Roboter holen' }
const next = { name: 'Ohne Pause' }
/** For upgrades whose every level is different. */
const levels =
  (...each: string[]) =>
  (now: number) =>
    each[now] ?? ''

/** German for those who have never written a line of code. */
const words: Plain = {
  words: [
    [/\b(allen|deinen|ihren|von|und zwei) Agenten\b/g, '$1 Robotern'],
    [/\bAgent(en)?/g, 'Roboter'],
    [/\bCopilot(en)?/g, 'Helfer'],
    [/\bHook/g, 'Trick'],
    [/\bPipeline/g, 'Staffel'],
    [/\bParametern\b/g, 'Punkten'],
    [/\b(1|ein|jedem) Parameter\b/g, '$1 Punkt'],
    [/\bParameter\b/g, 'Punkte'],
    [/\bTokens\b/g, 'Ideen'],
    [/\bBandbreite\b/g, 'Wasser'],
    [/\bVermittlung\b/g, 'Pumpwerk'],
    // The game itself has versions as well, and those stay what they are.
    [/\b(neuen?|Jede) Version\b/g, '$1 Runde'],
    [/\bletzten Version\b/g, 'letzten Runde'],
    [/(^|\. )Version (\d+)/g, '$1Der Roboter aus Runde $2'],
    [/\bVersion (\d+)/g, 'der Roboter aus Runde $1'],
  ],
  text: {
    steps: {
      page: 'Fortschritt',
      edition: (number) => `Runde ${number}`,
      newEdition: 'Neue Runde beginnen',
    },
    stock: { flow: 'Wasser' },
    shop: {
      buyAll: (things) => `Alles kaufen (${things})`,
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
        mergeRescue: { name: 'Frühjahrsputz' },
        towerGrip: { name: 'Fester Griff' },
        towerLoose: { name: 'Schummeln' },
        snakeYield: { name: 'Größere Batterien' },
        snakeBrake: { name: 'Bremsen' },
        snakeSkin: { name: 'Dicke Haut' },
        snakeOpen: { name: 'Offene Wände' },
        snakeReach: { name: 'Lange Zunge' },
        nights: { name: 'Nachtschicht' },
        overtime: { name: 'Frische Batterien' },
        calendar: { name: 'Goldenes Zeitalter' },
        habits: { name: 'Gepackter Koffer' },
        sudokuYield: { name: 'Hellere Köpfe' },
        sudokuLast: { name: 'Letzte Lücke' },
        sudokuDominoes: { name: 'Domino' },
        sudokuStamp: { name: 'Stempel' },
        studyLines: { name: 'Konzentration' },
        studyPairs: { name: 'Zweimal überlegen' },
        studyWings: { name: 'Weitblick' },
        studyPractice: { name: 'Flinke Finger' },
        studyTempo: { name: 'Schnelle Helfer' },
        studyOffices: { name: 'Viele Hände' },
        studyShifts: { name: 'Gut geölt' },
        studyReviews: { name: 'Aus Erfahrung klug' },
        pipesLogic: { name: 'Klempnern beibringen' },
        pipesTurn: { name: 'Links wie rechts' },
        pipesSnug: { name: 'Passt genau' },
        pipesWorks: {
          name: 'Mehr Leitungen',
          tip: (at) => `Wähl ${at} die Größe. Große Felder bringen weit mehr.`,
        },
        pipesThrift: { name: 'Leichte Hand' },
        pipesPressure: { name: 'Flutwelle' },
        pipesPatch: { name: 'Flicken' },
        nonogramYield: { name: 'Feinere Pinsel' },
        nonogramLines: { name: 'Volle Linien' },
        nonogramRunning: { name: 'Laufende Farbe' },
        nonogramStart: { name: 'Erste Striche' },
        arrowsYield: { name: 'Lautere Signale' },
        arrowsTrace: { name: 'Klare Sicht' },
        arrowsFlush: { name: 'Alle zusammen' },
        arrowsGrace: { name: 'Freiversuche' },
        arrowsChain: { name: 'Längere Ketten' },
        arrowsBuffer: { name: 'Zweite Chance' },
        arrowsForce: {
          name: 'Schubs',
          tip: 'Wähl Schubsen und dann irgendeinen Pfeil. Die Kette bricht dabei nie.',
        },
        hookEffects: {
          name: 'Neue Kniffe',
          effect: levels(
            'Tricks können Roboter Überstunden machen lassen',
            'Tricks können einen Turbo starten',
            'Tricks können einkaufen gehen',
            'Tricks können dich munter machen',
            'Tricks können eine neue Runde beginnen',
          ),
        },
        hookEvents: { name: 'Gute Ohren' },
        hookGain: { effect: multiplies('für jeden Trick') },
        hookRelay: { name: 'Dominoeffekt' },
        mainStrength: { name: 'Teamarbeit' },
        reversiDesk: { effect: () => 'Zahlt aus, was die letzte Runde gebracht hat' },
        reversiHint: { effect: () => 'Zeigt, wo dein Roboter legen würde' },
        reversiCorner: {
          tip: 'Eine Ecke dreht niemand mehr um. Der Roboter aus der letzten Runde nennt es Schummeln. Du nennst es Erfahrung.',
        },
        reversiHelper: { effect: () => 'Dein Roboter spielt von allein' },
      },
    },
    bots: {
      momentum: (multiplier) => `Warmgelaufen ×${times(multiplier)}`,
      trained: (seconds) => `Von dir gelernt, noch ${duration(seconds)}`,
    },
    power: { balanced: 'Geht dorthin, wo sie am meisten bringt' },
    chips: {
      focus: (seconds) => ({
        label: `Ausgeruht ${duration(seconds)}`,
        about: 'Die Pause hat dir gutgetan. So lange bringen deine Felder ×4.',
      }),
      twist: (name, about) => ({ label: `Macke: ${name}`, about }),
      patches: (tiles) => ({
        label: `${tiles} Flicken`,
        about: 'So viele Kacheln dürfen trocken bleiben, wenn du das Feld abschließt.',
      }),
      grace: (taps) => ({
        label: taps === 1 ? '1 Freiversuch' : `${taps} Freiversuche`,
        about: 'So oft kannst du noch blockierte Pfeile antippen, ohne die Kette zu unterbrechen.',
      }),
      solved: (boards) => ({
        label: `${count(boards)} gelöst`,
        about: 'Gelöste Felder aus allen Runden. Die deines Helfers zählen mit.',
      }),
      brakes: (stops) => ({
        label: stops === 1 ? '1 Bremsung' : `${stops} Bremsungen`,
        about:
          'So oft bremst die Schlange noch vor einem Aufprall. Beim nächsten Lauf sind alle Bremsungen wieder da.',
      }),
      skins: (skins) => ({
        label: `${skins} Extraleben`,
        about:
          'So oft kannst du noch weiterspielen. Der Schwanz schrumpft, bis du Platz hast. Pro Bissen gibt’s genauso viel.',
      }),
    },
    away: {
      versions: (versions) =>
        versions === 1
          ? 'Inzwischen hat eine neue Runde begonnen.'
          : `Inzwischen haben ${versions} neue Runden begonnen.`,
    },
    twists: {
      mines: { name: 'Ohne Rand' },
      merge: { name: 'Im Doppelpack' },
      tower: { name: 'Kurze Schritte' },
      snake: { name: 'Kehrtwende' },
      sudoku: { name: 'Noch eine Regel' },
      pipes: { name: 'Hintenherum' },
      nonogram: { name: 'Verlorene Zahlen' },
      arrows: { name: 'Beste Freunde' },
    },
  },
  later: {
    reversi: {
      hinted: (square) => `${square}, das würde dein Roboter tun`,
      worth: 'Jeder Stein ist eine Sekunde seiner Arbeit wert',
      duel: (version) =>
        `Der Roboter aus Runde ${version} gegen den aus Runde ${version - 1}. Misch dich ruhig ein.`,
    },
    tower: { loose: (left) => `${left}\u00a0Mal schummeln` },
    pipes: { stamp: 'Wasser marsch' },
    arrows: { tools: { force: (left) => `Schubsen (${left})` } },
    hooks: {
      effects: { focus: 'mach mich munter', edition: 'beginn eine neue Runde' },
      brings: { focus: (seconds) => `${duration(seconds)} gut ausgeruht` },
      write: 'Trick ausdenken',
    },
    research: {
      branches: {
        0: { name: 'Denken' },
        1: { name: 'Gefühl' },
        2: { name: 'Roboter' },
        3: { name: 'Erfahrung' },
      },
    },
    progress: {
      branches: {
        0: { name: 'Bequemlichkeit' },
        1: { name: 'Von Hand' },
        2: { name: 'Zurücklehnen' },
        3: { name: 'Seite an Seite' },
      },
      talent: {
        rested: { name: 'Gut ausgeruht' },
        nerve: { name: 'Fangnetz' },
        secondNature: {
          name: 'Noch einmal',
          about: 'Zünder, Hammer, Bremsen und Ähnliches gehen auf jedem Feld einmal öfter.',
        },
        virtuoso: { name: 'Im Fluss' },
        momentum: { name: 'Warmlaufen' },
        nightShift: { name: 'Nachteulen' },
        foreman: { name: 'Taschengeld' },
        longHaul: {
          name: 'Die Nacht durch',
          about: 'Roboter laufen sich innerhalb eines Tages weiter warm, bis ×13.',
        },
        apprentices: { name: 'Mit gutem Beispiel' },
        sharedNotes: { name: 'Geteilte Notizen' },
        rounds: { name: 'Tapetenwechsel' },
        openLessons: {
          name: 'Tag der offenen Tür',
          about: 'Gewinnst du, lernen die Roboter aller Spiele daraus.',
        },
        growth: { name: 'Immer größer' },
        bulk: { name: 'Alles kaufen' },
        routine: { name: 'Wie immer' },
        finish: { name: 'Zielgerade' },
        reflex: { name: 'Schneller Funke' },
        opening: { name: 'Fliegender Start' },
        balance: { name: 'Gesunder Menschenverstand' },
        printer: { name: 'Im Schlaf' },
        buyer: { name: 'Einkaufsbummel' },
        headStart: { name: 'Willkommen zurück' },
        diploma: { name: 'Bleibende Lektionen' },
      },
    },
    volume: {
      about: 'Sie gibt eine Eigenschaft für immer weiter und lässt eine Macke zurück.',
      twist: (pay, later) =>
        `Wähl eine Macke, die bleibt. Die geht nie wieder weg. Ihr Spiel bringt ×${times(pay)} bis zur nächsten Macke, danach ×${times(later)}.`,
      noTwist: 'Jedes Spiel hat seine Macke. Schräger geht’s nicht.',
      question: 'Alles übergeben? Nur Erinnerungen, Geerbtes und Macken bleiben.',
      current: 'Macke',
      perks: {
        keepsakes: { name: 'Andenken' },
        openDoors: { name: 'Offene Türen' },
        masters: { name: 'Naturtalente' },
        guild: { name: 'Größere Mannschaft' },
        inForm: {
          name: 'In Bestform',
          about: 'Du bleibst ausgeruht, und die Roboter bleiben warm.',
        },
        renown: { name: 'Doppelter Ruhm' },
        echo: { name: 'Echo' },
      },
    },
  },
  album: {
    stamps: {
      myMachine: { how: 'Hol dir einen Roboter.' },
      shipIt: { how: 'Beginn eine neue Runde.' },
      speedrun: { how: 'Beende eine Runde in unter zehn Minuten.' },
      allOfThem: { how: 'Löse sieben Spiele in einer Runde.' },
      ifThisThenThat: { how: 'Denk dir einen Trick aus.' },
      boomer: { how: 'Gewinn ein Brett Reversi gegen die Roboter deiner letzten Runde.' },
      groundhogDay: { how: 'Beginn 100 neue Runden.' },
      plotTwist: { how: 'Beende je eine Generation mit jeder Macke.' },
      fridayDeploy: { how: 'Beginn an einem Freitag eine neue Runde.' },
      tableFlip: { how: 'Beginn eine neue Runde für so gut wie nichts.' },
    },
    figures: {
      spans: { edition: 'Diese Runde' },
      quickest: 'Schnellste Runde',
      first: 'Runden',
      editions: 'Runden dieser Generation',
      finished: (editions) =>
        editions === 1 ? 'Bisher 1 Runde beendet' : `Bisher ${count(editions)} Runden beendet`,
    },
  },
  menu: {
    story:
      'Für alle, die auf eine Antwort warten: Löse ein paar Rätsel, während deine KI noch nachdenkt. Oder lass die Roboter ran.',
    save: { versus: { parameters: 'Punkte', version: 'Runde' } },
  },
}

export default words
