# Changelog

## Non rilasciato
- Seconda icona (campanella) accanto all'ingranaggio: apre direttamente la scheda Notifiche del pannello Impostazioni. L'ingranaggio apre la scheda Medicine. La campanella compare solo se gli helper delle notifiche esistono.

## 0.4.0
- Dalla card si scelgono i telefoni, gli altoparlanti Alexa e le persone (presenza) da elenchi rilevati in Home Assistant.
- Più destinatari: la notifica può arrivare a più telefoni e a più altoparlanti.
- `notify_service`, `alexa_service` e `presence_entities` del JSON diventano valori predefiniti.

## 0.3.0
- Ingranaggio con pannello Impostazioni: scheda Medicine (elenco) e scheda Notifiche.
- Annuncio vocale su Alexa (facoltativo), anche solo se sei a casa; ripetizione della voce a scelta.
- Intervallo di ripetizione della notifica scelto dalla card (5, 10, 15, 30 minuti).
- L'icona `settings_action` diventa "tune" per non confondersi con l'ingranaggio.

## 0.2.0
- Elenco modificabile dalla card: aggiungi, modifica orario/giorni/dose/icona, elimina (con conferma). Persistente.
- Nuova architettura a "slot" (`input_text`): l'automazione dei promemoria è generica, non va più rigenerata.
- Correzione: nel ciclo di notifica il confronto della data era sbagliato e la notifica si ripeteva una sola volta.
- Al termine del ciclo la notifica sul telefono viene rimossa.
- Test di rendering (`npm test`). La modalità `medicines` (elenco fisso) resta supportata.

## 0.1.2
- Le automazioni sono ora 3 file singoli con `alias` e `description`, incollabili nell'editor UI.
- Un'unica automazione "promemoria" per tutte le medicine (un trigger per medicina).

## 0.1.1
- Nuovo campo `dose` (card e notifica).
- I file `*.local.json` sono ignorati da git per i dati personali.

## 0.1.0
- Prima versione: card con elenco delle medicine di oggi, barra di avanzamento,
  tasti Presa / Dimenticata, annulla, giorni della settimana, orario fisso o modificabile.
- Generatore `tools/genera_package.py`: helper, script, automazioni e card da un solo JSON.
- Notifica ripetuta con azioni Presa / Dimenticata finché non rispondi.
