/**
 * Country and region names for place search: ISO 3166 country names and common short names for the
 * countries in the built-in table and the larger ones around it; US states, Canadian provinces and
 * the UK nations by name and code. Written for Luach from the ISO 3166-1 and 3166-2 lists
 * (public facts). Countries not listed here are still found by their two-letter code.
 *
 * @packageDocumentation
 */

/** Country code → the names it is searched by (the first is its English name). */
export const COUNTRY_NAMES: Readonly<Record<string, readonly string[]>> = {
  US: ['United States', 'USA', 'United States of America', 'America', 'U.S.', 'U.S.A.'],
  IL: ['Israel', 'Eretz Yisrael', 'Land of Israel'],
  GB: ['United Kingdom', 'UK', 'Great Britain', 'Britain', 'U.K.'],
  CA: ['Canada'],
  FR: ['France'], AU: ['Australia'], UA: ['Ukraine'], ZA: ['South Africa'], NZ: ['New Zealand'], ES: ['Spain'],
  DE: ['Germany'], CH: ['Switzerland'], RU: ['Russia', 'Russian Federation'], PL: ['Poland'], NO: ['Norway'],
  IT: ['Italy'], IN: ['India'], GR: ['Greece'], CN: ['China'], BR: ['Brazil'], BE: ['Belgium'], VE: ['Venezuela'],
  UZ: ['Uzbekistan'], UY: ['Uruguay'], TR: ['Turkey', 'Türkiye'], TH: ['Thailand'], SG: ['Singapore'], SE: ['Sweden'],
  RO: ['Romania'], PT: ['Portugal'], PE: ['Peru'], PA: ['Panama'], NL: ['Netherlands', 'Holland'], MX: ['Mexico'],
  MA: ['Morocco'], LV: ['Latvia'], LT: ['Lithuania'], JP: ['Japan'], IS: ['Iceland'], IE: ['Ireland'], HU: ['Hungary'],
  HK: ['Hong Kong'], GE: ['Georgia (country)'], FI: ['Finland'], DK: ['Denmark'], CZ: ['Czechia', 'Czech Republic'],
  CO: ['Colombia'], CL: ['Chile'], BY: ['Belarus'], AZ: ['Azerbaijan'], AT: ['Austria'], AR: ['Argentina'],
  AE: ['United Arab Emirates', 'UAE'], EG: ['Egypt'], JO: ['Jordan'], LB: ['Lebanon'], KR: ['South Korea', 'Korea'],
  PH: ['Philippines'], ID: ['Indonesia'], MY: ['Malaysia'], VN: ['Vietnam'], CU: ['Cuba'], DO: ['Dominican Republic'],
  CR: ['Costa Rica'], EC: ['Ecuador'], BO: ['Bolivia'], PY: ['Paraguay'], BG: ['Bulgaria'], HR: ['Croatia'],
  RS: ['Serbia'], SK: ['Slovakia'], SI: ['Slovenia'], EE: ['Estonia'], MD: ['Moldova'], AM: ['Armenia'],
  KZ: ['Kazakhstan'], ET: ['Ethiopia'], KE: ['Kenya'], NG: ['Nigeria'], TN: ['Tunisia'], DZ: ['Algeria'], KI: ['Kiribati'],
};

/** Region code → names, by country code. US states and DC, Canadian provinces and territories, UK nations. */
export const REGIONS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  US: {
    AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut',
    DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois',
    IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
    MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana',
    NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York',
    NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
    RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah',
    VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
  },
  CA: {
    AB: 'Alberta', BC: 'British Columbia', MB: 'Manitoba', NB: 'New Brunswick', NL: 'Newfoundland and Labrador',
    NS: 'Nova Scotia', ON: 'Ontario', PE: 'Prince Edward Island', QC: 'Quebec', SK: 'Saskatchewan', YT: 'Yukon',
    NT: 'Northwest Territories',
  },
  GB: { ENG: 'England', SCT: 'Scotland', WLS: 'Wales', NIR: 'Northern Ireland' },
};
