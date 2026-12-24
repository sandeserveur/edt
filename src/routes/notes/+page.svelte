<script>
  import { invalidate } from '$app/navigation'
  import { api } from '#lib/api.js'
  import { estAujourdhui, formaterHeure } from '#lib/edt/dates.js'
  import { formaterNombre, nomMatiere, nomUe } from '#lib/notes/libelles.js'
  import { MINIMUM_MATIERE } from '#lib/notes/moyennes.js'
  import Icone from '#lib/ui/Icone.svelte'

  const STATUTS = ['ok', 'sous-moyenne', 'sous-minimum', 'vide']
  const LIBELLES_STATUT = { ok: '≥ 10', 'sous-moyenne': '< 10', 'sous-minimum': 'Note < 7', vide: 'Sans note' }

  let { data } = $props()

  let releve = $derived(data.releve)
  let choisie = $state(null)
  let parDefaut = $derived(releve.periodes.findLast(p => p.ues.some(u => u.statut !== 'vide'))?.libelle ?? releve.periodes[0]?.libelle)
  let active = $derived(releve.periodes.find(p => p.libelle === (choisie ?? parDefaut)) ?? { libelle: null, ues: [] })
  let actualisation = $state(false)
  let ajoutPour = $state(null)
  let saisie = $state({ note: '', bareme: 20, coefficient: 1, libelle: '' })
  let erreur = $state('')
  let ouverte = $state(null)
  let generalOuvert = $state(false)

  let derniereMaj = $derived(releve.derniereMaj ? new Date(releve.derniereMaj) : null)
  let comptes = $derived(Object.fromEntries(STATUTS.map(s => [s, active.ues.filter(u => u.statut === s).length])))
  let aDesManuelles = $derived(active.ues.some(u => u.matieres.some(m => m.notes.some(n => n.manuelle))))

  const moyenne = valeur => (valeur === null || valeur === undefined ? '—' : formaterNombre(Math.round(valeur * 100) / 100))
  const position = (valeur, { min, max }) => (max > min ? Math.min(100, Math.max(0, ((valeur - min) / (max - min)) * 100)) : 50)
  const sur20 = valeur => Math.min(100, Math.max(0, (valeur / 20) * 100))
  const niveauNote = n => (n.note / n.bareme < MINIMUM_MATIERE / 20 ? 'danger' : n.note / n.bareme < 0.5 ? 'alerte' : '')
  const nomUeLisible = libelle => nomUe(libelle).replace(/\s*&\s*/g, ' & ')
  const niveau = m => (m.coefficient === 0 || m.moyenne === null ? '' : m.moyenne < MINIMUM_MATIERE ? 'danger' : m.moyenne < 10 ? 'alerte' : '')

  async function actualiser() {
    actualisation = true
    await api('/api/notes/synchro', { methode: 'POST' }).catch(() => {})
    await invalidate('app:notes')
    actualisation = false
  }

  function ouvrirAjout(matiere) {
    ajoutPour = ajoutPour === matiere.libelle ? null : matiere.libelle
    saisie = { note: '', bareme: 20, coefficient: 1, libelle: '' }
    erreur = ''
  }

  async function ajouter(e) {
    e.preventDefault()
    try {
      await api('/api/notes/manuelles', { methode: 'POST', corps: { periode: active.libelle, matiere: ajoutPour, ...saisie } })
    } catch (err) {
      erreur = err.message
      return
    }
    ajoutPour = null
    await invalidate('app:notes')
  }

  async function supprimer(note) {
    await api(`/api/notes/manuelles/${note.id}`, { methode: 'DELETE' })
    await invalidate('app:notes')
  }
</script>

{#snippet entete(matiere, depliable)}
  <span class="nom">{nomMatiere(matiere.libelle)}<span class="coef chiffre">coef {formaterNombre(matiere.coefficient)}</span></span>
  <span class="moyenne-matiere chiffre {niveau(matiere)}">
    {#if matiere.depuisBulletin}<span class="source" title="Moyenne officielle du bulletin PRONOTE">bulletin</span>{/if}
    {moyenne(matiere.moyenne)}
    <span class="chevron" class:cache={!depliable} class:tourne={ouverte === matiere.libelle}><Icone nom="bas" taille={16} /></span>
  </span>
{/snippet}

<header class="titre-page">
  <h1>Notes</h1>
  <button class="bouton-icone" onclick={actualiser} disabled={actualisation} aria-label="Actualiser depuis PRONOTE">
    <span class="rotation" class:tourne={actualisation}><Icone nom="actualiser" /></span>
  </button>
</header>
<p class="sous-titre">
  {#if actualisation}Lecture de PRONOTE…{:else if derniereMaj}PRONOTE lu {estAujourdhui(derniereMaj) ? "aujourd'hui" : `le ${derniereMaj.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}`} à {formaterHeure(derniereMaj)}{:else}Pas encore lu{/if}
</p>
{#if releve.erreur}<p class="message-erreur"><Icone nom="attention" taille={18} />{releve.erreur}</p>{/if}

{#if releve.periodes.length > 1}
  <div class="segmente periodes">
    {#each releve.periodes as p (p.libelle)}
      <button class:actif={p.libelle === active.libelle} onclick={() => (choisie = p.libelle)}>{p.libelle}</button>
    {/each}
  </div>
{/if}

{#if active.general}
  {@const g = active.general}
  <button class="carte heros" onclick={() => (generalOuvert = !generalOuvert)} aria-expanded={generalOuvert}>
    <span class="libelle-heros">Moyenne générale <span class="chevron" class:tourne={generalOuvert}><Icone nom="bas" taille={16} /></span></span>
    <span class="valeur chiffre"><strong class:ok={g.moyenne >= 10} class:ko={g.moyenne < 10}>{moyenne(g.moyenne)}</strong><span>/20</span></span>
    <span class="echelle" aria-hidden="true">
      <span class="remplie" class:ko={g.moyenne < 10} style:width="{sur20(g.moyenne)}%"></span>
      <i class="seuil"></i>
      {#if g.promo !== null}<i class="promo" style:left="{sur20(g.promo)}%"></i>{/if}
    </span>
    <span class="graduations chiffre" aria-hidden="true"><span>0</span><span>10</span><span>20</span></span>
    <span class="stats">
      {#if g.rang}<span class="stat"><strong class="chiffre">{g.rang}<small>/{g.rangMax}</small></strong><span>Rang</span></span>{/if}
      {#if g.promo !== null}<span class="stat"><strong class="chiffre">{moyenne(g.promo)}</strong><span><i class="trait"></i>Promo</span></span>{/if}
      {#if g.ectsMax}<span class="stat"><strong class="chiffre">{g.ects ?? 0}<small>/{g.ectsMax}</small></strong><span>ECTS</span></span>{/if}
    </span>
    {#if generalOuvert && g.annuel.moyenne !== null}
      <span class="annuel">
        <span>Moyenne annuelle</span>
        <strong class="chiffre">{moyenne(g.annuel.moyenne)}{#if g.annuel.ectsMax}<small> · {g.annuel.ects ?? 0}/{g.annuel.ectsMax} ECTS</small>{/if}</strong>
      </span>
    {/if}
  </button>
{/if}

{#if active.ues.length}
  <div class="resume">
    {#if comptes.ok}<span class="puce ok"><b class="chiffre">{comptes.ok}</b> UE ≥ 10</span>{/if}
    {#if comptes['sous-moyenne'] + comptes['sous-minimum']}<span class="puce ko"><b class="chiffre">{comptes['sous-moyenne'] + comptes['sous-minimum']}</b> à rattraper</span>{/if}
    {#if comptes.vide}<span class="puce"><b class="chiffre">{comptes.vide}</b> sans note</span>{/if}
  </div>
  {#if aDesManuelles}<p class="legende-haut"><i></i>Note ajoutée à la main (Moodle, TP…), comptée dans les moyennes</p>{/if}
{/if}

{#each active.ues as ue (ue.libelle)}
  <section class="carte ue {ue.statut}">
    <header>
      <div class="titre-ue">
        <h2>{nomUeLisible(ue.libelle)}</h2>
        <span class="meta chiffre">coef {formaterNombre(ue.coefficient)}{ue.ects ? ` · ${formaterNombre(ue.ects)} ECTS` : ''}</span>
      </div>
      <div class="note-ue">
        <strong class="chiffre">{moyenne(ue.moyenne)}</strong>
        <span class="statut">{LIBELLES_STATUT[ue.statut]}</span>
      </div>
    </header>
    {#if ue.moyenne !== null}
      <div class="jauge" aria-hidden="true"><span style:width="{sur20(ue.moyenne)}%"></span><i></i></div>
    {/if}
    {#if ue.besoin !== null}
      <p class="besoin" class:impossible={ue.besoin > 20}>
        <Icone nom={ue.besoin > 20 ? 'attention' : 'cible'} taille={16} />
        <span>{#if ue.besoin > 20}10 n'est plus atteignable dans cette UE{:else}Il te faut <b class="chiffre">{moyenne(ue.besoin)}</b> sur ce qui reste : {ue.restant.map(nomMatiere).join(', ')}{/if}</span>
      </p>
    {/if}

    {#each ue.matieres as matiere (matiere.libelle)}
      <div class="matiere" class:sans-poids={matiere.coefficient === 0}>
        {#if matiere.bulletin}
          <button class="ligne depliable" onclick={() => (ouverte = ouverte === matiere.libelle ? null : matiere.libelle)} aria-expanded={ouverte === matiere.libelle}>
            {@render entete(matiere, true)}
          </button>
        {:else}
          <div class="ligne">{@render entete(matiere, false)}</div>
        {/if}
        {#if ouverte === matiere.libelle && matiere.bulletin}
          {@const b = matiere.bulletin}
          <div class="detail">
            <div class="mini-stats">
              {#if b.rang}<span><strong class="chiffre">{b.rang}<small>/{b.rangMax}</small></strong>Rang</span>{/if}
              {#if b.promo.moyenne !== null}<span><strong class="chiffre">{moyenne(b.promo.moyenne)}</strong>Promo</span>{/if}
              {#if b.absences && b.absences !== '0h00'}<span><strong>{b.absences}</strong>Absences</span>{/if}
            </div>
            {#if b.promo.min !== null && b.promo.max !== null}
              <div class="piste">
                {#if b.promo.moyenne !== null}<span class="repere promo" style:left="{position(b.promo.moyenne, b.promo)}%"></span>{/if}
                <span class="repere moi" style:left="{position(b.moyenne, b.promo)}%"></span>
              </div>
              <div class="bornes chiffre">
                <span>min {moyenne(b.promo.min)}</span>
                <span class="legende"><i class="moi"></i>toi<i class="promo"></i>promo</span>
                <span>max {moyenne(b.promo.max)}</span>
              </div>
            {/if}
          </div>
        {/if}
        <div class="notes">
          {#each matiere.notes as note (note.id)}
            <span class="note chiffre {niveauNote(note)}" class:manuelle={note.manuelle}>
              <b>{formaterNombre(note.note)}</b><span class="bareme">/{formaterNombre(note.bareme)}</span>
              {#if note.coefficient !== 1}<span class="poids">×{formaterNombre(note.coefficient)}</span>{/if}
              {#if note.libelle}<span class="origine">{note.libelle}</span>{/if}
              {#if note.manuelle}<button class="retirer" onclick={() => supprimer(note)} aria-label="Supprimer cette note"><Icone nom="fermer" taille={12} epaisseur={2.5} /></button>{/if}
            </span>
          {/each}
          <button class="ajouter" class:ouvert={ajoutPour === matiere.libelle} onclick={() => ouvrirAjout(matiere)} aria-label="Ajouter une note en {nomMatiere(matiere.libelle)}"><Icone nom="plus" taille={14} epaisseur={2.5} /></button>
        </div>
        {#if ajoutPour === matiere.libelle}
          <form onsubmit={ajouter}>
            <label class="champ">Note <input type="number" inputmode="decimal" step="0.01" min="0" bind:value={saisie.note} required /></label>
            <label class="champ">Sur <input type="number" inputmode="decimal" step="0.01" min="1" bind:value={saisie.bareme} required /></label>
            <label class="champ">Coef <input type="number" inputmode="decimal" step="0.01" min="0" bind:value={saisie.coefficient} required /></label>
            <label class="champ large">Origine <input bind:value={saisie.libelle} placeholder="Moodle, TP…" /></label>
            {#if erreur}<p class="message-erreur large"><Icone nom="attention" taille={18} />{erreur}</p>{/if}
            <button class="bouton-principal large">Ajouter la note</button>
          </form>
        {/if}
      </div>
    {/each}
  </section>
{:else}
  <div class="vide carte">
    <Icone nom="diplome" taille={32} epaisseur={1.5} />
    <p>Aucune note récupérée pour l'instant.</p>
  </div>
{/each}


<style>
  .rotation { display: grid; }
  .rotation.tourne { animation: tourner 0.9s linear infinite; }
  @keyframes tourner { to { transform: rotate(360deg); } }
  .periodes { margin-bottom: 12px; }
  .chevron { display: inline-grid; color: var(--texte-3); transition: transform var(--duree) var(--courbe); }
  .chevron.tourne { transform: rotate(180deg); }
  .chevron.cache { visibility: hidden; }

  .heros {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 0;
    width: 100%;
    margin-bottom: 12px;
    padding: 16px;
    background: linear-gradient(160deg, #a78bfa1f, var(--surface) 60%);
    box-shadow: inset 0 0 0 1px #a78bfa26;
    font-weight: 400;
    text-align: left;
  }
  .heros:active { transform: scale(0.99); }
  .libelle-heros { display: flex; justify-content: space-between; align-items: center; font-size: 13px; font-weight: 600; color: var(--texte-2); }
  .valeur { display: flex; align-items: baseline; gap: 4px; margin: 2px 0 12px; }
  .valeur strong { font-size: 44px; font-weight: 800; line-height: 1; letter-spacing: -0.03em; }
  .valeur strong.ok { color: var(--succes); }
  .valeur strong.ko { color: var(--danger); }
  .valeur span { font-size: 18px; font-weight: 600; color: var(--texte-3); }
  .echelle { position: relative; display: block; height: 8px; border-radius: 4px; background: var(--surface-3); }
  .remplie { position: absolute; inset: 0 auto 0 0; border-radius: 4px; background: linear-gradient(90deg, #4ade8066, var(--succes)); }
  .remplie.ko { background: linear-gradient(90deg, #f8717166, var(--danger)); }
  .graduations { display: flex; justify-content: space-between; margin-top: 4px; font-size: 11px; color: var(--texte-3); }
  .echelle .seuil { position: absolute; top: -3px; left: 50%; width: 2px; height: 14px; border-radius: 1px; background: var(--texte-3); }
  .echelle .promo { position: absolute; top: -4px; width: 4px; height: 16px; border-radius: 2px; background: var(--texte); box-shadow: 0 0 0 2px var(--surface); transform: translateX(-50%); }
  .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 14px; }
  .stat { display: flex; flex-direction: column; padding: 8px 10px; border-radius: var(--rayon-s); background: #00000038; }
  .stat strong { font-size: 18px; font-weight: 750; }
  .stat small { font-size: 13px; font-weight: 600; color: var(--texte-3); }
  .stat > span { display: flex; align-items: center; gap: 5px; font-size: 12px; color: var(--texte-3); }
  .trait { width: 3px; height: 10px; border-radius: 2px; background: var(--texte); }
  .annuel { display: flex; justify-content: space-between; align-items: baseline; margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--bordure); font-size: 14px; color: var(--texte-2); }
  .annuel strong { font-size: 17px; color: var(--texte); }
  .annuel small { font-size: 13px; font-weight: 500; color: var(--texte-3); }

  .resume { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
  .puce { padding: 6px 12px; border-radius: 999px; background: var(--surface); font-size: 13px; color: var(--texte-2); }
  .puce b { margin-right: 2px; color: var(--texte); }
  .puce.ok b { color: var(--succes); }
  .puce.ko b { color: var(--danger); }

  .ue { margin-bottom: 12px; padding: 14px 14px 6px; --statut: var(--texte-3); }
  .ue.ok { --statut: var(--succes); }
  .ue.sous-moyenne, .ue.sous-minimum { --statut: var(--danger); }
  .ue header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
  .titre-ue { min-width: 0; }
  h2 { font-size: 16px; font-weight: 750; }
  .meta { font-size: 12px; color: var(--texte-3); }
  .note-ue { display: flex; flex-direction: column; align-items: flex-end; }
  .note-ue strong { font-size: 24px; font-weight: 800; line-height: 1.1; color: var(--statut); }
  .ue.vide .note-ue strong { color: var(--texte-3); }
  .statut { margin-top: 4px; padding: 1px 8px; border-radius: 999px; background: color-mix(in srgb, var(--statut) 22%, transparent); color: var(--statut); font-size: 11px; font-weight: 700; white-space: nowrap; }
  .jauge { position: relative; height: 4px; margin: 10px 0 4px; border-radius: 2px; background: var(--surface-3); }
  .jauge span { position: absolute; inset: 0 auto 0 0; border-radius: 2px; background: var(--statut); }
  .jauge i { position: absolute; top: -2px; left: 50%; width: 2px; height: 8px; background: var(--texte-3); }
  .besoin { display: flex; gap: 8px; align-items: flex-start; margin: 10px 0 4px; padding: 8px 10px; border-radius: var(--rayon-s); background: var(--surface-2); font-size: 13px; color: var(--texte-2); }
  .besoin b { font-size: 14px; color: var(--texte); }
  .besoin.impossible { background: #f871711a; color: #fecaca; }

  .matiere { padding: 12px 0 10px; border-top: 1px solid var(--bordure); }
  .ue header + .matiere, .jauge + .matiere { margin-top: 10px; }
  .matiere.sans-poids { opacity: 0.6; }
  .ligne { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
  .depliable { width: 100%; min-height: 0; padding: 0; border-radius: 0; background: none; color: inherit; font: inherit; text-align: left; }
  .depliable:active { transform: none; opacity: 0.7; }
  .nom { display: flex; flex-direction: column; min-width: 0; font-size: 15px; font-weight: 600; }
  .coef { font-size: 12px; font-weight: 400; color: var(--texte-3); }
  .moyenne-matiere { display: flex; align-items: center; gap: 6px; flex-shrink: 0; font-size: 17px; font-weight: 750; }
  .moyenne-matiere.alerte { color: var(--alerte); }
  .moyenne-matiere.danger { color: var(--danger); }
  .source { padding: 1px 6px; border-radius: 4px; background: var(--surface-3); font-size: 10px; font-weight: 700; letter-spacing: 0.03em; text-transform: uppercase; color: var(--texte-2); }

  .detail { margin: 10px 0 2px; padding: 12px; border-radius: var(--rayon-s); background: var(--surface-2); }
  .mini-stats { display: flex; gap: 20px; }
  .mini-stats span { display: flex; flex-direction: column; font-size: 12px; color: var(--texte-3); }
  .mini-stats strong { font-size: 16px; color: var(--texte); }
  .mini-stats small { font-size: 12px; color: var(--texte-3); }
  .piste { position: relative; height: 6px; margin: 22px 6px 0; border-radius: 3px; background: linear-gradient(90deg, #f8717140, #fbbf2440, #4ade8040); }
  .repere { position: absolute; top: 50%; transform: translate(-50%, -50%); }
  .repere.moi { z-index: 1; width: 14px; height: 14px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 0 3px var(--surface-2); }
  .repere.promo { width: 4px; height: 28px; border-radius: 2px; background: var(--texte); }
  .bornes { display: flex; justify-content: space-between; margin-top: 16px; font-size: 11px; color: var(--texte-3); }
  .legende { display: flex; align-items: center; }
  .legende i { flex-shrink: 0; margin: 0 5px 0 12px; }
  .legende i.moi { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); }
  .legende i.promo { width: 3px; height: 10px; border-radius: 2px; background: var(--texte); }

  .notes { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .note {
    display: inline-flex;
    align-items: baseline;
    gap: 3px;
    min-height: 28px;
    padding: 4px 10px;
    border-radius: 999px;
    background: var(--surface-2);
    font-size: 13px;
  }
  .note b { font-size: 14px; font-weight: 700; }
  .note.alerte b { color: var(--alerte); }
  .note.danger b { color: var(--danger); }
  .bareme, .poids, .origine { font-size: 12px; color: var(--texte-3); }
  .poids { margin-left: 2px; }
  .origine { margin-left: 4px; }
  .note.manuelle { padding-left: 8px; background: #a78bfa1a; box-shadow: inset 0 0 0 1px #a78bfa40; }
  .note.manuelle::before { content: ''; align-self: center; width: 6px; height: 6px; margin-right: 3px; border-radius: 50%; background: var(--accent); }
  .retirer { position: relative; align-self: center; width: 16px; min-width: 0; height: 16px; min-height: 0; margin: 0 -4px 0 2px; padding: 0; border-radius: 50%; background: none; color: var(--texte-3); }
  .retirer::after { content: ''; position: absolute; inset: -10px; }
  .ajouter {
    width: 28px;
    min-width: 0;
    height: 28px;
    min-height: 0;
    padding: 0;
    border: 1px dashed var(--bordure-forte);
    border-radius: 50%;
    background: transparent;
    color: var(--texte-3);
  }
  .ajouter.ouvert { border-style: solid; border-color: var(--accent); color: var(--accent); transform: rotate(45deg); }
  form { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 12px; padding: 12px; border-radius: var(--rayon-s); background: var(--surface-2); }
  form input { width: 100%; min-width: 0; }
  form .large { grid-column: 1 / -1; }
  form .message-erreur { margin: 0; }
  .vide { display: flex; flex-direction: column; align-items: center; gap: 8px; }
  .vide p { margin: 0; }
  .legende-haut { display: flex; gap: 8px; align-items: center; margin: -4px 4px 12px; font-size: 12px; color: var(--texte-3); }
  .legende-haut i { flex-shrink: 0; width: 6px; height: 6px; border-radius: 50%; background: var(--accent); }
</style>
