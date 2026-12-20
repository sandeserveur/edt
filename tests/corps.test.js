import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lireCorps } from '../src/lib/server/corps.js'

const requete = corps => new Request('http://localhost/', { method: 'POST', body: corps })

test('returns the parsed object body', async () => {
  assert.deepEqual(await lireCorps(requete('{"a":1}')), { a: 1 })
})

test('returns an empty object for invalid or non-object bodies', async () => {
  for (const corps of ['', '{', 'null', '[1]', '42', '"texte"']) {
    assert.deepEqual(await lireCorps(requete(corps)), {})
  }
})
