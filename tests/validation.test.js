import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validerMatiere } from '../src/lib/reglages/validation.js'

test('accepts a valid subject and normalizes it', () => {
  assert.deepEqual(validerMatiere({ cle: 'Maths', nom: ' Algebra ', couleur: '#A1B2C3', fusionVers: null }), {
    cle: 'Maths', nom: 'Algebra', couleur: '#a1b2c3', fusionVers: null
  })
})

test('turns empty optional fields into null', () => {
  assert.deepEqual(validerMatiere({ cle: 'Maths', nom: '', couleur: '', fusionVers: '' }), {
    cle: 'Maths', nom: null, couleur: null, fusionVers: null
  })
})

test('rejects invalid colors', () => {
  for (const couleur of ['red', '#fff', '#12345g', '#1234567', 'url(x)', '#123456;background:red', 12]) {
    assert.throws(() => validerMatiere({ cle: 'Maths', couleur }), /couleur/)
  }
})

test('rejects invalid keys', () => {
  for (const cle of [undefined, '', '   ', 42, 'x'.repeat(201)]) {
    assert.throws(() => validerMatiere({ cle }), /cle/)
  }
})

test('rejects invalid names and merge targets', () => {
  assert.throws(() => validerMatiere({ cle: 'Maths', nom: 5 }), /nom/)
  assert.throws(() => validerMatiere({ cle: 'Maths', nom: 'x'.repeat(101) }), /nom/)
  assert.throws(() => validerMatiere({ cle: 'Maths', fusionVers: {} }), /fusionVers/)
})

test('rejects non-object bodies', () => {
  for (const corps of [null, 'text', [], 3]) assert.throws(() => validerMatiere(corps), /Corps/)
})
