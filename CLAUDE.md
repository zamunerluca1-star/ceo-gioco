# Gioco CEO — istruzioni per Claude

Rispondi in italiano, in modo semplice: l'utente non è uno sviluppatore.

## Dove si lavora
- Il gioco è pubblicato con GitHub Pages: https://zamunerluca1-star.github.io/ceo-gioco/
- **Ogni modifica si fa in questo repository e va inviata su `main`** (commit + push). Non pubblicare più versioni dell'artifact su claude.ai: quella versione è ferma e serve solo a esportare vecchie carriere.
- Prima di modificare, aggiorna la copia: `git pull`.

## Quale file modificare
- Il gioco è tutto in **`scalata-ceo.html`**. Modifica solo quello.
- **Non modificare `index.html` a mano**: lo rigenera l'azione GitHub `.github/workflows/pubblica.yml` a ogni push su main (da `index-head.html` + `scalata-ceo.html`). Il sito si aggiorna in 1–3 minuti.
- Le nuove funzioni vanno aggiunte in fondo al blocco principale, prima della riga `try{window.claude?.hot?.snapshot?.(()=>({S,UI}))}catch(e){}`, usando il modello a involucro (`const _x=x; x=function(){..._x()}`) e i gestori `ACT` con `data-act`.

## Cloud (Supabase)
- `db.js` è l'unico punto che parla con Supabase; `config.js` contiene solo URL e chiave **pubblica** (publishable).
- **Mai** chiavi `service_role` / `secret`, password o token nel repository. Il repository è pubblico.
- La tabella `partite` è protetta da RLS (schema in `supabase/schema.sql`).

## Prova in locale
- `powershell -ExecutionPolicy Bypass -File crea-index.ps1` rigenera index.html sul PC per le prove.
