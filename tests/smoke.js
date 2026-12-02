const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path');
const dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only', pretendToBeVisual: true });
const w = dom.window; w.eval(fs.readFileSync(path.join(__dirname, '..', 'smart-medicine-card.js'), 'utf8'));
const log = (...a) => console.log(...a);
const st = (s, attributes) => (attributes ? { state: s, attributes } : { state: s });
const card = (config, hass) => {
  const el = w.document.createElement('smart-medicine-card'); w.document.body.appendChild(el);
  el.setConfig(config); if (hass) el.hass = hass; return el;
};

// ---- stati di prova ----
const calls = [];
const states = {
  'input_text.med_slot_01': st('Vitamina D|1 pastiglia|08:00|1234567|mdi:pill'),
  'input_text.med_slot_02': st('Omega 3|1 pastiglia|20:00|1234567|mdi:pill'),
  'input_text.med_slot_03': st(''),
};
for (let n = 1; n <= 3; n++) { states[`input_boolean.med_slot_0${n}_presa`] = st('off'); states[`input_boolean.med_slot_0${n}_dimenticata`] = st('off'); }
const BM = { browser_mod: { popup: {} } };
const hass = { states, services: BM, callService: (d, s, data) => calls.push([d, s, JSON.stringify(data)]) };
const popups = []; w.document.addEventListener('ll-custom', (ev) => popups.push(ev.detail.browser_mod));

// ---- 1-3: card in dashboard ----
const main = card({ type: 'custom:smart-medicine-card', name: 'Medicine', slots: 3, stats_action: { action: 'none' } }, hass);
const r = main.shadowRoot; const $ = (s) => r.querySelector(s);
log('1 righe:', r.querySelectorAll('.row').length, '| badge:', $('#badge').textContent, '| avviso Browser Mod:', !!$('#bm-warn'));
$('[data-act="edit"]').click();
const p1 = popups[0];
log('2 ingranaggio -> popup:', p1.service, '|', p1.data.title, '|', JSON.stringify(p1.data.content));
$('[data-act="ok"]').click(); log('3 Presa:', JSON.stringify(calls)); calls.length = 0;

// ---- 4-15: pannello Medicine (card dentro il popup) ----
const pm = card(p1.data.content, hass); const rp = pm.shadowRoot; const q = (s) => rp.querySelector(s);
log('4 popup Medicine: righe', rp.querySelectorAll('.row').length, '| intestazione nascosta:', q('ha-card').classList.contains('panel'), '| nota:', q('#editfoot .note:last-child').textContent);
q('[data-act="edit-med"][data-i="0"]').click();
log('5 form aperto:', !!q('.form'), '| nome:', q('#f-name').value, '| orario:', q('#f-time').value);
q('#f-time').value = '07:45'; q('#f-time').dispatchEvent(new w.Event('input'));
q('[data-act="save"]').click();
log('6 chiamate dopo salvataggio:', JSON.stringify(calls));
calls.length = 0; states['input_text.med_slot_01'] = st('Vitamina D|1 pastiglia|07:45|1234567|mdi:pill'); pm.hass = hass;
q('[data-act="add"]').click(); q('[data-act="save"]').click();
log('7 errore nome vuoto:', q('#ferr').textContent);
q('#f-name').value = 'Magnesio'; q('#f-name').dispatchEvent(new w.Event('input'));
q('#f-dose').value = '1 bustina'; q('#f-dose').dispatchEvent(new w.Event('input'));
q('#f-time').value = '22:30'; q('#f-time').dispatchEvent(new w.Event('input'));
q('[data-act="day"][data-d="6"]').click(); q('[data-act="day"][data-d="7"]').click();
q('[data-act="icon"][data-ic="mdi:weather-night"]').click();
q('[data-act="save"]').click();
log('8 nuova medicina:', JSON.stringify(calls));
calls.length = 0; states['input_text.med_slot_03'] = st('Magnesio|1 bustina|22:30|12345|mdi:weather-night'); pm.hass = hass;
log('9 ordine:', [...rp.querySelectorAll('.mname')].map((x) => x.textContent).join(', '));
log('10 sottotitoli:', [...rp.querySelectorAll('.sub')].map((x) => x.textContent).join(' | '));
q('[data-act="del"][data-i="2"]').click();
log('11 conferma visibile:', !!q('[data-act="del-yes"]'), '| chiamate finora:', calls.length);
q('[data-act="del-no"]').click(); log('12 annullato, nessuna chiamata:', calls.length === 0);
q('[data-act="del"][data-i="2"]').click(); q('[data-act="del-yes"]').click();
log('13 eliminazione:', JSON.stringify(calls));
calls.length = 0; states['input_text.med_slot_03'] = st('X|||1234567|mdi:pill'); pm.hass = hass; q('[data-act="add"]').click();
log('14 slot pieni:', q('#editfoot .note').textContent);
states['input_text.med_slot_03'] = st('');
main.hass = hass;
log('15 la card in dashboard si aggiorna:', [...r.querySelectorAll('.mname')].map((x) => x.textContent).join(', '));

// ---- 16: elenco fisso (modalita' 0.1) ----
const fixed = card({ medicines: [{ name: 'Fissa', time: '09:00', taken_entity: 'input_boolean.med_slot_01_presa' }] }, hass);
log('16 modalita fissa righe:', fixed.shadowRoot.querySelectorAll('.row').length, '| niente ingranaggio:', !fixed.shadowRoot.querySelector('[data-act="edit"]'));

// ---- 17-24: pannello Notifiche ----
const S2 = Object.assign({}, states, {
  'input_boolean.med_alexa_attiva': st('off'),
  'input_boolean.med_alexa_solo_casa': st('off'),
  'input_select.med_ripeti_minuti': st('5', { options: ['5', '10', '15', '30'] }),
  'input_select.med_alexa_ripeti': st('Solo la prima volta', { options: ['Solo la prima volta', 'Ogni promemoria'] }),
  'input_text.med_notify_telefoni': st('mobile_app_il_tuo_telefono'),
  'input_text.med_notify_speaker': st(''),
  'input_text.med_notify_persone': st('person.vecchia'),
  'person.il_tuo_nome': st('home', { friendly_name: 'Il tuo nome' }),
  'person.familiare': st('not_home', { friendly_name: 'Familiare' }),
});
const calls2 = [];
const hass2 = { states: S2,
  services: Object.assign({ notify: { mobile_app_il_tuo_telefono: {}, mobile_app_altro_telefono: {}, alexa_media_il_tuo_speaker: {}, alexa_media_cucina: {}, altro: {} } }, BM),
  callService: (d, s, data) => calls2.push([d, s, data.entity_id, data.value || data.option || '']) };
const main2 = card({ slots: 3 }, hass2);
log('17 icone con helper notifiche:', main2.shadowRoot.querySelectorAll('#tools .round').length);
main2.shadowRoot.querySelector('[data-act="notif"]').click();
const p2 = popups[popups.length - 1];
log('18 campanella -> popup:', p2.data.title, '| panel:', p2.data.content.panel);
const pn = card(p2.data.content, hass2); const rn = pn.shadowRoot;
log('19 impostazioni:', [...rn.querySelectorAll('.srow .mname')].map((x) => x.textContent).join(' | '), '| righe medicine:', rn.querySelectorAll('.row').length);
const chips = (ent) => [...rn.querySelectorAll(`[data-e="${ent}"]`)].map((x) => x.textContent + (x.classList.contains('on') ? '*' : '')).join(', ');
log('20 telefoni:', chips('input_text.med_notify_telefoni'), '| altoparlanti:', chips('input_text.med_notify_speaker'), '| persone:', chips('input_text.med_notify_persone'));
rn.querySelector('[data-act="sw"][data-e="input_boolean.med_alexa_attiva"]').click();
rn.querySelector('[data-act="opt"][data-e="input_select.med_ripeti_minuti"][data-v="15"]').click();
rn.querySelector('[data-e="input_text.med_notify_telefoni"][data-v="mobile_app_altro_telefono"]').click();
rn.querySelector('[data-e="input_text.med_notify_persone"][data-v="person.vecchia"]').click();
log('21 chiamate:', JSON.stringify(calls2));
S2['input_boolean.med_alexa_attiva'] = st('on'); S2['input_select.med_ripeti_minuti'] = st('15', { options: ['5', '10', '15', '30'] }); pn.hass = hass2;
log('22 stato aggiornato:', rn.querySelector('.sw.on') ? 'switch acceso' : 'ERRORE', '|', rn.querySelector('.opt.on[data-e="input_select.med_ripeti_minuti"]').textContent);
log('23 niente campanella senza helper notifiche:', !r.querySelector('[data-act="notif"]'));
const pn0 = card({ slots: 3, panel: 'notif' }, hass);
log('24 popup Notifiche senza helper:', pn0.shadowRoot.querySelector('.empty').textContent);

// ---- 25-27: senza Browser Mod ----
popups.length = 0;
const hassNoBM = Object.assign({}, hass, { services: {} });
const nb = card({ slots: 3 }, hassNoBM); const rb = nb.shadowRoot;
log('25 avviso Browser Mod:', rb.querySelector('#bm-warn').textContent.replace(/\s+/g, ' ').trim());
rb.querySelector('[data-act="edit"]').click();
log('26 ingranaggio senza Browser Mod: nessun popup', popups.length === 0, '| avviso lampeggia:', rb.querySelector('#bm-warn').classList.contains('flash'), '| elenco ancora visibile:', rb.querySelectorAll('.row').length);
nb.hass = hass;
log('27 Browser Mod arriva dopo: avviso sparito:', !rb.querySelector('#bm-warn'));

// ---- 28-33: editor visuale ----
const Card = w.customElements.get('smart-medicine-card');
log('28 stub senza hass:', JSON.stringify(Card.getStubConfig()), '| con 3 slot:', JSON.stringify(Card.getStubConfig(hass)));
const ed = Card.getConfigElement(); w.document.body.appendChild(ed);
class FakeForm extends w.HTMLElement {}
w.customElements.define('ha-form', FakeForm);
ed.setConfig({ type: 'custom:smart-medicine-card', slots: 5, buttons: [{ name: 'Storico' }] }); ed.hass = hass;
const form = ed.shadowRoot.querySelector('ha-form');
log('29 editor:', ed.tagName.toLowerCase(), '| campi', JSON.stringify(form.schema.map((s) => s.name)), '| slots:', form.data.slots);
log('30 riquadro:', ed.shadowRoot.getElementById('info').textContent.replace(/\s+/g, ' ').trim());
const changes = []; ed.addEventListener('config-changed', (ev) => changes.push(ev.detail.config));
form.dispatchEvent(new w.CustomEvent('value-changed', { detail: { value: Object.assign({}, form.data, { slots: 3, name: 'Le mie medicine', stats_action: undefined }) } }));
log('31 config dopo modifica:', JSON.stringify(changes[0]));
log('32 riquadro dopo modifica:', ed.shadowRoot.getElementById('info').className, '|', ed.shadowRoot.getElementById('info').textContent.replace(/\s+/g, ' ').trim());
ed.hass = hassNoBM;
log('33 editor senza Browser Mod:', ed.shadowRoot.getElementById('info').className, '|', ed.shadowRoot.getElementById('info').textContent.replace(/\s+/g, ' ').trim());
