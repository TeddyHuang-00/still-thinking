<!-- A row of doors. Light comes from under one of them, and another is locked. -->
<div aria-hidden="true">
  <i class="lit"></i>
  <i class="locked"></i>
  <i></i>
</div>

<style>
  div {
    display: flex;
    align-items: end;
    justify-content: center;
    gap: 7cqi;
    height: 100%;
    border-bottom: 5cqi solid var(--line);
    background: var(--surface);
  }

  i {
    position: relative;
    width: 17cqi;
    height: 34cqi;
    border: 0.8cqi solid var(--text);
    border-bottom: 0;
    border-radius: 1cqi 1cqi 0 0;
    background: var(--background);
  }

  /* The handle. */
  i::before {
    content: '';
    position: absolute;
    top: 17cqi;
    right: 2cqi;
    width: 2cqi;
    aspect-ratio: 1;
    border-radius: 50%;
    background: var(--text);
  }

  /* A keyhole instead of it. */
  .locked::before {
    right: 1.6cqi;
    width: 2.6cqi;
    aspect-ratio: 1 / 2;
    border-radius: 0;
    clip-path: polygon(20% 0, 80% 0, 100% 25%, 72% 48%, 92% 100%, 8% 100%, 28% 48%, 0 25%);
  }

  /* Somebody walks past it every now and then. */
  .lit::after {
    content: '';
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    height: 1.6cqi;
    background: linear-gradient(90deg, transparent 40%, var(--text) 40% 60%, transparent 60%) 200%
      0 / 200% 100% no-repeat color-mix(in srgb, var(--merge-accent) 60%, var(--surface));
    animation: pass 6s linear infinite;
  }

  @keyframes pass {
    0%,
    40% {
      background-position: 200% 0;
    }

    75%,
    100% {
      background-position: -100% 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .lit::after {
      animation: none;
    }
  }
</style>
