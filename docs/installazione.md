# Installazione

## Requisito: Browser Mod

La card usa [Browser Mod](https://github.com/thomasloven/hass-browser_mod) per aprire i pannelli Medicine (ingranaggio) e Notifiche (campanella)
in un popup. Installalo prima della card:

1. Marketplace (o HACS) → cerca **Browser Mod** → Download
2. Riavvia Home Assistant
3. Impostazioni → Dispositivi e servizi → **Aggiungi integrazione** → *Browser Mod*
4. Ricarica il browser

Senza Browser Mod la card mostra un avviso al posto dei pannelli.

## Con Marketplace / HACS (consigliato)

Da Home Assistant 2026.11 HACS è integrato nel **Marketplace** (Impostazioni → Marketplace).
Prima della 2026.11 si usa l'app HACS, con gli stessi passaggi.

Il modo più rapido è il pulsante qui sotto, che apre la card direttamente nel tuo Home Assistant:

[![Apri il tuo Home Assistant e mostra Smart Medicine Card nel Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=Slyferd&repository=smart-medicine-card&category=plugin)

In alternativa, a mano:

1. Marketplace → menu a tre puntini → **Custom repositories**
2. Incolla l'URL di questo repository, categoria **Dashboard** (Lovelace)
3. Installa **Smart Medicine Card**: la risorsa viene aggiunta in automatico
4. Ricarica il browser con la cache svuotata (Ctrl+F5)

## A mano

1. Copia `smart-medicine-card.js` in `/config/www/` (con "File editor" o "Studio Code Server":
   crea il file e incolla il contenuto, oppure trascinalo nella cartella)
2. Aggiungi la risorsa: Impostazioni → **Plance** (in inglese *Dashboards*) → menu a tre puntini → **Risorse** → Aggiungi risorsa
   - URL: `/local/smart-medicine-card.js`
   - Tipo: **Modulo JavaScript**
   - Se la voce Risorse non compare, attiva la **Modalità avanzata** nel profilo utente
3. Ricarica il browser con la cache svuotata (Ctrl+F5)

## Cartella packages

Se non li usi ancora, abilita i packages in `configuration.yaml`:

```yaml
homeassistant:
  packages: !include_dir_named packages
```

Poi copia `medicine_package.yaml` in `/config/packages/` e riavvia.

## Notifiche

Serve l'app companion di Home Assistant. Il nome del servizio si trova in
Strumenti per sviluppatori → Azioni, cercando `notify.mobile_app_`.
Su Android la notifica resta fissa finché non rispondi (`persistent: true`);
su iOS non esiste, ma la notifica viene rinviata ogni N minuti.

## Automazioni (3 file, uno alla volta)

L'editor delle automazioni accetta **una automazione per volta**. Per ognuno dei 3 file in
`output/automazioni_da_incollare/`:

1. Impostazioni → Automazioni e scene → **Crea automazione** → *Crea nuova automazione*
2. Menu a tre puntini → **Modifica in YAML**
3. Cancella il contenuto, incolla il file (da `alias:` in poi) e **Salva**

Chi preferisce modificare `automations.yaml` a mano può invece accodare `output/medicine_automations.yaml`
(non incollarlo nell'editor UI: contiene una lista e dà errore).

## Aggiornare dalla 0.1 alla 0.2

La 0.2 cambia gli helper (ora a "slot"), quindi serve un piccolo passaggio in più:

1. Sostituisci `/config/packages/medicine_package.yaml` con il nuovo (stesso nome)
2. Elimina le vecchie automazioni "Medicine - ..." e crea le 3 nuove dai file in `automazioni_da_incollare/`
3. Sostituisci `smart-medicine-card.js` in `/config/www/`. Per evitare la cache, nella risorsa
   (Plance → ⋮ → Risorse) cambia l'URL in `/local/smart-medicine-card.js?v=0.2.0`
4. Riavvia Home Assistant
5. Impostazioni → Automazioni e scenari → **Script** → "Medicine - carica elenco iniziale" → Esegui (una sola volta)
6. Sostituisci la configurazione della card con `output/card.yaml`

I vecchi helper `med_<nome>_presa` spariscono da soli al riavvio.

## Aggiornare dalla 0.2 alla 0.3

Le automazioni non cambiano. Servono solo:

1. Sostituisci `/config/packages/medicine_package.yaml` e `/config/www/smart-medicine-card.js`
2. Nella risorsa (Plance → ⋮ → Risorse) cambia l'URL in `/local/smart-medicine-card.js?v=0.3.0`
3. Strumenti per sviluppatori → Ricaricamento della configurazione YAML → ricarica *Input boolean*, *Input select* e *Script* (oppure riavvia Home Assistant)
4. Ricarica il browser con la cache svuotata

**Non** rieseguire "Medicine - carica elenco iniziale": sovrascriverebbe le modifiche fatte dalla card.

## Aggiornare dalla 0.3 alla 0.4

Come per la 0.3: sostituisci `medicine_package.yaml` e `smart-medicine-card.js`, cambia l'URL della risorsa in
`...js?v=0.4.0`, ricarica *Input text*, *Input boolean*, *Input select* e *Script* (o riavvia) e svuota la cache del browser.
Poi tocca la campanella (pannello Notifiche) e scegli telefoni, altoparlanti e persone. Fino ad allora vale il predefinito del JSON.
Non rieseguire lo script "carica elenco iniziale" se hai già modificato elenco o impostazioni dalla card.

## Aggiornare dalla 0.4 alla 0.5

Cambia solo la card: helper, script e automazioni restano uguali.

- Con il Marketplace: compare l'aggiornamento della card, premi **Aggiorna** e ricarica il browser con la cache svuotata
- A mano: sostituisci `/config/www/smart-medicine-card.js`, cambia l'URL della risorsa in `...js?v=0.5.0` e svuota la cache del browser

## Aggiornare dalla 0.5 alla 0.6

Cambia solo la card: helper, script e automazioni restano uguali.

1. Installa [Browser Mod](https://github.com/thomasloven/hass-browser_mod) se non lo hai già (vedi *Requisito: Browser Mod* sopra): da questa versione i pannelli si aprono solo nel suo popup
2. Aggiorna la card dal Marketplace e ricarica il browser con la cache svuotata (Ctrl+F5)
3. Facoltativo: apri la card in modifica, ora c'è l'editor visuale
