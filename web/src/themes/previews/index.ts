import type { Component } from 'svelte'
import type { Choice } from '..'
import Book from './Book.svelte'
import Crt from './Crt.svelte'
import Editor from './Editor.svelte'
import Research from './Research.svelte'
import Film from './Film.svelte'
import Garden from './Garden.svelte'
import Novel from './Novel.svelte'
import Toybox from './Toybox.svelte'
import Random from './Random.svelte'
import Stream from './Stream.svelte'
import Terminal from './Terminal.svelte'

/** Small pictures of all that is offered, each in its own colours. */
export const previews: Record<Choice, Component> = {
  book: Book,
  terminal: Terminal,
  crt: Crt,
  editor: Editor,
  research: Research,
  garden: Garden,
  toybox: Toybox,
  film: Film,
  stream: Stream,
  novel: Novel,
  random: Random,
}
