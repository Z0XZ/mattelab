-- Klassekamp på mattelab.no: en quiz i klassen. Læreren viser spørsmålene på tavla (klassekamp.html), elevene svarer
-- på mobilen (kamp.html) og får poeng for riktige svar og litt ekstra for fart.
-- Lim inn hele fila i SQL Editor i Supabase-prosjektet for mattelab og trykk Run. Fila kan kjøres på nytt.
--
-- Sikkerhet: Nettsiden får ikke lese tabellene direkte, bare kalle funksjonene ml_kk_*. Læreren styrer kampen med den
-- hemmelige nøkkelen fra ml_kk_ny. Elevene har bare et kallenavn og en tilfeldig id fra nettleseren.
-- Spørsmålene lages i lærerens nettleser og sendes hit ett og ett. Fasiten sendes først når læreren viser den, så elevenes
-- mobiler vet aldri svaret på forhånd. Poengene regnes ut her, ut fra tiden serveren registrerte svaret.
--
-- Personvern: Ingen IP-adresser eller nettleserinformasjon lagres. Kamper, kallenavn og svar slettes etter ett døgn.
-- Den felles topplisten har bare kallenavn, valgfri skole og poeng, og bare når eleven selv vil stå der.
-- Uheldige navn skjuler du i Table Editor: ml_kk_toppliste → kryss av i «skjult».
-- Eleven kan fjerne seg selv fra topplisten fra den samme nettleseren (ml_kk_mine og ml_kk_fjern_meg), og læreren kan
-- fjerne et navn fra sin egen kamp samme dag (ml_kk_fjern fjerner også raden på topplisten).

create table if not exists ml_kk_kamper (
  id uuid primary key default gen_random_uuid(),
  kode text unique not null,                          -- 5 tegn som elevene skriver inn
  hemmelig uuid not null default gen_random_uuid(),   -- bare lærerens nettleser har denne
  tittel text not null default '' check (char_length(tittel) <= 120),
  liste text check (liste ~ '^[a-z0-9-]{1,40}$'),     -- felles toppliste (standardkamp: 10 spørsmål, 20 sekunder), ellers null
  antall int not null check (antall between 1 and 30),
  tid int not null check (tid between 5 and 120),     -- sekunder per spørsmål
  fase text not null default 'venter' check (fase in ('venter', 'spm', 'fasit', 'slutt')),
  spm int not null default -1 check (spm between -1 and 29),
  tekst text check (char_length(tekst) <= 2000),      -- spørsmålet som vises (tekst med $…$)
  alt jsonb,                                          -- alternativene, 2–4 tekster
  fasit int check (fasit between 0 and 3),            -- settes først når læreren viser svaret
  spm_start timestamptz,
  opprettet timestamptz not null default now(),
  endret timestamptz not null default now()
);

create table if not exists ml_kk_spillere (
  kamp_id uuid not null references ml_kk_kamper on delete cascade,
  spiller uuid not null,                              -- tilfeldig id fra elevens nettleser, aldri vist til andre
  navn text not null check (char_length(navn) between 1 and 20),
  poeng int not null default 0,
  riktige int not null default 0,
  kom timestamptz not null default now(),
  primary key (kamp_id, spiller)
);
create unique index if not exists ml_kk_spillere_navn on ml_kk_spillere (kamp_id, lower(navn));

create table if not exists ml_kk_svar (
  kamp_id uuid not null references ml_kk_kamper on delete cascade,
  spm int not null,
  spiller uuid not null,
  valg int not null check (valg between 0 and 3),
  levert timestamptz not null default now(),
  poeng int,                                          -- settes når fasiten vises
  primary key (kamp_id, spm, spiller)
);

-- Den felles topplisten per standardkamp (for eksempel 1t-algebra). Slettes ikke automatisk.
create table if not exists ml_kk_toppliste (
  id uuid primary key default gen_random_uuid(),
  liste text not null check (liste ~ '^[a-z0-9-]{1,40}$'),
  navn text not null check (char_length(navn) between 1 and 20),
  skole text check (char_length(skole) <= 40),
  poeng int not null check (poeng between 0 and 10000),
  riktige int not null check (riktige between 0 and 30),
  antall int not null,
  kamp_id uuid not null,                              -- ingen fremmednøkkel: kampen slettes etter ett døgn
  spiller uuid not null,
  lagret timestamptz not null default now(),
  skjult boolean not null default false,              -- kryss av for å fjerne en rad fra topplisten
  unique (kamp_id, spiller)
);
create index if not exists ml_kk_toppliste_liste on ml_kk_toppliste (liste, poeng desc) where not skjult;

alter table ml_kk_kamper enable row level security;
alter table ml_kk_spillere enable row level security;
alter table ml_kk_svar enable row level security;
alter table ml_kk_toppliste enable row level security;

-- Tilstanden alle kan se. Fasiten er bare med etter at læreren har vist den.
create or replace function ml_kk_tilstand(k ml_kk_kamper) returns json language sql stable as $$
  select json_build_object(
    'kode', k.kode, 'tittel', k.tittel, 'liste', k.liste, 'antall', k.antall, 'tid', k.tid, 'fase', k.fase, 'spm', k.spm,
    'tekst', case when k.fase in ('spm', 'fasit') then k.tekst end,
    'alt', case when k.fase in ('spm', 'fasit') then k.alt end,
    'fasit', case when k.fase = 'fasit' then k.fasit end,
    'gjenstar', case when k.fase = 'spm' then greatest(0, k.tid - extract(epoch from now() - k.spm_start)) end,
    'spillere', (select count(*) from ml_kk_spillere s where s.kamp_id = k.id),
    'endret', k.endret)
$$;

-- Plassen til en spiller: 1 + antall med flere poeng
create or replace function ml_kk_plass(p_kamp uuid, p_poeng int) returns int language sql stable as $$
  select 1 + count(*)::int from ml_kk_spillere where kamp_id = p_kamp and poeng > p_poeng
$$;

-- Kampen med koden, eller feilmelding
create or replace function ml_kk_finn(p_kode text) returns ml_kk_kamper
language plpgsql stable security definer set search_path = public as $$
declare k ml_kk_kamper;
begin
  select * into k from ml_kk_kamper where kode = upper(btrim(coalesce(p_kode, ''))) and opprettet > now() - interval '1 day';
  if not found then raise exception 'Fant ingen klassekamp med koden %. Sjekk koden på tavla.', upper(btrim(coalesce(p_kode, ''))); end if;
  return k;
end $$;

-- Lærerens kamp (med den hemmelige nøkkelen), eller feilmelding
create or replace function ml_kk_laerer(p_kode text, p_hemmelig uuid) returns ml_kk_kamper
language plpgsql stable security definer set search_path = public as $$
declare k ml_kk_kamper;
begin
  select * into k from ml_kk_kamper where kode = upper(btrim(coalesce(p_kode, ''))) and hemmelig = p_hemmelig and opprettet > now() - interval '1 day';
  if not found then raise exception 'Kampen finnes ikke lenger. Start en ny.'; end if;
  return k;
end $$;

-- Ny kamp. p_liste er den felles topplisten (bare for standardkamper med 10 spørsmål og 20 sekunder), ellers null.
create or replace function ml_kk_ny(p_tittel text, p_antall int, p_tid int, p_liste text default null) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  a text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   -- uten 0/O og 1/I
  kd text; b bytea; i int; k ml_kk_kamper;
begin
  delete from ml_kk_kamper where opprettet < now() - interval '1 day';
  if (select count(*) from ml_kk_kamper where opprettet > now() - interval '10 minutes') > 300 then
    raise exception 'Det er startet veldig mange klassekamper akkurat nå. Prøv igjen om litt.';
  end if;
  if p_antall is null or p_antall not between 1 and 30 then raise exception 'En kamp har 1–30 spørsmål.'; end if;
  if p_tid is null or p_tid not between 5 and 120 then raise exception 'Tiden per spørsmål må være 5–120 sekunder.'; end if;
  if p_liste is not null and (p_liste !~ '^[a-z0-9-]{1,40}$' or p_antall <> 10 or p_tid <> 20) then
    raise exception 'Bare standardkamper (10 spørsmål, 20 sekunder) kan ha felles toppliste.';
  end if;
  loop
    b := uuid_send(gen_random_uuid()); kd := '';
    foreach i in array array[0, 1, 2, 3, 4] loop kd := kd || substr(a, 1 + get_byte(b, i) % 32, 1); end loop;
    exit when not exists (select 1 from ml_kk_kamper where kode = kd);
  end loop;
  insert into ml_kk_kamper (kode, tittel, antall, tid, liste) values (kd, left(coalesce(p_tittel, ''), 120), p_antall, p_tid, p_liste) returning * into k;
  return json_build_object('kode', k.kode, 'hemmelig', k.hemmelig, 'tilstand', ml_kk_tilstand(k));
end $$;

-- En elev blir med med et kallenavn. Samme spiller-id gir samme spiller igjen (for eksempel etter at siden lastes på nytt).
create or replace function ml_kk_bli_med(p_kode text, p_spiller uuid, p_navn text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare k ml_kk_kamper; n text := regexp_replace(btrim(coalesce(p_navn, '')), '\s+', ' ', 'g'); s ml_kk_spillere;
begin
  k := ml_kk_finn(p_kode);
  select * into s from ml_kk_spillere where kamp_id = k.id and spiller = p_spiller;
  if not found then
    if k.fase = 'slutt' then raise exception 'Kampen er slutt.'; end if;
    if n !~ '^[A-Za-z0-9ÆØÅæøåÄÖÜäöüÉéÈèÁáÍíÓóÚúÑñ ._-]{1,20}$' then
      raise exception 'Kallenavnet kan ha 1–20 bokstaver, tall, mellomrom, punktum og bindestrek.';
    end if;
    if exists (select 1 from ml_kk_spillere where kamp_id = k.id and lower(navn) = lower(n)) then
      raise exception 'Noen har allerede kallenavnet %. Velg et annet.', n;
    end if;
    if (select count(*) from ml_kk_spillere where kamp_id = k.id) >= 200 then raise exception 'Kampen er full.'; end if;
    insert into ml_kk_spillere (kamp_id, spiller, navn) values (k.id, p_spiller, n) returning * into s;
  end if;
  return ml_kk_status(p_kode, p_spiller);
end $$;

-- Det elevene henter hvert par sekund: tilstanden, og poengene og plassen sin. meg er null hvis læreren har fjernet eleven.
create or replace function ml_kk_status(p_kode text, p_spiller uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare k ml_kk_kamper; s ml_kk_spillere; v ml_kk_svar;
begin
  k := ml_kk_finn(p_kode);
  select * into s from ml_kk_spillere where kamp_id = k.id and spiller = p_spiller;
  if not found then return json_build_object('tilstand', ml_kk_tilstand(k), 'meg', null); end if;
  select * into v from ml_kk_svar where kamp_id = k.id and spm = k.spm and spiller = p_spiller;
  return json_build_object('tilstand', ml_kk_tilstand(k), 'meg', json_build_object(
    'navn', s.navn, 'poeng', s.poeng, 'riktige', s.riktige, 'plass', ml_kk_plass(k.id, s.poeng),
    'valg', v.valg, 'sist', case when k.fase = 'fasit' then coalesce(v.poeng, 0) end,
    'paListe', exists (select 1 from ml_kk_toppliste t where t.kamp_id = k.id and t.spiller = p_spiller)));
end $$;

-- Læreren viser et spørsmål. p_alt er alternativene (2–4 tekster). Fasiten sendes ikke før ml_kk_fasit.
create or replace function ml_kk_vis(p_kode text, p_hemmelig uuid, p_spm int, p_tekst text, p_alt jsonb) returns json
language plpgsql volatile security definer set search_path = public as $$
declare k ml_kk_kamper;
begin
  k := ml_kk_laerer(p_kode, p_hemmelig);
  if p_spm is null or p_spm not between 0 and k.antall - 1 then raise exception 'Ugyldig spørsmål.'; end if;
  if p_tekst is null or char_length(p_tekst) not between 1 and 2000 then raise exception 'Spørsmålet mangler eller er for langt.'; end if;
  if jsonb_typeof(p_alt) <> 'array' or jsonb_array_length(p_alt) not between 2 and 4
    or exists (select 1 from jsonb_array_elements(p_alt) e where jsonb_typeof(e) <> 'string' or char_length(e #>> '{}') not between 1 and 300) then
    raise exception 'Et spørsmål har 2–4 alternativer med høyst 300 tegn.';
  end if;
  update ml_kk_kamper set fase = 'spm', spm = p_spm, tekst = p_tekst, alt = p_alt, fasit = null, spm_start = now(), endret = now()
  where id = k.id returning * into k;
  return ml_kk_tilstand(k);
end $$;

-- En elev svarer. Det første svaret gjelder. Svar etter tiden (med to sekunders slingring for nettet) tas ikke imot.
create or replace function ml_kk_svar(p_kode text, p_spiller uuid, p_spm int, p_valg int) returns json
language plpgsql volatile security definer set search_path = public as $$
declare k ml_kk_kamper;
begin
  k := ml_kk_finn(p_kode);
  if not exists (select 1 from ml_kk_spillere where kamp_id = k.id and spiller = p_spiller) then raise exception 'Du er ikke med i kampen.'; end if;
  if k.fase <> 'spm' or k.spm <> p_spm or now() > k.spm_start + make_interval(secs => k.tid + 2) then
    raise exception 'Tiden er ute for dette spørsmålet.';
  end if;
  if p_valg is null or p_valg not between 0 and jsonb_array_length(k.alt) - 1 then raise exception 'Ugyldig svar.'; end if;
  insert into ml_kk_svar (kamp_id, spm, spiller, valg) values (k.id, k.spm, p_spiller, p_valg) on conflict do nothing;
  return json_build_object('valg', (select valg from ml_kk_svar where kamp_id = k.id and spm = k.spm and spiller = p_spiller));
end $$;

-- Læreren viser svaret. Poeng: 500 for riktig svar, og opptil 500 til etter hvor fort svaret kom.
create or replace function ml_kk_fasit(p_kode text, p_hemmelig uuid, p_fasit int) returns json
language plpgsql volatile security definer set search_path = public as $$
declare k ml_kk_kamper;
begin
  k := ml_kk_laerer(p_kode, p_hemmelig);
  if k.fase = 'spm' then
    if p_fasit is null or p_fasit not between 0 and jsonb_array_length(k.alt) - 1 then raise exception 'Ugyldig fasit.'; end if;
    update ml_kk_svar set poeng = case when valg = p_fasit
      then 500 + round(500 * greatest(0, 1 - extract(epoch from levert - k.spm_start) / k.tid))::int else 0 end
    where kamp_id = k.id and spm = k.spm;
    update ml_kk_spillere s set poeng = s.poeng + v.poeng, riktige = s.riktige + (case when v.poeng > 0 then 1 else 0 end)
    from ml_kk_svar v where v.kamp_id = k.id and v.spm = k.spm and v.spiller = s.spiller and s.kamp_id = k.id;
    update ml_kk_kamper set fase = 'fasit', fasit = p_fasit, endret = now() where id = k.id;
  end if;
  return ml_kk_resultat(p_kode, p_hemmelig);
end $$;

-- Kampen er slutt. Elevene ser plassen sin, og i en standardkamp kan de legge seg på den felles topplisten.
create or replace function ml_kk_slutt(p_kode text, p_hemmelig uuid) returns json
language plpgsql volatile security definer set search_path = public as $$
declare k ml_kk_kamper;
begin
  k := ml_kk_laerer(p_kode, p_hemmelig);
  update ml_kk_kamper set fase = 'slutt', endret = now() where id = k.id;
  return ml_kk_resultat(p_kode, p_hemmelig);
end $$;

-- Læreren fjerner en elev (for eksempel et uheldig kallenavn)
create or replace function ml_kk_fjern(p_kode text, p_hemmelig uuid, p_navn text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare k ml_kk_kamper; s uuid;
begin
  k := ml_kk_laerer(p_kode, p_hemmelig);
  delete from ml_kk_spillere where kamp_id = k.id and lower(navn) = lower(btrim(coalesce(p_navn, ''))) returning spiller into s;
  if s is not null then
    delete from ml_kk_svar where kamp_id = k.id and spiller = s;
    delete from ml_kk_toppliste where kamp_id = k.id and spiller = s;
  end if;
  return ml_kk_resultat(p_kode, p_hemmelig);
end $$;

-- Det læreren ser: tilstanden, fordelingen av svar på spørsmålet som vises, og alle spillerne med poeng.
create or replace function ml_kk_resultat(p_kode text, p_hemmelig uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare k ml_kk_kamper;
begin
  k := ml_kk_laerer(p_kode, p_hemmelig);
  return json_build_object(
    'tilstand', ml_kk_tilstand(k),
    'fasit', k.fasit,
    'fordeling', (select json_agg(coalesce((select count(*) from ml_kk_svar v where v.kamp_id = k.id and v.spm = k.spm and v.valg = i), 0) order by i)
                  from generate_series(0, greatest(coalesce(jsonb_array_length(k.alt), 0) - 1, 0)) i),
    'svart', (select count(*) from ml_kk_svar v where v.kamp_id = k.id and v.spm = k.spm),
    'spillere', coalesce((select json_agg(json_build_object('navn', s.navn, 'poeng', s.poeng, 'riktige', s.riktige) order by s.poeng desc, s.kom)
                 from ml_kk_spillere s where s.kamp_id = k.id), '[]'::json)
  );
end $$;

-- En elev legger seg på den felles topplisten etter en standardkamp. p_skole er valgfri.
create or replace function ml_kk_til_toppliste(p_kode text, p_spiller uuid, p_skole text default null) returns json
language plpgsql volatile security definer set search_path = public as $$
declare k ml_kk_kamper; s ml_kk_spillere; sk text := nullif(btrim(coalesce(p_skole, '')), '');
begin
  k := ml_kk_finn(p_kode);
  if k.liste is null then raise exception 'Denne kampen har ikke felles toppliste.'; end if;
  if k.fase <> 'slutt' then raise exception 'Vent til kampen er slutt.'; end if;
  select * into s from ml_kk_spillere where kamp_id = k.id and spiller = p_spiller;
  if not found then raise exception 'Du er ikke med i kampen.'; end if;
  if sk is not null and char_length(sk) > 40 then raise exception 'Skolenavnet kan ha høyst 40 tegn.'; end if;
  insert into ml_kk_toppliste (liste, navn, skole, poeng, riktige, antall, kamp_id, spiller)
  values (k.liste, s.navn, sk, s.poeng, s.riktige, k.antall, k.id, p_spiller) on conflict (kamp_id, spiller) do nothing;
  return json_build_object('liste', k.liste, 'plass',
    1 + (select count(*) from ml_kk_toppliste t where t.liste = k.liste and not t.skjult and t.poeng > s.poeng));
end $$;

-- Den felles topplisten: de 20 beste, alle tider eller de siste p_dager dagene
create or replace function ml_kk_toppliste(p_liste text, p_dager int default null) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('liste', p_liste, 'rader', coalesce(json_agg(r), '[]'::json)) from (
    select navn, skole, poeng, riktige, antall, lagret::date as dato from ml_kk_toppliste
    where liste = p_liste and not skjult and (p_dager is null or lagret > now() - make_interval(days => least(greatest(p_dager, 1), 3650)))
    order by poeng desc, lagret limit 20) r
$$;

-- Elevens egne rader på topplisten, ut fra spiller-id-ene i elevens nettleser (høyst 50 id-er)
-- p_spillere er en JSON-liste med id-er som tekst
create or replace function ml_kk_mine(p_spillere jsonb) returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', id, 'liste', liste, 'navn', navn, 'poeng', poeng, 'dato', lagret::date) order by lagret desc), '[]'::json)
  from ml_kk_toppliste where spiller::text in (
    select x from jsonb_array_elements_text(case when jsonb_typeof(p_spillere) = 'array' then p_spillere else '[]'::jsonb end) with ordinality as e(x, n) where n <= 50)
$$;

-- Eleven fjerner en av sine egne rader fra topplisten. Raden slettes helt.
create or replace function ml_kk_fjern_meg(p_spiller uuid, p_id uuid) returns json
language plpgsql volatile security definer set search_path = public as $$
declare n int;
begin
  delete from ml_kk_toppliste where id = p_id and spiller = p_spiller;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'Fant ikke resultatet. Det kan bare fjernes fra den samme nettleseren som la det til.'; end if;
  return json_build_object('fjernet', n);
end $$;

-- Hvilke topplister som har noen på seg
create or replace function ml_kk_lister() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('liste', liste, 'antall', n) order by liste), '[]'::json)
  from (select liste, count(*) as n from ml_kk_toppliste where not skjult group by liste) t
$$;

revoke all on ml_kk_kamper, ml_kk_spillere, ml_kk_svar, ml_kk_toppliste from anon, authenticated;
revoke all on function ml_kk_tilstand(ml_kk_kamper), ml_kk_plass(uuid, int), ml_kk_finn(text), ml_kk_laerer(text, uuid) from public, anon, authenticated;
revoke all on function ml_kk_ny(text, int, int, text), ml_kk_bli_med(text, uuid, text), ml_kk_status(text, uuid), ml_kk_vis(text, uuid, int, text, jsonb),
  ml_kk_svar(text, uuid, int, int), ml_kk_fasit(text, uuid, int), ml_kk_slutt(text, uuid), ml_kk_fjern(text, uuid, text), ml_kk_resultat(text, uuid),
  ml_kk_til_toppliste(text, uuid, text), ml_kk_toppliste(text, int), ml_kk_lister(), ml_kk_mine(jsonb), ml_kk_fjern_meg(uuid, uuid) from public;
grant execute on function ml_kk_ny(text, int, int, text), ml_kk_bli_med(text, uuid, text), ml_kk_status(text, uuid), ml_kk_vis(text, uuid, int, text, jsonb),
  ml_kk_svar(text, uuid, int, int), ml_kk_fasit(text, uuid, int), ml_kk_slutt(text, uuid), ml_kk_fjern(text, uuid, text), ml_kk_resultat(text, uuid),
  ml_kk_til_toppliste(text, uuid, text), ml_kk_toppliste(text, int), ml_kk_lister(), ml_kk_mine(jsonb), ml_kk_fjern_meg(uuid, uuid) to anon, authenticated;
