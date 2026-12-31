-- Starter groups (Lewis, 30 Dec): a few ready-made, club-run destination
-- groups so a new member never lands on an empty Groups page. They are
-- ordinary club groups (owner_id null, club_city_id set) marked starter, made
-- up front with their chat. Groups for you shows them after the member's own
-- trips and wish list and before interest groups. To change the list, add or
-- remove a row in the values below and paste it again (it is safe to re-run).

alter table public.groups add column if not exists starter boolean not null default false;

with picks (search_name, country_code) as (values
  ('lisbon', 'PT'), ('barcelona', 'ES'), ('rome', 'IT'), ('paris', 'FR'), ('amsterdam', 'NL'),
  ('prague', 'CZ'), ('reykjavik', 'IS'), ('seville', 'ES'), ('new york city', 'US'), ('tokyo', 'JP')
),
places as (
  select distinct on (p.search_name) c.id, c.name
    from picks p join public.cities c on c.search_name = p.search_name and c.country_code = p.country_code
   order by p.search_name, c.population desc
),
made as (
  insert into public.groups (name, owner_id, club_city_id, starter)
  select left(pl.name || ' travellers', 60), null, pl.id, true from places pl
  on conflict (club_city_id) where club_city_id is not null do update set starter = true
  returning id
)
insert into public.conversations (kind, group_id)
select 'group', m.id from made m
 where not exists (select 1 from public.conversations c where c.group_id = m.id);

-- Groups suggested for me: my upcoming trips' places first, then my wish
-- list, then the club's starter groups, then my interests (most popular
-- first). Ones I'm in are left out. fans = members going there or who picked
-- that interest.
create or replace function public.suggested_groups()
returns table (kind text, topic_id integer, name text, country_code text, members integer, fans integer, reason text)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (
    select p.id from public.profiles p where p.id = auth.uid() and p.status = 'active' and p.onboarded_at is not null
  ),
  places as (
    select t.city_id, 1 as tier, min(t.start_date) as soonest, 'Your trip' as reason
      from public.trips t join me on t.owner_id = me.id
     where t.end_date >= current_date
     group by t.city_id
    union all
    select w.city_id, 2, null::date, 'On your wish list'
      from public.wishlist w join me on w.profile_id = me.id
    union all
    select g.club_city_id, 3, null::date, 'Starter group'
      from public.groups g, me
     where g.starter and g.club_city_id is not null
  ),
  topics as (
    (select distinct on (pl.city_id) 'place'::text as kind, pl.city_id as topic_id, ci.name || ' travellers' as name, ci.country_code::text as cc,
           pl.tier, pl.soonest, pl.reason,
           (select count(distinct t.owner_id)::int from public.trips t join public.profiles o on o.id = t.owner_id
             where t.city_id = pl.city_id and t.end_date >= current_date and o.status = 'active') as fans
      from places pl join public.cities ci on ci.id = pl.city_id
     order by pl.city_id, pl.tier)
    union all
    select 'interest', i.id, i.label, null, 4, null, 'You picked ' || i.label,
           (select count(*)::int from public.profile_interests x join public.profiles o on o.id = x.profile_id
             where x.interest_id = i.id and o.status = 'active')
      from public.profile_interests pi join me on pi.profile_id = me.id
      join public.interests i on i.id = pi.interest_id
  )
  select t.kind, t.topic_id, t.name, t.cc,
         coalesce((select count(*)::int from public.group_members gm where gm.group_id = g.id and gm.status = 'joined'), 0),
         t.fans, t.reason
    from topics t
    left join public.groups g on (t.kind = 'place' and g.club_city_id = t.topic_id) or (t.kind = 'interest' and g.club_interest_id = t.topic_id)
   where not exists (select 1 from public.group_members gm, me where gm.group_id = g.id and gm.profile_id = me.id)
   order by t.tier, t.soonest nulls last, t.fans desc, t.name
   limit 30
$$;
revoke all on function public.suggested_groups() from public, anon;
grant execute on function public.suggested_groups() to authenticated;
