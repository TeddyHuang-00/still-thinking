<script lang="ts">
  import { fade } from 'svelte/transition'
  import { studio } from '../../text/studio'
  import { itsHost } from '../hosted/chosen'

  /** Words to the right of it, or below it. */
  let { beside }: { beside: boolean } = $props()
</script>

<!-- What there is to see while there is nothing to see -->
<div class={['card', { beside }]} out:fade={{ duration: 160 }}>
  <div class="bars"><i></i><i></i><i></i></div>
  <p>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d={itsHost().sign} /></svg>
    <span>{studio.standBy}</span>
  </p>
</div>

<style>
  .card {
    position: absolute;
    inset: 0;
    display: grid;
    border-radius: var(--corners, 0);
    background: #14151c;
    overflow: hidden;
    pointer-events: none;
  }

  /* As an old screen comes on: a line that opens. */
  .bars {
    display: grid;
    grid-template-rows: 1fr 9% 21%;
    animation: open 240ms cubic-bezier(0.23, 1, 0.32, 1) backwards;
  }

  @keyframes open {
    from {
      scale: 1 0.012;
    }
  }

  i {
    --seventh: calc(100% / 7);

    background: linear-gradient(
      90deg,
      #ecebe6 var(--seventh),
      #f2d45c 0 calc(2 * var(--seventh)),
      #66cfd6 0 calc(3 * var(--seventh)),
      #66c67c 0 calc(4 * var(--seventh)),
      #db7fc4 0 calc(5 * var(--seventh)),
      #e4606a 0 calc(6 * var(--seventh)),
      #4f74d6 0
    );
  }

  i:nth-child(2) {
    background: linear-gradient(
      90deg,
      #4f74d6 var(--seventh),
      #1d1f29 0 calc(2 * var(--seventh)),
      #db7fc4 0 calc(3 * var(--seventh)),
      #1d1f29 0 calc(4 * var(--seventh)),
      #66cfd6 0 calc(5 * var(--seventh)),
      #1d1f29 0 calc(6 * var(--seventh)),
      #ecebe6 0
    );
  }

  i:nth-child(3) {
    background: linear-gradient(
      90deg,
      #2b3f7a 20%,
      #f7f6f2 0 40%,
      #3a2a66 0 60%,
      #1d1f29 0 70%,
      #2b2e3b 0 80%,
      #3c4050 0 90%,
      #1d1f29 0
    );
  }

  p {
    position: absolute;
    inset: 37% 0 auto;
    display: grid;
    justify-items: center;
    gap: 0.3rem;
    width: max-content;
    max-width: 80%;
    margin: 0 auto;
    padding: 0.8rem 1.1rem 0.85rem;
    border-radius: var(--round);
    background: var(--surface);
    box-shadow: 0 0 0 var(--thick) var(--stroke);
    color: var(--text);
    font: 400 1.05em/1.25 var(--font-display);
    text-align: center;
    text-wrap: balance;
    translate: 0 -50%;
  }

  svg {
    width: 2em;
    height: 2em;
    fill: var(--host);
  }

  /* There is only room for the sign where the face was. */
  .beside p {
    inset: 50% auto auto 56cqh;
    margin: 0;
    padding: 0.7rem;
    translate: -50% -50%;
  }

  .beside span {
    display: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .bars {
      animation: none;
    }
  }
</style>
