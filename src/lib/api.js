export async function api(url, { methode = 'GET', corps } = {}) {
  const reponse = await fetch(url, {
    method: methode,
    headers: corps === undefined ? {} : { 'content-type': 'application/json' },
    body: corps === undefined ? undefined : JSON.stringify(corps)
  })
  if (reponse.status === 401) {
    location.href = '/login'
    throw new Error('Non authentifié')
  }
  if (!reponse.ok) throw new Error(await reponse.text())
  return reponse.status === 204 ? null : reponse.json()
}
