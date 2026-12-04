<script>
  import { onMount } from 'svelte'
  import { ajouterJours, cleJour, estAujourdhui, formaterHeure, heureDecimale } from './dates.js'
  import { NATURES } from '$lib/partiels/natures.js'

  let { cours, debut, jours, conges, heureMin, heureMax, onselect } = $props()

  const LIBELLES_CHANGEMENT = { nouveau: 'Nouveau', deplace: 'Déplacé', salle: 'Salle' }
  let maintenant = $state(Date.now())

  onMount(() => {
    const minuteur = setInterval(() => (maintenant = Date.now()), 30000)
    return () => clearInterval(minuteur)
  })

  function placer(liste) {
    const resultat = []
    let groupe = []
    let voies = []
    let finGroupe = 0
    const fermerGroupe = () => {
      for (const c of groupe) c.nbVoies = voies.length
      groupe = []
      voies = []
    }
    for (const c of [...liste].sort((a, b) => a.debut - b.debut)) {
      if (c.debut >= finGroupe) fermerGroupe()
      let voie = voies.findIndex(fin => fin <= c.debut)
      if (voie === -1) voie = voies.push(0) - 1
      voies[voie] = c.fin
      const place = { ...c, voie }
      groupe.push(place)
      resultat.push(place)
      finGroupe = Math.max(finGroupe, c.fin)
    }
    fermerGroupe()
    return resultat
  }

  let colonnes = $derived(
    Array.from({ length: jours }, (_, i) => {
      const date = ajouterJours(debut, i)
      const lendemain = ajouterJours(debut, i + 1)
      return {
        date,
        aujourdhui: estAujourdhui(date),
        conge: conges.includes(cleJour(date)),
        cours: placer(cours.filter(c => c.debut >= date.getTime() && c.debut < lendemain.getTime()))
      }
    })
  )

  let ligneMaintenant = $derived(((heureDecimale(maintenant) - heureMin) / (heureMax - heureMin)) * 100)

  const position = c => {
    const total = heureMax - heureMin
    const haut = Math.max(heureDecimale(c.debut), heureMin)
    return `top:${((haut - heureMin) / total) * 100}%;` +
      `height:${((heureDecimale(c.fin) - haut) / total) * 100}%;` +
      `left:${(c.voie / c.nbVoies) * 100}%;width:${100 / c.nbVoies}%;--couleur:${c.couleur}`
  }
</script>

<div class="grille" style="--colonnes:{jours};--heures:{heureMax - heureMin}">
  {#each colonnes as colonne}
    <div class="entete" class:aujourdhui={colonne.aujourdhui}>
      <span>{colonne.date.toLocaleDateString('fr-FR', { weekday: 'short' })}</span>
      <span class="numero">{colonne.date.getDate()}</span>
    </div>
  {/each}

  {#each colonnes as colonne}
    <div class="jour" class:aujourdhui={colonne.aujourdhui} class:conge={colonne.conge}>
      {#each colonne.cours as c (c.uid)}
        <button
          class="cours"
          class:entreprise={c.estEntreprise}
          class:partiel={c.partiel}
          style="{position(c)}{c.partiel ? `;--epreuve:${NATURES[c.partiel.nature].couleur}` : ''}"
          onclick={() => onselect(c)}
        >
          {#if c.partiel || c.changement}
            <span class="badges">
              {#if c.partiel}<span class="badge epreuve">{NATURES[c.partiel.nature].libelle}</span>{/if}
              {#if c.changement}<span class="badge jaune">{LIBELLES_CHANGEMENT[c.changement]}</span>{/if}
            </span>
          {/if}
          <strong>{c.estEntreprise ? (colonne.conge ? 'Congé' : 'Entreprise') : c.matiereAffichee}</strong>
          <span>{formaterHeure(c.debut)}–{formaterHeure(c.fin)}{c.type ? ` · ${c.type}` : ''}</span>
          {#if c.salle}<span>{c.salle}</span>{/if}
        </button>
      {/each}
      {#if colonne.aujourdhui && ligneMaintenant >= 0 && ligneMaintenant <= 100}
        <div class="maintenant" style="top:{ligneMaintenant}%"></div>
      {/if}
    </div>
  {/each}
</div>

<style>
  .grille {
    display: grid;
    grid-template-columns: repeat(var(--colonnes), minmax(0, 1fr));
    grid-template-rows: 52px calc(var(--heures) * 56px);
    gap: 0 2px;
  }
  .entete {
    position: sticky;
    top: 0;
    z-index: 3;
    background: #15131f;
    box-shadow: 0 0 0 2px #15131f;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 2px 0 6px;
    font-size: 11px;
    color: #a9a3c2;
    text-transform: capitalize;
  }
  .numero {
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    font-size: 15px;
    color: #ece9f5;
  }
  .entete.aujourdhui { color: #c9bbff; font-weight: 700; }
  .entete.aujourdhui .numero { background: #8b6cff; color: #fff; }
  .jour {
    position: relative;
    border-bottom: 1px solid #26223a;
    border-radius: 6px;
    background: repeating-linear-gradient(#26223a 0 1px, transparent 1px 56px);
  }
  .jour.aujourdhui {
    background: repeating-linear-gradient(#34305a 0 1px, transparent 1px 56px), #211d36;
    box-shadow: inset 0 0 0 1px #4b3f86;
  }
  .jour.conge { opacity: 0.3; }
  .cours {
    position: absolute;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: 3px 4px;
    border: 1px solid #15131f;
    border-radius: 6px;
    background: var(--couleur);
    font-size: 11px;
    line-height: 1.25;
    text-align: left;
  }
  .cours strong { font-size: 12px; overflow-wrap: break-word; hyphens: auto; max-width: 100%; }
  .cours span { color: #ecebf5; }
  .cours.entreprise {
    background: #22304a;
    border: 1px solid #2f4266;
    border-left: 4px solid #5b8def;
    color: #d6e4ff;
  }
  .cours.entreprise span { color: #9fb6e0; }
  .cours.partiel { border: 2px solid var(--epreuve); }
  .badges { display: flex; flex-wrap: wrap; gap: 2px; margin-bottom: 2px; }
  .badge { padding: 0 4px; border-radius: 4px; font-size: 9px; font-weight: 700; text-transform: uppercase; color: #15131f !important; }
  .badge.epreuve { background: var(--epreuve); }
  .badge.jaune { background: #ffd166; }
  .maintenant {
    position: absolute;
    left: -3px;
    right: 0;
    height: 2px;
    background: #ff3b3b;
    pointer-events: none;
    z-index: 2;
  }
  .maintenant::before {
    content: '';
    position: absolute;
    left: -3px;
    top: -3px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #ff3b3b;
  }
</style>
