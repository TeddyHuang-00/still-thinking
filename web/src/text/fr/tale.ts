import type { TaleWords } from '../en/tale'

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']

const words: TaleWords = {
  next: 'Continuer',
  hide: 'Masquer la page',
  poke: 'Toucher',
  chapter: (at) => `Chapitre ${ROMAN[at - 1]}`,
  scene: (at) => `Scène ${at}`,
  question: 'Tu réfléchis encore ?',
  answers: {
    yes: 'Oui',
    no: 'Non',
    still: 'Je réfléchis encore',
  },
  replies: {
    yes: 'Tant mieux. Moi aussi. Ça reste entre nous.',
    no: 'Alors il faut bien que quelqu’un s’y mette. Je commence.',
    still: 'Prends ton temps. C’était la bonne réponse, d’ailleurs.',
  },
  traits: {
    whale: 'y pense à deux fois',
    claudia: 'garde les livres',
    gipity: 'adore les listes',
    twin: 'à gauche et à droite',
    wen: 'a une question',
    moon: 'n’oublie rien',
    axe: 'sans détour',
    fennec: 'à moitié endormie',
    ernestine: 'source inconnue',
    sprout: 't’admire beaucoup',
    conch: 'dirige la scène',
    gale: 'petite et rapide',
    bunny: 'à moitié prix',
    woolly: 'donne tout',
    noodle: 'une longue histoire',
    callie: 'vers et preuves',
  },
}

export default words
