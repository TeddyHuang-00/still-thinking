import type { Component } from 'svelte'
import type { Choice } from '..'
import Book from './Book.svelte'
import Crt from './Crt.svelte'
import Random from './Random.svelte'
import Terminal from './Terminal.svelte'

/** Small pictures of all that is offered, each in its own colours. */
export const previews: Record<Choice, Component> = {
  book: Book,
  terminal: Terminal,
  crt: Crt,
  random: Random,
}
