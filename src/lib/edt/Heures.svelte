<script>
  import { HAUTEUR_ENTETE, MARGE_BAS } from './mesures.js'

  let { heureMin, heureMax, hauteurHeure } = $props()

  let heures = $derived(Array.from({ length: heureMax - heureMin + 1 }, (_, i) => heureMin + i))
</script>

<div class="heures" style="height:{HAUTEUR_ENTETE + (heureMax - heureMin) * hauteurHeure + MARGE_BAS}px">
  <div class="coin"></div>
  {#each heures as heure, i}
    <span style="top:{HAUTEUR_ENTETE + i * hauteurHeure}px">{heure}h</span>
  {/each}
</div>

<style>
  .heures {
    position: relative;
    flex-shrink: 0;
    width: 32px;
    font-size: 10px;
    color: var(--texte-faible);
  }
  .coin {
    position: sticky;
    top: 0;
    z-index: 3;
    height: 45px;
    background: var(--fond);
  }
  span {
    position: absolute;
    left: 0;
    transform: translateY(-50%);
  }
</style>
