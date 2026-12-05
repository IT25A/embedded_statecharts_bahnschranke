# Bahnübergang – Statecharts v3 (vereinfacht, Teildiagramme + Gesamtdiagramm)

> Die Steuerung läuft **vollständig automatisch**. Das Vorgehen entspricht den Folien und dem Prof-Beispiel (Reinigungsroboter mit orthogonalen Regionen):
> 1. **Vier Teildiagramme** werden einzeln in itemis modelliert und getestet: `Steuerung`, `Autoampel`, `Zugampel`, `Schranke`.
> 2. Daraus entsteht ein **Gesamtdiagramm (Merge)**: ein Statechart `Bahnuebergang` mit vier parallelen Regionen (Und-Zustand).
>
> Bewusst **nicht** enthalten: Belegungs-Region, Endlagenschalter, Störungsanzeige, Gelbphase. Die Sichtprüfung macht der **Lokführer**, und zwar **nur im Störfall**.

---

## 0. Abgleich mit Assignment und Folien

| Punkt | Quelle | Umsetzung in v3 |
|---|---|---|
| Systemübersicht mit Steuerung, Umgebung, Sensoren, Aktoren, Schnittstellen | Assignment 2.1 | Abschnitt 2: einfache Übersicht + Schnittstellentabelle |
| Ausführbare Statecharts mit Initialzuständen, Events, Aktionen, Zeitbedingungen | Assignment 2.2 | Abschnitte 4–5 |
| Hierarchie **oder** Nebenläufigkeit, wenn sinnvoll | Assignment 2.2, Folien: Oder-/Und-Zustand | **Beides:** 4 parallele Regionen (Und-Zustand) + zusammengesetzter Zustand `Stoerung` (Hierarchie) |
| Kommunikation zwischen parallelen Teilen | Folien: Broadcast | interne Events, **nur kurze Befehle** (`Ampel_rot_schalten`, `Schranke_runter`, …) und zwei Rückmeldungen der Schranke |
| ≥ 2 interagierende Komponenten | Assignment, Rahmen | ✅ Steuerung ↔ Schranke (Befehl + Rückmeldung), Steuerung → Ampeln, Steuerung ↔ Lokführer |
| ≥ 1 Zeitbedingung | Assignment, Rahmen | ✅ 20 s Vorwarnzeit, 8 s Schließen, 8 s Öffnen |
| Normalablauf + ≥ 2 Stör-/Grenzfälle | Assignment 1.3, 5 | ✅ S1 Übergang belegt, S2 Schranke gestört, T4 Folgezug an der Zeitgrenze |
| `@EventDriven`, Interfaces mit Punkt-Notation, in event nur Trigger, out event nur mit `raise`, jede Transition mit Trigger, Entry-Transition nur mit Effekten | LösungStateChart.pdf | ✅ in allen Teil- und Gesamtdiagrammen |
| Guards | Assignment 2.2 („gebt … Guards … an“) | Das Modell braucht **keine** Guards, weil jede Entscheidung über ein eigenes Event kommt. Schreibt in der Doku einen Satz dazu. |

---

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

**Systemgrenze:**
- Die **Steuerung** ist das Statechart, also der generierte Code.
- Zug, Lokführer, Verkehr, Sensoren und die Hardware von Ampeln und Schranke gehören zur **Umgebung**. In der Simulation ist sie handgeschrieben.
- **Nicht betrachtet** werden: Stellwerk, mehrere Gleise, Bremskurven, die Reparatur der Schranke und Sensorfehler (A1).

### Schnittstellen nach außen

| Event | Richtung | Von → Nach | Bedeutung |
|---|---|---|---|
| `Sensor.Einfahrt_Signal` | in | Einfahrtsensor → Steuerung | Zug nähert sich (R1) |
| `Sensor.Ausfahrt_Signal` | in | Ausfahrtsensor → Steuerung | Zug hat den Übergang vollständig verlassen (R5) |
| `Sensor.Belegung_pruefen` | out | Steuerung → Belegungssensor | Anfrage: Ist der Übergang leer? |
| `Sensor.leer_gemeldet` / `voll_gemeldet` | in | Belegungssensor → Steuerung | Antwort; `leer_gemeldet` kommt auch, sobald ein belegter Übergang frei wird |
| `Schranke.Schranke_schliessen` / `Schranke_oeffnen` | out | Steuerung → Schrankenmotor | Befehl |
| `Schranke.Schranke_Stoerung` | in | Schranke → Steuerung | Schranke kann nicht schließen (S2) |
| `Autoampel.Licht_rot` / `Licht_gruen` | out | Steuerung → Auto-Ampel | Lampe schalten |
| `Zugampel.Zug_Freigabe_erteilen` / `Zug_Stop_Signal` | out | Steuerung → Zug-Ampel | Fahrt / Halt |
| `Lokfuehrer.Sichtpruefung_anfordern` | out | Steuerung → Lokführer | Sichtprüfung nötig (S1, S2) |
| `Lokfuehrer.Sichtpruefung_ok` | in | Lokführer → Steuerung | Übergang per Sicht frei |

### Interne Kommunikation (nur im Gesamtdiagramm)

| Internes Event | Von Region → Nach Region | Bedeutung |
|---|---|---|
| `Ampel_rot_schalten` / `Ampel_gruen_schalten` | Steuerung → Autoampel | Befehl an die Auto-Ampel |
| `Zug_freigeben` / `Zug_stoppen` | Steuerung → Zugampel | Befehl an die Zug-Ampel |
| `Schranke_runter` / `Schranke_hoch` | Steuerung → Schranke | Befehl an die Schranke |
| `Schranke_ist_unten` / `Schranke_ist_oben` | Schranke → Steuerung | Rückmeldung nach 8 s |

| Konstante | Wert | Bedeutung |
|---|---|---|
| `Vorwarnzeit` | 20 s | Zeit von der Zugmeldung bis zum Schließbefehl (R3) |
| `Schliesszeit` | 8 s | Schließdauer der Schranke (A2) |
| `Oeffnungszeit` | 8 s | Öffnungsdauer der Schranke (A2, R6) |

---

## 3. Prinzip: vom Teildiagramm zum Gesamtdiagramm

Jedes Teildiagramm ist ein **eigenes** itemis-Statechart, das man allein simulieren kann.

- **Befehle und Rückmeldungen zwischen den Teilen** liegen im Teildiagramm im Interface **`Intern`**:
  - Die Ampel **empfängt** `Intern.Ampel_rot_schalten` als `in event`.
  - Die Steuerung **sendet** `raise Intern.Ampel_rot_schalten` als `out event`.
- **Beim Merge** wird jedes Teildiagramm zu einer **Region** im Gesamtdiagramm:
  - Alle `Intern.`-Events werden zu **`internal`**-Events.
  - In allen Beschriftungen wird das Präfix **`Intern.` gelöscht**.
  - Alles andere bleibt **wortgleich**.

```mermaid
flowchart LR
    T1["Teildiagramm<br/>Steuerung"] --> G
    T2["Teildiagramm<br/>Autoampel"] --> G
    T3["Teildiagramm<br/>Zugampel"] --> G
    T4["Teildiagramm<br/>Schranke"] --> G
    G["Gesamtdiagramm Bahnuebergang<br/>4 parallele Regionen<br/>Intern.X wird zu internal X"]
```

---

## 4. Teildiagramme

### 4.1 Teildiagramm `Autoampel` (Datei `Autoampel.ysc`) – R2, R6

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

### 4.2 Teildiagramm `Zugampel` (Datei `Zugampel.ysc`) – R4, R5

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

### 4.3 Teildiagramm `Schranke` (Datei `Schranke.ysc`) – R3, R5, R6, S2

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

### 4.4 Teildiagramm `Steuerung` (Datei `Steuerung.ysc`) – R1–R6, S1, S2

Die Region `Steuerung` entspricht eurer früheren Region „Sensorsignale“. Sie wertet die Sensoren aus und gibt Ampeln und Schranke ihre Befehle.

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

| Zustand | Bedeutung | entry-Aktion |
|---|---|---|
| `Durchfahrt_Signal` (initial) | Grundstellung: kein Zug, Autos fahren | – |
| `Stop_Signal` | Zug gemeldet, Vorwarnzeit 20 s läuft | – |
| `Warten_Schranke_unten` | Schranke fährt runter | – |
| `Freigabe_pruefen` | Schranke unten, Belegungssensor wird gefragt | `entry / raise Sensor.Belegung_pruefen` |
| `Zug_faehrt` | Zug-Ampel grün, Zug fährt durch | – |
| `Warten_Schranke_oben` | Zug ist durch, Schranke fährt hoch | – |
| **`Stoerung`** (zusammengesetzt) | Störfall, Zug-Ampel bleibt rot | – |
| ↳ `Bahnuebergang_voll` | S1: Übergang belegt, warten auf Leer-Meldung | – |
| ↳ `Sichtpruefung` | S1/S2: Lokführer prüft per Sicht | `entry / raise Lokfuehrer.Sichtpruefung_anfordern` |

| Von | Nach | Beschriftung am Pfeil | Prio |
|---|---|---|---|
| ● | `Durchfahrt_Signal` | – | |
| `Durchfahrt_Signal` | `Stop_Signal` | `Sensor.Einfahrt_Signal / raise Intern.Ampel_rot_schalten` | |
| `Stop_Signal` | `Warten_Schranke_unten` | `after Vorwarnzeit s / raise Intern.Schranke_runter` | |
| `Warten_Schranke_unten` | `Sichtpruefung` (in `Stoerung`) | `Schranke.Schranke_Stoerung` | 1 |
| `Warten_Schranke_unten` | `Freigabe_pruefen` | `Intern.Schranke_ist_unten` | 2 |
| `Freigabe_pruefen` | `Zug_faehrt` | `Sensor.leer_gemeldet / raise Intern.Zug_freigeben` | 1 |
| `Freigabe_pruefen` | `Bahnuebergang_voll` (in `Stoerung`) | `Sensor.voll_gemeldet` | 2 |
| `Bahnuebergang_voll` | `Sichtpruefung` | `Sensor.leer_gemeldet` | |
| `Sichtpruefung` | `Zug_faehrt` | `Lokfuehrer.Sichtpruefung_ok / raise Intern.Zug_freigeben` | |
| `Zug_faehrt` | `Warten_Schranke_oben` | `Sensor.Ausfahrt_Signal / raise Intern.Zug_stoppen; raise Intern.Schranke_hoch` | |
| `Warten_Schranke_oben` | `Warten_Schranke_unten` | `Sensor.Einfahrt_Signal / raise Intern.Schranke_runter` | 1 |
| `Warten_Schranke_oben` | `Durchfahrt_Signal` | `Intern.Schranke_ist_oben / raise Intern.Ampel_gruen_schalten` | 2 |

**Erklärung:**
- **Sichtprüfung nur im Störfall:** Im Normalfall geht es von `Freigabe_pruefen` direkt nach `Zug_faehrt`.
- **`Stoerung` als zusammengesetzter Zustand** fasst beide Störfälle zusammen (Hierarchie). Beide enden in `Sichtpruefung`.
- **Folgezug:** Kommt während des Öffnens ein neuer Zug, wird sofort wieder geschlossen. Die Auto-Ampel ist noch rot, deshalb gibt es keine erneute Vorwarnzeit.

**Test im Simulator (nur dieses Teildiagramm):**
1. `Sensor.Einfahrt_Signal` auslösen: `Stop_Signal`, Ausgabe `Intern.Ampel_rot_schalten`.
2. 20 s warten: `Warten_Schranke_unten`, Ausgabe `Intern.Schranke_runter`.
3. `Intern.Schranke_ist_unten` **von Hand** auslösen, weil das Schranken-Teildiagramm hier fehlt: `Freigabe_pruefen`, Ausgabe `Sensor.Belegung_pruefen`.
4. `Sensor.leer_gemeldet` auslösen: `Zug_faehrt`.
5. `Sensor.Ausfahrt_Signal` auslösen: `Warten_Schranke_oben`.
6. `Intern.Schranke_ist_oben` auslösen: `Durchfahrt_Signal`.
7. **S1 testen:** in Schritt 4 stattdessen `Sensor.voll_gemeldet` → `Bahnuebergang_voll`; dann `Sensor.leer_gemeldet` → `Sichtpruefung`; dann `Lokfuehrer.Sichtpruefung_ok` → `Zug_faehrt`.
8. **S2 testen:** in Schritt 3 stattdessen `Schranke.Schranke_Stoerung` → `Sichtpruefung`.

---

## 5. Gesamtdiagramm (Merge) – Datei `Bahnuebergang.ysc`

### 5.1 Definitionsbereich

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

> Falls `after Vorwarnzeit s` nicht akzeptiert wird, schreibt direkt `after 20s` bzw. `after 8s`.

### 5.2 Regionen

| Reihenfolge (Region Priority) | Region | Inhalt |
|---|---|---|
| 1 | `Steuerung` | Teildiagramm 4.4 |
| 2 | `Autoampel` | Teildiagramm 4.1 |
| 3 | `Zugampel` | Teildiagramm 4.2 |
| 4 | `Schranke` | Teildiagramm 4.3 |

**Die Beschriftungen sind identisch mit den Teildiagrammen, nur ohne das Präfix `Intern.`.** Beispiele:

| Teildiagramm | Gesamtdiagramm |
|---|---|
| `Sensor.Einfahrt_Signal / raise Intern.Ampel_rot_schalten` | `Sensor.Einfahrt_Signal / raise Ampel_rot_schalten` |
| `Intern.Ampel_rot_schalten` | `Ampel_rot_schalten` |
| `after Schliesszeit s / raise Intern.Schranke_ist_unten` | `after Schliesszeit s / raise Schranke_ist_unten` |

### 5.3 Gesamtdiagramm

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

> Die **rot markierten Zustände** `Bahnuebergang_voll` und `Sichtpruefung` liegen im zusammengesetzten Zustand **`Stoerung`**. Mermaid kann diesen Kasten innerhalb einer Region nicht zeichnen; in itemis legt ihr ihn wie im Teildiagramm 4.4 an. Die entry-Aktionen stehen in den Tabellen von Abschnitt 4 und bleiben im Gesamtdiagramm unverändert.

---

## 6. In itemis bauen – Schritt für Schritt

### 6.1 Ein Teildiagramm anlegen (für alle vier gleich)

1. Im **Project Explorer** Rechtsklick auf euer Projekt → **New → Other… → itemis CREATE → Statechart Model**.
2. Dateiname eingeben, z. B. `Autoampel.ysc` (eure Version nutzt `.ysc`), dann **Next** → Domain **Default** → **Finish**.
3. **Definitionsbereich** (schmale Spalte links im Editor): den vorhandenen Text komplett löschen und den Block aus Abschnitt 4.x einfügen. Speichern mit **⌘ + S**.
4. **Region umbenennen:** In der Zeichenfläche oben links im Rechteck steht `main region`. Doppelklick darauf und den Namen eintragen, z. B. `Autoampel`.
5. **Beispielinhalt anpassen:**
   - `StateA` per Doppelklick in den ersten Zustandsnamen umbenennen, z. B. `Ampel_gruen`. Der schwarze Punkt zeigt bereits darauf, das ist der Initialzustand.
   - `StateB` in den zweiten Zustand umbenennen.
   - Die gelbe Notiz `Text` markieren und mit **Entf** löschen.
6. **Weitere Zustände:** In der **Palette** rechts **State** anklicken, dann in die Region klicken und den Namen eintippen.
7. **Zusammengesetzter Zustand** (nur in `Steuerung`):
   - In der Palette **Composite State** wählen, in die Region klicken und `Stoerung` nennen. Den Kasten groß ziehen.
   - Mit **State** zwei Zustände **in** den Kasten setzen: `Bahnuebergang_voll` und `Sichtpruefung`.
8. **entry-Aktionen:** Den Zustand anklicken und im unteren Feld des Zustandskastens (unter dem Namen) per Doppelklick den Text eintragen, z. B.:
   ```
   entry / raise Autoampel.Licht_gruen
   ```
   Falls das nicht geht: Zustand anklicken → unten in **Properties** das Textfeld für das Verhalten nutzen.
9. **Transitionen:** In der Palette **Transition** wählen, auf den Startzustand klicken und zum Zielzustand ziehen. Dann die Beschriftung des Pfeils per Doppelklick bearbeiten und den Text aus der Spalte „Beschriftung am Pfeil“ eintragen. Die vorhandenen Beispielpfeile (`myEvent`) entweder umbeschriften oder löschen.
10. **Prioritäten** (nur wo in der Tabelle eine „Prio“ steht): Den Zustand anklicken → **Properties** → **Transition Priority** → mit **up/down** in die Reihenfolge der Tabelle bringen.
11. Speichern. **Ziel: keine roten Fehler.** Gelbe Warnungen sollten verschwinden, sobald alle Events benutzt werden.
12. **Testen:** Rechtsklick auf die Datei → **Run As → Statechart Simulation**. Rechts im Tab **Simulation** die in events anklicken und die Testschritte aus Abschnitt 4.x durchspielen. Aktive Zustände werden farbig markiert.
    > Die Timer laufen in Echtzeit. Wer nicht 20 s warten will, setzt die Konstante zum Testen kurz auf 2 und danach wieder zurück.

### 6.2 Gesamtdiagramm (Merge) anlegen

1. Neues Statechart `Bahnuebergang.ysc` anlegen (wie 6.1, Schritte 1–2).
2. Den **Definitionsbereich** aus Abschnitt 5.1 einfügen und speichern.
3. `main region` in `Steuerung` umbenennen.
4. In der Palette dreimal **Region** wählen und neben bzw. unter die erste Region klicken. Benennen: `Autoampel`, `Zugampel`, `Schranke`.
5. **Inhalte übernehmen:**
   - Im Teildiagramm alle Elemente einer Region markieren (Rahmen um alles ziehen) → **⌘ + C**.
   - Im Gesamtdiagramm in die passende Region klicken → **⌘ + V**.
   - Falls das Einfügen zwischen Dateien nicht klappt, nach den Tabellen in Abschnitt 4 nachzeichnen.
6. **In allen Beschriftungen `Intern.` löschen** (siehe Tabelle 5.2). Danach dürfen keine roten Fehler mehr da sein.
7. **Reihenfolge der Regionen:** Auf eine freie Stelle der Zeichenfläche klicken, sodass das Statechart ausgewählt ist → **Properties** → **Region Priority** → mit **up/down** auf `Steuerung, Autoampel, Zugampel, Schranke` sortieren.
8. Speichern und simulieren. Den Normalablauf **T1** aus Abschnitt 8 durchspielen. In der Simulation seht ihr, dass jetzt **mehrere Zustände gleichzeitig aktiv** sind, einer pro Region.

### 6.3 Code generieren (für ROS, später)

1. Rechtsklick aufs Projekt → **New → Other… → itemis CREATE → Code Generator Model**.
2. Generator **Python** (für ROS 2 `rclpy`) oder **C++** wählen und **`Bahnuebergang.ysc`** auswählen. Es wird das Gesamtdiagramm generiert, nicht die Teildiagramme.
3. Speichern. Der Code entsteht in `src-gen/`. Diese Dateien **nie von Hand ändern**.

---

## 7. Ausführungssemantik

| Thema | Festlegung |
|---|---|
| Modell | `@EventDriven`, Run-to-Completion: Ein Event wird vollständig verarbeitet, bevor das nächste drankommt. |
| Regionen | Alle vier Regionen reagieren auf dasselbe Event, in der Reihenfolge `Steuerung → Autoampel → Zugampel → Schranke`. |
| Interne Events | `raise Ampel_rot_schalten` usw. landen in einer internen Warteschlange und werden **direkt nach** dem aktuellen Schritt verarbeitet, vor dem nächsten Event von außen. Im Simulator bestätigen und in der Doku festhalten. |
| Gleichzeitige Events | Warteschlange in Ankunftsreihenfolge. In der ROS-Integration pro Takt (0,1 s) **erst Timer, dann Eingaben**. |
| Prioritäten | laut Prio-Spalten. Zwei Pfeile mit gleichem Trigger aus einem Zustand gibt es nicht. |
| Timer | `after X s` startet beim Betreten des Zustands und wird beim Verlassen gelöscht. |
| Nicht behandelte Events | werden verworfen, z. B. `Sensor.Einfahrt_Signal` in `Zug_faehrt` (A3) |
| Start | `Durchfahrt_Signal`, `Ampel_gruen`, `Zugampel_rot`, `Schranke_oben`. Die entry-Aktionen setzen die Lampen. |
| Fehlerfall | `Stoerung`: Die Zug-Ampel bleibt rot, bis der Lokführer die Sichtprüfung bestätigt. |
| Wiederanlauf | Nach der Durchfahrt zurück in die Grundstellung. Bei gestörter Schranke direkt, weil sie schon oben ist. |

---

## 8. Szenarien (für die Simulation)

Parameter für alle Szenarien:
- t = 0 bei `Sensor.Einfahrt_Signal`
- Takt 0,1 s
- Zug am Signal bei t = 54 s
- Durchfahrt bis zum Ausfahrtsensor: 10 s
- Lokführer braucht 6 s für die Sichtprüfung

### T1 – Normalbetrieb

| t [s] | Eingabe | Zustände (Steuerung / Autoampel / Zugampel / Schranke) | Ausgabe |
|---|---|---|---|
| 0,0 | `Einfahrt_Signal` | `Stop_Signal` / `Ampel_rot` / `Zugampel_rot` / `Schranke_oben` | `Licht_rot` |
| 20,0 | Timer | `Warten_Schranke_unten` / – / – / `Schranke_schliesst` | `Schranke_schliessen` |
| 28,0 | Timer | `Freigabe_pruefen` / – / – / `Schranke_unten` | `Belegung_pruefen` |
| 28,0 | `leer_gemeldet` | `Zug_faehrt` / – / `Zugampel_gruen` / – | `Zug_Freigabe_erteilen` |
| 64,0 | `Ausfahrt_Signal` | `Warten_Schranke_oben` / – / `Zugampel_rot` / `Schranke_oeffnet` | `Zug_Stop_Signal`, `Schranke_oeffnen` |
| 72,0 | Timer | `Durchfahrt_Signal` / `Ampel_gruen` / – / `Schranke_oben` | `Licht_gruen` |

### T2 – Störfall 1: Übergang belegt (S1)

- t = −2: Ein Fahrzeug fährt noch bei Grün auf den Übergang und bleibt liegen.
- t = 28,0: `voll_gemeldet` → `Stoerung.Bahnuebergang_voll`. Die Zug-Ampel bleibt rot.
- t = 40,0: `leer_gemeldet` → `Sichtpruefung`, Ausgabe `Sichtpruefung_anfordern`.
- t = 54,0: Der Zug hält am roten Signal.
- t = 60,0: `Sichtpruefung_ok` → `Zug_faehrt`, Ausgabe `Zug_Freigabe_erteilen`.
- **Assertion:** Zwischen 28,0 und 60,0 gibt es kein `Zug_Freigabe_erteilen`.

### T3 – Störfall 2: Schranke gestört (S2)

- t = 23,0: `Schranke_Stoerung` → Steuerung in `Sichtpruefung`, Schranke in `Schranke_gestoert`. Ausgabe `Sichtpruefung_anfordern`.
- t = 54,0: Der Zug hält.
- t = 60,0: `Sichtpruefung_ok` → Fahrt.
- t = 70,0: `Ausfahrt_Signal` → `Schranke_gestoert → Schranke_oben` → `Schranke_ist_oben` → `Durchfahrt_Signal`, Ausgabe `Licht_gruen` bei 70,0.
- **Assertions:**
  - Kein `Zug_Freigabe_erteilen` vor 60,0.
  - Kein `Licht_gruen` vor 70,0.
  - `Belegung_pruefen` wird nicht ausgegeben.

### T4 – Zeitlicher Grenzfall: Folgezug an `Oeffnungszeit = 8 s`

| Variante | Folgezug nach Ausfahrt | Erwartung | Begründung |
|---|---|---|---|
| T4a | 7,9 s | `Warten_Schranke_oben → Warten_Schranke_unten`, Schranke `Schranke_oeffnet → Schranke_schliesst`. Die Auto-Ampel bleibt durchgehend rot. | Event vor Ablauf des Timers |
| T4b | 8,0 s | Erst Timer → `Schranke_ist_oben` → `Licht_gruen`, im selben Takt dann `Einfahrt_Signal` → `Licht_rot`, danach 20 s Vorwarnzeit. | Semantik: erst Timer, dann Eingabe |
| T4c | 8,1 s | Ampel 0,1 s grün, dann rot, danach der normale Ablauf | Event nach Ablauf des Timers |

> T4b/T4c zeigen ein sehr kurzes Grün. Das ist eine gute Erkenntnis für die Doku: Das Assignment will Rückflüsse aus der Simulation ins Modell sehen.

---

## 9. Zuordnungstabelle (Basis)

| Anf. | Modellstelle | UPPAAL | Szenario |
|---|---|---|---|
| R1 | Steuerung: `Durchfahrt_Signal → Stop_Signal` | E3 | T1 |
| R2 | Autoampel: `Ampel_gruen → Ampel_rot`, entry `Licht_rot` | P3 | T1 |
| R3 | Steuerung: `Stop_Signal → Warten_Schranke_unten` (`after Vorwarnzeit s`) | P5 | T1 |
| R4 | Steuerung: `Freigabe_pruefen → Zug_faehrt`, `Sichtpruefung → Zug_faehrt` | P1, P2 | T1–T3 |
| R5 | Steuerung: `Zug_faehrt → Warten_Schranke_oben` | P4 | T1 |
| R6 | Schranke: `Schranke_oeffnet → Schranke_oben`; Steuerung: `Warten_Schranke_oben → Durchfahrt_Signal` | P4, P6 | T1, T4 |
| S1 | Steuerung: `Freigabe_pruefen → Stoerung.Bahnuebergang_voll → Sichtpruefung` | P1, E1 | T2 |
| S2 | Steuerung: `Warten_Schranke_unten → Stoerung.Sichtpruefung`; Schranke: `Schranke_gestoert` | P2, E2 | T3 |

---

## 10. UPPAAL (Skizze)

**Abbildung:**
- Jede **Region** wird ein **Template**: `Steuerung`, `Autoampel`, `Zugampel`, `Schranke`.
- Die **Umgebung** bekommt eigene Templates: `Zug` (inkl. Lokführer), `Verkehr` (inkl. Belegungssensor).
- `Stoerung` wird aufgelöst, weil UPPAAL keine Hierarchie kennt.
- Interne Events werden `broadcast chan`.
- Kanten, die empfangen **und** senden, bekommen eine committed Location dazwischen.
- Lampen werden zusätzlich als Variablen geführt (`auto_gruen`, `zug_gruen`), weil UPPAAL-Guards keine Locations anderer Templates abfragen können.

```c
const int VORWARNZEIT = 20;
const int SCHLIESSZEIT = 8;
const int OEFFNUNGSZEIT = 8;
broadcast chan Einfahrt_Signal, Ausfahrt_Signal, leer_gemeldet, Sichtpruefung_ok, Schranke_Stoerung;
broadcast chan Ampel_rot_schalten, Ampel_gruen_schalten, Zug_freigeben, Zug_stoppen;
broadcast chan Schranke_runter, Schranke_hoch, Schranke_ist_unten, Schranke_ist_oben;
bool belegt = false;          // Belegungssensor misst immer richtig (A1)
bool auto_gruen = true;
bool zug_gruen = false;
bool sp_angefordert = false;  // Sichtpruefung_anfordern
bool sicht_ok = false;
```

### Umgebungs-Automaten

**Zug (inkl. Lokführer)**

```mermaid
stateDiagram-v2
    [*] --> Fern
    Fern --> Annaeherung : Einfahrt_Signal! / x=0
    Annaeherung --> Im_Bahnuebergang : x>=54 und zug_gruen / x=0
    Annaeherung --> Halt_vor_Signal : x>=54 und nicht zug_gruen
    Halt_vor_Signal --> Halt_vor_Signal : sp_angefordert und nicht belegt / Sichtpruefung_ok!, sp_angefordert=false
    Halt_vor_Signal --> Im_Bahnuebergang : zug_gruen / x=0
    Im_Bahnuebergang --> Fern : x>=10 / Ausfahrt_Signal!
```

Invarianten: `Annaeherung: x <= 54`, `Im_Bahnuebergang: x <= 10`.

**Verkehr (inkl. Belegungssensor)**

```mermaid
stateDiagram-v2
    [*] --> Frei
    Frei --> Belegt : auto_gruen / belegt=true, z=0
    Belegt --> Frei : leer_gemeldet!, belegt=false
```

Invariante: `Belegt: z <= 60` (A6). Die Anfrage `Belegung_pruefen` wird in UPPAAL abstrahiert: Die Steuerung liest in `Freigabe_pruefen` (committed) direkt die Variable `belegt`.

### Steuerungs-Templates (wie die Regionen)

| Template | Unterschied zur itemis-Region |
|---|---|
| `Steuerung` | Uhr `c`. `Stop_Signal` mit Invariante `c<=20`. `Freigabe_pruefen` ist committed mit zwei Kanten `!belegt` / `belegt`. In `Sichtpruefung` wird `sp_angefordert=true` gesetzt, bei `Sichtpruefung_ok?` dann `sicht_ok=true`. |
| `Autoampel` | wie 4.1. Updates `auto_gruen=false/true` |
| `Zugampel` | wie 4.2. Updates `zug_gruen=true/false` |
| `Schranke` | wie 4.3 mit Uhr `y`. Kante `Schranke_schliesst → Schranke_gestoert` mit Guard `y<8` und `Schranke_Stoerung!`. Die Umgebung entscheidet hier nichtdeterministisch, ob eine Störung auftritt. |

### Abfragen

| ID | Art | Anf. | Abfrage |
|---|---|---|---|
| P1 | Sicherheit | R4, S1 | `A[] not (Zug.Im_Bahnuebergang && belegt)` |
| P2 | Sicherheit | R4, S2 | `A[] (Zugampel.Zugampel_gruen imply (Schranke.Schranke_unten \|\| sicht_ok))` |
| P3 | Sicherheit | R2 | `A[] not (Autoampel.Ampel_gruen && Zugampel.Zugampel_gruen)` |
| P4 | Fortschritt | R5, R6 | `Zug.Annaeherung --> Zug.Im_Bahnuebergang` |
| P5 | Zeit | R3 | Beobachter `Einfahrt_Signal?, b=0` → `Schranke_runter?`: `A[] (Beob_Schranke.Messen imply Beob_Schranke.b <= VORWARNZEIT)` |
| P6 | Zeit | R6 | Beobachter `Ausfahrt_Signal?, a=0` → `Ampel_gruen_schalten?` (Abbruch bei `Einfahrt_Signal?`): `A[] (Beob_Ampel.Messen imply Beob_Ampel.a <= OEFFNUNGSZEIT)` |
| P7 | Deadlock | – | `A[] not deadlock` |
| E1–E3 | Plausibilität | – | `E<> Steuerung.Bahnuebergang_voll`, `E<> Schranke.Schranke_gestoert`, `E<> Zug.Im_Bahnuebergang` |

**Gegenbeispiel-Variante:**
1. In `Steuerung` die Belegungsprüfung entfernen, also `Warten_Schranke_unten --Schranke_ist_unten?--> Zug_faehrt` direkt.
2. P1 schlägt fehl. Trace sichern und die Ursache erklären.
3. Korrigieren und P1 erneut prüfen.

> Das ist eine Skizze. Zeitwerte und Invarianten müsst ihr beim Bauen in UPPAAL feinjustieren.

---

## 11. ROS (kurz)

- **`bahnuebergang_steuerung`:**
  - Nutzt den aus `Bahnuebergang.ysc` generierten Code.
  - Bildet Topics auf in events ab und publiziert out events als Topics.
  - Timer laufen auf Simulationszeit.
- **`umgebung_sim`:**
  - Zug: Position, hält bei Rot. Der Lokführer bestätigt die Sichtprüfung 6 s nach der Anforderung, sobald er am Signal steht.
  - Belegungssensor: antwortet auf `Belegung_pruefen`; Parameter `liegenbleiber_bis` für T2.
  - Schranke: Parameter `schranke_stoerung_bei` für T3.
- **Szenarien** T1–T4 als Launch-Parameter, aufgezeichnet mit `rosbag`. Auswertung mit Python-Assertions und einem Plot.

---

## 12. Änderungen gegenüber v2

| v2 | v3 |
|---|---|
| 6 Regionen, viele Broadcasts, Belegungs- und Sichtprüfungs-Region | **4 Teildiagramme + Gesamtdiagramm** (`Steuerung`, `Autoampel`, `Zugampel`, `Schranke`). Kommunikation nur über kurze Befehle und 2 Rückmeldungen |
| Region `Belegung` mit Variablen | Belegungssensor wird einmal gefragt (`Belegung_pruefen`) |
| Endlagenschalter | Schranke meldet sich nach fester Zeit (8 s) |
| Gelbphase 3 s | direkt Rot |
| Vorwarnzeit 12 s | **20 s** (euer R3) |
| Kamera-Sichtprüfung bei jeder Durchfahrt, inkl. Kamera-Ausfall | **Lokführer**-Sichtprüfung **nur im Störfall** |
| Störungsanzeige / Meldungs-Interface | entfällt |
| S2 = Kamera-Hindernis/-Ausfall | S2 = **Schranke gestört** |
| Grenzfall Kamera-Frist | Grenzfall **Folgezug** an der Öffnungszeit |
