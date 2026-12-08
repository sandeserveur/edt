<script>
  import { fade, fly } from 'svelte/transition'

  let { valeurs, onenregistrer, onsupprimer, onclose } = $props()

  let f = $state({ ...valeurs })
  let erreur = $state('')
  const ouvertLe = Date.now()

  const horodatage = (date, heure) => new Date(`${date}T${heure}`).getTime()

  function lendemain(date) {
    const d = new Date(`${date}T00:00`)
    d.setDate(d.getDate() + 1)
    return d.getTime()
  }

  function fermer() {
    if (Date.now() - ouvertLe > 400) onclose()
  }

  async function enregistrer(e) {
    e.preventDefault()
    try {
      await onenregistrer({
        titre: f.titre,
        debut: f.journee ? horodatage(f.date, '00:00') : horodatage(f.date, f.debut),
        fin: f.journee ? lendemain(f.date) : horodatage(f.date, f.fin),
        lieu: f.lieu,
        couleur: f.couleur,
        journee: f.journee,
        repetition: f.repetition,
        jusqua: f.repetition === 'hebdo' && f.jusqua ? horodatage(f.jusqua, '23:59') : null,
        genre: f.genre
      })
    } catch (err) {
      erreur = err.message
    }
  }
</script>

<div class="fond" onclick={fermer} role="presentation" transition:fade={{ duration: 150 }}></div>
<form class="panneau" onsubmit={enregistrer} transition:fly={{ y: 300, duration: 200 }}>
  <div class="bande" style="background:{f.couleur}"></div>
  <h2>{f.id ? "Modifier l'événement" : 'Nouvel événement'}</h2>
  <div class="genre">
    <button type="button" class:actif={f.genre === 'perso'} onclick={() => (f.genre = 'perso')}>Perso</button>
    <button type="button" class:actif={f.genre === 'cours'} onclick={() => (f.genre = 'cours')}>Cours</button>
  </div>
  {#if f.genre === 'cours'}<p class="aide">Tu pourras le marquer Partiel, QCM ou Oral depuis sa fiche, comme un cours ADE.</p>{/if}
  <label class="champ">Titre <input bind:value={f.titre} required placeholder="Oral d'anglais" /></label>
  <label class="champ">Date <input type="date" bind:value={f.date} required /></label>
  <label class="case"><input type="checkbox" bind:checked={f.journee} /> Journée entière</label>
  {#if !f.journee}
    <div class="ligne">
      <label class="champ">Début <input type="time" bind:value={f.debut} required /></label>
      <label class="champ">Fin <input type="time" bind:value={f.fin} required /></label>
    </div>
  {/if}
  <label class="champ">Lieu (optionnel) <input bind:value={f.lieu} /></label>
  <div class="ligne">
    <label class="champ">Couleur <input type="color" bind:value={f.couleur} /></label>
    <label class="champ">Répétition
      <select bind:value={f.repetition}>
        <option value="aucune">Aucune</option>
        <option value="hebdo">Chaque semaine</option>
      </select>
    </label>
  </div>
  {#if f.repetition === 'hebdo'}
    <label class="champ">Jusqu'au (optionnel) <input type="date" bind:value={f.jusqua} min={f.date} /></label>
  {/if}
  {#if erreur}<p class="erreur">{erreur}</p>{/if}
  <div class="actions">
    <button class="principal">Enregistrer</button>
    <button type="button" onclick={onclose}>Annuler</button>
    {#if f.id}<button type="button" class="danger" onclick={onsupprimer}>Supprimer</button>{/if}
  </div>
</form>

<style>
  .fond { position: fixed; inset: 0; z-index: 20; background: #0009; }
  .panneau {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 21;
    max-height: 90vh;
    overflow: auto;
    padding: 14px 20px calc(24px + env(safe-area-inset-bottom));
    border-radius: 16px 16px 0 0;
    background: var(--surface);
  }
  .bande { width: 48px; height: 5px; margin: 0 auto 16px; border-radius: 3px; }
  h2 { margin: 0 0 12px; font-size: 22px; }
  .champ { display: flex; flex-direction: column; gap: 4px; flex: 1; margin-bottom: 10px; font-size: 14px; color: var(--texte-doux); }
  .champ input[type='color'] { width: 100%; height: 40px; padding: 2px; }
  .ligne { display: flex; gap: 10px; }
  .genre { display: flex; margin-bottom: 10px; border-radius: 8px; overflow: hidden; }
  .genre button { flex: 1; border-radius: 0; padding: 8px; }
  .genre button.actif { background: var(--accent); color: #fff; }
  .aide { margin: 0 0 10px; font-size: 12px; color: var(--texte-discret); }
  .case { display: flex; gap: 8px; align-items: center; margin-bottom: 10px; font-size: 15px; }
  .case input { width: 20px; height: 20px; }
  .erreur { color: var(--erreur); }
  .actions { display: flex; gap: 10px; margin-top: 12px; }
  .actions button { padding: 10px 16px; font-size: 16px; }
  .principal { background: var(--accent); color: #fff; }
  .danger { background: var(--danger); margin-left: auto; }
</style>
