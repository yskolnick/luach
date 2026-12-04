/**
 * Places: a small built-in city table, search by name (English spellings and Hebrew), and
 * an Israel check. The full dataset (every city of 15,000+ people) is a separate import,
 * `luach/places-full`, so it does not weigh on bundles that do not use it.
 *
 * City data: GeoNames (https://www.geonames.org/), licensed CC-BY 4.0. Country codes are
 * GeoNames' (ISO 3166) and are not used to decide anything; the `israel` flag comes from
 * {@link isInIsrael}.
 *
 * No geocoding service is built in, and nothing here makes a network call. To find the
 * user's location, use the platform (the browser Geolocation API, expo-location, …) and
 * pass the coordinates and the device's IANA zone; see the docs, "Places".
 *
 * @packageDocumentation
 */

import { deepFreeze } from '../util/freeze.js';
import { checkLocation, type GeoLocation } from '../zmanim/calendar.js';
import { ADDED_ROWS } from './added.js';
import { CITY_ROWS, type CityRow } from './cities-data.js';
import { isInIsrael } from './israel.js';
import { COUNTRY_NAMES, REGIONS } from './names.js';
import { ZONE_ALIASES, ZONE_FIRST } from './zones.js';

/** A place: a {@link GeoLocation} with names and an Israel flag. */
export interface Place extends GeoLocation {
  /** Stable id, e.g. "bnei-brak" (built-in table) or "geonames:295514" (full dataset). */
  readonly id: string;
  /** English name. */
  readonly name: string;
  /** Hebrew name, or "" if unknown. */
  readonly nameHe: string;
  readonly latitude: number;
  readonly longitude: number;
  /** Metres above sea level (0 where unknown or below sea level). */
  readonly elevation: number;
  /** IANA zone. */
  readonly timeZone: string;
  /** ISO 3166 country code, as given by GeoNames. */
  readonly country: string;
  /** True if inside the boundary of {@link isInIsrael}. Pass `israel` explicitly to override in calendar calls. */
  readonly israel: boolean;
  /** Other spellings. */
  readonly aliases: readonly string[];
  /** Population, where known: 0 where it is not. Built-in and full places both carry it. */
  readonly population?: number;
  /**
   * The US state, Canadian province or UK nation as a short code ("NY", "BC", "ENG"), "" where
   * the place has none. Used to narrow a search ("Portland, Maine").
   */
  readonly region?: string;
  /**
   * Full dataset only: `'district'` where the source marks the place as a section of a populated
   * place (a district, neighbourhood or suburb of another place), else `'city'`. It reflects the
   * source's own classification and is not a ruling on what a city is; a district is not linked to
   * its city (no parent id). Absent on the built-in table.
   */
  readonly kind?: 'city' | 'district';
  /**
   * The local candle-lighting custom, where Luach has a published source for it (see
   * {@link LOCAL_CANDLE_LIGHTING}). Absent elsewhere: the caller's choice, or 18 minutes.
   */
  readonly candleLighting?: CandleLightingCustom;
  /**
   * Set where the place keeps Purim on 15 Adar as a city walled since Yehoshua's days (see
   * {@link WALLED_CITIES}). Absent elsewhere.
   */
  readonly walledCity?: WalledCityCustom;
}

/** A place's documented Purim day: the 15th of Adar. */
export interface WalledCityCustom {
  /** Whose custom, e.g. "Jerusalem, a city walled since Yehoshua". */
  readonly custom: string;
  /** Where it is documented. */
  readonly source: string;
}

/**
 * Places that keep Purim on 15 Adar, by GeoNames id. Only Jerusalem: the cities whose walls in
 * Yehoshua's days are in doubt (Teveria, Hebron, Tzfas and others) are a question for a rav.
 */
export const WALLED_CITIES: Readonly<Record<number, WalledCityCustom>> = /*#__PURE__*/ deepFreeze({
  281184: { custom: 'Jerusalem, a city walled since Yehoshua', source: 'Mishna Megillah 1:1; Mishna Arachin 9:6; Shulchan Aruch OC 688:1-3' },
});

/** A place's documented candle-lighting custom. */
export interface CandleLightingCustom {
  /** Minutes before sunset. */
  readonly minutes: number;
  /** Whose custom, e.g. "the custom of Jerusalem". */
  readonly custom: string;
  /** Where it is documented. */
  readonly source: string;
}

const PENINEI_SHABBAT_3_2 = 'Peninei Halakha, Shabbat 3:2 (R. Eliezer Melamed; ph.yhb.org.il/en/01-03-02)';

/**
 * Candle-lighting customs that differ from the common 18 minutes, by GeoNames id, set only
 * where a published source was read. They apply to the city itself, not its surroundings.
 * Peninei Halakha, Shabbat 3:2: "In Jerusalem the custom is to light candles forty minutes
 * before shki'a, in Haifa thirty minutes before, and in Tel Aviv and most other Israeli
 * cities twenty minutes before."
 */
export const LOCAL_CANDLE_LIGHTING: Readonly<Record<number, CandleLightingCustom>> = /*#__PURE__*/ deepFreeze({
  281184: { minutes: 40, custom: 'the custom of Jerusalem', source: `${PENINEI_SHABBAT_3_2}; Peninei Halakha, Zemanim 13:5 n. 11` },
  294801: { minutes: 30, custom: 'the custom of Haifa', source: PENINEI_SHABBAT_3_2 },
});

// The Israel outline lives in israel.ts so that the zmanim and calendar code can use it
// without the city table.
export { ISRAEL_BOUNDARY, isInIsrael } from './israel.js';

// ------------------------------------------------------------ the built-in table

function fromRow(r: CityRow): Place {
  const [id, name, nameHe, latitude, longitude, elevation, timeZone, country, aliases, geonameId, population, region] = r;
  const candles = LOCAL_CANDLE_LIGHTING[geonameId];
  const walled = WALLED_CITIES[geonameId];
  return { id, name, nameHe, latitude, longitude, elevation, timeZone, country, aliases, israel: isInIsrael(latitude, longitude), population, region, ...(candles ? { candleLighting: candles } : {}), ...(walled ? { walledCity: walled } : {}) };
}

let cities: Place[] | null = null;

/** The built-in cities (about 200 with Jewish communities worldwide, plus places at high latitudes and near the date line). */
export function builtInPlaces(): readonly Place[] {
  return (cities ??= deepFreeze([...CITY_ROWS, ...ADDED_ROWS].map(fromRow)));
}

/**
 * A place by id, or undefined: a built-in id ("lakewood"), or "geonames:N" (the id the full table
 * uses; the built-in places answer to it too). Looks in the built-in table, or in `places` if
 * given. `luach/places-full` has a `getPlace` that looks in the full table as well.
 */
export function getPlace(id: string, places: readonly Place[] = builtInPlaces()): Place | undefined {
  if (typeof id !== 'string') return undefined;
  const found = places.find((p) => p.id === id);
  if (found) return found;
  const m = /^geonames:(\d+)$/.exec(id);
  if (!m) return undefined;
  // A built-in place answers to the GeoNames id it was made from.
  const row = places === cities ? CITY_ROWS.find((r) => r[9] === Number(m[1])) : undefined;
  return row ? places.find((p) => p.id === row[0]) : undefined;
}

/**
 * Makes a place of your own (a custom place) with the same shape as the built-in ones. `nameHe` is
 * "" when you give none: Luach does not make up a Hebrew name. The `id` is "custom:" and the name
 * folded unless you give one; `israel` is worked out from the coordinates unless you give it.
 */
export function customPlace(input: {
  name: string;
  nameHe?: string;
  latitude: number;
  longitude: number;
  timeZone: string;
  elevation?: number;
  country?: string;
  israel?: boolean;
  id?: string;
  aliases?: readonly string[];
}): Place {
  checkLocation({ latitude: input.latitude, longitude: input.longitude }, false);
  return deepFreeze({
    id: input.id ?? `custom:${foldName(input.name)}`,
    name: input.name,
    nameHe: input.nameHe ?? '',
    latitude: input.latitude,
    longitude: input.longitude,
    elevation: input.elevation ?? 0,
    timeZone: input.timeZone,
    country: input.country ?? '',
    israel: input.israel ?? isInIsrael(input.latitude, input.longitude),
    aliases: [...(input.aliases ?? [])],
    population: 0,
    region: '',
  });
}

// ------------------------------------------------------------ time zones

/** The current IANA name of a zone: "Asia/Calcutta" is "Asia/Kolkata", "Europe/Kiev" is "Europe/Kyiv", "Asia/Tel_Aviv" is "Asia/Jerusalem". An unknown name comes back as it was given. */
export function canonicalTimeZone(zone: string): string {
  return typeof zone === 'string' ? ZONE_ALIASES[zone] ?? zone : zone;
}

/**
 * The places in a zone (old names accepted), the one to offer first leading: the whole-region
 * city ("New York" for America/New_York, not a borough), then the rest in table order, or by
 * population, largest first, where the places have one (`places`: the full table).
 */
export function placesInZone(zone: string, places: readonly Place[] = builtInPlaces()): Place[] {
  const z = canonicalTimeZone(zone);
  const inZone = places.filter((p) => canonicalTimeZone(p.timeZone) === z);
  const first = ZONE_FIRST[z];
  // Where every place has a population (the full table), the largest leads; the built-in table keeps its order.
  const byPop = inZone.every((p) => (p.population ?? 0) > 0);
  const ordered = byPop ? [...inZone].sort((a, b) => (b.population ?? 0) - (a.population ?? 0)) : inZone;
  return first ? [...ordered.filter((p) => p.id === first), ...ordered.filter((p) => p.id !== first)] : ordered;
}

/** The place to offer first for a zone (see {@link placesInZone}), or undefined if no place is in it. */
export function defaultPlaceForZone(zone: string, places: readonly Place[] = builtInPlaces()): Place | undefined {
  return placesInZone(zone, places)[0];
}

// ------------------------------------------------------------ search

const FINAL_LETTERS: Readonly<Record<string, string>> = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };

/** Lower case, no diacritics, no nikud, no punctuation or spaces. */
export function foldName(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-֑ͯ-ׇ]/g, '')
    .toLowerCase()
    .replace(/[ךםןףץ]/g, (c) => FINAL_LETTERS[c]!)
    .replace(/[‘’'`"״׳\-–.,()\s]/g, '');
}

/**
 * A rough consonant skeleton for matching transliterations: "Bnei Brak" and "Bene Beraq"
 * both become "bnbrk"; "Petach Tikvah" and "Petah Tiqwa" become "pthtkv". Doubled letters
 * are merged before the vowels go, so "Kiryat Ata" (krtt) stays apart from "Qurayyat" (krt).
 */
export function nameSkeleton(s: string): string {
  return foldName(s)
    .replace(/kh|ch/g, 'h')
    .replace(/q/g, 'k')
    .replace(/w/g, 'v')
    .replace(/ph/g, 'f')
    .replace(/tz|ts/g, 'z')
    .replace(/h$/, '')
    .replace(/(.)\1+/g, '$1')
    .replace(/[aeiouyוי]/g, '');
}

/** Shortest skeleton that may match on its own: three consonants match too much ("Emmanuel" and "Manila" are both "mnl"). Hebrew skeletons drop the י and ו that ktiv male adds, so three letters are enough. */
const MIN_SKELETON = 4;
const HEBREW_LETTER = /[א-ת]/;

/** Options for {@link searchPlaces}. */
export interface SearchOptions {
  /** Places to search. Default: the built-in table. Pass `fullPlaces()` from `luach/places-full` for more. */
  places?: readonly Place[];
  /** Maximum results. Default 10. */
  limit?: number;
}

/** The words of a name, folded: "Kfar Meron" → ["kfar", "meron"]. */
function words(s: string): string[] {
  return s.split(/[\s\-–,()/]+/).map(foldName).filter(Boolean);
}

/**
 * Finds places by name: exact matches first, then a whole word of the name ("Meron" finds "Kfar
 * Meron"), then prefix matches, then the beginning of a later word, then transliteration
 * matches (by consonant skeleton: "Bene Beraq" and "Bnei Brak" match), then the middle of a word
 * ("Meron" in "Cameron Park" comes last). Hebrew queries match Hebrew names, with or without
 * ktiv male, and a leading prefix letter (ב ל מ ה ו ש כ) is dropped when the name is not found
 * with it ("בחיפה" finds חיפה).
 * Ties go to larger places. A transliteration match needs a skeleton of at least four
 * consonants (three Hebrew letters), and a skeleton-prefix match must cover most of the name, so a
 * short or loose resemblance finds nothing rather than the wrong city.
 *
 * A country (its name, a short name such as "USA" or "UK", or its code in capitals) finds that
 * country's places, the largest first; "Israel" also finds every place inside Israel's boundary.
 * A qualifier narrows by country, US state or Canadian province: "Portland, Maine", "Birmingham AL",
 * "Cambridge UK". A query that is not text finds nothing.
 */
export function searchPlaces(query: string, options: SearchOptions = {}): Place[] {
  if (typeof query !== 'string') return [];
  const places = options.places ?? builtInPlaces();
  const limit = options.limit ?? 10;
  const trimmed = query.trim();
  if (!foldName(trimmed)) return [];
  const country = countryOf(trimmed);
  if (country) {
    const inCountry = places.filter((p) => p.country === country || (country === 'IL' && p.israel));
    const rest = rank(trimmed, places).filter((p) => !inCountry.includes(p));
    return [...inCountry.sort((a, b) => (b.population ?? 0) - (a.population ?? 0)), ...rest].slice(0, limit);
  }
  const split = splitQualifier(trimmed);
  if (split) {
    const narrowed = places.filter(split.matches);
    const found = rank(split.head, narrowed);
    if (found.length) return found.slice(0, limit);
  }
  let found = rank(trimmed, places);
  if (!found.length && HEBREW_LETTER.test(trimmed)) {
    // A prefix letter or two: ב (in), ל (to), מ (from), ה (the), ו (and), ש (that), כ (like).
    for (let n = 1; n <= 2 && !found.length; n++) {
      const stripped = trimmed.slice(n);
      if (/^[ובלמהשכ]+$/.test(trimmed.slice(0, n)) && stripped.replace(/[^א-ת]/g, '').length >= 2) found = rank(stripped, places);
    }
  }
  return found.slice(0, limit);
}

/** The ISO code of a country named by the whole query (name or short name in any case, or the two-letter code in capitals), or undefined. */
function countryOf(q: string): string | undefined {
  if (/^[A-Z]{2}$/.test(q) && q in COUNTRY_NAMES) return q;
  const f = foldName(q);
  for (const [code, names] of Object.entries(COUNTRY_NAMES)) if (names.some((n) => foldName(n) === f)) return code;
  return undefined;
}

/** "Portland, Maine", "Birmingham AL", "Cambridge UK": the name part, and which places the qualifier allows. */
function splitQualifier(q: string): { head: string; matches: (p: Place) => boolean } | undefined {
  const comma = q.indexOf(',');
  const tries: { head: string; qual: string; codes: boolean }[] = [];
  if (comma > 0) tries.push({ head: q.slice(0, comma), qual: q.slice(comma + 1), codes: true });
  else {
    const w = q.split(/\s+/);
    for (let k = Math.min(3, w.length - 1); k >= 1; k--) tries.push({ head: w.slice(0, -k).join(' '), qual: w.slice(-k).join(' '), codes: false });
  }
  for (const t of tries) {
    const m = qualifier(t.qual.trim(), t.codes);
    if (m && foldName(t.head)) return { head: t.head, matches: m };
  }
  return undefined;
}

/** A test for a qualifier: a country, or a state, province or nation. Two-letter codes count in capitals (anywhere) or in any case after a comma. */
function qualifier(text: string, anyCase: boolean): ((p: Place) => boolean) | undefined {
  const f = foldName(text);
  if (!f) return undefined;
  const code = (anyCase ? text.toUpperCase() : text);
  const countries = new Set<string>();
  for (const [c, names] of Object.entries(COUNTRY_NAMES)) if (names.some((n) => foldName(n) === f)) countries.add(c);
  if (/^[A-Z]{2}$/.test(code) && code in COUNTRY_NAMES) countries.add(code);
  const regions = new Set<string>();
  for (const [c, table] of Object.entries(REGIONS)) {
    for (const [r, name] of Object.entries(table)) {
      if (foldName(name) === f) regions.add(`${c}/${r}`);
      else if (/^[A-Z]{2,3}$/.test(code) && code === r && (code.length === 2 || anyCase)) regions.add(`${c}/${r}`);
    }
  }
  if (!countries.size && !regions.size) return undefined;
  return (p) => countries.has(p.country) || regions.has(`${p.country}/${p.region ?? ''}`);
}

/** Places whose names match, best first (ties to the larger place). */
function rank(query: string, places: readonly Place[]): Place[] {
  const q = foldName(query);
  if (!q) return [];
  const qs = nameSkeleton(query);
  const hebrew = HEBREW_LETTER.test(query);
  const minSkeleton = hebrew ? MIN_SKELETON - 1 : MIN_SKELETON;
  const scored: { p: Place; score: number }[] = [];
  for (const p of places) {
    let score = 0;
    for (const n of foldedNames(p)) {
      const f = n.folded;
      if (f === q) {
        score = Math.max(score, 100);
        continue;
      }
      const ws = f.includes(q) ? n.words() : [];
      if (ws.includes(q)) score = Math.max(score, 90);
      else if (f.startsWith(q)) score = Math.max(score, 80);
      else if (ws.some((w) => w.startsWith(q))) score = Math.max(score, 75);
      else if (qs.length >= minSkeleton && n.skeleton() === qs) score = Math.max(score, 70);
      else if (q.length >= 3 && f.includes(q)) score = Math.max(score, 50);
      else if (qs.length >= minSkeleton + 1) {
        const ns = n.skeleton();
        if (ns.startsWith(qs) && qs.length >= 0.75 * ns.length) score = Math.max(score, 40);
      }
    }
    if (score) scored.push({ p, score: score + Math.min(9, Math.log10((p.population ?? 0) + 1)) });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.map((x) => x.p);
}

interface FoldedName {
  readonly folded: string;
  /** The consonant skeleton, worked out the first time it is needed. */
  skeleton(): string;
  /** The folded words of the name, worked out the first time they are needed. */
  words(): string[];
}

interface FoldedPlace {
  /** The names as the place gave them, to notice a change. */
  readonly raw: readonly string[];
  /** The non-empty names, folded. */
  readonly names: readonly FoldedName[];
}

/** Each place's names, folded once. Keyed by the place so that a table the caller drops is let go. */
const foldedPlaces = new WeakMap<Place, FoldedPlace>();

function foldedNames(p: Place): readonly FoldedName[] {
  const raw = [p.name, p.nameHe, ...p.aliases, p.id];
  const kept = foldedPlaces.get(p);
  // Folded again if the record's names are no longer the ones that were folded.
  if (kept && kept.raw.length === raw.length && kept.raw.every((r, i) => r === raw[i])) return kept.names;
  const names: FoldedName[] = [];
  for (const r of raw) {
    if (!r) continue;
    let skel: string | undefined;
    let ws: string[] | undefined;
    names.push({ folded: foldName(r), skeleton: () => (skel ??= nameSkeleton(r)), words: () => (ws ??= words(r)) });
  }
  foldedPlaces.set(p, { raw, names });
  return names;
}

/** The nearest built-in (or given) place to a point, and its distance in kilometres. */
export function nearestPlace(latitude: number, longitude: number, places: readonly Place[] = builtInPlaces()): { place: Place; km: number } | null {
  checkLocation({ latitude, longitude }, false);
  let best: { place: Place; km: number } | null = null;
  for (const p of places) {
    const km = distanceKm(latitude, longitude, p.latitude, p.longitude);
    if (!best || km < best.km) best = { place: p, km };
  }
  return best;
}

/** Great-circle distance in kilometres (haversine, mean earth radius). */
export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  checkLocation({ latitude: lat1, longitude: lon1 }, false);
  checkLocation({ latitude: lat2, longitude: lon2 }, false);
  const r = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * r) / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lon2 - lon1) * r) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}
