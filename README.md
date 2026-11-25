# Smart Medicine Card

Card Lovelace per Home Assistant che tiene traccia delle medicine di ogni giorno:
elenco di oggi con orari, barra di avanzamento, tasti **Presa** / **Dimenticata**
e notifica sul telefono che si ripete finché non rispondi.

Tema scuro pensato per le dashboard di Home Assistant. Nessuna dipendenza, un solo file JavaScript.

## Cosa fa

- **Ingranaggio e campanella in alto a destra** aprono il pannello Impostazioni con due schede, tutto in grafica e senza YAML (l'ingranaggio apre *Medicine*, la campanella *Notifiche*; le schede si cambiano anche dall'interno):
  - *Medicine*: aggiungi, cambia orario/giorni/dose/icona, elimina. Le modifiche restano nei giorni successivi (anche dopo un riavvio)
  - *Notifiche*: scegli da elenco i telefoni e gli altoparlanti Alexa che ricevono l'avviso e le persone che contano come "a casa"; annuncio vocale on/off, "solo se sono a casa", ogni quanti minuti ripetere
- Mostra solo le medicine previste **oggi**, ordinate per orario, con barra di avanzamento
- Tasti ✓ Presa e ✗ Dimenticata; toccando lo stato si annulla
- Evidenzia le medicine in ritardo
- Notifica sul telefono con azioni Presa / Dimenticata, rinviata finché non rispondi; in più, facoltativo, annuncio vocale su Alexa (anche solo quando sei a casa)
- Reset automatico a mezzanotte
- Colori ed estetica modificabili con variabili CSS (`--smc-*`)
- `tools/genera_package.py` crea helper, script, automazioni e card da **un solo file JSON**

## Avvio rapido

1. Installa la card (vedi [docs/installazione.md](docs/installazione.md))
2. Copia `examples/medicine.config.json`, inserisci le tue medicine iniziali e il tuo servizio notify
3. Genera i file: `python3 tools/genera_package.py mio.json`
4. Metti `output/medicine_package.yaml` in `/config/packages/`, crea le 3 automazioni da
   `output/automazioni_da_incollare/` e usa `output/card.yaml` in una card manuale
5. Riavvia Home Assistant e avvia **una volta** lo script "Medicine - carica elenco iniziale"
6. Da qui in poi gestisci tutto dalla card: niente più YAML per aggiungere o cambiare una medicina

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

## Ispirazione

Lo stile grafico (disegno a sinistra, badge di stato, barra di avanzamento, icone tonde in alto a destra)
si ispira alle card di [Simonz82/smart-home-cards](https://github.com/Simonz82/smart-home-cards).
Il codice è scritto da zero.

## Licenza

MIT
