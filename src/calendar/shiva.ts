/**
 * The days of mourning for a death: shiva, shloshim, the twelve months for a parent and the
 * first yahrzeit, counted from a burial.
 *
 * Every opinion the sources give is a named option, and there are no defaults: where the answer
 * depends on an option that was not chosen, that field is `null` with a reason and the options
 * it needs (`needs`). The rules the sources do not dispute are applied and listed in `rules`
 * with their source. The sources read are the Shulchan Aruch and the Rema (Yoreh Deah 375 to
 * 402, Orach Chaim 526 and 548), the Rambam (Hilchos Avel 1 and 10), the Tur, the Mishna Berura,
 * the Aruch HaShulchan, the Shach, the Taz and the Pischei Teshuva; the options and rules below
 * cite the place each comes from. The books of other communities' customs (Sephardi, Chabad,
 * Eretz Yisrael) were not opened: these options are the Mechaber's and the Rema's line with the
 * later Ashkenazi authorities and the Rambam, not everyone's. Ask your rav. This library
 * calculates; it does not rule.
 *
 * Days are counted by the Hebrew day, which starts at nightfall: the caller says whether the
 * burial was after nightfall, and Luach does not choose a nightfall opinion.
 *
 * @packageDocumentation
 */

import { HebrewDate, type HebrewDateParts } from './hebrew-date.js';
import { Month } from './months.js';
import { anniversary } from './anniversary.js';
import { isLeapYear, monthLength, monthsBeforeYear, monthsOfYear, MAX_YEAR } from './year.js';
import { assertCivil, type CivilDate } from '../time/civil.js';
import { israelFor } from '../places/israel.js';

/**
 * Mourning on the last-day second Yom Tov outside Israel (22 Nisan, 23 Tishrei, 7 Sivan) for a
 * death and burial that day. `'mechaber'`: mourning is kept (YD 399:13; OC 548:3: a rabbinic
 * day gives way to the Torah's first day of mourning). `'rema'`: no mourning is kept on any
 * second day, the custom of following Rabbeinu Tam, the Ri and the Rosh (the Rema, same seifim).
 */
export type SecondDayYomTov = 'mechaber' | 'rema';

/**
 * Whether the second day of Rosh Hashana counts toward the seven when the burial was on Rosh
 * Hashana. `'counts'`: it counts, whichever day of Rosh Hashana the burial was (the Bach, the
 * Radbaz and the Masas Binyamin in Pischei Teshuva YD 399:5; Mishna Berura OC 548:8; the Aruch
 * HaShulchan YD 399:21 says this is the custom). `'counts-only-if-buried-on-the-second-day'`:
 * the Taz as the Aruch HaShulchan reports him (YD 399:21). `'does-not-count'`: the Maharil, in the
 * Taz (YD 399, on seif 13).
 */
export type RoshHashanahSecondDay = 'counts' | 'counts-only-if-buried-on-the-second-day' | 'does-not-count';

/**
 * What Rosh Hashana and Yom Kippur do to one buried shortly before them. `'mechaber'`: Rosh
 * Hashana ends the seven and Yom Kippur ends the thirty; before Yom Kippur it ends the seven
 * and Sukkos the thirty (YD 399:9, 10). `'rambam'`: they cancel the seven and he counts twenty-three
 * days after Yom Kippur (Hilchos Avel 10:3).
 */
export type RoshHashanaYomKippur = 'mechaber' | 'rambam';

/**
 * Private mourning kept on a festival day after a burial in the festival. `'mechaber'`: it is kept
 * (YD 399:2; OC 548:4). `'rambam'`: not even that (Hilchos Avel 10:8; the Tur on YD 399 notes the
 * Rambam and does not accept it).
 */
export type FestivalPrivateMourning = 'mechaber' | 'rambam';

/**
 * What the twelve months for a parent are counted from. `'death'`: the Taz (YD 402, on seif 12),
 * who says the twelve months are counted from the death even if the mourner heard late.
 * `'burial'`: the Masas Binyamin and the Teshuvos Hadrat Zekenim, as the Shach quotes them (YD 402,
 * on 12).
 */
export type TwelveMonthsFrom = 'death' | 'burial';

/**
 * Whether the day of death is added to the twelve months. `'added'`: the Rema (YD 395:3). `'not-added-in-leap-year'`:
 * the Bach as the Taz and the Shach report him, when a leap year falls inside the twelve months
 * the twelve months have ended before the date, and the day of death does not take the
 * twelve-month law again (YD 395, Shach and Taz on seif 3).
 */
export type YahrzeitDayInYear = 'added' | 'not-added-in-leap-year';

/**
 * When a parent's haircut is allowed. `'rebuke-three-months'`: after the mourner's friends rebuke
 * him, measured as three months (Rema YD 390:4: Maharai, the Agudah, the Maharil, the Ran).
 * `'twelve-months'`: twelve months, the custom in some places (Rema, same seif, from the Maharil).
 * Both counted from the anchor of {@link ShivaOptions.twelveMonthsFrom}. A festival does not end it
 * (YD 399:4, 390:4).
 */
export type ParentHaircut = 'rebuke-three-months' | 'twelve-months';

/**
 * Which day is the first yahrzeit's anchor. `'death'`: the day of death (the Rema's main rule,
 * YD 402:12; the Taz and the Shach, who reject his exception). `'burial-if-not-at-death'`: the
 * burial day for one who was at the burial and not at the death (the Rema's exception, from
 * Maharam Landau; needs `attendedDeath`). `'burial-in-first-year'`: the burial day in the first year
 * (the Masas Binyamin, in the Taz and the Shach). `'burial-in-first-year-if-three-days-apart'` and
 * `'burial-in-first-year-if-four-days-apart'`: the day of death, but the burial day when they
 * are that many days or more apart, and the death day when the first year spans a leap year (the
 * Shach, as the Pischei Teshuva YD 402:3 reports).
 */
export type YahrzeitFrom =
  | 'death'
  | 'burial-if-not-at-death'
  | 'burial-in-first-year'
  | 'burial-in-first-year-if-three-days-apart'
  | 'burial-in-first-year-if-four-days-apart';

/** The options of {@link shivaDays}. None has a default. */
export interface ShivaOptions {
  secondDayYomTov?: SecondDayYomTov;
  roshHashanahSecondDay?: RoshHashanahSecondDay;
  roshHashanaYomKippur?: RoshHashanaYomKippur;
  festivalPrivateMourning?: FestivalPrivateMourning;
  twelveMonthsFrom?: TwelveMonthsFrom;
  yahrzeitDayInYear?: YahrzeitDayInYear;
  parentHaircut?: ParentHaircut;
  yahrzeitFrom?: YahrzeitFrom;
  /** For a death in Adar: Adar I, Adar II, or both dates (OC 568:7 and the Rema; Mishna Berura 568:42). */
  adarInLeapYear?: 'adar1' | 'adar2' | 'both';
  /** As in {@link anniversary}. */
  missingThirtieth?: 'nextMonth' | 'firstAnniversary';
}

/** What {@link shivaDays} takes. */
export interface ShivaInput {
  /** The civil date of the burial. */
  burial: CivilDate;
  /** Whether the grave was closed after nightfall: after nightfall the Hebrew day is the next one. */
  afterNightfall: boolean;
  /** Israel's rules (one day of Yom Tov) or the diaspora's; or give `place` and the place decides. Default: the diaspora. */
  israel?: boolean;
  /** A place with coordinates (as for the zmanim calls), to decide Israel or the diaspora when `israel` is not given. */
  place?: { readonly latitude: number; readonly longitude: number; readonly israel?: boolean; readonly timeZone?: unknown };
  /** The civil date of death, for the first yahrzeit and the twelve months. */
  death?: CivilDate;
  /** Whether the death was after nightfall (the Hebrew day is then the next one). Needed with `death`. */
  deathAfterNightfall?: boolean;
  /** Whether the mourner was at the death, for `yahrzeitFrom: 'burial-if-not-at-death'`. */
  attendedDeath?: boolean;
  /** The twelve months and the parent's haircut are for a parent. */
  relation?: 'parent' | 'other';
  /**
   * A fact, not an opinion: did he mourn, even privately, before the sunset that begins a festival
   * (YD 399:1; Mishna Berura OC 548:26: any act of mourning, for any short time). Needed only when
   * the burial was in the daytime of the eve of a festival.
   */
  mournedBeforeFestival?: boolean;
  options?: ShivaOptions;
}

/** A civil and a Hebrew date. */
export interface ShivaDate {
  readonly civil: CivilDate;
  readonly hebrew: HebrewDate;
}

/** A value, or why there is none and the options it needs. */
export interface Reasoned<T> {
  readonly value: T | null;
  readonly reason?: string;
  readonly message?: string;
  /** The options (or inputs) that would settle it. */
  readonly needs?: readonly string[];
}

/** How a day's mourning is kept: `'mourning'` all of it, `'private-only'`, `'none'`, or `null` where an option decides it and was not chosen. */
export type KeptMourning = 'mourning' | 'private-only' | 'none';

/** One of the seven days. */
export interface MourningDay extends ShivaDate {
  /** 1 to 7. */
  readonly number: number;
  /** 0 = Sunday … 6 = Shabbos. */
  readonly weekday: number;
  readonly shabbos: boolean;
  /** The 14th or 15th of Adar (of Adar II in a leap year). */
  readonly purim: boolean;
  readonly kept: KeptMourning | null;
}

/** A festival day between the burial and the first day of the count (a burial in the festival). */
export interface FestivalDay extends ShivaDate {
  readonly weekday: number;
  /** `'rosh-hashana'`, `'sukkos'`, `'shemini-atzeres'`, `'pesach'`, `'shavuos'`, or a Chol HaMoed. */
  readonly festival: string;
  readonly kept: KeptMourning | null;
}

/** A rule applied, with its source. */
export interface ShivaRule {
  readonly id: string;
  readonly text: string;
  readonly source: string;
}

/** What {@link shivaDays} gives. */
export interface ShivaDays {
  readonly burial: { readonly civil: CivilDate; readonly hebrew: HebrewDate; readonly weekday: number; readonly afterNightfall: boolean; readonly israel: boolean };
  /** Day one of the seven. */
  readonly start: Reasoned<ShivaDate>;
  readonly shiva: {
    readonly first: Reasoned<ShivaDate>;
    /** A day, not a time: it ends in the morning, and the hour is a custom. */
    readonly last: Reasoned<ShivaDate>;
    /** `'days'` seven days; `'festival'` cut short by a festival. */
    readonly endedBy: 'days' | 'festival' | null;
    readonly days: readonly MourningDay[] | null;
    readonly festivalDays: readonly FestivalDay[];
  };
  readonly shloshim: {
    /** The day of the burial (shloshim is counted from the burial). */
    readonly first: Reasoned<ShivaDate>;
    readonly last: Reasoned<ShivaDate>;
    readonly endedBy: 'days' | 'festival' | null;
  };
  readonly year: {
    /** The last day of the twelve months, for a parent. */
    readonly ends: Reasoned<ShivaDate>;
    /** The last day of the parent's haircut restriction. */
    readonly haircutEnds: Reasoned<ShivaDate>;
  };
  readonly yahrzeit: { readonly dates: Reasoned<readonly ShivaDate[]> };
  readonly rules: readonly ShivaRule[];
}

// ---------------------------------------------------------------------------------------------
// Dates

const T = Month.TISHREI;
const make = (year: number, month: number, day: number): HebrewDate => new HebrewDate(year, month, day);
const sd = (h: HebrewDate): ShivaDate => ({ civil: h.toCivil(), hebrew: h });
const at = (h: HebrewDate, n: number): HebrewDate => HebrewDate.fromEpochDays(h.epochDays + n);

/** A festival or Chol HaMoed day's id (Luach's own table; Israel keeps one day), or null. */
function festivalId(h: HebrewDateParts, israel: boolean): { id: string; yomTov: boolean } | null {
  const { month: m, day: d } = h;
  if (m === T) {
    if (d === 1 || d === 2) return { id: 'rosh-hashana', yomTov: true };
    if (d === 10) return { id: 'yom-kippur', yomTov: true };
    if (d === 15 || (d === 16 && !israel)) return { id: 'sukkos', yomTov: true };
    if ((d >= 16 && d <= 21)) return { id: 'sukkos-chol-hamoed', yomTov: false };
    if (d === 22 || (d === 23 && !israel)) return { id: 'shemini-atzeres', yomTov: true };
  } else if (m === Month.NISAN) {
    if (d === 15 || d === 21 || (!israel && (d === 16 || d === 22))) return { id: 'pesach', yomTov: true };
    if (d >= 16 && d <= 20) return { id: 'pesach-chol-hamoed', yomTov: false };
  } else if (m === Month.SIVAN) {
    if (d === 6 || (d === 7 && !israel)) return { id: 'shavuos', yomTov: true };
  }
  return null;
}

/** The first and last day of the festival a festival day is in (the "regel" of OC 548:1). */
function regelBlock(h: HebrewDateParts, israel: boolean): { id: 'rosh-hashana' | 'sukkos' | 'pesach' | 'shavuos'; first: HebrewDate; last: HebrewDate } | null {
  const f = festivalId(h, israel);
  if (f === null || f.id === 'yom-kippur') return null;
  const y = h.year;
  if (f.id === 'rosh-hashana') return { id: 'rosh-hashana', first: make(y, T, 1), last: make(y, T, 2) };
  if (f.id.startsWith('sukkos') || f.id === 'shemini-atzeres') return { id: 'sukkos', first: make(y, T, 15), last: make(y, T, israel ? 22 : 23) };
  if (f.id.startsWith('pesach')) return { id: 'pesach', first: make(y, Month.NISAN, 15), last: make(y, Month.NISAN, israel ? 21 : 22) };
  return { id: 'shavuos', first: make(y, Month.SIVAN, 6), last: make(y, Month.SIVAN, israel ? 6 : 7) };
}

/** The first day of each festival that can end a mourning, from `after`'s year and the next. */
type RegelId = 'rosh-hashana' | 'yom-kippur' | 'sukkos' | 'pesach' | 'shavuos';
function nextRegelStart(after: HebrewDate): { id: RegelId; date: HebrewDate } | null {
  let best: { id: RegelId; date: HebrewDate } | null = null;
  for (const y of [after.year, after.year + 1]) {
    if (y > MAX_YEAR) continue;
    const c: Array<[RegelId, HebrewDate]> = [
      ['rosh-hashana', make(y, T, 1)], ['yom-kippur', make(y, T, 10)], ['sukkos', make(y, T, 15)],
      ['pesach', make(y, Month.NISAN, 15)], ['shavuos', make(y, Month.SIVAN, 6)],
    ];
    for (const [id, date] of c) {
      if (date.epochDays > after.epochDays && (best === null || date.epochDays < best.date.epochDays)) best = { id, date };
    }
  }
  return best;
}

/** The date `n` months after `h` in the sequence of the months (Adar I and Adar II each a month), or null if the day does not exist there. */
function addMonths(h: HebrewDateParts, n: number): HebrewDate | null {
  const months = monthsOfYear(h.year);
  let idx = monthsBeforeYear(h.year) + months.indexOf(h.month as never) + n;
  let y = h.year + Math.floor(n / 12);
  if (y > MAX_YEAR || y < 1) return null;
  while (y + 1 <= MAX_YEAR && monthsBeforeYear(y + 1) <= idx) y++;
  while (y > 1 && monthsBeforeYear(y) > idx) y--;
  const m = monthsOfYear(y)[idx - monthsBeforeYear(y)];
  if (m === undefined) return null;
  if (h.day > monthLength(y, m)) return null;
  idx = 0;
  return make(y, m, h.day);
}

/** Whether twelve months after `h` falls a month earlier on the calendar than the same date next year (a leap year inside). */
function spansLeapYear(h: HebrewDateParts, t: HebrewDateParts): boolean {
  return !(t.month === h.month || (h.month === Month.ADAR_II && t.month === Month.ADAR));
}

// ---------------------------------------------------------------------------------------------
// The result

function none<T>(reason: string, message: string, needs?: readonly string[]): Reasoned<T> {
  return needs === undefined ? { value: null, reason, message } : { value: null, reason, message, needs };
}
const some = <T>(value: T): Reasoned<T> => ({ value });

const RULES: Readonly<Record<string, ShivaRule>> = {
  count: { id: 'count-from-burial', text: 'The count starts when the grave is closed: the burial day is day one, and a part of a day counts as a day; seven days, and thirty counted from the burial.', source: 'Shulchan Aruch YD 375:1; 399:3; Rema YD 402:12; OC 548:1' },
  nightfall: { id: 'hebrew-day', text: 'The Hebrew day starts at nightfall: a burial after nightfall is the next Hebrew day. The caller says which.', source: 'Luach (the calendar)' },
  shabbos: { id: 'shabbos-counts', text: 'Shabbos does not interrupt and counts toward the seven; only private mourning is kept.', source: 'Shulchan Aruch YD 400:1; Rambam, Hilchos Avel 10:1' },
  purim: { id: 'purim-counts', text: 'Purim does not interrupt the mourning and counts toward the seven; no mourning is kept but what is private.', source: 'Shulchan Aruch YD 401:7' },
  regel: { id: 'festival-cancels', text: 'If he mourned even briefly before a festival, the festival ends the seven and its days count toward the thirty; the thirty are completed by the count of that festival. A festival that comes after the seven are complete ends the thirty.', source: 'Shulchan Aruch YD 399:1, 3, 7 to 11; OC 548:7, 8; Rambam, Hilchos Avel 10:3 to 5' },
  inRegel: { id: 'burial-in-festival', text: 'A burial in the festival: no mourning begins in it; the seven are counted after it and the thirty from the burial day. Outside Israel the last second day counts as day one.', source: 'Shulchan Aruch OC 548:1, 2; YD 399:2; Rambam, Hilchos Avel 10:8, 9' },
  twelve: { id: 'twelve-months', text: 'The twelve months are twelve Hebrew months, counted by months: a leap year does not lengthen them.', source: 'Shulchan Aruch YD 391:2; Shach YD 391' },
  anniversary: { id: 'yahrzeit-anniversary', text: 'The first yahrzeit is the same Hebrew date the next year, with the rules of Adar and of the 30th of Cheshvan and Kislev that anniversary() applies.', source: 'Shulchan Aruch OC 568:7 and the Rema; Rema YD 402:12; Mishna Berura 568:42' },
};

interface Ctx {
  israel: boolean;
  options: ShivaOptions;
  input: ShivaInput;
  d0: HebrewDate;
  rules: ShivaRule[];
}

function use(ctx: Ctx, key: keyof typeof RULES): void {
  const r = RULES[key]!;
  if (!ctx.rules.includes(r)) ctx.rules.push(r);
}

function sameFromCivil(c: CivilDate, after: boolean | undefined): HebrewDate {
  return HebrewDate.fromCivil(c, { afterSunset: after === true });
}

/** The Hebrew date of a death, or why there is none. */
function deathDate(input: ShivaInput): Reasoned<HebrewDate> {
  if (input.death === undefined) return none('needs-death', 'This needs the date of death (`death`).', ['death']);
  assertCivil(input.death.year, input.death.month, input.death.day);
  if (input.deathAfterNightfall === undefined) return none('needs-death-after-nightfall', 'This needs whether the death was after nightfall (`deathAfterNightfall`): after nightfall the Hebrew day is the next one.', ['deathAfterNightfall']);
  return some(sameFromCivil(input.death, input.deathAfterNightfall));
}

type Anchor = Reasoned<HebrewDate>;

/** The day the twelve months are counted from. */
function twelveAnchor(ctx: Ctx): Anchor {
  const opt = ctx.options.twelveMonthsFrom;
  const death = deathDate(ctx.input);
  if (opt === undefined) {
    if (death.value !== null && death.value.epochDays === ctx.d0.epochDays) return some(ctx.d0);
    return none('needs-custom', 'The twelve months are counted from the death (Taz YD 402) or from the burial (Masas Binyamin, in the Shach): choose `twelveMonthsFrom`.', ['twelveMonthsFrom']);
  }
  if (opt === 'burial') return some(ctx.d0);
  return death;
}

function yahrzeitDates(ctx: Ctx): Reasoned<readonly HebrewDate[]> {
  const o = ctx.options;
  const death = deathDate(ctx.input);
  let anchor: HebrewDate | null = null;
  const from = o.yahrzeitFrom;
  const burial = ctx.d0;
  if (from === undefined) {
    if (death.value !== null && death.value.epochDays === burial.epochDays) anchor = burial;
    else return none('needs-custom', 'The first yahrzeit is counted from the death (Rema, Taz, Shach) or, in some opinions, from the burial: choose `yahrzeitFrom`.', ['yahrzeitFrom']);
  } else if (from === 'burial-in-first-year') {
    anchor = burial;
  } else if (from === 'death') {
    if (death.value === null) return none(death.reason!, death.message!, death.needs);
    anchor = death.value;
  } else if (from === 'burial-if-not-at-death') {
    if (ctx.input.attendedDeath === undefined) return none('needs-attended-death', 'This needs whether the mourner was at the death (`attendedDeath`).', ['attendedDeath']);
    if (!ctx.input.attendedDeath) anchor = burial;
    else if (death.value === null) return none(death.reason!, death.message!, death.needs);
    else anchor = death.value;
  } else {
    if (death.value === null) return none(death.reason!, death.message!, death.needs);
    const apart = from === 'burial-in-first-year-if-three-days-apart' ? 3 : 4;
    const t = addMonths(burial, 12);
    const leap = t !== null && spansLeapYear(burial, t);
    anchor = burial.epochDays - death.value.epochDays >= apart && !leap ? burial : death.value;
  }
  if (anchor.year + 1 > MAX_YEAR) return none('year-out-of-range', 'The first yahrzeit would fall after the last year Luach supports.');
  const adarChoice = o.adarInLeapYear;
  const adars: Array<'adar1' | 'adar2'> = adarChoice === 'both' || adarChoice === undefined ? ['adar1', 'adar2'] : [adarChoice];
  const missChoice = o.missingThirtieth;
  const ev = (a: 'adar1' | 'adar2', m: 'nextMonth' | 'firstAnniversary'): HebrewDate => anniversary(anchor, anchor.year + 1, { kind: 'yahrzeit', adarInLeapYear: a, missingThirtieth: m });
  const needs: string[] = [];
  const misses: Array<'nextMonth' | 'firstAnniversary'> = missChoice === undefined ? ['nextMonth', 'firstAnniversary'] : [missChoice];
  if (adarChoice === undefined && misses.some((m) => ev('adar1', m).epochDays !== ev('adar2', m).epochDays)) needs.push('adarInLeapYear');
  if (missChoice === undefined && adars.some((a) => ev(a, 'nextMonth').epochDays !== ev(a, 'firstAnniversary').epochDays)) needs.push('missingThirtieth');
  if (needs.length > 0) {
    return none('needs-custom', `The first yahrzeit depends on ${needs.join(' and ')}; the sources give more than one date and Luach chooses none.`, needs);
  }
  use(ctx, 'anniversary');
  const seen = new Set<number>();
  const out: HebrewDate[] = [];
  for (const a of adars) {
    const h = ev(a, misses[0]!);
    if (!seen.has(h.epochDays)) {
      seen.add(h.epochDays);
      out.push(h);
    }
  }
  out.sort((x, y) => x.epochDays - y.epochDays);
  return some(out);
}

function twelveEnds(ctx: Ctx, yahrzeit: Reasoned<readonly HebrewDate[]>): { ends: Reasoned<ShivaDate>; haircut: Reasoned<ShivaDate> } {
  const rel = ctx.input.relation;
  const notParent = (): { ends: Reasoned<ShivaDate>; haircut: Reasoned<ShivaDate> } => {
    const r = rel === undefined
      ? none<ShivaDate>('needs-relation', 'The twelve months are for a parent: give `relation`.', ['relation'])
      : none<ShivaDate>('not-a-parent', 'The twelve months and the haircut restriction are for a parent.');
    return { ends: r, haircut: r };
  };
  if (rel !== 'parent') return notParent();
  const anchor = twelveAnchor(ctx);
  if (anchor.value === null) {
    const r = none<ShivaDate>(anchor.reason!, anchor.message!, anchor.needs);
    return { ends: r, haircut: r };
  }
  const a = anchor.value;
  const t = addMonths(a, 12);
  if (t === null) {
    const r = none<ShivaDate>('date-missing-in-target-month', 'The day twelve months later does not exist in that month (a 30th in a month of 29 days); the sources do not say which day then ends it.');
    return { ends: r, haircut: r };
  }
  use(ctx, 'twelve');
  const last = at(t, -1);
  let ends: Reasoned<ShivaDate>;
  const opt = ctx.options.yahrzeitDayInYear;
  if (opt === undefined) {
    ends = none('needs-custom', 'Whether the day of death is added to the twelve months is the Rema\'s custom (`added`) or, when a leap year falls inside, not (the Bach as the Shach limits it): choose `yahrzeitDayInYear`.', ['yahrzeitDayInYear']);
  } else if (opt === 'not-added-in-leap-year' && spansLeapYear(a, t)) {
    ends = some(sd(last));
  } else if (yahrzeit.value === null) {
    ends = none(yahrzeit.reason!, yahrzeit.message!, yahrzeit.needs);
  } else {
    const y = yahrzeit.value[yahrzeit.value.length - 1]!;
    ends = some(sd(y.epochDays > last.epochDays ? y : last));
  }
  const hc = ctx.options.parentHaircut;
  let haircut: Reasoned<ShivaDate>;
  if (hc === undefined) {
    haircut = none('needs-custom', 'A parent\'s haircut is allowed after a rebuke, measured as three months (Rema YD 390:4), or only after twelve months in some places: choose `parentHaircut`.', ['parentHaircut']);
  } else {
    const end = addMonths(a, hc === 'twelve-months' ? 12 : 3);
    haircut = end === null
      ? none('date-missing-in-target-month', 'The day that many months later does not exist in that month.')
      : some(sd(at(end, -1)));
  }
  return { ends, haircut };
}

function keptOnFestival(o: ShivaOptions): KeptMourning | null {
  if (o.festivalPrivateMourning === undefined) return null;
  return o.festivalPrivateMourning === 'mechaber' ? 'private-only' : 'none';
}

function secondDayKept(o: ShivaOptions): KeptMourning | null {
  if (o.secondDayYomTov === undefined) return null;
  return o.secondDayYomTov === 'mechaber' ? 'mourning' : 'none';
}

/** The result for a burial that cannot be counted: the reason, and the death-based fields. */
function failure(ctx: Ctx, burial: ShivaDays['burial'], reason: string, message: string, needs?: readonly string[]): ShivaDays {
  const r = <T>(): Reasoned<T> => none<T>(reason, message, needs);
  const y = yahrzeitDates(ctx);
  const tw = twelveEnds({ ...ctx }, y);
  return {
    burial,
    start: r(),
    shiva: { first: r(), last: r(), endedBy: null, days: null, festivalDays: [] },
    shloshim: { first: r(), last: r(), endedBy: null },
    year: { ends: tw.ends, haircutEnds: tw.haircut },
    yahrzeit: { dates: y.value === null ? none(y.reason!, y.message!, y.needs) : some(y.value.map(sd)) },
    rules: ctx.rules,
  };
}

/**
 * The days of mourning for a death, counted from the burial: shiva, shloshim, the twelve months
 * for a parent and the first yahrzeit. Every opinion in the sources is a named option and none is
 * a default; see {@link ShivaOptions}. Throws a RangeError for a date that does not exist and a
 * TypeError for input of the wrong shape; {@link tryShivaDays} gives a reason instead.
 */
export function shivaDays(input: ShivaInput): ShivaDays {
  if (typeof input !== 'object' || input === null || typeof input.burial !== 'object' || input.burial === null) {
    throw new TypeError('shivaDays takes { burial: { year, month, day }, afterNightfall: boolean, … }');
  }
  if (typeof input.afterNightfall !== 'boolean') throw new TypeError('shivaDays takes afterNightfall as a boolean: say whether the grave was closed after nightfall');
  assertCivil(input.burial.year, input.burial.month, input.burial.day);
  const israel = israelFor(input.israel, input.place as never);
  const options = input.options ?? {};
  const d0 = sameFromCivil(input.burial, input.afterNightfall);
  const ctx: Ctx = { israel, options, input, d0, rules: [] };
  use(ctx, 'count');
  use(ctx, 'nightfall');
  const burial = { civil: input.burial, hebrew: d0, weekday: d0.dayOfWeek, afterNightfall: input.afterNightfall, israel };

  const fest0 = festivalId(d0, israel);
  if (d0.isShabbos || fest0?.id === 'yom-kippur') {
    return failure(ctx, burial, 'burial-on-shabbos-or-yom-kippur', 'A Jew does not bury on Shabbos or on Yom Kippur, even through others (Shulchan Aruch OC 526:3): check the date, or whether it was after nightfall.');
  }

  // A burial on the daytime of the eve of a festival: did he mourn before the sunset?
  let block = regelBlock(d0, israel);
  if (block === null && !input.afterNightfall) {
    const next = nextRegelStart(d0);
    if (next !== null && next.date.epochDays === d0.epochDays + 1) {
      if (input.mournedBeforeFestival === undefined) {
        return failure(ctx, burial, 'needs-mourned-before-festival', 'The burial was in the daytime on the eve of a festival: whether the festival ends the mourning depends on whether he mourned, even privately, before the sunset (Shulchan Aruch YD 399:1; Mishna Berura OC 548:26). Give `mournedBeforeFestival`.', ['mournedBeforeFestival']);
      }
      if (!input.mournedBeforeFestival) {
        // He did not mourn (or could not): the law of a burial in the festival (OC 548:7).
        block = regelBlock(next.date, israel);
        if (next.id === 'yom-kippur' || block === null) {
          return failure(ctx, burial, 'burial-before-yom-kippur-without-mourning', 'Buried on the eve of Yom Kippur and not mourning before it: the mourning begins after Yom Kippur; this is not counted here. Ask a rav.');
        }
      }
    }
  }

  // Day one.
  let d1: HebrewDate | null = d0;
  const festivalDays: FestivalDay[] = [];
  let startNeeds: string[] | null = null;
  if (block !== null) {
    use(ctx, 'inRegel');
    const burialInBlock = d0.epochDays >= block.first.epochDays && d0.epochDays <= block.last.epochDays;
    const from = burialInBlock ? d0.epochDays : block.first.epochDays - 1; // a burial the eve before: the block starts after it
    if (block.id === 'rosh-hashana') {
      const opt = options.roshHashanahSecondDay;
      if (opt === undefined) {
        d1 = null;
        startNeeds = ['roshHashanahSecondDay'];
      } else {
        const onSecond = d0.day === 2 && burialInBlock;
        const counts = opt === 'counts' || (opt === 'counts-only-if-buried-on-the-second-day' && onSecond);
        d1 = counts ? block.last : at(block.last, 1);
      }
    } else {
      d1 = israel ? at(block.last, 1) : block.last;
    }
    const upTo = d1 === null ? block.last.epochDays : Math.min(block.last.epochDays, d1.epochDays - (d1.epochDays > block.last.epochDays ? 0 : 1));
    for (let e = Math.max(from, d0.epochDays); e <= upTo; e++) {
      const h = HebrewDate.fromEpochDays(e);
      const f = festivalId(h, israel);
      if (f === null) continue;
      if (d1 !== null && e === d1.epochDays) break;
      festivalDays.push({ ...sd(h), weekday: h.dayOfWeek, festival: f.id, kept: keptOnFestival(options) });
    }
  }
  const afterD0 = d1 === null ? null : d1.epochDays;

  const rules = ctx.rules;
  if (d1 === null) {
    const needs = startNeeds ?? [];
    const r = <T>(): Reasoned<T> => none<T>('needs-custom', 'Whether the second day of Rosh Hashana counts toward the seven is disputed (the Bach and the Mishna Berura, the Taz, the Maharil): choose `roshHashanahSecondDay`.', needs);
    const y = yahrzeitDates(ctx);
    const tw = twelveEnds(ctx, y);
    return {
      burial, start: r(),
      shiva: { first: r(), last: r(), endedBy: null, days: null, festivalDays },
      shloshim: { first: some(sd(d0)), last: r(), endedBy: null },
      year: { ends: tw.ends, haircutEnds: tw.haircut },
      yahrzeit: { dates: y.value === null ? none(y.reason!, y.message!, y.needs) : some(y.value.map(sd)) },
      rules,
    };
  }

  // The festival that ends the mourning, if one does.
  const start: HebrewDate = d1;
  void afterD0;
  const window = d0.epochDays + 29;
  let shivaLast: HebrewDate = at(start, 6);
  let shloshimLast: HebrewDate = at(d0, 29);
  let shivaEnded: 'days' | 'festival' = 'days';
  let shloshimEnded: 'days' | 'festival' = 'days';
  let shloshimNeeds: string[] | null = null;
  const F = nextRegelStart(start);
  if (F !== null && F.date.epochDays <= window) {
    use(ctx, 'regel');
    const elapsed = F.date.epochDays - start.epochDays;
    if (elapsed >= 7) {
      shloshimLast = at(F.date, -1);
      shloshimEnded = 'festival';
    } else {
      shivaLast = at(F.date, -1);
      shivaEnded = 'festival';
      shloshimEnded = 'festival';
      const yk = make(F.date.year, T, 10);
      const rhyk = options.roshHashanaYomKippur;
      switch (F.id) {
        case 'rosh-hashana':
        case 'yom-kippur':
          if (rhyk === undefined) {
            shloshimNeeds = ['roshHashanaYomKippur'];
          } else if (rhyk === 'mechaber') {
            shloshimLast = F.id === 'rosh-hashana' ? at(yk, -1) : at(make(F.date.year, T, 15), -1);
          } else {
            shloshimLast = at(yk, 23);
          }
          break;
        case 'sukkos':
          shloshimLast = at(F.date, 16);
          break;
        case 'pesach':
          shloshimLast = at(F.date, 22);
          break;
        default:
          shloshimLast = at(F.date, 16);
      }
    }
  }

  // The seven days.
  const days: MourningDay[] = [];
  for (let n = 1; n <= 7; n++) {
    const h = at(start, n - 1);
    if (h.epochDays > shivaLast.epochDays) break;
    const purim = h.month === (isLeapYear(h.year) ? Month.ADAR_II : Month.ADAR) && (h.day === 14 || h.day === 15);
    const shabbos = h.isShabbos;
    const f = festivalId(h, israel);
    let kept: KeptMourning | null = shabbos || purim ? 'private-only' : 'mourning';
    if (f !== null) {
      // Only the last second day of a festival, counted as day one (outside Israel).
      kept = d0.epochDays === h.epochDays ? secondDayKept(options) : 'none';
    }
    days.push({ ...sd(h), number: n, weekday: h.dayOfWeek, shabbos, purim, kept });
  }
  if (days.some((d) => d.shabbos)) use(ctx, 'shabbos');
  if (days.some((d) => d.purim)) use(ctx, 'purim');

  const y = yahrzeitDates(ctx);
  const tw = twelveEnds(ctx, y);
  return {
    burial,
    start: some(sd(start)),
    shiva: { first: some(sd(start)), last: some(sd(shivaLast)), endedBy: shivaEnded, days, festivalDays },
    shloshim: {
      first: some(sd(d0)),
      last: shloshimNeeds === null ? some(sd(shloshimLast)) : none('needs-custom', 'What Rosh Hashana and Yom Kippur do to the thirty is disputed (the Mechaber, the Rambam): choose `roshHashanaYomKippur`.', shloshimNeeds),
      endedBy: shloshimNeeds === null ? shloshimEnded : null,
    },
    year: { ends: tw.ends, haircutEnds: tw.haircut },
    yahrzeit: { dates: y.value === null ? none(y.reason!, y.message!, y.needs) : some(y.value.map(sd)) },
    rules: ctx.rules,
  };
}

/** What {@link tryShivaDays} gives. */
export type ShivaResult =
  | { readonly ok: true; readonly days: ShivaDays }
  | { readonly ok: false; readonly reason: 'invalid-date' | 'year-out-of-range'; readonly message: string };

/**
 * {@link shivaDays} that gives a reason where it would throw for a date that does not exist or a
 * year Luach does not support. Input that is not shaped like the input at all still throws.
 */
export function tryShivaDays(input: ShivaInput): ShivaResult {
  if (typeof input !== 'object' || input === null || typeof input.burial !== 'object' || input.burial === null || typeof input.afterNightfall !== 'boolean') {
    return { ok: true, days: shivaDays(input) }; // throws the TypeError
  }
  try {
    return { ok: true, days: shivaDays(input) };
  } catch (e) {
    if (e instanceof RangeError) {
      const m = (e as Error).message;
      return { ok: false, reason: /year/i.test(m) && !/month|day/i.test(m.replace(/year/gi, '')) ? 'year-out-of-range' : 'invalid-date', message: m };
    }
    throw e;
  }
}
