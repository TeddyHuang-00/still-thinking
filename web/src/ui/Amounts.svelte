<script lang="ts">
  import { makes } from '../engine/games'
  import type { Stock } from '../engine/protocol'
  import { text } from '../text'

  /** Everything that comes in at once, each in the colour of its game. */
  let { of }: { of: Stock } = $props()

  const amounts = $derived(Object.entries(makes).filter(([, stock]) => of[stock] > 0))
</script>

<!-- In columns, so that everything stays where it is, however long the numbers get. -->
<dl>
  {#each amounts as [game, stock] (stock)}
    <div style:--colour="var(--{game}-accent)">
      <dt>{text.stock[stock]}</dt>
      <dd>+{text.amount(of[stock])}</dd>
    </div>
  {/each}
</dl>

<style>
  dl {
    display: grid;
    /* Four at most, and fewer where wide letters need the room. */
    grid-template-columns: repeat(auto-fill, minmax(max(9.5ch, 22%), 1fr));
    gap: 0.4rem 0.35rem;
    margin: 0;
    font-size: 0.9rem;
    line-height: 1.25;
    text-align: var(--side, center);
  }

  dt {
    color: var(--text-soft);
    font-size: 0.8rem;
  }

  dd {
    margin: 0;
    color: var(--colour);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
</style>
