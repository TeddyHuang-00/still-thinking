<!-- A piece of film on a light table -->
<svg viewBox="0 0 120 60" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <rect width="120" height="60" fill="#eef0ee" />
  <g transform="rotate(-6 60 30)">
    <rect x="-10" y="7" width="140" height="46" fill="#171310" />
    {#each { length: 14 }, at (at)}
      <rect x={-7 + at * 10} y="9.5" width="5" height="4" rx="1" fill="#eef0ee" />
      <rect x={-7 + at * 10} y="46.5" width="5" height="4" rx="1" fill="#eef0ee" />
    {/each}
    <g transform="translate(-22 16)">
      <rect width="44" height="28" rx="1.5" fill="#7fb6cf" />
      <path fill="#4c8790" d="M0 15L12 7L24 16L34 9L44 15V28H0Z" />
      <path fill="#1c4038" d="M0 22L16 16L30 23L44 18V28H0Z" />
    </g>
    <g transform="translate(26 16)">
      <rect width="44" height="28" rx="1.5" fill="#f08c2e" />
      <rect width="44" height="9" rx="1.5" fill="#3b62a3" />
      <path fill="#d9634a" d="M0 7H44V11H0Z" />
      <circle cx="28" cy="13" r="4" fill="#fff6d5" />
      <rect y="17" width="44" height="11" fill="#1d5a77" />
      <path fill="#ffd98a" d="M25 18.500H31V19.500H25ZM23.500 21H32V22H23.500ZM26 24H33V25H26Z" />
      <path fill="#15131a" d="M0 11L20 17H0Z" />
    </g>
    <g transform="translate(74 16)">
      <rect width="44" height="28" rx="1.5" fill="#8e8e8c" />
      <circle cx="30" cy="8" r="3.5" fill="#e9e9e6" />
      <path fill="#c9c9c5" d="M0 28L18 8L31 28Z" />
      <path fill="#4a4a49" d="M18 8L31 28H20Z" />
      <path fill="#222" d="M0 24L10 21L24 25L44 21V28H0Z" />
    </g>
  </g>
  <path
    fill="none"
    stroke="#d02a1e"
    stroke-width="2.4"
    stroke-linecap="round"
    transform="rotate(-6 60 30)"
    d="M34 12C52 7 74 11 75 30S56 49 42 47S20 41 24 24S46 9 60 11"
  />
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: 100%;
  }
</style>
