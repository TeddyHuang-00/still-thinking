<script lang="ts">
  // It comes with the menu, so that it is there at once.
  import claudia from './claudia.webp?inline'
</script>

<div class="novel" aria-hidden="true">
  <i class="window"></i>
  <img src={claudia} alt="" />
  <div class="box"><b></b><i></i><i></i></div>
</div>

<style>
  .novel {
    position: relative;
    height: 100%;
    background: linear-gradient(#f6d9b8, #c98a62 78%, #8c5238 78%);
    overflow: hidden;
  }

  .window {
    position: absolute;
    top: 0;
    right: 9cqi;
    width: 26cqi;
    height: 44cqi;
    border: 1.6cqi solid #7a4630;
    border-top: 0;
    background: linear-gradient(#fff4d8, #ffdca0);
  }

  /* The box begins below the chin. */
  img {
    position: absolute;
    top: -3.5cqi;
    left: 38%;
    height: 62cqi;
    translate: -50% 0;
  }

  .box {
    position: absolute;
    right: 5cqi;
    bottom: 4cqi;
    left: 5cqi;
    display: grid;
    align-content: center;
    gap: 2.4cqi;
    height: 17cqi;
    padding: 3.4cqi 6cqi 0;
    border: 1.1cqi solid #b98a3c;
    background: #fffaf2;
  }

  .box b {
    position: absolute;
    top: -3.4cqi;
    left: 0;
    width: 32cqi;
    height: 5.6cqi;
    background: linear-gradient(90deg, #b4552f 55%, #0000);
  }

  .box i {
    height: 2cqi;
    background: #5b4136;
  }

  .box i:last-child {
    width: 62%;
  }
</style>
