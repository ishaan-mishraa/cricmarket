/** Flag files in public/flags, by the country name used in IPL registrations. */
const FLAGS: Record<string, string> = {
  Afghanistan: 'af',
  Australia: 'au',
  Bangladesh: 'bd',
  England: 'gb-eng',
  India: 'in',
  Ireland: 'ie',
  Namibia: 'na',
  'New Zealand': 'nz',
  'South Africa': 'za',
  'Sri Lanka': 'lk',
  'West Indies': 'wi',
  Zimbabwe: 'zw',
};

export const COUNTRIES_WITH_FLAGS = Object.keys(FLAGS);

/** Path to the country's flag, or null when there is no file for it yet. */
export const flagPath = (country: string | null) =>
  country && FLAGS[country] ? `/flags/${FLAGS[country]}.svg` : null;
