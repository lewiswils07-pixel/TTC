-- No age matching (Lewis, 25 Dec 2026). Everyone sees members of every age:
-- age no longer hides anyone or lowers their place, either way, and
-- connection requests no longer check ages. Members must still be 18 or over
-- to join, and a group's owner can still set an age range for their group.
-- The age columns stay (so nothing that reads them breaks) but are reset and unused.

create or replace function public.fits_preferences(age integer, gender text, prefs public.preferences)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select gender = any (prefs.genders)
      or (gender in ('genderfluid', 'agender', 'another') and 'nonbinary' = any (prefs.genders))
      or (gender = 'unsaid' and prefs.genders @> '{woman,man,nonbinary}'::text[])
$$;

-- How well someone fits one member's gender and distance choices: null when
-- they don't (they're hidden), 0 when they're inside them, and the flexible
-- penalty when they live just outside a flexible distance (by up to half again).
create or replace function public.preference_fit(age integer, gender text, km double precision, prefs public.preferences)
returns numeric
language sql
stable
set search_path = ''
as $$
  select case
    when not (gender = any (prefs.genders)
              or (gender in ('genderfluid', 'agender', 'another') and 'nonbinary' = any (prefs.genders))
              or (gender = 'unsaid' and prefs.genders @> '{woman,man,nonbinary}'::text[])) then null
    when prefs.max_distance_km is null or km is null or km <= prefs.max_distance_km then 0
    when prefs.distance_flexible and km <= prefs.max_distance_km * 1.5 then private.rule('matching.flexiblePenalty')
  end
$$;

update public.preferences set age_min = 18, age_max = 99, age_flexible = false
where age_min <> 18 or age_max <> 99 or age_flexible;

delete from private.rules where key = 'matching.flexibleAgeYears';
