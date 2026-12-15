# IPI Akademija – Student Fun Zone

Ovo je moj projekat iz predmeta Web programiranje (2025/2026) na Internacionalnoj poslovno-informacionoj akademiji Tuzla. Polazna tačka bio je sajt Kursevi IPI iz Moodle rješenja. Na njega sam dodao dio **Student Fun Zone** sa šest stranica koje se otvaraju iz padajućeg podmenija: **Bingo, Kviz, Vision Board, Kanban ploča, Interaktivni Whiteboard i Akvarijum**.

Sve je napravljeno samo pomoću **HTML5, CSS3 i JavaScripta**. Ne koristim framework ni vanjske biblioteke, pa projekat radi i bez internet veze.

## Setup

1. Preuzmite repozitorij: zeleno dugme **Code**, zatim **Download ZIP** i raspakujte arhivu. Ili ga klonirajte naredbom `git clone` s adresom koju kopirate pod istim dugmetom **Code**.
2. Pokrenite lokalni server u glavnom folderu projekta:
   ```
   python -m http.server 8000
   ```
3. Otvorite `http://localhost:8000` u pregledniku. Početna stranica je `index.html`.

Projekat se može pokrenuti i na GitHub Pages: https://mirzacat-hub.github.io/IPIA-WP-PROJEKAT1/

**Zašto server, a ne dvoklik na fajl:** ako se stranica otvori kao `file://`, preglednik zabranjuje snimanje slike s canvasa kada na njemu ima slika (PNG i PDF izvoz Vision Boarda i Akvarija). Aplikacija u tom slučaju ispiše poruku. Sve ostalo radi i bez servera. Projekat sam testirao u Chromeu.

## Struktura projekta

```
index.html               O kursevima (početna)
popis.html               Popis kurseva
raspored.html            Raspored kurseva
kontakt.html             Kontakt
StudentFunZone.html      pregled svih igara i alata
bingo.html               Bingo
kviz.html                Kviz
visionboard.html         Vision Board
kanban.html              Kanban ploča
whiteboard.html          Interaktivni Whiteboard
akvarijum.html           Akvarijum
favicon.ico

css/
  izgled.css             zajednički stil cijelog sajta
  modal.css              zajednički stil pop-up prozora
  bingo.css, kviz.css, visionboard.css, kanban.css, whiteboard.css, akvarijum.css

js/
  izvoz.js               zajednički PNG/PDF izvoz i slanje mailom
  bingo.js, kviz.js, visionboard.js, kanban.js, whiteboard.js, akvarijum.js

slike/                   logo, ilustracije, tekstura pluta, kursor markera
```

Svaka stranica ima vlastiti HTML, CSS i JavaScript fajl. Dijele samo ono što stvarno treba dijeliti: `izgled.css`, `modal.css` i `izvoz.js`.

## Arhitektura

- **Zajednički okvir.** Svih šest stranica ima isti `<header>`, `<nav>`, `<article>` i `<footer>` i učitava `izgled.css`, pa izgledaju kao dio istog sajta. Čisti HTML nema uključivanje fajlova, pa je zaglavlje kopirano u svaku stranicu.
- **Padajući podmeni** je napravljen samo u CSS-u (`:hover` i `:focus-within`), bez JavaScripta, pa radi i tastaturom.
- **Izolacija stilova.** Svaka stranica ima klasu na `<body>` (`page-vision`, `page-kanban`, `page-whiteboard`, `page-akvarijum`, `page-bingo`, `page-kviz`) i svi njeni selektori počinju tim prefiksom. Tako se novi stilovi ne sudaraju sa zajedničkim `button`, `label` i `article img` pravilima.
- **Tok podataka** je isti u svim alatima: stanje u JavaScriptu, zatim prikaz (DOM ili canvas), zatim spremanje u `localStorage`.

## Funkcije i način korištenja

### Bingo
- Pri otvaranju se generira nasumičan karton 5x5 po pravilima igre (B 1–15, I 16–30, N 31–45, G 46–60, O 61–75, slobodno središnje polje).
- **Izvuci broj** izvlači broj bez ponavljanja, a izvučeni brojevi se ispisuju u listi.
- Klikom se mogu označiti samo već izvučeni brojevi.
- Pobjeda je popunjen red, kolona ili dijagonala. Pobjednička polja postaju zelena.
- **Nova igra** generira novi karton.

### Kviz
- 8 pitanja o HTML-u, CSS-u i JavaScriptu. Redoslijed pitanja i odgovora se miješa pri svakom pokretanju.
- Nakon odgovora tačan odgovor postaje zelen, pogrešan crven, uz kratko objašnjenje.
- Na kraju se prikazuje rezultat, a najbolji rezultat se pamti u `localStorage`.
- Pitanja se nalaze u nizu `QUESTIONS` na početku `js/kviz.js`.

### Vision Board
- Dugmad **+ Post It**, **+ Slika** i **+ Citat** dodaju elemente na ploču od pluta.
- Elementi se povlače mišem, ostaju unutar ploče, a posljednji uhvaćeni dolazi na vrh.
- Tekst bilješki i citata uređuje se klikom. ✕ (pojavi se prelaskom miša) briše jedan element.
- **Snimi** sprema ploču u `localStorage`, pa se vraća nakon osvježavanja stranice. **Očisti ploču** briše sve nakon potvrde.
- **Snimi kao PDF** i **Pošalji mailom** (vidi dolje).

### Kanban ploča
- Tri kolone: To Do, In Progress i Done. Pored naziva svake kolone piše broj zadataka.
- **Dodaj zadatak** otvara pop-up. Zadatak se potvrđuje dugmetom **Dodaj** ili tasterom Enter, a **Poništi** ili Escape zatvara pop-up.
- Zadaci se povlače između kolona i unutar kolone (mijenja se redoslijed). ✕ briše jedan zadatak.
- Stanje se automatski sprema nakon svake promjene.
- **Snimi kao PNG**, **Snimi kao PDF**, **Pošalji mailom** i **Očisti ploču** (uz potvrdu).

### Interaktivni Whiteboard
- Crtanje mišem, prstom ili olovkom.
- Izbor boje i debljine četke (1–30 px, trenutna vrijednost se vidi pored klizača).
- **Briši** prebacuje na gumicu, koja briše nacrtano, a ne boji bijelo. Dugme se tada zove **Piši**.
- **Čista ploča** briše cijeli crtež. **Snimi kao PNG** i **Snimi kao PDF** snimaju crtež s bijelom pozadinom. **Pošalji mailom** vidi dolje.

### Akvarijum
- **Ribe:** 7 vrsta (zlatna ribica, neon tetra, riba klaun, plavi tang, skalar, som, žuta napuhača). Vrsta se bira iz padajućeg popisa i dodaje dugmetom **Dodaj ribu**.
- **Dekoracije:** 5 vrsta (trava, alga, koral, kamenčić, školjka) i pijesak na dnu. Biraju se i dodaju na isti način.
- **Povlačenje i brisanje:** elementi se povlače mišem, klik ih označava, a dugme **Ukloni označeno** ili taster Delete ih briše. **Očisti akvarijum** briše sve.
- **Boja vode:** izbor boje ili jedno od četiri gotova dugmeta.
- **Zone staništa:** svaka riba pripada jednoj zoni (površina, sredina, dno). Ako se ispusti izvan svoje zone, vraća se u nju. Potvrdni okvir **Prikaži zone** crta granice zona.
- **Animacija:** ribe plivaju i mijenjaju dubinu unutar svoje zone, a mjehurići se dižu s dna.
- **Hranjenje:** **Nahrani ribe** baca hranu koja tone. Svaka riba traži samo hranu u svojoj zoni i pojede je kad joj priđe.
- **Kucanje po staklu (vlastiti prijedlog):** dvoklik na praznu vodu pravi krugove na vodi, a ribe unutar 230 piksela se uplaše i kratko plivaju od mjesta kucanja. Dvoklik na ribu ili dekoraciju se ne računa.
- Akvarijum se automatski sprema u `localStorage`.
- **Snimi kao PNG**, **Snimi kao PDF** i **Pošalji mailom**.

### Snimanje kao PDF
Dugme **Snimi kao PDF** postoji na Whiteboardu, Vision Boardu, Kanbanu i Akvariju. PDF sam napisao bez biblioteke: canvas se pretvori u JPEG, a zatim se ručno sastavi PDF datoteka (katalog, stranica, sadržaj s naslovom i datumom, slika, font, tablica pozicija). Rezultat je A4 stranica u uspravnom ili ležećem položaju, ovisno o omjeru slike. Naslov se piše bez slova č, ć, đ jer ih standardni PDF font nema.

### Pošalji mailom
Dugme otvara pop-up s poljem za e-mail i dugmadima **Pošalji** i **Poništi**. Adresa se provjerava, a zatim se otvara zadani mail program s popunjenim naslovom i tekstom (`mailto:` veza). Pop-up koristi iste klase kao modali na Kanban stranici (`modal.css`).

Važno ograničenje: `mailto:` ne može priložiti sliku ni PDF i sam ne šalje poruku. Zato u tijelo poruke stavljam tekstualni sadržaj (zadatke s Kanbana, tekst s Vision Boarda, popis riba iz akvarija), a pop-up upozorava da snimljeni fajl treba priložiti ručno. Tekst poruke ograničen je na 1800 znakova.

## Podaci u pregledniku

Podaci se spremaju u `localStorage` pod ovim ključevima: `ipiVisionBoardItems`, `ipiKanbanBoard`, `ipiAkvarijum` i `ipiKvizBest`. Vezani su za preglednik i adresu stranice. Mogu se pregledati u alatima za programere (F12, Application, Local Storage) i obrisati s **Očisti** na odgovarajućoj stranici.

## Izmjene u odnosu na osnovno rješenje s Moodlea

- Meni Student Fun Zone je pretvoren u padajući podmeni sa šest stavki, a aktivna stranica je istaknuta.
- Novi font, sjene, tamnija pozadina i prilagođen prikaz za male ekrane (`@media`).
- Stranica Student Fun Zone prikazuje sve igre kao kartice s kratkim opisom.
- Ispravljen neispravan link na početnoj stranici (nedostajao je kraj oznake) i prazna osobina `padding:` u `izgled.css`.
- Vision Board, Kanban i Whiteboard iz vježbi su proširivani (granice povlačenja, spremanje stanja na Kanbanu, promjena redoslijeda zadataka, brisanje pojedinačnih stavki, gumica koja briše piksele, PNG i PDF izvoz, mail).

## Problemi koje sam riješio

- **Sukob CSS klasa.** Klasa `.note` iz pop-upa za mail pretvarala je tekst u Post-it na Vision Boardu. Preimenovao sam je u `.modal-note` i uveo prefikse po stranicama.
- **Duplo dugme za brisanje** na Vision Boardu pri svakom učitavanju (spremao se cijeli HTML). Sada se sprema samo tekst, putanja slike i položaj.
- **Gumica** koja crta bijelom bojom kvari crtež kad se promijeni pozadina. Riješeno brisanjem piksela (`destination-out`).
- **Veličina slike.** Tekstura pluta imala je skoro 10 MB, pa sam je pretvorio u JPEG od oko 450 KB.
- **Pokvaren prikaz slova** č, ć, š, ž, đ. Svi fajlovi su spremljeni u UTF-8.

## Poznata ograničenja

- Podaci u `localStorage` ne prenose se na drugi preglednik ni uređaj.
- `mailto:` ne može slati priloge ni sam poslati poruku.
- Izvoz u PNG i PDF na stranicama sa slikama traži da se projekat pokrene preko servera, a ne dvoklikom na fajl.
- Zaglavlje i meni ponavljaju se u svakom HTML fajlu.

## Izvori resursa

- **Ribe, dekoracije, pijesak, voda, mjehurići i animacije u akvariju:** vlastiti crteži nacrtani kodom na canvasu, bez vanjskih slika.
- **Logo IPI Akademije, slike sajta i početni CSS:** iz Moodle rješenja IPI Akademije (code – Auditorne vježbe 3 – vježba 3 – Rješenje).
- **Ilustracije (`slika1.png`–`slika4.png`), tekstura pluta i kursor markera:** iz materijala laboratorijskih vježbi 7 (Moodle). Tekstura pluta je pretvorena u JPEG radi manje veličine.
- **Citati na Vision Boardu:** Arthur C. Clarke, Douglas Adams i Mark Zuckerberg, preuzeti iz vježbe.
- **Pitanja u Kvizu:** napisana za ovaj projekat.
- **Vanjske biblioteke:** ne koriste se.
