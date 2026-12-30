<script lang="ts">
  import { onMount } from 'svelte'
  import { CLOSE } from '../../cast/shots'
  import { host } from '../../cast/host.svelte'
  import View from './View.svelte'

  onMount(() => host.tell('back'))
</script>

<div class="greeting"><View shot={CLOSE} beside /></div>

<style>
  .greeting {
    --corners: 14px;

    position: relative;
    height: 9rem;
    container-type: size;
    margin-block: 0.25rem 0.9rem;
    border-radius: 14px;
    box-shadow: 0 0 0 var(--thick) var(--stroke);
  }
</style>
