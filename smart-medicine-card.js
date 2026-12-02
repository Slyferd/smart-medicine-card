/*!
 * Smart Medicine Card v0.6.0
 * Card Lovelace per Home Assistant: promemoria e tracciamento medicine.
 * Licenza MIT. Nessuna dipendenza esterna.
 *
 * INGRANAGGIO (modalita' "slots"): apre il pannello Impostazioni con due schede:
 *   - Medicine : aggiungi / modifica orario, giorni, dose, icona / elimina
 *   - Notifiche: telefoni e altoparlanti Alexa che ricevono l'avviso (scelti da elenco),
 *                persone che contano come "a casa", Alexa on/off, ogni quanti minuti ripetere
 *
 * BROWSER MOD (facoltativo): se e' installato, ingranaggio e campanella aprono un popup
 *   (browser_mod.popup) con dentro questa stessa card in modalita' "panel": solo il pannello.
 *   Senza Browser Mod, o con browser_mod: false, il pannello si apre dentro la card.
 *
 * EDITOR VISUALE: getConfigElement() -> <smart-medicine-card-editor> (sezione 5), basato su ha-form.
 *
 * DUE MODALITA':
 *   - "slots": l'elenco vive in Home Assistant (input_text) e si modifica dalla card
 *              (aggiungi / modifica orario / elimina). Modifiche persistenti.
 *   - "medicines": elenco fisso scritto nello YAML della card (come nella 0.1).
 *
 * COME MODIFICARLO (le sezioni sono separate apposta):
 *   1. COSTANTI     -> giorni, mesi, palette colori, icone
 *   2. STILE        -> tutto il CSS; i colori sono variabili --smc-*
 *   3. LOGICA       -> _medList() legge l'elenco, _items() decide cosa mostrare,
 *                      _set() cosa fanno i tasti, _saveForm()/_delete() scrivono le modifiche
 *   4. RENDER       -> _render() e _renderForm() costruiscono l'HTML
 *   5. REGISTRAZIONE
 *
 * FORMATO DI UNO SLOT (input_text, max 255 caratteri):
 *   Nome|Dose|HH:MM|giorni|icona      es.  Vitamina D|1 pastiglia|08:00|1234567|mdi:pill
 *   giorni = cifre ISO (1=lunedi ... 7=domenica). Campo vuoto = slot libero.
 */

/* ============================== 1. COSTANTI ============================== */
const SMC_VERSION = '0.6.0';
const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const GIORNI = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'];
const GIORNI_BREVI = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
const MESI = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio',
  'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
const PALETTE = ['#8ecae6', '#ffb703', '#ff8fa3', '#c9a0dc', '#7bd88f', '#f4a261'];
/* Impostazioni notifiche: ogni voce e' un helper <dominio>.<settings_prefix><key> creato dal generatore. */
const SETTINGS = [
  { key: 'notify_telefoni', domain: 'input_text', pick: 'phones', label: 'Telefoni che ricevono la notifica',
    hint: 'Se non ne scegli nessuno uso quello predefinito' },
  { key: 'alexa_attiva', domain: 'input_boolean', label: 'Annuncio vocale su Alexa' },
  { key: 'alexa_solo_casa', domain: 'input_boolean', label: 'Alexa solo se sono a casa',
    hint: 'Fuori casa arriva solo la notifica sul telefono' },
  { key: 'notify_speaker', domain: 'input_text', pick: 'speakers', label: 'Altoparlanti Alexa' },
  { key: 'notify_persone', domain: 'input_text', pick: 'people', label: 'Persone che contano come a casa',
    hint: 'Alexa parla se almeno una è a casa' },
  { key: 'ripeti_minuti', domain: 'input_select', label: 'Ripeti la notifica ogni', suffix: ' min' },
  { key: 'alexa_ripeti', domain: 'input_select', label: 'Alexa parla' },
];
const pretty = (t) => { const x = String(t).replace(/_/g, ' ').trim(); return x.charAt(0).toUpperCase() + x.slice(1); };
/* Valori predefiniti della configurazione: l'editor visuale non li scrive nello YAML. */
const DEFAULTS = { name: 'Medicine', slot_prefix: 'med_slot_', settings_prefix: 'med_', browser_mod: true };
const ICONS = ['mdi:pill', 'mdi:heart-pulse', 'mdi:white-balance-sunny', 'mdi:weather-night',
  'mdi:needle', 'mdi:water'];

/* ================================ 2. STILE =============================== */
/* Per cambiare colori senza toccare il codice usa card_mod o un tema HA
   impostando le variabili --smc-* (vedi docs/configurazione.md). */
const STYLE = `
:host { display: block; }
ha-card {
  background: var(--smc-card-bg, #1f1c2e);
  color: var(--smc-text, #f5f3ff);
  border: 0.5px solid var(--smc-border, rgba(255,255,255,0.1));
  border-radius: var(--smc-radius, 16px);
  padding: 14px;
  box-sizing: border-box;
}
.head { display: flex; align-items: center; gap: 12px; }
.art { width: 64px; height: 64px; border-radius: 16px; background: rgba(255,255,255,0.06); flex: none; }
.title { flex: 1; min-width: 0; }
.name { font-size: 17px; font-weight: 500; }
.date { font-size: 13px; color: var(--smc-muted, #b8b3cc); }
.badge { display: inline-block; margin-top: 6px; font-size: 12px; padding: 3px 10px; border-radius: 999px; }
.badge.warn { background: rgba(255,183,3,0.16); color: var(--smc-warn, #ffb703); }
.badge.good { background: rgba(123,216,143,0.16); color: var(--smc-good, #7bd88f); }
.badge.idle { background: rgba(255,255,255,0.08); color: var(--smc-muted, #b8b3cc); }
.tools { display: flex; flex-direction: row; align-items: center; gap: 6px; align-self: flex-start; }
.round {
  width: 34px; height: 34px; border-radius: 9px; cursor: pointer; box-sizing: border-box;
  border: 0.5px solid rgba(255,255,255,0.14); background: rgba(255,255,255,0.05);
  color: var(--smc-muted, #b8b3cc); display: flex; align-items: center; justify-content: center;
  transition: background .15s, color .15s, border-color .15s, transform .15s, box-shadow .15s;
}
@media (hover: hover) {
  .round:hover { background: rgba(255,255,255,0.12); color: var(--smc-text, #f5f3ff); border-color: rgba(255,255,255,0.3); transform: translateY(-1px); box-shadow: 0 3px 8px rgba(0,0,0,0.3); }
  .round.on:hover { background: rgba(123,216,143,0.28); color: var(--smc-good, #7bd88f); border-color: var(--smc-good, #7bd88f); }
}
.round:active { transform: scale(0.94); box-shadow: none; }
.round:focus-visible { outline: 2px solid var(--smc-good, #7bd88f); outline-offset: 2px; }
.round.on { background: rgba(123,216,143,0.18); color: var(--smc-good, #7bd88f); border-color: var(--smc-good, #7bd88f); }
.prog { margin-top: 14px; }
.prog-top { display: flex; justify-content: space-between; font-size: 12px; color: var(--smc-muted, #b8b3cc); margin-bottom: 6px; }
.track { height: 8px; border-radius: 999px; background: rgba(255,255,255,0.08); overflow: hidden; }
.fill { height: 100%; border-radius: 999px; background: var(--smc-good, #7bd88f); width: 0; transition: width .3s; }
.panel .head, .panel .prog { display: none; }
ha-card.panel { border: 0; }
.row { display: flex; align-items: center; gap: 10px; padding: 10px; border-radius: 12px; background: rgba(255,255,255,0.04); margin-top: 8px; border-left: 3px solid var(--c); }
.row.done { opacity: .75; }
.tile { width: 34px; height: 34px; border-radius: 10px; flex: none; display: flex; align-items: center; justify-content: center; color: var(--c); background: color-mix(in srgb, var(--c) 15%, transparent); }
.info { flex: 1; min-width: 0; }
.mname { font-size: 14px; font-weight: 500; }
.sub { font-size: 12px; color: var(--smc-muted, #b8b3cc); }
.sub.late { color: var(--smc-bad, #ff8fa3); }
.acts { display: flex; gap: 6px; align-items: center; }
.btn { width: 34px; height: 34px; border-radius: 50%; border: 0.5px solid; background: transparent; cursor: pointer; display: flex; align-items: center; justify-content: center; padding: 0; }
.btn.ok { color: var(--smc-good, #7bd88f); border-color: var(--smc-good, #7bd88f); }
.btn.no { color: var(--smc-bad, #ff8fa3); border-color: var(--smc-bad, #ff8fa3); }
.btn.neutral { color: var(--smc-muted, #b8b3cc); border-color: rgba(255,255,255,0.22); }
.chip { font-size: 12px; padding: 3px 9px; border-radius: 999px; cursor: pointer; border: 0; font-family: inherit; }
.chip.ok { background: rgba(123,216,143,0.16); color: var(--smc-good, #7bd88f); }
.chip.no { background: rgba(255,143,163,0.16); color: var(--smc-bad, #ff8fa3); }
.chip.neutral { background: rgba(255,255,255,0.08); color: var(--smc-muted, #b8b3cc); }
.empty { text-align: center; font-size: 13px; color: var(--smc-muted, #b8b3cc); padding: 18px 0 8px; }
.note { text-align: center; font-size: 12px; color: var(--smc-muted, #b8b3cc); margin-top: 10px; }
.foot { display: flex; gap: 8px; margin-top: 12px; }
.fbtn { flex: 1; text-align: center; font-size: 13px; padding: 9px; border-radius: 12px; cursor: pointer; background: transparent; color: inherit; border: 0.5px solid rgba(255,255,255,0.14); font-family: inherit; display: flex; align-items: center; justify-content: center; gap: 6px; }
.fbtn.primary { background: var(--smc-good, #7bd88f); color: #15131f; border-color: transparent; font-weight: 500; }
.form { margin-top: 12px; display: flex; flex-direction: column; gap: 10px; }
.ftitle { font-size: 15px; font-weight: 500; }
.form label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--smc-muted, #b8b3cc); }
.form input { color-scheme: dark; width: 100%; box-sizing: border-box; font-size: 14px; font-family: inherit; padding: 9px 10px; border-radius: 10px; background: rgba(255,255,255,0.06); color: var(--smc-text, #f5f3ff); border: 0.5px solid rgba(255,255,255,0.18); }
.flabel { font-size: 12px; color: var(--smc-muted, #b8b3cc); }
.days, .icons { display: flex; gap: 6px; flex-wrap: wrap; }
.dchip, .ibtn { min-width: 38px; height: 36px; border-radius: 10px; border: 0.5px solid rgba(255,255,255,0.18); background: transparent; color: var(--smc-muted, #b8b3cc); font-size: 12px; font-family: inherit; cursor: pointer; display: flex; align-items: center; justify-content: center; padding: 0 6px; }
.dchip.on, .ibtn.on { background: rgba(123,216,143,0.18); color: var(--smc-good, #7bd88f); border-color: var(--smc-good, #7bd88f); }
.ferr { color: var(--smc-bad, #ff8fa3); font-size: 12px; }
.fbtns { display: flex; gap: 8px; }
.srow { display: flex; align-items: center; gap: 12px; padding: 10px; border-radius: 12px; background: rgba(255,255,255,0.04); margin-top: 8px; }
.srow.col { flex-direction: column; align-items: stretch; gap: 8px; }
.stext { flex: 1; min-width: 0; }
.sw { width: 46px; height: 26px; border-radius: 999px; border: 0.5px solid rgba(255,255,255,0.2); background: rgba(255,255,255,0.08); position: relative; cursor: pointer; padding: 0; flex: none; }
.sw span { position: absolute; top: 2px; left: 2px; width: 20px; height: 20px; border-radius: 50%; background: var(--smc-muted, #b8b3cc); transition: transform .2s; }
.sw.on { background: rgba(123,216,143,0.25); border-color: var(--smc-good, #7bd88f); }
.sw.on span { transform: translateX(20px); background: var(--smc-good, #7bd88f); }
.opts { display: flex; gap: 6px; flex-wrap: wrap; }
.opt { padding: 7px 12px; border-radius: 999px; border: 0.5px solid rgba(255,255,255,0.18); background: transparent; color: var(--smc-muted, #b8b3cc); font-family: inherit; font-size: 13px; cursor: pointer; }
.opt.on { background: rgba(123,216,143,0.18); color: var(--smc-good, #7bd88f); border-color: var(--smc-good, #7bd88f); }
button:focus-visible, input:focus-visible, [role="button"]:focus-visible { outline: 2px solid var(--smc-good, #7bd88f); outline-offset: 2px; }
`;

const ART = `<svg class="art" viewBox="0 0 64 64" role="img" aria-label="Capsula e compressa">
  <g transform="rotate(-35 28 28)">
    <path d="M28 18 H20 a10 10 0 0 0 0 20 H28 Z" fill="#ff8fa3"/>
    <path d="M28 18 H36 a10 10 0 0 1 0 20 H28 Z" fill="#f5f3ff"/>
  </g>
  <circle cx="44" cy="45" r="9" fill="#ffb703"/>
  <path d="M38 45 H50" stroke="#15131f" stroke-width="1.5" stroke-linecap="round"/>
</svg>`;

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

class SmartMedicineCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._sig = '';
    this._edit = false;       // modalita' modifica elenco
    this._form = null;        // modulo aperto (nuova / modifica)
    this._confirmDel = null;  // slot in attesa di conferma eliminazione
    this._msg = '';
    this._tab = 'med';        // scheda del pannello Impostazioni: 'med' | 'notif'
    this._meds = [];
  }

  /* Card nuova dal selettore: conta i posti gia' creati dal generatore (input_text.med_slot_NN). */
  static getStubConfig(hass) {
    return { name: 'Medicine', slots: countSlots(hass, DEFAULTS.slot_prefix) || 12 };
  }

  static getConfigElement() {
    return document.createElement('smart-medicine-card-editor');
  }

  setConfig(config) {
    if (!config) throw new Error('Configurazione mancante');
    const hasSlots = Number.isInteger(config.slots) && config.slots > 0;
    const hasMeds = Array.isArray(config.medicines) && config.medicines.length > 0;
    if (!hasSlots && !hasMeds) {
      throw new Error('Serve "slots" (elenco modificabile dalla card) oppure "medicines" (elenco fisso)');
    }
    (config.medicines || []).forEach((m, i) => {
      if (!m.name) throw new Error(`medicines[${i}]: manca "name"`);
      if (!m.taken_entity) throw new Error(`medicines[${i}]: manca "taken_entity"`);
    });
    this._config = Object.assign({}, DEFAULTS, config);
    this._sig = '';
    this._form = null;
    // Modalita' "panel" (dentro il popup di Browser Mod): mostra solo il pannello richiesto.
    if (config.panel) { this._edit = true; this._tab = config.panel === 'notif' ? 'notif' : 'med'; }
    this._build();
    if (this._hass) this._update();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._config) this._update();
  }

  getCardSize() {
    return 3 + (this._config ? (this._config.slots || this._config.medicines.length) : 1);
  }

  /* ============================== 3. LOGICA ============================== */
  _st(entityId) {
    const s = this._hass && this._hass.states[entityId];
    return s ? s.state : undefined;
  }

  _slotEntities(n) {
    const k = String(n).padStart(2, '0');
    const p = this._config.slot_prefix;
    return { key: k, text: `input_text.${p}${k}`, taken: `input_boolean.${p}${k}_presa`,
      missed: `input_boolean.${p}${k}_dimenticata` };
  }

  /* Impostazioni notifiche realmente presenti in Home Assistant. */
  _settingDefs() {
    if (!this._hass) return [];
    return SETTINGS.map((d) => Object.assign({}, d, { entity: `${d.domain}.${this._config.settings_prefix}${d.key}` }))
      .filter((d) => this._hass.states[d.entity]);
  }

  _parseList(raw) {
    if (!raw || raw === 'unknown' || raw === 'unavailable') return [];
    return raw.split(',').map((x) => x.trim()).filter(Boolean);
  }

  /* Dispositivi tra cui scegliere: telefoni e altoparlanti dai servizi notify, persone dagli stati.
     Le voci gia' salvate ma non piu' trovate restano visibili, cosi' si possono togliere. */
  _candidates(kind, selected) {
    const hass = this._hass;
    let list;
    if (kind === 'people') {
      list = Object.keys(hass.states).filter((k) => k.startsWith('person.')).map((k) => ({
        v: k, label: (hass.states[k].attributes || {}).friendly_name || pretty(k.slice(7)) }));
    } else {
      const prefix = kind === 'phones' ? 'mobile_app_' : 'alexa_media_';
      list = Object.keys((hass.services && hass.services.notify) || {})
        .filter((k) => k.startsWith(prefix)).map((k) => ({ v: k, label: pretty(k.slice(prefix.length)) }));
    }
    selected.forEach((v) => {
      if (!list.some((c) => c.v === v)) {
        list.push({ v, label: `${pretty(v.replace(/^(person\.|mobile_app_|alexa_media_)/, ''))} (non trovato)` });
      }
    });
    return list;
  }

  /* Legge un singolo slot: ritorna null se vuoto. */
  _readSlot(n) {
    const e = this._slotEntities(n);
    const raw = this._st(e.text);
    if (!raw || raw === 'unknown' || raw === 'unavailable') return null;
    const p = raw.split('|');
    const name = (p[0] || '').trim();
    if (!name) return null;
    const digits = (p[3] || '1234567').replace(/[^1-7]/g, '');
    return {
      name, dose: (p[1] || '').trim(), time: (p[2] || '').trim(),
      days: digits.split('').map((d) => DAYS[Number(d) - 1]),
      icon: (p[4] || '').trim() || 'mdi:pill',
      color: PALETTE[(n - 1) % PALETTE.length],
      taken_entity: e.taken, missed_entity: e.missed, _slot: n,
    };
  }

  /* Elenco completo: prima le medicine degli slot, poi quelle fisse. */
  _medList() {
    const list = [];
    for (let n = 1; n <= (this._config.slots || 0); n++) {
      const m = this._readSlot(n);
      if (m) list.push(m);
    }
    return list.concat(this._config.medicines || []);
  }

  _freeSlot() {
    for (let n = 1; n <= (this._config.slots || 0); n++) if (!this._readSlot(n)) return n;
    return null;
  }

  /* Elenco da mostrare, ordinato per orario. includeAll=true ignora i giorni (modalita' modifica). */
  _items(includeAll) {
    const now = new Date();
    const dayKey = DAYS[(now.getDay() + 6) % 7];
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const meds = this._meds = this._medList();
    const out = [];
    meds.forEach((m, i) => {
      if (!includeAll && Array.isArray(m.days) && m.days.length && !m.days.includes(dayKey)) return;
      let time = m.time || '';
      if (!time && m.time_entity) {
        const s = this._st(m.time_entity);
        if (s && s !== 'unknown' && s !== 'unavailable') time = s.slice(0, 5);
      }
      const taken = this._st(m.taken_entity) === 'on';
      const missed = !!m.missed_entity && this._st(m.missed_entity) === 'on';
      const status = taken ? 'ok' : (missed ? 'no' : 'p');
      const [h, mi] = (time || '').split(':').map(Number);
      const mins = Number.isNaN(h) || time === '' ? 9999 : h * 60 + (mi || 0);
      out.push({
        i, m, time, status, mins,
        late: status === 'p' && mins < nowMin,
        color: m.color || PALETTE[i % PALETTE.length],
      });
    });
    out.sort((a, b) => a.mins - b.mins);
    return out;
  }

  /* Cosa fanno i tre tasti: presa / dimenticata / annulla. */
  _set(m, act) {
    const call = (on, entity) => entity && this._hass.callService(
      'input_boolean', on ? 'turn_on' : 'turn_off', { entity_id: entity });
    if (act === 'ok') { call(true, m.taken_entity); call(false, m.missed_entity); }
    else if (act === 'no') { call(true, m.missed_entity); call(false, m.taken_entity); }
    else { call(false, m.taken_entity); call(false, m.missed_entity); }
  }

  _openForm(m) {
    if (m) {
      this._form = { slot: m._slot, isNew: false, name: m.name, dose: m.dose, time: m.time,
        days: (m.days || DAYS).map((d) => DAYS.indexOf(d) + 1), icon: m.icon };
    } else {
      const slot = this._freeSlot();
      if (!slot) {
        this._msg = 'Nessun posto libero: elimina una medicina oppure aumenta "slots".';
        this._sig = ''; this._update(); return;
      }
      this._msg = '';
      this._form = { slot, isNew: true, name: '', dose: '', time: '08:00',
        days: [1, 2, 3, 4, 5, 6, 7], icon: 'mdi:pill' };
    }
    this._renderForm();
  }

  _closeForm() {
    this._form = null; this._sig = ''; this._update();
  }

  /* Scrive lo slot in Home Assistant: la modifica resta anche nei giorni successivi. */
  _saveForm() {
    const f = this._form;
    const err = (t) => { this.shadowRoot.getElementById('ferr').textContent = t; };
    const clean = (s) => String(s || '').replace(/\|/g, '-').trim();
    const name = clean(f.name), dose = clean(f.dose);
    if (!name) return err('Inserisci il nome della medicina.');
    if (!/^\d{2}:\d{2}$/.test(f.time || '')) return err('Imposta un orario.');
    if (!f.days.length) return err('Scegli almeno un giorno.');
    const value = [name, dose, f.time, [...f.days].sort().join(''), f.icon].join('|');
    if (value.length > 255) return err('Testo troppo lungo: accorcia nome o dose.');
    const e = this._slotEntities(f.slot);
    this._hass.callService('input_text', 'set_value', { entity_id: e.text, value });
    if (f.isNew) {
      this._hass.callService('input_boolean', 'turn_off', { entity_id: e.taken });
      this._hass.callService('input_boolean', 'turn_off', { entity_id: e.missed });
    }
    this._closeForm();
  }

  _delete(m) {
    const e = this._slotEntities(m._slot);
    this._hass.callService('input_text', 'set_value', { entity_id: e.text, value: '' });
    this._hass.callService('input_boolean', 'turn_off', { entity_id: e.taken });
    this._hass.callService('input_boolean', 'turn_off', { entity_id: e.missed });
    this._confirmDel = null; this._sig = ''; this._update();
  }

  /* Browser Mod e' usabile? Mai dentro un popup (niente popup nel popup). */
  _usePopup() {
    const c = this._config;
    return !c.panel && c.browser_mod !== false && !!(this._hass && this._hass.services && this._hass.services.browser_mod);
  }

  /* Apre il pannello in un popup sul solo browser in uso: Browser Mod ascolta l'evento ll-custom,
     lo stesso che Home Assistant genera per un'azione fire-dom-event. */
  _popup(tab) {
    const c = Object.assign({}, this._config, { type: 'custom:smart-medicine-card', panel: tab });
    ['buttons', 'stats_action', 'settings_action', 'browser_mod'].forEach((k) => delete c[k]);
    this.dispatchEvent(new CustomEvent('ll-custom', {
      bubbles: true, composed: true,
      detail: { browser_mod: { service: 'browser_mod.popup',
        data: { title: tab === 'notif' ? 'Notifiche' : 'Medicine', content: c } } },
    }));
  }

  _fire(action) {
    if (!action) return;
    this.dispatchEvent(new CustomEvent('hass-action', {
      bubbles: true, composed: true,
      detail: { config: { tap_action: action }, action: 'tap' },
    }));
  }

  /* =============================== 4. RENDER ============================== */
  _build() {
    const c = this._config;
    const foot = (c.buttons || []).map((b, i) =>
      `<button class="fbtn" data-act="btn" data-b="${i}">${b.icon ? `<ha-icon icon="${esc(b.icon)}"></ha-icon>` : ''}${esc(b.name)}</button>`).join('');
    this.shadowRoot.innerHTML = `<style>${STYLE}</style>
      <ha-card class="${c.panel ? 'panel' : ''}">
        <div class="head">
          ${ART}
          <div class="title">
            <div class="name">${esc(c.name)}</div>
            <div class="date" id="date"></div>
            <span class="badge" id="badge"></span>
          </div>
          <div class="tools" id="tools"></div>
        </div>
        <div class="prog" id="prog">
          <div class="prog-top"><span>Dosi di oggi</span><span id="count"></span></div>
          <div class="track"><div class="fill" id="fill"></div></div>
        </div>
        <div id="rows"></div>
        <div id="editfoot"></div>
        ${foot ? `<div class="foot" id="foot">${foot}</div>` : ''}
      </ha-card>`;
    this.shadowRoot.addEventListener('click', (e) => this._onClick(e));
    this.shadowRoot.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.getAttribute && e.target.getAttribute('role') === 'button') {
        e.preventDefault(); this._onClick(e);
      }
    });
  }

  _onClick(e) {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    const m = this._meds[Number(el.dataset.i)];
    switch (act) {
      case 'stats': return this._fire(this._config.stats_action);
      case 'settings': return this._fire(this._config.settings_action);
      case 'btn': {
        const b = (this._config.buttons || [])[Number(el.dataset.b)];
        return b && this._fire(b.tap_action);
      }
      case 'edit':
        if (this._usePopup()) return this._popup('med');
        // Ingranaggio: apre la scheda Medicine; se e' gia' aperta la chiude, se sei su Notifiche ci passa.
        if (this._edit && this._tab === 'notif' && this._settingDefs().length) this._tab = 'med';
        else { this._edit = !this._edit; this._tab = 'med'; }
        this._confirmDel = null; this._msg = '';
        this._sig = ''; return this._update();
      case 'notif':
        if (this._usePopup()) return this._popup('notif');
        // Campanella: apre la scheda Notifiche; se e' gia' aperta chiude il pannello.
        if (this._edit && this._tab === 'notif') this._edit = false;
        else { this._edit = true; this._tab = 'notif'; }
        this._confirmDel = null; this._msg = '';
        this._sig = ''; return this._update();
      case 'pick': {
        const e = el.dataset.e, v = el.dataset.v;
        const cur = this._parseList(this._st(e));
        const k = cur.indexOf(v);
        if (k >= 0) cur.splice(k, 1); else cur.push(v);
        this._hass.callService('input_text', 'set_value', { entity_id: e, value: cur.join(',') });
        return;
      }
      case 'sw': this._hass.callService('input_boolean', 'toggle', { entity_id: el.dataset.e }); return;
      case 'opt': this._hass.callService('input_select', 'select_option', { entity_id: el.dataset.e, option: el.dataset.v }); return;
      case 'add': return this._openForm(null);
      case 'edit-med': return m && this._openForm(m);
      case 'del': this._confirmDel = m && m._slot; this._sig = ''; return this._update();
      case 'del-no': this._confirmDel = null; this._sig = ''; return this._update();
      case 'del-yes': return m && this._delete(m);
      case 'day': {
        const d = Number(el.dataset.d), days = this._form.days;
        const k = days.indexOf(d);
        if (k >= 0) days.splice(k, 1); else days.push(d);
        el.classList.toggle('on', k < 0); el.setAttribute('aria-pressed', String(k < 0));
        return;
      }
      case 'icon':
        this._form.icon = el.dataset.ic;
        this.shadowRoot.querySelectorAll('.ibtn').forEach((b) => b.classList.toggle('on', b === el));
        return;
      case 'cancel': return this._closeForm();
      case 'save': return this._saveForm();
      default: if (m) this._set(m, act);
    }
  }

  _update() {
    if (this._form) return; // non ridisegnare mentre si compila il modulo
    const items = this._items(this._edit);
    const now = new Date();
    const sig = JSON.stringify([now.toDateString(), this._edit, this._tab, this._confirmDel, this._msg,
      this._edit ? this._settingDefs().map((d) => this._st(d.entity)) : null,
      items.map((x) => [x.i, x.status, x.time, x.late, x.m.name, x.m.dose, x.m.icon, (x.m.days || []).join('')])]);
    if (sig === this._sig) return;
    this._sig = sig;
    this._render(items, now);
  }

  _daysLabel(days) {
    if (!days || days.length === 7) return 'Ogni giorno';
    return days.map((d) => GIORNI_BREVI[DAYS.indexOf(d)]).join(' ');
  }

  _render(items, now) {
    const $ = (id) => this.shadowRoot.getElementById(id);
    const c = this._config, edit = this._edit;
    const ok = items.filter((x) => x.status === 'ok').length;
    const pend = items.filter((x) => x.status === 'p').length;

    const tools = [];
    const onNotif = edit && this._tab === 'notif', onMed = edit && !onNotif;
    if (c.slots) tools.push(`<div class="round ${onMed ? 'on' : ''}" role="button" tabindex="0" data-act="edit" aria-label="${onMed ? 'Chiudi impostazioni' : 'Impostazioni'}"><ha-icon icon="${onMed ? 'mdi:check' : 'mdi:cog-outline'}"></ha-icon></div>`);
    if (c.slots && this._settingDefs().length) tools.push(`<div class="round ${onNotif ? 'on' : ''}" role="button" tabindex="0" data-act="notif" aria-label="${onNotif ? 'Chiudi notifiche' : 'Notifiche'}"><ha-icon icon="${onNotif ? 'mdi:check' : 'mdi:bell-outline'}"></ha-icon></div>`);
    if (c.stats_action) tools.push('<div class="round" role="button" tabindex="0" data-act="stats" aria-label="Statistiche"><ha-icon icon="mdi:chart-bar"></ha-icon></div>');
    if (c.settings_action) tools.push('<div class="round" role="button" tabindex="0" data-act="settings" aria-label="Altre impostazioni"><ha-icon icon="mdi:tune"></ha-icon></div>');
    $('tools').innerHTML = tools.join('');

    $('date').textContent = `${GIORNI[(now.getDay() + 6) % 7]} ${now.getDate()} ${MESI[now.getMonth()]}`;
    $('prog').style.display = edit ? 'none' : '';
    $('count').textContent = `${ok} / ${items.length}`;
    $('fill').style.width = items.length ? `${Math.round((ok / items.length) * 100)}%` : '0%';

    const badge = $('badge');
    if (edit) { badge.textContent = 'Impostazioni'; badge.className = 'badge idle'; }
    else if (!items.length) { badge.textContent = 'Nessuna oggi'; badge.className = 'badge idle'; }
    else if (pend) { badge.textContent = `${pend} da prendere`; badge.className = 'badge warn'; }
    else { badge.textContent = 'Tutto fatto'; badge.className = 'badge good'; }

    let rowsHtml;
    if (!items.length) {
      rowsHtml = `<div class="empty">${this._meds.length || !c.slots
        ? 'Nessuna medicina in programma per oggi.'
        : 'Nessuna medicina. Tocca l\'ingranaggio per aggiungerne una.'}</div>`;
    } else {
      rowsHtml = items.map((x) => this._rowHtml(x, edit)).join('');
    }
    const hasNotif = this._settingDefs().length > 0;
    const showNotif = edit && this._tab === 'notif' && (hasNotif || !!c.panel);
    // Pannelli separati: l'ingranaggio mostra solo Medicine, la campanella solo Notifiche.
    $('rows').innerHTML = showNotif ? this._notifHtml() : rowsHtml;

    const used = items.filter((x) => x.m._slot).length;
    $('editfoot').innerHTML = edit && c.slots && !showNotif
      ? `${this._msg ? `<div class="note" role="alert">${esc(this._msg)}</div>` : ''}
         <div class="foot"><button class="fbtn" data-act="add"><ha-icon icon="mdi:plus"></ha-icon>Aggiungi medicina</button></div>
         <div class="note">${used} / ${c.slots} posti usati</div>`
      : '';
    const foot = this.shadowRoot.getElementById('foot');
    if (foot) foot.style.display = edit ? 'none' : '';
  }


  _notifHtml() {
    const rows = this._settingDefs().map((d) => {
      const st = this._hass.states[d.entity];
      const hint = d.hint ? `<div class="sub">${esc(d.hint)}</div>` : '';
      if (d.domain === 'input_boolean') {
        const on = st.state === 'on';
        return `<div class="srow"><div class="stext"><div class="mname">${esc(d.label)}</div>${hint}</div>
          <button class="sw ${on ? 'on' : ''}" role="switch" aria-checked="${on}" aria-label="${esc(d.label)}" data-act="sw" data-e="${esc(d.entity)}"><span></span></button></div>`;
      }
      if (d.domain === 'input_text') {
        const sel = this._parseList(st.state);
        const cands = this._candidates(d.pick, sel);
        const chips = cands.length ? cands.map((c) => {
          const on = sel.includes(c.v);
          return `<button class="opt ${on ? 'on' : ''}" aria-pressed="${on}" data-act="pick" data-e="${esc(d.entity)}" data-v="${esc(c.v)}">${esc(c.label)}</button>`;
        }).join('') : '<div class="sub">Nessun dispositivo trovato</div>';
        return `<div class="srow col"><div><div class="mname">${esc(d.label)}</div>${hint}</div><div class="opts" role="group" aria-label="${esc(d.label)}">${chips}</div></div>`;
      }
      const opts = (st.attributes && st.attributes.options) || [];
      return `<div class="srow col"><div class="mname">${esc(d.label)}</div><div class="opts" role="group" aria-label="${esc(d.label)}">${opts.map((o) =>
        `<button class="opt ${st.state === o ? 'on' : ''}" data-act="opt" data-e="${esc(d.entity)}" data-v="${esc(o)}">${esc(o)}${d.suffix || ''}</button>`).join('')}</div></div>`;
    }).join('');
    if (!rows) return '<div class="empty">Helper delle notifiche non trovati: rigenera il package con tools/genera_package.py.</div>';
    return `${rows}<div class="note">Le scelte valgono dal prossimo promemoria.</div>`;
  }

  _rowHtml(x, edit) {
    const m = x.m;
    let acts, sub;
    if (edit) {
      sub = [x.time, m.dose, this._daysLabel(m.days)].filter(Boolean).join(' · ');
      if (!m._slot) acts = '<span class="sub">Fissa (YAML)</span>';
      else if (this._confirmDel === m._slot) {
        acts = `<button class="chip no" data-act="del-yes" data-i="${x.i}">Elimina</button><button class="chip neutral" data-act="del-no" data-i="${x.i}">Annulla</button>`;
      } else {
        acts = `<button class="btn neutral" data-act="edit-med" data-i="${x.i}" aria-label="Modifica ${esc(m.name)}"><ha-icon icon="mdi:pencil"></ha-icon></button>` +
          `<button class="btn no" data-act="del" data-i="${x.i}" aria-label="Elimina ${esc(m.name)}"><ha-icon icon="mdi:trash-can-outline"></ha-icon></button>`;
      }
    } else {
      sub = [x.time, m.dose, m.when].filter(Boolean).join(' · ') + (x.late ? ' · in ritardo' : '');
      if (x.status === 'p') {
        acts = `<button class="btn ok" data-act="ok" data-i="${x.i}" aria-label="Segna ${esc(m.name)} come presa"><ha-icon icon="mdi:check"></ha-icon></button>` +
          (m.missed_entity ? `<button class="btn no" data-act="no" data-i="${x.i}" aria-label="Segna ${esc(m.name)} come dimenticata"><ha-icon icon="mdi:close"></ha-icon></button>` : '');
      } else {
        acts = `<button class="chip ${x.status}" data-act="p" data-i="${x.i}" aria-label="Annulla stato di ${esc(m.name)}">${x.status === 'ok' ? 'Presa' : 'Dimenticata'}</button>`;
      }
    }
    const done = !edit && x.status !== 'p';
    return `<div class="row ${done ? 'done' : ''}" style="--c:${esc(x.color)}">
      <div class="tile"><ha-icon icon="${esc(m.icon || 'mdi:pill')}"></ha-icon></div>
      <div class="info"><div class="mname">${esc(m.name)}</div>
        <div class="sub ${!edit && x.late ? 'late' : ''}">${esc(sub)}</div></div>
      <div class="acts">${acts}</div>
    </div>`;
  }

  _renderForm() {
    const $ = (id) => this.shadowRoot.getElementById(id);
    const f = this._form;
    $('prog').style.display = 'none';
    $('editfoot').innerHTML = '';
    const foot = this.shadowRoot.getElementById('foot');
    if (foot) foot.style.display = 'none';
    $('badge').textContent = f.isNew ? 'Nuova medicina' : 'Modifica medicina';
    $('badge').className = 'badge idle';
    $('rows').innerHTML = `<div class="form">
      <div class="ftitle">${f.isNew ? 'Nuova medicina' : 'Modifica medicina'}</div>
      <label>Nome<input id="f-name" type="text" maxlength="40" autocomplete="off" value="${esc(f.name)}"></label>
      <label>Dose<input id="f-dose" type="text" maxlength="30" autocomplete="off" placeholder="es. 1 pastiglia" value="${esc(f.dose)}"></label>
      <label>Orario<input id="f-time" type="time" value="${esc(f.time)}"></label>
      <div class="flabel" id="lbl-days">Giorni</div>
      <div class="days" role="group" aria-labelledby="lbl-days">${[1, 2, 3, 4, 5, 6, 7].map((d) =>
        `<button type="button" class="dchip ${f.days.includes(d) ? 'on' : ''}" data-act="day" data-d="${d}" aria-pressed="${f.days.includes(d)}">${GIORNI_BREVI[d - 1]}</button>`).join('')}</div>
      <div class="flabel" id="lbl-icon">Icona</div>
      <div class="icons" role="group" aria-labelledby="lbl-icon">${ICONS.map((ic) =>
        `<button type="button" class="ibtn ${f.icon === ic ? 'on' : ''}" data-act="icon" data-ic="${ic}" aria-label="${ic.replace('mdi:', '')}"><ha-icon icon="${ic}"></ha-icon></button>`).join('')}</div>
      <div class="ferr" id="ferr" role="alert"></div>
      <div class="fbtns"><button class="fbtn" data-act="cancel">Annulla</button><button class="fbtn primary" data-act="save">Salva</button></div>
    </div>`;
    const bind = (id, key) => {
      const input = $(id);
      input.addEventListener('input', () => { f[key] = input.value; });
      // evita che le scorciatoie da tastiera di Home Assistant intercettino i tasti digitati
      ['keydown', 'keyup', 'keypress'].forEach((t) => input.addEventListener(t, (ev) => ev.stopPropagation()));
    };
    bind('f-name', 'name'); bind('f-dose', 'dose'); bind('f-time', 'time');
  }
}

/* ====================== 5. EDITOR VISUALE E REGISTRAZIONE ====================== */
/* Numero piu' alto tra gli helper input_text.<prefisso>NN presenti in Home Assistant. */
function countSlots(hass, prefix) {
  if (!hass || !hass.states) return 0;
  const start = `input_text.${prefix}`;
  return Object.keys(hass.states).reduce((n, k) => {
    if (!k.startsWith(start)) return n;
    const rest = k.slice(start.length);
    return /^\d{2}$/.test(rest) ? Math.max(n, Number(rest)) : n;
  }, 0);
}

const EDITOR_SCHEMA = [
  { name: 'name', selector: { text: {} } },
  { name: 'slots', selector: { number: { min: 1, max: 99, mode: 'box' } } },
  { name: 'browser_mod', selector: { boolean: {} } },
  { name: 'stats_action', selector: { ui_action: {} } },
  { name: 'settings_action', selector: { ui_action: {} } },
  { name: 'avanzate', type: 'expandable', flatten: true, title: 'Avanzate (nomi degli helper)', schema: [
    { name: 'slot_prefix', selector: { text: {} } },
    { name: 'settings_prefix', selector: { text: {} } },
  ] },
];
const EDITOR_LABELS = {
  name: 'Titolo',
  slots: 'Posti per le medicine (slots)',
  browser_mod: 'Apri ingranaggio e campanella in un popup (Browser Mod)',
  stats_action: 'Icona statistiche: azione',
  settings_action: 'Icona impostazioni extra: azione',
  slot_prefix: 'Prefisso degli slot (default med_slot_)',
  settings_prefix: 'Prefisso delle impostazioni (default med_)',
};
const EDITOR_HELPERS = {
  slots: 'Deve corrispondere agli helper creati dal generatore',
  browser_mod: 'Senza Browser Mod i pannelli si aprono dentro la card',
  stats_action: "Lascia vuoto per nascondere l'icona",
  settings_action: "Lascia vuoto per nascondere l'icona",
};
const schemaKeys = (schema) => schema.reduce((a, s) => a.concat(s.schema ? schemaKeys(s.schema) : [s.name]), []);

class SmartMedicineCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = Object.assign({}, config);
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  /* ha-form viene caricato da Home Assistant solo quando serve: se manca, lo fa caricare
     aprendo l'editor di una card di sistema. */
  async _loadForm() {
    if (this._loading) return;
    this._loading = true;
    try {
      const helpers = await window.loadCardHelpers();
      const card = await helpers.createCardElement({ type: 'entities', entities: [] });
      if (card.constructor.getConfigElement) await card.constructor.getConfigElement();
    } catch (e) { /* senza ha-form resta l'editor del codice */ }
    await customElements.whenDefined('ha-form');
    this._render();
  }

  _render() {
    if (!this._config) return;
    if (!this.shadowRoot) {
      this.attachShadow({ mode: 'open' });
      this.shadowRoot.innerHTML = `<style>
        .info { font-size: 13px; line-height: 1.45; padding: 10px 12px; margin-bottom: 12px; border-radius: 8px;
          background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.08); color: var(--primary-text-color); }
        .info.warn { background: rgba(var(--rgb-warning-color, 255, 166, 0), 0.14); }
        .info p { margin: 0; } .info p + p { margin-top: 4px; }
        .yaml { font-size: 12px; color: var(--secondary-text-color); margin-top: 12px; }
      </style><div id="info"></div><div id="form"></div>
      <div class="yaml">Bottoni in fondo (<code>buttons</code>) e medicine fisse (<code>medicines</code>) si impostano dall'editor del codice.</div>`;
    }
    this._renderInfo();
    if (!customElements.get('ha-form')) { this._loadForm(); return; }
    if (!this._ha) {
      this._ha = document.createElement('ha-form');
      this._ha.schema = EDITOR_SCHEMA;
      this._ha.computeLabel = (s) => EDITOR_LABELS[s.name] || s.name;
      this._ha.computeHelper = (s) => EDITOR_HELPERS[s.name] || '';
      this._ha.addEventListener('value-changed', (ev) => this._changed(ev));
      this.shadowRoot.getElementById('form').appendChild(this._ha);
    }
    this._ha.hass = this._hass;
    this._ha.data = Object.assign({}, DEFAULTS, this._config);
  }

  _renderInfo() {
    const box = this.shadowRoot && this.shadowRoot.getElementById('info');
    if (!box || !this._hass) return;
    const c = Object.assign({}, DEFAULTS, this._config);
    const found = countSlots(this._hass, c.slot_prefix);
    const hasBM = !!(this._hass.services && this._hass.services.browser_mod);
    const lines = [];
    let warn = false;
    if (!found) {
      warn = true;
      lines.push(`Nessun helper <b>input_text.${esc(c.slot_prefix)}NN</b> trovato: crea prima il package con <code>tools/genera_package.py</code>.`);
    } else if (c.slots && c.slots > found) {
      warn = true;
      lines.push(`Trovati <b>${found}</b> posti negli helper, ma la card ne usa <b>${esc(c.slots)}</b>: imposta ${found} oppure rigenera il package.`);
    } else {
      lines.push(`Trovati <b>${found}</b> posti negli helper.`);
    }
    if (!hasBM) lines.push('Browser Mod non è installato: i pannelli si aprono dentro la card.');
    else if (c.browser_mod === false) lines.push('Browser Mod è installato ma disattivato: i pannelli si aprono dentro la card.');
    else lines.push('Browser Mod è installato: ingranaggio e campanella aprono un popup.');
    box.className = `info ${warn ? 'warn' : ''}`;
    box.innerHTML = lines.map((l) => `<p>${l}</p>`).join('');
  }

  /* Tiene le chiavi non gestite dal modulo (type, buttons, medicines...) e non scrive i valori predefiniti. */
  _changed(ev) {
    ev.stopPropagation();
    const v = Object.assign({}, this._config);
    schemaKeys(EDITOR_SCHEMA).forEach((k) => delete v[k]);
    Object.assign(v, ev.detail.value);
    if (v.slots !== undefined && v.slots !== null && v.slots !== '') v.slots = Math.max(1, Math.round(Number(v.slots)) || 1);
    Object.keys(v).forEach((k) => {
      if (v[k] === undefined || v[k] === null || v[k] === '' || (k !== 'name' && DEFAULTS[k] === v[k])) delete v[k];
    });
    this._config = v;
    this._renderInfo();
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: v }, bubbles: true, composed: true }));
  }
}

if (!customElements.get('smart-medicine-card')) {
  customElements.define('smart-medicine-card', SmartMedicineCard);
}
if (!customElements.get('smart-medicine-card-editor')) {
  customElements.define('smart-medicine-card-editor', SmartMedicineCardEditor);
}
window.customCards = window.customCards || [];
window.customCards.push({
  type: 'smart-medicine-card',
  name: 'Smart Medicine Card',
  description: 'Promemoria e tracciamento medicine, con elenco modificabile dalla card.',
  preview: true,
  documentationURL: 'https://github.com/Slyferd/smart-medicine-card',
});
console.info(`%c SMART-MEDICINE-CARD %c v${SMC_VERSION} `,
  'color:#15131f;background:#7bd88f;font-weight:700', 'color:#7bd88f;background:#15131f');
