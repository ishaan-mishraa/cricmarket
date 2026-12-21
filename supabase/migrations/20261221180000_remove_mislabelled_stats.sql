-- Run after the pipeline has saved the separate "IPL" and "T20I" rows.
-- "Overall T20" mixed IPL and T20 international numbers under one label.
delete from public.player_stats where format_or_league = 'Overall T20';
