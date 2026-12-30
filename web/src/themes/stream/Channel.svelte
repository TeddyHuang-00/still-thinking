<script lang="ts">
  import type { Snippet } from 'svelte'
  import { faces } from '../../cast/faces'
  import { studio } from '../../text/studio'
  import { itsName } from '../hosted/chosen'
  import Portrait from './Portrait.svelte'

  /** Every bot has a small channel of its own. */
  let { at, children }: { at: number; children: Snippet } = $props()
</script>

<div class="channel">
  {@render children()}
  <i>{studio.live}</i>
  <p><Portrait face={faces[(at * 5 + 1) % faces.length]!} /><b>{itsName()}_{at + 2}</b></p>
</div>

<style>
  .channel {
    position: relative;
  }

  i {
    position: absolute;
    top: 5px;
    left: 5px;
    padding: 0 0.35rem;
    border-radius: 5px;
    background: #d6293e;
    box-shadow: 0 0 0 1.5px var(--stroke);
    color: #fff;
    font-size: 0.62rem;
    font-style: normal;
    font-weight: 800;
    line-height: 1.5;
  }

  p {
    --size: 1.35rem;

    display: flex;
    align-items: center;
    gap: 0.35rem;
    margin-top: 0.4rem;
    padding-left: 2px;
    overflow: hidden;
  }

  b {
    overflow: hidden;
    font-size: 0.76rem;
    font-weight: 800;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
