// The adapter uses the repository's built calculation engine, not a second calendar.
import { dayInfo, nowInfo, compactJson, parseIsoDate, Zmanim, he, ashkenazi, sephardi, en, chabad, israeli, yi } from '../../dist/index.js';
import { getPlace as getBuiltIn, searchPlaces } from '../../dist/places/index.js';
import { getPlace as getFull, fullPlaces } from '../../dist/places/full.js';
import { dayLearning } from '../../dist/learning/index.js';

export const WARNING = 'Luach is very beta, mostly AI-generated and not expert-reviewed. Calculations are not halachic rulings; verify consequential dates and times against a trusted luach and your rav.';
const locales = { he, ashkenazi, sephardi, en, chabad, israeli, yi };

function place(id) {
  const p = getBuiltIn(id) ?? getFull(id);
  if (!p) throw new RangeError('Unknown place ID; call luach_find_places first.');
  return p;
}

export function findPlaces(query) {
  const matches = searchPlaces(query);
  const ids = new Set(matches.map(p => p.id));
  const results = [...matches, ...searchPlaces(query, { places: fullPlaces() }).filter(p => !ids.has(p.id))];
  return { query, candidates: results.slice(0, 10).map(({ id, name, nameHe, country, region, timeZone, latitude, longitude, israel }) =>
    ({ id, name, nameHe, country, region, timeZone, latitude, longitude, israel })), truncated: results.length > 10 };
}

function options(args) {
  const parsed = Zmanim.parseOpinions(args.opinions ?? {});
  if (!parsed.ok) throw new RangeError('Invalid zmanim opinions: ' + parsed.problems.map(p => (p.key ?? '') + ': ' + p.problem).join('; '));
  const locale = locales[args.locale ?? 'en'];
  return {
    locale, opinions: parsed.value,
    ...(args.candleMinutes === undefined ? {} : { candleLightingMinutes: args.candleMinutes }),
    ...(args.chanukahLighting === undefined ? {} : { chanukahLighting: args.chanukahLighting }),
    ...(args.highLatitude === undefined ? {} : { highLatitudeFallback: args.highLatitude }),
    ...(args.israel === undefined ? {} : { israel: args.israel }),
    ...(args.learning ? { learning: dayLearning } : {}),
  };
}

function envelope(p, doc) {
  return { warning: WARNING, placeId: p.id, document: compactJson(doc) };
}

export function getDay(args) {
  const p = place(args.placeId);
  const date = parseIsoDate(args.date);
  return envelope(p, dayInfo(date, { ...options(args), location: p, zmanim: Zmanim.order }));
}

export function getNow(args) {
  const p = place(args.placeId);
  let instant = new Date();
  if (args.at !== undefined) {
    if (!/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(args.at)) {
      throw new RangeError('Use an ISO instant with an explicit offset, e.g. 2026-10-23T15:00:00Z.');
    }
    parseIsoDate(args.at.slice(0, 10));
    instant = new Date(args.at);
    if (!Number.isFinite(instant.getTime())) throw new RangeError('Invalid instant.');
  }
  return envelope(p, nowInfo(instant, p, options(args)));
}
