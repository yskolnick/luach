/**
 * What is read from the Torah on a day, and how many Sifrei Torah are taken out.
 *
 * Every reading names its source and its custom; where a custom is not chosen or its source
 * has not been read, the field is `null` or listed in `unresolved` with the reason, and nothing
 * is made up. Luach rules on nothing: the defaults are the library's own (Ashkenaz, outside
 * Israel, an unwalled city) and each is an option.
 *
 * Aliyos by kind of day (Mishnah Megillah 4:1-2; Rambam, Hilchos Tefilla 12:16; SA OC 282):
 * Shabbos 7; Yom Kippur 6; Yom Tov 5; Rosh Chodesh and Chol Hamoed 4; Shabbos Mincha, Monday,
 * Thursday, Chanukah, Purim and fast days 3. The maftir is one more reader, who reads in the last
 * scroll (SA OC 282:4).
 *
 * @packageDocumentation
 */

import { HebrewDate } from '../calendar/hebrew-date.js';
import { Month } from '../calendar/months.js';
import { hebrewDateArg } from '../calendar/date-input.js';
import { festivalOn, holidaysOnUnchecked, roshChodeshOn } from '../holidays/holidays.js';
import type { HolidayEvent } from '../holidays/types.js';
import { ALIYOS } from '../learning/chumash-data.js';
import { PARSHIYOS, parshaFor, type ShabbosReading } from '../parsha/parsha.js';
import { fastMinchaHaftara, haftaraFor, type Haftara, type HaftaraMinhag, type HaftaraOptions } from '../parsha/haftara.js';
import { checkOptions } from '../util/options.js';
import { BOOKS, PESACH_CHOL_HAMOED, PRINCE_FIRST_VERSE, PRINCE_VERSES, SECTIONS, SUKKOS_SACRIFICES, range, span, type Book, type Section, type Verse, type VerseRange } from './data.js';

export type { Book, Verse, VerseRange } from './data.js';

/** Where in the service a reading is, as it matters to the gabbai. */
export type ReadingPlace =
  | 'main' // the first scroll: the parsha, the day's reading
  | 'rosh-chodesh' // Rosh Chodesh read from its own scroll
  | 'chanukah' // the princes of Chanukah from their own scroll (Rosh Chodesh Chanukah)
  | 'maftir' // the reading of the last scroll, read by the maftir
  | 'torah-end' // Simchas Torah: Vezos Haberacha
  | 'torah-start' // Simchas Torah: Bereshis
  | 'second-scroll'; // the fourth aliyah of Chol Hamoed, from the second scroll

/** One reading from one scroll. */
export interface TorahReading {
  /** 1 for the first scroll taken out, 2 for the second, 3 for the third. */
  readonly scroll: number;
  readonly place: ReadingPlace;
  readonly book: Book;
  /** Where the reading starts and ends; when `parts` is given, the span they cover. */
  readonly start: Verse;
  readonly end: Verse;
  /** How many aliyos are read from it (absent when it is the maftir's alone). */
  readonly aliyos?: number;
  /** The aliyos in order, one range each, where the division is given by the sources read. */
  readonly parts?: readonly VerseRange[];
  /** The named source. */
  readonly source: string;
  /** What the sources say beyond the range, or the custom it follows. */
  readonly note?: string;
}

/** A custom left open, or a fact the sources read do not give: the field is empty and this says why. */
export interface Unresolved {
  readonly field: string;
  readonly reason: string;
}

/** The number of aliyos of the day. */
export interface AliyosInfo {
  /** The least number of aliyos called to the Torah, not counting the maftir. */
  readonly required: number;
  /**
   * Whether more may be added: `'allowed'`, `'not-customary'` (permitted by some, not the practice by the
   * custom chosen in `addedAliyos`), `'not-allowed'` (Mishnah Megillah 4:1-2: no fewer, no more), or `null`
   * where the sources read do not say.
   */
  readonly added: 'allowed' | 'not-customary' | 'not-allowed' | null;
  /** Whether a maftir reads after the aliyos. */
  readonly maftir: boolean;
  readonly note?: string;
}

/** The customs chosen, as used. */
export interface TorahReadingOptions {
  /** Israel (one day of Yom Tov, no Yom Tov Sheni). Default `false`. */
  israel?: boolean;
  /** A place that keeps Purim on 15 Adar (Megillah 1:1). Default `false`. */
  walledCity?: boolean;
  /** The custom: it drives the haftara and the defaults below. Default `'ashkenaz'`. */
  minhag?: HaftaraMinhag;
  /** `'shacharis'` (the default) or `'mincha'`. */
  service?: 'shacharis' | 'mincha';
  /**
   * Adding aliyos to the required number on Yom Tov (SA OC 282:1, Rema; MB 282:6-8). `'ashkenaz'`: the
   * Rema, not the practice except on Simchas Torah; `'sephardi'`: permitted. Default by minhag.
   */
  addedAliyos?: 'ashkenaz' | 'sephardi';
  /**
   * Where Chanukah day 1 begins (SA OC 684:1). `'kalos'`: "Vayehi beyom kalos" (Num 7:1), the Rema's
   * practice; `'birkasKohanim'`: Num 6:22, the Shulchan Aruch's text (MB 684 calls reading Birkas Kohanim
   * first a mistaken custom). Default `'kalos'` for Ashkenaz and Chabad, `'birkasKohanim'` for Sephardi and Teimani.
   */
  chanukahStart?: 'kalos' | 'birkasKohanim';
  /**
   * The Israelite on Chanukah (SA OC 684:1). `'rema'`: reads the next day's prince; `'shulchanAruch'`: repeats the
   * day's. Default `'rema'` for Ashkenaz and Chabad, `'shulchanAruch'` for Sephardi and Teimani.
   */
  chanukahDivision?: 'rema' | 'shulchanAruch';
  /**
   * Chol Hamoed Sukkos outside Israel (SA OC 663:1). `'rema'`: the first two read the doubtful day, the third
   * tomorrow's, the fourth the doubtful day again; `'shulchanAruch'`: the text of the Mechaber. In Israel the only
   * value is `'israel'` (the day's sacrifice alone), and outside it `'israel'` is refused. Default `'rema'` for
   * Ashkenaz and Chabad, `'shulchanAruch'` for Sephardi and Teimani.
   */
  cholHamoedArrangement?: 'shulchanAruch' | 'rema' | 'israel';
  /** Vayavo Amalek has nine verses; whether the last is read twice (SA OC 693:4). Default `false`, "it is not the custom to repeat". */
  purimRepeatLastVerse?: boolean;
  /** The haftara options of {@link HaftaraOptions}, passed to the haftara. */
  shabbosHagadol?: HaftaraOptions['shabbosHagadol'];
  shuvaAddition?: HaftaraOptions['shuvaAddition'];
  roshChodeshAv?: HaftaraOptions['roshChodeshAv'];
  roshChodeshElul?: HaftaraOptions['roshChodeshElul'];
}

/** The reading of a day. */
export interface TorahReadingDay {
  readonly date: HebrewDate;
  readonly service: 'shacharis' | 'mincha';
  readonly israel: boolean;
  readonly minhag: HaftaraMinhag;
  /** The occasions that decide the reading, in order of precedence (event ids, `shabbos` and `monday-thursday`). */
  readonly occasions: readonly string[];
  /** The number of Sifrei Torah taken out. */
  readonly scrolls: number;
  readonly readings: readonly TorahReading[];
  readonly aliyos: AliyosInfo;
  /** The maftir's reading, or null when the sources read do not say what it is. */
  readonly maftir: TorahReading | null;
  /** The haftara (from the haftara code, never worked out again here), or null. */
  readonly haftara: Haftara | null;
  /** The customs as used. */
  readonly options: Readonly<Required<Pick<TorahReadingOptions, 'israel' | 'walledCity' | 'minhag' | 'addedAliyos' | 'chanukahStart' | 'chanukahDivision' | 'cholHamoedArrangement' | 'purimRepeatLastVerse'>>>;
  /** What is not given, each with its reason. */
  readonly unresolved: readonly Unresolved[];
  /** Short statements of the sources on this day. */
  readonly notes: readonly string[];
}

const OPTION_KEYS = ['israel', 'walledCity', 'minhag', 'service', 'addedAliyos', 'chanukahStart', 'chanukahDivision', 'cholHamoedArrangement', 'purimRepeatLastVerse', 'shabbosHagadol', 'shuvaAddition', 'roshChodeshAv', 'roshChodeshElul'];
const OPTION_ENUMS = {
  minhag: ['ashkenaz', 'sephardi', 'chabad', 'teimani'],
  service: ['shacharis', 'mincha'],
  addedAliyos: ['ashkenaz', 'sephardi'],
  chanukahStart: ['kalos', 'birkasKohanim'],
  chanukahDivision: ['rema', 'shulchanAruch'],
  cholHamoedArrangement: ['shulchanAruch', 'rema', 'israel'],
  shabbosHagadol: ['always', 'erevPesachOnly', 'exceptErevPesach', 'never'],
  shuvaAddition: ['dagulMervava', 'micah', 'joel', 'both'],
  roshChodeshAv: ['affliction', 'roshChodesh'],
  roshChodeshElul: ['roshChodesh', 'consolation'],
} as const;

type Resolved = TorahReadingDay['options'] & { readonly service: 'shacharis' | 'mincha' };

function resolve(o: TorahReadingOptions): Resolved {
  checkOptions('torahReadingOn', o, OPTION_KEYS, OPTION_ENUMS);
  for (const k of ['walledCity', 'purimRepeatLastVerse'] as const) {
    if (o[k] !== undefined && typeof o[k] !== 'boolean') throw new TypeError(`${k} must be a boolean, not ${JSON.stringify(o[k])}`);
  }
  const israel = o.israel ?? false;
  const minhag = o.minhag ?? 'ashkenaz';
  const rema = minhag === 'ashkenaz' || minhag === 'chabad';
  const arrangement = o.cholHamoedArrangement ?? (israel ? 'israel' : rema ? 'rema' : 'shulchanAruch');
  if (israel && arrangement !== 'israel') throw new RangeError('cholHamoedArrangement must be "israel" in Israel');
  if (!israel && arrangement === 'israel') throw new RangeError('cholHamoedArrangement "israel" is only for israel: true');
  return {
    israel,
    walledCity: o.walledCity ?? false,
    minhag,
    service: o.service ?? 'shacharis',
    // As built: Chabad follows the Rema where no Chabad source was read.
    addedAliyos: o.addedAliyos ?? (rema ? 'ashkenaz' : 'sephardi'),
    chanukahStart: o.chanukahStart ?? (rema ? 'kalos' : 'birkasKohanim'),
    chanukahDivision: o.chanukahDivision ?? (rema ? 'rema' : 'shulchanAruch'),
    cholHamoedArrangement: arrangement,
    purimRepeatLastVerse: o.purimRepeatLastVerse ?? false,
  };
}

// ---------- ranges ----------

const toReading = (
  scroll: number, place: ReadingPlace, s: Section, source: string,
  extra: { aliyos?: number; parts?: readonly string[]; note?: string } = {},
): TorahReading => {
  const r = range(s[1]);
  const parts = extra.parts?.map(range);
  return {
    scroll, place, book: BOOKS[s[0]]!, start: parts ? parts[0]!.start : r.start, end: parts ? parts[parts.length - 1]!.end : r.end,
    ...(extra.aliyos !== undefined ? { aliyos: extra.aliyos } : {}),
    ...(parts ? { parts } : {}),
    source,
    ...(extra.note ? { note: extra.note } : {}),
  };
};

/** A reading in a given book from a range of the form "c:v-c:v". */
const inBook = (book: number, r: string): Section => [book, r];

/** The seven aliyos of a parsha, as range strings. */
const aliyosOf = (id: string): { book: number; parts: string[] } => {
  const e = ALIYOS[PARSHIYOS.indexOf(id as never)]!;
  return { book: e[0], parts: e[1].split(',') };
};

const fmt = (v: VerseRange): string => `${v.start.chapter}:${v.start.verse}-${v.end.chapter}:${v.end.verse}`;

/** The sacrifices of Sukkos days a to b (1 to 8) as one range string. */
const sukkosDays = (a: number, b: number): string => fmt(span(range(SUKKOS_SACRIFICES[a - 1]!), range(SUKKOS_SACRIFICES[b - 1]!)));

/** The prince of Chanukah day n (1 to 7: six verses; day 8: from the eighth prince to the end of the order and Num 8:4). */
const prince = (n: number): string => {
  const a = PRINCE_FIRST_VERSE + PRINCE_VERSES * (n - 1);
  return n === 8 ? `7:${a}-8:4` : `7:${a}-${a + PRINCE_VERSES - 1}`;
};

const NUM = 3;

// ---------- the day ----------

interface Ctx {
  readonly date: HebrewDate;
  readonly o: Resolved;
  readonly events: readonly HolidayEvent[];
  readonly occasions: string[];
  readonly unresolved: Unresolved[];
  readonly notes: string[];
}

const aliyos = (required: number, added: AliyosInfo['added'], maftir: boolean, note?: string): AliyosInfo => ({ required, added, maftir, ...(note ? { note } : {}) });

/** Whether more aliyos may be added on a Yom Tov (SA OC 282:1 and Rema; MB 282:5-8). */
function yomTovAdded(c: Ctx, simchasTorah = false): { added: AliyosInfo['added']; note: string } {
  const shabbos = c.date.isShabbos;
  if (c.o.addedAliyos === 'sephardi') return { added: 'allowed', note: 'SA OC 282:1: on Yom Tov one may add; no fewer than five (Mishnah Megillah 4:2)' };
  if (simchasTorah || shabbos) return { added: 'allowed', note: simchasTorah ? 'Rema OC 282:1 and 669:1: on Simchas Torah many are called' : 'MB 282:6: on Yom Tov that is Shabbos all agree that one may add' };
  return { added: 'not-customary', note: 'Rema OC 282:1: on Yom Tov it is permitted to add, but the practice in these countries is not to, except on Simchas Torah' };
}

const haftaraOptions = (o: TorahReadingOptions, resolved: Resolved): HaftaraOptions => ({
  israel: resolved.israel,
  minhag: resolved.minhag,
  ...(o.shabbosHagadol ? { shabbosHagadol: o.shabbosHagadol } : {}),
  ...(o.shuvaAddition ? { shuvaAddition: o.shuvaAddition } : {}),
  ...(o.roshChodeshAv ? { roshChodeshAv: o.roshChodeshAv } : {}),
  ...(o.roshChodeshElul ? { roshChodeshElul: o.roshChodeshElul } : {}),
});

/** The beginning of the parsha of the Shabbos on or after `from`, for Monday, Thursday and Shabbos Mincha (SA OC 135:2; Rambam, Tefilla 13:3): its first aliyah. */
function nextParshaReading(c: Ctx, from: HebrewDate): TorahReading | null {
  const next: ShabbosReading | null = parshaFor(from, { israel: c.o.israel });
  const id = next?.parsha?.[0];
  if (!id) {
    c.unresolved.push({
      field: 'readings',
      reason: next ? 'the coming Shabbos is Yom Tov or Chol Hamoed and has no parsha of its own; the sources read do not say what is read before it' : 'the coming Shabbos is outside the supported years',
    });
    return null;
  }
  const a = aliyosOf(id);
  return toReading(1, 'main', inBook(a.book, a.parts[0]!), 'SA OC 135:2; Rambam, Hilchos Tefilla 13:3', {
    aliyos: 3,
    note: `from the start of ${id}, the coming parsha, ten verses or more (Rambam 13:3; SA OC 135:2, 137:1); the range is the parsha's first aliyah, the usual length, which these texts do not state`,
  });
}

/** The parsha of a Shabbos as readings: one scroll, 7 aliyos (6 when Rosh Chodesh is read as the seventh). */
function parshaScroll(c: Ctx, shabbos: ShabbosReading, count: 7 | 6): TorahReading | null {
  const ids = shabbos.parsha;
  if (!ids) return null;
  const first = aliyosOf(ids[0]!);
  const last = aliyosOf(ids[ids.length - 1]!);
  const full = span(range(first.parts[0]!), range(last.parts[6]!));
  const joined = ids.length > 1;
  const base = { scroll: 1, place: 'main' as const, book: BOOKS[first.book]!, start: full.start, end: full.end, aliyos: count, source: 'the Torah text; SA OC 282:4' };
  if (!joined && count === 7) return { ...base, parts: first.parts.map(range), note: ids[0]! };
  if (joined) c.notes.push(`joined parshiyos (${ids.join('-')}): one scroll, seven aliyos across both`);
  if (joined) c.unresolved.push({ field: 'parts', reason: 'how the seven aliyos are divided between joined parshiyos is the custom of the place and is not given in the sources read' });
  if (count === 6) c.unresolved.push({ field: 'parts', reason: 'SA OC 684:3 reads six aliyos in the parsha when Rosh Chodesh is read as the seventh; how the seven are made six is not given in the sources read' });
  return { ...base, note: joined ? `${ids.join('-')}: joined` : `${ids[0]!}: six aliyos` };
}

/** The maftir of an ordinary Shabbos: it repeats what the seventh read (SA OC 282:4). */
function repeatMaftir(c: Ctx, shabbos: ShabbosReading): TorahReading | null {
  const ids = shabbos.parsha;
  if (!ids) return null;
  if (ids.length > 1) {
    c.unresolved.push({ field: 'maftir', reason: 'the maftir repeats what the seventh aliyah read (SA OC 282:4); for joined parshiyos the seventh aliyah is not given in the sources read' });
    return null;
  }
  const a = aliyosOf(ids[0]!);
  return toReading(1, 'maftir', inBook(a.book, a.parts[6]!), 'SA OC 282:4', { note: 'repeats what the seventh read' });
}

function chanukahDay(c: Ctx): number | null {
  return c.events.find((e) => e.id === 'chanukah')?.day ?? null;
}

/** The Chanukah reading of a weekday: three aliyos from Numbers 7 (SA OC 684:1 and the Rema). */
function chanukahReading(c: Ctx, n: number): TorahReading {
  const o = c.o;
  const src = 'SA OC 684:1 and the Rema; MB 684:3-6';
  const p = (k: number) => prince(k);
  const sub = (k: number): [string, string] => {
    const a = PRINCE_FIRST_VERSE + PRINCE_VERSES * (k - 1);
    return [`7:${a}-${a + 2}`, `7:${a + 3}-${a + 5}`];
  };
  if (n === 8) {
    return toReading(1, 'main', inBook(NUM, p(8)), src, {
      aliyos: 3,
      note: 'from the eighth prince, to the end of the order and the first section of Behaaloscha, ending "ken asah es hamenorah" (SA OC 684:1 and the Rema); MB 684:4: the kohen and the Levi read the eighth day and the Israelite finishes',
    });
  }
  if (n === 1) {
    const start = o.chanukahStart === 'kalos' ? '7:1' : '6:22';
    const day1 = '7:12-17';
    return toReading(1, 'main', inBook(NUM, `${start}-${day1.split('-')[1]!}`), src, {
      aliyos: 3,
      ...(o.chanukahStart === 'kalos' ? { parts: ['7:1-11', day1, day1] } : {}),
      note: o.chanukahStart === 'kalos'
        ? 'begins "Vayehi beyom kalos" (the Rema: "so we practice"); the kohen reads to "bayom harishon", the Levi and the Israelite the day (Rema, 684:1)'
        : 'begins with Birkas Kohanim, the text of the Shulchan Aruch; MB 684:3 says to read the order of the day and calls reading Birkas Kohanim first a mistaken custom',
    });
  }
  const [k1, k2] = sub(n);
  const third = o.chanukahDivision === 'rema' ? p(n + 1) : p(n);
  return toReading(1, 'main', inBook(NUM, `${k1.split('-')[0]!}-${third.split('-')[1]!}`), src, {
    aliyos: 3,
    parts: [k1, k2, third],
    note: o.chanukahDivision === 'rema'
      ? 'the kohen and the Levi read the day\'s prince, the Israelite the next day\'s (Rema, "so we practice")'
      : 'the kohen and the Levi read the day\'s prince, the Israelite repeats it (SA OC 684:1)',
  });
}

/** The maftir reading of a Shabbos that is Chanukah, or the fourth aliyah on Rosh Chodesh: the one prince of the day (MB 684:6). */
const princeMaftir = (scroll: number, n: number, place: ReadingPlace): TorahReading => toReading(scroll, place, inBook(NUM, prince(n)), 'SA OC 684:2-3; MB 684:6', {
  note: n === 8 ? 'day 8: the order is finished to Numbers 8:4 (SA OC 684:1)' : 'one prince only, that of the day (MB 684:6)',
});

const rcFour = ['28:1-3', '28:3-5', '28:6-10', '28:11-15'];

function weekdayRc(c: Ctx): { scrolls: number; readings: TorahReading[]; aliyos: AliyosInfo } {
  const n = chanukahDay(c);
  if (n === null) {
    return {
      scrolls: 1,
      readings: [toReading(1, 'main', SECTIONS.roshChodesh, 'SA OC 423:1-2', { aliyos: 4, parts: rcFour, note: 'kohen 28:1-3, Levi 28:3-5, Israelite 28:6-10, fourth 28:11-15' })],
      aliyos: aliyos(4, 'not-allowed', false, 'Mishnah Megillah 4:2: no fewer, no more'),
    };
  }
  c.notes.push('SA OC 684:3: Rosh Chodesh on a weekday of Chanukah: two scrolls; three read Rosh Chodesh and the fourth reads Chanukah');
  return {
    scrolls: 2,
    readings: [
      toReading(1, 'rosh-chodesh', inBook(NUM, '28:1-10'), 'SA OC 684:3', { aliyos: 3, parts: rcFour.slice(0, 3) }),
      princeMaftir(2, n, 'chanukah'),
    ],
    aliyos: aliyos(4, 'not-allowed', false, 'three in Rosh Chodesh and one in Chanukah (SA OC 684:3)'),
  };
}

function build(
  c: Ctx, scrolls: number, readings: (TorahReading | null)[], info: AliyosInfo, maftir: TorahReading | null, haftara: Haftara | null,
): TorahReadingDay {
  const list = readings.filter((r): r is TorahReading => r !== null);
  return {
    date: c.date,
    service: c.o.service,
    israel: c.o.israel,
    minhag: c.o.minhag,
    occasions: c.occasions,
    scrolls,
    readings: list,
    aliyos: info,
    maftir,
    haftara,
    options: {
      israel: c.o.israel, walledCity: c.o.walledCity, minhag: c.o.minhag, addedAliyos: c.o.addedAliyos, chanukahStart: c.o.chanukahStart,
      chanukahDivision: c.o.chanukahDivision, cholHamoedArrangement: c.o.cholHamoedArrangement, purimRepeatLastVerse: c.o.purimRepeatLastVerse,
    },
    unresolved: c.unresolved,
    notes: c.notes.filter(Boolean),
  };
}

// ---------- Yom Tov and Chol Hamoed ----------

function yomTov(c: Ctx, fest: string, hf: HaftaraOptions): TorahReadingDay {
  const d = c.date;
  const shabbos = d.isShabbos;
  const n7 = shabbos ? 7 : 5;
  const hav = haftaraFor(d, hf);
  c.occasions.push(fest);
  if (shabbos) c.occasions.push('shabbos');

  const yt = (main: TorahReading, maftir: TorahReading, req = n7, added = yomTovAdded(c)): TorahReadingDay => {
    c.notes.push(added.note);
    return build(c, 2, [main, maftir], aliyos(req, added.added, true, 'no fewer than five on Yom Tov (Mishnah Megillah 4:2)'), maftir, hav);
  };

  switch (fest) {
    case 'rosh-hashana': {
      const main = d.day === 1 ? SECTIONS.rhDay1 : SECTIONS.rhDay2;
      return yt(
        toReading(1, 'main', main, d.day === 1 ? 'SA OC 584:2' : 'Megillah 31a (Gemara)', { aliyos: n7 }),
        toReading(2, 'maftir', SECTIONS.rhMaftir, 'SA OC 584:2'),
      );
    }
    case 'yom-kippur': {
      const req = shabbos ? 7 : 6;
      const maftir = toReading(2, 'maftir', SECTIONS.ykMaftir, 'SA OC 621:1');
      c.notes.push(shabbos ? 'MB 282:7: on Yom Kippur that is Shabbos it is better not to add' : '');
      if (!shabbos) c.unresolved.push({ field: 'aliyos.added', reason: 'whether aliyos may be added on a weekday Yom Kippur is not given in the sources read for this library' });
      return build(c, 2, [toReading(1, 'main', SECTIONS.ykShacharis, 'SA OC 621:1', { aliyos: req }), maftir], aliyos(req, shabbos ? 'not-customary' : null, true, 'Mishnah Megillah 4:2: six on Yom Kippur, seven on Shabbos'), maftir, hav);
    }
    case 'sukkos': {
      return yt(
        toReading(1, 'main', SECTIONS.yomTovFirst, 'SA OC 659:1', { aliyos: n7 }),
        toReading(2, 'maftir', SECTIONS.sukkosMaftir, 'SA OC 659:1'),
      );
    }
    case 'pesach': {
      if (d.day === 15) return yt(toReading(1, 'main', SECTIONS.pesachDay1, 'SA OC 488, 490:1; the Torah text', { aliyos: n7 }), toReading(2, 'maftir', SECTIONS.pesachMaftirFirst, 'SA OC 490:1'));
      if (d.day === 16) return yt(toReading(1, 'main', SECTIONS.yomTovFirst, 'SA OC 490:1', { aliyos: n7 }), toReading(2, 'maftir', SECTIONS.pesachMaftirFirst, 'SA OC 490:1'));
      if (d.day === 21) return yt(toReading(1, 'main', SECTIONS.pesachDay7, 'Megillah 31a; SA OC 490:5', { aliyos: n7 }), toReading(2, 'maftir', SECTIONS.pesachMaftirLast, 'SA OC 490:6'));
      return yt(toReading(1, 'main', SECTIONS.kolHabechor, 'Megillah 31a; SA OC 490:5 (the mnemonic "bechora")', { aliyos: n7 }), toReading(2, 'maftir', SECTIONS.pesachMaftirLast, 'SA OC 490:6'));
    }
    case 'shavuos': {
      const main: Section = d.day === 6 ? SECTIONS.shavuosDay1 : SECTIONS.kolHabechor;
      return yt(toReading(1, 'main', main, d.day === 6 ? 'SA OC 494:1' : 'SA OC 494:2', { aliyos: n7 }), toReading(2, 'maftir', SECTIONS.shavuosMaftir, 'SA OC 494:1'));
    }
    case 'shemini-atzeres': {
      const main = shabbos ? SECTIONS.sheminiAtzeresShabbos : SECTIONS.kolHabechor;
      return yt(toReading(1, 'main', main, 'SA OC 668:2', { aliyos: n7, note: shabbos ? 'on Shabbos seven, beginning "Aser te\'aser"' : 'five, from "Kol habechor"' }), toReading(2, 'maftir', SECTIONS.sheminiAtzeresMaftir, 'SA OC 668:2'));
    }
    case 'shemini-atzeres-simchas-torah':
    case 'simchas-torah': {
      const src = fest === 'simchas-torah' ? 'SA OC 669:1' : 'SA OC 668:2';
      const maftir = toReading(3, 'maftir', SECTIONS.sheminiAtzeresMaftir, src);
      const added = yomTovAdded(c, true);
      c.notes.push(added.note);
      c.notes.push('the number of aliyos and who is called (Chasan Torah, Chasan Bereshis, Kol hane\'arim) are each place\'s custom (Rema OC 669:1)');
      return build(
        c, 3,
        [toReading(1, 'torah-end', SECTIONS.vezosHaberacha, src, { note: 'to the end of the Torah' }), toReading(2, 'torah-start', SECTIONS.bereshis, src, { note: 'from Bereshis' }), maftir],
        aliyos(n7, added.added, true, 'no fewer than five (Mishnah Megillah 4:2); many are added (Rema OC 669:1)'), maftir, hav,
      );
    }
    default:
      return holChamoed(c, fest, hav);
  }
}

/** Chol Hamoed Pesach and Sukkos, and Hoshana Rabba. */
function holChamoed(c: Ctx, fest: string, hav: Haftara | null): TorahReadingDay {
  const d = c.date;
  const shabbos = d.isShabbos;
  const israel = c.o.israel;

  if (fest === 'pesach-chol-hamoed') {
    const second = toReading(2, shabbos ? 'maftir' : 'second-scroll', SECTIONS.pesachMaftirLast, 'SA OC 490:6', shabbos ? {} : { note: 'the fourth aliyah, "vehikravtem"' });
    if (shabbos) {
      return build(c, 2, [toReading(1, 'main', SECTIONS.reehAtah, 'SA OC 490:9; Megillah 31a', { aliyos: 7, note: '"Re\'eh atah omer"' }), second], aliyos(7, 'allowed', true), second, hav);
    }
    const pesachStart = new HebrewDate(d.year, Month.NISAN, 15).dayOfWeek;
    const day = d.day - 14; // day of Pesach, 2 to 6
    if (israel) {
      c.unresolved.push({ field: 'readings', reason: 'in Israel Chol Hamoed Pesach has five days, and the order of its readings is not in the sources read (SA OC 490:5 gives the order for the eight days outside Israel)' });
      c.notes.push('SA OC 490:6: the fourth aliyah of Chol Hamoed is read from a second scroll, Numbers 28:19-25');
      return build(c, 2, [second], aliyos(4, 'not-allowed', false), null, null);
    }
    // Pesach on Thursday: Shabbos (day 3) reads "Re'eh atah omer", which is Pesol; Sunday to Tuesday read Kadesh, Bechesef, Bamidbar (SA OC 490:5).
    const key = pesachStart === 4
      ? (['kadesh', 'bechesef', 'bamidbar'] as const)[day - 4]
      : (['kadesh', 'bechesef', 'pesol', 'bamidbar'] as const)[day - 3];
    const sec = PESACH_CHOL_HAMOED[key!];
    c.notes.push(pesachStart === 4 ? 'SA OC 490:5: Pesach on Thursday: Shabbos reads "Re\'eh atah omer"; Sunday to Tuesday read Kadesh, Bechesef and Bamidbar' : 'SA OC 490:5; MB 490:8: the days follow the mnemonic "mashach tora kadesh bechesef pesol bamidbar shelach bechora"');
    return build(c, 2, [toReading(1, 'main', sec, 'SA OC 490:5; MB 490:8', { aliyos: 3 }), second], aliyos(4, 'not-allowed', false, 'three from the first scroll and the fourth from the second (SA OC 490:6)'), null, null);
  }

  // Sukkos Chol Hamoed and Hoshana Rabba.
  const hoshana = fest === 'hoshana-rabba';
  const arr = c.o.cholHamoedArrangement;
  const src = 'SA OC 663:1 and the Rema; MB 663';
  let parts: string[] | null = null;
  let note = '';
  let maftirRange: string;

  if (israel) {
    const s = d.day - 14; // the day of Sukkos
    const day = SUKKOS_SACRIFICES[s - 1]!;
    parts = [day, day, day, day];
    maftirRange = day;
    note = 'in Israel, where there is no doubt about the day, only the sacrifice of the day is read, four times (SA OC 663:1, Rema)';
  } else if (hoshana) {
    if (arr === 'rema') {
      parts = [SUKKOS_SACRIFICES[4]!, SUKKOS_SACRIFICES[5]!, SUKKOS_SACRIFICES[6]!, sukkosDays(6, 7)];
      note = 'the kohen the fifth day, the Levi the sixth, the Israelite the seventh, the fourth the sixth and seventh (Rema, "so we practice"; MB 663)';
    } else {
      c.unresolved.push({ field: 'readings', reason: 'Hoshana Rabba is not named in the text of the Shulchan Aruch (663:1); the arrangement for the seventh day is the Rema\'s' });
    }
    maftirRange = '';
  } else {
    const k = d.day - 16; // 1 to 4: the day of Chol Hamoed outside Israel
    const pair = sukkosDays(k + 1, k + 2);
    if (arr === 'rema') {
      parts = [pair, pair, SUKKOS_SACRIFICES[k + 2]!, pair];
      note = 'the first two read the doubtful day (two days\' sacrifices), the third tomorrow\'s, the fourth the doubtful day again (Rema, "so we practice")';
    } else {
      parts = [SUKKOS_SACRIFICES[k]!, SUKKOS_SACRIFICES[k + 1]!, SUKKOS_SACRIFICES[k + 1]!, pair];
      note = 'as the Mechaber: the kohen the second day\'s sacrifice, the Levi the third, the Israelite repeats it, the fourth the doubtful day (SA OC 663:1, read in the Hebrew)';
    }
    maftirRange = pair;
  }

  if (shabbos) {
    // Shabbos Chol Hamoed Sukkos: two scrolls (SA OC 663:3); the maftir reads the sacrifices of the doubtful day.
    const maftir = toReading(2, 'maftir', inBook(NUM, maftirRange), 'SA OC 663:3', { note: israel ? 'the day\'s sacrifice (the Rema\'s rule for Israel, 663:1)' : 'the sacrifices of the doubtful day (SA OC 663:3)' });
    return build(c, 2, [toReading(1, 'main', SECTIONS.reehAtah, 'SA OC 663:3', { aliyos: 7, note: '"Re\'eh atah omer"' }), maftir], aliyos(7, 'allowed', true), maftir, hav);
  }
  if (!parts) return build(c, 1, [], aliyos(4, 'not-allowed', false), null, null);
  c.notes.push(note);
  return build(
    c, 1, [toReading(1, 'main', inBook(NUM, parts[0]!), src, { aliyos: 4, parts })],
    aliyos(4, 'not-allowed', false, 'Mishnah Megillah 4:2; Rambam, Tefilla 12:16'), null, null,
  );
}

// ---------- the Shabbos ----------

function shabbosShacharis(c: Ctx, hf: HaftaraOptions): TorahReadingDay | null {
  const d = c.date;
  const israel = c.o.israel;
  const ev = c.events;
  const has = (id: string) => ev.some((e) => e.id === id);
  c.occasions.push('shabbos');
  const reading = parshaFor(d, { israel });
  if (!reading?.parsha) return null;
  const rc = roshChodeshOn(d) !== null;
  const n = chanukahDay(c);
  const hav = haftaraFor(d, hf);
  const special = (['shabbos-shekalim', 'shabbos-zachor', 'shabbos-parah', 'shabbos-hachodesh'] as const).find(has);
  const spec: Record<string, [Section, string]> = {
    'shabbos-shekalim': [SECTIONS.shekalim, 'SA OC 685:1'],
    'shabbos-zachor': [SECTIONS.zachor, 'SA OC 685:2'],
    'shabbos-parah': [SECTIONS.parah, 'SA OC 685:3'],
    'shabbos-hachodesh': [SECTIONS.hachodesh, 'SA OC 685:4'],
  };
  const full = aliyos(7, 'allowed', true, 'Mishnah Megillah 4:2: seven on Shabbos; SA OC 282:1: one may add');

  if (n !== null) {
    c.occasions.push('chanukah');
    if (rc) {
      c.occasions.push('rosh-chodesh');
      const main = parshaScroll(c, reading, 6);
      c.notes.push('SA OC 684:3: Shabbos that is Rosh Chodesh Teves: three scrolls; six in the parsha, one in Rosh Chodesh, the maftir in Chanukah');
      const maftir = princeMaftir(3, n, 'maftir');
      return build(c, 3, [main, toReading(2, 'rosh-chodesh', SECTIONS.roshChodeshMaftir, 'SA OC 684:3', { aliyos: 1 }), maftir], full, maftir, hav);
    }
    const maftir = princeMaftir(2, n, 'maftir');
    return build(c, 2, [parshaScroll(c, reading, 7), maftir], full, maftir, hav);
  }
  if (special) {
    c.occasions.push(special);
    const [sec, src] = spec[special]!;
    if (rc) {
      c.occasions.push('rosh-chodesh');
      c.notes.push(`${src}; MB 685:4-5, 685:13: Rosh Chodesh on this Shabbos: three scrolls, six in the parsha (MB 685:4), Rosh Chodesh the seventh, the special reading as maftir`);
      const maftir = toReading(3, 'maftir', sec, src, { aliyos: 1 });
      return build(c, 3, [parshaScroll(c, reading, 6), toReading(2, 'rosh-chodesh', SECTIONS.roshChodeshMaftir, src, { aliyos: 1 }), maftir], full, maftir, hav);
    }
    const maftir = toReading(2, 'maftir', sec, src, { aliyos: 1 });
    return build(c, 2, [parshaScroll(c, reading, 7), maftir], full, maftir, hav);
  }
  if (rc) {
    c.occasions.push('rosh-chodesh');
    const maftir = toReading(2, 'maftir', SECTIONS.roshChodeshMaftir, 'SA OC 425:1', { aliyos: 1 });
    return build(c, 2, [parshaScroll(c, reading, 7), maftir], full, maftir, hav);
  }
  // Shushan Purim on Shabbos in a walled city (SA OC 688:6).
  const meshulash = ev.some((e) => e.id === 'purim-meshulash' && e.day === 2);
  if (meshulash) {
    c.occasions.push('purim-meshulash');
    c.notes.push('SA OC 688:6: Shushan Purim on Shabbos in a walled city: two scrolls, "Vayavo Amalek" in the second, and Al hanissim');
    c.unresolved.push({ field: 'maftir', reason: 'which reading is the maftir, and the haftara, when Shushan Purim is Shabbos is left open for a rav; SA OC 688:6 gives only the two scrolls' });
    c.unresolved.push({ field: 'haftara', reason: 'as for the maftir: left open for a rav' });
    return build(c, 2, [parshaScroll(c, reading, 7), toReading(2, 'maftir', SECTIONS.vayavoAmalek, 'SA OC 688:6')], full, null, null);
  }
  const maftir = repeatMaftir(c, reading);
  return build(c, 1, [parshaScroll(c, reading, 7)], full, maftir, hav);
}

// ---------- the other days ----------

function purim(c: Ctx): TorahReadingDay {
  c.notes.push('Mishnah Megillah 3:6; SA OC 693:4: one scroll, "Vayavo Amalek"; three aliyos (Rambam, Tefilla 12:16)');
  const repeat = c.o.purimRepeatLastVerse;
  const rd = toReading(1, 'main', SECTIONS.vayavoAmalek, 'Mishnah Megillah 3:6; SA OC 693:4', {
    aliyos: 3,
    note: repeat ? 'the last verse is read twice to make ten verses (SA OC 693:4, "one repeats the last verse")' : 'nine verses; "it is not the custom to repeat the last verse" (SA OC 693:4)',
  });
  c.notes.push('SA OC 693:4: "it is not the custom to repeat the last verse" is not marked as the Rema\'s in the text read; it is given as the text\'s own');
  return build(c, 1, [rd], aliyos(3, 'not-allowed', false, 'Rambam, Hilchos Tefilla 12:16'), null, null);
}

/** On a day of three aliyos the third reader is the maftir (the Rema, SA OC 282:4); which verses he reads is not given in the sources read. */
function thirdIsMaftir(c: Ctx): void {
  c.unresolved.push({ field: 'maftir', reason: 'on a day of three aliyos the third is the maftir (Rema, SA OC 282:4); which verses he reads is not given in the sources read' });
}

function fast(c: Ctx, e: HolidayEvent, mincha: boolean): TorahReadingDay | null {
  const hf = haftaraOptions({}, c.o);
  if (e.id === 'tisha-bav' && !mincha) {
    const hav = haftaraFor(c.date, hf);
    thirdIsMaftir(c);
    return build(c, 1, [toReading(1, 'main', SECTIONS.kiToleed, 'Rema, SA OC 559:4', { aliyos: 3 })], aliyos(3, 'not-allowed', false, 'Rambam, Hilchos Tefilla 12:16'), null, hav);
  }
  const vayechal = [
    toReading(1, 'main', SECTIONS.vayechalFirst, 'SA OC 566:1', { aliyos: 3, note: 'Vayechal: Exodus 32:11-14 and 34:1-10, three aliyos' }),
    toReading(1, 'main', SECTIONS.vayechalSecond, 'SA OC 566:1'),
  ];
  const hav = mincha ? fastMinchaHaftara(c.date, hf) : null;
  if (hav) thirdIsMaftir(c);
  return build(c, 1, vayechal, aliyos(3, 'not-allowed', false, 'Rambam, Hilchos Tefilla 12:16'), null, hav);
}

const FAST_IDS = new Set(['tzom-gedalia', 'asarah-bteves', 'taanis-esther', 'shiva-asar-btammuz', 'tisha-bav']);

/**
 * What is read from the Torah on `date`, with the number of Sifrei Torah, the number of aliyos, the
 * maftir and the haftara; `null` on a day with no reading at that service. Every field names its source
 * and its custom; a field the sources read do not decide is `null` or listed in `unresolved`.
 */
export function torahReadingOn(date: HebrewDate, options: TorahReadingOptions = {}): TorahReadingDay | null {
  date = hebrewDateArg(date, 'torahReadingOn');
  const o = resolve(options);
  const events = holidaysOnUnchecked(date, { israel: o.israel, walledCity: o.walledCity });
  const c: Ctx = { date, o, events, occasions: [], unresolved: [], notes: [] };
  const hf = haftaraOptions(options, o);
  const fest = festivalOn(date, o.israel);
  const mincha = o.service === 'mincha';

  if (mincha) {
    if (fest === 'yom-kippur') {
      c.occasions.push('yom-kippur');
      const maftir = toReading(1, 'maftir', SECTIONS.ykMincha, 'SA OC 622:2', { note: 'the third aliyah is the maftir, with Jonah' });
      return build(c, 1, [toReading(1, 'main', SECTIONS.ykMincha, 'SA OC 622:2', { aliyos: 3, note: '"Arayos"; the third aliyah is the maftir, with Jonah' })], aliyos(3, 'not-allowed', false, 'SA OC 622:2'), maftir, fastMinchaHaftara(date, hf));
    }
    const f = events.find((e) => FAST_IDS.has(e.id));
    if (f) {
      c.occasions.push(f.id);
      return fast(c, f, true);
    }
    if (fest) {
      if (!date.isShabbos) return null; // no reading at Mincha of Yom Tov or Chol Hamoed (Rambam, Tefilla 12:21)
      c.occasions.push(fest, 'shabbos');
      c.unresolved.push({ field: 'readings', reason: 'the sources read do not say what is read at Mincha of a Shabbos that is Yom Tov or Chol Hamoed' });
      return build(c, 1, [], aliyos(3, 'not-allowed', false), null, null);
    }
    if (date.isShabbos) {
      c.occasions.push('shabbos');
      const r = nextParshaReading(c, date.next());
      return build(c, 1, [r], aliyos(3, 'not-allowed', false, 'Mishnah Megillah 4:1; SA OC 135:1: no fewer and no more (the Rema allows a fourth where two grooms are called, as on Yom Tov)'), null, null);
    }
    return null;
  }

  if (fest) return yomTov(c, fest, hf);
  if (date.isShabbos) return shabbosShacharis(c, hf);

  const rc = roshChodeshOn(date) !== null;
  const chanukahN = chanukahDay(c);
  if (rc) {
    c.occasions.push('rosh-chodesh');
    if (chanukahN !== null) c.occasions.push('chanukah');
    const w = weekdayRc(c);
    return build(c, w.scrolls, w.readings, w.aliyos, null, null);
  }
  if (chanukahN !== null) {
    c.occasions.push('chanukah');
    return build(c, 1, [chanukahReading(c, chanukahN)], aliyos(3, 'not-allowed', false, 'Rambam, Hilchos Tefilla 12:16'), null, null);
  }
  const purimId = o.walledCity ? 'shushan-purim' : 'purim';
  if (events.some((e) => e.id === purimId)) {
    c.occasions.push(purimId);
    return purim(c);
  }
  const f = events.find((e) => FAST_IDS.has(e.id));
  if (f) {
    c.occasions.push(f.id);
    return fast(c, f, false);
  }
  if (date.dayOfWeek === 1 || date.dayOfWeek === 4) {
    c.occasions.push('monday-thursday');
    const r = nextParshaReading(c, date);
    return build(c, 1, [r], aliyos(3, 'not-allowed', false, 'Mishnah Megillah 4:1; SA OC 135:1: no fewer and no more (the Rema allows a fourth where two grooms are called, as on Yom Tov)'), null, null);
  }
  return null;
}
