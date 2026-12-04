# Places

Luach ships a small table of about 200 cities as its own import, `luach/places`, and, as another,
every city of 15,000+ people (`luach/places-full`; GeoNames, CC-BY 4.0). The main `luach` import
holds neither table. It never looks anything up over the network.

```ts
import { Zmanim } from 'luach';
import { searchPlaces, getPlace } from 'luach/places';
import { fullPlaces } from 'luach/places-full'; // ~900 KB gzip: import only if you need it

searchPlaces('Bene Beraq')[0].id;        // "bnei-brak"
searchPlaces('בני ברק')[0].name;           // "Bnei Brak"
searchPlaces('Manchester', { places: fullPlaces() });

const z = new Zmanim(getPlace('lakewood')!).on({ year: 2027, month: 3, day: 14 });
```

## Searching, zones and your own places

```ts
searchPlaces('USA');                      // the country's places, the largest first
searchPlaces('Portland, Maine')[0].id;    // "portland-me"; "Birmingham AL" and "Cambridge UK" work too
searchPlaces('בחיפה')[0].id;               // "haifa": a leading prefix letter is dropped
getPlace('geonames:295514');              // the built-in place made from that GeoNames id
defaultPlaceForZone('America/New_York');  // New York City; old names such as Asia/Calcutta resolve
customPlace({ name: 'My shul', nameHe: 'בית הכנסת שלי', latitude: 40.62, longitude: -73.72, timeZone: 'America/New_York' });
```

`searchPlaces` returns an empty list for a query that is not text. A country query finds that
country's places, the largest first; "Israel" finds every place inside Israel's boundary. A
qualifier after a comma, or a state, province or country at the end ("Portland ME"), narrows the
search. Two-letter codes count after a comma in any case and elsewhere in capitals. `region` on a
place is its US state, Canadian province or UK nation. Hebrew queries ignore final letters, match
with or without the י and ו that full spelling adds, and drop a leading ב ל מ ה ו ש כ when the name
is not found with it.

`getPlace(id, places?)` takes a built-in id, or `geonames:N` for a built-in place made from that
GeoNames id; with `luach/places-full` it looks in the full table too. `placesInZone` lists a zone's
places (a whole-region city first) and `defaultPlaceForZone` gives the first.
`customPlace` gives your own place the same shape as the built-in ones; `nameHe` is `""` unless you
give it. Built-in places that Luach added by hand (Cedarhurst, Lawrence, Kiritimati) have no
elevation (0) until you set one.

## Cities and districts

Each place in the full list has `kind`: `'district'` where the data source marks it as a section of a
populated place (a district, neighbourhood or suburb of another place), otherwise `'city'`. Use it to
name a position after the city it is in, without guessing from population:

```ts
const near = fullPlaces().filter((p) => p.kind !== 'district' && distanceKm(lat, lon, p.latitude, p.longitude) <= 20);
```

`kind` is the source's own classification, not a ruling on what a city is: a place the source does not
mark as a section is a `'city'`, even if people call it a neighbourhood (Brooklyn is one). There is no
parent-city id; the data does not link a district to its city. The built-in table has no `kind`.

## Your user's own location

Use the platform's location service and the device's time zone; pass the numbers to Luach.
Nothing leaves the device.

```ts
// Browser
navigator.geolocation.getCurrentPosition((pos) => {
  const here = {
    latitude: pos.coords.latitude,
    longitude: pos.coords.longitude,
    elevation: pos.coords.altitude ?? 0,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
  const today = new Zmanim(here).at(new Date()); // the day at that place
});

// React Native (Expo)
import * as Location from 'expo-location';
const { coords } = await Location.getCurrentPositionAsync({});
const here = { latitude: coords.latitude, longitude: coords.longitude, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone };
```

To turn a typed address into coordinates, use the geocoder of your platform or map
provider, under its own terms; Luach does not include one.

## Israel or the diaspora

`isInIsrael(lat, lon)` checks a simplified outline (see `ISRAEL_BOUNDARY`) of the area where
one day of Yom Tov is kept.

When you pass a place to `dayInfo`, `toICalendar`, `fastTimes` or `isMelachaForbiddenAt` and
do not pass `israel`, the place decides: a built-in place's own `israel` flag, or otherwise
`isInIsrael` on its coordinates. With no place, the diaspora is the default. Near a border,
or for any halachic question, ask your rav, and pass `{ israel: true }` or
`{ israel: false }` yourself: an explicit option always wins.

## Candle lighting: the city and the position

A built-in place carries its documented candle-lighting custom (Jerusalem 40 minutes, Haifa 30).
The custom applies when you give the city; Luach never guesses a city from coordinates. Times
are always computed from the location's own coordinates. For a GPS position in a chosen city,
spread the city and set the position:

```ts
const here = { ...getPlace('jerusalem')!, latitude: 31.8, longitude: 35.2, elevation: 700 };
new Zmanim(here).settings.candleLightingMinutes; // 40: Jerusalem's custom, at this position
```

The command line does the same with `--city jerusalem --lat 31.8 --lon 35.2`, and the example server
with `?city=jerusalem&lat=31.8&lon=35.2`: the city, with its custom, at that position (the time zone
is the city's unless `--tz` / `tz` is given).

A location without a documented custom gets the common 18 minutes. For every such location in
Israel (a built-in place such as Tel Aviv, a city of the full table, a record of your own, or bare
coordinates) the candle-lighting zman's opinion ends with a note ("Luach has no documented custom
for this place"), and `nowInfo`'s `settings.candleLightingNote` carries it. Pass the
city (with a position, as above) or `candleLightingMinutes` to choose. Ask your rav.
