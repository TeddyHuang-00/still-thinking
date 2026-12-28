<script lang="ts">
  import { appearance } from '../../themes/appearance.svelte'
  import { readCell } from './cell'

  /** Which of the three cards about the rules to draw. */
  let { card }: { card: number } = $props()

  const Skin = $derived(appearance.theme!.skins.minesCell)
  /** Boards of three by three, and the squares that matter most in them. */
  const lessons = [
    { cells: '000011.1.', marked: [7] },
    { cells: '..*.2..*.', marked: [4] },
    { cells: '11F1F2111', marked: [2, 4] },
  ]
  const lesson = $derived(lessons[card]!)
</script>

<div class="mines-lesson">
  {#each lesson.cells as character, at (at)}
    <span class={{ marked: lesson.marked.includes(at) }}>
      <Skin cell={readCell(character)} spot={at} />
    </span>
  {/each}
</div>

<style>
  div {
    --cell: 1.75rem;

    display: grid;
    grid-template-columns: repeat(3, var(--cell));
    gap: var(--line-width);
    border: var(--frame-width) solid var(--outline);
    background: var(--line);
  }

  span {
    position: relative;
    height: var(--cell);
  }

  .marked {
    z-index: 1;
    outline: 3px solid var(--accent);
    outline-offset: 1px;
  }

  @media (min-width: 40rem) {
    div {
      --cell: 2.3rem;
    }
  }
</style>
