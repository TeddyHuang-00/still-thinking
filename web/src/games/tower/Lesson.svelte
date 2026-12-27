<script lang="ts">
  import { appearance } from '../../themes/appearance.svelte'

  /** Which of the three cards about the rules to draw. */
  let { card }: { card: number } = $props()

  const Skin = $derived(appearance.theme!.skins.towerDisk)
  /** The disks on each peg from the bottom up, and a sign in the corner. */
  const lessons: { pegs: number[][]; sign: string; target?: number }[] = [
    { pegs: [[], [3, 2, 1], []], sign: '→', target: 2 },
    { pegs: [[3], [1, 2], []], sign: '✗' },
    { pegs: [[3, 2], [], [1]], sign: '7' },
  ]
  const lesson = $derived(lessons[card]!)
</script>

<div class={{ bad: lesson.sign === '✗' }}>
  <strong>{lesson.sign}</strong>
  {#each lesson.pegs as disks, x (x)}
    <span class={['peg', { target: x === lesson.target }]} style:--x={x}></span>
    {#if x === lesson.target}
      {#each [3, 2, 1] as disk, level (disk)}
        <span class="disk place" style:--x={x} style:--level={level} style:--share={disk / 3}
        ></span>
      {/each}
    {/if}
    {#each disks as disk, level (disk)}
      <span class="disk" style:--x={x} style:--level={level} style:--share={disk / 3}>
        <Skin {disk} tallest={3} />
      </span>
    {/each}
  {/each}
</div>

<style>
  div {
    --column: 2.5rem;
    --disk-height: 1rem;

    position: relative;
    width: calc(3 * var(--column));
    height: 4.6rem;
    border-bottom: 0.35rem solid var(--outline);
  }

  strong {
    position: absolute;
    z-index: 1;
    top: -0.4rem;
    left: 50%;
    translate: -50% 0;
    padding-inline: 0.3rem;
    background: var(--surface);
    color: var(--accent);
    font-size: 1.4rem;
    font-weight: 900;
    line-height: 1.1;
  }

  .bad strong {
    color: var(--danger);
  }

  .peg,
  .disk {
    position: absolute;
    bottom: calc(var(--level, 0) * var(--disk-height));
    left: calc((var(--x) + 0.5) * var(--column));
    translate: -50% 0;
  }

  .peg {
    width: 4px;
    height: 3.6rem;
    background: var(--line);
  }

  .target {
    background: var(--accent);
  }

  .place {
    border: 1px dashed var(--accent);
    border-radius: 0.15rem;
  }

  .disk {
    width: calc(var(--column) * (0.3 + 0.62 * var(--share)));
    height: var(--disk-height);
  }

  @media (min-width: 40rem) {
    div {
      --column: 3.4rem;
      --disk-height: 1.35rem;

      height: 6rem;
    }

    .peg {
      height: 4.8rem;
    }
  }
</style>
