# Configurazione

## File JSON del generatore

| Campo | Obbligatorio | Descrizione |
|---|---|---|
| `notify_service` | sì | Es. `notify.mobile_app_il_tuo_telefono` |
| `slots` | no | Quanti posti per le medicine (default 12, max 99) |
| `alexa_service` | no | Altoparlante **predefinito**, es. `notify.alexa_media_il_tuo_speaker` |
| `presence_entities` | no | Persone **predefinite** per "a casa", es. `["person.mario"]` |
| `card_name` | no | Titolo della card |
| `medicines` | no | Elenco **iniziale**: viene caricato una volta con lo script "carica elenco iniziale" |

Per ogni medicina iniziale: `name` e `time` (`HH:MM`) obbligatori; facoltativi `dose`, `days`
(`mon tue wed thu fri sat sun`, se omesso ogni giorno) e `icon` (`mdi:...`).

Dopo il caricamento iniziale, aggiunte, modifiche ed eliminazioni si fanno **dalla card**
(ingranaggio in alto a destra → pannello Medicine). Il JSON non serve più, salvo per rigenerare i file.

## Pannello Notifiche (campanella)

La campanella in alto a destra, accanto all'ingranaggio, apre il pannello **Notifiche**: tutto si sceglie dalla card, i valori sono salvati in helper che sopravvivono ai riavvii.

| Impostazione | Helper | Note |
|---|---|---|
| Telefoni che ricevono la notifica | `input_text.med_notify_telefoni` | Elenco dei servizi `notify.mobile_app_*` trovati; se ne scegli più di uno arrivano a tutti |
| Annuncio vocale su Alexa | `input_boolean.med_alexa_attiva` | Spento di default |
| Alexa solo se sono a casa | `input_boolean.med_alexa_solo_casa` | Spento = parla sempre |
| Altoparlanti Alexa | `input_text.med_notify_speaker` | Elenco dei servizi `notify.alexa_media_*` trovati |
| Persone che contano come a casa | `input_text.med_notify_persone` | Elenco delle entità `person.*`; Alexa parla se **almeno una** è `home` |
| Ripeti la notifica ogni | `input_select.med_ripeti_minuti` | 5, 10, 15, 30 minuti (default 5) |
| Alexa parla | `input_select.med_alexa_ripeti` | Solo la prima volta (default) o a ogni promemoria |

Se un elenco è vuoto, il sistema usa il valore **predefinito** del file JSON (`notify_service`,
`alexa_service`, `presence_entities`): così le notifiche non restano mai senza destinatario.
Le scelte valgono dal prossimo promemoria.

## Come sono salvate le medicine

Ogni posto è un helper `input_text.med_slot_NN` con questo formato (max 255 caratteri):

```
Nome|Dose|HH:MM|giorni|icona        es.  Vitamina D|1 pastiglia|08:00|1234567|mdi:pill
```

`giorni` sono cifre ISO: 1 = lunedì ... 7 = domenica. Un posto vuoto è libero. Gli helper YAML
mantengono il valore anche dopo i riavvii. Puoi modificarli anche a mano da Strumenti → Stati.

Una automazione controlla gli slot ogni minuto e, quando orario e giorno coincidono, avvia la notifica:
per questo cambiare un orario dalla card ha effetto subito, senza rigenerare nulla.

## Opzioni della card

Il modo più semplice è l'**editor visuale**: Modifica dashboard → Aggiungi card → *Smart Medicine Card*.
Imposta titolo, numero di posti, Browser Mod e le azioni delle icone; in alto ti dice quanti posti ha
trovato negli helper e se Browser Mod è installato. `buttons` e `medicines` si scrivono nell'editor del codice.

```yaml
type: custom:smart-medicine-card
name: Medicine
slots: 12                 # elenco modificabile dalla card (vedi examples/card.yaml)
browser_mod: true         # default: con Browser Mod installato i pannelli si aprono in un popup
medicines: [...]          # facoltativo: medicine fisse da YAML, usabili insieme a slots
stats_action: {...}       # mostra l'icona statistiche e esegue questa azione
settings_action: {...}    # mostra l'icona impostazioni e esegue questa azione
buttons:                  # bottoni in fondo
  - name: Storico
    icon: mdi:history
    tap_action: {action: navigate, navigation_path: /history}
```

Le azioni sono quelle standard di Home Assistant (`navigate`, `more-info`, `call-service`, ...).

## Popup con Browser Mod

Se [Browser Mod](https://github.com/thomasloven/hass-browser_mod) è installato (da HACS / Marketplace,
poi Impostazioni → Dispositivi e servizi → aggiungi l'integrazione *Browser Mod*), l'ingranaggio e la
campanella aprono il pannello Medicine o Notifiche in un **popup**, solo sul dispositivo che stai usando.
La card resta compatta e il popup si chiude con la X.

Senza Browser Mod, o con `browser_mod: false`, i pannelli si aprono dentro la card come prima.

## Cambiare i colori

Con `card_mod` (o in un tema) puoi ridefinire queste variabili:

```yaml
card_mod:
  style: |
    :host {
      --smc-card-bg: #14202b;
      --smc-text: #ffffff;
      --smc-muted: #9fb3c8;
      --smc-good: #5eead4;
      --smc-warn: #fbbf24;
      --smc-bad: #fb7185;
      --smc-radius: 20px;
    }
```

## Come funziona la notifica

1. All'orario scelto, se la medicina non è già segnata, parte lo script `medicine_reminder`
2. Lo script invia la notifica con i tasti Presa / Dimenticata (e, se attivo, l'annuncio su Alexa) e la rinvia ogni N minuti
3. Toccando un tasto (nella notifica o nella card) si imposta l'helper corrispondente e il ciclo si ferma
4. A mezzanotte tutto si azzera e un ciclo ancora attivo si ferma da solo

## Stessa medicina più volte al giorno

Aggiungi due voci con lo stesso nome e orari diversi: ogni voce occupa un posto.

## Dati personali

I file `*.local.json` sono ignorati da git: tieni lì le tue medicine reali se il repository è pubblico.
