<script>
  import { invalidate } from '$app/navigation'
  import { api } from '$lib/api.js'
  import { cleJour, formaterDate, formaterHeure } from '$lib/edt/dates.js'
  import { compteARebours } from '$lib/partiels/compteARebours.js'
  import { NATURES } from '$lib/partiels/natures.js'
  import { formaterNombre, nomMatiere } from '$lib/notes/libelles.js'

  let { data } = $props()

  let partiels = $derived(data.partiels.filter(p => p.fin >= Date.now()))
  let cours = $derived(data.cours)
  let date = $state('')
  let nature = $state('partiel')
  let perso = $state({ debut: '08:00', fin: '10:00', matiere: '', salle: '' })
  let erreur = $state('')
  let enReglage = $state(null)

  let objectifs = $derived(new Map(data.notes.epreuves.map(e => [e.uid, e])))

  let coursDuJour = $derived(cours.filter(c => !c.estEntreprise && !c.partiel && cleJour(c.debut) === date))
  let matieres = $derived([...new Set(cours.filter(c => !c.estEntreprise).map(c => c.matiereAffichee))].sort())

  async function choisir(c) {
    await api('/api/partiels', { methode: 'POST', corps: { uid: c.uid, nature } })
    date = ''
    await invalidate('app:edt')
  }

  async function creerPerso(e) {
    e.preventDefault()
    const horodatage = heure => new Date(`${date}T${heure}`).getTime()
    const matiere = cours.find(c => c.matiereAffichee === perso.matiere)?.matiere ?? perso.matiere
    try {
      await api('/api/partiels', {
        methode: 'POST',
        corps: { nature, perso: { debut: horodatage(perso.debut), fin: horodatage(perso.fin), matiere, salle: perso.salle } }
      })
    } catch (e) {
      erreur = e.message
      return
    }
    erreur = ''
    date = ''
    perso = { debut: '08:00', fin: '10:00', matiere: '', salle: '' }
    await invalidate('app:edt')
  }

  const pourcent = valeur => `${Math.round(valeur * 100)} %`

  async function regler(uid, matiere, coefficient) {
    try {
      await api('/api/notes/epreuves', { methode: 'PUT', corps: { uid, matiere, coefficient } })
    } catch (e) {
      alert(e.message)
    }
    await invalidate('app:notes')
  }

  async function supprimer(p) {
    await api(`/api/partiels/${p.id}`, { methode: 'DELETE' })
    await invalidate('app:edt')
  }
</script>

<h1>Prochaines épreuves</h1>

{#each partiels as p (p.uid)}
  {@const objectif = objectifs.get(p.uid)}
  <div class="partiel" style="--couleur:{p.couleur}">
    <div class="infos">
      <strong><span class="nature" style="background:{NATURES[p.nature].couleur}">{NATURES[p.nature].libelle}</span> {p.matiereAffichee}</strong>
      <span>{formaterDate(p.debut)} · {formaterHeure(p.debut)}–{formaterHeure(p.fin)}{p.salle ? ` · ${p.salle}` : ''}</span>
    </div>
    <span class="compte">{compteARebours(p.debut)}</span>
    {#if p.auto}
      <span class="ds">ADE</span>
    {:else}
      <button onclick={() => supprimer(p)} aria-label="Supprimer">✕</button>
    {/if}
    <div class="objectif">
      <span>
        {#if !objectif?.matiere}
          Matière PRONOTE non trouvée
        {:else if objectif.besoin == null}
          Pas d'objectif calculable
        {:else if objectif.besoin > 20}
          <b class="rouge">10 n'est plus atteignable dans l'UE</b>
        {:else if objectif.besoin <= 0}
          UE validée quelle que soit la note
        {:else}
          Il te faut <b>{formaterNombre(Math.ceil(objectif.besoin * 100) / 100)}</b> · {pourcent(objectif.poidsMatiere)} de la matière · {pourcent(objectif.poidsUe)} de l'UE
        {/if}
      </span>
      <button class="regler" onclick={() => (enReglage = enReglage === p.uid ? null : p.uid)} aria-label="Régler l'épreuve">✎</button>
    </div>
    {#if enReglage === p.uid}
      <div class="reglage">
        <select value={objectif?.liaisonAuto ? '' : objectif?.matiere} onchange={e => regler(p.uid, e.currentTarget.value, objectif?.coefficient ?? 1)}>
          <option value="">Matière : automatique{objectif?.liaisonAuto && objectif.matiere ? ` (${nomMatiere(objectif.matiere)})` : ''}</option>
          {#each data.notes.matieres as m}<option value={m}>{nomMatiere(m)}</option>{/each}
        </select>
        <label>Coef <input type="number" step="0.05" min="0.05" value={objectif?.coefficient ?? 1} onchange={e => regler(p.uid, objectif?.liaisonAuto ? '' : objectif?.matiere, Number(e.currentTarget.value))} /></label>
      </div>
    {/if}
  </div>
{:else}
  <p class="vide">Aucune épreuve à venir.</p>
{/each}

<h1>Ajouter une épreuve</h1>
<div class="natures">
  {#each Object.entries(NATURES) as [cle, { libelle, couleur }]}
    <button class:actif={nature === cle} style="--couleur:{couleur}" onclick={() => (nature = cle)}>{libelle}</button>
  {/each}
</div>
<label class="champ">Date <input type="date" bind:value={date} /></label>

{#if date}
  {#each coursDuJour as c (c.uid)}
    <button class="cours" style="--couleur:{c.couleur}" onclick={() => choisir(c)}>
      <strong>{c.matiereAffichee}</strong>
      <span>{formaterHeure(c.debut)}–{formaterHeure(c.fin)}{c.type ? ` · ${c.type}` : ''}{c.salle ? ` · ${c.salle}` : ''}</span>
    </button>
  {:else}
    <p class="vide">Aucun cours ce jour-là.</p>
  {/each}

  <form onsubmit={creerPerso}>
    <h2>Épreuve perso</h2>
    <div class="ligne">
      <label class="champ">Début <input type="time" bind:value={perso.debut} required /></label>
      <label class="champ">Fin <input type="time" bind:value={perso.fin} required /></label>
    </div>
    <label class="champ">Matière <input bind:value={perso.matiere} list="matieres" required /></label>
    <datalist id="matieres">
      {#each matieres as m}<option value={m}></option>{/each}
    </datalist>
    <label class="champ">Salle (optionnelle) <input bind:value={perso.salle} /></label>
    <button>Créer</button>
    {#if erreur}<p class="erreur">{erreur}</p>{/if}
  </form>
{/if}

<style>
  .partiel, .cours {
    display: flex;
    gap: 10px;
    align-items: center;
    width: 100%;
    margin-bottom: 8px;
    padding: 10px;
    border-left: 4px solid var(--couleur);
    border-radius: 8px;
    background: var(--surface);
    text-align: left;
  }
  .cours { flex-direction: column; align-items: flex-start; gap: 2px; }
  .infos { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0; }
  .infos span, .cours span { font-size: 12px; color: var(--texte-doux); }
  .partiel { flex-wrap: wrap; }
  .objectif { display: flex; align-items: center; justify-content: space-between; gap: 6px; width: 100%; font-size: 13px; color: var(--texte); }
  .objectif b { font-size: 14px; }
  .objectif .rouge { color: var(--erreur); }
  .regler { padding: 0 6px; font-size: 13px; background: none; color: var(--texte-discret); }
  .reglage { width: 100%; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 6px; }
  .reglage select { flex: 1; min-width: 0; font-size: 12px; }
  .reglage label { display: flex; align-items: center; gap: 4px; }
  .reglage input { width: 64px; }
  .compte { font-weight: 700; color: var(--erreur); white-space: nowrap; }
  .ds { width: 36px; text-align: center; font-size: 11px; color: var(--texte-discret); }
  .erreur { color: var(--erreur); }
  .infos .nature { padding: 0 5px; border-radius: 4px; font-size: 10px; font-weight: 700; text-transform: uppercase; vertical-align: middle; color: var(--fond); }
  .natures { display: flex; gap: 6px; margin-bottom: 10px; }
  .natures button { border: 1px solid var(--couleur); color: var(--couleur); background: transparent; }
  .natures button.actif { background: var(--couleur); color: var(--fond); font-weight: 700; }
  .vide { color: var(--texte-discret); }
  .champ { display: flex; flex-direction: column; gap: 4px; margin-bottom: 10px; font-size: 14px; color: var(--texte-doux); }
  .ligne { display: flex; gap: 10px; }
  form { margin-top: 16px; }
  h2 { font-size: 16px; }
</style>
