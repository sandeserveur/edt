import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lireBulletin } from '../src/lib/sources/pronote/bulletin.js'

test('reads subject averages from the report card', () => {
  const bulletin = lireBulletin({
    ListeServices: [
      { matiere: { L: 'Ethique' }, moyenneEleve: { _T: 10, V: '13,5' } },
      { matiere: { L: 'Droit' }, moyenneEleve: { _T: 10, V: '' } },
      { matiere: { L: 'Anglais' } },
      { moyenneEleve: { _T: 10, V: '12' } }
    ]
  })
  assert.deepEqual([...bulletin], [['Ethique', 13.5]])
})

test('returns nothing for an unpublished report card', () => {
  assert.equal(lireBulletin({ message: 'Le bulletin sera publié à partir du 25/04/27.' }).size, 0)
})
