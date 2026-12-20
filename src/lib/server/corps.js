export async function lireCorps(request) {
  try {
    const corps = await request.json()
    return corps && typeof corps === 'object' && !Array.isArray(corps) ? corps : {}
  } catch {
    return {}
  }
}
