<!-- A light table, or a darkroom with its safelight -->
<div aria-hidden="true"></div>

<style>
  div {
    position: fixed;
    z-index: -1;
    /* Taller than the page, so that a phone shows no gap while its bars move. */
    inset: 0 0 auto;
    height: 100lvh;
    background: var(--grain), var(--leak), var(--table);
    contain: strict;
    pointer-events: none;
  }
</style>
