<script lang="ts">
  import { appearance } from '../appearance.svelte'

  let { face, got }: { face: string; got: boolean } = $props()

  const letters = $derived([...face].length)
  const wide = $derived(face.match(/[AMNWXw¥ぁ-ヶ]/g)?.length ?? 0)
  const length = $derived(Math.max(2, letters + 0.17 * wide))
  // Vinyl is as dark at night as by day.
  const ink = $derived(appearance.mode === 'dark' ? '48%' : '82%')
</script>

<!-- A sticker as on the lid of a laptop, or the outline that it left on its sheet -->
<span
  class={{ got }}
  style:--length={length}
  style:--tilt="{((Math.max(2, letters) * 7) % 5) - 2}deg"
  style:--print="color-mix(in srgb, var(--ink) {ink}, black)"
>
  <b>{face}</b>
</span>

<style>
  span {
    display: grid;
    box-sizing: border-box;
    width: 5.5rem;
    height: 6.5rem;
    padding: 0.55rem 0.25rem;
  }

  .got {
    rotate: var(--tilt);
    filter: drop-shadow(0 1px 1.5px color-mix(in srgb, black 45%, transparent));
  }

  b {
    display: grid;
    place-items: center;
    overflow: hidden;
    border: 1.5px dashed var(--line);
    border-radius: 0.95rem;
    color: var(--text-soft);
    font: 900 min(2rem, 5.2rem / var(--length)) / 1 var(--font-display);
    letter-spacing: -0.02em;
    white-space: nowrap;
  }

  .got b {
    --shine: color-mix(in srgb, white 14%, transparent);

    border: 0.25rem solid white;
    background: linear-gradient(118deg, var(--shine) 38%, transparent 38.5%), var(--print);
    color: white;
  }
</style>
