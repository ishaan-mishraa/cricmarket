-- Seasons, real purses, draft rules and AI limits.

-- 1. Match teams on their Cricbuzz ID, because names change (RCB was "Bangalore" until 2024).
alter table public.teams add column cricbuzz_id integer;
update public.teams t set cricbuzz_id = m.id
from (values
  (58, 'Chennai Super Kings'), (59, 'Royal Challengers Bengaluru'), (61, 'Delhi Capitals'),
  (62, 'Mumbai Indians'), (63, 'Kolkata Knight Riders'), (64, 'Rajasthan Royals'),
  (65, 'Punjab Kings'), (255, 'Sunrisers Hyderabad'), (966, 'Lucknow Super Giants'),
  (971, 'Gujarat Titans')
) as m(id, name)
where t.name = m.name;
alter table public.teams alter column cricbuzz_id set not null;
alter table public.teams add constraint teams_cricbuzz_id_key unique (cricbuzz_id);

-- 2. Each team's purse per season, as published (it includes retention deductions).
create table public.team_seasons (
  team_id uuid not null references public.teams (id) on delete cascade,
  year integer not null,
  total_purse bigint not null,
  remaining_purse bigint,
  retention_spend bigint,
  auction_spend bigint,
  primary key (team_id, year)
);
alter table public.team_seasons enable row level security;
create policy "Enable read access for all users" on public.team_seasons for select using (true);

-- 3. Prices: remove "not in the IPL that year" placeholder rows, and store unknown prices as null.
delete from public.valuations where year < 2026 and coalesce(actual_price_local, 0) = 0;
alter table public.valuations alter column price_usd drop not null;
update public.valuations
set actual_price_local = null, price_usd = null, original_currency = 'INR', acquisition_type = 'Replacement'
where coalesce(actual_price_local, 0) = 0;
alter table public.valuations add constraint valuations_player_id_year_key unique (player_id, year);
create index valuations_team_id_year_idx on public.valuations (team_id, year);
create index user_squads_player_id_idx on public.user_squads (player_id);

-- 4. Draft rules. The database sets the price, so a client cannot choose its own.
create function public.current_season() returns integer
language sql stable set search_path = '' as $$
  select max(year) from public.team_seasons
$$;

create function public.enforce_draft_rules() returns trigger
language plpgsql set search_path = '' as $$
declare
  season integer := public.current_season();
  price numeric;
  purse numeric;
  spent numeric;
  squad_size integer;
begin
  -- One draft at a time per user, so two quick clicks cannot both pass the checks.
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));

  select v.actual_price_local into price
  from public.valuations v where v.player_id = new.player_id and v.year = season;
  if price is null then
    raise exception 'This player has no IPL % price, so they cannot be drafted.', season;
  end if;

  select max(ts.total_purse) into purse from public.team_seasons ts where ts.year = season;
  select count(*), coalesce(sum(us.draft_price_usd), 0) into squad_size, spent
  from public.user_squads us where us.user_id = new.user_id;

  if squad_size >= 15 then
    raise exception 'Your squad already has 15 players.';
  end if;
  if spent + price > purse then
    raise exception 'You do not have enough purse left for this player.';
  end if;

  new.draft_price_usd := price;
  return new;
end;
$$;

create trigger enforce_draft_rules before insert on public.user_squads
for each row execute function public.enforce_draft_rules();

comment on column public.user_squads.draft_price_usd is 'Price in INR, set by enforce_draft_rules(). The name is historical.';

-- 5. AI limits: 10 calls per user and 200 in total per day.
create table public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null default current_date,
  calls integer not null default 1,
  primary key (user_id, day)
);
alter table public.ai_usage enable row level security;
create index ai_usage_day_idx on public.ai_usage (day);

create function public.consume_ai_credit() returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    return false;
  end if;
  if (select coalesce(sum(calls), 0) from public.ai_usage where day = current_date) >= 200 then
    return false;
  end if;
  insert into public.ai_usage as usage (user_id) values (auth.uid())
  on conflict (user_id, day) do update set calls = usage.calls + 1 where usage.calls < 10;
  return found;
end;
$$;

-- 6. Access: the site only reads shared data, and users only touch their own rows.
revoke all on public.teams, public.players, public.valuations, public.player_stats, public.team_seasons,
  public.manager_profiles, public.user_squads, public.ai_usage from anon, authenticated;
grant select on public.teams, public.players, public.valuations, public.player_stats, public.team_seasons
  to anon, authenticated;
grant select, insert on public.manager_profiles to authenticated;
grant select, insert, delete on public.user_squads to authenticated;
revoke execute on function public.consume_ai_credit() from public, anon;
grant execute on function public.consume_ai_credit() to authenticated;
revoke execute on function public.enforce_draft_rules() from public, anon, authenticated;

-- 7. Evaluate auth.uid() once per query instead of once per row.
alter policy "Managers can insert own profile" on public.manager_profiles with check ((select auth.uid()) = id);
alter policy "Managers can view own profile" on public.manager_profiles using ((select auth.uid()) = id);
alter policy "Managers can draft to own squad" on public.user_squads with check ((select auth.uid()) = user_id);
alter policy "Managers can drop from own squad" on public.user_squads using ((select auth.uid()) = user_id);
alter policy "Managers can view own squad" on public.user_squads using ((select auth.uid()) = user_id);
