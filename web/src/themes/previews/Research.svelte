<script lang="ts">
  const side = 8
  /** Mines, and the squares that nobody has dug yet */
  const mines = [10, 12, 18, 20, 29, 41, 54, 56]
  const colours = ['#440154', '#443983', '#31688e', '#21918c', '#5ec962', '#fde725']

  const squares = Array.from({ length: side * side }, (_, at) => {
    const [x, y] = [at % side, Math.floor(at / side)]
    const count = mines.filter(
      (mine) => Math.max(Math.abs((mine % side) - x), Math.abs(Math.floor(mine / side) - y)) === 1,
    ).length
    return { x: x * 7, y: y * 7, mine: mines.includes(at), colour: colours[count] }
  })

  /** Two curves of learning, 52 wide and 34 high, and the range around each */
  const curve = (top: number, pace: number) => (off: number) =>
    Array.from({ length: 27 }, (_, at) => {
      const x = at * 2
      const y = 34 * (1 - top * (1 - Math.exp(-x / pace))) + off * (1 + x / 26)
      return `${x} ${y.toFixed(2)}`
    })
  const area = (line: (off: number) => string[]) =>
    `M${line(-1.3).join('L')}L${line(1.3).reverse().join('L')}Z`
  const [ours, theirs] = [curve(0.9, 11), curve(0.58, 17)]
</script>

<!-- A page with a heat map, two curves and a table -->
<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <rect width="160" height="100" fill="#ffffff" />
  <g shape-rendering="crispEdges" fill="#1c1d22">
    <rect x="12" y="8" width="136" height="2" />
    <rect x="46" y="13" width="68" height="3" />
    <rect x="12" y="19" width="136" height="0.7" />
  </g>

  <g transform="translate(12 27)">
    {#each squares as { x, y, mine, colour } (`${x} ${y}`)}
      <rect {x} {y} width="6.6" height="6.6" fill={mine ? '#dcdee4' : colour} />
      {#if mine}
        <path d="M{x + 3.3} {y + 1.3}l2.1 3.8h-4.2z" fill="#d6322b" />
      {/if}
    {/each}
    {#each colours.slice(0, 5) as colour, at (colour)}
      <rect x="59" y={44.4 - at * 11.1} width="4" height="11.2" fill={colour} />
    {/each}
    <path class="axis" d="M63 0h1.6M63 11.1h1.6M63 22.2h1.6M63 33.3h1.6M63 44.4h1.6M63 55.5h1.6" />
  </g>

  <g transform="translate(94 27)">
    <path class="grid" d="M0 8.5h54M0 17h54M0 25.5h54" />
    <path d={area(theirs)} fill="#d9782d" opacity="0.22" />
    <path d={area(ours)} fill="#1f6fb4" opacity="0.22" />
    <path class="curve" d="M{theirs(0).join('L')}" stroke="#d9782d" />
    <path class="curve" d="M{ours(0).join('L')}" stroke="#1f6fb4" />
    <path
      class="axis"
      d="M0 0V34H54M0 8.5h-1.6M0 17h-1.6M0 25.5h-1.6M18 34v1.6M36 34v1.6M54 34v1.6"
    />
  </g>

  <g transform="translate(92 68)" shape-rendering="crispEdges" fill="#8b8f98">
    <rect width="56" height="1.2" fill="#1c1d22" />
    <rect y="3.2" width="14" height="2" fill="#1c1d22" />
    <rect x="30" y="3.2" width="8" height="2" fill="#1c1d22" />
    <rect x="48" y="3.2" width="8" height="2" fill="#1c1d22" />
    <rect y="7.2" width="56" height="0.7" fill="#1c1d22" />
    <rect y="9.8" width="21" height="2" />
    <rect x="30" y="9.8" width="8" height="2" />
    <rect x="48" y="9.8" width="8" height="2" />
    <rect y="13.6" width="17" height="2" />
    <rect x="30" y="13.6" width="8" height="2" />
    <rect x="48" y="13.6" width="8" height="2" fill="#1c1d22" />
    <rect y="17.4" width="56" height="1.2" fill="#1c1d22" />
  </g>
</svg>

<style>
  .axis,
  .grid,
  .curve {
    fill: none;
  }

  .axis {
    stroke: #1c1d22;
    stroke-width: 0.7;
  }

  .grid {
    stroke: #d9dbe0;
    stroke-width: 0.5;
  }

  .curve {
    stroke-width: 1.5;
    stroke-linejoin: round;
  }
</style>
