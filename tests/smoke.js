const { JSDOM } = require('jsdom'); const fs = require('fs');
const dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only', pretendToBeVisual: true });
const w = dom.window; w.eval(fs.readFileSync('' + require('path').join(__dirname, '..', 'smart-medicine-card.js') + '', 'utf8'));
const el = w.document.createElement('smart-medicine-card'); w.document.body.appendChild(el);
const calls = []; const st = (s) => ({ state: s });
const states = {
  'input_text.med_slot_01': st('Vitamina D|1 pastiglia|08:00|1234567|mdi:pill'),
  'input_text.med_slot_02': st('Omega 3|1 pastiglia|20:00|1234567|mdi:pill'),
  'input_text.med_slot_03': st(''),
};
for (let n = 1; n <= 3; n++) { states[`input_boolean.med_slot_0${n}_presa`] = st('off'); states[`input_boolean.med_slot_0${n}_dimenticata`] = st('off'); }
el.setConfig({ name: 'Medicine', slots: 3 });
const hass = { states, callService: (d, s, data) => calls.push([d, s, JSON.stringify(data)]) };
el.hass = hass;
const r = el.shadowRoot; const $ = (s) => r.querySelector(s);
const log = (...a) => console.log(...a);
log('1 righe:', r.querySelectorAll('.row').length, '| badge:', $('#badge').textContent);
$('[data-act="edit"]').click();
log('2 modalita modifica, righe:', r.querySelectorAll('.row').length, '| nota:', r.querySelector('#editfoot .note:last-child').textContent);
// modifica orario slot 01
$('[data-act="edit-med"][data-i="0"]').click();
log('3 form aperto:', !!$('.form'), '| nome:', $('#f-name').value, '| orario:', $('#f-time').value);
$('#f-time').value = '07:45'; $('#f-time').dispatchEvent(new w.Event('input'));
$('[data-act="save"]').click();
log('4 chiamate dopo salvataggio:', JSON.stringify(calls));
calls.length = 0; states['input_text.med_slot_01'] = st('Vitamina D|1 pastiglia|07:45|1234567|mdi:pill'); el.hass = hass;
// aggiungi nuova (slot libero = 03)
$('[data-act="add"]').click();
$('[data-act="save"]').click();
log('5 errore nome vuoto:', $('#ferr').textContent);
$('#f-name').value = 'Magnesio'; $('#f-name').dispatchEvent(new w.Event('input'));
$('#f-dose').value = '1 bustina'; $('#f-dose').dispatchEvent(new w.Event('input'));
$('#f-time').value = '22:30'; $('#f-time').dispatchEvent(new w.Event('input'));
$('[data-act="day"][data-d="6"]').click(); $('[data-act="day"][data-d="7"]').click();
$('[data-act="icon"][data-ic="mdi:weather-night"]').click();
$('[data-act="save"]').click();
log('6 nuova medicina:', JSON.stringify(calls));
calls.length = 0; states['input_text.med_slot_03'] = st('Magnesio|1 bustina|22:30|12345|mdi:weather-night'); el.hass = hass;
log('7 righe ora:', r.querySelectorAll('.row').length, '| ordine:', [...r.querySelectorAll('.mname')].map(x=>x.textContent).join(', '));
log('8 sottotitolo Magnesio:', [...r.querySelectorAll('.sub')].map(x=>x.textContent).join(' | '));
// elimina con conferma a due passaggi
$('[data-act="del"][data-i="2"]').click();
log('9 conferma visibile:', !!$('[data-act="del-yes"]'), '| chiamate finora:', calls.length);
$('[data-act="del-no"]').click(); log('10 annullato, nessuna chiamata:', calls.length === 0);
$('[data-act="del"][data-i="2"]').click(); $('[data-act="del-yes"]').click();
log('11 eliminazione:', JSON.stringify(calls));
calls.length = 0; states['input_text.med_slot_03'] = st(''); el.hass = hass;
// slot pieni
states['input_text.med_slot_03'] = st('X|||1234567|mdi:pill'); el.hass = hass; $('[data-act="add"]').click();
log('12 slot pieni:', $('#editfoot .note').textContent);
// uscita dalla modifica e tasto Presa
$('[data-act="edit"]').click(); calls.length = 0;
const today = new Date(); 
$('[data-act="ok"]').click(); log('13 Presa:', JSON.stringify(calls));
// modalita fissa 0.1 ancora valida
const el2 = w.document.createElement('smart-medicine-card'); w.document.body.appendChild(el2);
el2.setConfig({ medicines: [{ name: 'Fissa', time: '09:00', taken_entity: 'input_boolean.med_slot_01_presa' }] }); el2.hass = hass;
log('14 modalita fissa righe:', el2.shadowRoot.querySelectorAll('.row').length);

// ---- 15+: pannello Impostazioni (scheda Notifiche) ----
const el3 = w.document.createElement('smart-medicine-card'); w.document.body.appendChild(el3);
const S2 = Object.assign({}, states, {
  'input_boolean.med_alexa_attiva': { state: 'off' },
  'input_boolean.med_alexa_solo_casa': { state: 'off' },
  'input_select.med_ripeti_minuti': { state: '5', attributes: { options: ['5', '10', '15', '30'] } },
  'input_select.med_alexa_ripeti': { state: 'Solo la prima volta', attributes: { options: ['Solo la prima volta', 'Ogni promemoria'] } },
});
const calls3 = []; const hass3 = { states: S2, callService: (d, s, data) => calls3.push([d, s, data.entity_id, data.option || '']) };
el3.setConfig({ slots: 3 }); el3.hass = hass3;
const r3 = el3.shadowRoot;
r3.querySelector('[data-act="edit"]').click();
console.log('15 ingranaggio: solo Medicine, niente schede:', r3.querySelectorAll('.row').length, 'righe |', !r3.querySelector('.srow'));
r3.querySelector('[data-act="notif"]').click();
console.log('16 impostazioni:', [...r3.querySelectorAll('.srow .mname')].map(x => x.textContent).join(' | '));
r3.querySelector('[data-act="sw"][data-e="input_boolean.med_alexa_attiva"]').click();
r3.querySelector('[data-act="opt"][data-e="input_select.med_ripeti_minuti"][data-v="15"]').click();
console.log('17 chiamate:', JSON.stringify(calls3));
S2['input_boolean.med_alexa_attiva'] = { state: 'on' }; S2['input_select.med_ripeti_minuti'] = { state: '15', attributes: { options: ['5', '10', '15', '30'] } }; el3.hass = hass3;
console.log('18 stato aggiornato:', r3.querySelector('.sw.on') ? 'switch acceso' : 'ERRORE', '|', r3.querySelector('.opt.on[data-e="input_select.med_ripeti_minuti"]').textContent);
r3.querySelector('[data-act="edit"]').click();
console.log('19 torna a Medicine:', r3.querySelectorAll('.row').length, 'righe');
const el5 = w.document.createElement('smart-medicine-card'); w.document.body.appendChild(el5);
el5.setConfig({ slots: 3 }); el5.hass = hass; el5.shadowRoot.querySelector('[data-act="edit"]').click();
console.log('20 senza helper notifiche, pannello Notifiche:', !!el5.shadowRoot.querySelector('.srow'));

// ---- 21+: scelta di telefoni, altoparlanti e persone ----
const el6 = w.document.createElement('smart-medicine-card'); w.document.body.appendChild(el6);
const S3 = Object.assign({}, S2, {
  'input_text.med_notify_telefoni': { state: 'mobile_app_il_tuo_telefono' },
  'input_text.med_notify_speaker': { state: '' },
  'input_text.med_notify_persone': { state: 'person.vecchia' },
  'person.il_tuo_nome': { state: 'home', attributes: { friendly_name: 'Il tuo nome' } },
  'person.familiare': { state: 'not_home', attributes: { friendly_name: 'Familiare' } },
});
const calls6 = []; const hass6 = { states: S3,
  services: { notify: { mobile_app_il_tuo_telefono: {}, mobile_app_altro_telefono: {}, alexa_media_il_tuo_speaker: {}, alexa_media_cucina: {}, altro: {} } },
  callService: (d, s, data) => calls6.push([d, s, data.entity_id, data.value || data.option || '']) };
el6.setConfig({ slots: 3 }); el6.hass = hass6;
const r6 = el6.shadowRoot; r6.querySelector('[data-act="notif"]').click();
const chips = (ent) => [...r6.querySelectorAll(`[data-e="${ent}"]`)].map(x => x.textContent + (x.classList.contains('on') ? '*' : '')).join(', ');
console.log('21 telefoni:', chips('input_text.med_notify_telefoni'));
console.log('22 altoparlanti:', chips('input_text.med_notify_speaker'));
console.log('23 persone:', chips('input_text.med_notify_persone'));
r6.querySelector('[data-e="input_text.med_notify_telefoni"][data-v="mobile_app_altro_telefono"]').click();
r6.querySelector('[data-e="input_text.med_notify_speaker"][data-v="alexa_media_il_tuo_speaker"]').click();
r6.querySelector('[data-e="input_text.med_notify_persone"][data-v="person.vecchia"]').click();
console.log('24 chiamate:', JSON.stringify(calls6));

// ---- 25+: icona Notifiche accanto all'ingranaggio ----
const el7 = w.document.createElement('smart-medicine-card'); w.document.body.appendChild(el7);
el7.setConfig({ slots: 3 }); el7.hass = hass3;
const r7 = el7.shadowRoot;
console.log('25 icone:', r7.querySelectorAll('#tools .round').length);
r7.querySelector('[data-act="notif"]').click();
console.log('26 campanella apre Notifiche:', !!r7.querySelector('.srow'), '| righe Medicine nascoste:', !r7.querySelector('.row'), '| icone attive:', r7.querySelectorAll('#tools .round.on').length);
r7.querySelector('[data-act="edit"]').click();
console.log('27 ingranaggio torna a Medicine:', r7.querySelectorAll('.row').length, 'righe');
r7.querySelector('[data-act="notif"]').click(); r7.querySelector('[data-act="notif"]').click();
console.log('28 campanella richiude:', !r7.querySelector('.srow') && !r7.querySelector('#tools .round.on'));
const el8 = w.document.createElement('smart-medicine-card'); w.document.body.appendChild(el8);
el8.setConfig({ slots: 3 }); el8.hass = hass;
console.log('29 senza helper notifiche, niente campanella:', !el8.shadowRoot.querySelector('[data-act="notif"]'));

// ---- 30+: Browser Mod (popup) ----
const el9 = w.document.createElement('smart-medicine-card'); w.document.body.appendChild(el9);
const hassBM = Object.assign({}, hass3, { services: { browser_mod: { popup: {} } } });
const popups = []; w.document.addEventListener('ll-custom', (ev) => popups.push(ev.detail));
el9.setConfig({ type: 'custom:smart-medicine-card', slots: 3, stats_action: { action: 'none' } }); el9.hass = hassBM;
el9.shadowRoot.querySelector('[data-act="edit"]').click();
const p1 = popups[0] && popups[0].browser_mod;
console.log('30 ingranaggio con Browser Mod:', p1 && p1.service, '|', p1 && p1.data.title, '|', p1 && JSON.stringify(p1.data.content));
console.log('31 la card resta chiusa:', !el9.shadowRoot.querySelector('#tools .round.on') && !!el9.shadowRoot.querySelector('#prog:not([style*="none"])'));
el9.shadowRoot.querySelector('[data-act="notif"]').click();
console.log('32 campanella con Browser Mod:', popups[1] && popups[1].browser_mod.data.title, '| panel:', popups[1] && popups[1].browser_mod.data.content.panel);
popups.length = 0;
el9.setConfig({ slots: 3, browser_mod: false }); el9.hass = hassBM;
el9.shadowRoot.querySelector('[data-act="edit"]').click();
console.log('33 browser_mod: false, pannello dentro la card:', popups.length === 0, '|', el9.shadowRoot.querySelectorAll('.row').length, 'righe');
// card dentro il popup
const el10 = w.document.createElement('smart-medicine-card'); w.document.body.appendChild(el10);
el10.setConfig(p1.data.content); el10.hass = hassBM;
const r10 = el10.shadowRoot;
console.log('34 popup Medicine: righe', r10.querySelectorAll('.row').length, '| aggiungi:', !!r10.querySelector('[data-act="add"]'), '| intestazione nascosta:', r10.querySelector('ha-card').classList.contains('panel'));
const el11 = w.document.createElement('smart-medicine-card'); w.document.body.appendChild(el11);
el11.setConfig(Object.assign({}, p1.data.content, { panel: 'notif' })); el11.hass = hassBM;
console.log('35 popup Notifiche:', [...el11.shadowRoot.querySelectorAll('.srow .mname')].length, 'impostazioni | niente popup nel popup:', !el11._usePopup());
const el12 = w.document.createElement('smart-medicine-card'); w.document.body.appendChild(el12);
el12.setConfig({ slots: 3, panel: 'notif' }); el12.hass = hass;
console.log('36 popup Notifiche senza helper:', el12.shadowRoot.querySelector('.empty') && el12.shadowRoot.querySelector('.empty').textContent);

// ---- 37+: editor visuale ----
const Card = w.customElements.get('smart-medicine-card');
console.log('37 stub senza hass:', JSON.stringify(Card.getStubConfig()), '| con 3 slot:', JSON.stringify(Card.getStubConfig(hass)));
const ed = Card.getConfigElement(); w.document.body.appendChild(ed);
console.log('38 editor:', ed.tagName.toLowerCase());
// ha-form finto: registra cio' che riceve
class FakeForm extends w.HTMLElement {}
w.customElements.define('ha-form', FakeForm);
ed.setConfig({ type: 'custom:smart-medicine-card', slots: 5, buttons: [{ name: 'Storico' }] }); ed.hass = hassBM;
const form = ed.shadowRoot.querySelector('ha-form');
console.log('39 ha-form: campi', JSON.stringify(form.schema.map((s) => s.name)), '| data.browser_mod:', form.data.browser_mod, '| slots:', form.data.slots);
console.log('40 avviso:', ed.shadowRoot.getElementById('info').textContent.replace(/\s+/g, ' ').trim());
const changes = []; ed.addEventListener('config-changed', (ev) => changes.push(ev.detail.config));
form.dispatchEvent(new w.CustomEvent('value-changed', { detail: { value: Object.assign({}, form.data, { slots: 3, name: 'Le mie medicine', stats_action: undefined }) } }));
console.log('41 config dopo modifica:', JSON.stringify(changes[0]));
form.dispatchEvent(new w.CustomEvent('value-changed', { detail: { value: Object.assign({}, form.data, { slots: 3, browser_mod: false }) } }));
console.log('42 browser_mod spento:', JSON.stringify(changes[1]), '|', ed.shadowRoot.getElementById('info').textContent.includes('disattivato'));
