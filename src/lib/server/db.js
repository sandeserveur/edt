import Database from 'better-sqlite3'
import { building } from '$app/environment'
import { env } from '$env/dynamic/private'

const db = new Database(building ? ':memory:' : (env.CHEMIN_BASE ?? 'donnees/edt.db'))
db.pragma('journal_mode = WAL')

export default db
