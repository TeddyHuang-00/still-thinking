<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import { text } from '../text'
  import Button from './Button.svelte'

  /** Buys whatever there is enough for, in every game, for those who know how. */
  let { onbuy }: { onbuy?: () => void } = $props()

  const things = $derived(engine.view!.bulk)

  function buy() {
    engine.act('buyAll')
    onbuy?.()
  }
</script>

<!-- It stays when there is nothing to buy, so that nothing moves. -->
{#if things !== null}
  <Button disabled={things === 0} onclick={buy}>{text.shop.buyAll(things)}</Button>
{/if}
