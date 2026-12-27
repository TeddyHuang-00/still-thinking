<script lang="ts">
  import App from './App.svelte'
  import { speech } from './text/speech.svelte'
</script>

<!-- Words are read while drawing, so another language draws everything again. -->
{#key speech.language}<App />{/key}
