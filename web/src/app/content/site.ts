// Verified business facts. Anything not confirmed by the owner stays out, or behind a flag.
export const SITE = {
  // The owner goes by Mila (Dec 2026): English pages show 'Mila Petruk'; UK/RU and legal lines keep the full name.
  name: 'Mila Petruk',
  fullName: 'Liudmyla Petruk',
  tagline: 'Notary & Document Help',
  phone: '+1 (916) 301-3829',
  tel: '+19163013829',
  email: 'mila.petruk.ca@gmail.com',
  google: 'https://g.page/r/CTb1cQGUE5RGEAI',
  googleReview: 'https://g.page/r/CTb1cQGUE5RGEAI/review',
  commission: { number: '2538244', expires: '2029-11-06' },
  // Owner-provided (brief, Nov 2026); confirmed by the owner for the live site in Dec 2026.
  lda: { county: 'Sacramento County', number: '2026-004', expires: '2028-04-23' },
  // LDA appointments only; notary work is mobile.
  office: { street: '2117 Cottage Way', city: 'Sacramento', region: 'CA', zip: '95825' },
  // Where LDA clients are met, by appointment only (owner, Dec 2026); the location is confirmed when booking.
  ldaOffices: ['2117 Cottage Way, Sacramento, CA 95825', '5299 Auburn Blvd, Sacramento, CA 95841'],
  // Mobile travel fee, measured as one-way driving distance from the base.
  travel: { base: 'Loomis', flat: 40, flatMiles: 10, perMile: '1.50' },
  hours: [
    { days: ['Mo', 'Tu', 'We', 'Th', 'Fr'], opens: '09:00', closes: '18:00' },
  ],
  rating: { score: '5.0', count: 26, asOf: '2026-10' },
};

export type City = { slug: string; name: string; county: 'sacramento' | 'placer'; base?: boolean; indexed: boolean };

// indexed: a city gets its own page only with true, distinct content in every locale (plan §3, §15 Q3).
// The others are listed on /service-area/ and their legacy URLs redirect there.
export const CITIES: City[] = [
  { slug: 'antelope', name: 'Antelope', county: 'sacramento', indexed: false },
  { slug: 'arden-arcade', name: 'Arden-Arcade', county: 'sacramento', indexed: false },
  { slug: 'carmichael', name: 'Carmichael', county: 'sacramento', indexed: false },
  { slug: 'citrus-heights', name: 'Citrus Heights', county: 'sacramento', indexed: true },
  { slug: 'elk-grove', name: 'Elk Grove', county: 'sacramento', indexed: false },
  { slug: 'fair-oaks', name: 'Fair Oaks', county: 'sacramento', indexed: false },
  { slug: 'folsom', name: 'Folsom', county: 'sacramento', indexed: false },
  { slug: 'north-highlands', name: 'North Highlands', county: 'sacramento', indexed: false },
  { slug: 'orangevale', name: 'Orangevale', county: 'sacramento', indexed: false },
  { slug: 'rancho-cordova', name: 'Rancho Cordova', county: 'sacramento', indexed: false },
  { slug: 'rio-linda', name: 'Rio Linda', county: 'sacramento', indexed: false },
  { slug: 'sacramento', name: 'Sacramento', county: 'sacramento', indexed: false },
  { slug: 'auburn', name: 'Auburn', county: 'placer', indexed: false },
  { slug: 'lincoln', name: 'Lincoln', county: 'placer', indexed: false },
  { slug: 'loomis', name: 'Loomis', county: 'placer', base: true, indexed: true },
  { slug: 'rocklin', name: 'Rocklin', county: 'placer', indexed: false },
  { slug: 'roseville', name: 'Roseville', county: 'placer', indexed: false },
];

export const INDEXED_CITIES = CITIES.filter((c) => c.indexed);
