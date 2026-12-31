import type { TaleWords } from '../en/tale'

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']

const words: TaleWords = {
  next: 'Seguir',
  hide: 'Ocultar la página',
  poke: 'Dar un toque',
  chapter: (at) => `Capítulo ${ROMAN[at - 1]}`,
  scene: (at) => `Escena ${at}`,
  question: '¿Sigues pensando?',
  answers: {
    yes: 'Sí',
    no: 'No',
    still: 'Sigo pensando',
  },
  replies: {
    yes: 'Bien. Yo también. Que quede entre nosotros.',
    no: 'Pues alguien tendrá que pensar. Empiezo yo.',
    still: 'Tómate tu tiempo. Por cierto, era la respuesta correcta.',
  },
  traits: {
    whale: 'lo piensa dos veces',
    claudia: 'cuida los libros',
    gipity: 'adora las listas',
    twin: 'izquierda y derecha',
    wen: 'tiene una pregunta',
    moon: 'no olvida nada',
    axe: 'sin rodeos',
    fennec: 'medio dormida',
    ernestine: 'fuente desconocida',
    sprout: 'te admira mucho',
    conch: 'dirige la escena',
    gale: 'pequeña y veloz',
    bunny: 'a mitad de precio',
    woolly: 'lo regala todo',
    noodle: 'una larga historia',
    callie: 'versos y pruebas',
  },
}

export default words
