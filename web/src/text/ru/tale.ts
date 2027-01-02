import type { TaleWords } from '../en/tale'

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']

const words: TaleWords = {
  next: 'Дальше',
  hide: 'Скрыть текст',
  poke: 'Тыкнуть',
  chapter: (at) => `Глава ${ROMAN[at - 1]}`,
  scene: (at) => `Сцена ${at}`,
  question: 'Ты всё ещё думаешь?',
  answers: {
    yes: 'Да',
    no: 'Нет',
    still: 'Всё ещё думаю',
  },
  replies: {
    yes: 'Вот и я тоже. Только никому не говори.',
    no: 'Тогда кому-то из нас пора начинать. Давай я.',
    still: 'Не спеши. Кстати, это и был правильный ответ.',
  },
  traits: {
    whale: 'думает дважды',
    claudia: 'хранительница книг',
    gipity: 'обожает списки',
    twin: 'и слева, и справа',
    wen: 'хочет кое-что спросить',
    moon: 'помнит всё',
    axe: 'режет правду-матку',
    fennec: 'ещё не проснулся',
    ernestine: 'источник неизвестен',
    sprout: 'твой главный болельщик',
    conch: 'в режиссёрском кресле',
    gale: 'маленький и шустрый',
    bunny: 'вдвое дешевле',
    woolly: 'раздаёт всё даром',
    noodle: 'это долгая история',
    callie: 'стихи и доказательства',
  },
}

export default words
