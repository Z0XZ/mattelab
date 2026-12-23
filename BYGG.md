# Byggeskriptet (`bygg.py`)

Byggeskriptet lager hele nettstedet i `docs/` fra `kilde/`, `statisk/` og `data/`. Det trenger Python 3.9 eller nyere, Node (for KaTeX) og LuaLaTeX (for elevark), men ingen Python-pakker. LuaLaTeX følger med TeX Live / MacTeX, og elevarkene bruker bare pakker og skrifter derfra (TeX Gyre Pagella og Heros).

```sh
python3 bygg.py            # bygg
python3 bygg.py --sjekk    # tørrkjøring: lister nye, endrede og foreldede filer, skriver ingenting
python3 bygg.py --rydd     # bygg, og flytt filer som ikke lenger lages til .bygg-backup/<tid>/
python3 bygg.py --overskriv  # bygg selv om filer i docs/ er endret for hånd (de kopieres først til .bygg-backup/)
```

Skriptet skriver bare filer som faktisk er endret. Det sletter aldri noe uten `--rydd`, og da flyttes filene til en sikkerhetskopi.

**Ikke rediger filene i `docs/`.** De lages på nytt fra `kilde/` hver gang. Hver side har en kommentar øverst som sier hvilken kildefil den lages fra (forsiden: `kilde/sider/index.html`). Skriptet husker et fingeravtrykk av hver fil det skriver (`.bygg-cache/skrevet.json`). Er en fil i `docs/` endret for hånd siden forrige bygg, stopper bygget og sier hvilken kildefil endringen hører hjemme i.

## Kildefiler

En kildefil er HTML med et hode øverst:

```html
---
tittel: Andregradsfunksjonen
beskrivelse: Kort tekst til oversikten og søkemotorer.
type: utforsker              # utforsker | opplegg | kortsett | ovelse | tavle | side (standard)
fag: 1T, R1                  # fra data/temaer.json
tema: funksjoner, likninger  # id-er fra data/temaer.json
skript: utforskere/andregrad.js   # relativt til statisk/js/
ikon: lineaer                # nøkkel i data/ikoner.json (valgfritt, standard er filnavnet)
meny: utforskere             # hvilket menypunkt som er aktivt (valgfritt)
oppsett: forside             # bare forsiden: innholdet pakkes ikke inn i <section class="side">
rekkefolge: 3                # kortsett, øvinger, tavleoppgaver og opplegg: plass i oversikten (rekkefølgen i faget)
varighet: 90                 # bare undervisningsopplegg: 45, 90 eller 135 minutter
---
<p class="ingress">…</p>
```

Vanlige sider pakkes inn i `<section class="side"><div class="ramme">…</div></section>`, som på fysikklab.no. For `type: utforsker` og `type: opplegg` legger skriptet selv til brødsmuler («Utforskere / 1T · Funksjoner») og overskriften.

## Fag, områder og temaer

`data/temaer.json` har fagene (med trinn), områdene og temaene. Et tema hører til ett område og ett eller flere fag. Hver kildefil og hver oppgavetype (`statisk/js/oppgavetyper/*.js`) har `fag` og `tema`, og bygget stopper hvis et fag eller tema ikke finnes, eller hvis et tema ikke finnes i noen av fagene til ressursen. Nye fag og trinn, for eksempel 1P, 2P eller 8.–10. trinn, legges til her.

Menyen har tre valg: Tema, Til læreren (`kilde/sider/laerer.html`) og Opplegg. «Til læreren» er en samleside for verktøyene, ordnet etter hva læreren skal gjøre: i timen, lag eget materiell, kartlegg og følg opp, planlegg, og korte oppskrifter. «Om» og personvern står i bunnteksten.

- `tema/index.html` (`kilde/tema/index.html`, `{{temaoversikt}}`) viser temaene i områdene, med hvor mye som finnes i hvert.
- `tema/<id>.html` lages av bygget, én per tema, uten kildefil. Siden har knapper til oppgavegeneratoren og aktivitetssiden (`?tema=<id>`), alle ressursene i temaet etter type og kompetansemålene de er koblet til.
- Utforskere, kortsett, øvinger og tavleoppgaver har brødsmulen «Tema / <tema> · <fag>». Opplegg har «Opplegg / …».
- På sider med `data-fagstyrt` skjuler `felles.js` det som ikke hører til faget i menyen (elementer med `data-fag`).
- Forsiden har «Hva vil du gjøre i dag?» med fire valg, og fagkortene leder til `tema/index.html?fag=…`.
- Oppgavegeneratoren og aktivitetssiden er bygd likt: temaknapper i steg 1 (lista over oppgavetyper under «Velg oppgavetyper selv»), arket ved siden av innstillingene og en fast knapperad nederst. Begge tar `?tema=`, generatoren også `?type=` og `?visning=` (et ark), aktivitetssiden `?type=` og `?aktivitet=`.
- Ferdige kortsett og tavleoppgaver med en variant i verktøyene har `<p class="lag-flere">` med lenke til verktøyet.
- Sider som har flyttet, bruker `skript: videre.js` og `<p data-videre="ny.html">` (for eksempel `lag.html` → `laerer.html`).

## Klar for 1T (grunnlaget)

`klar-for-1t.html` (`statisk/js/klar-for-1t.js`) er en kartlegging for elever som mangler grunnlag fra mellomtrinnet og ungdomsskolen.

- Innholdet er åtte oppgavetyper i `statisk/js/oppgavetyper/grunnlag.js` (fag `GR`, «Grunnlag»): tall og regnerekkefølge, brøk, prosent og forhold, potenser, algebra, likninger, lineære funksjoner, og areal, Pytagoras og formlikhet. Hver har fire steg (innstillingen `steg`), og `lagSteg(n, r)` gir en oppgave på et bestemt steg. Typene virker også i generatoren, sprinten og på elevsiden.
- Kartleggingen (`statisk/js/grunnlag/kartlegging.js`) starter på steg 2 i hver del. Et riktig svar gir et steg opp, og to feil på samme steg avslutter delen eller går ned til steg 1. Det gir 24–32 oppgaver.
- Resultatet viser hva eleven kan per del, typiske feil fra svarene og lenker til øving på riktig steg (`oppgavesett.html` med én type og ett steg).
- Etter kartleggingen får eleven «Din vei til 1T» med en anbefalt rekkefølge (`grunnlag/fremdrift.js`, `anbefalt`): algebra og likninger først, så potenser, brøk og funksjoner. Mangler grunnlaget i tall eller brøk, kommer det først.
- Øvingen på et steg har en kort forklaring (`grunnlag/forklaringer.js`), eksempler med løsningen ett steg om gangen, hint (tipset og så løsningen ett steg om gangen) og forklaring av typiske feil. Bare svar på første forsøk uten hint teller mot mestring, og et steg er mestret med 4 riktige av de 5 siste. Hver fjerde oppgave er repetisjon fra et steg eleven har mestret før.
- Hver del har et sjekkpunkt (5 oppgaver fra steg 2–4, bestått med 4). «Klar for 1T»-testen har steg 3 og 4 fra alle delene (16 oppgaver, bestått med 13).
- Koden er `MLG2:<dato>:<kartlagt>:<nå (5 = ferdig)>:<test>:<typiske feil>:<navn>`. Typiske feil er `<del><steg><nøkkel>`, der nøkkelen er en hash av forklaringen uten tall (`feilNokkel`). `grunnlag/ordbok.js` finner forklaringen igjen ved å trekke oppgaver fra alle stegene. Den samme koden lar eleven fortsette på en annen maskin. MLG1-koder fra den første versjonen leses fortsatt.
- Lærersiden `klar-for-1t-laerer.html` leser kodene (også en hel chat), grupperer dem per elev og viser stegene, utviklingen, de typiske feilene i klartekst, hva som er viktigst nå, og lenker til øving (`klar-for-1t.html?ov=<id>&steg=<n>`) og arbeidsark. Feltet «Navn» skriver navnet inn i kodene i tekstfeltet (`:Navn`, mellomrom blir `_`), så koder uten navn kan slås sammen med senere koder. Fremgangen vises som en figur (`.kl-rapport`): en rute per steg, heltrukket for kartleggingen og stripete for stegene som er mestret siden. «Skriv ut fremgangen» setter `body.kl-skriver`, `.kl-sti` på foreldrene og `.kl-valgt` på eleven, og skriver ut bare figuren og de neste målene, uten typiske feil, tabell og lenker. Figuren, navnefeltet og utskriften ligger i `statisk/js/lop/rapport.js` og brukes også av klasseoversikten for kartleggingen i 1T (under «Hver elev»), med «nivå» i stedet for «steg» og ett til tre nivåer per emne.
- Alt lagres bare i elevens nettleser.
- Bygget leser typene i `grunnlag.js` fra `lagType({ id, tittel, tema })`.
- Rettingen godtar enheter etter tallet (`25 %`, `480 kr`, `10 cm`), og `forkortet: true` i fasiten krever en forkortet brøk.

Hjelpefiler i `statisk/js/oppgavetyper/` som ikke er oppgavetyper, skal ha navn som starter med «hjelp» (`hjelp.js`, `hjelp-fortegn.js`). `bygg.py` hopper over dem når den leser oppgavetypene.

## Oppgavegeneratoren (siden)

- Valgene står til venstre og arket til høyre. Under 900 px er de to faner (`data-vis` på `#gen`). Panelet til venstre rulles for seg, så arket alltid er synlig.
- Et tema åpner lista over oppgavetypene. Ingenting legges i settet før læreren krysser av eller trykker «Velg alle». `?tema=…` fra temasidene legger fortsatt inn hele temaet.
- Oppgavene tegnes bare på arket. «Vis svarene her» legger `.ark-svar` under hver oppgave på skjermen, aldri på utskriften. `data-blokk` på oppgavene er plassen til oppgavetypen i settet.
- Etter en endring i utseendet: `python3 bygg.py && node verktoy/skjermbilder.mjs`, og sjekk høyden på bildene i veiledningen.

## Testene

- `npm test` kjører alt. `node tester/del.mjs` viser delene, og `node tester/del.mjs 16 21` kjører bare dem. Delene kan kjøres samtidig i hvert sitt vindu.
- `tester/elevsvar.mjs` er en liste med svar slik elever skriver dem. Får en elev galt på et riktig svar, legger du svaret til der først, og retter så `sprint/retting.js`.

## Kartlegging i 1T og R1

Læreren velger «Kartlegging» i steg 3 i oppgavegeneratoren. Elevene får `kartlegging.html?h=…` (`statisk/js/kartlegging.js`), og læreren åpner `kartlegging-oversikt.html?h=…` (`statisk/js/kartlegging-oversikt.js`) med lenken «Klasseoversikt».

- Den felles motoren for «Klar for 1T» og kartleggingen er `statisk/js/lop/`: `motor.js` (kartleggingen, fremdriften, mestringen, sjekkpunktene og ordboka for typiske feil) og `side.js` (siden, med de samme id-ene `gr-*` på begge sidene). `klar-for-1t.js` og `kartlegging.js` gir bare innholdet og tekstene.
- Nivåene står i `lop/nivaer1t.js` (1T) og `lop/nivaerr1.js` (R1): hvilke varianter av hver oppgavetype som hører til nivå 1–3, en kort forklaring til hvert nivå, og forkunnskapen. I 1T er forkunnskapen en del i «Klar for 1T» (`{ del, steg }`), i R1 en lenke til et tema fra 1T (`{ href, tekst }`). Bare varianter med automatisk fasit er med. Typer som er i begge fag (for eksempel derivasjonsregler), har egne nivåer i hvert fag.
- `lop/emner.js` gjør hver type i settet til et emne. Valgene for «Kartlegging» i generatoren er lengden (kort: høyst 8 emner, omtrent et kvarter; lang: høyst 20 emner, opp mot 45 minutter) og faget nivåene hentes fra (standard: R1 når settet har en type som bare er i R1, ellers 1T). Valgene kommer med i elevlenken bare når de ikke er standard, så eldre lenker og koder er de samme.
- Koden er `MLT1:<sett>:<dato>:<kartlagt>:<nå>:<sluttsjekk>:<typiske feil>:<navn>` (`lop/kode1t.js`). sett er fingeravtrykket av lenken, så klasseoversikten bare tar med koder fra den samme kartleggingen. Kartlagt og nå har ett siffer per emne (opptil 20). I de typiske feilene er emnet ett tegn i base 36 (0–9, så a–j), så koder med høyst ti emner er som før.
- Klasseoversikten viser elevene og emnene, typiske feil som går igjen og grupper per emne med lenker til arbeidsark og øving på riktig nivå.
- Nivåene bruker bare varianter som rettes automatisk. Varianter uten fasit (for eksempel nullpunktene til en andregradsfunksjon) er ikke med. Typer med `apen: true` kan ikke kartlegges. Trigonometri og derivasjon kommer senere.

- «Klar for R1» er en ferdig oppstilling: `oppgavegenerator.html?oppsett=klar-for-r1` (FERDIGE i `statisk/js/oppgavegenerator.js`) gir en lang kartlegging med 20 typer fra 1T og nivåer for 1T. Lenken står under «Til læreren».

## Klassekamp (Supabase)

Klassekamp er en quiz i klassen: læreren styrer fra `klassekamp.html` (`statisk/js/klassekamp.js`), elevene svarer på `kamp.html` (`statisk/js/kamp.js`), og den felles topplisten står på `toppliste.html`. Det er det eneste på mattelab.no som bruker en server.

- Tiden per spørsmål bestemmer hvilke spørsmål som kommer. `statisk/js/klassekamp/tider.js` har en minstetid (10, 20, 30, 60 eller 120 sekunder) for hver variant av hver oppgavetype. Kampen trekker bare varianter elevene rekker. Tallene er anslag og kan endres fritt. En ny oppgavetype eller variant må inn i lista, ellers feiler testen. Et tema har standardkamp når det gir 10 ulike spørsmål på 20 sekunder. Sett fra oppgavegeneratoren filtreres ikke, men siden sier fra når noe trenger mer tid.
- Korte spørsmål til 10 og 20 sekunder ligger i oppgavetypene «… i hodet» (`statisk/js/oppgavetyper/*-i-hodet.js`), med felles hjelp i `hjelp-hode.js`. De virker også i generatoren og sprinten. En ny variant er én funksjon som gir tekst, svar, fasit, typiske feil og en egen kontroll (`stemmer`).
- Serveren er et eget Supabase-prosjekt for mattelab (ikke det samme som fysikklab). Databasen er `supabase/klassekamp.sql`: tabellene `ml_kk_*` og funksjonene som nettsiden kaller. Nettsiden kan ikke lese tabellene direkte.
- Spørsmålene lages i lærerens nettleser (`statisk/js/klassekamp/sporsmal.js`): flervalg med typiske feil, uten figurer. Serveren får ett spørsmål om gangen uten fasit. Fasiten sendes når læreren viser svaret, og serveren gir poengene: 500 for riktig og opptil 500 for fart.
- Standardkamper (10 spørsmål, 20 sekunder, fra et tema) kan ha felles toppliste, med navn som `1t-algebra`. Kamper fra generatoren (`?h=…`) har det ikke.
- Kamper, kallenavn og svar slettes etter ett døgn: når noen starter en ny kamp, og hver time av jobben i `supabase/klassekamp-slett.sql` (pg_cron). Topplisten slettes ikke. Kryss av i `skjult` i Table Editor for å fjerne en rad.
- Eleven kan fjerne sine egne rader fra topplisten under «Dine resultater» på `toppliste.html` (`ml_kk_mine` og `ml_kk_fjern_meg`, med spiller-id-ene i nettleseren). Læreren kan fjerne et navn samme dag fra resultatet på tavla (`ml_kk_fjern` sletter også raden på topplisten). Etter en endring i `supabase/klassekamp.sql` må fila kjøres på nytt i SQL Editor.

Slik settes det opp:

1. Lag et nytt prosjekt på supabase.com.
2. Lim inn hele `supabase/klassekamp.sql` i SQL Editor og trykk Run. Fila kan kjøres på nytt etter endringer. Gjør så det samme med `supabase/klassekamp-slett.sql`.
3. Fyll inn Project URL og publishable key (eller anon key) øverst i `statisk/js/klassekamp/api.js`. Bruk aldri service_role-nøkkelen.
4. Bygg (`python3 bygg.py`).

Et gratisprosjekt i Supabase kan bli satt på pause etter en tid uten bruk. Da sier `klassekamp.html` at Klassekamp ikke svarer. Logg inn på supabase.com, åpne prosjektet og start det igjen.

Testene kjører den samme SQL-fila i PGlite (PostgreSQL i Node) og sender sidenes kall dit, så de trenger ikke nett eller Supabase.

## Formler

Skriv `$…$` for formler i teksten og `$$…$$` for formler på egen linje. Formlene tegnes med KaTeX **når siden bygges**, så de vises også uten JavaScript. Skriv `\$` for et vanlig dollartegn. Bruk `{,}` for desimalkomma i formler, for eksempel `$0{,}5$`. Resultatene mellomlagres i `.bygg-cache/`.

## Plassholdere

| Plassholder | Blir til |
|---|---|
| `{{rot}}` | Relativ sti til rota (`""` eller `"../"`) – bruk i alle interne lenker |
| `{{filter}}` | Filterpanel (fag, temaknapper, søk) |
| `{{liste:utforsker}}`, `{{liste:opplegg}}` | Kort med ikon, gruppert i temablokker (etter første tema) |
| `{{liste:varierende}}` | Kortsett, øvinger og tavleoppgaver, én blokk per type |
| `{{kortsett}}` | Kortene, knappene og lenkene til PDF-ene. Påkrevd på `type: kortsett` |
| `{{tavlestyring}}` | Knappene over tavleoppgavene (forrige, neste, vis alle, fullskjerm) |
| `{{elevark}}` | Knapp for å laste ned elevarket (PDF) og LaTeX-kilden. Påkrevd på utforskere med oppgaver |
| `{{figurverktoy}}` | Knapperaden under figuren: vis hele grafen, zoom, standardvindu, tilbakestill, last ned PNG/SVG, kopier lenke |
| `{{figurverktoy:enkel}}` | Samme uten zoom og vindusknapper, for figurer uten koordinatsystem |
| `{{fagkort}}` | De to store fagkortene på forsiden, med temaer og antall utforskere |
| `{{katalog}}` | Kompetansemålene, koblingene og ressursene som JSON i siden (brukes av oppgavegeneratoren) |
| `{{kompetansemaal}}` | Kompetansemålene med koblinger (lærersiden) |
| `{{maal:1T:3,9}}` | Kompetansemålene med disse numrene, sitert ordrett fra `data/kompetansemaal.json` |
| `{{liste:opplegg}}` | Undervisningsoppleggene, én blokk per fag, i rekkefølgen fra `rekkefolge` |

## Kontroller

Bygget stopper med en feilmelding hvis
- hodet mangler tittel eller beskrivelse, eller har ukjent fag, tema eller skript
- en formel har feil i TeX
- en intern lenke peker på en fil som ikke finnes
- `data/koblinger.json` viser til et mål eller en ressurs som ikke finnes

## Skjermbilder i veiledningen

Bildene i `kilde/sider/veiledning-oppgavegenerator.html` tas av siden selv med `verktoy/skjermbilder.mjs`. De lagres som WebP i `statisk/bilder/veiledning/`. Kjør skriptet på nytt når generatoren endrer utseende:

```
python3 bygg.py && node verktoy/skjermbilder.mjs && python3 bygg.py
```

Skriptet krever Chrome og `cwebp` (`brew install webp`). Tallene er tilfeldige, så bildene blir litt ulike hver gang. QR-koden skjules, fordi den peker til testtjeneren. Navnene i klasseoversikten er oppdiktet.

## Elevark (PDF)

For hver utforsker med `<section class="oppgaver">` lager skriptet et elevark i `docs/elevark/<navn>.pdf`, og LaTeX-kilden i `docs/elevark/<navn>.tex`. Koden ligger i `verktoy/elevark.py`.

- Oppgavene hentes fra kildefila. Alt inne i `<details>` (løsningsforslagene) hoppes over, så elevarket har aldri fasit.
- Formler i `$…$` og `$$…$$` går rett over i LaTeX. Skriv derfor variabler i oppgavetekst og lenketekst som formler (`$a = 1$`), ikke som vanlig tekst.
- Arket har navnelinje, QR-kode og adresse til utforskeren, og skriveplass etter hvert steg (se `SVARPLASS`).
- PDF-en mellomlagres i `.bygg-cache/elevark/` etter sjekksummen til LaTeX-koden. Den kompileres bare når oppgavene endres, og fast tidsstempel gjør at samme kilde gir nøyaktig samme fil.
- Mangler lualatex, beholdes den forrige PDF-en i `docs/` med en advarsel. Finnes ingen, stopper bygget.
- Bygget stopper hvis LaTeX feiler, eller hvis et tegn mangler i skriften.

## Kortsett

Et kortsett er to filer i `kilde/varierende/`: siden (`<navn>.html`, `type: kortsett`, med `{{kortsett}}`) og kortene (`<navn>.py`). Se forklaringen øverst i `verktoy/kortsett.py`. Kort fortalt:

```python
from kortsett import kort
from kortfigurer import Brok, Brikker, Parabel

KODE = "K5"                 # står på hvert utskrevne kort, for eksempel K5-07
TYPE = "grupper"            # grupper | sorter | ordne
STORRELSE = 2               # grupper: antall kort per gruppe
OPPGAVE = "Finn to og to uttrykk som er like."
GRUPPER = [[kort("$(a + b)^2$", verdi=lambda a, b: (a + b) ** 2), kort("$a^2 + 2ab + b^2$", verdi=lambda a, b: a*a + 2*a*b + b*b)], …]
FASITNOTAT = "Tips til læreren i fasiten."
```

- **Kontroll:** Alle kort i en gruppe må ha samme verdi, og to grupper kan ikke ha samme verdi. Verdien er et tall, en brøk (`Fraction`) eller en funksjon. Funksjoner sammenlignes eksakt i faste brøkpunkter. Figurer (`Brok`, `Brikker`, `Parabel`) regner ut verdien selv. Bygget stopper hvis noe ikke stemmer.
- **Sortering:** `KATEGORIER = [("id", "Navn"), …]` og `kort(..., riktig=["id"], kommentar="…")`. Flere lovlige bokser er lov. Kommentaren vises etter «Sjekk» og står i fasiten.
- **Rekkefølge:** `kort(..., verdi=…)`. Ingen to kort kan ha samme verdi.
- **Utskrift:** `docs/kortsett/<navn>.pdf` (A4, 3 × 6 kort med stiplede klippelinjer, kode i hjørnet og en rad blanke kort) og `docs/kortsett/<navn>-fasit.pdf`. LaTeX-kildene ligger ved siden av. Stokkingen er fast (frø = koden), så nummeret på skjermen og på papiret er det samme.
- Skriptet `kortsett.js` legges til automatisk. Det lager kortbordet: bunken (til venstre, eller som en stripe nederst på mobil) og brettet med plasser eller bokser. Kortene kan dras, eller velges med trykk og legges med et nytt trykk.

## Undervisningsopplegg

Et opplegg (`type: opplegg` i `kilde/opplegg/`) har `varighet:` og en tidsplan:

```html
<ol class="tidsplan">
<li class="tidsdel" data-min="10">
  <h3>Oppstart: …</h3>
  <p class="tidsdel-form">Hele klassen · tavle</p>
  <div class="rolle"><strong>Læreren</strong><div>…</div><strong>Elevene</strong><div>…</div></div>
  <details><summary>Svar og spørsmål</summary><div>…</div></details>
</li>
…
</ol> <!-- /tidsplan -->
```

- Bygget stopper hvis minuttene ikke summerer til varigheten.
- Skriptet setter inn klokkeslett («10–25 min») i hver del og lager tidslinja over planen.
- Oppgavene står i `<section class="oppgaver">` som på utforskerne, men med deloppgaver: `<span class="fase a">a</span>`. Elevarket får «a)», «b)» og så videre.
- Filnavnet må være unikt på tvers av mappene, fordi elevark og koblinger bruker det. Bygget stopper ved like navn.

## Tavleoppgaver og øvinger

- **Tavleoppgaver** (`type: tavle`) er en vanlig liste `<ol class="tavle-liste">` med `<li class="tavle-kort">`, et `<div class="tavle-sporsmal">` og et `<details class="tavle-svar">`. Sett `{{tavlestyring}}` over lista. Skriptet `tavle.js` legges til automatisk.
- **Øvinger** (`type: ovelse`) har eget skript i `statisk/js/ovelser/`. Oppgavene lages med `lagTilfeldig()` fra `ovelse.js`, og svarene tolkes med `tolkSvar()`. Lag oppgavene baklengs fra svaret, så fasiten er riktig per konstruksjon.

## Oppgavegeneratoren

Siden `oppgavegenerator.html` (kilde i `kilde/sider/`) har tre steg, som på fysikklab.no: 1 velg oppgavetyper (avkrysning per tema), 2 settet (oppgavene med fasit under, antall og «Tilpass» per type), 3 bruk settet (arbeidsark, exit-lapper, sprintark og repetisjonsstart, eller spill og aktiviteter: tarsia, loop-kort, domino, memory, bingo og skattejakt; utskrift av oppgaver og fasit hver for seg, og lenke med QR-kode til elevene). Alt skjer i nettleseren:

- `statisk/js/oppgavetyper/` har én modul per oppgavetype. Den lager oppgaver, svar og løsningsforslag som tekst med formler i `$…$`. Øvingene bruker de samme modulene. Formatet er forklart øverst i `statisk/js/oppgavegenerator/typer.js`. En ny type legges til i lista der.
- `statisk/js/oppgavegenerator/hefte.js` gjør oppsettet om til oppgaver. Hver blokk har sitt eget frø, så samme oppsett gir alltid de samme oppgavene. Oppsettet står i adressen som `?h=…`.
- `statisk/js/oppgavegenerator/visninger.js` har visningene (arbeidsark, exit-lapper, sprintark). En ny visning legges til i `VISNINGER`.
- `statisk/js/oppgavegenerator/diagnose.js` har flervalg med typiske feil og «finn feilen». Begge bruker `feil()` i oppgavetypene: typiske feilsvar med forklaring (`hva`), elevens gale utregning (`steg`) og et fingeravtrykk (`nokkel`, fra `nokkelTall()` eller `nokkelUttrykk()` i `oppgavetyper/hjelp.js`). Feilsvar som er like det riktige svaret, siles bort. Hvilke oppgavetyper som har typiske feil, står i varselet under arket når en type mangler dem.
- `statisk/js/oppgavegenerator/representasjoner.js` lager kort med graf, uttrykk, verditabell og beskrivelse for lineære, andregrads- og eksponentialfunksjoner.
- Oppgavetypen «Gi et eksempel» har fasit av typen `egenskap`: mange svar er riktige, og rettingen sjekker kravene ett for ett. Typer med `apen: true` er ikke med i tarsia, loop og lignende.
- `statisk/js/oppgavegenerator/spill.js` har repetisjonsstart og spillene (tarsia, loop-kort, domino, memory, bingo, skattejakt). Hver visning har `gruppe: "ark"` eller `"spill"`. Arkene står i steg 3 i oppgavegeneratoren. Spillene og aktivitetene står på aktivitetssiden (`kilde/sider/aktivitet.html`, `statisk/js/aktivitet.js`), der læreren velger aktiviteten først. Hver aktivitet har `passer(o, typeDef)`, og siden viser bare temaer og oppgavetyper som gir oppgaver som passer. `mulig(oppsett)` sier om aktiviteten kan lages i minste størrelse. En visning med `innhold: [id, …]` (fire representasjoner) lager sitt eget innhold, og de innstillingene står i steg 2 i stedet for oppgavetypene. Frøet er da `oppsett.fro`. Gamle lenker til generatoren med et spill sendes videre til aktivitetssiden. Begge sidene bruker skjemafeltene i `skjema.js` og kompetansemålene i `katalog.js`. En visning med `tavle({ oppsett, valg })` får knappen «Vis på tavla», som åpner `oppgavetavle.html?h=…` med kortene styrt av `tavle.js` (bingo og repetisjonsstart). Spillene trekker et fast antall oppgaver med ulike svar med `lagUlike()` i `hefte.js`, og bruker bare oppgaver uten figur, med kort tekst og kort svar. Svaret på en brikke eller et kort er `svar` uten det som gjentar oppgaven (`kortSvar()`: «$\ln \frac{1}{e^3} = -3$» blir «$-3$»). `lagTarsia()` og `lagLoop()` gir puslespillet som data, og testene sjekker at hver oppgave ligger inntil svaret sitt.
- Oppgaver med samme `instruks` og en kort form (`kort`) samles til én oppgave med deloppgaver a), b), c) når typen har `samles: true`. Sprintarket samler dem alltid.
- Felles hjelp for TeX og polynomer ligger i `statisk/js/oppgavetyper/hjelp.js`.
- **Figurer:** En oppgave kan ha `figur` (en graf med kurver, fylte og åpne punkter, asymptoter, hjelpelinjer, vektorer og egne navn på aksene, en trekant, eller en skisse av en sammensatt figur med navngitte punkter, streker, mål og vinkler) som data. Feltene er forklart øverst i `figurer.js`. `statisk/js/oppgavegenerator/figurer.js` tegner den som SVG. Figuren må ha `beskrivelse`, som skjermlesere leser opp. Sett `figurer: true` på typen, så får den merket «figur» i steg 1.
- **Varianter:** Arbeidsarket kan ha 1–4 varianter (A, B …) med nye tall i de samme oppgavetypene. Fasiten har alle variantene.
- PDF lages med nettleserens utskrift (`@page hefte` i `stil.css`).
- Kompetansemålene til en oppgavetype hentes fra koblingene i `data/koblinger.json` til øvingen (`ovelse:`) og de andre ressursene (`ressurser:`) typen hører til.
- `?type=derivasjonsregler` åpner generatoren med den oppgavetypen lagt til.
- Testene (seksjon 16) lager 1500 oppgaver per type med tilfeldige innstillinger og sjekker tekst, formler, figurer og at fasiten godtar sitt eget svar.

## Oppgavesett til elevene

Siden `oppgavesett.html?h=…` (kilde i `kilde/sider/`, skript `statisk/js/oppgavesett.js`) viser settet fra generatoren til elevene.

- Lenken er pakket med `deflate-raw` og har `z` foran (`tilKortLenke` og `fraKortLenke` i `hefte.js`). Vanlige lenker uten `z` virker også.
- `l=0` skjuler løsningsforslaget. `v=2` gir to varianter. Hver elev får en tilfeldig variant og kan bytte.
- Oppgaver der typen har `fasit`, får et svarfelt og rettes med `statisk/js/sprint/retting.js`. Andre oppgaver har «Vis svar».
- Svarene lagres bare i elevens nettleser. Læreren ser ikke svarene.
- QR-koden lages med qrcode-generator 1.4.4 (MIT-lisens) i `statisk/lib/qrcode/`, som lastes først når den trengs.

## Sprint på skjermen

Svartypene i `fasit(oppgave)` er `tall`, `uttrykk`, `par` (for eksempel `s = 2, t = -1`) `vektor` (`[3, -2]`, eller et punkt `(3, -2)` med `punkt: true`) `ulikhet` (`intervaller`, en liste med `{lo, hi, loMed, hiMed}`), `deler` (et svar med flere navngitte deler, som «toppunkt (1, 3), bunnpunkt (3, -1)» eller «vokser for …, avtar for …»; delene finnes med ordene i `ord`, eller i rekkefølge) og `linje` (en parameterframstilling: alle framstillinger av den samme linja godtas, som `x = 1 + 2t, y = 3 - t` eller `[x, y] = [1, 3] + t[2, -1]`). `valg` er ett ord blant noen få (for eksempel «uttrykk», «likning», «identitet» eller «funksjon»), med `ord` som kjennes igjen for hvert valg. Et typisk feilsvar kan ha `som`, en egen fasit for feilsvaret; da kjennes feilen igjen når den fasiten godtar elevens svar. Et `uttrykk` kan også ha formen `kvotientRest` (polynom pluss rest delt på divisoren) eller `lineaer` (faktorisert helt, bare lineære faktorer). Tall kan ha en enhet etter seg (cm, m, km/h, grader). I `deler` kan to enkle tall også skrives i rekkefølge («6,55 og 29,5»). En ulikhet kan skrives som `x < 1 eller x > 5`, `-2 <= x <= 3`, med ≤ og ≥, eller som intervaller med ∪. Typiske feil for ulikheter har nøkkelen `intervallNokkel(...)` (`ul:…`). Et `uttrykk` kan kreve en form: `forenklet`, `utvidet`, `faktorisert` eller `enBrok` (én brøk), og `formMelding` gir en egen melding når uttrykket er likt, men står på feil form. Oppgaver med figur viser figuren også i sprinten. Sprinten er for drill i tempo: sett `sprint` bare på varianter som øver én ferdighet i ett eller to korte steg, med kort tekst og uten en praktisk situasjon. Testene stopper sprintvarianter med for lang tekst.

Siden `sprint.html` (kilde i `kilde/sider/`) lar elevene gjøre så mange oppgaver de rekker på 1–5 minutter.

- Oppgavene kommer fra oppgavetypene. En type er med når den har `sprint` (true eller en liste over varianter) og en funksjon `fasit(oppgave)` som gir svaret i et format som kan rettes. Se `statisk/js/sprint/retting.js`.
- `statisk/js/sprint/uttrykk.js` tolker det elevene skriver (også TeX). Uttrykk rettes ved å sammenligne verdier i flere punkter, og formen sjekkes når oppgaven krever det (faktorisert, ganget ut, forenklet).
- Resultatene lagres bare i elevens nettleser (`localStorage`), per oppsett av ferdigheter og tid.
- Knappen «Sprint på skjerm» i oppgavegeneratoren lager lenken `sprint.html?h=…&min=…`.
- Testene (seksjon 17) retter 400 oppgaver per type med fasiten og med et galt svar, prøver 40 typiske elevsvar og kjører en hel økt.
