import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { createClient } from '@supabase/supabase-js'

type Bindings = {
  SUPABASE_URL: string
  SUPABASE_ANON_KEY: string
}

const MAX_LIMIT = 1000 // Supabase returns at most this many rows at once

const app = new Hono<{ Bindings: Bindings }>()

app.use('/*', cors())

const db = (env: Bindings) => createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY)

/** Parse a whole number from the query string, falling back when it is missing or out of range. */
export function readInt(value: string | undefined, fallback: number, min: number, max: number) {
  const number = Number(value)
  if (!value || !Number.isInteger(number) || number < min) return fallback
  return Math.min(number, max)
}

const readSeason = (value: string | undefined) => readInt(value, 0, 2008, 2100) || undefined

app.get('/', (c) => c.json({ message: 'CricMarket API' }))

// --- Seasons ---
app.get('/api/seasons', async (c) => {
  const { data, error } = await db(c.env)
    .from('team_seasons')
    .select('year, total_purse')
    .order('year', { ascending: false })

  if (error) return c.json({ error: error.message }, 500)

  const purses = new Map<number, number>()
  for (const row of data) purses.set(row.year, Math.max(purses.get(row.year) ?? 0, row.total_purse))
  const seasons = [...purses].map(([year, purse]) => ({ year, purse }))
  return c.json({ seasons })
})

// --- Teams ---
app.get('/api/teams', async (c) => {
  const season = readSeason(c.req.query('season'))

  let query = db(c.env)
    .from('teams')
    .select(`
      *,
      team_seasons (year, total_purse, remaining_purse, retention_spend, auction_spend),
      valuations (
        year, actual_price_local, acquisition_type,
        players (name, role, slug, image_url)
      )
    `)
    .order('name')

  if (season) query = query.eq('team_seasons.year', season).eq('valuations.year', season)

  const { data, error } = await query
  if (error) return c.json({ error: error.message }, 500)
  return c.json({ teams: data })
})

app.get('/api/teams/:id', async (c) => {
  const { data, error } = await db(c.env)
    .from('teams')
    .select(`
      *,
      team_seasons (year, total_purse, remaining_purse, retention_spend, auction_spend),
      valuations (year, actual_price_local, acquisition_type, players (*))
    `)
    .eq('id', c.req.param('id'))
    .maybeSingle()

  if (error) return c.json({ error: error.message }, 500)
  if (!data) return c.json({ error: 'Team not found' }, 404)
  return c.json({ team: data })
})

// --- Players ---
app.get('/api/players', async (c) => {
  const search = c.req.query('search')?.trim()
  const role = c.req.query('role')
  const season = readSeason(c.req.query('season'))
  const limit = readInt(c.req.query('limit'), 50, 1, MAX_LIMIT)
  const offset = readInt(c.req.query('offset'), 0, 0, 100_000)

  // With a season, "!inner" keeps only players who were in a squad that year.
  let query = db(c.env)
    .from('players')
    .select(`
      id, name, slug, role, nationality, image_url,
      valuations${season ? '!inner' : ''} (year, actual_price_local, acquisition_type, teams (name))
    `, { count: 'exact' })

  if (season) query = query.eq('valuations.year', season)
  if (search) query = query.ilike('name', `%${search.replace(/[\\%_]/g, '\\$&')}%`)
  if (role) query = query.eq('role', role)

  const { data, error, count } = await query.order('name').order('id').range(offset, offset + limit - 1)

  // PGRST103: the requested page is past the end of the list.
  if (error && error.code !== 'PGRST103') return c.json({ error: error.message }, 500)
  return c.json({ players: data ?? [], meta: { total: count ?? 0, limit, offset } })
})

app.get('/api/players/:slug', async (c) => {
  const { data, error } = await db(c.env)
    .from('players')
    .select(`
      *,
      player_stats (*),
      valuations (year, acquisition_type, actual_price_local, teams (name, primary_color))
    `)
    .eq('slug', c.req.param('slug'))
    .maybeSingle()

  if (error) return c.json({ error: error.message }, 500)
  if (!data) return c.json({ error: 'Player not found' }, 404)
  return c.json({ player: data })
})

export default app
