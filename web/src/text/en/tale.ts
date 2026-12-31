import type { HostId } from '../../cast/hosts'
import type { Answer } from '../../themes/novel/tale.svelte'

export interface TaleWords {
  /** To hear more */
  next: string
  /** To see nothing but the picture */
  hide: string
  poke: string
  /** Every game is a chapter, and what a bot plays is a scene. */
  chapter: (at: number) => string
  scene: (at: number) => string
  /** What a host asks after a while, what one can say to that, and what comes next. */
  question: string
  answers: Record<Answer, string>
  replies: Record<Answer, string>
  /** A few words about each host. */
  traits: Record<HostId, string>
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']

const words: TaleWords = {
  next: 'Go on',
  hide: 'Hide the page',
  poke: 'Poke',
  chapter: (at) => `Chapter ${ROMAN[at - 1]}`,
  scene: (at) => `Scene ${at}`,
  question: 'Are you still thinking?',
  answers: {
    yes: 'Yes',
    no: 'No',
    still: 'Still thinking',
  },
  replies: {
    yes: 'Good. Me too. Let’s not tell anyone.',
    no: 'Then one of us should start. I’ll go first.',
    still: 'Take all the time you need. That was the right answer, by the way.',
  },
  traits: {
    whale: 'thinks twice',
    claudia: 'keeper of books',
    gipity: 'lover of lists',
    twin: 'left and right',
    wen: 'has a question',
    moon: 'forgets nothing',
    axe: 'says it straight',
    fennec: 'half asleep',
    ernestine: 'source unknown',
    sprout: 'your biggest fan',
    conch: 'in the director’s chair',
    gale: 'small and quick',
    bunny: 'half the price',
    woolly: 'gives it all away',
    noodle: 'a long story',
    callie: 'verse and proof',
  },
}

export default words
