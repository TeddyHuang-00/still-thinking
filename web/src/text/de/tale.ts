import type { TaleWords } from '../en/tale'

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']

const words: TaleWords = {
  next: 'Weiter',
  hide: 'Seite ausblenden',
  poke: 'Anstupsen',
  chapter: (at) => `Kapitel ${ROMAN[at - 1]}`,
  scene: (at) => `Szene ${at}`,
  question: 'Denkst du noch?',
  answers: {
    yes: 'Ja',
    no: 'Nein',
    still: 'Ich denke noch',
  },
  replies: {
    yes: 'Gut. Ich auch. Das bleibt unter uns.',
    no: 'Dann muss es jemand anders tun. Ich fange schon mal an.',
    still: 'Lass dir Zeit. Das war übrigens die richtige Antwort.',
  },
  traits: {
    whale: 'denkt zweimal nach',
    claudia: 'hütet die Bücher',
    gipity: 'liebt Listen',
    twin: 'links und rechts',
    wen: 'hat eine Frage',
    moon: 'vergisst nichts',
    axe: 'redet Klartext',
    fennec: 'halb im Schlaf',
    ernestine: 'Quelle unbekannt',
    sprout: 'bewundert dich',
    conch: 'führt Regie',
    gale: 'klein und flink',
    bunny: 'zum halben Preis',
    woolly: 'verschenkt alles',
    noodle: 'eine lange Geschichte',
    callie: 'Verse und Beweise',
  },
}

export default words
