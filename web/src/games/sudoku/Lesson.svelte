<script lang="ts">
  import { appearance } from '../../themes/appearance.svelte'

  /** Which of the three cards about the rules to draw. */
  let { card }: { card: number } = $props()

  const Digit = $derived(appearance.theme!.skins.sudokuDigit)
  /** Grids of four by four, and the cells that matter most in them. */
  const lessons = [
    { digits: '1.3441.32341.12.', added: [1], marked: [0, 1, 2, 3], wrong: '' },
    { digits: '1.3.3.12..4.4..3', added: [5], marked: [0, 1, 4, 5], wrong: '' },
    { digits: '1.3.3.12..4.4..3', added: [], marked: [1], wrong: '3' },
  ]
  const lesson = $derived(lessons[card]!)
  /** The digits that the pictures are about. */
  const answers: Record<string, number> = { '0 1': 2, '1 5': 4 }
</script>

<div class="sudoku-lesson">
  {#each lesson.digits as character, at (at)}
    {const answer = $derived(answers[`${card} ${at}`])}
    <span class={{ marked: lesson.marked.includes(at) }}>
      {#if answer}
        <Digit digit={answer} given={false} />
      {:else if character !== '.'}
        <Digit digit={Number(character)} given />
      {:else if lesson.wrong && lesson.marked.includes(at)}
        <s><Digit digit={Number(lesson.wrong)} given={false} /></s>
      {/if}
    </span>
  {/each}
</div>

<style>
  div {
    --cell: 1.35rem;

    display: grid;
    grid-template-columns: repeat(4, var(--cell));
    gap: var(--line-width);
    border: var(--frame-width) solid var(--outline);
    background: var(--line);
  }

  span {
    position: relative;
    display: grid;
    place-items: center;
    height: var(--cell);
    background: var(--surface);
  }

  /* The lines around the boxes. */
  span:nth-child(4n + 2) {
    box-shadow: calc(var(--line-width) * 2) 0 0 var(--text);
  }

  span:nth-child(n + 5):nth-child(-n + 8) {
    border-bottom: calc(var(--line-width) * 2) solid var(--outline);
  }

  .marked {
    background: color-mix(in srgb, var(--accent) 22%, var(--surface));
  }

  s {
    position: absolute;
    display: grid;
    inset: 0;
    place-items: center;
    text-decoration: none;
  }

  s::after {
    position: absolute;
    inset: calc(50% - 1.5px) 12%;
    height: 3px;
    background: var(--danger);
    rotate: -20deg;
    content: '';
  }

  @media (min-width: 40rem) {
    div {
      --cell: 1.8rem;
    }
  }
</style>
