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
    { href: '/notes', texte: 'Notes' }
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
      <a href="/reglages" class="reglages" class:actif={page.url.pathname === '/reglages'} aria-label="Réglages">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      </a>
    </nav>
  {/if}

  <main>
    {@render children()}
  </main>
</div>

<style>
  :global(:root) {
    --fond: #15131f;
    --surface: #1e1b2e;
    --bouton: #2a2640;
    --bordure: #3a3358;
    --accent: #8b6cff;
    --texte: #ece9f5;
    --texte-doux: #a9a3c2;
    --texte-discret: #8f89ad;
    --texte-faible: #6f6990;
    --jaune: #ffd166;
    --erreur: #ff8a8a;
    --danger: #5a2330;
  }
  :global(*) { box-sizing: border-box; }
  :global(body) {
    margin: 0;
    font-family: system-ui, sans-serif;
    background: var(--fond);
    color: var(--texte);
    -webkit-tap-highlight-color: transparent;
  }
  :global(button), :global(input), :global(select), :global(textarea) { font: inherit; color: inherit; }
  :global(button) {
    background: var(--bouton);
    border: 0;
    border-radius: 8px;
    padding: 6px 12px;
    cursor: pointer;
  }
  :global(input), :global(select), :global(textarea) {
    padding: 8px;
    border: 1px solid var(--bordure);
    border-radius: 8px;
    background: var(--surface);
  }
  :global(h1) { font-size: 20px; }
  .app { display: flex; flex-direction: column; height: 100dvh; }
  nav {
    flex-shrink: 0;
    display: flex;
    gap: 2px;
    padding: 12px 8px;
    padding-top: calc(14px + env(safe-area-inset-top));
    background: var(--surface);
  }
  nav a {
    display: flex;
    gap: 4px;
    align-items: center;
    padding: 6px 9px;
    border-radius: 8px;
    color: var(--texte-doux);
    text-decoration: none;
    white-space: nowrap;
  }
  nav a.reglages { margin-left: auto; padding: 6px 8px; }
  nav a.actif { background: var(--bordure); color: #fff; }
  .pastille { padding: 0 6px; border-radius: 999px; background: var(--jaune); color: var(--fond); font-size: 11px; font-weight: 700; }
  main { flex: 1; min-height: 0; overflow-y: auto; padding: 8px 8px calc(8px + env(safe-area-inset-bottom)); }
</style>
