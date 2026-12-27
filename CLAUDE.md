# Sito di Luca D'Aniello: istruzioni per l'aggiornamento

Sito accademico personale, statico (HTML/CSS/JS puro, nessuna build), pubblicato con GitHub Pages su <https://lucadaniello.github.io>.
Una volta al mese un'attività programmata di Claude legge il CV LaTeX di Luca, aggiorna il sito in autonomia e lo pubblica (commit e push su GitHub tramite GitHub Desktop, sezione 16). Questo file contiene tutto quello che serve per farlo.

Il sito attuale è online dal 21 dicembre 2026 (carta calda, inchiostro, giallo di Napoli; font Fraunces, Instrument Sans, IBM Plex Mono). Il sito precedente non è più nel repository: resta nella storia git (ultimo commit del vecchio sito: `e61fec9`) e in una copia che Luca conserva fuori dal repo. Non va ripristinato né aggiornato.

## 1. Dove gira il task e come si lavora

Il task gira in una sessione collegata al Mac di Luca tramite l'app desktop di Claude, che deve essere aperta e online. I file stanno **sul Mac**: lavora lì con la shell del Mac (`device_bash`), dove le cartelle collegate sono montate in `$HOME/mnt/<nome cartella>`.

| Cosa | Percorso sul Mac | Nella shell del Mac | Accesso |
|---|---|---|---|
| Repo del sito | `/Users/lucadaniello/Documents/GitHub/lucadaniello.github.io` | `$HOME/mnt/lucadaniello.github.io` | lettura e scrittura |
| CV LaTeX | `/Users/lucadaniello/Library/CloudStorage/Dropbox/08. Personali/0. Curriculum Vitae/CV_LD/CV_LaTeX` | `$HOME/mnt/CV_LaTeX` | sola lettura |
| PDF delle pubblicazioni | `/Users/lucadaniello/Library/CloudStorage/Dropbox/06. Pubblicazioni` | `$HOME/mnt/06. Pubblicazioni` | sola lettura |

Regole pratiche:

- **Prima di tutto** esegui `ls "$HOME/mnt/"`. Se una delle tre cartelle manca o la shell del Mac non risponde (Mac spento, in stop o app chiusa), **fermati** e rispondi solo: "Aggiornamento non eseguito: <cartella> non raggiungibile". Non clonare il repo da GitHub e non lavorare su una copia nel cloud: le modifiche devono finire nella working tree del Mac.
- **Modificare i file:** usa `python3` (leggi, modifica, riscrivi) o `sed -i` direttamente sui file del repo. Non riscrivere mai un file intero ricopiandolo dall'output di un comando, che può essere troncato.
- **Non cancellare file** (nella shell `rm` è bloccato e non serve). I file temporanei vanno in `$HOME/tmp`, mai dentro `mnt/`.
- **Rete:** la shell del Mac raggiunge GitHub e PyPI, ma **non** Google Scholar, doi.org e i siti degli editori. Per il web usa WebSearch/WebFetch oppure il browser integrato dell'app (strumenti `Claude_Browser`).
- **PyMuPDF** (per le copertine dai PDF) si installa nella shell del Mac con `pip3 install --user -q pymupdf`.
- **Immagini prese dal browser:** lo screenshot viene salvato nella sessione cloud. Ritaglialo lì con PIL e copialo nel repo con `device_commit_files` (destinazione: `/Users/lucadaniello/Documents/GitHub/lucadaniello.github.io/assets/blog/<nome>.png`).
- **Pubblicazione: commit e push li fai tu, ma solo con GitHub Desktop** (sezione 16), dopo che `tools/check_site.py` stampa `OK`. Dalla shell del Mac **non usare mai** `git commit`, `git add`, `git pull`, `git fetch`, `git reset`, `git checkout` o `git stash`: la shell non può cancellare i file di lock di git e lascerebbe la repo bloccata; `git push` è comunque rifiutato dalla piattaforma ("only git clone, git fetch … not git push"). Dalla shell sono ammessi solo comandi git di lettura: `git status`, `git diff`, `git log`, `git rev-parse`, `git ls-remote`.
- **Se la pubblicazione non riesce** (GitHub Desktop non autorizzato o non risponde, conflitti, errori), lascia le modifiche nella working tree, scrivi il motivo nel report e avvisa Luca: le caricherà lui.

## 2. Cadenza mensile

Il task è programmato **ogni settimana**, così se il Mac è spento quel giorno, ci riprova la settimana dopo. Il file `tools/ultimo-aggiornamento.txt` fa sì che l'aggiornamento vero avvenga una volta al mese.

- **All'inizio** (dopo il controllo delle cartelle): leggi il file. Se contiene una data di meno di 28 giorni fa, fermati subito senza toccare nulla e rispondi solo "Aggiornamento non dovuto: ultimo il <data>". Se il file manca, procedi.
- **Alla fine**, prima della pubblicazione (così entra nel commit): scrivici la data di oggi (`AAAA-MM-GG`).
- **Se Luca chiede esplicitamente di aggiornare adesso**, ignora il controllo dei 28 giorni.

## 3. Regole generali

- **Il CV è la fonte di verità per i dati.** Struttura, stile e testi descrittivi del sito restano come sono: aggiorni i contenuti, non riprogetti.
- **Il CV è in inglese, come il sito.** Quando la terminologia del CV e quella del sito differiscono, mantieni quella del sito (tabella dei corsi nella sezione Teaching). I titoli dei lavori restano nella lingua originale.
- **Dati personali:** dal CV non pubblicare mai codice fiscale, numero di telefono, email personale (gmail) o indirizzo. L'unica email pubblica è `luca.daniello@unina.it`.
- **Non cancellare** voci presenti sul sito solo perché mancano nel CV: segnalale nel report. Unica eccezione: un preprint che nel CV risulta pubblicato (vedi sotto).
- **Non creare sezioni nuove.** Se il CV contiene un tipo di informazione che sul sito non ha una sezione e che non è tra le esclusioni (sezione 6), proponila nel report.
- **Nessun duplicato.** Prima di aggiungere qualcosa, controlla che non ci sia già: le pubblicazioni per DOI (o titolo), i convegni per sigla, anno **e** nome (esistono due "ASA 2021" diversi), i corsi per titolo.
- **Se un'informazione è ambigua**, non indovinare: lascia il sito com'è e mettila in "Da decidere" nel report.
- **Numeri e dati calcolati non si scrivono a mano:** li ricalcola `tools/site/refresh.py` (sezione 14).

## 4. Input

- **CV:** `$HOME/mnt/CV_LaTeX/CV_LucaDAniello_EN_v4.tex`. È il sorgente LaTeX del CV in inglese, sempre aggiornato, ed è l'unica fonte da leggere.
  - `CV_LucaDAniello_IT_v4.tex` (stessa cartella) serve **solo** per i titoli italiani dei corsi (`.it` in Teaching).
  - Ignora i PDF, i `.log`, i file `cvstyle*.sty`, le cartelle `Archive/` e `img/`.
  - Se il nome del file cambia (es. `_v5.tex`), usa il `.tex` inglese più recente in quella cartella e segnalalo nel report.
- **PDF delle pubblicazioni:** `$HOME/mnt/06. Pubblicazioni/`.
  - Sottocartelle per anno; dentro ogni anno una cartella per lavoro, chiamata `<SIGLA RIVISTA> - <inizio del titolo>` (es. `2026/ERSS - Energy transition as the core/`).
  - I preprint stanno in cartelle `ARXIV - …`, i proceedings in `CONVEGNO …` o `<SIGLA CONVEGNO> - Proceedings`.
  - Se in una cartella ci sono più file, usa la versione pubblicata dall'editore (es. `1-s2.0-…-main.pdf` per Elsevier, oppure il file col titolo dell'articolo). Controlla sulla prima pagina che il titolo corrisponda.
  - Non usare `Importanti da leggere/` (lavori di altri autori), `Papers pubblicati/`, `Pubblicazioni.xlsx`, `Editorial Plan 2023.docx`.
- **Google Scholar** (fonte di h-index e citazioni): <https://scholar.google.com/citations?user=IXJxh0MAAAAJ&hl=en>. Vedi "h-index e citazioni" per come leggerlo.

## 5. Leggere il CV

Il file `.tex` è testo: leggilo direttamente (`cat`, `grep`, `sed -n`), senza compilarlo né convertirlo. Com'è fatto il file:

- **Intestazione** (prima di `\cvsection{Profile}`): ruolo, indirizzo, telefono, codice fiscale, email e profili. Da qui prendi solo ruolo e link ai profili; il resto è privato.
- **Raggruppamenti e sezioni:** `\cvpart{…}` (macro-blocchi: Academic Professional Experience, Research, Teaching), `\cvsection{…}` e `\cvsubsection{…}`.
- **Pubblicazioni:** una per `\item` dentro `\begin{pubs} … \end{pubs}`.
  - Macro: `\me{D’Aniello, L.}` è Luca (sul sito diventa `<strong>D'Aniello, L.</strong>`, con apostrofo dritto `'`), `\ptitle{…}` è il titolo (togli il punto finale), `\pvenue{…}` la rivista o il volume, `\doi{…}` il DOI.
  - Ripulisci il LaTeX: `\&` → `&amp;`, `\textit{x}` → `<em>x</em>`, `--` → `–`. Lascia `–`, `…` e le virgolette tipografiche come sono.
  - Dopo `\pvenue{…}` vengono volume(numero), pagine o numero articolo, e a volte l'editore; per i libri c'è `ISBN: …`.
- **Fascia A:** le voci che iniziano con `\item \fasciaA` sono Fascia A. La prima occorrenza di `\fasciaA`, fuori da un `\item` (riga "Class A journal (ANVUR “Fascia A”)…"), è solo la legenda.
- **Working Papers:** `\begin{pubs}[label={[WP…]}]`. Un working paper senza `\doi` né "arXiv" è un lavoro non ancora pubblico.
- **Relazioni a convegni** ("Talks at International and National Conferences"): anche queste sono `\item` dentro `\begin{pubs}`, nel formato "Talk at the international/national conference *Nome – SIGLA ANNO*, Città, date. Title: *…*". Se la frase non dice "international" o "national" (es. "Talk at the conference", "Presentation at the conference"), guarda come è classificato l'evento sul sito o, se è nuovo, mettilo in "Da decidere".
- **Voci con data:** `\cventry{<data>}{<testo>}` dentro `\begin{cventries}` (posizione, formazione, software, editorial board, società, organizzazione, chair, progetti, gruppi, premi, didattica extra, dottorati e seminari).
- **Didattica universitaria:** due tabelle `longtable` ("Courses taught" e "Teaching assistance"). Una riga per insegnamento tra `\midrule` e `\bottomrule`, celle separate da `&`, riga chiusa da `\\`: anno accademico, corso, corso di studio, CFU (SSD), ore, e per l'assistenza anche il titolare.
- Le righe che iniziano con `%` sono commenti: ignorale.
- Il blocco "Research" con `\metric{…}` riporta valori **Scopus**: non usarli sul sito.

## 6. Le pagine e dove va ogni sezione del CV

| Pagina | Contenuto |
|---|---|
| `index.html` | hero (nome, riga "Latest", ruolo, mappa tematica delle pubblicazioni), quattro cifre, biosketch (`#abstract`) |
| `research.html` | aree di ricerca, rete dei coautori (`#network`), progetti (`#projects`) |
| `publications.html` | h-index e citazioni, lista completa delle pubblicazioni |
| `software.html` | una sezione per pacchetto R (TALL, bibliometrix, themescopeR) |
| `teaching.html` | corsi universitari (`#courses`), corsi di dottorato, scuole e seminari (`#seminars`) |
| `outreach.html` | convegni con mappa e grafico (`#talks`), organizzazione e ruoli editoriali (`#roles`), gruppi (`#groups`) |
| `blog.html` | "On my desk" (`#now`) e lista dei post (`#posts`) |
| `blog/<slug>/index.html` | un articolo per post |
| `contact.html` | email, ufficio, profili, siti dei progetti |

| Sezione del CV | Dove va sul sito |
|---|---|
| Intestazione, Profile, Current Position, Education | `index.html`: `.hero-role` e biosketch (`#abstract`: paragrafi e `.facts`) |
| Working Papers | `publications.html` › gruppo `preprint` (solo quelli con DOI/arXiv) |
| Journal Articles | `publications.html` › gruppo `journal` |
| Books and Monographs | `publications.html` › gruppo `book` |
| Conference Proceedings | `publications.html` › gruppo `conference` |
| Participation in Research Projects | `research.html` › `#projects` |
| Software and R Packages | `software.html` (+ cifre di installazione nel biosketch) |
| Teaching Activities › Courses taught, Teaching assistance | `teaching.html` › `#courses` |
| Teaching Activities › Other teaching activities (solo corsi come ENAIP/IFTS) | `teaching.html` › `#seminars` |
| Teaching and Talks in PhD Programmes, Advanced Training, Workshops and Seminars | `teaching.html` › `#seminars` |
| Talks at International and National Conferences | `outreach.html` › `#talks` |
| Organization of International and National Conferences | `outreach.html` › `#roles` › "Organising committees" |
| Organization and Chairing of Sessions | `outreach.html` › `#roles` › "Session chairs" |
| Summer School in Science Mapping (prima voce di "Participation in … Research Groups") | `outreach.html` › `#roles` › "Organising committees" (voce Summer School) |
| Editorial Board Membership, Membership of Scientific Societies | `outreach.html` › `#roles` › "Editorial & societies" |
| Participation in National and International Research Groups (le altre voci) | `outreach.html` › `#groups` |
| Link ai profili (intestazione e blocco Research) | `contact.html` (Profiles) e colonna "Elsewhere" del footer di tutte le pagine |
| National and International Awards and Honours for Research | solo come post del blog (sezione 13) |

**Non vanno sul sito:** Academic Professional Experience (assegni, contratti, visiting), Reviewing Activity, Roles in Examination, Graduation and Selection Committees, "Subject expert / Cultore della materia", le metriche Scopus, i dati anagrafici e di contatto privati, la dichiarazione privacy e la firma in fondo.

## 7. Elementi condivisi

- **Masthead e footer** (`.masthead`, `.colophon`) sono copiati in ogni pagina, compresi `blog/*/index.html` (lì con percorsi `../../`). Se cambia qualcosa che compare in tutte le pagine (es. il ruolo "Assistant Professor (RTD-A)" nel paragrafo del footer, nel `<title>` o nella `meta description`, un profilo nella colonna "Elsewhere"), aggiornalo ovunque con un find/replace su tutti i file `.html` del sito.
- **Animazioni:** gli elementi che entrano in scena hanno l'attributo `data-reveal`. Mettilo anche sugli elementi nuovi dello stesso tipo (card, righe, voci di lista), copiando le voci vicine.
- **Icone:** frecce e simboli sono piccoli `<svg>` già presenti nelle pagine: copiali da una voce dello stesso tipo. Non c'è Font Awesome.
- **CSS:** tutto in `css/site.css`. **JS:** `js/site.js` (tema chiaro/scuro, mappa tematica, filtri, Cite, rete dei coautori, mappa dei convegni, ricerca con "/"), `js/geo.js` (base della mappa dei convegni, generata). Per aggiornare i contenuti non serve toccarli, salvo la tabella dei corsi della ricerca rapida (sezione 10) e il colore di un tipo nuovo di post (sezione 13).
- **Dati calcolati:** mappa tematica, rete dei coautori, cifre della homepage, contatori, riga "Latest", post nella ricerca rapida e "Last updated" nel footer li aggiorna `python3 tools/site/refresh.py` (sezione 14). Non modificarli a mano.

## 8. Research e Publications

### Pubblicazioni (`publications.html`)

Quattro blocchi `<div class="pub-group" data-pub-group="…">` = `journal` | `book` | `conference` | `preprint`. Dentro ognuno le card sono in ordine di anno decrescente. Il numero nel titolo del gruppo (`data-group-count`) lo aggiorna lo script.

**Template della card:**

```html
                    <article class="pub-card" data-reveal>
                        <div class="pub-year">2026</div>
                        <div class="pub-body">
                            <h3 class="pub-title">Titolo completo</h3>
                            <p class="pub-meta">Aria, M., <strong>D'Aniello, L.</strong>, &amp; Spano, M.</p>
                            <p class="pub-venue"><em>Scientometrics</em>, 129(11), 7055–7081 · Springer · DOI: 10.1007/s11192-024-05161-6</p>
                            <div class="pub-actions">
                                <span class="badge-fascia" title="ANVUR Class A journal · Area 13 · STAT-03/B">Fascia A</span>
                                <a class="pub-link" href="https://doi.org/10.1007/s11192-024-05161-6" target="_blank" rel="noopener">DOI <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 11 11 5M6 5h5v5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
                            </div>
                        </div>
                    </article>
```

- **Autori:** come nel CV, con `<strong>D'Aniello, L.</strong>` e `&amp;`. Per le liste lunghe usa `…` come nel CV. La rete dei coautori legge gli autori da qui: scrivili sempre "Cognome, I.".
- **Venue:** `<em>Rivista</em>`, poi volume(numero) e pagine se ci sono, poi editore e `DOI: …`, separati da ` · `. Mantieni esattamente questo formato: il pulsante "Cite" (`js/site.js`) ricava rivista, volume, pagine, DOI e ISBN proprio da qui. Se il CV non indica l'editore, ricavalo dal prefisso del DOI (`10.1016` Elsevier, `10.1007` Springer, `10.1177` SAGE, `10.1111` Wiley, `10.3389` Frontiers, `10.1038` Springer Nature, `10.5281` Zenodo).
- **Link:** `https://doi.org/<DOI>` con etichetta `DOI`; per un preprint arXiv l'etichetta è `Preprint`. Se non c'è un DOI, niente link.
- **Etichette** (dentro `.pub-actions`, prima del link):
  - `<span class="badge-fascia" …>Fascia A</span>` c'è **se e solo se** la voce del CV inizia con `\item \fasciaA`. Se sito e CV non coincidono, allinea al CV e indicalo nel report;
  - `<span class="badge-soft">Software</span>` per i paper che presentano un software;
  - per i working paper `<span class="badge-pre">arXiv</span>`, oppure `<span class="badge-pre">Under Review</span>`.
- **Riassunto e post:** se una pubblicazione ha un post nel blog, aggiungi dopo `.pub-venue` un `<p class="pub-short">…</p>` di una o due frasi (dal post) e, in fondo a `.pub-actions`, `<a href="blog/<slug>/">Blog post →</a>`.
- **Articoli su rivista:** il gruppo `journal` ha due sottotitoli. I lavori non medici vanno sotto `<p class="pub-sub">Statistics, bibliometrics &amp; text mining</p>`, il nuovo in cima. I lavori medici vanno sotto `<p class="pub-sub">Collaborations in oral medicine · statistical analysis</p>`, in cima, con `data-med="1"` sull'`<article>` (`<article class="pub-card" data-med="1" data-reveal>`). Sono medici gli articoli con **Adamo, D.** tra gli autori, quelli del gruppo Burning Mouth Syndrome / SIPMO e quelli su riviste di odontoiatria o medicina orale.
- **Dati cambiati:** se una pubblicazione già sul sito ha nel CV volume, numero, pagine o DOI diversi (es. un articolo "online first" che ha ricevuto il fascicolo), aggiorna la card e indicalo in "Modificato".
- **Da preprint a pubblicato:** se un lavoro che sul sito è tra i working paper compare nel CV come articolo su rivista, togli la card dal gruppo `preprint` e crea la card in `journal`. Per le news conta come nuova pubblicazione.
- **Mappa tematica e filtri per tema:** sono calcolati dai titoli con il dizionario in `tools/site/themes.py`. Non modificare il dizionario in autonomia: se un nuovo lavoro non ricade in nessun tema, segnalalo nel report.

### h-index e citazioni

Stanno nel righello in cima a `publications.html` (`.ruler`) e vengono da **Google Scholar**, non dal CV. Google blocca spesso gli accessi automatici, quindi:

1. Apri il profilo Scholar con il browser integrato (`Claude_Browser__preview_start` con l'URL del profilo) e leggi la tabella delle metriche con `Claude_Browser__get_page_text`. Prendi la colonna **"All"** di *Citations* e *h-index*. Poi chiudi la scheda.
2. Se compare un captcha, una pagina "unusual traffic" / `google.com/sorry`, un errore 429 o il browser non è disponibile, **non insistere e non provare altre strade**: lascia i valori come sono e scrivi nel report "Metriche Scholar non aggiornate: <motivo>", con i valori attuali del sito, così Luca le aggiorna a mano.
3. Se li hai letti, aggiorna i due blocchi del righello: `<div class="n" data-count="15">15</div><div class="l">h-index</div>` e quello delle citazioni (valore esatto, es. `<div class="n" data-count="1234">1,234</div><div class="l">Citations</div>`, senza `data-suffix`). Nel testo `.src` accanto aggiorna "Google Scholar, <Month YYYY>" col mese corrente in inglese.

### Research Projects (`research.html` › `#projects`)

Un `<article class="project" data-reveal>` per progetto, il più recente in testa:

```html
                        <article class="project" data-reveal>
                            <div class="when"><span class="prog">PRIN 2022</span>2023 – 2026</div>
                            <div><h3>Titolo del progetto</h3><p>Una frase di descrizione in inglese.</p><a class="arrow-link" href="https://…" target="_blank" rel="noopener"><span>Project website</span><svg …></svg></a></div>
                            <div class="who"><b>Junior Researcher</b>PI: Prof. Nome Cognome</div>
                        </article>
```

Per i PNRR la classe è `prog pnrr`. Senza sito del progetto, niente `arrow-link`. Aggiorna gli anni se cambiano nel CV.

### Aree di ricerca e rete dei coautori

- **Aree** (`.areas` in `research.html`) e **parole chiave** del biosketch: non modificarle in autonomia. Se il profilo del CV introduce un'area nuova, proponila nel report.
- **Rete dei coautori:** si aggiorna da sola con `tools/site/refresh.py`. In medicina orale sono scritti solo i nomi di Adamo, Calabria, Canfora e Celentano (`SHOW_MED` in `js/site.js`): non cambiarli.

## 9. Software (`software.html`)

Una `<section class="pkg" id="…">` per pacchetto (TALL, bibliometrix, themescopeR); lo sfondo alternato è automatico. Ogni sezione ha:

- a sinistra `.pkg-side`: logo (`loghi/`), nome (`.pkg-name`), motto (`.pkg-tag`), scheda `.spec` (righe `<div><dt>Installs</dt><dd>…</dd></div>`: tipo, installazioni, licenza, coautori o ruolo), `.pkg-actions` (sito del pacchetto e paper di riferimento);
- a destra `.prose`: frase d'apertura (`.lead`), testo, riquadro di installazione (`.code`), funzioni (`.features`), figura (`.shot`) o riquadro del paper (`.cite-box`).

- **Aggiorna** le cifre di installazione (riga `Installs` della scheda, testo, biosketch in `index.html` e voce del pacchetto nella ricerca rapida in `js/site.js`, es. `'R package & Shiny app · 6,000+ installs'`), i link e il paper di riferimento quando il CV li cambia.
- **Pacchetto nuovo:** aggiungi una sezione con la stessa struttura, in fondo. Il logo va preso dal sito o dal repository del pacchetto e salvato in `loghi/`; se non lo trovi, metti nel riquadro `.pkg-logo` il nome del pacchetto in testo. La classe `pad` (`.pkg-logo pad`) riduce il logo al 76% del riquadro: usala solo per un logo che arriva fino ai bordi dell'immagine (come TALL); un logo che ha già margini propri (come themescopeR) va senza `pad`, così appare grande come gli altri. La cifra "Open-source R packages" della homepage la aggiorna lo script.

## 10. Teaching (`teaching.html`)

### Corsi universitari (`#courses`)

Un `<li>` per insegnamento nella lista `.course-index`, con titolo inglese (`.en`), titolo italiano (`.it`) e una riga `.meta` con ruolo, anni accademici e corso di laurea:

```html
                        <li data-reveal><div><div class="en">Sample Survey Methods</div><div class="it">Indagini Campionarie</div><div class="meta">Lecturer since 2026/27 · assistant 2023/24–2025/26 · Economics and Business</div></div></li>
```

- Un insegnamento compare una sola volta, anche se tenuto in più anni o sia come titolare sia come assistente (es. Sample Surveys): unisci i ruoli nella riga `.meta` ("Lecturer since …", "Assistant 2020/21–2024/25").
- Niente etichetta "This year" sui corsi (Luca l'ha tolta a dicembre 2026): l'anno in corso si legge già nella riga `.meta`.
- I nuovi insegnamenti vanno in coda, con il titolo italiano preso dalla stessa riga della tabella in `CV_LucaDAniello_IT_v4.tex`.

Corrispondenza tra titoli del CV e titoli del sito (usa sempre quelli del sito):

| Titolo nel CV | `.en` sul sito | `.it` |
|---|---|---|
| Sample Surveys | Sample Survey Methods | Indagini Campionarie |
| Quantitative Methods (Statistics module) | Quantitative Methods | Metodi Quantitativi |
| Statistical Methods for Social Research | Statistical Methods for Social Research | Metodi Statistici per la Ricerca Sociale |
| Statistical Methods for Evaluation | Statistical Methods for Evaluation | Metodi Statistici per la Valutazione |
| Statistical Analysis of Net Communities | Statistical Analysis of Net Communities | Analisi Statistica delle Net Communities |
| Statistical Methods for Data Mining | Statistical Methods for Data Mining | Metodi Statistici per il Data Mining |
| Multivariate Analysis | Multivariate Analysis | Analisi Multivariata |
| Machine Learning and Text Mining Lab with R | Machine Learning &amp; Text Mining with R Lab | Laboratorio di Machine Learning e Text Mining con R |
| R Lab: syntax and tools for data analysis | R Lab: Syntax and Tools for Data Analysis | R Lab: sintassi e strumenti per l'analisi dei dati |
| SPSS Lab | SPSS Laboratory | Laboratorio di SPSS |
| Computer Science | Computer Science | Informatica |
| Social Statistics | Social Statistics | Statistica Sociale |
| Statistics (supplementary teaching contract) | Statistics | Statistica |

Un corso nuovo va aggiunto anche alla ricerca rapida in `js/site.js` (righe `['Course', 'Titolo', 'Titolo italiano', 'teaching.html#courses']`).

### Corsi di dottorato, scuole e seminari (`#seminars`)

Una riga della tabella `.ledger`, dalla più recente:

```html
                            <tr data-reveal><td class="d">Nov 2026</td><td class="t"><b>Titolo</b>Programma o evento · Istituzione · 4 hours</td><td class="k"><span class="type">Seminar</span></td></tr>
```

- Data: `Nov 2026`; per gli anni accademici `2026/27`.
- Tipo: `Lecture`, `Lecturer`, `Seminar`, `Invited seminar`, `Keynote`, `Doctoral course`.
- Qui vanno anche summer school, master e corsi di alta formazione (es. ENAIP/IFTS). Il conteggio accanto al titolo lo aggiorna lo script.

## 11. Outreach (`outreach.html`)

### Convegni (`#talks`)

Un blocco `<details class="conf-year" data-year="AAAA">` per anno, dal più recente; dentro, un `<li>` per convegno. La mappa, il grafico per anno e i filtri leggono gli attributi del `<li>`.

```html
                        <details class="conf-year" data-year="2026">
                            <summary><span class="cy-y">2026</span><span class="cy-n">2 conferences</span><span class="cy-k">1 international · 1 national</span><span class="cy-i" aria-hidden="true"></span></summary>
                            <ul class="conf-list">
                                <li data-year="2026" data-kind="nat" data-city="Teramo" data-lat="42.6589" data-lon="13.7044" data-country="Italy"><span class="acr">ASA 2026<small>National</small></span><span class="nm">Nome completo del convegno<em class="talk">Titolo della relazione</em></span><span class="wh">16&ndash;18 September 2026<br>Teramo, Italy</span></li>
                            </ul>
                        </details>
```

- `data-kind`: `intl` (con `<small>International</small>`) o `nat` (con `<small>National</small>`).
- `data-city`, `data-lat`, `data-lon` (4 decimali, coordinate della città) e `data-country` (nome inglese del paese: Italy, Germany, Belgium, Spain, France…) mettono il convegno sulla mappa. Per una città già presente copia le coordinate da un altro convegno; per una nuova cercale (es. su Wikipedia). Un convegno online ha `data-city="Online"`, senza coordinate né paese, e "Online" in `.wh`.
- Un `<em class="talk">` per ogni relazione, col titolo dal CV. Se a un convegno ci sono più relazioni (es. due talk a SIS/DIAS 2025), il `<li>` resta uno solo con due `<em class="talk">`.
- Anno nuovo: crea un nuovo blocco `<details>` in cima. I conteggi nel `<summary>`, nel titolo della sezione e nella didascalia li aggiorna lo script; un paese nuovo viene colorato sulla mappa allo stesso modo.

### Organizzazione e ruoli (`#roles`)

Tre colonne con voci `<li><b>Nome</b>Dettagli</li>`, dalla più recente: "Organising committees" (comitati organizzatori, comitati di programma, Summer School in Science Mapping), "Session chairs" (con il titolo della sessione in `<em>`), "Editorial & societies" (ruoli editoriali e società scientifiche).

### Gruppi (`#groups`)

```html
                        <article class="group-card" data-reveal><span class="since">From 2022 · International</span><h3>Nome del gruppo</h3><p>Una o due frasi.</p><span class="where">Sede</span></article>
```

Dopo l'anno, in `.since`, va il tipo di gruppo, scelto tra quelli già usati: `Development team`, `Academic spin-off`, `Institutional`, `International`.

## 12. Homepage (`index.html`) e Contact

- **Hero:** nome, ruolo e dipartimento in `.hero-role`. Aggiornali se cambia la posizione (e in quel caso aggiorna anche il footer di tutte le pagine, sezione 7).
- **Riga "Latest"** sopra il nome: punta sempre al post più recente di `blog.html`; la aggiorna lo script.
- **Mappa tematica e quattro cifre** (Publications, Co-authors, Conference talks, Open-source R packages): le aggiorna lo script. La didascalia sotto la mappa (`.tm-note`, "The topics of my publications, …") non contiene il numero delle pubblicazioni: non rimetterlo.
- **Biosketch (`#abstract`):** allinea i fatti al CV (posizione, abilitazione, dottorato, numero di installazioni dei software, ruoli) senza riscrivere lo stile del testo. La riga `.facts` ha tre voci (Position, Qualification, PhD): aggiornale se cambiano.
- **Contact (`contact.html`):** email istituzionale, indirizzo dell'ufficio, profili accademici (Scholar, ORCID, ResearchGate, Scopus, GitHub, LinkedIn) e siti dei progetti. Aggiorna solo se il CV cambia un link; i profili sono ripetuti nella colonna "Elsewhere" del footer di tutte le pagine.

## 13. News e blog

### Quando si crea una news

| Evento nel CV | Post nel blog? |
|---|---|
| **Nuova pubblicazione Fascia A (`\fasciaA`)** | **Sì, sempre**, oltre alla card in Publications |
| Nuovo premio per attività di ricerca | Sì (tipo `award`) |
| Traguardo di carriera: nuova posizione, abilitazione | Sì (tipo `milestone`) |
| Nuovo pacchetto software pubblicato | Sì (tipo `software`) |
| **Qualsiasi lavoro con Adamo, D.** (medicina), anche se fosse Fascia A | **No**: solo la card in Publications, sottotitolo di medicina orale |
| Premi legati ai lavori di medicina (es. poster SIPMO) | No |
| Altri articoli, proceedings, relazioni a convegni, didattica | No |

Una news è "nuova" se non esiste già un post in `blog/` sullo stesso lavoro o evento (controlla titoli e DOI dentro `blog/*/index.html`). Le pubblicazioni Fascia A e i premi già presenti nel CV prima di questo aggiornamento, ma senza post, non generano news retroattive: segnalali nel report.

### I due posti di ogni news

1. `blog/<slug>/index.html`: l'articolo completo (slug breve, minuscolo, con trattini).
2. `blog.html`: una card in cima a `.post-list`, con `data-type` = `paper` | `award` | `milestone` | `talk` | `software`.

La riga "Latest" della homepage e la ricerca rapida si aggiornano da sole con lo script. Per una pubblicazione, aggiungi anche riassunto e link "Blog post →" nella sua card in Publications (sezione 8).

Formato data: nella card e nell'articolo `8 August 2026`. Usa la data di pubblicazione online dell'articolo (o dell'evento); se non la trovi, usa la data dell'aggiornamento.

Oggi il filtro ha i bottoni Papers, Awards e Milestones. Il tipo `software` ha già il colore (`.type.t-software`) ma non il bottone: al primo post di tipo `software` aggiungi in `#postFilters` `<button class="chip" type="button" data-filter="software" aria-pressed="false">Software</button>` (per `talk` servono sia il colore sia il bottone). Se introduci un tipo nuovo, aggiungi il colore in `css/site.css` (blocco `.type.t-paper::before …`: `.type.t-x::before { background: … }`) e un bottone filtro in `blog.html` (`#postFilters`: `<button class="chip" type="button" data-filter="x" aria-pressed="false">Xs</button>`).

### Scrivere il post

- **Copia la struttura** da un post esistente (es. `blog/themescope/index.html`):
  - `<title>`: `Titolo breve · Blog · Luca D'Aniello`, e la `meta description`;
  - `.kicker`: tipo e fonte, es. `New publication · Journal of Information Science · SAGE`, `Award`, `Career milestone`;
  - `h1.article-title`: il titolo, con l'ultima parola dentro `<em>` (viene evidenziata);
  - `.byline`: `<span><b>data</b></span>`, rivista ed editore, autori, `<span>N min read</span>` (parole / 200);
  - copertina (vedi regole sulle immagini);
  - `.article-body`: paragrafi, `<h2 id="…">` (id brevi in minuscolo con trattini), figure `<figure><img …><figcaption>…</figcaption></figure>`, poi `.cite-box` con la citazione completa e il pulsante Copy, poi `.article-actions` con i pulsanti (il primo `btn btn-ink`, gli altri `btn btn-line`: "Read the paper" col DOI, eventuali link a software o progetti);
  - colonna `aside.side`: "In this post" (link agli `h2`), "Paper" (DOI) e "Related" (due post vicini).
- **Contenuto:** leggi il PDF dell'articolo (cartella dei PDF; altrimenti online: abstract, introduzione, conclusioni) e spiega in modo divulgativo il problema, il contributo e perché conta. Nomina i coautori. Non inventare risultati che non sono nel paper. Per un premio, usa il testo del CV e, se esiste, il paper premiato.
- **Tono:** in inglese, in prima persona, caldo ma sobrio, come i post esistenti. 4–8 paragrafi, 2–3 sottotitoli. Il primo paragrafo ha il capolettera; se comincia con "I'm" o simili, scrivi `<p class="nodrop">`.

### Regole sulle immagini

**Articolo del blog: tre casi, in quest'ordine.**

1. **Luca ha fornito immagini** (nel prompt o in una cartella indicata): usale. La prima fa da copertina (`<figure class="article-cover">` per screenshot di documenti o certificati, `<figure class="article-cover photo">` per le foto), le altre vanno nel testo come `<figure>` con `<figcaption>`.
2. **Nessuna immagine fornita:** crea tu la copertina dall'intestazione della prima pagina del paper (rivista, titolo, autori), come in `assets/blog/refmatch-cover.png`. Puoi aggiungere una figura significativa del paper, con didascalia.
   - **Prima cerca il PDF** in `$HOME/mnt/06. Pubblicazioni/<anno>/` (per sigla della rivista, inizio del titolo o DOI). Se c'è, nella shell del Mac renderizza la parte alta della prima pagina direttamente in `assets/blog/`:
     ```python
     import fitz  # pip3 install --user -q pymupdf
     page = fitz.open(pdf)[0]; r = page.rect
     page.get_pixmap(dpi=200, clip=fitz.Rect(r.x0, r.y0, r.x1, r.y0 + r.height * 0.33)).save(out)
     ```
     Regola l'altezza del ritaglio in modo da includere titolo e autori, non l'abstract. Per una figura, usa `clip` sul suo riquadro nella pagina giusta.
   - **Se il PDF non c'è:** apri la pagina dell'articolo (DOI) nel browser integrato, fai uno screenshot e ritaglia con PIL solo il blocco titolo/autori; poi copialo in `assets/blog/` con `device_commit_files` (sezione 1).
   - **Controlla sempre l'immagine prima di usarla** (se è sul Mac, portala nella sessione con `device_stage_files` e guardala con Read): deve essere leggibile e non mostrare paywall, captcha, banner dei cookie o errori ("JavaScript is disabled", "Access denied"). Se non va bene, passa al caso 3.
3. **Nessuna immagine utilizzabile:** niente copertina e niente figure. Descrivi la news in modo più dettagliato: contesto, cosa è successo, perché conta, coautori, citazione e link.

Le immagini vanno in `assets/blog/` come `<slug>-cover.png` e `<slug>-<cosa>.png`. Dall'articolo si raggiungono con `../../assets/blog/…`, da `blog.html` con `assets/blog/…`.

### Card in `blog.html`

Con copertina (per una foto: `class="post-cover photo"`):

```html
                        <article class="post" data-type="paper" data-reveal>
                            <a class="post-cover" href="blog/<slug>/" tabindex="-1" aria-hidden="true"><img src="assets/blog/<slug>-cover.png" alt="" loading="lazy"></a>
                            <div>
                                <div class="post-meta"><span class="type t-paper">Paper</span><span>8 August 2026</span></div>
                                <h2><a href="blog/<slug>/">Titolo</a></h2>
                                <p>Una o due frasi.</p>
                                <a class="arrow-link" href="blog/<slug>/"><span>Read the post</span><svg class="arr-r" …></svg></a>
                            </div>
                        </article>
```

Senza immagini: `<article class="post no-cover" …>` e niente `<a class="post-cover">`.

### "On my desk" (`blog.html` › `#now`)

Elenco dei lavori in corso (`.desk`, una voce `<li>` con `.status`, titolo, una riga di dettagli e link). Quando il CV cambia lo stato di una voce (es. un lavoro "Accepted" ora pubblicato, un'organizzazione conclusa), aggiorna o togli la voce e segnalalo nel report; aggiorna "Updated <Month YYYY>". Non aggiungere voci nuove senza segnalarle in "Da decidere".

## 14. Verifica

Nella shell del Mac, dalla radice del repo, dopo le modifiche:

```sh
cd "$HOME/mnt/lucadaniello.github.io" && python3 tools/site/refresh.py && python3 tools/check_site.py
```

- `tools/site/refresh.py` ricalcola i dati derivati (mappa tematica, rete dei coautori, cifre e contatori, riga "Latest", post nella ricerca rapida, "Last updated" nei footer; la base della mappa `js/geo.js` se compare un paese nuovo, scaricando i confini da GitHub la prima volta). Stampa i numeri e i file cambiati. Se si ferma con "not found in the page", hai alterato un elemento che lo script cerca: ripristinalo come nei template.
- `tools/check_site.py` controlla che i tag siano bilanciati in tutte le pagine (blog compreso), che i link e le immagini locali esistano, che non ci siano DOI, titoli, corsi o convegni duplicati, che ogni convegno abbia gli attributi per la mappa, che blog e card coincidano, che ogni tipo del blog abbia colore e filtro, che i dati derivati siano aggiornati e che non siano finiti sul sito dati privati. Se esce con errori, correggili e rilancialo finché stampa `OK`. Riporta nel report i conteggi che stampa e gli eventuali avvisi.

Infine controlla con `git -C "$HOME/mnt/lucadaniello.github.io" diff --stat` e `git -C "$HOME/mnt/lucadaniello.github.io" status --short` che siano cambiati solo i file attesi. I `.DS_Store` modificati o cancellati (li crea il Finder) vanno bene; qualsiasi altro file inatteso blocca la pubblicazione: segnalalo nel report.

## 15. Report finale

Concludi ogni esecuzione con un report in italiano, **salvato anche in `tools/ultimo-report.md`** (sovrascrivi quello precedente), diviso così:

- **Aggiunto:** pagina per pagina, cosa è stato inserito.
- **Modificato:** dati aggiornati (badge, cifre, anni, link, metriche…), con il valore prima e dopo.
- **News create:** per ognuna, lo slug e quale dei tre casi immagine è stato applicato (e da dove viene l'immagine).
- **Da decidere:**
  - differenze che non hai applicato (es. voci presenti sul sito ma non nel CV, metriche Scholar non leggibili);
  - sezioni nuove proposte;
  - casi dubbi (es. un lavoro di cui non è chiaro se sia medico, una relazione senza "international"/"national", un lavoro che non ricade in nessun tema della mappa).
- **Verifica:** l'output riassunto di `tools/site/refresh.py` e di `tools/check_site.py`.
- **File toccati:** l'elenco (da `git diff --stat` e `git status --short`).
- **Pubblicazione:** l'hash del commit e l'esito del push e del deploy di GitHub Pages, oppure "Pubblicazione non eseguita: <motivo>" (in quel caso le modifiche restano nella working tree e Luca le carica lui).

Scrivi il report in `tools/ultimo-report.md` **prima** di pubblicare, con "Pubblicazione: in corso" (così entra nel commit); dopo il push aggiorna solo quella riga nel file (resterà come modifica locale fino al commit successivo) e riporta l'esito nella risposta finale.

Se non c'era niente da aggiornare, dillo in una riga, esegui comunque `tools/site/refresh.py`, aggiorna `tools/ultimo-aggiornamento.txt` e le metriche Scholar (se leggibili), e pubblica se qualcosa è cambiato.

## 16. Pubblicazione (commit e push con GitHub Desktop)

Il push non si può fare dalla shell (sezione 1). Si fa con l'uso del computer (strumenti `computer_*`) nell'app **GitHub Desktop** del Mac, dove Luca ha già fatto l'accesso a GitHub. Il Terminale non serve e non va usato (per l'uso del computer è in sola lettura).

**Prima di cominciare:** `tools/check_site.py` stampa `OK`, `git status --short` mostra solo i file attesi (sezione 14) e il report è salvato. Annota `git rev-parse HEAD` (commit di partenza).

1. **Accesso:** `computer_resolve_access` con `["GitHub Desktop"]`, poi `computer_request_access` con la voce restituita e il motivo "Pubblicare l'aggiornamento mensile del sito con commit e push". Se l'accesso viene negato, non arriva risposta o l'uso del computer non è attivo, **fermati qui**: pubblicazione non eseguita.
2. **Apri GitHub Desktop** (`computer_open_application`) e lavora con gli strumenti in background (`computer_app_screenshot`, `computer_app_click`, `computer_app_type`). Controlla nello screenshot che *Current Repository* sia `lucadaniello.github.io` e *Current Branch* sia `main`; se no, selezionali dai rispettivi menu a tendina.
3. **Allinea col remoto:** clicca *Fetch origin*. Se il pulsante diventa *Pull origin* (ci sono commit su GitHub che il Mac non ha), **non fare pull né merge**: fermati, pubblicazione non eseguita ("il remoto ha commit nuovi: serve un pull di Luca").
4. **Controlla i file** nella colonna *Changes*: devono essere quelli di `git status --short` (più eventuali `.DS_Store`). Se compare un file inatteso, toglici la spunta e segnalalo nel report. `.claude/` è in `.gitignore` e non deve comparire.
5. **Commit:** nel campo *Summary* scrivi `Aggiornamento mensile AAAA-MM-GG` (con la data di oggi). Nel campo *Description* scrivi in 2–5 righe cosa è cambiato (es. "2 pubblicazioni, 1 convegno, metriche Scholar"), poi una riga vuota e le righe di attribuzione richieste per i commit (`Co-Authored-By: …`). Clicca *Commit 1 file to main* / *Commit N files to main*.
6. **Push:** clicca *Push origin*. Aspetta qualche secondo e fai uno screenshot: il pulsante deve tornare a *Fetch origin* senza frecce né numeri. Se GitHub Desktop mostra un errore (credenziali, rete, conflitto), riportalo testualmente nel report e fermati.
7. **Verifica dalla shell:** `git -C "$HOME/mnt/lucadaniello.github.io" rev-parse HEAD` deve essere diverso dal commit di partenza e uguale a `git -C "$HOME/mnt/lucadaniello.github.io" ls-remote origin refs/heads/main`. Poi controlla il deploy (repo pubblica, nessun accesso richiesto): `curl -s "https://api.github.com/repos/lucadaniello/lucadaniello.github.io/actions/runs?per_page=1"` e leggi `head_sha`, `status`, `conclusion` (se è ancora `in_progress`, riprova dopo un minuto, al massimo 5 volte). Riporta nel report hash, esito del push e del deploy.
8. Chiudi GitHub Desktop solo se l'hai aperto tu.

**Regole:** un solo commit per esecuzione, solo sul branch `main`, mai force push, mai *Discard changes*, *Undo*, *Revert* o modifiche alla history; non toccare le impostazioni di GitHub Desktop né l'account. Se qualcosa non torna, fermati: è meglio lasciare le modifiche a Luca che pubblicare qualcosa di sbagliato.
