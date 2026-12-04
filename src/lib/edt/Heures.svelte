<script>
  let { heureMin, heureMax } = $props()

  let heures = $derived(Array.from({ length: heureMax - heureMin + 1 }, (_, i) => heureMin + i))
</script>

<div class="heures" style="height:{52 + (heureMax - heureMin) * 56 + 8}px">
  <div class="coin"></div>
  {#each heures as heure, i}
    <span style="top:{52 + i * 56}px">{heure}h</span>
  {/each}
</div>

<style>
  .heures {
    position: relative;
    flex-shrink: 0;
    width: 32px;
    font-size: 10px;
    color: #6f6990;
  }
  .coin {
    position: sticky;
    top: 0;
    z-index: 3;
    height: 45px;
    background: #15131f;
  }
  span {
    position: absolute;
    left: 0;
    transform: translateY(-50%);
  }
</style>
