import { env } from '$env/dynamic/private'

export async function notifier({ titre, message, priorite = 3, tags = [], chemin = '/' }) {
  if (!env.NTFY_URL) return
  try {
    const url = new URL(env.NTFY_URL)
    await fetch(url.origin, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        topic: url.pathname.slice(1),
        title: titre,
        message,
        priority: priorite,
        tags,
        ...(env.URL_APP && { click: env.URL_APP + chemin })
      }),
      signal: AbortSignal.timeout(10000)
    })
  } catch {}
}
