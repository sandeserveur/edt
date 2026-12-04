<script>
  import { onMount } from 'svelte'
  import { afterNavigate } from '$app/navigation'
  import { page } from '$app/state'
  import { api } from '$lib/api.js'
  import { demarrerSynchro } from '$lib/edt/synchro.svelte.js'
  import { compteur, rafraichirCompteur } from '$lib/changements/compteur.svelte.js'

  let { children } = $props()

  const liens = [
    { href: '/', texte: 'EDT' },
    { href: '/partiels', texte: 'Partiels' },
    { href: '/changements', texte: 'Changements' },
    { href: '/reglages', texte: 'Réglages' }
  ]

  onMount(() => {
    if (page.url.pathname === '/login') return
    let arreter = () => {}
    api('/api/reglages')
      .then(r => (arreter = demarrerSynchro(r.intervalle_maj_min)))
      .catch(() => {})
    return () => arreter()
  })

  afterNavigate(() => {
    if (page.url.pathname !== '/login') rafraichirCompteur()
  })
</script>

<div class="app">
  {#if page.url.pathname !== '/login'}
    <nav>
      {#each liens as lien}
        <a href={lien.href} class:actif={page.url.pathname === lien.href}>
          {lien.texte}
          {#if lien.href === '/changements' && compteur.nonVus}<span class="pastille">{compteur.nonVus}</span>{/if}
        </a>
      {/each}
    </nav>
  {/if}

  <main>
    {@render children()}
  </main>
</div>

<style>
  :global(*) { box-sizing: border-box; }
  :global(body) {
    margin: 0;
    font-family: system-ui, sans-serif;
    background: #15131f;
    color: #ece9f5;
    -webkit-tap-highlight-color: transparent;
  }
  :global(button), :global(input), :global(select) { font: inherit; color: inherit; }
  :global(button) {
    background: #2a2640;
    border: 0;
    border-radius: 8px;
    padding: 6px 12px;
    cursor: pointer;
  }
  :global(input), :global(select) {
    padding: 8px;
    border: 1px solid #3a3358;
    border-radius: 8px;
    background: #1e1b2e;
  }
  :global(h1) { font-size: 20px; }
  .app { display: flex; flex-direction: column; height: 100dvh; }
  nav {
    flex-shrink: 0;
    display: flex;
    gap: 2px;
    padding: 8px;
    padding-top: calc(8px + env(safe-area-inset-top));
    overflow-x: auto;
    background: #1e1b2e;
  }
  nav a {
    display: flex;
    gap: 4px;
    align-items: center;
    padding: 6px 10px;
    border-radius: 8px;
    color: #a9a3c2;
    text-decoration: none;
    white-space: nowrap;
  }
  nav a.actif { background: #3a3358; color: #fff; }
  .pastille { padding: 0 6px; border-radius: 999px; background: #ffd166; color: #15131f; font-size: 11px; font-weight: 700; }
  main { flex: 1; min-height: 0; overflow-y: auto; padding: 8px; }
</style>
