-- =====================================================================
-- Gioco CEO: tabella delle partite salvate (Fase 2)
-- Da incollare in Supabase → SQL Editor → New query → Run.
-- Si può rieseguire senza danni: non cancella dati esistenti.
-- =====================================================================

-- 1. Tabella
create table if not exists public.partite (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome              text not null check (char_length(nome) between 1 and 80),
  stato_compresso   text not null check (octet_length(stato_compresso) < 4000000), -- tutto lo stato del gioco, compresso
  riepilogo         jsonb not null default '{}'::jsonb,  -- pochi dati leggibili per l'elenco (CEO, data di gioco...)
  versione_formato  int  not null default 1,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

comment on table  public.partite is 'Partite salvate del gioco CEO, una riga per carriera';
comment on column public.partite.stato_compresso is 'Stato completo del gioco compresso dal client';
comment on column public.partite.riepilogo is 'Dati leggeri per l''elenco partite; non contiene lo stato completo';

-- 2. Indice per l'elenco delle partite di un utente
create index if not exists partite_user_id_idx on public.partite (user_id, updated_at desc);

-- 3. Aggiornamento automatico di updated_at
create or replace function public.partite_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists partite_updated_at on public.partite;
create trigger partite_updated_at
  before update on public.partite
  for each row execute function public.partite_set_updated_at();

-- 4. Sicurezza: RLS attiva, ognuno vede e modifica solo le sue partite
alter table public.partite enable row level security;

drop policy if exists "partite_select_proprie" on public.partite;
create policy "partite_select_proprie" on public.partite
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "partite_insert_proprie" on public.partite;
create policy "partite_insert_proprie" on public.partite
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "partite_update_proprie" on public.partite;
create policy "partite_update_proprie" on public.partite
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "partite_delete_proprie" on public.partite;
create policy "partite_delete_proprie" on public.partite
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- 5. Permessi espliciti (nel progetto l'accesso automatico alle nuove tabelle è spento)
revoke all on table public.partite from anon, public;
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.partite to authenticated;
-- Supabase assegna per default anche questi permessi: TRUNCATE ignora l'RLS, quindi li togliamo
revoke truncate, references, trigger on table public.partite from authenticated;
