import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lireBulletin } from '../src/lib/sources/pronote/bulletin.js'

test('reads subject details and the overall average from the report card', () => {
  const bulletin = lireBulletin({
    ListeServices: [
      {
        matiere: { L: 'Deep' },
        moyenneEleve: { V: '11,44' },
        rang: 15,
        rangMax: 41,
        moyenneClasse: { V: '11,35' },
        moyenneInf: { V: '5,68' },
        moyenneSup: { V: '19,64' },
        strAbsences: '0h00'
      },
      { matiere: { L: 'Droit' }, moyenneEleve: { V: '' }, rang: 3 },
      { matiere: { L: 'Anglais' } },
      { moyenneEleve: { V: '12' } }
    ],
    general: {
      moyenneEleve: { V: '12,16' },
      moyenneClasse: { V: '11,79' },
      rang: 14,
      rangMax: 41,
      ects: '16',
      ectsMax: '30',
      moyenneAnnuelleEleve: { V: '12,8' },
      ectsAnnuel: '16',
      ectsAnnuelMax: '60'
    }
  })
  assert.deepEqual([...bulletin.matieres], [
    ['Deep', { moyenne: 11.44, rang: 15, rangMax: 41, promo: { moyenne: 11.35, min: 5.68, max: 19.64 }, absences: '0h00' }]
  ])
  assert.deepEqual(bulletin.general, {
    moyenne: 12.16,
    promo: 11.79,
    rang: 14,
    rangMax: 41,
    ects: 16,
    ectsMax: 30,
    annuel: { moyenne: 12.8, ects: 16, ectsMax: 60 }
  })
})

test('returns nothing for an unpublished report card', () => {
  const bulletin = lireBulletin({ message: 'Le bulletin sera publié à partir du 25/04/27.' })
  assert.equal(bulletin.matieres.size, 0)
  assert.equal(bulletin.general, null)
})
