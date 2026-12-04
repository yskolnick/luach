/**
 * Built-in places that Luach adds itself: three villages and an atoll that GeoNames' table of
 * 15,000+ people (the source of the full table) does not have. Written by hand.
 *
 * Method: the coordinates are the places' positions on public maps, to three decimals (about
 * 100 m). Elevation is 0 (unknown), so a zman for these places is for sea level
 * until it is set. The GeoNames id is 0 (none read), so no custom is attached by id. `population`
 * is 0 (unknown). The Hebrew names are plain transliterations written for Luach, not GeoNames'.
 *
 * @packageDocumentation
 */

import type { CityRow } from './cities-data.js';

export const ADDED_ROWS: readonly CityRow[] = [
  ['cedarhurst', 'Cedarhurst', 'סידרהרסט', 40.623, -73.724, 0, 'America/New_York', 'US', ['Five Towns'], 0, 0, 'NY'],
  ['lawrence-ny', 'Lawrence (New York)', 'לורנס', 40.616, -73.73, 0, 'America/New_York', 'US', ['Lawrence', 'Five Towns'], 0, 0, 'NY'],
  ['kiritimati', 'Kiritimati (Christmas Island)', 'קיריטימטי', 1.872, -157.428, 0, 'Pacific/Kiritimati', 'KI', ['Christmas Island', 'Kiritimati Island'], 0, 0, ''],
];
