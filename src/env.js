import { defineEnvVars } from '@sveltejs/kit/env'

const optionnelle = { schema: valeur => valeur }

export const variables = defineEnvVars({
  ADE_PROJET: optionnelle,
  CAS_IDENTIFIANT: optionnelle,
  CAS_MOT_DE_PASSE: optionnelle,
  CHEMIN_BASE: optionnelle,
  CHEMIN_CHROMIUM: optionnelle,
  COOKIE_SECURE: optionnelle,
  FILIERE: optionnelle,
  MOT_DE_PASSE_HASH: optionnelle,
  NTFY_URL: optionnelle,
  URL_ADE: optionnelle,
  URL_APP: optionnelle,
  URL_PRONOTE: optionnelle
})
