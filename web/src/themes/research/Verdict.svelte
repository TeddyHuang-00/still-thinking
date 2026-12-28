<script lang="ts">
  import { engine } from '../../engine/client.svelte'
  import { appearance } from '../appearance.svelte'

  /** What the reviewers say. Those who ask will hear more. */
  const verdicts = $derived(appearance.terms.panes!.verdicts!.split('|'))
  const last = $derived(verdicts.length - 1)
  let asked = $state(0)
  const at = $derived(engine.feats?.got.includes('reviewerTwo') ? last : Math.min(asked, last))

  function ask() {
    asked += 1
    if (asked >= last) engine.achieve('reviewerTwo')
  }
</script>

<button type="button" onclick={ask}>{verdicts[at]}</button>

<style>
  button {
    padding: 0.4rem 0;
    border: 0;
    background: none;
    font: inherit;
    text-align: left;
    touch-action: manipulation;
  }
</style>
