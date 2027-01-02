<script lang="ts">
  import { inProgress } from '../engine/board'
  import { engine } from '../engine/client.svelte'
  import { playerBoard, type Play } from '../engine/games'
  import { text } from '../text'
  import Confirm from './Confirm.svelte'
  import Switch from './Switch.svelte'

  let { game }: { game: Play } = $props()
  const manual = $derived(engine.noHelp(game))
  const words = $derived(text.noHelp)
  const detail = $derived(game === 'tower' ? words.tower : manual ? words.off : '')
  let asking = $state(false)

  function apply(on: boolean) {
    asking = false
    engine.act({ noHelp: { board: playerBoard(game), on } })
  }

  function change(on: boolean) {
    if (on && game === 'tower' && inProgress('tower', engine.tower!.board)) asking = true
    else apply(on)
  }
</script>

<Confirm
  question={text.discard.question}
  confirm={words.fresh}
  cancel={text.discard.cancel}
  {asking}
  onconfirm={() => apply(true)}
  oncancel={() => (asking = false)}
>
  <Switch
    label={words.label}
    note={[detail, words.note].filter(Boolean).join(' ')}
    on={manual}
    onchange={change}
  />
</Confirm>
