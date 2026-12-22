import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calculerMoyennes } from '../src/lib/notes/moyennes.js'

const ue = { libelle: 'UE1' }
const note = (matiere, valeur, bareme = 20, coefficient = 1) => ({ matiere, note: valeur, bareme, coefficient })

test('computes weighted subject and unit averages on a 20 scale', () => {
  const { ues } = calculerMoyennes({
    ues: [ue],
    matieres: [{ libelle: 'A', ue: 'UE1', coefficient: 2 }, { libelle: 'B', ue: 'UE1', coefficient: 1 }],
    notes: [note('A', 15), note('A', 10), note('B', 8, 10)]
  })
  assert.equal(ues[0].matieres[0].moyenne, 12.5)
  assert.equal(ues[0].matieres[1].moyenne, 16)
  assert.ok(Math.abs(ues[0].moyenne - 41 / 3) < 1e-9)
  assert.equal(ues[0].statut, 'ok')
  assert.equal(ues[0].besoin, null)
})

test('ignores zero coefficients for notes and subjects', () => {
  const { ues } = calculerMoyennes({
    ues: [ue],
    matieres: [{ libelle: 'A', ue: 'UE1', coefficient: 1 }, { libelle: 'C', ue: 'UE1', coefficient: 0 }],
    notes: [note('A', 12), note('A', 0, 20, 0), note('C', 2)]
  })
  assert.equal(ues[0].matieres[0].moyenne, 12)
  assert.equal(ues[0].moyenne, 12)
  assert.equal(ues[0].statut, 'ok')
})

test('reports empty, below minimum and below average units', () => {
  const statut = notes => calculerMoyennes({
    ues: [ue],
    matieres: [{ libelle: 'A', ue: 'UE1', coefficient: 1 }, { libelle: 'B', ue: 'UE1', coefficient: 1 }],
    notes
  }).ues[0]
  assert.equal(statut([]).statut, 'vide')
  assert.equal(statut([]).moyenne, null)
  assert.equal(statut([note('A', 18), note('B', 6)]).statut, 'sous-minimum')
  assert.equal(statut([note('A', 9), note('B', 8)]).statut, 'sous-moyenne')
})

test('computes the grade needed on upcoming exams', () => {
  const { ues, epreuves } = calculerMoyennes(
    { ues: [ue], matieres: [{ libelle: 'A', ue: 'UE1', coefficient: 1 }], notes: [note('A', 8)] },
    [{ uid: 'e1', matiere: 'A', coefficient: 1, titre: 'Partiel A' }]
  )
  assert.equal(ues[0].besoin, 12)
  assert.deepEqual(epreuves, [{ uid: 'e1', besoin: 12, poidsMatiere: 0.5, poidsUe: 0.5 }])
  assert.deepEqual(ues[0].restant, ['Partiel A'])
})

test('flags an unreachable unit when a finished subject is below minimum', () => {
  const { ues } = calculerMoyennes(
    {
      ues: [ue],
      matieres: [{ libelle: 'A', ue: 'UE1', coefficient: 1 }, { libelle: 'B', ue: 'UE1', coefficient: 1 }],
      notes: [note('A', 5)]
    },
    [{ uid: 'e1', matiere: 'B', coefficient: 1, titre: 'Partiel B' }]
  )
  assert.equal(ues[0].besoin, Number.MAX_SAFE_INTEGER)
})

test('lists subjects without notes nor exams as remaining', () => {
  const { ues } = calculerMoyennes({
    ues: [ue],
    matieres: [{ libelle: 'A', ue: 'UE1', coefficient: 1 }, { libelle: 'B', ue: 'UE1', coefficient: 1 }],
    notes: [note('A', 14)]
  })
  assert.deepEqual(ues[0].restant, ['B'])
})

test('uses the report card average for a subject without notes', () => {
  const { ues } = calculerMoyennes({
    ues: [ue],
    matieres: [{ libelle: 'A', ue: 'UE1', coefficient: 1, moyenneBulletin: 13.5 }, { libelle: 'B', ue: 'UE1', coefficient: 1, moyenneBulletin: null }],
    notes: [note('B', 12)]
  })
  assert.equal(ues[0].matieres[0].moyenne, 13.5)
  assert.equal(ues[0].matieres[0].depuisBulletin, true)
  assert.equal(ues[0].matieres[1].depuisBulletin, false)
  assert.equal(ues[0].moyenne, 12.75)
  assert.deepEqual(ues[0].restant, [])
})

test('replaces the computed average with the report card one instead of adding it', () => {
  const { ues } = calculerMoyennes({
    ues: [ue],
    matieres: [{ libelle: 'A', ue: 'UE1', coefficient: 1, moyenneBulletin: 14 }],
    notes: [note('A', 10)]
  })
  assert.equal(ues[0].matieres[0].moyenne, 14)
  assert.equal(ues[0].moyenne, 14)
})

test('projects upcoming exams from the report card average', () => {
  const { ues } = calculerMoyennes(
    { ues: [ue], matieres: [{ libelle: 'A', ue: 'UE1', coefficient: 1, moyenneBulletin: 8 }], notes: [] },
    [{ uid: 'e1', matiere: 'A', coefficient: 1, titre: 'Partiel A' }]
  )
  assert.equal(ues[0].besoin, 12)
})
