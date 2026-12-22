import { test } from 'node:test'
import assert from 'node:assert/strict'
import { comparerCours } from '../src/lib/changements/comparaison.js'

const H = 3600000
const MAINTENANT = Date.UTC(2027, 0, 11, 8)
const LIMITE = MAINTENANT + 14 * 24 * H
const cours = (uid, debut, salle = 'A1') => ({ uid, debut, fin: debut + 2 * H, salle })
const types = detectes => detectes.map(d => `${d.type}:${d.cours.uid}`).sort()

test('detects new, cancelled, moved and room changes within the window', () => {
  const anciens = [cours('a', MAINTENANT + H), cours('b', MAINTENANT + 2 * H), cours('c', MAINTENANT + 3 * H)]
  const nouveaux = [cours('a', MAINTENANT + 5 * H), cours('b', MAINTENANT + 2 * H, 'B2'), cours('d', MAINTENANT + 4 * H)]
  assert.deepEqual(types(comparerCours(anciens, nouveaux, MAINTENANT, LIMITE)), ['annule:c', 'deplace:a', 'nouveau:d', 'salle:b'])
})

test('ignores unchanged courses', () => {
  const liste = [cours('a', MAINTENANT + H)]
  assert.deepEqual(comparerCours(liste, [cours('a', MAINTENANT + H)], MAINTENANT, LIMITE), [])
})

test('ignores courses outside the window', () => {
  const passe = cours('p', MAINTENANT - 5 * H)
  const lointain = cours('l', LIMITE + H)
  assert.deepEqual(comparerCours([passe, lointain], [], MAINTENANT, LIMITE), [])
  assert.deepEqual(comparerCours([], [cours('n', LIMITE + H)], MAINTENANT, LIMITE), [])
})

test('reports a course moved into the window from outside it', () => {
  const detectes = comparerCours([cours('a', LIMITE + 48 * H)], [cours('a', MAINTENANT + H)], MAINTENANT, LIMITE)
  assert.deepEqual(types(detectes), ['deplace:a'])
})

test('keeps an ongoing course in the window', () => {
  assert.deepEqual(types(comparerCours([cours('a', MAINTENANT - H)], [], MAINTENANT, LIMITE)), ['annule:a'])
})
