/** Labels for the role names stored in the database. */
const LABELS: Record<string, string> = {
  Batsman: 'Batter',
  'WK-Batsman': 'Wicketkeeper',
  'Batting Allrounder': 'Batting all-rounder',
  'Bowling Allrounder': 'Bowling all-rounder',
  Bowler: 'Bowler',
};

export const ROLE_OPTIONS = Object.entries(LABELS).map(([value, label]) => ({ value, label }));

export const roleLabel = (role: string | null) => (role && LABELS[role]) || role || 'Role not listed';

/** For cards, where "Batting all-rounder" does not fit. */
export const shortRoleLabel = (role: string | null) => (role?.endsWith('Allrounder') ? 'All-rounder' : roleLabel(role));

const GROUPS = [
  { title: 'Batters', roles: ['Batsman'] },
  { title: 'Wicketkeepers', roles: ['WK-Batsman'] },
  { title: 'All-rounders', roles: ['Batting Allrounder', 'Bowling Allrounder'] },
  { title: 'Bowlers', roles: ['Bowler'] },
];

/** Split a squad the way auction boards do. Players without a listed role go last. */
export function groupByRole<T extends { role: string | null }>(players: T[]) {
  const groups = GROUPS.map(({ title, roles }) => ({
    title,
    players: players.filter(({ role }) => role !== null && roles.includes(role)),
  }));
  const placed = new Set(groups.flatMap((group) => group.players));
  const rest = players.filter((player) => !placed.has(player));
  return [...groups, { title: 'Role not listed', players: rest }].filter((group) => group.players.length > 0);
}

/** "Right Handed Bat" and "Right-arm medium" -> "Right-handed bat, right-arm medium" */
export function playingStyle(batting: string | null, bowling: string | null): string {
  const text = [batting?.replace(/ Handed Bat$/, '-handed bat'), bowling].filter(Boolean).join(', ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}
