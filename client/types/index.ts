export interface Season {
  year: number;
  purse: number;
}

export interface PlayerStats {
  format_or_league: string;
  matches: number;
  innings: number;
  runs: number;
  highest_score: string | null;
  batting_avg: number;
  batting_strike_rate: number;
  fours: number;
  sixes: number;
  fifties: number;
  hundreds: number;
  wickets: number;
  best_bowling: string | null;
  bowling_avg: number;
  bowling_strike_rate: number;
  economy: number;
  four_wicket_hauls: number;
  five_wicket_hauls: number;
}

/** A price is null when the player was in the squad but the fee was never published. */
export interface Valuation {
  year: number;
  actual_price_local: number | null;
  acquisition_type: string | null;
}

export interface PlayerSummary {
  id: string;
  slug: string;
  name: string;
  role: string | null;
  nationality: string | null;
  image_url: string | null;
  valuations: (Valuation & { teams: { name: string } | null })[];
}

/** One player in one season, ready for lists. */
export interface PlayerRow {
  slug: string;
  name: string;
  role: string | null;
  nationality: string | null;
  imageUrl: string | null;
  team: string | null;
  year: number | null;
  price: number | null;
  type: string | null;
  /** The same player one season earlier: null if they were not in a squad, absent if that season is not loaded. */
  previous?: { price: number | null; team: string | null } | null;
}

export interface Player extends Omit<PlayerSummary, 'valuations'> {
  dob: string | null;
  batting_style: string | null;
  bowling_style: string | null;
  player_stats: PlayerStats[];
  valuations: (Valuation & { teams: { name: string; primary_color: string | null } | null })[];
}

export interface TeamPurse {
  year: number;
  total_purse: number;
  remaining_purse: number | null;
  retention_spend: number | null;
  auction_spend: number | null;
}

export interface Team {
  id: string;
  name: string;
  league: string;
  primary_color: string | null;
  team_seasons: TeamPurse[];
}

export interface PlayerPage {
  players: PlayerSummary[];
  meta: { total: number; limit: number; offset: number };
}

export interface SquadSlot {
  player_id: string;
  draft_price_usd: number;
  players: Pick<Player, 'id' | 'name' | 'slug' | 'role' | 'image_url'> & { player_stats: PlayerStats[] };
}

export interface ScoutingReport {
  strengths: string[];
  weaknesses: string[];
  verdict: string;
}

export type AiResult<T> = { ok: true; data: T } | { ok: false; error: string };
