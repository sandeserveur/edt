<script>
  import { ajouterJours, cleJour, debutVue, estAujourdhui } from './dates.js'
  import { NATURES } from '$lib/partiels/natures.js'

  let { cours, conges, mois, onjour, onchanger } = $props()

  let toucher = null

  let coursParJour = $derived.by(() => {
    const parJour = new Map()
    for (const c of cours) {
      const cle = cleJour(c.debut)
      if (!parJour.has(cle)) parJour.set(cle, [])
      parJour.get(cle).push(c)
    }
    return parJour
  })

  let jours = $derived.by(() => {
    const premier = debutVue(mois, 7)
    const nbJoursMois = new Date(mois.getFullYear(), mois.getMonth() + 1, 0).getDate()
    const nbSemaines = Math.ceil((Math.round((mois - premier) / 86400000) + nbJoursMois) / 7)
    return Array.from({ length: nbSemaines * 7 }, (_, i) => {
      const date = ajouterJours(premier, i)
      const cle = cleJour(date)
      const tous = coursParJour.get(cle) ?? []
      const liste = tous.filter(c => c.evenement?.genre !== 'perso')
      const genre = conges.includes(cle) ? 'conge' : liste.some(c => c.estEntreprise) ? 'entreprise' : liste.length ? 'ecole' : 'libre'
      return {
        date,
        genre,
        horsMois: date.getMonth() !== mois.getMonth(),
        aujourdhui: estAujourdhui(date),
        epreuves: liste.filter(c => c.partiel).map(c => c.partiel.nature),
        evenements: tous.filter(c => c.evenement?.genre === 'perso').map(c => c.couleur)
      }
    })
  })

  let bilan = $derived.by(() => {
    const duMois = jours.filter(j => !j.horsMois)
    const compter = genre => duMois.filter(j => j.genre === genre).length
    return { ecole: compter('ecole'), entreprise: compter('entreprise'), conge: compter('conge'), epreuves: duMois.reduce((n, j) => n + j.epreuves.length, 0) }
  })

  function debutToucher(e) {
    toucher = { x: e.touches[0].clientX, y: e.touches[0].clientY }
  }

  function finToucher(e) {
    if (!toucher) return
    const dx = e.changedTouches[0].clientX - toucher.x
    const dy = e.changedTouches[0].clientY - toucher.y
    toucher = null
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) onchanger(dx < 0 ? 1 : -1)
  }
</script>

<div class="vue-mois" ontouchstart={debutToucher} ontouchend={finToucher}>
  <div class="grille">
    {#each ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'] as nom}
      <span class="nom-jour">{nom}</span>
    {/each}
    {#each jours as jour (jour.date.getTime())}
      <button class="jour {jour.genre}" class:hors-mois={jour.horsMois} class:aujourdhui={jour.aujourdhui} onclick={() => onjour(jour.date)}>
        <span class="numero">{jour.date.getDate()}</span>
        <span class="epreuves">
          {#each jour.epreuves as nature}<span class="pastille" style="background:{NATURES[nature].couleur}"></span>{/each}
          {#each jour.evenements as couleur}<span class="pastille perso" style="background:{couleur}"></span>{/each}
        </span>
      </button>
    {/each}
  </div>

  <div class="legende">
    <span><span class="carre ecole"></span>École</span>
    <span><span class="carre entreprise"></span>Entreprise</span>
    <span><span class="carre conge"></span>Congé</span>
    {#each Object.values(NATURES) as { libelle, couleur }}
      <span><span class="pastille" style="background:{couleur}"></span>{libelle}</span>
    {/each}
  </div>

  <p class="bilan">
    <strong>{bilan.ecole}</strong> jours d'école · <strong>{bilan.entreprise}</strong> en entreprise{bilan.conge ? ` · ${bilan.conge} de congé` : ''} · <strong>{bilan.epreuves}</strong> épreuve{bilan.epreuves > 1 ? 's' : ''}
  </p>
</div>

<style>
  .vue-mois { flex: 1; min-height: 0; overflow-y: auto; touch-action: pan-y; }
  .grille { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
  .nom-jour { text-align: center; font-size: 11px; color: var(--texte-doux); }
  .jour {
    height: 62px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: flex-start;
    padding: 4px;
    border-radius: 8px;
    background: transparent;
    text-align: left;
  }
  .jour.ecole, .carre.ecole { background: #3a2f63; }
  .jour.entreprise, .carre.entreprise { background: #22304a; }
  .jour.entreprise { border-left: 3px solid #5b8def; }
  .jour.conge, .carre.conge { background: #2a2733; }
  .jour.conge .numero { text-decoration: line-through; color: var(--texte-discret); }
  .jour.hors-mois { opacity: 0.35; }
  .jour.aujourdhui { box-shadow: inset 0 0 0 2px var(--accent); }
  .numero { font-size: 13px; }
  .epreuves { display: flex; flex-wrap: wrap; gap: 3px; }
  .pastille { display: inline-block; width: 8px; height: 8px; border-radius: 50%; }
  .pastille.perso { border-radius: 2px; }
  .legende { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 14px; font-size: 12px; color: var(--texte-doux); }
  .legende > span { display: flex; align-items: center; gap: 4px; }
  .carre { width: 12px; height: 12px; border-radius: 3px; }
  .bilan { margin-top: 16px; padding: 10px; border-radius: 10px; background: var(--surface); font-size: 13px; color: var(--texte-doux); }
  .bilan strong { color: var(--texte); }
</style>
