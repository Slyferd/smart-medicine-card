# Smart Medicine Card

[![Apri il tuo Home Assistant e mostra Smart Medicine Card nel Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=Slyferd&repository=smart-medicine-card&category=plugin)
[![Release](https://img.shields.io/github/v/release/Slyferd/smart-medicine-card)](https://github.com/Slyferd/smart-medicine-card/releases)
[![Validazione HACS](https://github.com/Slyferd/smart-medicine-card/actions/workflows/validate.yaml/badge.svg)](https://github.com/Slyferd/smart-medicine-card/actions/workflows/validate.yaml)

☕ Se trovi utili i miei progetti, puoi offrirmi un caffè su [PayPal](https://paypal.me/PaoloGreco83).


Card Lovelace per Home Assistant che tiene traccia delle medicine di ogni giorno:
elenco di oggi con orari, barra di avanzamento, tasti **Presa** / **Dimenticata**
e notifica sul telefono che si ripete finché non rispondi.

Tema scuro pensato per le dashboard di Home Assistant. Un solo file JavaScript.

> [!IMPORTANT]
> **Serve [Browser Mod](https://github.com/thomasloven/hass-browser_mod)** (dal Marketplace / HACS). L'ingranaggio e la campanella aprono i pannelli
> Medicine e Notifiche in un popup di Browser Mod: senza, la card mostra l'elenco di oggi e i tasti
> Presa / Dimenticata, ma non permette di aggiungere o modificare le medicine.

<p align="center">
  <img src="https://raw.githubusercontent.com/Slyferd/smart-medicine-card/main/docs/images/card.png" alt="Smart Medicine Card: elenco delle medicine di oggi con orari, stato e tasti Presa / Dimenticata" width="420">
  &nbsp;
  <img src="https://raw.githubusercontent.com/Slyferd/smart-medicine-card/main/docs/images/modifica-medicina.png" alt="Pannello Medicine: modifica di nome, dose, orario, giorni e icona dalla card" width="420">
</p>

## Cosa fa

- **Ingranaggio e campanella in alto a destra** aprono due pannelli in un popup (Browser Mod), tutto in grafica e senza YAML:
  - *Medicine* (ingranaggio): aggiungi, cambia orario/giorni/dose/icona, elimina. Le modifiche restano nei giorni successivi (anche dopo un riavvio)
  - *Notifiche* (campanella): scegli da elenco i telefoni e gli altoparlanti Alexa che ricevono l'avviso e le persone che contano come "a casa"; annuncio vocale on/off, "solo se sono a casa", ogni quanti minuti ripetere
- **Editor visuale**: la card si configura dall'interfaccia di Home Assistant, senza YAML
- Mostra solo le medicine previste **oggi**, ordinate per orario, con barra di avanzamento
- Tasti ✓ Presa e ✗ Dimenticata; toccando lo stato si annulla
- Evidenzia le medicine in ritardo
- Notifica sul telefono con azioni Presa / Dimenticata, rinviata finché non rispondi; in più, facoltativo, annuncio vocale su Alexa (anche solo quando sei a casa)
- Reset automatico a mezzanotte
- Colori ed estetica modificabili con variabili CSS (`--smc-*`)
- `tools/genera_package.py` crea helper, script, automazioni e card da **un solo file JSON**

## Installazione

Prima installa **[Browser Mod](https://github.com/thomasloven/hass-browser_mod)**: Marketplace → cerca *Browser Mod* → Download, poi
Impostazioni → Dispositivi e servizi → **Aggiungi integrazione** → *Browser Mod*, e ricarica il browser.

### Con un clic (Home Assistant 2026.11 o successivo)

1. Premi il pulsante **Open your Home Assistant instance** qui sopra: si apre la card nel **Marketplace** del tuo Home Assistant
   (se è la prima volta, ti chiede l'indirizzo del tuo Home Assistant, per esempio `http://homeassistant.local:8123`)
2. Premi **Download** e conferma: la risorsa della dashboard viene aggiunta in automatico
3. Ricarica il browser con la cache svuotata (Ctrl+F5)

Il pulsante funziona anche con HACS sulle versioni precedenti alla 2026.11, oppure apri a mano
Impostazioni → Marketplace → ⋮ → **Custom repositories**, incolla `https://github.com/Slyferd/smart-medicine-card`
e scegli la categoria **Dashboard**.

### A mano

Copia `smart-medicine-card.js` in `/config/www/` e aggiungi la risorsa `/local/smart-medicine-card.js`
(tipo *Modulo JavaScript*). I dettagli sono in [docs/installazione.md](docs/installazione.md).

## Avvio rapido

1. Installa la card (vedi [Installazione](#installazione))
2. Copia `examples/medicine.config.json`, inserisci le tue medicine iniziali e il tuo servizio notify
3. Genera i file: `python3 tools/genera_package.py mio.json`
4. Metti `output/medicine_package.yaml` in `/config/packages/`, crea le 3 automazioni da
   `output/automazioni_da_incollare/`
5. Aggiungi la card dalla dashboard: Modifica → **Aggiungi card** → cerca *Smart Medicine Card* (si configura dall'editor visuale)
6. Riavvia Home Assistant e avvia **una volta** lo script "Medicine - carica elenco iniziale"
7. Da qui in poi gestisci tutto dalla card: niente più YAML per aggiungere o cambiare una medicina

L'elenco vive in Home Assistant in un numero fisso di posti (`slots`, default 12). Per averne di più
cambia `slots` nel JSON e rigenera.

## Struttura del repository

| Percorso | A cosa serve |
|---|---|
| `smart-medicine-card.js` | La card (sezioni commentate: costanti, stile, logica, render) |
| `tools/genera_package.py` | Generatore di YAML da JSON |
| `tests/` | Test di rendering con jsdom (`npm install && npm test`) |
| `examples/` | Configurazione JSON e card di esempio |
| `docs/` | Installazione e configurazione |
| `ROADMAP.md` | Idee e prossimi passi: aggiungi qui le nuove idee |
| `CHANGELOG.md` | Cronologia delle versioni |

## Come far crescere il progetto

Il file della card è diviso in 5 sezioni con commenti all'inizio. La maggior parte delle idee
in `ROADMAP.md` tocca una sola sezione: per esempio le statistiche si aggiungono in `_render()`,
una nuova regola di ricorrenza in `_items()` e nel template di `auto_promemoria()` del generatore.

## Avvertenza

È un promemoria domestico, non un dispositivo medico. Una notifica può non arrivare
(telefono spento, rete assente): per terapie importanti non affidarti solo a questo sistema.

## Licenza

MIT
