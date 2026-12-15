import test from 'node:test';
import assert from 'node:assert/strict';
import { findPlaces, getDay, getNow } from './core.mjs';
import { dayInfo, nowInfo, compactJson, parseIsoDate, en, Zmanim } from '../../dist/index.js';
import { getPlace } from '../../dist/places/index.js';

test('place discovery returns exact usable IDs', () => {
  assert.ok(findPlaces('Jerusalem').candidates.some(p => p.id === 'jerusalem'));
  assert.throws(() => getDay({ placeId: 'not-a-real-place', date: '2026-10-23' }), RangeError);
});
test('day preserves upstream output including sources', () => {
  const date = '2026-10-23';
  const actual = getDay({ placeId: 'jerusalem', date });
  const expected = compactJson(dayInfo(parseIsoDate(date), { location: getPlace('jerusalem'), locale: en, opinions: {}, zmanim: Zmanim.order }));
  assert.deepEqual(actual.document, expected);
  assert.match(actual.warning, /beta/);
});
test('instant uses local sunset and preserves upstream document', () => {
  const at = '2026-10-23T15:00:00Z';
  const actual = getNow({ placeId: 'jerusalem', at });
  assert.deepEqual(actual.document, compactJson(nowInfo(new Date(at), getPlace('jerusalem'), { locale: en, opinions: {} })));
  assert.equal(actual.document.melacha.inProgress, true);
  assert.ok(actual.document.validUntil);
});
test('invalid dates, offsets and opinions fail instead of defaulting', () => {
  assert.throws(() => getDay({ placeId: 'jerusalem', date: '2026-02-30' }), RangeError);
  assert.throws(() => getNow({ placeId: 'jerusalem', at: '2026-10-23T15:00:00' }), RangeError);
  assert.throws(() => getNow({ placeId: 'jerusalem', at: '2026-02-30T15:00:00Z' }), RangeError);
  assert.throws(() => getDay({ placeId: 'jerusalem', date: '2026-10-23', opinions: { bogus: 'bogus' } }), RangeError);
});
