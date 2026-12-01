-- TripSplit Live schema: rooms, friends, payments, and the logs behind Engineer view.
--
-- Security model (docs/SPEC.md 4.3):
-- * RLS is on for every table.
-- * Browsers never write. Every write goes through server code (service role) after
--   zod validation, rate limits, room checks and the AI guard.
-- * The only policies let a signed-in friend read their OWN friend and payment rows.
-- * Other friends' data reaches phones and the projector only through the two
--   snapshot functions at the bottom, which return first names, emoji and amounts,
--   never device ids or auth ids, and which only the server may call.

-- Enums --------------------------------------------------------------------------

create type public.room_status as enum ('open', 'closed');
create type public.friend_status as enum ('pending', 'approved', 'hidden');
create type public.guard_label as enum ('clean', 'profanity', 'injection', 'personal_data', 'unchecked');
create type public.payment_method as enum ('jazzcash', 'easypaisa', 'sadapay', 'nayapay', 'bank_transfer');
create type public.event_kind as enum ('blocked', 'host');
create type public.event_reason as enum (
  'injection', 'profanity', 'personal_data', 'rate_limit', 'oversized_amount',
  'duplicate_device', 'room_full', 'room_closed', 'invalid_input'
);
create type public.ai_feature as enum ('guard', 'plan', 'nudge');
create type public.ai_provider as enum ('paranine', 'gemini');
create type public.ai_outcome as enum ('ok', 'repaired', 'fallback', 'blocked_output', 'error', 'timeout');
create type public.ai_result_status as enum ('running', 'done', 'failed');

-- Tables -------------------------------------------------------------------------

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null check (code ~ '^[0-9]{4}$'),
  destination text not null check (char_length(destination) between 1 and 40),
  -- Backstop for "no personal data": no long digit runs (Latin, Arabic or Urdu digits) or "@".
  constraint rooms_destination_no_personal_data check (destination !~ '[0-9٠-٩۰-۹]{5,}|@'),
  transport_pkr integer not null check (transport_pkr between 0 and 5000000),
  hotel_pkr integer not null check (hotel_pkr between 0 and 5000000),
  food_pkr integer not null check (food_pkr between 0 and 5000000),
  days smallint not null check (days between 1 and 7),
  months smallint not null check (months between 0 and 24),
  status public.room_status not null default 'open',
  ai_enabled boolean not null default true,
  ai_budget smallint not null default 10 check (ai_budget between 0 and 50),
  ai_calls_used smallint not null default 0 check (ai_calls_used >= 0),
  ai_cooldown_until timestamptz,
  -- Random channel name for the projector's Realtime ping; never shown to phones.
  realtime_topic text not null default replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
  version bigint not null default 1,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '3 hours',
  constraint rooms_total_at_least_one check (transport_pkr + hotel_pkr + food_pkr >= 1)
);
-- A code is reused only after its room is closed.
create unique index rooms_open_code_key on public.rooms (code) where status = 'open';

create table public.friends (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  -- The anonymous Supabase user (one browser session). Null only for seeded demo rows.
  user_id uuid references auth.users (id) on delete cascade,
  -- The app limits names to 20 graphemes; this is a generous backstop for emoji sequences.
  first_name text not null check (char_length(first_name) between 1 and 120),
  constraint friends_name_no_personal_data check (first_name !~ '[0-9٠-٩۰-۹]{5,}|@'),
  emoji text not null check (char_length(emoji) between 1 and 16),
  status public.friend_status not null default 'pending',
  guard_label public.guard_label not null,
  seeded boolean not null default false,
  joined_at timestamptz not null default now(),
  constraint friends_room_user_key unique (room_id, user_id),
  constraint friends_id_room_key unique (id, room_id),
  constraint friends_real_or_seeded check (seeded or user_id is not null)
);
create index friends_room_joined_idx on public.friends (room_id, joined_at, id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  friend_id uuid not null,
  user_id uuid references auth.users (id) on delete cascade,
  amount_pkr integer not null check (amount_pkr between 1 and 100000),
  method public.payment_method not null,
  idempotency_key uuid not null,
  created_at timestamptz not null default now(),
  -- A payment always belongs to a friend in the same room.
  constraint payments_friend_room_fkey foreign key (friend_id, room_id)
    references public.friends (id, room_id) on delete cascade,
  constraint payments_friend_key unique (friend_id, idempotency_key)
);
create index payments_room_idx on public.payments (room_id);

create table public.events (
  id bigint generated always as identity primary key,
  room_id uuid references public.rooms (id) on delete cascade,
  request_id uuid not null,
  kind public.event_kind not null,
  reason public.event_reason,
  action text check (action is null or char_length(action) <= 40),
  guard_label public.guard_label,
  -- Redacted text that is safe for the projector (SPEC 4.2): never a full blocked name.
  shown_as text check (shown_as is null or char_length(shown_as) <= 60),
  created_at timestamptz not null default now(),
  constraint events_blocked_has_reason check ((kind = 'blocked') = (reason is not null)),
  constraint events_host_has_action check ((kind = 'host') = (action is not null))
);
create index events_room_created_idx on public.events (room_id, created_at desc);

create table public.ai_calls (
  id bigint generated always as identity primary key,
  room_id uuid references public.rooms (id) on delete cascade,
  request_id uuid not null,
  trace_id uuid not null,
  feature public.ai_feature not null,
  provider public.ai_provider not null,
  model text not null check (char_length(model) <= 100),
  prompt_version text not null check (char_length(prompt_version) <= 40),
  attempt smallint not null default 1 check (attempt between 1 and 5),
  input_tokens integer check (input_tokens >= 0),
  output_tokens integer check (output_tokens >= 0),
  latency_ms integer not null check (latency_ms >= 0),
  schema_valid boolean not null,
  outcome public.ai_outcome not null,
  -- Estimated cost in PKR; null means a free tier.
  cost_pkr numeric(12, 6),
  provider_request_id text check (char_length(provider_request_id) <= 200),
  -- What was sent: exact messages for generator calls, redacted for guard calls.
  context jsonb not null check (pg_column_size(context) < 65536),
  created_at timestamptz not null default now()
);
create index ai_calls_room_created_idx on public.ai_calls (room_id, created_at desc);

create table public.ai_results (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  feature public.ai_feature not null check (feature <> 'guard'),
  idempotency_key uuid not null,
  trace_id uuid not null,
  status public.ai_result_status not null default 'running',
  output jsonb check (pg_column_size(output) < 65536),
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  constraint ai_results_room_key unique (room_id, idempotency_key)
);
-- One AI request at a time per room.
create unique index ai_results_one_running_idx on public.ai_results (room_id) where status = 'running';

create table public.rate_hits (
  bucket text not null check (char_length(bucket) <= 120),
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (bucket, window_start)
);

create table public.provider_health (
  provider public.ai_provider primary key,
  consecutive_failures smallint not null default 0,
  cooldown_until timestamptz,
  updated_at timestamptz not null default now()
);
insert into public.provider_health (provider) values ('paranine'), ('gemini');

create table public.host_sessions (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '12 hours'
);

-- Row Level Security -------------------------------------------------------------

alter table public.rooms enable row level security;
alter table public.friends enable row level security;
alter table public.payments enable row level security;
alter table public.events enable row level security;
alter table public.ai_calls enable row level security;
alter table public.ai_results enable row level security;
alter table public.rate_hits enable row level security;
alter table public.provider_health enable row level security;
alter table public.host_sessions enable row level security;

-- Browsers get no table privileges at all, except reading their own rows below.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
-- Future tables, sequences and functions start with no browser access either, so a later
-- migration that forgets RLS or adds a function cannot open a hole by default.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on functions from anon, authenticated;
alter default privileges for role postgres revoke execute on functions from public;
grant select on public.friends, public.payments to authenticated;

create policy friends_select_own on public.friends
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy payments_select_own on public.payments
  for select to authenticated
  using (user_id = (select auth.uid()));

-- Room rules enforced by the database ---------------------------------------------

-- Joining or approving needs an open, unexpired room (hiding is always allowed, so the
-- host can remove a name after closing), and fewer than 60 friends who are not hidden.
-- The room row is locked so two joins at the same moment cannot both take the last place.
create function public.enforce_friend_rules() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_room public.rooms;
  v_count integer;
begin
  select * into v_room from public.rooms where id = new.room_id for update;
  if new.status <> 'hidden' and (v_room.status <> 'open' or v_room.expires_at <= now()) then
    raise exception 'room_closed';
  end if;
  if new.status <> 'hidden' and (tg_op = 'INSERT' or old.status = 'hidden') then
    select count(*) into v_count
    from public.friends
    where room_id = new.room_id and status <> 'hidden' and id <> new.id;
    if v_count >= 60 then
      raise exception 'room_full';
    end if;
  end if;
  return new;
end;
$$;

create trigger friends_enforce_rules
  before insert or update of status on public.friends
  for each row execute function public.enforce_friend_rules();

-- Payments need an open, unexpired room and a friend who is not hidden. Both rows are
-- share-locked, so a close or hide committing at the same moment waits for this payment
-- or makes it fail; it can never slip in afterwards.
create function public.enforce_payment_rules() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_room public.rooms;
  v_friend_status public.friend_status;
begin
  select * into v_room from public.rooms where id = new.room_id for share;
  if v_room.status <> 'open' or v_room.expires_at <= now() then
    raise exception 'room_closed';
  end if;
  select status into v_friend_status from public.friends where id = new.friend_id for share;
  if v_friend_status = 'hidden' then
    raise exception 'friend_hidden';
  end if;
  return new;
end;
$$;

create trigger payments_enforce_rules
  before insert on public.payments
  for each row execute function public.enforce_payment_rules();

-- Records a payment exactly once. A replayed idempotency key, or the same amount and
-- method from the same friend within 10 seconds (two tabs), returns the earlier payment.
create function public.record_payment(
  p_room_id uuid,
  p_friend_id uuid,
  p_user_id uuid,
  p_amount_pkr integer,
  p_method public.payment_method,
  p_idempotency_key uuid
) returns table (payment_id uuid, duplicate boolean)
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not exists (
    select 1 from public.friends
    where id = p_friend_id and room_id = p_room_id and user_id = p_user_id
  ) then
    raise exception 'not_your_row';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_friend_id::text, 0));

  select p.id into v_id from public.payments p
  where p.friend_id = p_friend_id and p.idempotency_key = p_idempotency_key;
  if v_id is not null and not exists (
    select 1 from public.payments p
    where p.id = v_id and p.amount_pkr = p_amount_pkr and p.method = p_method
  ) then
    -- Same key, different payment: a client bug or tampering, never a silent success.
    raise exception 'idempotency_mismatch';
  end if;
  if v_id is null then
    select p.id into v_id from public.payments p
    where p.friend_id = p_friend_id
      and p.amount_pkr = p_amount_pkr
      and p.method = p_method
      and p.created_at > now() - interval '10 seconds'
    order by p.created_at desc
    limit 1;
  end if;
  if v_id is not null then
    return query select v_id, true;
    return;
  end if;

  insert into public.payments (room_id, friend_id, user_id, amount_pkr, method, idempotency_key)
  values (p_room_id, p_friend_id, p_user_id, p_amount_pkr, p_method, p_idempotency_key)
  returning id into v_id;
  return query select v_id, false;
end;
$$;

-- Counts one hit in a fixed time window and says whether it is still within the limit.
create function public.hit_rate_limit(p_bucket text, p_window_seconds integer, p_limit integer)
returns boolean
language sql
set search_path = ''
as $$
  insert into public.rate_hits as r (bucket, window_start)
  values (
    p_bucket,
    to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds)
  )
  on conflict (bucket, window_start) do update set hits = r.hits + 1
  returning r.hits <= p_limit;
$$;

-- Live updates: version bump and projector ping -------------------------------------

-- Every change to a room's data bumps the room version. Phones compare versions to
-- skip unchanged polls.
create function public.bump_room_version() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_room_id uuid := coalesce(new.room_id, old.room_id);
begin
  if v_room_id is not null then
    update public.rooms set version = version + 1 where id = v_room_id;
  end if;
  return null;
end;
$$;

create trigger friends_bump_version after insert or update or delete on public.friends
  for each row execute function public.bump_room_version();
create trigger payments_bump_version after insert or update or delete on public.payments
  for each row execute function public.bump_room_version();
-- Rate-limit events skip the bump: a flood of rejected requests must not turn into a
-- flood of room updates and pings. They appear on the projector's next refresh.
create trigger events_bump_version after insert on public.events
  for each row when (new.reason is distinct from 'rate_limit')
  execute function public.bump_room_version();
create trigger ai_calls_bump_version after insert on public.ai_calls
  for each row execute function public.bump_room_version();
create trigger ai_results_bump_version after insert or update on public.ai_results
  for each row execute function public.bump_room_version();

create function public.bump_own_version() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.version = old.version then
    new.version := old.version + 1;
  end if;
  return new;
end;
$$;

create trigger rooms_bump_version before update on public.rooms
  for each row execute function public.bump_own_version();

-- After any room change, send a payload-free ping on the room's random broadcast topic.
-- The projector then fetches a fresh snapshot from a host-only endpoint, so no room data
-- ever travels over Realtime.
create function public.ping_room() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform realtime.send(
    jsonb_build_object('version', new.version),
    'changed',
    'room:' || new.realtime_topic,
    false
  );
  return null;
end;
$$;

create trigger rooms_ping after insert or update on public.rooms
  for each row execute function public.ping_room();

-- Read paths (SPEC 4.3) ------------------------------------------------------------

-- What every member of a room may see: the trip setup and the approved friends' first
-- names, emoji and amounts. No row ids, device ids or auth ids.
create function public.room_public_state(p_room_id uuid) returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'version', r.version,
    'code', r.code,
    'destination', r.destination,
    'transport_pkr', r.transport_pkr,
    'hotel_pkr', r.hotel_pkr,
    'food_pkr', r.food_pkr,
    'days', r.days,
    'months', r.months,
    'status', case when r.status = 'open' and r.expires_at > now() then 'open' else 'closed' end,
    'expires_at', r.expires_at,
    'friends', coalesce((
      select jsonb_agg(jsonb_build_object(
        'first_name', f.first_name,
        'emoji', f.emoji,
        'paid_pkr', coalesce(p.paid, 0),
        'last_method', p.last_method
      ) order by f.joined_at, f.id)
      from public.friends f
      left join lateral (
        select sum(pp.amount_pkr)::integer as paid,
               (array_agg(pp.method order by pp.created_at desc))[1] as last_method
        from public.payments pp where pp.friend_id = f.id
      ) p on true
      where f.room_id = r.id and f.status = 'approved'
    ), '[]'::jsonb)
  )
  from public.rooms r
  where r.id = p_room_id;
$$;

-- The host's moderation tray adds names waiting for approval, with the guard label and
-- the friend row id the approve and hide buttons need. Still no device or auth ids.
create function public.room_pending_friends(p_room_id uuid) returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'friend_id', f.id,
    'first_name', f.first_name,
    'emoji', f.emoji,
    'guard_label', f.guard_label,
    'joined_at', f.joined_at
  ) order by f.joined_at, f.id), '[]'::jsonb)
  from public.friends f
  where f.room_id = p_room_id and f.status = 'pending';
$$;

-- Only server code (service role) may call these functions.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
