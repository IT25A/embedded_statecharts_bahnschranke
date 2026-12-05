# UPPAAL-Verifikationsmodell Bahnübergang (zu Statecharts v3)

Dieses Verzeichnis enthält das Verifikationsmodell zu [statecharts_v3_einfach.md](../statecharts_v3_einfach.md). Es deckt Assignment Kap. 2.4, 2.5 und 3 ab.

| Datei | Inhalt |
|---|---|
| [bahnuebergang.xml](./bahnuebergang.xml) | korrektes Modell, in der UPPAAL-GUI zu öffnen; enthält alle Abfragen mit Kommentar |
| [bahnuebergang_fehlerhaft.xml](./bahnuebergang_fehlerhaft.xml) | fehlerhafte Variante für das Pflicht-Gegenbeispiel: ein Guard ist entfernt |
| [bahnuebergang.q](./bahnuebergang.q) | dieselben Abfragen als Datei für das Kommandozeilenwerkzeug `verifyta` |

---

## 1. Öffnen und Prüfen

**Lizenz:** UPPAAL 5 braucht für den Verifier eine Lizenz. Für Studierende gibt es sie kostenlos auf <https://uppaal.org> (Registrierung mit Uni-Mail). Ohne Lizenz meldet `verifyta`: „License does not cover verifier“.

**Prüfen in der GUI:**
1. UPPAAL starten → **File → Open System** → `bahnuebergang.xml`.
2. Tab **Editor**: Templates links im Baum ansehen.
3. Tab **Simulator**: Abläufe Schritt für Schritt durchklicken, z. B. Normalablauf und Störfall.
4. Tab **Verifier**: Alle Abfragen sind schon eingetragen. Auf **Check** klicken.
   - Grün heißt erfüllt, rot heißt verletzt.
   - Für ein Gegenbeispiel vorher **Options → Diagnostic Trace → Shortest** einstellen. Der Trace erscheint dann im Simulator.

**Prüfen auf der Kommandozeile (macOS):**

```bash
VERIFYTA=/Applications/UPPAAL-5.0.0.app/Contents/Resources/uppaal/bin/verifyta
$VERIFYTA -t 1 bahnuebergang.xml bahnuebergang.q
$VERIFYTA -t 1 bahnuebergang_fehlerhaft.xml bahnuebergang.q
```

Der Pfad hängt davon ab, wohin ihr die App entpackt habt. `-t 1` erzeugt bei verletzten Eigenschaften den kürzesten Trace.

> **Wichtig für die Abgabe:** Das Assignment verlangt Werkzeugversion und Prüfergebnis aus UPPAAL selbst. Die Ergebnisse in Abschnitt 5 stammen aus einer **Vorprüfung mit einem eigenen Zustandsraum-Prüfer**, denn auf dem Rechner, auf dem das Modell entstand, war keine UPPAAL-Lizenz vorhanden. Tragt die echten UPPAAL-Ergebnisse in die letzte Spalte ein.

---

## 2. Aufbau des Modells

Zeiteinheit: **1 = 1 Sekunde.**

```
system Steuerung, Autoampel, Zugampel, Schranke, Zug, Verkehr, Beob_Schranke, Beob_Ampel;
```

| Template | Art | entspricht in itemis |
|---|---|---|
| `Steuerung` | Steuerung | Region `Steuerung` (Teildiagramm 4.4) |
| `Autoampel` | Steuerung | Region `Autoampel` (4.1) |
| `Zugampel` | Steuerung | Region `Zugampel` (4.2) |
| `Schranke` | Steuerung + Störungsquelle | Region `Schranke` (4.3). Die Störung tritt nichtdeterministisch auf. |
| `Zug` | Umgebung | Zug + Lokführer (A3–A5) |
| `Verkehr` | Umgebung | Verkehrsteilnehmer + Belegungssensor (A1, A6) |
| `Beob_Schranke` | Beobachter | misst Einfahrt → Schließbefehl (R3) |
| `Beob_Ampel` | Beobachter | misst Ausfahrt → Auto-Ampel grün (R6) |

### Globale Deklarationen (Auszug)

| Name | Typ | Bedeutung |
|---|---|---|
| `VORWARNZEIT = 20`, `SCHLIESSZEIT = 8`, `OEFFNUNGSZEIT = 8` | const | identisch mit den Konstanten in itemis |
| `T_ANNAEHERUNG = 54`, `T_DURCHFAHRT = 10` | const | Zug: Einfahrtsensor → Signal, Signal → Ausfahrtsensor (A4) |
| `T_SICHT_MIN = 2`, `T_SICHT_MAX = 6` | const | Dauer der Sichtprüfung des Lokführers (A5) |
| `T_RAEUMEN_MIN = 1`, `T_RAEUMEN_MAX = 60` | const | Verweildauer eines Verkehrsteilnehmers auf dem Übergang (A6) |
| `Einfahrt_Signal`, `Ausfahrt_Signal`, `leer_gemeldet`, `Schranke_Stoerung`, `Sichtpruefung_ok` | broadcast chan | externe in events |
| `Ampel_rot_schalten`, `Ampel_gruen_schalten`, `Zug_freigeben`, `Zug_stoppen`, `Schranke_runter`, `Schranke_hoch`, `Schranke_ist_unten`, `Schranke_ist_oben` | broadcast chan | interne Events zwischen den Regionen |
| `lokf_handelt` | urgent broadcast chan | Hilfskanal: Sobald der Lokführer handeln kann, tut er es ohne Verzögerung |
| `belegt` | bool | Ist der Übergang belegt? Der Belegungssensor misst immer richtig (A1). |
| `auto_gruen`, `zug_gruen` | bool | Zustand der Ampeln für die Umgebung (Verkehr fährt nur bei Grün, Zug nur bei Grün) |
| `sp_angefordert` | bool | entspricht dem out event `Lokfuehrer.Sichtpruefung_anfordern` |
| `sicht_ok` | bool | Die aktuelle Fahrt wurde per Sichtprüfung erteilt |

### Template `Steuerung` (Uhr `c`)

| Location | Typ | Invariante | entspricht itemis |
|---|---|---|---|
| `Durchfahrt_Signal` | initial | – | `Durchfahrt_Signal` |
| `C_Einfahrt` | committed | – | RTC-Zwischenschritt (Event empfangen → Befehl senden) |
| `Stop_Signal` | normal | `c <= VORWARNZEIT` | `Stop_Signal` |
| `Warten_Schranke_unten` | normal | – | `Warten_Schranke_unten` |
| `Freigabe_pruefen` | committed | – | `Freigabe_pruefen`; die Antwort des Belegungssensors wird direkt über `belegt` gelesen |
| `Bahnuebergang_voll` | normal | – | `Stoerung.Bahnuebergang_voll` |
| `Sichtpruefung` | normal | – | `Stoerung.Sichtpruefung` |
| `C_Sicht` | committed | – | RTC-Zwischenschritt |
| `Zug_faehrt` | normal | – | `Zug_faehrt` |
| `C_Ausfahrt`, `C_Ausfahrt2` | committed | – | RTC: `raise Zug_stoppen; raise Schranke_hoch` |
| `Warten_Schranke_oben` | normal | – | `Warten_Schranke_oben` |
| `C_Oben` | committed | – | RTC-Zwischenschritt |
| `C_Folgezug` | committed | – | RTC-Zwischenschritt (Folgezug) |

| Kante | Guard | Sync | Update |
|---|---|---|---|
| `Durchfahrt_Signal → C_Einfahrt` | | `Einfahrt_Signal?` | |
| `C_Einfahrt → Stop_Signal` | | `Ampel_rot_schalten!` | `c = 0` |
| `Stop_Signal → Warten_Schranke_unten` | `c >= VORWARNZEIT` | `Schranke_runter!` | |
| `Warten_Schranke_unten → Freigabe_pruefen` | | `Schranke_ist_unten?` | |
| `Warten_Schranke_unten → Sichtpruefung` | | `Schranke_Stoerung?` | `sp_angefordert = true` |
| `Freigabe_pruefen → Zug_faehrt` | **`!belegt`** | `Zug_freigeben!` | |
| `Freigabe_pruefen → Bahnuebergang_voll` | `belegt` | | |
| `Bahnuebergang_voll → Sichtpruefung` | | `leer_gemeldet?` | `sp_angefordert = true` |
| `Sichtpruefung → C_Sicht` | | `Sichtpruefung_ok?` | `sicht_ok = true, sp_angefordert = false` |
| `C_Sicht → Zug_faehrt` | | `Zug_freigeben!` | |
| `Zug_faehrt → C_Ausfahrt` | | `Ausfahrt_Signal?` | |
| `C_Ausfahrt → C_Ausfahrt2` | | `Zug_stoppen!` | `sicht_ok = false` |
| `C_Ausfahrt2 → Warten_Schranke_oben` | | `Schranke_hoch!` | |
| `Warten_Schranke_oben → C_Oben` | | `Schranke_ist_oben?` | |
| `C_Oben → Durchfahrt_Signal` | | `Ampel_gruen_schalten!` | |
| `Warten_Schranke_oben → C_Folgezug` | | `Einfahrt_Signal?` | |
| `C_Folgezug → Warten_Schranke_unten` | | `Schranke_runter!` | |

### Templates `Autoampel`, `Zugampel`

| Template | Kanten |
|---|---|
| `Autoampel` | `Ampel_gruen → Ampel_rot`: `Ampel_rot_schalten?`, `auto_gruen = false`. Rückweg: `Ampel_gruen_schalten?`, `auto_gruen = true` |
| `Zugampel` | `Zugampel_rot → Zugampel_gruen`: `Zug_freigeben?`, `zug_gruen = true`. Rückweg: `Zug_stoppen?`, `zug_gruen = false` |

### Template `Schranke` (Uhr `y`)

| Kante | Guard | Sync | Update |
|---|---|---|---|
| `Schranke_oben → Schranke_schliesst` | | `Schranke_runter?` | `y = 0` |
| `Schranke_schliesst → Schranke_unten` | `y >= SCHLIESSZEIT` | `Schranke_ist_unten!` | |
| `Schranke_schliesst → Schranke_gestoert` | `y < SCHLIESSZEIT` | `Schranke_Stoerung!` | |
| `Schranke_unten → Schranke_oeffnet` | | `Schranke_hoch?` | `y = 0` |
| `Schranke_oeffnet → Schranke_oben` | `y >= OEFFNUNGSZEIT` | `Schranke_ist_oben!` | |
| `Schranke_oeffnet → Schranke_schliesst` | | `Schranke_runter?` | `y = 0` |
| `Schranke_gestoert → C_Gestoert` (committed) | | `Schranke_hoch?` | |
| `C_Gestoert → Schranke_oben` | | `Schranke_ist_oben!` | |

Invarianten: `Schranke_schliesst: y <= SCHLIESSZEIT`, `Schranke_oeffnet: y <= OEFFNUNGSZEIT`.

### Template `Zug` inkl. Lokführer (Uhr `x`)

| Kante | Guard | Sync | Update |
|---|---|---|---|
| `Fern → Annaeherung` | | `Einfahrt_Signal!` | `x = 0` |
| `Annaeherung → Im_Bahnuebergang` | `x >= T_ANNAEHERUNG && zug_gruen` | | `x = 0` |
| `Annaeherung → Halt_vor_Signal` | `x >= T_ANNAEHERUNG && !zug_gruen` | | |
| `Halt_vor_Signal → Lokf_prueft` | `sp_angefordert && !belegt` | `lokf_handelt!` (urgent) | `x = 0` |
| `Lokf_prueft → Halt_vor_Signal` | `x >= T_SICHT_MIN` | `Sichtpruefung_ok!` | |
| `Halt_vor_Signal → Im_Bahnuebergang` | `zug_gruen` | `lokf_handelt!` (urgent) | `x = 0` |
| `Im_Bahnuebergang → Fern` | `x >= T_DURCHFAHRT` | `Ausfahrt_Signal!` | |

Invarianten: `Annaeherung: x <= T_ANNAEHERUNG`, `Im_Bahnuebergang: x <= T_DURCHFAHRT`, `Lokf_prueft: x <= T_SICHT_MAX`.

`Fern` hat keine Invariante: Ein Zug kann jederzeit kommen, auch direkt nach der Ausfahrt (Folgezug).

### Template `Verkehr` inkl. Belegungssensor (Uhr `z`)

| Kante | Guard | Sync | Update |
|---|---|---|---|
| `Frei → Belegt` | `auto_gruen` | | `belegt = true, z = 0` |
| `Belegt → Frei` | `z >= T_RAEUMEN_MIN` | `leer_gemeldet!` | `belegt = false` |

Invariante: `Belegt: z <= T_RAEUMEN_MAX`. Ein Verkehrsteilnehmer fährt nur bei Grün auf den Übergang (StVO) und kann dort bis zu 60 s liegen bleiben (S1).

### Beobachter

| Template | Kanten |
|---|---|
| `Beob_Schranke` (Uhr `b`) | `Idle → Messen`: `Einfahrt_Signal?`, `b = 0`. `Messen → Idle`: `Schranke_runter?` |
| `Beob_Ampel` (Uhr `a`) | `Idle → Messen`: `Ausfahrt_Signal?`, `a = 0`. `Messen → Idle`: `Ampel_gruen_schalten?` oder `Einfahrt_Signal?` (Abbruch beim Folgezug) |

---

## 3. Abbildung itemis ↔ UPPAAL (Assignment Kap. 2.5)

| itemis CREATE | UPPAAL | Begründung |
|---|---|---|
| Region | Template | UPPAAL kennt keine orthogonalen Regionen, aber Parallelkomposition |
| Zustand | Location mit gleichem Namen | direkte Zuordnung |
| zusammengesetzter Zustand `Stoerung` | aufgelöst: `Bahnuebergang_voll`, `Sichtpruefung` als normale Locations | UPPAAL kennt keine Hierarchie |
| in event (Sensor, Schranke, Lokführer) | `broadcast chan`, gesendet von einem Umgebungs-Template | Broadcast ist nicht blockierend; wer nicht bereit ist, verpasst das Event, wie ein unbehandeltes Event in itemis |
| `raise` eines internen Events | `X!` | Sender |
| Trigger eines internen Events | `X?` | Empfänger |
| eine itemis-Kante mit Trigger **und** `raise` | zwei Kanten mit einer **committed** Location dazwischen | In UPPAAL ist pro Kante nur eine Synchronisation erlaubt. Committed bedeutet: keine Zeit vergeht und niemand sonst schaltet dazwischen, das entspricht dem Run-to-Completion-Schritt |
| `after 20s` | Uhr `c`: Reset beim Betreten, Invariante `c <= 20`, Guard `c >= 20` | genau 20 s |
| entry-Aktionen der Lampen (`raise Autoampel.Licht_rot`) | Variablen `auto_gruen`, `zug_gruen` | Lampen haben kein eigenes Verhalten |
| out event `Sensor.Belegung_pruefen` + Antwort `leer_gemeldet`/`voll_gemeldet` | Guard auf `belegt` in der committed Location `Freigabe_pruefen` | Der Sensor misst immer richtig und antwortet sofort (A1) |
| out event `Lokfuehrer.Sichtpruefung_anfordern` | Variable `sp_angefordert` | Der Lokführer liest die Anforderung |

**Abstraktionen, die die Aussagekraft einschränken:**
- Zeitauflösung 1 s mit ganzzahligen Konstanten. Der Grenzfall T4 (7,9 / 8,0 / 8,1 s) wird deshalb **nur in der Simulation** geprüft; UPPAAL zeigt, dass Folgezüge zu **jedem** Zeitpunkt sicher behandelt werden (E6, P1–P3).
- Nur **ein** Verkehrsteilnehmer wird modelliert; mehrere würden das Verhalten nicht ändern, weil nur „belegt / frei“ zählt.
- Die Schranke modelliert Steuerungslogik und Störung zusammen. Eine Störung tritt nur während des Schließens auf (A2).
- Die Verifikation gilt für das **Modell**, nicht automatisch für den generierten Code. Die Übereinstimmung wird über die gleichen Zustands- und Eventnamen begründet und in der ROS-Simulation geprüft.

---

## 4. Umgebungsannahmen im Modell

| Annahme | Umsetzung im Modell |
|---|---|
| A1 Sensoren messen richtig | `belegt` ist exakt der Umgebungszustand; `leer_gemeldet!` wird beim Verlassen immer gesendet |
| A2 Schranke 8 s, Störung nur beim Schließen | Invarianten in `Schranke`; Störung nur auf der Kante mit `y < SCHLIESSZEIT` |
| A3 ein Zug, Folgezug möglich | ein `Zug`-Template; `Fern` ohne Invariante |
| A4 Zug nach 54 s am Signal | `Annaeherung: x <= 54`, Guard `x >= 54` |
| A5 Lokführer hält bei Rot, prüft und bestätigt nur bei freiem Übergang | Guard `!zug_gruen` → `Halt_vor_Signal`; Guard `sp_angefordert && !belegt`; urgent-Kanal `lokf_handelt`, damit er nicht beliebig lange wartet |
| A6 Verkehr nur bei Grün, max. 60 s auf dem Übergang | Guard `auto_gruen`; Invariante `z <= 60` |

Für die **Fortschrittseigenschaft P4** sind A5 und A6 nötig. Ohne die Invariante `z <= 60` könnte ein liegengebliebenes Fahrzeug den Zug für immer blockieren. Ohne den urgent-Kanal könnte der Lokführer die Sichtprüfung beliebig hinauszögern.

---

## 5. Eigenschaften und Ergebnisse (Assignment Kap. 3)

Modellversion: `bahnuebergang.xml` (v3). Werkzeug: UPPAAL 5.0.0 (rev. 714BA9DB36F49691).

| ID | Art | Anf. | Aussage | Abfrage | Annahmen | Vorprüfung | UPPAAL-Ergebnis (eintragen) |
|---|---|---|---|---|---|---|---|
| P1 | Sicherheit | R4, S1 | Der Zug ist nie im Übergang, während dieser belegt ist. | `A[] not (Zug.Im_Bahnuebergang && belegt)` | A1, A5, A6 | erfüllt | |
| P2 | Sicherheit | R4, S2 | Die Zug-Ampel ist nur grün, wenn die Schranke unten ist oder die Sichtprüfung bestätigt wurde. | `A[] (Zugampel.Zugampel_gruen imply (Schranke.Schranke_unten \|\| sicht_ok))` | – | erfüllt | |
| P3 | Sicherheit | R2, R4 | Auto-Ampel und Zug-Ampel sind nie gleichzeitig grün. | `A[] not (Autoampel.Ampel_gruen && Zugampel.Zugampel_gruen)` | – | erfüllt | |
| P4 | Fortschritt | R4, R5, S1, S2 | Jeder angemeldete Zug fährt schließlich durch, auch nach einer Störung. | `Zug.Annaeherung --> Zug.Im_Bahnuebergang` | A5, A6 | erfüllt | |
| P4b | Fortschritt | R5 | Jeder Zug verlässt den Abschnitt wieder. | `Zug.Im_Bahnuebergang --> Zug.Fern` | A4 | erfüllt | |
| P5 | Zeit | R3 | Höchstens 20 s nach der Einfahrt wird der Schließbefehl gegeben. Auslöser: `Einfahrt_Signal`, Ziel: `Schranke_runter`, Einheit: s. | `A[] (Beob_Schranke.Messen imply Beob_Schranke.b <= VORWARNZEIT)` | – | erfüllt | |
| P6 | Zeit | R6 | Höchstens 8 s nach der Ausfahrt ist die Auto-Ampel grün (ohne Folgezug). | `A[] (Beob_Ampel.Messen imply Beob_Ampel.a <= OEFFNUNGSZEIT)` | A2 | erfüllt | |
| P7 | Deadlock | – | Das Gesamtsystem inkl. Umgebung hat keinen Deadlock. Es gibt keine beabsichtigten Endzustände. | `A[] not deadlock` | – | erfüllt | |
| Z1 | Sicherheit (Zusatz) | S1, S2 | Der Zug hält nur im Störfall vor dem Signal. Im Normalfall ist die Fahrt rechtzeitig erteilt. | `A[] (Zug.Halt_vor_Signal imply (Steuerung.Bahnuebergang_voll \|\| Steuerung.Sichtpruefung \|\| sicht_ok))` | A4 | erfüllt | |

### Plausibilität (Erreichbarkeit der Auslöser)

| ID | Aussage | Abfrage | Vorprüfung | UPPAAL |
|---|---|---|---|---|
| E1 | Der Normalablauf (Fahrt ohne Störung) ist erreichbar. | `E<> Zug.Im_Bahnuebergang && !sicht_ok` | erfüllt | |
| E2 | Störfall S1 (Übergang belegt) ist erreichbar. | `E<> Steuerung.Bahnuebergang_voll` | erfüllt | |
| E3 | Störfall S2 (Schranke gestört) ist erreichbar. | `E<> Schranke.Schranke_gestoert && Steuerung.Sichtpruefung` | erfüllt | |
| E4 | Eine Fahrt nach Sichtprüfung ist erreichbar. | `E<> Zug.Im_Bahnuebergang && sicht_ok` | erfüllt | |
| E5 | Ein Halt vor dem Signal ist erreichbar. | `E<> Zug.Halt_vor_Signal` | erfüllt | |
| E6 | Ein Folgezug während des Öffnens ist erreichbar. | `E<> Steuerung.C_Folgezug` | erfüllt | |

Ohne E2/E3 wären P1, P2 und P4 wenig aussagekräftig: Eine Fehlerreaktion zu prüfen bringt nichts, wenn der Fehler im Modell nie auftreten kann (Assignment Kap. 3).

---

## 6. Gegenbeispiel mit Korrektur (Pflicht)

**Fehlerhafte Variante:** In [bahnuebergang_fehlerhaft.xml](./bahnuebergang_fehlerhaft.xml) fehlt an der Kante `Steuerung.Freigabe_pruefen → Zug_faehrt` der Guard `!belegt`. Die Steuerung gibt den Zug also frei, ohne die Antwort des Belegungssensors zu beachten (entfernte Schutzbedingung).

**Ergebnis:** P1 ist **verletzt**. Alle anderen Eigenschaften bleiben erfüllt.

**Kürzester Gegenbeispiel-Trace (Vorprüfung):**

| t [s] | Ereignis | Zustand danach |
|---|---|---|
| 0 | Ein Verkehrsteilnehmer fährt bei Grün auf den Übergang | `Verkehr.Belegt`, `belegt = true` |
| 0 | `Einfahrt_Signal` | `Steuerung.Stop_Signal`, `Autoampel.Ampel_rot` |
| 20 | `Schranke_runter` | `Steuerung.Warten_Schranke_unten`, `Schranke.Schranke_schliesst` |
| 28 | `Schranke_ist_unten` | `Steuerung.Freigabe_pruefen` |
| 28 | **`Zug_freigeben`, obwohl `belegt = true`** | `Steuerung.Zug_faehrt`, `Zugampel.Zugampel_gruen` |
| 54 | Zug fährt ein | `Zug.Im_Bahnuebergang` **und** `belegt = true` → **P1 verletzt** |

**Ursache:** Ohne den Guard wird die Belegung beim Freigeben ignoriert. Das betrifft genau den Störfall S1: Ein Fahrzeug fährt noch bei Grün auf den Übergang und bleibt dort stehen.

**Korrektur:** Den Guard `!belegt` wieder einsetzen. Zusätzlich führt die Kante `belegt` → `Bahnuebergang_voll` in den Störfall. Das ist das Modell `bahnuebergang.xml`.

**Erneute Prüfung:** P1 ist im korrigierten Modell **erfüllt**.

> Für die Doku: Speichert den Trace aus der UPPAAL-GUI (Simulator → **File → Save Trace**) und fügt einen Screenshot des Message Sequence Charts ein.

---

## 7. Modelländerung durch die ganze Kette (Assignment Kap. 5)

Vorschlag: `VORWARNZEIT` von 20 auf 15 s ändern.

| Schritt | Erwartung | Vorprüfung |
|---|---|---|
| 1. In itemis `Vorwarnzeit = 15`, in UPPAAL `VORWARNZEIT = 15` | – | – |
| 2. P5 erneut prüfen | erfüllt mit der neuen Grenze 15 s | erfüllt |
| 3. P1–P4, P7 erneut prüfen | unverändert erfüllt | erfüllt |
| 4. Code neu generieren, Szenario T1 wiederholen | `Schranke_schliessen` bei 15,0 s statt 20,0 s; Zug-Freigabe bei 23,0 s statt 28,0 s; Auto-Ampel 5 s früher wieder grün | in der Simulation zu prüfen |

---

## 8. Was ihr noch tun müsst

1. Eine UPPAAL-Lizenz besorgen und beide Modelle prüfen.
2. Die Ergebnisse in die Tabellen von Abschnitt 5 eintragen; Werkzeug- und Modellversion angeben.
3. Den Trace des Gegenbeispiels aus der GUI sichern (Abschnitt 6).
4. In der GUI das Layout bei Bedarf etwas nachziehen. Die Positionen sind automatisch gesetzt, manche Beschriftungen können sich überlappen.
5. Abschnitt 3 als „Abbildung zwischen Ausführungs- und Verifikationsmodell“ in eure Doku übernehmen.
