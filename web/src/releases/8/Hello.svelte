<!-- Two voices, one greeting. -->
<div aria-hidden="true">
  <b lang="ru">Привет!</b>
  <span><i></i><i></i><i></i></span>
</div>

<style>
  div {
    display: grid;
    place-content: center;
    height: 100%;
    background: var(--surface);
  }
  b,
  span {
    position: relative;
    display: flex;
    align-items: center;
    border: 0.85cqi solid currentColor;
    border-radius: var(--radius);
    background: var(--background);
  }
  b {
    margin-right: 13cqi;
    padding: 3cqi 6cqi;
    color: var(--tower-accent);
    font: 700 10cqi/1.2 var(--font-display);
  }
  b::before,
  span::after {
    position: absolute;
    top: calc(100% - 1.8cqi);
    rotate: 45deg;
    width: 4cqi;
    height: 4cqi;
    background: inherit;
    border-right: inherit;
    border-bottom: inherit;
    content: '';
  }
  b::before {
    left: 6cqi;
  }
  span {
    justify-self: end;
    gap: 2.4cqi;
    margin-top: 3cqi;
    padding: 4.5cqi 6cqi;
    color: var(--mines-accent);
  }
  span::after {
    right: 5cqi;
  }
  i {
    width: 3cqi;
    aspect-ratio: 1;
    border-radius: calc(99 * var(--radius));
    background: currentColor;
  }
  @media (prefers-reduced-motion: no-preference) {
    i {
      animation: think 1.8s ease-in-out infinite;
    }
    i:nth-child(2) {
      animation-delay: 150ms;
    }
    i:nth-child(3) {
      animation-delay: 300ms;
    }
  }
  @keyframes think {
    0%,
    36%,
    100% {
      translate: 0;
    }
    18% {
      translate: 0 -1.7cqi;
    }
  }
</style>
