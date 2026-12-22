<script>
  import '../app.css'
  import { onMount } from 'svelte'
  import { afterNavigate } from '$app/navigation'
  import { page } from '$app/state'
  import { api } from '#lib/api.js'
  import { demarrerSynchro } from '#lib/edt/synchro.svelte.js'
  import { compteur, rafraichirCompteur } from '#lib/changements/compteur.svelte.js'
  import Icone from '#lib/ui/Icone.svelte'

  let { children } = $props()

  const liens = [
    { href: '/', texte: 'EDT', icone: 'calendrier' },
    { href: '/partiels', texte: 'Partiels', icone: 'sablier' },
    { href: '/changements', texte: 'Changements', icone: 'cloche' },
    { href: '/notes', texte: 'Notes', icone: 'diplome' },
    { href: '/reglages', texte: 'Réglages', icone: 'reglages' }
  ]

  let connecte = $derived(page.url.pathname !== '/login')

  onMount(() => {
    if (!connecte) return
    let arreter = () => {}
    api('/api/reglages')
      .then(r => (arreter = demarrerSynchro(r.intervalle_maj_min)))
      .catch(() => {})
    return () => arreter()
  })

  afterNavigate(() => {
    if (connecte) rafraichirCompteur()
  })
</script>

<div class="app" class:avec-nav={connecte}>
  <main>
    {@render children()}
  </main>

  {#if connecte}
    <nav aria-label="Navigation principale">
      {#each liens as lien}
        {@const actif = page.url.pathname === lien.href}
        <a href={lien.href} class:actif aria-current={actif ? 'page' : undefined}>
          <span class="pilule">
            <Icone nom={lien.icone} taille={22} epaisseur={actif ? 2.2 : 1.8} />
            {#if lien.href === '/changements' && compteur.nonVus}<span class="pastille chiffre">{compteur.nonVus}</span>{/if}
          </span>
          <span class="texte">{lien.texte}</span>
        </a>
      {/each}
    </nav>
  {/if}
</div>

<style>
  .app { display: flex; flex-direction: column; height: 100dvh; }
  main {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: calc(8px + env(safe-area-inset-top)) 12px calc(16px + env(safe-area-inset-bottom));
  }
  .avec-nav main { padding-bottom: 16px; }
  nav {
    flex-shrink: 0;
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    padding: 6px 4px calc(6px + env(safe-area-inset-bottom));
    border-top: 1px solid var(--bordure);
    background: color-mix(in srgb, var(--surface) 92%, transparent);
    backdrop-filter: blur(12px);
  }
  nav a {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
    min-height: 52px;
    color: var(--texte-3);
    text-decoration: none;
  }
  .pilule {
    position: relative;
    display: grid;
    place-items: center;
    width: 56px;
    height: 30px;
    border-radius: 999px;
    transition: background var(--duree) var(--courbe);
  }
  .texte { font-size: 11px; font-weight: 600; letter-spacing: 0.01em; }
  nav a.actif { color: var(--texte); }
  nav a.actif .pilule { background: var(--accent-doux); color: var(--accent); }
  .pastille {
    position: absolute;
    top: -2px;
    right: 8px;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    border-radius: 999px;
    border: 2px solid var(--surface);
    background: var(--maintenant);
    color: #fff;
    font-size: 10px;
    font-weight: 800;
    line-height: 14px;
    text-align: center;
  }
</style>
