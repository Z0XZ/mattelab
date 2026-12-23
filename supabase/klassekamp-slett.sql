-- Klassekamp på mattelab.no: sletter gamle kamper av seg selv, også når ingen starter en ny kamp.
-- Kjør supabase/klassekamp.sql først. Lim så inn hele denne fila i SQL Editor i Supabase-prosjektet for mattelab, og
-- trykk Run. Fila kan kjøres på nytt.
--
-- Hver time slettes kampene som er eldre enn ett døgn, med kallenavnene og svarene. Den felles topplisten røres ikke.

create extension if not exists pg_cron;

create or replace function ml_kk_rydd() returns int
language plpgsql volatile security definer set search_path = public as $$
declare n int;
begin
  -- Spillerne og svarene slettes sammen med kampen (on delete cascade)
  delete from ml_kk_kamper where opprettet < now() - interval '1 day';
  get diagnostics n = row_count;
  return n;
end $$;

-- Nettsiden skal ikke kunne kalle denne
revoke all on function ml_kk_rydd() from public, anon, authenticated;

-- 17 minutter over hver hele time. Samme navn gir samme jobb, så den legges ikke inn to ganger.
select cron.schedule('ml_kk_rydd', '17 * * * *', 'select public.ml_kk_rydd()');

-- Rydd en gang med det samme
select ml_kk_rydd() as slettet_naa;

-- Kontroll: skal vise én rad med active = true
select jobname, schedule, active from cron.job where jobname = 'ml_kk_rydd';
