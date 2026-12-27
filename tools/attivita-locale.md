# Attività programmata locale (Claude Code Desktop)

Dove: app desktop di Claude › scheda **Code** › **Scheduled** › **New task**.

- **Name:** aggiornamento-sito
- **Advanced settings › General:** attiva **Only on this computer**
- **Local folder:** `/Users/lucadaniello/Documents/GitHub/lucadaniello.github.io`
- **Trigger:** Weekly, lunedì, 10:17 (o l'orario che preferisci)
- **Permission mode:** Accept edits
- **Model:** quello che preferisci (Opus per i post del blog)

## Istruzioni (da incollare)

Aggiorna e pubblica il sito personale di Luca D'Aniello (lucadaniello.github.io) seguendo alla lettera CLAUDE.md, nella radice di questa cartella.

1. Leggi CLAUDE.md per intero e seguilo dall'inizio alla fine: controllo delle cartelle (repo e le due cartelle Dropbox del CV e dei PDF), controllo dei 28 giorni con tools/ultimo-aggiornamento.txt, allineamento del repo (sezione 16, "Prima di modificare"), lettura del CV LaTeX, aggiornamento delle pagine e dei post del blog, metriche Google Scholar con Claude in Chrome (se c'è un captcha o Chrome non è disponibile, lasciale com'erano e segnalalo), tools/site/refresh.py e tools/check_site.py finché stampa OK, report in tools/ultimo-report.md.
2. Pubblica con git come descritto nella sezione 16: un solo commit su main e git push origin main, solo se check_site.py stampa OK e git status mostra solo i file attesi. Mai force push, rebase, reset o modifiche alla history; se il push non riesce, lascia il commit in locale e scrivilo nel report.
3. Se l'aggiornamento non era dovuto, fermati senza notifiche. Altrimenti, alla fine manda la notifica del Mac con l'esito (sezione 15) e rispondi con il report finale in italiano.

## Primo avvio

1. Dopo **Create**, clicca **Run now** e apri la sessione dell'esecuzione (History).
2. Rispondi alle richieste di permesso scegliendo **always allow** per i comandi di git, python e Chrome: le esecuzioni successive non si fermeranno più.
3. Quell'esecuzione si fermerà al controllo dei 28 giorni ("Aggiornamento non dovuto"): è normale. Per una prova completa, apri una sessione locale nella stessa cartella e scrivi "aggiorna il sito adesso seguendo CLAUDE.md" (una richiesta esplicita salta il controllo dei 28 giorni).
4. Quando funziona, mettere in pausa l'attività cloud "Aggiornamento mensile sito lucadaniello.github.io" (se non è già in pausa).
