#!/usr/bin/env python3
"""
Genera da un file JSON tutto ciò che serve a Home Assistant per la Smart Medicine Card (>= 0.3.0).

  output/medicine_package.yaml        helper (slot, impostazioni) + script -> /config/packages/
  output/automazioni_da_incollare/    3 file, uno per automazione -> editor UI
  output/medicine_automations.yaml    le stesse 3 per chi edita automations.yaml a mano
  output/card.yaml                    configurazione della card Lovelace

L'elenco delle medicine vive in Home Assistant (slot input_text) e si modifica dalla card.
Il campo "medicines" del JSON serve solo come ELENCO INIZIALE: dopo aver avviato lo script
"Medicine - carica elenco iniziale" (una volta sola) si gestisce tutto dalla card.

Uso:
  python3 tools/genera_package.py examples/medicine.config.json
  python3 tools/genera_package.py mio.json --out cartella_output

Solo libreria standard, nessuna dipendenza.
"""
import argparse
import json
import re
import sys
from pathlib import Path

ALL_DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]


def q(value):
    """Stringa tra virgolette valida in YAML (JSON è YAML)."""
    return json.dumps(value, ensure_ascii=False)


def clean(text):
    return str(text or "").replace("|", "-").strip()


def load(path):
    cfg = json.loads(Path(path).read_text(encoding="utf-8"))
    cfg.setdefault("notify_service", "notify.mobile_app_CAMBIA_ME")
    cfg.setdefault("alexa_service", "")
    cfg.setdefault("presence_entities", [])
    cfg.setdefault("card_name", "Medicine")
    cfg.setdefault("slots", 12)
    cfg.setdefault("medicines", [])
    if not 1 <= int(cfg["slots"]) <= 99:
        sys.exit("Errore: \"slots\" deve essere tra 1 e 99.")
    if len(cfg["medicines"]) > cfg["slots"]:
        sys.exit(f"Errore: {len(cfg['medicines'])} medicine ma solo {cfg['slots']} slot. Aumenta \"slots\".")
    for i, m in enumerate(cfg["medicines"]):
        if not clean(m.get("name")):
            sys.exit(f"Errore: medicines[{i}] senza \"name\".")
        if not re.fullmatch(r"\d{2}:\d{2}", m.get("time", "")):
            sys.exit(f"Errore: \"{m['name']}\" ha bisogno di \"time\" in formato HH:MM.")
        days = m.get("days") or ALL_DAYS
        bad = [d for d in days if d not in ALL_DAYS]
        if bad:
            sys.exit(f"Errore: giorni non validi per \"{m['name']}\": {bad} (usa {ALL_DAYS}).")
        m["days"] = days
        m["_value"] = "|".join([clean(m["name"]), clean(m.get("dose")), m["time"],
                                "".join(str(ALL_DAYS.index(d) + 1) for d in sorted(days, key=ALL_DAYS.index)),
                                m.get("icon", "mdi:pill")])
        if len(m["_value"]) > 255:
            sys.exit(f"Errore: \"{m['name']}\" è troppo lungo (max 255 caratteri in totale).")
    return cfg


def slot_ids(cfg):
    return [f"{n:02d}" for n in range(1, int(cfg["slots"]) + 1)]


def strip_ns(service):
    """notify.mobile_app_x -> mobile_app_x (i destinatari si salvano senza prefisso)."""
    service = (service or "").strip()
    return service.split(".", 1)[1] if service.startswith("notify.") else service


def jlist(items):
    return "[" + ", ".join("'" + i + "'" for i in items) + "]"


def recipients_var(entity, default):
    """Template che legge l'elenco scelto dalla card; se vuoto usa il predefinito del JSON."""
    tpl = ("\"{% set r = states('ENT') %}{{ (r.split(',') if r not in ['', 'unknown', 'unavailable'] "
           "else DEFAULT) | map('trim') | list }}\"")
    return tpl.replace("ENT", entity).replace("DEFAULT", jlist(default))


def gen_package(cfg):
    notify_def = cfg["notify_service"].replace("notify.", "", 1)
    if "CAMBIA_ME" in notify_def:
        notify_def = ""
    speaker_def = (cfg.get("alexa_service") or "").replace("notify.", "", 1)
    people_def = ",".join(cfg.get("presence_entities") or [])
    L = ["# Generato da tools/genera_package.py - non modificare a mano, rigenera.",
         "# Formato di ogni slot: Nome|Dose|HH:MM|giorni(1=lun..7=dom)|icona",
         "# Le impostazioni di notifica (telefoni, altoparlanti, persone) si scelgono dalla card.",
         "input_text:"]
    for k in slot_ids(cfg):
        L += [f"  med_slot_{k}:",
              f"    name: {q('Medicine slot ' + k)}",
              "    max: 255",
              "    mode: text",
              "    icon: mdi:pill"]
    for key, name, icon in [("notify_telefoni", "Telefoni che ricevono la notifica", "mdi:cellphone-message"),
                            ("notify_speaker", "Altoparlanti Alexa", "mdi:speaker"),
                            ("notify_persone", "Persone che contano come a casa", "mdi:account-multiple")]:
        L += [f"  med_{key}:", f"    name: {q('Medicine - ' + name)}", "    max: 255", "    mode: text", f"    icon: {icon}"]
    L += ["", "input_boolean:"]
    for k in slot_ids(cfg):
        L += [f"  med_slot_{k}_presa:",
              f"    name: {q('Medicine slot ' + k + ' presa')}",
              "    icon: mdi:check-circle-outline",
              f"  med_slot_{k}_dimenticata:",
              f"    name: {q('Medicine slot ' + k + ' dimenticata')}",
              "    icon: mdi:close-circle-outline"]
    L += ["  med_alexa_attiva:", '    name: "Medicine - Alexa attiva"', "    icon: mdi:account-voice",
          "  med_alexa_solo_casa:", '    name: "Medicine - Alexa solo se a casa"', "    icon: mdi:home-account"]
    # Nessun "initial": i valori scelti dalla card restano dopo i riavvii.
    L += ["", "input_select:",
          "  med_ripeti_minuti:",
          '    name: "Medicine - ripeti ogni (minuti)"',
          '    options: ["5", "10", "15", "30"]',
          "    icon: mdi:timer-sand",
          "  med_alexa_ripeti:",
          '    name: "Medicine - Alexa parla"',
          '    options: ["Solo la prima volta", "Ogni promemoria"]',
          "    icon: mdi:speaker"]

    def lst(entity, default):
        """Template: elenco da un input_text (separato da virgole); se vuoto usa il valore predefinito."""
        return ("{{ (states('%s') if states('%s') not in ['', 'unknown', 'unavailable'] else %s)"
                ".split(',') | map('trim') | reject('eq', '') | list }}") % (entity, entity, "'" + default.replace("'", "") + "'")

    script = """
script:
  medicine_reminder:
    alias: "Medicine - promemoria ripetuto"
    mode: parallel
    max: 30
    fields:
      slot:
        description: "Numero dello slot (es. 01)"
    sequence:
      - variables:
          start_day: "{{ now().strftime('%Y-%m-%d') }}"
          parts: "{{ states('input_text.med_slot_' ~ slot).split('|') }}"
          name: "{{ parts[0] }}"
          dose: "{{ parts[1] if parts | length > 1 else '' }}"
          telefoni: "__TELEFONI__"
          speakers: "__SPEAKERS__"
          persone: "__PERSONE__"
      - repeat:
          until:
            - condition: template
              value_template: >
                {{ is_state('input_boolean.med_slot_' ~ slot ~ '_presa', 'on')
                   or is_state('input_boolean.med_slot_' ~ slot ~ '_dimenticata', 'on')
                   or now().strftime('%Y-%m-%d') != start_day
                   or states('input_text.med_slot_' ~ slot).split('|')[0] != name }}
          sequence:
            - variables:
                giro: "{{ repeat.index }}"
            - repeat:
                for_each: "{{ telefoni }}"
                sequence:
                  - action: "notify.{{ repeat.item }}"
                    data:
                      title: "💊 {{ name }}"
                      message: "{{ (dose ~ ' · ') if dose else '' }}Tocca per confermare"
                      data:
                        tag: "med_{{ slot }}"
                        persistent: true
                        channel: "medicine"
                        importance: high
                        actions:
                          - action: "MED:{{ slot }}:PRESA"
                            title: "✅ Presa"
                          - action: "MED:{{ slot }}:DIMENTICATA"
                            title: "❌ Dimenticata"
            - if:
                - condition: template
                  value_template: >
                    {{ is_state('input_boolean.med_alexa_attiva', 'on')
                       and speakers | length > 0
                       and (giro == 1 or is_state('input_select.med_alexa_ripeti', 'Ogni promemoria'))
                       and (is_state('input_boolean.med_alexa_solo_casa', 'off')
                            or expand(persone) | selectattr('state', 'eq', 'home') | list | count > 0) }}
              then:
                - repeat:
                    for_each: "{{ speakers }}"
                    sequence:
                      - action: "notify.{{ repeat.item }}"
                        data:
                          message: "È ora di prendere {{ name }}{{ ', ' ~ dose if dose else '' }}."
                          data:
                            type: tts
            - delay:
                minutes: "{{ states('input_select.med_ripeti_minuti') | int(5) }}"
      - repeat:
          for_each: "{{ telefoni }}"
          sequence:
            - action: "notify.{{ repeat.item }}"
              data:
                message: clear_notification
                data:
                  tag: "med_{{ slot }}"
""".replace("__TELEFONI__", lst("input_text.med_notify_telefoni", notify_def)
            ).replace("__SPEAKERS__", lst("input_text.med_notify_speaker", speaker_def)
                      ).replace("__PERSONE__", lst("input_text.med_notify_persone", people_def))
    L += script.rstrip("\n").split("\n")
    L += ["", "  medicine_seed:",
          '    alias: "Medicine - carica elenco iniziale"',
          '    description: "Da avviare UNA volta sola: scrive elenco e impostazioni iniziali del file JSON."',
          "    sequence:"]
    for n, m in enumerate(cfg["medicines"], start=1):
        L += ["      - action: input_text.set_value",
              f"        target: {{entity_id: input_text.med_slot_{n:02d}}}",
              f"        data: {{value: {q(m['_value'])}}}"]
    for key, val in [("notify_telefoni", notify_def), ("notify_speaker", speaker_def), ("notify_persone", people_def)]:
        if val:
            L += ["      - action: input_text.set_value",
                  f"        target: {{entity_id: input_text.med_{key}}}",
                  f"        data: {{value: {q(val)}}}"]
    if not cfg["medicines"] and not (notify_def or speaker_def or people_def):
        L += ['      - delay: "00:00:01"   # niente da caricare']
    return "\n".join(L) + "\n"


def auto_promemoria(cfg):
    return """alias: "Medicine - promemoria"
description: "Ogni minuto controlla gli slot: se l'orario e il giorno coincidono avvia la notifica ripetuta."
mode: single
triggers:
  - trigger: time_pattern
    minutes: "/1"
conditions: []
actions:
  - variables:
      ora: "{{ now().strftime('%H:%M') }}"
      giorno: "{{ now().isoweekday() }}"
  - repeat:
      for_each: __SLOTS__
      sequence:
        - variables:
            parts: "{{ states('input_text.med_slot_' ~ repeat.item).split('|') }}"
        - if:
            - condition: template
              value_template: >
                {{ parts | length >= 4 and parts[0] | trim != ''
                   and parts[2] | trim == ora
                   and (giorno | string) in parts[3]
                   and is_state('input_boolean.med_slot_' ~ repeat.item ~ '_presa', 'off')
                   and is_state('input_boolean.med_slot_' ~ repeat.item ~ '_dimenticata', 'off') }}
          then:
            - action: script.turn_on
              target:
                entity_id: script.medicine_reminder
              data:
                variables:
                  slot: "{{ repeat.item }}"
""".replace("__SLOTS__", json.dumps(slot_ids(cfg)))


def auto_risposta():
    return """alias: "Medicine - risposta ai tasti della notifica"
description: "Registra Presa o Dimenticata quando tocchi un tasto della notifica."
mode: queued
triggers:
  - trigger: event
    event_type: mobile_app_notification_action
conditions:
  - condition: template
    value_template: "{{ (trigger.event.data.action | default('')).startswith('MED:') }}"
actions:
  - variables:
      parts: "{{ trigger.event.data.action.split(':') }}"
      slot: "{{ parts[1] }}"
      esito: "{{ parts[2] }}"
  - choose:
      - conditions: "{{ esito == 'PRESA' }}"
        sequence:
          - action: input_boolean.turn_on
            target:
              entity_id: "input_boolean.med_slot_{{ slot }}_presa"
          - action: input_boolean.turn_off
            target:
              entity_id: "input_boolean.med_slot_{{ slot }}_dimenticata"
      - conditions: "{{ esito == 'DIMENTICATA' }}"
        sequence:
          - action: input_boolean.turn_on
            target:
              entity_id: "input_boolean.med_slot_{{ slot }}_dimenticata"
          - action: input_boolean.turn_off
            target:
              entity_id: "input_boolean.med_slot_{{ slot }}_presa"
          - action: logbook.log
            data:
              name: Medicine
              message: "Slot {{ slot }} segnato come DIMENTICATO"
"""


def auto_reset(cfg):
    L = ['alias: "Medicine - reset giornaliero"',
         'description: "A mezzanotte azzera lo stato Presa/Dimenticata di tutte le medicine."',
         "mode: single",
         "triggers:",
         "  - trigger: time",
         '    at: "00:00:00"',
         "actions:",
         "  - action: input_boolean.turn_off",
         "    target:",
         "      entity_id:"]
    for k in slot_ids(cfg):
        L += [f"        - input_boolean.med_slot_{k}_presa",
              f"        - input_boolean.med_slot_{k}_dimenticata"]
    return "\n".join(L) + "\n"


def as_list_item(block, auto_id):
    """Trasforma una singola automazione in voce di lista per automations.yaml."""
    lines = block.rstrip("\n").split("\n")
    return "\n".join([f"- id: {auto_id}"] + ["  " + ln for ln in lines]) + "\n"


def gen_card(cfg):
    return ("type: custom:smart-medicine-card\n"
            f"name: {q(cfg['card_name'])}\n"
            f"slots: {int(cfg['slots'])}\n")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawTextHelpFormatter)
    ap.add_argument("config", help="file JSON di configurazione")
    ap.add_argument("--out", default="output", help="cartella di destinazione (default: output)")
    args = ap.parse_args()

    cfg = load(args.config)
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    (out / "medicine_package.yaml").write_text(gen_package(cfg), encoding="utf-8")
    (out / "card.yaml").write_text(gen_card(cfg), encoding="utf-8")
    autos = {"01_promemoria.yaml": auto_promemoria(cfg),
             "02_risposta_notifica.yaml": auto_risposta(),
             "03_reset_mezzanotte.yaml": auto_reset(cfg)}
    ui = out / "automazioni_da_incollare"
    ui.mkdir(exist_ok=True)
    for name, text in autos.items():
        (ui / name).write_text(text, encoding="utf-8")
    ids = ["med_promemoria", "med_risposta_notifica", "med_reset_mezzanotte"]
    (out / "medicine_automations.yaml").write_text(
        "# Alternativa: per chi modifica automations.yaml a mano (NON incollare nell'editor UI).\n"
        + "\n".join(as_list_item(t, i) for t, i in zip(autos.values(), ids)), encoding="utf-8")
    print(f"Fatto: {cfg['slots']} slot, {len(cfg['medicines'])} medicine iniziali -> {out}/")
    if "CAMBIA_ME" in cfg["notify_service"]:
        print("Attenzione: imposta \"notify_service\" nel JSON (es. notify.mobile_app_tuo_telefono).")


if __name__ == "__main__":
    main()
