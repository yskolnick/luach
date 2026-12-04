# Torah readings and Sifrei Torah

What is read from the Torah on a day, and how many Sifrei Torah are taken out: every Shabbos, Yom Tov,
Chol Hamoed, Rosh Chodesh, Chanukah, Purim and fast day, and every combination of them. It is a separate
entry point, so an app that does not show it does not pay for it.

```ts
import { HebrewDate } from 'luach';
import { torahReadingOn } from 'luach/readings';

// An ordinary Shabbos (Lech Lecha): one Sefer Torah. A Shabbos that is Rosh Chodesh Teves and Chanukah has three.
const r = torahReadingOn(HebrewDate.fromGregorian(2026, 10, 24));
r?.scrolls;          // 1
r?.aliyos;           // { required: 7, added: 'allowed', maftir: true, note: '…' }
r?.readings;         // [{ scroll: 1, place: 'main', book: 'Genesis', start: { chapter: 12, verse: 1 }, end: …, parts: […], source: '…' }]
r?.maftir;           // the maftir's reading
r?.haftara?.reference;
```

`torahReadingOn(date, options)` returns `null` on a day with no reading at that service. Otherwise:

| Field | What it is |
|---|---|
| `scrolls` | the number of Sifrei Torah taken out |
| `readings` | each reading in order: the scroll (1, 2 or 3), its `place` (`main`, `rosh-chodesh`, `chanukah`, `maftir`, `torah-end`, `torah-start`, `second-scroll`), the book, the first and last verse (the Hebrew Bible's chapter and verse numbers), the aliyos read from it, `parts` (one range per aliyah, where the sources give the division), its `source` and a `note` |
| `aliyos` | `required` (the least number, not counting the maftir), `added` (`allowed`, `not-customary`, `not-allowed`, or `null`), `maftir` |
| `maftir` | the maftir's reading, or `null` |
| `haftara` | from the haftara code (`haftaraFor`, `fastMinchaHaftara`), never worked out again |
| `occasions` | what decides the reading, in order of precedence (`shabbos`, `rosh-chodesh`, `chanukah`, `shabbos-shekalim`, `monday-thursday`, event ids) |
| `options` | the customs used |
| `unresolved` | each thing the sources read do not decide, with the reason: the field is empty, never guessed |

`options.service: 'mincha'` gives Mincha: Shabbos, Yom Kippur, fast days.

## Customs, each a named option

Each default is the library's own and rules on nothing; see [the halachic choices](../halacha/choices#torah-readings-and-sifrei-torah)
for the sources.

| Option | Values | Default |
|---|---|---|
| `israel` | `true`, `false` | `false` |
| `walledCity` | the Purim that is kept: 15 Adar | `false` |
| `minhag` | `ashkenaz`, `sephardi`, `chabad`, `teimani` (also the haftara's) | `ashkenaz` |
| `addedAliyos` | `ashkenaz` (not the practice on Yom Tov, except Simchas Torah), `sephardi` (permitted) | by minhag |
| `chanukahStart` | `kalos` ("Vayehi beyom kalos"), `birkasKohanim` | `kalos` for Ashkenaz and Chabad |
| `chanukahDivision` | `rema` (the Israelite reads the next day's prince), `shulchanAruch` (repeats the day's) | `rema` for Ashkenaz and Chabad |
| `cholHamoedArrangement` | `rema`, `shulchanAruch` (outside Israel); `israel` (in Israel only) | `rema` for Ashkenaz and Chabad |
| `purimRepeatLastVerse` | `true`, `false` | `false` |
| `shabbosHagadol`, `shuvaAddition`, `roshChodeshAv`, `roshChodeshElul` | the haftara's options | the haftara's |

An unknown option is a `TypeError`; a value it does not know is a `RangeError`.

## In the day view

```ts
import { dayInfo } from 'luach';
import { dayReadings } from 'luach/readings';

dayInfo(d, { readings: dayReadings }).readings; // { scrolls: 2, aliyos: 7, kinds: ['shabbos', 'chanukah'] }
dayInfo(d).readings;                            // null
```

The day view carries only the short form. It uses the day's `israel`, `minhag` and `walledCity`.

## What it does not say

Where the texts read do not decide, the field is `null` with a reason in `unresolved`: the order of the
readings of Chol Hamoed Pesach in Israel, the haftara and maftir when Shushan Purim is Shabbos, which verses the
third aliyah reads on a fast, how the aliyos of joined parshiyos are divided, and the maftir of a joined parsha.
*Ask your rav. This library calculates; it does not rule.*
