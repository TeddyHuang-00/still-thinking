<script lang="ts">
  import CosyFrame from '../cosy/Frame.svelte'
  import type { FrameProps } from '../types'
  import Scene from './Scene.svelte'

  let props: FrameProps = $props()
</script>

<Scene />
<CosyFrame {...props} />
