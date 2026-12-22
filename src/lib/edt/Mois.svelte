<script>
  import { ajouterJours, cleJour, debutVue, estAujourdhui } from './dates.js'
  import { NATURES } from '#lib/partiels/natures.js'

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
    {#each ['L', 'M', 'M', 'J', 'V', 'S', 'D'] as nom}
      <span class="nom-jour">{nom}</span>
    {/each}
    {#each jours as jour (jour.date.getTime())}
      <button class="jour {jour.genre}" class:hors-mois={jour.horsMois} class:aujourdhui={jour.aujourdhui} onclick={() => onjour(jour.date)}>
        <span class="numero chiffre">{jour.date.getDate()}</span>
        <span class="epreuves">
          {#each jour.epreuves as nature}<span class="pastille" style="background:{NATURES[nature].couleur}"></span>{/each}
          {#each jour.evenements as couleur}<span class="pastille perso" style="background:{couleur}"></span>{/each}
        </span>
      </button>
    {/each}
  </div>

  <div class="bilan">
    <div class="tuile"><strong class="chiffre">{bilan.ecole}</strong><span><i class="carre ecole"></i>École</span></div>
    <div class="tuile"><strong class="chiffre">{bilan.entreprise}</strong><span><i class="carre entreprise"></i>Entreprise</span></div>
    <div class="tuile"><strong class="chiffre">{bilan.epreuves}</strong><span>Épreuve{bilan.epreuves > 1 ? 's' : ''}</span></div>
  </div>
  {#if bilan.conge}<p class="conges">dont {bilan.conge} jour{bilan.conge > 1 ? 's' : ''} de congé</p>{/if}

  <div class="legende">
    <span><i class="carre conge"></i>Congé</span>
    {#each Object.values(NATURES) as { libelle, couleur }}
      <span><i class="pastille" style="background:{couleur}"></i>{libelle}</span>
    {/each}
    <span><i class="pastille perso" style="background:var(--texte-2)"></i>Perso</span>
  </div>
</div>

<style>
  .vue-mois { flex: 1; min-height: 0; overflow-y: auto; padding-top: 6px; touch-action: pan-y; }
  .grille { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
  .nom-jour { padding-bottom: 4px; text-align: center; font-size: 11px; font-weight: 700; color: var(--texte-3); }
  .jour {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: center;
    height: 58px;
    min-height: 0;
    padding: 6px 2px 7px;
    border-radius: 10px;
    background: transparent;
    font-weight: 500;
  }
  .jour.ecole, .carre.ecole { background: #a78bfa33; }
  .jour.entreprise, .carre.entreprise { background: repeating-linear-gradient(135deg, #94a3b826 0 4px, #94a3b80f 4px 8px); }
  .jour.entreprise { box-shadow: inset 0 -3px 0 #94a3b899; }
  .jour.conge, .carre.conge { background: transparent; outline: 1px dashed var(--bordure-forte); outline-offset: -1px; }
  .jour.conge .numero { text-decoration: line-through; color: var(--texte-3); }
  .jour.hors-mois { opacity: 0.3; background: none; box-shadow: none; outline: none; }
  .jour.hors-mois .epreuves { visibility: hidden; }
  .jour.aujourdhui { box-shadow: inset 0 0 0 2px var(--accent); }
  .numero { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; font-size: 14px; }
  .jour.aujourdhui .numero { background: var(--accent-plein); color: #fff; font-weight: 700; }
  .epreuves { display: flex; flex-wrap: wrap; justify-content: center; gap: 3px; min-height: 7px; }
  .pastille { display: inline-block; width: 7px; height: 7px; border-radius: 50%; }
  .pastille.perso { border-radius: 2px; }
  .bilan { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 16px; }
  .tuile { display: flex; flex-direction: column; gap: 2px; padding: 12px; border-radius: var(--rayon); background: var(--surface); }
  .tuile strong { font-size: 24px; font-weight: 800; line-height: 1.1; }
  .tuile span { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--texte-2); }
  .conges { margin: 8px 4px 0; font-size: 12px; color: var(--texte-3); }
  .legende { display: flex; flex-wrap: wrap; gap: 8px 14px; margin: 14px 4px 8px; font-size: 12px; color: var(--texte-3); }
  .legende span { display: flex; align-items: center; gap: 6px; }
  .carre { display: inline-block; width: 12px; height: 12px; border-radius: 3px; }
</style>
