<script>
  import { HAUTEUR_ENTETE, MARGE_BAS } from './mesures.js'

  let { heureMin, heureMax, hauteurHeure } = $props()

  let heures = $derived(Array.from({ length: heureMax - heureMin + 1 }, (_, i) => heureMin + i))
</script>

<div class="heures" style="height:{HAUTEUR_ENTETE + (heureMax - heureMin) * hauteurHeure + MARGE_BAS}px">
  <div class="coin"></div>
  {#each heures as heure, i}
    <span class:premier={i === 0} style="top:{HAUTEUR_ENTETE + i * hauteurHeure}px">{heure}h</span>
  {/each}
</div>

<style>
  .heures {
    position: relative;
    flex-shrink: 0;
    width: 30px;
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    color: var(--texte-3);
  }
  .coin {
    position: sticky;
    top: 0;
    z-index: 3;
    height: 52px;
    background: var(--fond);
  }
  span {
    position: absolute;
    left: 0;
    transform: translateY(-50%);
  }
  span.premier { transform: translateY(1px); }
</style>
