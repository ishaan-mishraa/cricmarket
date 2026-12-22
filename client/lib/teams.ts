interface TeamStyle {
  short: string;
  /** Team colour, adjusted so it stays visible on the dark page. */
  color: string;
  /** Text colour that is readable on top of `color`. */
  ink: string;
}

const LIGHT = '#ffffff';
const DARK = '#09090b';

const STYLES: Record<string, TeamStyle> = {
  'Chennai Super Kings': { short: 'CSK', color: '#f5b80e', ink: DARK },
  'Delhi Capitals': { short: 'DC', color: '#3d6be5', ink: LIGHT },
  'Gujarat Titans': { short: 'GT', color: '#4f6c90', ink: LIGHT },
  'Kolkata Knight Riders': { short: 'KKR', color: '#7b52c4', ink: LIGHT },
  'Lucknow Super Giants': { short: 'LSG', color: '#0a7e9a', ink: LIGHT },
  'Mumbai Indians': { short: 'MI', color: '#0f75c9', ink: LIGHT },
  'Punjab Kings': { short: 'PBKS', color: '#d7263d', ink: LIGHT },
  'Rajasthan Royals': { short: 'RR', color: '#d42c7e', ink: LIGHT },
  'Royal Challengers Bengaluru': { short: 'RCB', color: '#ba2330', ink: LIGHT },
  'Sunrisers Hyderabad': { short: 'SRH', color: '#ec6a1e', ink: DARK },
};

const FALLBACK: TeamStyle = { short: '', color: '#52525b', ink: LIGHT };

export const TEAM_NAMES = Object.keys(STYLES);

export const teamStyle = (name: string | null | undefined): TeamStyle => (name && STYLES[name]) || FALLBACK;

export const teamSlug = (name: string) => name.toLowerCase().replace(/ /g, '-');

export const teamLogo = (name: string) => `/teams/${teamSlug(name)}.png`;

export const teamFromSlug = (slug: string) => TEAM_NAMES.find((name) => teamSlug(name) === slug);

/** The team colour mixed into the page's dark grey, for panels behind text. */
export const teamTint = (name: string | null | undefined, percent = 26) =>
  `color-mix(in oklab, ${teamStyle(name).color} ${percent}%, #18181b)`;
