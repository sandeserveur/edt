import db from '$lib/server/db.js'
import { listerCours } from '$lib/edt/cours.server.js'
import { lireReglages } from '$lib/reglages/reglages.server.js'

db.exec(`CREATE TABLE IF NOT EXISTS evenements (
  id INTEGER PRIMARY KEY,
  titre TEXT NOT NULL,
  debut INTEGER NOT NULL,
  fin INTEGER NOT NULL,
  lieu TEXT NOT NULL DEFAULT '',
  couleur TEXT NOT NULL,
  journee INTEGER NOT NULL DEFAULT 0,
  repetition TEXT NOT NULL DEFAULT 'aucune',
  jusqua INTEGER,
  genre TEXT NOT NULL DEFAULT 'perso'
)`)

if (!db.prepare('PRAGMA table_info(evenements)').all().some(c => c.name === 'genre')) {
  db.exec("ALTER TABLE evenements ADD COLUMN genre TEXT NOT NULL DEFAULT 'perso'")
}

const JOUR = 86400000
const MAX_OCCURRENCES = 520
const COULEUR = /^#[0-9a-f]{6}$/i
const REPETITIONS = ['aucune', 'hebdo']
const GENRES = ['perso', 'cours']

function decaler(timestamp, jours) {
  const date = new Date(timestamp)
  date.setDate(date.getDate() + jours)
  return date.getTime()
}

function lire(l) {
  return {
    id: l.id,
    titre: l.titre,
    debut: l.debut,
    fin: l.fin,
    lieu: l.lieu,
    couleur: l.couleur,
    journee: l.journee === 1,
    repetition: l.repetition,
    jusqua: l.jusqua,
    genre: l.genre
  }
}

function occurrence(e, debut) {
  return {
    uid: `evenement-${e.id}-${debut}`,
    debut,
    fin: e.journee ? decaler(debut, 1) : debut + (e.fin - e.debut),
    titre: e.titre,
    type: null,
    matiere: e.titre,
    salle: e.lieu,
    groupes: [],
    enseignants: [],
    estEntreprise: false,
    evenement: e
  }
}

export function listerOccurrences() {
  const { jours_avant, jours_apres } = lireReglages()
  const maintenant = Date.now()
  const min = maintenant - jours_avant * JOUR
  const max = maintenant + jours_apres * JOUR
  const liste = []
  for (const e of db.prepare('SELECT * FROM evenements').all().map(lire)) {
    if (e.repetition !== 'hebdo') {
      liste.push(occurrence(e, e.debut))
      continue
    }
    const limite = Math.min(max, e.jusqua ?? Infinity)
    for (let k = 0; k < MAX_OCCURRENCES; k++) {
      const debut = decaler(e.debut, 7 * k)
      if (debut > limite) break
      if (debut + (e.fin - e.debut) >= min) liste.push(occurrence(e, debut))
    }
  }
  return liste
}

export function avecEvenementsCours(cours, occurrences = listerOccurrences()) {
  return [...cours, ...occurrences.filter(o => o.evenement.genre === 'cours')].sort((a, b) => a.debut - b.debut)
}

export function listerCoursAvecEvenements() {
  return avecEvenementsCours(listerCours())
}

export function valider(c) {
  const titre = typeof c?.titre === 'string' ? c.titre.trim() : ''
  if (!titre) return { erreur: 'Titre manquant' }
  if (!Number.isFinite(c.debut) || !Number.isFinite(c.fin)) return { erreur: 'Horaire invalide' }
  if (c.fin <= c.debut) return { erreur: 'La fin doit être après le début' }
  if (!COULEUR.test(c.couleur ?? '')) return { erreur: 'Couleur invalide' }
  if (!REPETITIONS.includes(c.repetition)) return { erreur: 'Répétition invalide' }
  if (!GENRES.includes(c.genre)) return { erreur: 'Type invalide' }
  if (c.jusqua != null && !Number.isFinite(c.jusqua)) return { erreur: 'Date de fin de répétition invalide' }
  return {
    valeurs: {
      titre,
      debut: c.debut,
      fin: c.fin,
      lieu: typeof c.lieu === 'string' ? c.lieu.trim() : '',
      couleur: c.couleur,
      journee: c.journee ? 1 : 0,
      repetition: c.repetition,
      jusqua: c.repetition === 'hebdo' ? (c.jusqua ?? null) : null,
      genre: c.genre
    }
  }
}

export function ajouterEvenement(v) {
  return db.prepare(`INSERT INTO evenements (titre, debut, fin, lieu, couleur, journee, repetition, jusqua, genre)
    VALUES (@titre, @debut, @fin, @lieu, @couleur, @journee, @repetition, @jusqua, @genre)`).run(v).lastInsertRowid
}

export function modifierEvenement(id, v) {
  return db.prepare(`UPDATE evenements SET titre = @titre, debut = @debut, fin = @fin, lieu = @lieu, couleur = @couleur,
    journee = @journee, repetition = @repetition, jusqua = @jusqua, genre = @genre WHERE id = @id`).run({ ...v, id }).changes
}

export function supprimerEvenement(id) {
  db.prepare('DELETE FROM evenements WHERE id = ?').run(id)
}
