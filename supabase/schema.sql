-- Humanflare · Supabase. Cole no SQL Editor e execute uma vez.
-- Segurança: RLS ligado e SEM políticas. Só o backend (service_role) acessa. Nada fica exposto pela chave anon.

create table if not exists hf_kv (
  k text primary key,                       -- HMAC opaco da chave (nunca o nome real)
  v text not null,                          -- valor cifrado com AES-256-GCM (contadores são numéricos)
  updated_at timestamptz not null default now()
);
create table if not exists hf_used (j text primary key, at timestamptz not null default now());          -- tokens de uso único
create table if not exists hf_rl (id text not null, b bigint not null, n int not null default 0, at timestamptz not null default now(), primary key (id, b)); -- limite de requisições

alter table hf_kv enable row level security;
alter table hf_used enable row level security;
alter table hf_rl enable row level security;

create or replace function hf_incr(p_key text) returns bigint language plpgsql security definer set search_path = public as $$
declare r bigint;
begin
  insert into hf_kv(k, v) values (p_key, '1')
  on conflict (k) do update set v = ((hf_kv.v)::bigint + 1)::text, updated_at = now()
  returning (v)::bigint into r;
  return r;
end $$;

create or replace function hf_consume(p_jti text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if random() < 0.02 then delete from hf_used where at < now() - interval '1 day'; end if;
  insert into hf_used(j) values (p_jti) on conflict do nothing;
  return found;
end $$;

create or replace function hf_hit(p_id text, p_b bigint) returns int language plpgsql security definer set search_path = public as $$
declare v int;
begin
  if random() < 0.02 then delete from hf_rl where at < now() - interval '1 day'; end if;
  insert into hf_rl as r(id, b, n) values (p_id, p_b, 1)
  on conflict (id, b) do update set n = r.n + 1 returning n into v;
  return v;
end $$;

revoke all on function hf_incr(text), hf_consume(text), hf_hit(text, bigint) from public, anon, authenticated;
grant execute on function hf_incr(text), hf_consume(text), hf_hit(text, bigint) to service_role;
