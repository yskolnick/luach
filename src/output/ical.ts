/**
 * iCalendar (RFC 5545) export of holidays, the parsha, learning cycles, candle lighting,
 * havdala and zmanim over a date range.
 *
 * @packageDocumentation
 */

import { checkOptions, HOLIDAY_KEYS } from '../util/options.js';

const ICAL_KEYS = ['candleLightingMinutes', 'useElevation', 'beginningsSunset', 'ateretTorahMinutes', 'highLatitudeFallback', 'algorithm', 'round', 'opinions', 'name', 'locale', 'israel', 'holidays', 'parsha', 'learning', 'location', 'candleLighting', 'zmanim', 'now', 'fasts', 'chanukahLighting'];
import { israelFor } from '../places/israel.js';
import { HebrewDate } from '../calendar/hebrew-date.js';
import { daysToCivil, type CivilDate } from '../time/civil.js';
import { he } from '../locales/he.js';
import type { Locale } from '../locales/types.js';
import { holidaysBetween } from '../holidays/holidays.js';
import { holidayName } from '../holidays/names.js';
import type { HolidayOptions } from '../holidays/types.js';
import { parshaFor, parshaName } from '../parsha/parsha.js';
import type { DayLocation } from '../day/day-info.js';
import { dayInfo } from '../day/day-info.js';
import { zmanLabel } from '../zmanim/opinions.js';
import { termName } from '../locales/terms.js';
import { zmanimFor } from '../zmanim/day.js';
import type { ZmanId } from '../zmanim/opinions.js';
import type { DaySlot, Opinions, ZmanimSettings } from '../zmanim/zmanim.js';
import { nightOf } from '../day/at.js';
import { MAX_DAYS } from '../calendar/year.js';
import { Month } from '../calendar/months.js';
import { hebrewOfDayArg } from '../calendar/date-input.js';

const DAY_SLOTS: readonly string[] = ['alos', 'misheyakir', 'sunrise', 'shema', 'tefilla', 'chatzos', 'minchaGedola', 'minchaKetana', 'plag', 'sunset', 'tzeis'];

/** One learning item for a day, as {@link IcalLearning} gives it. */
export interface IcalLearningItem {
  /** The cycle's name, e.g. "dafYomi". */
  readonly name: string;
  /** The event's title. */
  readonly text: string;
}

/**
 * The learning to include in an iCalendar file: what `icalLearning([...])` from `luach/learning`
 * returns. It gives the items for a day in a locale.
 */
export type IcalLearning = (date: HebrewDate, locale: Locale) => readonly IcalLearningItem[];

/** Options for {@link toICalendar}. */
export interface ICalOptions extends ZmanimSettings {
  /** The user's opinions, for the zmanim, havdala and fasts. Anything left out uses `Zmanim.defaults`. */
  opinions?: Opinions;
  /** Calendar name (X-WR-CALNAME). Default "Luach". */
  name?: string;
  /** Names. Default Hebrew. */
  locale?: Locale;
  /**
   * Israel or the diaspora. Explicit wins; otherwise `location.israel`; otherwise the
   * location's coordinates decide (`isInIsrael`); with no location, the diaspora.
   */
  israel?: boolean;
  /** Include holidays (with these options). Default true. */
  holidays?: boolean | Omit<HolidayOptions, 'israel'>;
  /** Include the parsha on each Shabbos. Default true. */
  parsha?: boolean;
  /** Learning cycles to include: `icalLearning(['dafYomi', 'mishnaYomis'])` from `luach/learning`. Default none. */
  learning?: IcalLearning;
  /** For candle lighting, havdala and zmanim. Without it, only all-day events. */
  location?: DayLocation;
  /**
   * Candle lighting, havdala and the Chanukah lights (needs `location`). Default true when a location
   * is given. The second night of Yom Tov is its own event, named as such.
   */
  candleLighting?: boolean;
  /** When the Chanukah lights are lit: `'tzeis'` (default) or `'sunset'`, as in `nowInfo`. */
  chanukahLighting?: 'sunset' | 'tzeis';
  /** The time each fast begins and ends (needs `location`), from the day view. Default true when a location is given. */
  fasts?: boolean;
  /**
   * Zmanim to add as timed events: slots of the day, each by the user's opinion (`'shema'`), or
   * zman ids (`'sof-zman-shema-gra'`). Default none. An unknown name throws a RangeError.
   */
  zmanim?: readonly (DaySlot | ZmanId)[];
  /** Timestamp for DTSTAMP. Default now. Pass a fixed value for reproducible files. An invalid Date throws a RangeError. */
  now?: Date;
}

/** Escapes text for an iCalendar value (RFC 5545 §3.3.11). */
export function icalEscape(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n');
}

/** Folds a content line to 75 octets (UTF-8), continuation lines starting with a space (§3.1). */
export function icalFold(line: string): string {
  const out: string[] = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const b = utf8Length(ch);
    if (bytes + b > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = '';
      bytes = 0;
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}

function utf8Length(ch: string): number {
  const c = ch.codePointAt(0)!;
  return c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
}

const pad = (n: number, w = 2) => String(n).padStart(w, '0');
const dateValue = (c: CivilDate) => `${pad(c.year, 4)}${pad(c.month)}${pad(c.day)}`;
const utcValue = (d: Date) =>
  `${pad(d.getUTCFullYear(), 4)}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;

interface Item {
  uid: string;
  summary: string;
  description?: string;
  categories?: string;
  allDay?: CivilDate;
  at?: Date;
}

/**
 * An iCalendar file (as a string with CRLF line endings) for `start` to `end`, inclusive.
 * Import it into any calendar app or serve it as `text/calendar`.
 */
export function toICalendar(start: CivilDate | HebrewDate, end: CivilDate | HebrewDate, options: ICalOptions = {}): string {
  checkOptions('toICalendar', options, ICAL_KEYS);
  if (typeof options.holidays === 'object' && options.holidays !== null) checkOptions('toICalendar (holidays)', options.holidays, HOLIDAY_KEYS);
  const h0 = hebrewOfDayArg(start, 'toICalendar');
  const h1 = hebrewOfDayArg(end, 'toICalendar');
  if (h1.epochDays < h0.epochDays) throw new RangeError('end is before start');
  if (h0.toCivil().year < 1) throw new RangeError('toICalendar: dates before the year 1 CE are not supported');
  const locale = options.locale ?? he;
  const israel = israelFor(options.israel, options.location);
  if (options.learning !== undefined && typeof options.learning !== 'function') {
    throw new TypeError("options.learning takes icalLearning([...]) from 'luach/learning', not a list of names");
  }
  const now = options.now ?? new Date();
  if (!(now instanceof Date) || !Number.isFinite(now.getTime())) throw new RangeError('options.now is not a valid Date');
  const zmanim = options.location ? zmanimFor(options.location, { ...options, israel }) : null;
  const wanted = options.zmanim ?? [];
  // Check the names once, up front, so a typo fails before any work is done.
  if (zmanim) {
    const first = zmanim.on(h0);
    for (const w of wanted) {
      if (DAY_SLOTS.includes(w)) first.slot(w as DaySlot);
      else first.get(w as ZmanId);
    }
  }
  const items: Item[] = [];

  if (options.holidays !== false) {
    const hopts = { walledCity: !!options.location?.walledCity, ...(typeof options.holidays === 'object' ? options.holidays : {}), israel };
    for (const e of holidaysBetween(h0, h1, hopts)) {
      const cats = Object.entries(e.flags).filter(([, v]) => v).map(([k, v]) => (k === 'fast' ? `fast-${v}` : k));
      items.push({ uid: `${e.date.toString()}-${e.id}${e.day ?? ''}`, summary: holidayName(e, locale), categories: ['holiday', ...cats].join(','), allDay: e.date.toCivil() });
    }
  }
  // Counted by index, so the last supported day can be the last day of the range (its next day does not exist).
  for (let i = 0; i <= h1.epochDays - h0.epochDays; i++) {
    const d = h0.addDays(i);
    const c = d.toCivil();
    if (options.parsha !== false && d.isShabbos) {
      const r = parshaFor(d, { israel });
      if (r?.parsha) items.push({ uid: `${d.toString()}-parsha`, summary: `${termName('parshas', locale)} ${parshaName(r.parsha, locale)}`, categories: 'parsha', allDay: c });
    }
    if (options.learning) {
      for (const item of options.learning(d, locale)) items.push({ uid: `${d.toString()}-${item.name}`, summary: item.text, categories: 'learning', allDay: c });
    }
    if (options.location && zmanim) {
      const day = zmanim.on(d);
      // The place is in each timed event's UID, so calendars for two places can be subscribed together.
      const at = `${options.location.latitude.toFixed(4)}_${options.location.longitude.toFixed(4)}`;
      const { opinions, useElevation, candleLightingMinutes, ateretTorahMinutes, highLatitudeFallback, algorithm, chanukahLighting } = options;
      const info = options.candleLighting !== false || options.fasts !== false ? dayInfo(d, { opinions, useElevation, candleLightingMinutes, ateretTorahMinutes, highLatitudeFallback, algorithm, location: options.location, israel, locale, zmanim: [] }) : null;
      if (info && options.candleLighting !== false) {
        if (info.candleLighting?.time) {
          const second = info.candleLighting.id !== 'candle-lighting';
          items.push({ uid: `${d.toString()}-candles-${at}`, summary: second ? zmanLabel(info.candleLighting.id as ZmanId, locale) : termName('candle-lighting', locale), description: `${info.candleLighting.opinion}. ${info.candleLighting.source}`, categories: second ? `candle-lighting,${info.candleLighting.id}` : 'candle-lighting', at: new Date(info.candleLighting.time) });
        }
        if (info.havdala?.time) items.push({ uid: `${d.toString()}-havdala-${at}`, summary: info.havdala.id === 'havdala' ? termName('havdala', locale) : zmanLabel(info.havdala.id, locale), description: `${info.havdala.opinion}. ${info.havdala.source}`, categories: 'havdala', at: new Date(info.havdala.time) });
        if (info.shabbosEnds?.time) items.push({ uid: `${d.toString()}-shabbos-ends-${at}`, summary: zmanLabel(info.shabbosEnds.id, locale), description: `${info.shabbosEnds.opinion}. ${info.shabbosEnds.source}`, categories: 'shabbos-ends', at: new Date(info.shabbosEnds.time) });
        // The lights lit on the evening that ends this civil day (the night that begins the next Hebrew day).
        const next = d.epochDays < MAX_DAYS ? d.next() : null;
        if (next && ((next.month === Month.KISLEV && next.day >= 25) || (next.month === Month.TEVES && next.day <= 3))) {
          const night = nightOf(next, options.location, { opinions, useElevation, candleLightingMinutes, ateretTorahMinutes, highLatitudeFallback, algorithm, israel, ...(chanukahLighting ? { chanukahLighting } : {}) });
          const e = night.chanukahLighting?.earliest;
          if (night.chanukahLights !== null && e?.time) items.push({ uid: `${next.toString()}-chanukah-lights-${at}`, summary: `${termName('chanukah', locale)} · ${termName('menorah', locale)} ${night.chanukahLights}`, description: `${e.opinion}. ${e.source}`, categories: 'chanukah-lighting', at: e.time });
        }
      }
      if (info && options.fasts !== false && info.fast) {
        for (const [part, z] of [['begins', info.fast.begins], ['ends', info.fast.ends]] as const) {
          if (z.time) items.push({ uid: `${d.toString()}-fast-${part}-${at}`, summary: zmanLabel(z.id as ZmanId, locale), description: `${z.opinion}. ${z.source}`, categories: `fast,fast-${part}`, at: new Date(z.time) });
        }
      }
      for (const w of wanted) {
        const zm = DAY_SLOTS.includes(w) ? day.slot(w as DaySlot) : day.get(w as ZmanId);
        if (zm.time) items.push({ uid: `${d.toString()}-${zm.id}-${at}`, summary: zm.opinion, description: zm.source, categories: 'zman', at: zm.time });
      }
    }
  }

  const stamp = utcValue(now);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Luach//Hebrew calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${icalEscape(options.name ?? 'Luach')}`,
  ];
  for (const it of items) {
    lines.push('BEGIN:VEVENT', `UID:${it.uid}@luach`, `DTSTAMP:${stamp}`);
    if (it.allDay) {
      const next = daysToCivil(HebrewDate.fromCivil(it.allDay).epochDays + 1);
      lines.push(`DTSTART;VALUE=DATE:${dateValue(it.allDay)}`, `DTEND;VALUE=DATE:${dateValue(next)}`, 'TRANSP:TRANSPARENT');
    } else if (it.at) {
      lines.push(`DTSTART:${utcValue(it.at)}`, `DTEND:${utcValue(it.at)}`, 'TRANSP:TRANSPARENT');
    }
    lines.push(`SUMMARY:${icalEscape(it.summary)}`);
    if (it.description) lines.push(`DESCRIPTION:${icalEscape(it.description)}`);
    if (it.categories) lines.push(`CATEGORIES:${it.categories}`);
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(icalFold).join('\r\n') + '\r\n';
}
