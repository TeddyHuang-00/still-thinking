<script lang="ts">
  import { facesOf } from '../../cast/art'
  import { faces } from '../../cast/faces'
  import type { Face } from '../../cast/pkg/puppet'
  import { chosen } from '../hosted/chosen'

  /** One of those who look like the host, but smaller. */
  let { face }: { face: Face } = $props()
</script>

<span
  aria-hidden="true"
  style:background-image="url('{facesOf(chosen())}')"
  style:background-position-x="{(100 * faces.indexOf(face)) / (faces.length - 1)}%"
></span>

<style>
  span {
    display: block;
    flex: none;
    width: var(--size, 1.9rem);
    height: var(--size, 1.9rem);
    border-radius: var(--face-corner, 50%);
    background-color: var(--host-sky);
    background-size: 800% 100%;
    box-shadow: var(--face-ring, 0 0 0 2px var(--stroke));
  }
</style>
