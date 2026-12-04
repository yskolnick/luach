/**
 * `luach/places-full`: every city of 15,000+ people (about 34,000), from GeoNames
 * (https://www.geonames.org/), CC-BY 4.0. A separate entry point so that the main bundle
 * stays small. Use it with `searchPlaces(query, { places: fullPlaces() })`.
 *
 * @module luach/places-full
 */

import { deepFreeze } from '../util/freeze.js';
import { FULL_CITY_DATA } from './full-data.js';
import { CITY_ROWS } from './cities-data.js';
import { getPlace as getBuiltInPlace, isInIsrael, LOCAL_CANDLE_LIGHTING, WALLED_CITIES, type Place } from './places.js';

let parsed: Place[] | null = null;

/** Canadian provinces by GeoNames' admin1 code; US states and UK nations are used as given. */
const CA_PROVINCE: Readonly<Record<string, string>> = { '01': 'AB', '02': 'BC', '03': 'MB', '04': 'NB', '05': 'NL', '07': 'NS', '08': 'ON', '09': 'PE', '10': 'QC', '11': 'SK', '12': 'YT', '13': 'NT' };

function regionOf(country: string, admin1: string): string {
  return country === 'US' || country === 'GB' ? admin1 : country === 'CA' ? CA_PROVINCE[admin1] ?? '' : '';
}

/**
 * All cities of 15,000+ people. Parsed on first call. Aliases: the ASCII name, every other
 * Hebrew name GeoNames has, and, for a city also in the built-in table, that table's name
 * and spellings (e.g. "Tzfat" for Safed, "Boro Park" for Borough Park).
 */
export function fullPlaces(): readonly Place[] {
  if (parsed) return parsed;
  const builtIn = new Map<number, readonly string[]>();
  for (const r of CITY_ROWS) builtIn.set(r[9], [r[1], ...r[8]]);
  parsed = FULL_CITY_DATA.split('\n').map((line) => {
    const [id, name, ascii, he, lat, lon, elev, tz, cc, admin1, pop, heOther, kind] = line.split('\t');
    const latitude = Number(lat);
    const longitude = Number(lon);
    const candles = LOCAL_CANDLE_LIGHTING[Number(id)];
    const walled = WALLED_CITIES[Number(id)];
    return {
      id: `geonames:${id}`,
      name: name!,
      nameHe: he ?? '',
      latitude,
      longitude,
      elevation: Number(elev) || 0,
      timeZone: tz!,
      country: cc!,
      aliases: [...new Set([...(ascii ? [ascii] : []), ...(heOther ? heOther.split('|') : []), ...(builtIn.get(Number(id)) ?? [])])].filter((a) => a !== name),
      israel: isInIsrael(latitude, longitude),
      population: Number(pop) || 0,
      region: regionOf(cc!, admin1!),
      kind: kind === 'd' ? 'district' : 'city',
      ...(candles ? { candleLighting: candles } : {}),
      ...(walled ? { walledCity: walled } : {}),
    };
  });
  return deepFreeze(parsed);
}

/**
 * A place by id: a built-in id ("lakewood") or a GeoNames id ("geonames:295514"), looked up in the
 * full table, then the built-in table. Pass `places` to look in your own list.
 */
export function getPlace(id: string, places?: readonly Place[]): Place | undefined {
  if (places) return getBuiltInPlace(id, places);
  return getBuiltInPlace(id, fullPlaces()) ?? getBuiltInPlace(id);
}

export { searchPlaces, isInIsrael, nearestPlace, distanceKm, customPlace, canonicalTimeZone, placesInZone, defaultPlaceForZone, type Place } from './places.js';
