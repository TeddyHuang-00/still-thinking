<script lang="ts">
  import { appearance } from '../appearance.svelte'
  import { islands, panels, type GlyphName } from './icons'

  let { name }: { name: GlyphName } = $props()

  const other = $derived(appearance.option('style') === 'islands' ? islands[name] : undefined)
  const { box, code } = $derived(other ?? panels[name])
</script>

<svg viewBox="0 0 {box} {box}" fill={other ? 'none' : 'currentColor'} aria-hidden="true">
  <!-- Drawings of this theme, never anything that somebody has typed. -->
  <!-- eslint-disable-next-line svelte/no-at-html-tags -->
  {@html code}
</svg>
