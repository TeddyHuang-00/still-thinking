import type { Perk, SetView, Talent } from '../engine/protocol'
import { multiplies, type Effect } from './en'
import { count, duration, price, times } from './format'

type Set = SetView['set']

/** For what may have grown as far as it goes. */
const gains =
  (what: string): Effect =>
  (now, next) =>
    now === next ? `×${times(now)} ${what}` : multiplies(what)(now, next)

const talents: Record<Talent, { name: string; about: string }> = {
  streak: { name: 'Streak', about: 'Each win in a row adds 5% for you, up to ×2.' },
  rested: { name: 'Rested focus', about: 'A night off charges an hour of ×4 for your boards.' },
  nerve: {
    name: 'Nerve',
    about: 'A mine takes only half the haul. Wins count twice for the streak.',
  },
  secondNature: {
    name: 'Second nature',
    about: 'Fuses, hammers, brakes and the like work once more on each board.',
  },
  virtuoso: { name: 'Virtuoso', about: 'Your streak goes on up to ×3.' },
  momentum: { name: 'Momentum', about: 'Left alone, bots work up to ×9 within 4 hours.' },
  nightShift: { name: 'Night shift', about: 'Bots work twice as long while you’re away.' },
  veterans: { name: 'Veterans', about: 'Start with every game open and two bots in each.' },
  foreman: { name: 'Foreman', about: 'Buys upgrades by itself while they cost little.' },
  longHaul: { name: 'Long haul', about: 'Momentum goes on up to ×13 within a day.' },
  apprentices: {
    name: 'Apprentices',
    about: 'Your win makes that game’s bots earn ×2.5 for an hour.',
  },
  sharedNotes: { name: 'Shared notes', about: 'Your win also pays a minute of that game’s bots.' },
  rounds: { name: 'Rounds', about: 'Switch games, and your boards pay ×2 until you win.' },
  openLessons: { name: 'Open lessons', about: 'Your win trains the bots of every game.' },
  duet: { name: 'Duet', about: 'Your helpers earn full pay when they play alone.' },
}

/** The words for what comes much later, which are fetched with those pages. */
export const en = {
  progress: {
    acclaim: (points: number, pay: number) =>
      points === 0
        ? 'You have no acclaim yet.'
        : `Acclaim: ${count(points)}. Everything pays ×${times(pay)}.`,
    about: 'Start afresh to turn all you have earned into acclaim, and spend it on talents.',
    next: 'Progress to the next point',
    opening: (game: string, at: number) => `${game} opens at ${count(at)} acclaim.`,
    gain: (points: number) => (points === 1 ? '1 point ready' : `${count(points)} points ready`),
    question: (points: number) =>
      `Start afresh for ${count(points)} acclaim? Your stock, upgrades and bots go. Tools you had come back for a fraction of the price.`,
    coming: 'New next time',
    cancel: 'Not yet',
    talents: 'Talents',
    unspent: (points: number) =>
      points === 1 ? '1 point to spend' : `${count(points)} points to spend`,
    price: (points: number) => `${count(points)} acclaim`,
    known: 'Learnt',
    forget: 'Unlearn everything',
    branches: [
      { name: 'Hand', about: 'For playing yourself' },
      { name: 'Machine', about: 'For letting it run' },
      { name: 'Binding', about: 'For a bit of both' },
    ],
    talent: talents,
  },
  volume: {
    about: 'Finish it to keep a perk for good, and play on with a twist.',
    acclaim: (have: number, needs: number) => `${count(have)} of ${count(needs)} acclaim`,
    pay: (pay: number) => `Everything pays ×${times(pay)}, thanks to earlier volumes.`,
    preview: 'What will I get?',
    done: 'You have finished this volume!',
    perk: 'Choose a perk. It stays for good.',
    noPerk: 'You have every perk there is.',
    twist: (pay: number) => `Choose a twist. That game pays ×${times(pay)}.`,
    current: 'Twist',
    yours: 'Perk',
    next: (pay: number) => `Everything pays ×${times(pay)} from then on.`,
    question: 'Start over? Only your pictures and perks stay.',
    cancel: 'Not yet',
    perks: {
      keepsakes: { name: 'Keepsakes', about: 'Tools stay at a new edition.' },
      openDoors: { name: 'Open doors', about: 'Every game is open from the start.' },
      masters: { name: 'Masters', about: 'Bots know every trick from day one.' },
      guild: { name: 'Guild', about: 'Room for four more bots in every crew.' },
      inForm: { name: 'In form', about: 'Focus never fades. Momentum is always full.' },
      renown: { name: 'Renown', about: 'Twice as much acclaim.' },
    } satisfies Record<Perk, { name: string; about: string }>,
  },
  gallery: {
    heading: 'Gallery',
    about: 'Buy a picture, then paint it or leave it to a bot. It hangs for good.',
    next: 'Next picture',
    price: (plates: number) => `${price(plates)} plates`,
    of: (set: string) => `of ${set}`,
    easel: 'On the easel',
    empty: 'Empty frame',
    needs: (size: string) => `Needs pictures of ${size}`,
    all: (rule: string) => `All six: ${rule}`,
    sets: {
      odds: {
        name: 'Odds and ends',
        effect: gains('for boards by hand'),
        all: 'mistakes don’t cut your streak.',
        pictures: ['Heart', 'House', 'Umbrella', 'Boat', 'Ghost', 'Lamp'],
      },
      garden: {
        name: 'Garden',
        effect: gains('from all bots'),
        all: 'two more bots in every crew.',
        pictures: ['Apple', 'Fir', 'Tulip', 'Butterfly', 'Cactus', 'Acorn'],
      },
      animals: {
        name: 'Animals',
        effect: gains('speed for helping hands'),
        all: 'tools that run out work once more on each board.',
        pictures: ['Cat', 'Rabbit', 'Duck', 'Owl', 'Frog', 'Elephant'],
      },
      sea: {
        name: 'Sea',
        effect: (now, next) =>
          now === 0
            ? `Bots go on for ${duration(next)} longer while you’re away`
            : `Bots go on for ${duration(now)}${now === next ? '' : ` → ${duration(next)}`} longer while you’re away`,
        all: 'your bots never stop.',
        pictures: ['Fish', 'Whale', 'Crab', 'Octopus', 'Anchor', 'Sailing boat'],
      },
      sky: {
        name: 'Sky',
        effect: gains('from every acclaim'),
        all: 'what you earn counts twice for acclaim.',
        pictures: ['Moon', 'Sun', 'Rocket', 'Balloon', 'Rain', 'Aeroplane'],
      },
      town: {
        name: 'Town',
        effect: gains('for everything'),
        all: 'tools you had before are free.',
        pictures: ['Castle', 'Lighthouse', 'Train', 'Windmill', 'Coffee', 'Clock'],
      },
    } satisfies Record<Set, { name: string; effect: Effect; all: string; pictures: string[] }>,
  },
}

export type Later = typeof en
