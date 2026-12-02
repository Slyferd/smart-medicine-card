# Changelog

## 0.6.0
- **Editor visuale**: la card si configura dall'interfaccia di Home Assistant (titolo, posti, azioni delle icone), senza scrivere YAML. Indica quanti posti ha trovato negli helper, avvisa se non corrispondono e se manca Browser Mod.
- Aggiungendo la card dal selettore, il numero di posti viene letto dagli helper già creati.
- **Browser Mod ora è necessario**: ingranaggio e campanella aprono i pannelli Medicine e Notifiche in un popup di Browser Mod invece di allungare la card. I pannelli dentro la card sono stati tolti; senza Browser Mod la card mostra un avviso.

## 0.5.0
- Seconda icona (campanella) accanto all'ingranaggio: apre il pannello Notifiche. L'ingranaggio apre il pannello Medicine. La campanella compare solo se gli helper delle notifiche esistono.
- I due pannelli sono separati: niente più barra delle schede Medicine / Notifiche, ogni icona apre solo il suo.
- Icone in alto a destra disposte in orizzontale, con forma quadrata ad angoli arrotondati ed effetto al passaggio del mouse (si illuminano e si alzano leggermente).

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
