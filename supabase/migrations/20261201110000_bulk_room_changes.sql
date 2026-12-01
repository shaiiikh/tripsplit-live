-- Bulk room changes in one transaction with one projector ping.
--
-- Resetting a room deletes every friend, payment and log row. With a version bump per row
-- that would send hundreds of Realtime pings at once (against the free plan's per-second
-- cap) and, done as separate calls, could leave a room half reset. `reset_room` does it
-- atomically: per-row bumps are switched off for the transaction, then the room is
-- updated once, which bumps the version and pings once. The seed slice reuses the switch.

create or replace function public.bump_room_version() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_room_id uuid := coalesce(new.room_id, old.room_id);
begin
  -- Set only inside server-side SQL functions such as reset_room; browsers cannot run SQL.
  if current_setting('tripsplit.bulk', true) = 'on' then
    return null;
  end if;
  if v_room_id is not null then
    update public.rooms set version = version + 1 where id = v_room_id;
  end if;
  return null;
end;
$$;

-- Deletes all people, payments and logs in a room, reopens it and restarts its 3-hour
-- clock. The trip setup and room code stay. Returns false if the room does not exist.
create function public.reset_room(p_room_id uuid) returns boolean
language plpgsql
set search_path = ''
as $$
begin
  perform 1 from public.rooms where id = p_room_id for update;
  if not found then
    return false;
  end if;

  perform set_config('tripsplit.bulk', 'on', true);
  delete from public.payments where room_id = p_room_id;
  delete from public.friends where room_id = p_room_id;
  delete from public.events where room_id = p_room_id;
  delete from public.ai_calls where room_id = p_room_id;
  delete from public.ai_results where room_id = p_room_id;
  perform set_config('tripsplit.bulk', 'off', true);

  update public.rooms
  set status = 'open',
      expires_at = now() + interval '3 hours',
      ai_calls_used = 0,
      ai_cooldown_until = null
  where id = p_room_id;
  return true;
end;
$$;

revoke execute on function public.reset_room(uuid) from public, anon, authenticated;
grant execute on function public.reset_room(uuid) to service_role;
