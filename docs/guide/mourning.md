# Days of mourning for a death

`shivaDays` counts shiva, shloshim and the twelve months from a burial. Ask your rav. This library
calculates; it does not rule.

```ts
import { shivaDays } from 'luach';

const r = shivaDays({
  burial: { year: 2026, month: 12, day: 1 },
  afterNightfall: false,
  israel: false,
  options: { roshHashanaYomKippur: 'mechaber' },
});
r.shiva.first.value;   // day one: Tuesday 1 December 2026
r.shiva.last.value;    // day seven: Monday 7 December 2026
r.shloshim.last.value; // day thirty: Wednesday 30 December 2026
```

## What it counts

- The count starts when the grave is closed. The burial day is day one, and part of a day counts as a day
  (Shulchan Aruch YD 375:1, 399:3). Shloshim is counted from the burial.
- The Hebrew day starts at nightfall. You say whether the burial was after nightfall (`afterNightfall`).
- Shabbos and Purim count toward the seven; only private mourning is kept on them (YD 400:1, 401:7).
- A festival after the burial ends the seven if he mourned before it, and counts toward the thirty (YD 399; OC 548).
  A burial on the eve of a festival needs `mournedBeforeFestival`, a fact that only you know.
- A burial in a festival: the count starts after it. Outside Israel the last second day counts as day one.
- A burial on Shabbos or Yom Kippur gives `null` with the reason `burial-on-shabbos-or-yom-kippur`.
- The twelve months for a parent are twelve Hebrew months (a leap year does not lengthen them, YD 391:2), and
  the first yahrzeit uses `anniversary`.

## Options, with no defaults

Where the sources differ, there is an option, and none is chosen for you. If an option is needed and you did not
give it, the field is `null` with a `reason` and `needs`, the names of the options that settle it.

| Option | Values |
|---|---|
| `secondDayYomTov` | `mechaber`, `rema` |
| `roshHashanahSecondDay` | `counts`, `counts-only-if-buried-on-the-second-day`, `does-not-count` |
| `roshHashanaYomKippur` | `mechaber`, `rambam` |
| `festivalPrivateMourning` | `mechaber`, `rambam` |
| `twelveMonthsFrom` | `death`, `burial` |
| `yahrzeitDayInYear` | `added`, `not-added-in-leap-year` |
| `parentHaircut` | `rebuke-three-months`, `twelve-months` |
| `yahrzeitFrom` | `death`, `burial-if-not-at-death`, `burial-in-first-year`, `burial-in-first-year-if-three-days-apart`, `burial-in-first-year-if-four-days-apart` |
| `adarInLeapYear` | `adar1`, `adar2`, `both` |

The sources read are the Shulchan Aruch and the Rema (YD 375 to 402, OC 526 and 548), the Rambam (Hilchos Avel),
the Tur, the Mishna Berura, the Aruch HaShulchan, the Shach, the Taz and the Pischei Teshuva. The Sephardi, Chabad
and Eretz Yisrael customs are not covered yet.
