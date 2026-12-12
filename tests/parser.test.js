import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parserIcal } from '../src/lib/sources/ade/parser.js'

const calendrier = evenements => ['BEGIN:VCALENDAR', ...evenements.flatMap(e => ['BEGIN:VEVENT', ...e, 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n')

test('parses UTC date-times', () => {
  const [cours] = parserIcal(calendrier([['UID:a', 'SUMMARY:TD - Maths', 'DTSTART:20261212T080000Z', 'DTEND:20261212T100000Z']]))
  assert.equal(cours.debut, Date.UTC(2026, 11, 12, 8))
  assert.equal(cours.fin, Date.UTC(2026, 11, 12, 10))
  assert.equal(cours.type, 'TD')
})

test('parses all-day VALUE=DATE events without throwing', () => {
  const [cours] = parserIcal(calendrier([['UID:b', 'SUMMARY:Temps en entreprise', 'DTSTART;VALUE=DATE:20261214', 'DTEND;VALUE=DATE:20261215']]))
  assert.equal(cours.debut, Date.UTC(2026, 11, 13, 23))
  assert.equal(cours.fin, Date.UTC(2026, 11, 14, 23))
  assert.equal(cours.estEntreprise, true)
})

test('defaults the end of an all-day event to the next day', () => {
  const [cours] = parserIcal(calendrier([['UID:c', 'SUMMARY:Ferie', 'DTSTART;VALUE=DATE:20260701']]))
  assert.equal(cours.fin - cours.debut, 86400000)
})

test('converts TZID date-times to UTC', () => {
  const [hiver, ete] = parserIcal(calendrier([
    ['UID:d', 'SUMMARY:CM - Physique', 'DTSTART;TZID=Europe/Paris:20261212T080000', 'DTEND;TZID=Europe/Paris:20261212T100000'],
    ['UID:e', 'SUMMARY:CM - Physique', 'DTSTART;TZID="America/New_York":20270615T080000', 'DTEND;TZID="America/New_York":20270615T090000']
  ]))
  assert.equal(hiver.debut, Date.UTC(2026, 11, 12, 7))
  assert.equal(hiver.fin, Date.UTC(2026, 11, 12, 9))
  assert.equal(ete.debut, Date.UTC(2027, 5, 15, 12))
})

test('falls back to Europe/Paris for an unknown TZID', () => {
  const [cours] = parserIcal(calendrier([['UID:f', 'SUMMARY:TP - Info', 'DTSTART;TZID=Nowhere/Zone:20270615T080000', 'DTEND;TZID=Nowhere/Zone:20270615T090000']]))
  assert.equal(cours.debut, Date.UTC(2027, 5, 15, 6))
})

test('keeps a single event per duplicated UID', () => {
  const cours = parserIcal(calendrier([
    ['UID:dup', 'SUMMARY:TD - Maths', 'DTSTART:20261212T080000Z', 'DTEND:20261212T100000Z'],
    ['UID:dup', 'SUMMARY:TD - Maths', 'DTSTART:20261213T080000Z', 'DTEND:20261213T100000Z'],
    ['UID:other', 'SUMMARY:TD - Maths', 'DTSTART:20261211T080000Z', 'DTEND:20261211T100000Z']
  ]))
  assert.deepEqual(cours.map(c => c.uid), ['other', 'dup'])
  assert.equal(cours[1].debut, Date.UTC(2026, 11, 13, 8))
})

test('skips events without a usable start date', () => {
  assert.deepEqual(parserIcal(calendrier([['UID:g', 'SUMMARY:Broken', 'DTSTART:garbage']])), [])
})
