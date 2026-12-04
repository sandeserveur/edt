import { error, redirect } from '@sveltejs/kit'

export async function charger(fetch, url) {
  const reponse = await fetch(url)
  if (reponse.status === 401) redirect(307, '/login')
  if (!reponse.ok) error(reponse.status, await reponse.text())
  return reponse.json()
}
