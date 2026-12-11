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

<form onsubmit={connecter}>
  <h1>EDT</h1>
  {#if aDefinir}
    <p class="info">Première connexion : choisis le mot de passe de ton appli.</p>
    <input type="password" bind:value={motDePasse} placeholder="Nouveau mot de passe" autocomplete="new-password" minlength={longueurMin} required />
    <input type="password" bind:value={confirmation} placeholder="Confirmer" autocomplete="new-password" minlength={longueurMin} required />
    <button>Créer et se connecter</button>
  {:else}
    <input type="password" bind:value={motDePasse} placeholder="Mot de passe" autocomplete="current-password" required />
    <button>Se connecter</button>
  {/if}
  {#if erreur}<p>{erreur}</p>{/if}
</form>

<style>
  form { display: flex; flex-direction: column; gap: 12px; max-width: 320px; margin: 20vh auto 0; }
  h1 { text-align: center; }
  button { background: var(--accent); color: #fff; padding: 10px; }
  p { color: var(--erreur); text-align: center; }
  .info { color: var(--texte-doux); }
</style>
