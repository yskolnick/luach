/**
 * IANA time-zone names: old names that now point to another zone, and the place to offer first
 * for a zone. The links are those of the IANA time-zone database's "backward" list (a public
 * list of facts); only the ones in common use are here. A zone not listed is its own name.
 *
 * @packageDocumentation
 */

/** Old or alternative IANA name → current name. */
export const ZONE_ALIASES: Readonly<Record<string, string>> = {
  'Asia/Calcutta': 'Asia/Kolkata',
  'Asia/Saigon': 'Asia/Ho_Chi_Minh',
  'Asia/Katmandu': 'Asia/Kathmandu',
  'Asia/Rangoon': 'Asia/Yangon',
  'Asia/Tel_Aviv': 'Asia/Jerusalem',
  Israel: 'Asia/Jerusalem',
  'Asia/Istanbul': 'Europe/Istanbul',
  Turkey: 'Europe/Istanbul',
  'Europe/Kiev': 'Europe/Kyiv',
  'Europe/Belfast': 'Europe/London',
  GB: 'Europe/London',
  'GB-Eire': 'Europe/London',
  Eire: 'Europe/Dublin',
  'America/Buenos_Aires': 'America/Argentina/Buenos_Aires',
  'America/Cordoba': 'America/Argentina/Cordoba',
  'America/Indianapolis': 'America/Indiana/Indianapolis',
  'America/Montreal': 'America/Toronto',
  'America/Godthab': 'America/Nuuk',
  'America/Louisville': 'America/Kentucky/Louisville',
  'US/Eastern': 'America/New_York',
  'US/Central': 'America/Chicago',
  'US/Mountain': 'America/Denver',
  'US/Pacific': 'America/Los_Angeles',
  'US/Alaska': 'America/Anchorage',
  'US/Hawaii': 'Pacific/Honolulu',
  'US/Arizona': 'America/Phoenix',
  'Canada/Eastern': 'America/Toronto',
  'Canada/Pacific': 'America/Vancouver',
  'Pacific/Samoa': 'Pacific/Pago_Pago',
  'Australia/ACT': 'Australia/Sydney',
  'Australia/NSW': 'Australia/Sydney',
  'Australia/Victoria': 'Australia/Melbourne',
  'Australia/Queensland': 'Australia/Brisbane',
  'Australia/West': 'Australia/Perth',
  'Asia/Dacca': 'Asia/Dhaka',
  'Asia/Thimbu': 'Asia/Thimphu',
  'Asia/Ulan_Bator': 'Asia/Ulaanbaatar',
  'Atlantic/Faeroe': 'Atlantic/Faroe',
  'Africa/Asmera': 'Africa/Asmara',
  'Etc/UTC': 'UTC',
  Zulu: 'UTC',
};

/**
 * The built-in place to offer first for a zone, where it is not the first place in the table in
 * that zone. A zone's whole-region city, not a borough or suburb: New York for New York's zone.
 */
export const ZONE_FIRST: Readonly<Record<string, string>> = {
  'America/New_York': 'new-york',
  'America/Chicago': 'chicago',
  'America/Toronto': 'toronto',
  'Europe/London': 'london',
  'Europe/Paris': 'paris',
  'Europe/Berlin': 'berlin',
  'Europe/Brussels': 'brussels',
  'Europe/Zurich': 'zurich',
  'Europe/Rome': 'rome',
  'Europe/Madrid': 'madrid',
  'America/Los_Angeles': 'los-angeles',
  'America/Sao_Paulo': 'sao-paulo',
  'Australia/Melbourne': 'melbourne',
  'Pacific/Auckland': 'auckland',
};
