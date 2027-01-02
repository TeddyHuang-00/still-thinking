<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import type { TalentView } from '../engine/protocol'
  import { text } from '../text'
  import { upgrades } from '../text/upgrades'
  import { later } from '../text/later'
  import Button from './Button.svelte'
  import Confirm from './Confirm.svelte'
  import Gallery from './Gallery.svelte'
  import Icon from './Icon.svelte'
  import { icons } from './icons'
  import PaneTitle from './PaneTitle.svelte'
  import { refundQuestion, trainingQuestion } from './training'
  import Volume from './Volume.svelte'

  const build = $derived(engine.build!)

  const words = $derived(later.progress)
  /** Skills in each branch that are shown from the start. The others come one at a time. */
  const SHOWN = 5

  const branches = $derived(
    words.branches.map((branch, group) => {
      const talents = build.talents.filter((talent) => talent.group === group)
      const known = talents.filter(({ known }) => known).length
      return { ...branch, talents: talents.slice(0, Math.max(SHOWN, known + 1)) }
    }),
  )
  const open = $derived(build.talents.filter(({ canLearn }) => canLearn))
  const total = $derived(open.reduce((sum, { price }) => sum + price, 0))

  function press({ talent, canLearn, on }: TalentView) {
    if (canLearn) engine.act({ learn: talent })
    else if (on !== null) engine.act({ use: { talent, on: !on } })
  }

  let asking = $state<'publish' | 'forget'>()

  function confirm() {
    if (asking) engine.act(asking)
    asking = undefined
  }
</script>

<div class="page">
  {#if engine.volume?.ready}<Volume volume={engine.volume} />{/if}

  <section aria-labelledby="progress-heading">
    <div class="edition pane">
      <PaneTitle name="training" />
      <h2 id="progress-heading">{text.steps.edition(build.edition)}</h2>
      <p><strong>{words.acclaim(build.acclaim, build.pay)}</strong></p>
      <p class="soft">{words.about}</p>
      <label>
        <span>{words.next}</span>
        <progress value={build.progress}></progress>
      </label>
      {#if engine.view!.opening}
        {const { game, at } = $derived(engine.view!.opening)}
        {const known = $derived((engine.volume?.number ?? 1) > 1)}
        <p class="opening" style:--accent={known ? `var(--${game}-accent)` : undefined}>
          {words.opening(known ? text.games[game] : undefined, at)}
        </p>
      {/if}
      <Confirm
        question={trainingQuestion(build)}
        confirm={text.steps.newEdition}
        cancel={words.cancel}
        asking={asking === 'publish'}
        onconfirm={confirm}
        oncancel={() => (asking = undefined)}
      >
        <div class="publish">
          <Button solid disabled={build.pending === 0} onclick={() => (asking = 'publish')}>
            {text.steps.newEdition}
          </Button>
          {#if build.pending > 0}<span>{words.gain(build.pending)}</span>{/if}
        </div>
      </Confirm>
      {#if build.coming.length > 0}
        <h3 class="coming">{words.coming}</h3>
        <ul>
          {#each build.coming as upgrade (upgrade)}
            <li>
              <Icon path={icons[upgrade]} />
              <strong>{upgrades[upgrade].name}</strong>
              <span class="soft">{upgrades[upgrade].effect(0, 1)}</span>
            </li>
          {/each}
        </ul>
      {/if}
    </div>

    <div class="talents pane">
      <PaneTitle name="skills" />
      <Confirm
        question={refundQuestion(build)}
        confirm={words.forget}
        cancel={words.cancel}
        asking={asking === 'forget' && Boolean(build.refund)}
        onconfirm={confirm}
        oncancel={() => (asking = undefined)}
      >
        <div class="row">
          <h3>{words.talents}</h3>
          {#if build.talents.every(({ known }) => known)}
            <span>{words.allKnown}</span>
          {:else if build.acclaim > 0}
            <span>{words.unspent(build.unspent)}</span>
          {/if}
          {#if open.length > 1 && total <= build.unspent}
            <Button solid onclick={() => engine.act('learnAll')}>{words.learnAll}</Button>
          {/if}
          {#if build.refund && build.talents.some(({ known }) => !known)}
            <Button onclick={() => (asking = 'forget')}>{words.forget}</Button>
          {/if}
        </div>
      </Confirm>
      <div class="tree">
        {#each branches as branch (branch.name)}
          <div class="branch">
            <div class="about">
              <h4>{branch.name}</h4>
              <p>{branch.about}</p>
            </div>
            {#each branch.talents as skill (skill.talent)}
              {const { talent, price, known, canLearn, on } = $derived(skill)}
              <button
                type="button"
                data-talent={talent}
                role={on === null ? undefined : 'switch'}
                aria-checked={on ?? undefined}
                aria-disabled={!canLearn && on === null}
                class={{ known, resting: on === false }}
                onclick={() => press(skill)}
              >
                <span class="name">{words.talent[talent].name}</span>
                {#if on !== null}
                  <span class="state">{on ? words.on : words.off}<i></i></span>
                {:else}
                  <span class="price">{known ? words.known : words.price(price)}</span>
                {/if}
                <span class="about">{words.talent[talent].about}</span>
              </button>
            {/each}
          </div>
        {/each}
      </div>
    </div>
  </section>

  {#if engine.volume && !engine.volume.ready}<Volume volume={engine.volume} />{/if}
  <!-- The pictures outlast the page they are painted on. -->
  {#if engine.gallery && !engine.nonogram}
    <div class="pane"><PaneTitle name="memory" /><Gallery /></div>
  {/if}
</div>

<style>
  /* In themes with panes, these are as far from each other as all others. */
  .page {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--gap, 0);
    container-type: inline-size;
  }

  section {
    display: grid;
    align-items: start;
    gap: var(--gap, 2rem);
    padding-top: var(--above, 1.25rem);
  }

  .edition,
  .talents {
    display: grid;
    align-content: start;
    gap: 0.9rem;
    min-width: 0;
  }

  h2 {
    font-size: 1.9rem;
  }

  h3 {
    margin-right: auto;
    font: 700 1.35rem/1.2 var(--font-display);
  }

  h4 {
    font: 700 1.1rem/1.2 var(--font-display);
    color: var(--text);
  }

  .coming {
    margin-top: 0.75rem;
    font-size: 1.15rem;
  }

  ul {
    display: grid;
    gap: 0.6rem;
    padding: 0;
    list-style: none;
  }

  li {
    display: grid;
    grid-template-columns: auto 1fr;
    align-items: center;
    column-gap: 0.75rem;
    line-height: 1.3;
  }

  li > :global(svg) {
    grid-row: span 2;
  }

  .soft,
  .about {
    color: var(--text-soft);
  }

  label {
    display: grid;
    gap: 0.35rem;
    color: var(--text-soft);
    font-size: 0.9rem;
  }

  /* The next game to look forward to. */
  .opening {
    padding-left: 0.7rem;
    border-left: 4px solid var(--accent, var(--text));
    font-weight: 600;
  }

  progress {
    width: 100%;
    height: 1rem;
    border: calc(var(--line-width) * 1.5) solid var(--outline);
    border-radius: var(--radius);
    appearance: none;
    background: var(--surface);
    overflow: hidden;
  }

  progress::-webkit-progress-bar {
    background: var(--surface);
  }

  progress::-webkit-progress-value {
    background: var(--text);
  }

  progress::-moz-progress-bar {
    background: var(--text);
  }

  .publish,
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
  }

  .publish span,
  .row span {
    font-weight: 600;
  }

  .tree {
    display: grid;
    gap: 1.5rem;
  }

  .branch {
    display: grid;
    align-content: start;
    gap: 0.6rem;
  }

  .branch button {
    display: flex;
    flex-wrap: wrap;
    align-content: start;
    justify-content: end;
    gap: 0.2rem 0.75rem;
    padding: 0.7rem 0.8rem;
    border: calc(var(--line-width) * 1.5) solid var(--outline);
    border-radius: var(--radius);
    background: var(--surface);
    line-height: 1.35;
    text-align: start;
    cursor: pointer;
    touch-action: manipulation;
  }

  /* The price goes below a name whose longest word leaves no room for it. */
  .branch .name {
    flex: 1;
    min-width: min-content;
    font-weight: 700;
  }

  .branch .price {
    font-weight: 600;
  }

  .branch .about {
    flex: 1 0 100%;
    font-size: 0.93rem;
  }

  .branch [aria-disabled='true'] {
    border-color: var(--line);
    background: none;
    cursor: default;
  }

  .branch [aria-disabled='true']:not(.known) .name,
  .branch [aria-disabled='true']:not(.known) .price {
    color: var(--text-soft);
  }

  .branch .known {
    border-color: var(--text);
    box-shadow: inset 0.35rem 0 0 var(--text);
  }

  .branch .resting {
    border-color: var(--outline);
    box-shadow: inset 0.35rem 0 0 var(--line);
  }

  /* A small switch, since the whole card is one. */
  .state {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    font-weight: 600;
  }

  .state i {
    display: flex;
    width: 1.75rem;
    height: 1rem;
    padding: 2px;
    border: calc(var(--line-width) * 1.5) solid var(--outline);
    /* Round, unless the theme has no round corners. */
    border-radius: calc(var(--radius) * 99);
  }

  .state i::after {
    width: 50%;
    border-radius: inherit;
    background: var(--text-soft);
    content: '';
    transition: translate 160ms cubic-bezier(0.23, 1, 0.32, 1);
  }

  [aria-checked='true'] .state i {
    background: var(--text);
  }

  [aria-checked='true'] .state i::after {
    background: var(--surface);
    translate: 100%;
  }

  @media (prefers-reduced-motion: no-preference) {
    .branch [aria-disabled='false']:active {
      scale: 0.985;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    .branch [aria-disabled='false']:hover {
      background: color-mix(in srgb, var(--text) 7%, var(--surface));
    }
  }

  @media (min-width: 48rem) {
    .tree {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    /* What is for everybody lies across the three ways to play. */
    .branch:first-child {
      grid-column: 1 / -1;
      grid-template-columns: subgrid;
      column-gap: 1.5rem;
      align-items: stretch;
    }

    .branch:first-child > .about {
      grid-column: 1 / -1;
    }
  }

  /* Some themes have something else beside the page. */
  @container (min-width: 60rem) {
    section {
      grid-template-columns: 20rem minmax(0, 1fr);
      gap: var(--gap, 3rem);
    }
  }
</style>
