/**
 * The Torah ranges of the readings of the year, in the Hebrew Bible's chapter and verse numbers
 * (the same as `src/learning/chumash-data.ts`: Numbers 29:35 to 30:1 is the English 29:35-40).
 * Each range is the Torah text's own section, written with the halachic source that names it;
 * none comes from any source but the named halachic works.
 *
 * @packageDocumentation
 */

export const BOOKS = ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy'] as const;
export type Book = (typeof BOOKS)[number];

/** A verse of the Torah. */
export interface Verse {
  readonly chapter: number;
  readonly verse: number;
}

/** A run of verses within one book. */
export interface VerseRange {
  readonly start: Verse;
  readonly end: Verse;
}

/** `"c:v-c:v"` (or `"c:v-v"` within a chapter) as a range. */
export function range(s: string): VerseRange {
  const m = /^(\d+):(\d+)-(?:(\d+):)?(\d+)$/.exec(s);
  if (!m) throw new Error(`bad range ${s}`);
  const c1 = +m[1]!;
  return { start: { chapter: c1, verse: +m[2]! }, end: { chapter: m[3] ? +m[3] : c1, verse: +m[4]! } };
}

/** The span from the start of `a` to the end of `b`. */
export function span(a: VerseRange, b: VerseRange): VerseRange {
  return { start: a.start, end: b.end };
}

/** One section of the Torah: the book and the range (`"c:v-c:v"`). */
export type Section = readonly [book: number, range: string];

const GEN = 0, EX = 1, LEV = 2, NUM = 3, DEUT = 4;

/** The readings of the occasions, by key. */
export const SECTIONS = {
  // Rosh Chodesh: four aliyos (SA OC 423:2). The maftir of Shabbos Rosh Chodesh (SA OC 425:1).
  roshChodesh: [NUM, '28:1-15'] as Section,
  roshChodeshMaftir: [NUM, '28:9-15'] as Section,
  // The four parshiyos (SA OC 685:1-4).
  shekalim: [EX, '30:11-16'] as Section,
  zachor: [DEUT, '25:17-19'] as Section,
  parah: [NUM, '19:1-22'] as Section,
  hachodesh: [EX, '12:1-20'] as Section,
  // Fast days: Vayechal (SA OC 566:1); Tisha B'Av Shacharis, Ki toleed banim (Rema OC 559:4).
  vayechalFirst: [EX, '32:11-14'] as Section,
  vayechalSecond: [EX, '34:1-10'] as Section,
  kiToleed: [DEUT, '4:25-40'] as Section,
  // Purim: Vayavo Amalek (Megillah 3:6; SA OC 693:4).
  vayavoAmalek: [EX, '17:8-16'] as Section,
  // Rosh Hashana (SA OC 584:2; Megillah 31a), Yom Kippur (SA OC 621:1, 622:2).
  rhDay1: [GEN, '21:1-34'] as Section,
  rhDay2: [GEN, '22:1-24'] as Section,
  rhMaftir: [NUM, '29:1-6'] as Section,
  ykShacharis: [LEV, '16:1-34'] as Section,
  ykMaftir: [NUM, '29:7-11'] as Section,
  ykMincha: [LEV, '18:1-30'] as Section,
  // Sukkos (SA OC 659:1) and Shemini Atzeres and Simchas Torah (SA OC 668:2, 669:1).
  yomTovFirst: [LEV, '22:26-23:44'] as Section,
  sukkosMaftir: [NUM, '29:12-16'] as Section,
  kolHabechor: [DEUT, '15:19-16:17'] as Section,
  sheminiAtzeresShabbos: [DEUT, '14:22-16:17'] as Section,
  sheminiAtzeresMaftir: [NUM, '29:35-30:1'] as Section,
  vezosHaberacha: [DEUT, '33:1-34:12'] as Section,
  bereshis: [GEN, '1:1-2:3'] as Section,
  // Pesach (SA OC 490:1, 5, 6, 8; Megillah 31a) and Shavuos (SA OC 494:1-2).
  pesachDay1: [EX, '12:21-51'] as Section,
  pesachMaftirFirst: [NUM, '28:16-25'] as Section,
  pesachMaftirLast: [NUM, '28:19-25'] as Section,
  pesachDay7: [EX, '13:17-15:26'] as Section,
  reehAtah: [EX, '33:12-34:26'] as Section,
  shavuosDay1: [EX, '19:1-20:23'] as Section,
  shavuosMaftir: [NUM, '28:26-31'] as Section,
} as const;

/** The days of Pesach by the mnemonic "mashach tora kadesh bechesef pesol bamidbar shelach bechora" (SA OC 490:5; MB 490:8): days 3 to 6. */
export const PESACH_CHOL_HAMOED: Readonly<Record<'kadesh' | 'bechesef' | 'pesol' | 'bamidbar', Section>> = {
  kadesh: [EX, '13:1-16'],
  bechesef: [EX, '22:24-23:19'],
  pesol: [EX, '34:1-26'],
  bamidbar: [NUM, '9:1-14'],
};

/** The sacrifices of the days of Sukkos in Pinchas, by day of the festival 1 to 8 (SA OC 663:1; Numbers 29:12-30:1). */
export const SUKKOS_SACRIFICES: readonly string[] = [
  '29:12-16', '29:17-19', '29:20-22', '29:23-25', '29:26-28', '29:29-31', '29:32-34', '29:35-30:1',
];

/** The first verse of the prince of Chanukah day 1 (Numbers 7:12); each prince has six verses. */
export const PRINCE_FIRST_VERSE = 12;
export const PRINCE_VERSES = 6;
