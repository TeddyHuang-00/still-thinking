<script lang="ts">
  import { appearance } from '../themes/appearance.svelte'

  /** Names a pane, in themes that arrange the page in panes. */
  let { name }: { name: string } = $props()
</script>

{#if appearance.theme?.layout?.panes}<span class="title" aria-hidden="true">
    {appearance.terms.panes?.[name] ?? name}
  </span>{/if}
