# Bahnübergang – Statecharts

## 1. Anforderungen mit Akzeptanzkriterien

**Zeitauflösung:** Simulationszeit mit einem Takt von **0,1 s**. „Sofort“ bedeutet: im selben Takt (≤ 0,1 s).

| ID | Art | Anforderung | Akzeptanzkriterium (im Log beobachtbar) |
|---|---|---|---|
| **R1** | Funktion | Der Einfahrtsensor meldet einen sich nähernden Zug, und die Steuerung startet den Sperrvorgang. | ≤ 0,1 s nach `Sensor.Einfahrt_Signal`: `Steuerung` in `Stop_Signal` |
| **R2** | Funktion | Bei Zugmeldung schaltet die Auto-Ampel auf Rot. | `Autoampel.Licht_rot` ≤ 0,1 s nach `Sensor.Einfahrt_Signal` |
| **R3** | Zeit | Die Schranke beginnt 20 s nach der Zugmeldung zu schließen. | `Schranke.Schranke_schliessen` **20,0 s ± 0,1 s** nach `Sensor.Einfahrt_Signal` |
| **R4** | Sicherheit | Die Zug-Ampel wird nur grün, wenn **entweder** die Schranke unten ist und der Belegungssensor „leer“ meldet, **oder** der Lokführer nach einer Störung die Sichtprüfung bestätigt hat. | Vor jedem `Zug_Freigabe_erteilen` steht im Log (`Schranke_ist_unten` **und** `Sensor.leer_gemeldet`) oder `Lokfuehrer.Sichtpruefung_ok`. UPPAAL P1, P2. |
| **R5** | Funktion | Meldet der Ausfahrtsensor die vollständige Ausfahrt, wird die Zug-Ampel rot und die Schranke öffnet. | ≤ 0,1 s nach `Sensor.Ausfahrt_Signal`: `Zugampel.Zug_Stop_Signal` **und** `Schranke.Schranke_oeffnen` |
| **R6** | Fortschritt / Zeit | Nach der Ausfahrt wird die Auto-Ampel grün, sobald die Schranke oben ist. | `Autoampel.Licht_gruen` **8,0 s ± 0,1 s** nach `Sensor.Ausfahrt_Signal` (Normalfall, kein Folgezug). UPPAAL P4, P6. |
| **S1** | Störfall 1 | Meldet der Belegungssensor nach dem Schließen „voll“, bleibt die Zug-Ampel rot. Nach der Leer-Meldung führt der Lokführer eine Sichtprüfung durch. | Nach `Sensor.voll_gemeldet` kein `Zug_Freigabe_erteilen` bis `Lokfuehrer.Sichtpruefung_ok`. `Lokfuehrer.Sichtpruefung_anfordern` ≤ 0,1 s nach `Sensor.leer_gemeldet`. |
| **S2** | Störfall 2 | Meldet die Schranke beim Schließen eine Störung, bleibt die Zug-Ampel rot. Der Lokführer führt eine Sichtprüfung durch, danach erhält der Zug Fahrt. Die Auto-Ampel bleibt bis zur Ausfahrt rot. | `Lokfuehrer.Sichtpruefung_anfordern` ≤ 0,1 s nach `Schranke.Schranke_Stoerung`. Kein `Zug_Freigabe_erteilen` vor `Sichtpruefung_ok`. Kein `Licht_gruen` vor `Sensor.Ausfahrt_Signal`. |

### Annahmen über die Umgebung

| ID | Annahme |
|---|---|
| A1 | Alle Sensoren messen **stets richtig**, auch im Störfall. Keine Nachrichtenverluste, Latenz < 0,1 s. |
| A2 | Ohne Störung ist die Schranke nach **8 s** unten bzw. oben. Eine Störung tritt nur während des Schließens auf (< 8 s). Die Schranke bleibt dann oben. Die Reparatur liegt außerhalb des Scopes. |
| A3 | Höchstens **ein** Zug ist im Abschnitt. Ein Folgezug kann direkt nach der Ausfahrt kommen. |
| A4 | Der Zug fährt max. 100 km/h. Der Einfahrtsensor liegt 1500 m vor dem Übergang, der Zug ist also frühestens nach ≈ 54 s am Signal. Normale Freigabe nach 28 s. |
| A5 | Der Lokführer hält bei roter Zug-Ampel (EBO). Er prüft am Signal per Sicht und bestätigt nur, wenn der Übergang frei ist. |
| A6 | Verkehrsteilnehmer fahren nicht bei Rot (StVO). Ein liegengebliebenes Fahrzeug wird spätestens nach 60 s entfernt. |

**Annahmen über die Steuerung:**
- Event-getrieben, Run-to-Completion.
- Pro Takt werden zuerst die abgelaufenen Timer verarbeitet, dann die Eingaben.
---

## 2. Gesamtsystemübersicht

```mermaid
flowchart LR
    subgraph Umgebung
        Zug["Zug + Lokfuehrer"]
        Verkehr["Autos / Fussgaenger"]
    end

    subgraph Sensoren
        Einfahrt["Einfahrtsensor"]
        Ausfahrt["Ausfahrtsensor"]
        Belegung["Belegungssensor<br/>am Uebergang"]
    end

    Steuerung["Steuerung Bahnuebergang<br/>(Statechart: Steuerung, Autoampel,<br/>Zugampel, Schranke)"]

    subgraph Aktoren
        Autoampel["Auto-Ampel"]
        Schranke["Schranke"]
        Zugampel["Zug-Ampel"]
    end

    Zug --> Einfahrt -->|"Einfahrt_Signal"| Steuerung
    Zug --> Ausfahrt -->|"Ausfahrt_Signal"| Steuerung
    Verkehr --> Belegung
    Belegung <-->|"Belegung_pruefen /<br/>leer_gemeldet, voll_gemeldet"| Steuerung

    Steuerung -->|"Licht_rot / Licht_gruen"| Autoampel
    Steuerung -->|"Schranke_schliessen / Schranke_oeffnen"| Schranke
    Schranke -->|"Schranke_Stoerung"| Steuerung
    Steuerung -->|"Zug_Freigabe_erteilen / Zug_Stop_Signal"| Zugampel
    Steuerung <-->|"Sichtpruefung_anfordern /<br/>Sichtpruefung_ok"| Zug

    Autoampel -->|"haelt / faehrt"| Verkehr
    Schranke -->|"sperrt"| Verkehr
    Zugampel -->|"haelt / faehrt"| Zug
```
---
---

## 3. Gesamtdiagramm (Merge)

### 3.1 Definitionsbereich für Itemis

Das sind die Interfaces aller Teildiagramme zusammen. `Intern` ist jetzt `internal`.

```
@EventDriven

interface Sensor:
    in event Einfahrt_Signal
    in event Ausfahrt_Signal
    out event Belegung_pruefen
    in event leer_gemeldet
    in event voll_gemeldet

interface Schranke:
    out event Schranke_schliessen
    out event Schranke_oeffnen
    in event Schranke_Stoerung

interface Autoampel:
    out event Licht_rot
    out event Licht_gruen

interface Zugampel:
    out event Zug_Freigabe_erteilen
    out event Zug_Stop_Signal

interface Lokfuehrer:
    out event Sichtpruefung_anfordern
    in event Sichtpruefung_ok

internal:
    event Ampel_rot_schalten
    event Ampel_gruen_schalten
    event Zug_freigeben
    event Zug_stoppen
    event Schranke_runter
    event Schranke_hoch
    event Schranke_ist_unten
    event Schranke_ist_oben
    const Vorwarnzeit : integer = 20
    const Schliesszeit : integer = 8
    const Oeffnungszeit : integer = 8
```

### 3.2 Gesamtdiagramm

```mermaid
stateDiagram-v2
    state Bahnuebergang {
        state "Region Steuerung" as R1 {
            [*] --> Durchfahrt_Signal
            Bahnuebergang_voll --> Sichtpruefung : Sensor.leer_gemeldet
            Durchfahrt_Signal --> Stop_Signal : Sensor.Einfahrt_Signal / raise Ampel_rot_schalten
            Stop_Signal --> Warten_Schranke_unten : after Vorwarnzeit s / raise Schranke_runter
            Warten_Schranke_unten --> Freigabe_pruefen : Schranke_ist_unten
            Warten_Schranke_unten --> Sichtpruefung : Schranke.Schranke_Stoerung
            Freigabe_pruefen --> Zug_faehrt : Sensor.leer_gemeldet / raise Zug_freigeben
            Freigabe_pruefen --> Bahnuebergang_voll : Sensor.voll_gemeldet
            Sichtpruefung --> Zug_faehrt : Lokfuehrer.Sichtpruefung_ok / raise Zug_freigeben
            Zug_faehrt --> Warten_Schranke_oben : Sensor.Ausfahrt_Signal / raise Zug_stoppen #59; raise Schranke_hoch
            Warten_Schranke_oben --> Durchfahrt_Signal : Schranke_ist_oben / raise Ampel_gruen_schalten
            Warten_Schranke_oben --> Warten_Schranke_unten : Sensor.Einfahrt_Signal / raise Schranke_runter
        }
        --
        state "Region Autoampel" as R2 {
            [*] --> Ampel_gruen
            Ampel_gruen --> Ampel_rot : Ampel_rot_schalten
            Ampel_rot --> Ampel_gruen : Ampel_gruen_schalten
        }
        --
        state "Region Zugampel" as R3 {
            [*] --> Zugampel_rot
            Zugampel_rot --> Zugampel_gruen : Zug_freigeben
            Zugampel_gruen --> Zugampel_rot : Zug_stoppen
        }
        --
        state "Region Schranke" as R4 {
            [*] --> Schranke_oben
            Schranke_oben --> Schranke_schliesst : Schranke_runter
            Schranke_schliesst --> Schranke_gestoert : Schranke.Schranke_Stoerung
            Schranke_schliesst --> Schranke_unten : after Schliesszeit s / raise Schranke_ist_unten
            Schranke_unten --> Schranke_oeffnet : Schranke_hoch
            Schranke_oeffnet --> Schranke_oben : after Oeffnungszeit s / raise Schranke_ist_oben
            Schranke_oeffnet --> Schranke_schliesst : Schranke_runter
            Schranke_gestoert --> Schranke_oben : Schranke_hoch / raise Schranke.Schranke_oeffnen #59; raise Schranke_ist_oben
        }
    }
    classDef stoerung fill:#fde2e2,stroke:#d33
    class Bahnuebergang_voll, Sichtpruefung stoerung
```

---


## 4. Teildiagramme

### 4.1 Teildiagramm `Autoampel` 

**Definitionsbereich**

```
@EventDriven

interface Intern:
    in event Ampel_rot_schalten
    in event Ampel_gruen_schalten

interface Autoampel:
    out event Licht_rot
    out event Licht_gruen
```

**Diagramm**

```mermaid
stateDiagram-v2
    [*] --> Ampel_gruen
    Ampel_gruen --> Ampel_rot : Intern.Ampel_rot_schalten
    Ampel_rot --> Ampel_gruen : Intern.Ampel_gruen_schalten
```

| Zustand | entry-Aktion |
|---|---|
| `Ampel_gruen` (initial) | `entry / raise Autoampel.Licht_gruen` |
| `Ampel_rot` | `entry / raise Autoampel.Licht_rot` |

| Von | Nach | Beschriftung am Pfeil |
|---|---|---|
| ● | `Ampel_gruen` | – |
| `Ampel_gruen` | `Ampel_rot` | `Intern.Ampel_rot_schalten` |
| `Ampel_rot` | `Ampel_gruen` | `Intern.Ampel_gruen_schalten` |

**Test im Simulator:**
1. Start: `Ampel_gruen`, Ausgabe `Licht_gruen`.
2. `Intern.Ampel_rot_schalten` auslösen: Ampel wechselt nach `Ampel_rot`, Ausgabe `Licht_rot`.
3. `Intern.Ampel_gruen_schalten` auslösen: zurück nach `Ampel_gruen`.

---

### 4.2 Teildiagramm `Zugampel`

**Definitionsbereich**

```
@EventDriven

interface Intern:
    in event Zug_freigeben
    in event Zug_stoppen

interface Zugampel:
    out event Zug_Freigabe_erteilen
    out event Zug_Stop_Signal
```

**Diagramm**

```mermaid
stateDiagram-v2
    [*] --> Zugampel_rot
    Zugampel_rot --> Zugampel_gruen : Intern.Zug_freigeben
    Zugampel_gruen --> Zugampel_rot : Intern.Zug_stoppen
```

| Zustand | entry-Aktion |
|---|---|
| `Zugampel_rot` (initial) | `entry / raise Zugampel.Zug_Stop_Signal` |
| `Zugampel_gruen` | `entry / raise Zugampel.Zug_Freigabe_erteilen` |

| Von | Nach | Beschriftung am Pfeil |
|---|---|---|
| ● | `Zugampel_rot` | – |
| `Zugampel_rot` | `Zugampel_gruen` | `Intern.Zug_freigeben` |
| `Zugampel_gruen` | `Zugampel_rot` | `Intern.Zug_stoppen` |

**Test im Simulator:**
1. Start: `Zugampel_rot`.
2. `Intern.Zug_freigeben` auslösen: `Zugampel_gruen`.
3. `Intern.Zug_stoppen` auslösen: `Zugampel_rot`.

---

### 4.3 Teildiagramm `Schranke` (Datei `Schranke.ysc`) 

**Definitionsbereich**

```
@EventDriven

interface Intern:
    in event Schranke_runter
    in event Schranke_hoch
    out event Schranke_ist_unten
    out event Schranke_ist_oben

interface Schranke:
    out event Schranke_schliessen
    out event Schranke_oeffnen
    in event Schranke_Stoerung

internal:
    const Schliesszeit : integer = 8
    const Oeffnungszeit : integer = 8
```

**Diagramm**

```mermaid
stateDiagram-v2
    [*] --> Schranke_oben
    Schranke_oben --> Schranke_schliesst : Intern.Schranke_runter
    Schranke_schliesst --> Schranke_gestoert : Schranke.Schranke_Stoerung
    Schranke_schliesst --> Schranke_unten : after Schliesszeit s / raise Intern.Schranke_ist_unten
    Schranke_unten --> Schranke_oeffnet : Intern.Schranke_hoch
    Schranke_oeffnet --> Schranke_oben : after Oeffnungszeit s / raise Intern.Schranke_ist_oben
    Schranke_oeffnet --> Schranke_schliesst : Intern.Schranke_runter
    Schranke_gestoert --> Schranke_oben : Intern.Schranke_hoch / raise Schranke.Schranke_oeffnen #59; raise Intern.Schranke_ist_oben
```

| Zustand | Bedeutung | entry-Aktion |
|---|---|---|
| `Schranke_oben` (initial) | offen | – |
| `Schranke_schliesst` | fährt runter (8 s) | `entry / raise Schranke.Schranke_schliessen` |
| `Schranke_unten` | geschlossen | – |
| `Schranke_oeffnet` | fährt hoch (8 s) | `entry / raise Schranke.Schranke_oeffnen` |
| `Schranke_gestoert` | Störung beim Schließen, Schranke steht oben (A2) | – |

| Von | Nach | Beschriftung am Pfeil | Prio |
|---|---|---|---|
| ● | `Schranke_oben` | – | |
| `Schranke_oben` | `Schranke_schliesst` | `Intern.Schranke_runter` | |
| `Schranke_schliesst` | `Schranke_gestoert` | `Schranke.Schranke_Stoerung` | 1 |
| `Schranke_schliesst` | `Schranke_unten` | `after Schliesszeit s / raise Intern.Schranke_ist_unten` | 2 |
| `Schranke_unten` | `Schranke_oeffnet` | `Intern.Schranke_hoch` | |
| `Schranke_oeffnet` | `Schranke_schliesst` | `Intern.Schranke_runter` | 1 |
| `Schranke_oeffnet` | `Schranke_oben` | `after Oeffnungszeit s / raise Intern.Schranke_ist_oben` | 2 |
| `Schranke_gestoert` | `Schranke_oben` | `Intern.Schranke_hoch / raise Schranke.Schranke_oeffnen; raise Intern.Schranke_ist_oben` | |

**Erklärung:**
- `Schranke_oeffnet → Schranke_schliesst` ist der Folgezug: Die Schranke fährt sofort wieder runter.
- Aus `Schranke_gestoert` geht es direkt nach `Schranke_oben`, weil die Schranke bei der Störung oben geblieben ist (A2).

**Test im Simulator:**
1. `Intern.Schranke_runter` auslösen: `Schranke_schliesst`, Ausgabe `Schranke_schliessen`.
2. 8 s warten: `Schranke_unten`, Ausgabe `Schranke_ist_unten`.
3. `Intern.Schranke_hoch` auslösen: `Schranke_oeffnet`.
4. 8 s warten: `Schranke_oben`.
5. Störfall: `Schranke_runter` auslösen und innerhalb von 8 s `Schranke.Schranke_Stoerung` auslösen. Ergebnis: `Schranke_gestoert`.

---

### 4.4 Teildiagramm `Steuerung` (Datei `Steuerung.ysc`) 

**Definitionsbereich**

```
@EventDriven

interface Sensor:
    in event Einfahrt_Signal
    in event Ausfahrt_Signal
    out event Belegung_pruefen
    in event leer_gemeldet
    in event voll_gemeldet

interface Schranke:
    in event Schranke_Stoerung

interface Lokfuehrer:
    out event Sichtpruefung_anfordern
    in event Sichtpruefung_ok

interface Intern:
    out event Ampel_rot_schalten
    out event Ampel_gruen_schalten
    out event Zug_freigeben
    out event Zug_stoppen
    out event Schranke_runter
    out event Schranke_hoch
    in event Schranke_ist_unten
    in event Schranke_ist_oben

internal:
    const Vorwarnzeit : integer = 20
```

**Diagramm**

```mermaid
stateDiagram-v2
    [*] --> Durchfahrt_Signal
    state Stoerung {
        Bahnuebergang_voll --> Sichtpruefung : Sensor.leer_gemeldet
    }
    Durchfahrt_Signal --> Stop_Signal : Sensor.Einfahrt_Signal / raise Intern.Ampel_rot_schalten
    Stop_Signal --> Warten_Schranke_unten : after Vorwarnzeit s / raise Intern.Schranke_runter
    Warten_Schranke_unten --> Freigabe_pruefen : Intern.Schranke_ist_unten
    Warten_Schranke_unten --> Sichtpruefung : Schranke.Schranke_Stoerung
    Freigabe_pruefen --> Zug_faehrt : Sensor.leer_gemeldet / raise Intern.Zug_freigeben
    Freigabe_pruefen --> Bahnuebergang_voll : Sensor.voll_gemeldet


    Sichtpruefung --> Zug_faehrt : Lokfuehrer.Sichtpruefung_ok / raise Intern.Zug_freigeben
    Zug_faehrt --> Warten_Schranke_oben : Sensor.Ausfahrt_Signal / raise Intern.Zug_stoppen #59; raise Intern.Schranke_hoch
    Warten_Schranke_oben --> Durchfahrt_Signal : Intern.Schranke_ist_oben / raise Intern.Ampel_gruen_schalten
    Warten_Schranke_oben --> Warten_Schranke_unten : Sensor.Einfahrt_Signal / raise Intern.Schranke_runter
```


