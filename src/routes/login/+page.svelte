<script>
  import { onMount } from 'svelte'

  let motDePasse = $state('')
  let confirmation = $state('')
  let erreur = $state('')
  let aDefinir = $state(false)
  let longueurMin = $state(8)

  onMount(async () => {
    const reponse = await fetch('/api/login')
    if (reponse.ok) ({ aDefinir, longueurMin } = await reponse.json())
  })

  async function connecter(e) {
    e.preventDefault()
    if (aDefinir && motDePasse !== confirmation) {
      erreur = 'Les deux mots de passe sont différents'
      return
    }
    const reponse = await fetch('/api/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ motDePasse })
    })
    if (reponse.ok) location.href = aDefinir ? '/reglages' : '/'
    else erreur = await reponse.text()
  }
</script>

<div class="connexion">
  <form class="carte" onsubmit={connecter}>
    <img src="/icones/icone-192.png" alt="" width="72" height="72" />
    <h1>EDT</h1>
    {#if aDefinir}
      <p class="info">Première connexion : choisis le mot de passe de ton appli.</p>
      <input type="password" bind:value={motDePasse} placeholder="Nouveau mot de passe" autocomplete="new-password" minlength={longueurMin} required />
      <input type="password" bind:value={confirmation} placeholder="Confirmer" autocomplete="new-password" minlength={longueurMin} required />
      <button class="bouton-principal">Créer et se connecter</button>
    {:else}
      <p class="info">Emploi du temps, partiels et notes</p>
      <input type="password" bind:value={motDePasse} placeholder="Mot de passe" autocomplete="current-password" required />
      <button class="bouton-principal">Se connecter</button>
    {/if}
    {#if erreur}<p class="erreur">{erreur}</p>{/if}
  </form>
</div>

<style>
  .connexion { display: grid; place-items: center; min-height: 80dvh; }
  form { display: flex; flex-direction: column; gap: 12px; width: 100%; max-width: 360px; padding: 28px 20px; text-align: center; }
  img { align-self: center; border-radius: 18px; box-shadow: var(--ombre); }
  h1 { font-size: 28px; font-weight: 800; }
  .info { margin: -4px 0 8px; color: var(--texte-3); font-size: 14px; }
  button { min-height: 48px; font-size: 16px; }
  .erreur { margin: 0; color: var(--danger); font-size: 14px; }
</style>
