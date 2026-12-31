<script lang="ts">
  // It comes with the menu, so that it is there at once.
  import whale from './whale.webp?inline'
</script>

<div class="stream" aria-hidden="true">
  <div class="bar"><i></i><i></i><i></i></div>
  <div class="room"><img src={whale} alt="" /></div>
</div>

<style>
  .stream {
    display: grid;
    grid-template-rows: 15cqi 1fr;
    height: 100%;
    padding: 7cqi;
    background: #cfe8fc;
  }

  .bar {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 2.5cqi;
    padding-right: 4cqi;
    border: 1.6cqi solid #1b2a66;
    border-radius: 6cqi 6cqi 0 0;
    background: repeating-linear-gradient(-45deg in srgb, #4c7be0 0 5cqi, #2c5fd6 5cqi 10cqi);
  }

  i {
    width: 5cqi;
    height: 5cqi;
    border: 1.2cqi solid #1b2a66;
    border-radius: 50%;
    background: #fff;
  }

  i:first-child {
    background: #e89a24;
  }

  .room {
    position: relative;
    border: 1.6cqi solid #1b2a66;
    border-top: 0;
    border-radius: 0 0 6cqi 6cqi;
    background: linear-gradient(#e8f4ff, #8cc4f3);
  }

  img {
    position: absolute;
    bottom: 0;
    left: 50%;
    height: 118%;
    border-radius: 0 0 4.5cqi 4.5cqi;
    translate: -50% 0;
  }
</style>
