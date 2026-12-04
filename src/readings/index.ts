/**
 * `luach/readings`: what is read from the Torah on a day and how many Sifrei Torah are taken out
 * (every Shabbos, Yom Tov, Chol Hamoed, Rosh Chodesh, Chanukah, Purim, fast and the special Shabbosos,
 * with each custom a named option and each reading its source). A separate entry point, so that the
 * main bundle stays small:
 *
 * ```ts
 * import { torahReadingOn } from 'luach/readings';
 * torahReadingOn(date, { israel: false, minhag: 'ashkenaz' }); // scrolls, readings, aliyos, maftir, haftara
 * ```
 *
 * Ask your rav. This library calculates; it does not rule.
 *
 * @module luach/readings
 */

import type { DayReadingsSource } from '../day/day-info.js';
import { torahReadingOn } from './readings.js';

export { torahReadingOn };
export type { TorahReadingDay, TorahReading, TorahReadingOptions, ReadingPlace, AliyosInfo, Unresolved, Book, Verse, VerseRange } from './readings.js';

/**
 * The plug-in for `dayInfo`: `dayInfo(date, { readings: dayReadings })` puts the Sifrei Torah, the aliyos and
 * the occasions in the day's `readings`. The customs are the day's (`israel`, `minhag`, `walledCity`) and the
 * library's defaults for the rest; for every option and every reading, call {@link torahReadingOn}.
 */
export const dayReadings: DayReadingsSource = (date, o) => {
  const r = torahReadingOn(date, o);
  return r ? { scrolls: r.scrolls, aliyos: r.aliyos.required, kinds: r.occasions } : null;
};
