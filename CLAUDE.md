# Sito di Luca D'Aniello: istruzioni per l'aggiornamento

Sito accademico personale, statico (HTML/CSS/JS puro, nessuna build), pubblicato con GitHub Pages su <https://lucadaniello.github.io>.
Una volta al mese un'attività programmata di Claude legge il CV LaTeX di Luca e aggiorna il sito in autonomia. Questo file contiene tutto quello che serve per farlo.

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
- **Niente commit e niente push.** Lascia le modifiche nella working tree: Luca le controlla e le carica lui con git.

## 2. Cadenza mensile

Il task è programmato **ogni settimana**, così se il Mac è spento il lunedì, ci riprova la settimana dopo. Il file `tools/ultimo-aggiornamento.txt` fa sì che l'aggiornamento vero avvenga una volta al mese.

- **All'inizio** (dopo il controllo delle cartelle): leggi il file. Se contiene una data di meno di 28 giorni fa, fermati subito senza toccare nulla e rispondi solo "Aggiornamento non dovuto: ultimo il <data>". Se il file manca, procedi.
- **Alla fine:** scrivici la data di oggi (`AAAA-MM-GG`).
- **Se Luca chiede esplicitamente di aggiornare adesso**, ignora il controllo dei 28 giorni.

## 3. Regole generali

- **Il CV è la fonte di verità per i dati.** Struttura, stile e testi descrittivi del sito restano come sono: aggiorni i contenuti, non riprogetti.
- **Il CV è in inglese, come il sito.** Quando la terminologia del CV e quella del sito differiscono, mantieni quella del sito (tabella dei corsi nella sezione Teaching). I titoli dei lavori restano nella lingua originale.
- **Dati personali:** dal CV non pubblicare mai codice fiscale, numero di telefono, email personale (gmail) o indirizzo. L'unica email pubblica è `luca.daniello@unina.it`.
- **Non cancellare** voci presenti sul sito solo perché mancano nel CV: segnalale nel report. Unica eccezione: un preprint che nel CV risulta pubblicato (vedi sotto).
- **Non creare sezioni nuove.** Se il CV contiene un tipo di informazione che sul sito non ha una sezione e che non è tra le esclusioni (sezione 6), proponila nel report.
- **Nessun duplicato.** Prima di aggiungere qualcosa, controlla che non ci sia già: le pubblicazioni per DOI (o titolo), i convegni per sigla, anno **e** nome (esistono due "ASA 2021" diversi), i corsi per titolo.
- **Se un'informazione è ambigua**, non indovinare: lascia il sito com'è e mettila in "Da decidere" nel report.

## 4. Input

- **CV:** `$HOME/mnt/CV_LaTeX/CV_LucaDAniello_EN_v4.tex`. È il sorgente LaTeX del CV in inglese, sempre aggiornato, ed è l'unica fonte da leggere.
  - `CV_LucaDAniello_IT_v4.tex` (stessa cartella) serve **solo** per i titoli italiani dei corsi (`.teaching-card-it`).
  - Ignora i PDF, i `.log`, i file `cvstyle*.sty`, le cartelle `Archive/` e `img/`.
  - Se il nome del file cambia (es. `_v5.tex`), usa il `.tex` inglese più recente in quella cartella e segnalalo nel report.
- **PDF delle pubblicazioni:** `$HOME/mnt/06. Pubblicazioni/`.
  - Sottocartelle per anno; dentro ogni anno una cartella per lavoro, chiamata `<SIGLA RIVISTA> - <inizio del titolo>` (es. `2026/ERSS - Energy transition as the core/`).
  - I preprint stanno in cartelle `ARXIV - …`, i proceedings in `CONVEGNO …` o `<SIGLA CONVEGNO> - Proceedings`.
  - Se in una cartella ci sono più file, usa la versione pubblicata dall'editore (es. `1-s2.0-…-main.pdf` per Elsevier, oppure il file col titolo dell'articolo). Controlla sulla prima pagina che il titolo corrisponda.
  - Non usare `Importanti da leggere/` (lavori di altri autori), `Papers pubblicati/`, `Pubblicazioni.xlsx`, `Editorial Plan 2023.docx`.
- **Google Scholar** (fonte di H-index e citazioni): <https://scholar.google.com/citations?user=IXJxh0MAAAAJ&hl=en>. Vedi "H-index e citazioni" per come leggerlo.

## 5. Leggere il CV

Il file `.tex` è testo: leggilo direttamente (`cat`, `grep`, `sed -n`), senza compilarlo né convertirlo. Lo script `tools/cv_extract.py` serviva per il vecchio `.docx` e non va più usato. Com'è fatto il file:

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

## 6. Mappa del sito: dove va ogni sezione del CV

| Sezione del CV | Dove va sul sito |
|---|---|
| Intestazione, Profile, Current Position, Education | `index.html`: hero (ruolo) e biosketch (`#about`) |
| Working Papers | `research.html` › Working Papers & Preprints (solo quelli con DOI/arXiv) |
| Journal Articles | `research.html` › Scientific Articles |
| Books and Monographs | `research.html` › Books & Monographs |
| Conference Proceedings | `research.html` › Conference Proceedings |
| Participation in Research Projects | `research.html` › Research Projects (`#projects`) |
| Software and R Packages | `software.html` (+ cifre di installazione nel biosketch) |
| Teaching Activities › Courses taught, Teaching assistance | `teaching.html` › University Courses |
| Teaching Activities › Other teaching activities (solo corsi come ENAIP/IFTS) | `teaching.html` › Doctoral Courses & Seminars |
| Teaching and Talks in PhD Programmes, Advanced Training, Workshops and Seminars | `teaching.html` › Doctoral Courses & Seminars |
| Talks at International and National Conferences | `outreach.html` › Conference Participation |
| Organization of International and National Conferences | `outreach.html` › Conference Organization & Chairs › "Local Organizing Committees" |
| Organization and Chairing of Sessions | `outreach.html` › Conference Organization & Chairs › "Session Chairs" |
| Summer School in Science Mapping (prima voce di "Participation in … Research Groups") | `outreach.html` › "Summer School Organization" |
| Editorial Board Membership | `outreach.html` › riquadro "Editorial Roles" |
| Membership of Scientific Societies | `outreach.html` › riquadro "Scientific Societies" |
| Participation in National and International Research Groups (le altre voci) | `outreach.html` › Research Group Memberships |
| Link ai profili (intestazione e blocco Research) | `contact.html`, icone social in `index.html` |
| National and International Awards and Honours for Research | solo come news + post del blog (sezione 13) |

**Non vanno sul sito:** Academic Professional Experience (assegni, contratti, visiting), Reviewing Activity, Roles in Examination, Graduation and Selection Committees, "Subject expert / Cultore della materia", le metriche Scopus, i dati anagrafici e di contatto privati, la dichiarazione privacy e la firma in fondo.

## 7. Elementi condivisi

- **Navbar e footer** sono copiati in ogni pagina, compresi `blog/*/index.html` (lì con percorsi `../../`). Se cambia qualcosa che compare in tutte le pagine (es. il ruolo "Assistant Professor (RTD-A)" nel footer, nel `<title>` o nella `meta description`), aggiornalo ovunque con un find/replace su tutti i file `.html`.
- **Animazioni:** gli elementi hanno la classe `reveal-up` (con `delay-1`…`delay-3` facoltativi). Mettila anche sugli elementi nuovi.
- **CSS:** tutto in `css/style.css`. **JS:** `js/main.js` (contatori, filtri, pulsante Cite, carousel), `js/network.js` (animazione dell'hero). Per aggiornare i contenuti non serve toccarli.

## 8. Research (`research.html`)

### Pubblicazioni

Quattro sottosezioni `.subsection` con `data-pub-group` = `journal` | `book` | `conference` | `preprint`. Dentro ognuna, le card sono in ordine di anno decrescente.

**Template della card:**

```html
<!-- Nome breve -->
<div class="pub-card reveal-up">
    <div class="pub-year">2026</div>
    <div class="pub-body">
        <div class="pub-badges"><span class="badge badge-journal">Journal</span><span class="badge badge-fascia">FASCIA A - AREA 13 STAT-03/B</span></div>
        <h4 class="pub-title">Titolo completo</h4>
        <p class="pub-meta">Aria, M., <strong>D'Aniello, L.</strong>, &amp; Spano, M.</p>
        <p class="pub-venue"><em>Scientometrics</em>, 129(11), 7055–7081 · Springer · DOI: 10.1007/s11192-024-05161-6</p>
        <a href="https://doi.org/10.1007/s11192-024-05161-6" target="_blank" rel="noopener" class="pub-link"><i class="fas fa-external-link-alt"></i> View</a>
    </div>
</div>
```

- **Autori:** come nel CV, con `<strong>D'Aniello, L.</strong>` e `&amp;`. Per le liste lunghe usa `…` come nel CV.
- **Venue:** `<em>Rivista</em>`, poi volume(numero) e pagine se ci sono, poi editore e `DOI: …`, separati da ` · `. Mantieni esattamente questo formato: il pulsante "Cite" (`js/main.js`) ricava rivista, volume, pagine, DOI e ISBN proprio da qui. Se il CV non indica l'editore, ricavalo dal prefisso del DOI (`10.1016` Elsevier, `10.1007` Springer, `10.1177` SAGE, `10.1111` Wiley, `10.3389` Frontiers, `10.1038` Springer Nature, `10.5281` Zenodo).
- **Link:** `https://doi.org/<DOI>`. Se non c'è un DOI, niente link.
- **Badge:**
  - `badge-journal` "Journal", `badge-book` "Book", `badge-conf` "Proceedings";
  - per i preprint `badge-preprint` "Preprint" + `badge-arXiv` "arXiv", oppure solo `badge-preprint` "Under Review";
  - `badge-software` "Software" per i paper che presentano un software;
  - **`badge-fascia` "FASCIA A - AREA 13 STAT-03/B" c'è se e solo se la voce del CV inizia con `\item \fasciaA`.** Se sito e CV non coincidono, allinea al CV e indicalo nel report.
- **Scientific Articles** è divisa in blocchi segnati da commenti HTML:
  1. un blocco iniziale con i lavori più recenti;
  2. `<!-- Fascia A -->` (Fascia A meno recenti);
  3. `<!-- Statistica -->` (altri lavori statistici);
  4. `<!-- Medicina -->`.

  Un nuovo articolo non medico va in cima alla lista, preceduto da un commento col nome breve. Un nuovo articolo medico va in cima al blocco `<!-- Medicina -->`. Sono medici gli articoli con **Adamo, D.** tra gli autori, quelli del gruppo Burning Mouth Syndrome / SIPMO e quelli su riviste di odontoiatria o medicina orale.
- **Dati cambiati:** se una pubblicazione già sul sito ha nel CV volume, numero, pagine o DOI diversi (es. un articolo "online first" che ha ricevuto il fascicolo), aggiorna la card e indicalo in "Modificato".
- **Da preprint a pubblicato:** se un lavoro che sul sito è tra i preprint compare nel CV come articolo su rivista, togli la card dai preprint e crea la card in Scientific Articles. Per le news conta come nuova pubblicazione.
- **Contatori:** il totale delle pubblicazioni e il dettaglio (articles · books · proceedings) sono calcolati da `js/main.js` contando le card; i preprint sono esclusi. Non modificarli a mano.

### H-index e citazioni

Vengono da **Google Scholar**, non dal CV. Google blocca spesso gli accessi automatici, quindi:

1. Apri il profilo Scholar con il browser integrato (`Claude_Browser__preview_start` con l'URL del profilo) e leggi la tabella delle metriche con `Claude_Browser__get_page_text`. Prendi la colonna **"All"** di *Citations* e *h-index*. Poi chiudi la scheda.
2. Se compare un captcha, una pagina "unusual traffic" / `google.com/sorry`, un errore 429 o il browser non è disponibile, **non insistere e non provare altre strade**: lascia i valori come sono e scrivi nel report "Metriche Scholar non aggiornate: <motivo>", con i valori attuali del sito, così Luca le aggiorna a mano.
3. Se li hai letti, nel banner aggiorna i due `data-target` ("H-index" e "Citations") e la riga `Metrics updated <Month YYYY>` col mese corrente in inglese.

### Research Projects

Card `.project-card` dentro `.projects-grid`: badge del programma (`project-badge`; aggiungi la classe `pnrr` per i PNRR), anni, titolo, una frase di descrizione in inglese, link al sito del progetto se esiste, ruolo e PI. Nuovi progetti in testa; aggiorna gli anni se cambiano nel CV.

### Research Areas & Interests

Non modificarle in autonomia. Se il profilo del CV introduce un'area nuova, proponila nel report. I tag degli interessi sono duplicati anche in `index.html`.

## 9. Software (`software.html`)

Una `<section>` per pacchetto (TALL, bibliometrix, themescopeR), con sfondo alternato (`section` / `section section-alt`). Ogni sezione contiene: intestazione (logo in `loghi/`, nome, tagline, `.software-pills` con tipo, numero di installazioni e licenza), testo descrittivo, `.sf-features`, `.sf-actions` (sito del pacchetto, paper).

- **Aggiorna** le cifre di installazione (pill, testo descrittivo e biosketch in `index.html`), i link e il paper di riferimento quando il CV li cambia.
- **Pacchetto nuovo:** aggiungi una sezione con la stessa struttura, rispettando l'alternanza degli sfondi. Il logo va preso dal sito o dal repository del pacchetto e salvato in `loghi/`; se non lo trovi, usa un'icona Font Awesome dentro `.sf-logo-wrap`.

## 10. Teaching (`teaching.html`)

### University Courses

Una `.teaching-card` per insegnamento, con titolo inglese in `.teaching-card-title` e titolo italiano in `.teaching-card-it`. Un insegnamento compare una sola volta, anche se tenuto in più anni o sia come titolare sia come assistente (es. Sample Surveys). Comprende titolarità e assistenza. I nuovi insegnamenti vanno in coda alla griglia, con il titolo italiano preso dalla stessa riga della tabella in `CV_LucaDAniello_IT_v4.tex`.

Corrispondenza tra titoli del CV e titoli del sito (usa sempre quelli del sito):

| Titolo nel CV | `.teaching-card-title` sul sito | `.teaching-card-it` |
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

### Doctoral Courses & Seminars

`.timeline-item`, dal più recente:

- `.timeline-marker blue`;
- data in `.timeline-years` (`Jan 2026`, `May 2026`; per gli anni accademici `2026/27`);
- titolo `<h3>`;
- `.timeline-place` = "Programma o evento · Istituzione";
- `<p>` con il tipo: `Lecture`, `Lecturer`, `Seminar`, `Invited talk`, `Keynote`, `Doctoral course`.

Qui vanno anche summer school, master e corsi di alta formazione (es. ENAIP/IFTS).

## 11. Outreach (`outreach.html`)

- **Conference Participation:** una `.conf-card` per evento, dal più recente:
  - in `.conf-top`, `conf-acronym` (es. `JADT 2026`) e il badge `badge-conf` "International" o "National";
  - `.conf-name` con il nome completo;
  - `.conf-meta` con data (`8&ndash;10 July 2026`) e luogo (`Palermo, Italy`).

  Se a un evento ci sono più relazioni (es. due talk a SIS/DIAS 2025), la card resta una sola.
- **Conference Organization & Chairs:** voci `<li><i class="fas fa-circle-dot"></i><span>…</span></li>` nelle liste "Local Organizing Committees", "Session Chairs" e "Summer School Organization", dalla più recente.
- **Editorial Roles** e **Scientific Societies:** riquadri laterali; aggiungi o aggiorna le voci seguendo il formato di quelle esistenti.
- **Research Group Memberships:** `.project-card` con badge `From <anno>`, nome, descrizione, ambito (International / Institutional) e sede.

## 12. Homepage (`index.html`) e Contact

- **Hero:** nome, ruolo (`.hero-role`), dipartimento. Aggiornali se cambia la posizione (e in quel caso aggiorna anche i footer di tutte le pagine).
- **Biosketch (`#about`):** allinea i fatti al CV (posizione, abilitazione, dottorato e supervisore, numero di installazioni dei software, ruoli) senza riscrivere lo stile del testo.
- **Contact:** email istituzionale, profili accademici (Scholar, ORCID, ResearchGate, Scopus, GitHub, LinkedIn) e siti dei progetti. Aggiorna solo se il CV cambia un link.

## 13. News e blog

### Quando si crea una news

| Evento nel CV | News + post del blog? |
|---|---|
| **Nuova pubblicazione Fascia A (`\fasciaA`)** | **Sì, sempre**, oltre alla card in Research |
| Nuovo premio per attività di ricerca | Sì (tipo `award`) |
| Traguardo di carriera: nuova posizione, abilitazione | Sì (tipo `milestone`) |
| Nuovo pacchetto software pubblicato | Sì (tipo `software`: alla prima occorrenza aggiungi colore e filtro, vedi sotto) |
| **Qualsiasi lavoro con Adamo, D.** (medicina), anche se fosse Fascia A | **No**: solo la card in Research, blocco Medicina |
| Premi legati ai lavori di medicina (es. poster SIPMO) | No |
| Altri articoli, proceedings, relazioni a convegni, didattica | No |

Una news è "nuova" se non esiste già un post in `blog/` sullo stesso lavoro o evento (controlla titoli e DOI dentro `blog/*/index.html`). Le pubblicazioni Fascia A e i premi già presenti nel CV prima di questo aggiornamento, ma senza post, non generano news retroattive: segnalali nel report.

### I tre posti di ogni news

Sempre con la più recente in cima:

1. `blog/<slug>/index.html`: l'articolo completo (slug breve, minuscolo, con trattini).
2. `blog.html`: una card in cima a `.blog-list`, con `data-type` = `paper` | `award` | `milestone` | `talk` | `software`.
3. `index.html`: una `.news-card` in cima a `#newsTrack` (carousel Latest News). Tieni in homepage le 8 news più recenti, togliendo dal carousel le più vecchie (restano nel blog).

Formato data: homepage `8 Aug 2026`; blog e articolo `8 August 2026 · New publication`. Usa la data di pubblicazione online dell'articolo (o dell'evento); se non la trovi, usa la data dell'aggiornamento.

Se introduci un tipo nuovo, aggiungi il colore in `css/style.css` (blocco "Cover type tags": `.news-tag.tag-x, .blog-cover-tag.tag-x, .blog-post-tag.tag-x`) e un bottone filtro in `blog.html`.

### Scrivere il post

- Copia la struttura da un post esistente (es. `blog/reference-matching/index.html`):
  - `<title>`: `Titolo breve | Blog · Luca D'Aniello`;
  - `meta description`;
  - `page-tag`: es. "New Publication", "Award", "Career Milestone";
  - `page-title` breve;
  - `.article-meta`: data, rivista ed editore, autori;
  - copertina (vedi regole sulle immagini);
  - `.article-body` con paragrafi e `<h2>`;
  - `.article-callout` con la citazione completa;
  - `.article-actions` con i pulsanti "Read the paper" (DOI) ed eventuali link a software o progetti.
- **Contenuto:** leggi il PDF dell'articolo (cartella dei PDF; altrimenti online: abstract, introduzione, conclusioni) e spiega in modo divulgativo il problema, il contributo e perché conta. Nomina i coautori. Non inventare risultati che non sono nel paper. Per un premio, usa il testo del CV e, se esiste, il paper premiato.
- **Tono:** in inglese, in prima persona, caldo ma sobrio, come i post esistenti. 4–8 paragrafi, 2–3 sottotitoli.

### Regole sulle immagini

**Anteprima Latest News (homepage): mai immagini.** La card è solo testo:

```html
<a href="blog/<slug>/" class="news-card">
    <div class="news-body">
        <div class="news-meta">
            <span class="news-tag tag-paper">Paper</span>
            <span class="news-date"><i class="far fa-calendar"></i> 8 Aug 2026</span>
        </div>
        <span class="news-title">Titolo breve</span>
        <span class="news-excerpt">Una o due frasi.</span>
        <span class="news-more">Read more <i class="fas fa-arrow-right"></i></span>
    </div>
</a>
```

**Articolo del blog: tre casi, in quest'ordine.**

1. **Luca ha fornito immagini** (nel prompt o in una cartella indicata): usale. La prima fa da copertina (`.article-cover cover-doc` per screenshot di documenti o certificati, `cover-photo` per le foto), le altre vanno nel testo come `<figure class="article-fig">` con `<figcaption>`.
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
3. **Nessuna immagine utilizzabile:** niente `.article-cover` e niente figure. Descrivi la news in modo più dettagliato: contesto, cosa è successo, perché conta, coautori, citazione e link.

Le immagini vanno in `assets/blog/` come `<slug>-cover.png` e `<slug>-<cosa>.png`.

### Card in `blog.html`: segue l'articolo

Se l'articolo ha una copertina, la card usa la stessa immagine:

```html
<article class="blog-post reveal-up" data-type="paper">
    <div class="blog-cover cover-doc">
        <span class="blog-cover-tag tag-paper">Paper</span>
        <img src="assets/blog/<slug>-cover.png" alt="...">
    </div>
    <div class="blog-post-body">
        <span class="blog-date"><i class="far fa-calendar"></i> 8 August 2026 · New publication</span>
        <h2 class="blog-post-title"><a href="blog/<slug>/">Titolo</a></h2>
        <p class="blog-excerpt">…</p>
        <a href="blog/<slug>/" class="blog-readmore">Read more <i class="fas fa-arrow-right"></i></a>
    </div>
</article>
```

Se l'articolo non ha immagini, usa la variante `no-cover`, con il tag dentro il corpo:

```html
<article class="blog-post no-cover reveal-up" data-type="paper">
    <div class="blog-post-body">
        <span class="blog-post-tag tag-paper">Paper</span>
        <span class="blog-date"><i class="far fa-calendar"></i> 8 August 2026 · New publication</span>
        <h2 class="blog-post-title"><a href="blog/<slug>/">Titolo</a></h2>
        <p class="blog-excerpt">…</p>
        <a href="blog/<slug>/" class="blog-readmore">Read more <i class="fas fa-arrow-right"></i></a>
    </div>
</article>
```

## 14. Verifica

Nella shell del Mac, dalla radice del repo:

```sh
cd "$HOME/mnt/lucadaniello.github.io" && python3 tools/check_site.py
```

Lo script controlla che i tag siano bilanciati in tutte le pagine (blog compreso), che i link e le immagini locali esistano, che non ci siano DOI, titoli, corsi o convegni duplicati, che il carousel abbia al massimo 8 news, che ogni tipo del blog abbia colore e filtro e che non siano finiti sul sito dati privati. Se esce con errori, correggili e rilancialo finché stampa `OK`. Riporta nel report i conteggi che stampa (card per gruppo, badge Fascia A, news) e gli eventuali avvisi.

Infine controlla con `git -C "$HOME/mnt/lucadaniello.github.io" diff --stat` che siano cambiati solo i file attesi.

## 15. Report finale

Concludi ogni esecuzione con un report in italiano, **salvato anche in `tools/ultimo-report.md`** (sovrascrivi quello precedente), diviso così:

- **Aggiunto:** pagina per pagina, cosa è stato inserito.
- **Modificato:** dati aggiornati (badge, cifre, anni, link, metriche…), con il valore prima e dopo.
- **News create:** per ognuna, lo slug e quale dei tre casi immagine è stato applicato (e da dove viene l'immagine).
- **Da decidere:**
  - differenze che non hai applicato (es. voci presenti sul sito ma non nel CV, metriche Scholar non leggibili);
  - sezioni nuove proposte;
  - casi dubbi (es. un lavoro di cui non è chiaro se sia medico, una relazione senza "international"/"national").
- **Verifica:** l'output riassunto di `tools/check_site.py`.
- **File toccati:** l'elenco (da `git diff --stat` e `git status --short`), così che Luca possa controllare il diff prima di caricare.

Se non c'era niente da aggiornare, dillo in una riga e aggiorna comunque `tools/ultimo-aggiornamento.txt` e le metriche Scholar (se leggibili).
