<script>
  let motDePasse = $state('')
  let erreur = $state('')

  async function connecter(e) {
    e.preventDefault()
    const reponse = await fetch('/api/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ motDePasse })
    })
    if (reponse.ok) location.href = '/'
    else erreur = await reponse.text()
  }
</script>

<form onsubmit={connecter}>
  <h1>EDT</h1>
  <input type="password" bind:value={motDePasse} placeholder="Mot de passe" autocomplete="current-password" required />
  <button>Se connecter</button>
  {#if erreur}<p>{erreur}</p>{/if}
</form>

<style>
  form { display: flex; flex-direction: column; gap: 12px; max-width: 320px; margin: 20vh auto 0; }
  h1 { text-align: center; }
  button { background: var(--accent); color: #fff; padding: 10px; }
  p { color: var(--erreur); text-align: center; }
</style>
