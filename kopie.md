# Bahnübergang – Statecharts v2 (mit Akzeptanzkriterien, realistischen Zeiten und Störfall S2 „Sichtprüfung“)

> Diese Datei ist eine **erweiterte Kopie** von [statecharts_vollstaendig.md](./statecharts_vollstaendig.md).
>
> **Neu gegenüber v1:**
> - Anforderungen mit messbaren Akzeptanzkriterien (Abschnitt 1)
> - realistische Zeitwerte (Abschnitt 2)
> - automatische **Sichtprüfung des Gefahrraums per Kamera** als Störfall S2, inklusive Hindernis, Kamera-Ausfall und Wiederanlauf (eigene Region)
>
> Die Namenskonvention aus `statecharts_simple.md` bleibt erhalten. Die Steuerung arbeitet **vollständig automatisch**.

---

## 0. Notationsregeln (Prof / LösungStateChart.pdf)

| Regel | Umsetzung |
|---|---|
| Nur `@EventDriven` | erste Zeile im Definitionsbereich |
| Definitions- und Modellbereich getrennt | Abschnitt 4 und Abschnitte 5–6 |
| Interfaces mit Punkt-Notation | `Sensor.Einfahrt_Signal`, `Kamera.Gefahrraum_frei`, … |
| `in event` nur als Trigger, `out event` nur mit `raise` | durchgängig |
| **Jede** Transition hat einen Trigger (Event oder `after`) | keine Transition nur mit Guard |
| Guards enthalten nur Variablen | `[Bahnuebergang_frei && Schranke_geschlossen]` |
| Entry-Transitionen nur mit Effekten, Variablen initialisiert | `/ Bahnuebergang_frei = true`, `/ Schranke_geschlossen = false` |
| Kantenbeschriftung `Trigger [Guard] / Effekt` | durchgängig |

**Hausregel:**
- Aktor-Ausgaben und Meldungen stehen als `entry / raise …` im Zustand (Moore-Stil).
- Interne Broadcasts und Variablenänderungen stehen an der Transition.

---

## 1. Anforderungen mit Akzeptanzkriterien

**Zeitauflösung:** Die Simulation läuft in Simulationszeit mit einem Takt von **0,1 s**. „Sofort“ bedeutet: innerhalb desselben Simulationstakts, also ≤ 0,1 s.

| ID | Art | Anforderung | Akzeptanzkriterium (beobachtbar im Log) |
|---|---|---|---|
| **R1** | Funktion | Meldet der Einfahrtsensor einen Zug, leitet die Steuerung die Sperrung des Bahnübergangs ein. | ≤ 0,1 s nach `Sensor.Einfahrt_Signal` wird `Autoampel.Licht_gelb` ausgegeben. Eine zweite Einfahrtmeldung während derselben Sperrung erzeugt **keine** weitere Ausgabe. |
| **R2** | Zeit | Die Auto-Ampel zeigt nach der Einfahrtmeldung 3 s Gelb und danach Rot. | `Autoampel.Licht_rot` folgt **3,0 s ± 0,1 s** nach `Autoampel.Licht_gelb`. |
| **R3** | Zeit / Sicherheit | Die Schranke beginnt **12 s** nach der Einfahrtmeldung zu schließen, sodass Fahrzeuge den Übergang bei Rot 9 s lang räumen können. | `Schranke.Schranke_schliessen` folgt **12,0 s ± 0,1 s** nach `Sensor.Einfahrt_Signal`, nie früher als 9 s nach `Licht_rot`. |
| **R4** | Sicherheit | Die Zug-Ampel zeigt nur dann Fahrt, wenn **(a)** die Schranke ihre untere Endlage gemeldet hat, **(b)** der Belegungssensor den Übergang als frei meldet und **(c)** die Sichtprüfung den Gefahrraum als frei bestätigt hat. | In **keinem** Logeintrag ist `Zugampel = gruen`, während (a), (b) oder (c) nicht erfüllt ist (UPPAAL P1). |
| **R5** | Funktion | Meldet der Ausfahrtsensor die vollständige Ausfahrt, wird die Zug-Ampel rot und die Schranke öffnet. | ≤ 0,1 s nach `Sensor.Ausfahrt_Signal` werden `Zugampel.Zug_Stop_Signal` **und** `Schranke.Schranke_oeffnen` ausgegeben. |
| **R6** | Sicherheit / Fortschritt | Die Auto-Ampel wird erst grün, wenn die Schranke ihre obere Endlage gemeldet hat. | `Autoampel.Licht_gruen` folgt ≤ 0,1 s nach `Schranke.Schranke_oben_erreicht` und nie davor (P3, P4). |
| **R7** | Zeit / Fortschritt | Im Normalbetrieb (keine Störung) erhält der Zug spätestens **25 s** nach der Einfahrtmeldung Fahrt. Das sind 12 s Vorwarnzeit + max. 10 s Schließdauer + max. 3 s Sichtprüfung. | `Zugampel.Zug_Freigabe_erteilen` ≤ 25,0 s nach `Sensor.Einfahrt_Signal` (Szenario T1, UPPAAL P5). |
| **S1** | Sicherheit (Störfall 1) | Meldet der Belegungssensor einen Verkehrsteilnehmer auf dem Übergang, bleibt oder wird die Zug-Ampel rot. Nach der Frei-Meldung wird der Gefahrraum erneut per Sichtprüfung kontrolliert. | Zwischen `Sensor.Verkehrsteilnehmer_erkannt` und `Sensor.Bahnuebergang_frei_gemeldet` gibt es **kein** `Zug_Freigabe_erteilen`; war die Zug-Ampel grün, folgt `Zug_Stop_Signal` ≤ 0,1 s. Nach der Frei-Meldung folgt ≤ 0,1 s `Kamera.Pruefung_starten`. |
| **S2a** | Sicherheit (Störfall 2: Hindernis) | Erkennt die Sichtprüfung ein Hindernis im Gefahrraum, bleibt die Zug-Ampel rot, das Hindernis wird gemeldet und die Prüfung automatisch wiederholt. | Nach `Kamera.Hindernis_erkannt` folgt ≤ 0,1 s `Meldung.Hindernis_im_Gefahrraum`, kein `Zug_Freigabe_erteilen`; eine neue `Kamera.Pruefung_starten` folgt nach **5,0 s ± 0,1 s** oder sofort nach `Sensor.Bahnuebergang_frei_gemeldet`. |
| **S2b** | Sicherheit / Zeit (Störfall 2: Kamera-Ausfall) | Liefert die Sichtprüfung nicht innerhalb von **3 s** ein Ergebnis, wird eine Störung gemeldet. Die Zug-Ampel bleibt rot, die Prüfung wird nach 5 s wiederholt (Wiederanlauf). Eine verspätete Antwort wird verworfen. | `Meldung.Sichtpruefung_Stoerung` folgt **3,0 s ± 0,1 s** nach `Kamera.Pruefung_starten`, wenn keine Antwort kam; danach kein `Zug_Freigabe_erteilen` bis zu einer neuen, rechtzeitigen Antwort `Gefahrraum_frei`. Neue Prüfung nach **5,0 s ± 0,1 s**. |

### Annahmen an die Umgebung (getrennt von den Anforderungen)

| ID | Annahme | Wert |
|---|---|---|
| A1 | Höchstens ein Zug befindet sich im überwachten Abschnitt. | – |
| A2 | Der Zug fährt mit max. 100 km/h (≈ 27,8 m/s). Der Einfahrtsensor liegt 2000 m vor dem Übergang, das Zugsignal 400 m davor. Der Zug erreicht das Signal also frühestens ≈ 58 s nach der Einfahrtmeldung, deutlich nach dem spätesten Freigabezeitpunkt von 25 s. | v ≤ 100 km/h |
| A3 | Der Lokführer hält vor roter Zug-Ampel (EBO). Der Bremsweg ist kleiner als der Abstand Vorsignal → Signal. | – |
| A4 | Die Schranke braucht für Schließen und Öffnen jeweils 6–10 s und meldet die Endlagen zuverlässig. | 6–10 s |
| A5 | Die Kamera liefert normalerweise 0,5–2 s nach `Pruefung_starten` ein Ergebnis. Ein Ausfall heißt: keine oder eine zu späte Antwort. | 0,5–2 s |
| A6 | Pro Zugdurchfahrt treten höchstens 2 Fehlprüfungen hintereinander auf (Hindernis oder Ausfall). Nur für die Fortschrittseigenschaft nötig. | ≤ 2 |
| A7 | Verkehrsteilnehmer fahren nicht bei Rot (StVO) und räumen den Übergang normal in ≤ 10 s. Ein Liegenbleiber wird spätestens nach 60 s entfernt. | 10 s / 60 s |
| A8 | Die Sensoren messen korrekt, die Latenz ist < 0,1 s, und es gehen keine Nachrichten verloren. | – |

**Annahmen an die Steuerung:**
- Event-getriebene Run-to-Completion-Verarbeitung (Abschnitt 7).
- Alle Zeiten sind Simulationszeit.

---

## 2. Zeitparameter

| Name | Wert | Art | Begründung |
|---|---|---|---|
| `Gelbzeit` | 3 s | Steuerung (const) | übliche Gelbzeit an Bahnübergängen |
| `Vorwarnzeit` | 12 s | Steuerung (const) | 3 s Gelb + 9 s Rot-Räumzeit, bevor die Schranke sich bewegt |
| `Pruefzeit_max` | 3 s | Steuerung (const) | Frist für die Kamera-Antwort; deutlich über der normalen Antwortzeit (A5: ≤ 2 s) |
| `Wiederholzeit` | 5 s | Steuerung (const) | Abstand zwischen zwei Sichtprüfungen nach Hindernis oder Störung |
| Schließ-/Öffnungsdauer Schranke | 6–10 s (Sim.: 8 s) | Umgebung | A4 |
| Kamera-Antwortzeit | 0,5–2 s (Sim.: 1 s) | Umgebung | A5 |
| Zug: Einfahrtsensor → BÜ | 2000 m, 100 km/h → 72 s | Umgebung | A2 |
| Zug: Durchfahrt bis Ausfahrtsensor | Zuglänge 200 m + 50 m → ≈ 9 s | Umgebung | Ausfahrtsensor 50 m hinter dem BÜ |

**Gesamtsperrzeit für die Straße im Normalfall:** ≈ 0 → 89 s (siehe Szenario T1). Das ist realistisch; bei Vollschranken sind 1–3 min üblich.

---

## 3. Gesamtsystemübersicht (Architektur)

```mermaid
flowchart LR
    subgraph Umgebung
        Zug["Zug"]
        Verkehr["Autos / Fussgaenger"]
    end

    subgraph Sensoren
        Einfahrt["Einfahrtsensor"]
        Ausfahrt["Ausfahrtsensor"]
        Belegung["Belegungssensor Bahnuebergang"]
        Kamera["Kamera Gefahrraum (Sichtpruefung)"]
        Endlage["Endlagenschalter Schranke"]
    end

    subgraph Steuerung["Statechart Bahnuebergang (itemis CREATE, generierter Code)"]
        direction TB
        Sensorsignale["Region Sensorsignale<br/>(Ablaufsteuerung)"]
        BelegungR["Region Belegung<br/>(Sicherheitsueberwachung 1)"]
        SichtR["Region Sichtpruefung<br/>(Sicherheitsueberwachung 2)"]
        Zugampel["Region Zugampel"]
        Schranke["Region Schranke"]
        Autoampel["Region Autoampel"]
    end

    subgraph Aktoren
        Autolicht["Auto-Ampel-Licht"]
        Zuglicht["Zug-Ampel / Signal"]
        Motor["Schrankenmotor"]
        Anzeige["Stoerungsanzeige / Log"]
    end

    Zug -->|"faehrt ein"| Einfahrt
    Zug -->|"vollstaendig ausgefahren"| Ausfahrt
    Verkehr -->|"steht auf / verlaesst Uebergang"| Belegung
    Verkehr -->|"im Bild"| Kamera
    Motor -->|"Endlage erreicht"| Endlage

    Einfahrt -->|"Sensor.Einfahrt_Signal"| Sensorsignale
    Ausfahrt -->|"Sensor.Ausfahrt_Signal"| Sensorsignale
    Belegung -->|"Sensor.Verkehrsteilnehmer_erkannt<br/>Sensor.Bahnuebergang_frei_gemeldet"| BelegungR
    Kamera -->|"Kamera.Gefahrraum_frei<br/>Kamera.Hindernis_erkannt"| SichtR
    SichtR -->|"Kamera.Pruefung_starten"| Kamera
    Endlage -->|"Schranke.Schranke_unten_erreicht<br/>Schranke.Schranke_oben_erreicht"| Schranke

    Sensorsignale -.->|"Zug_Einfahrt_Signal / Zug_Ausfahrt_Signal (Broadcast)"| Zugampel
    Sensorsignale -.->|"Broadcast"| Schranke
    Sensorsignale -.->|"Broadcast"| Autoampel
    Sensorsignale -.->|"Zug_Ausfahrt_Signal"| SichtR
    BelegungR -.->|"var Bahnuebergang_frei"| Zugampel
    Schranke -.->|"Schranke_ist_unten"| SichtR
    Schranke -.->|"var Schranke_geschlossen"| Zugampel
    SichtR -.->|"Sichtpruefung_ok"| Zugampel
    Schranke -.->|"Schranke_ist_oben"| Autoampel

    Autoampel -->|"Autoampel.Licht_gruen/gelb/rot"| Autolicht
    Zugampel -->|"Zugampel.Zug_Freigabe_erteilen<br/>Zugampel.Zug_Stop_Signal"| Zuglicht
    Schranke -->|"Schranke.Schranke_schliessen<br/>Schranke.Schranke_oeffnen"| Motor
    SichtR -->|"Meldung.Hindernis_im_Gefahrraum<br/>Meldung.Sichtpruefung_Stoerung"| Anzeige

    Autolicht -->|"Rueckwirkung: Verkehr haelt / faehrt"| Verkehr
    Zuglicht -->|"Rueckwirkung: Zug haelt / faehrt"| Zug
```

**Systemgrenze**
- **Steuerung:** das Statechart, also der generierte Code.
- **Umgebung:** Zug, Verkehrsteilnehmer, Sensoren inkl. Kamera, Aktor-Hardware. In der Simulation ist sie handgeschrieben.
- **Nicht betrachtet:**
  - Stellwerk und Fahrdienstleitung
  - mehrere Züge oder Gleise gleichzeitig
  - Bremskurven
  - Bildverarbeitung in der Kamera: Die Kamera liefert nur „frei“ oder „Hindernis“.
  - Störungen an Schranke und Sensoren außer der Kamera

### Schnittstellen

| Event / Variable | Richtung | Von → Nach | Typ / Einheit | Bedeutung |
|---|---|---|---|---|
| `Sensor.Einfahrt_Signal` | in | Einfahrtsensor → Steuerung | Event | Zug fährt in den Abschnitt ein (R1) |
| `Sensor.Ausfahrt_Signal` | in | Ausfahrtsensor → Steuerung | Event | Zug hat den Abschnitt vollständig verlassen (R5) |
| `Sensor.Verkehrsteilnehmer_erkannt` | in | Belegungssensor → Steuerung | Event | Übergang belegt (S1) |
| `Sensor.Bahnuebergang_frei_gemeldet` | in | Belegungssensor → Steuerung | Event | Übergang wieder frei (S1) |
| `Kamera.Pruefung_starten` | out | Steuerung → Kamera | Event | Sichtprüfung anfordern (S2) |
| `Kamera.Gefahrraum_frei` | in | Kamera → Steuerung | Event | Prüfergebnis: frei |
| `Kamera.Hindernis_erkannt` | in | Kamera → Steuerung | Event | Prüfergebnis: Hindernis (S2a) |
| `Schranke.Schranke_unten_erreicht` / `Schranke_oben_erreicht` | in | Endlagenschalter → Steuerung | Event | Endlage erreicht |
| `Schranke.Schranke_schliessen` / `Schranke_oeffnen` | out | Steuerung → Motor | Event | Motorbefehl |
| `Autoampel.Licht_gruen/gelb/rot` | out | Steuerung → Auto-Ampel | Event | Lampe schalten |
| `Zugampel.Zug_Freigabe_erteilen` / `Zug_Stop_Signal` | out | Steuerung → Zug-Ampel | Event | Fahrt / Halt |
| `Meldung.Hindernis_im_Gefahrraum` | out | Steuerung → Störungsanzeige | Event | S2a gemeldet |
| `Meldung.Sichtpruefung_Stoerung` | out | Steuerung → Störungsanzeige | Event | S2b gemeldet |
| `Gelbzeit`, `Vorwarnzeit`, `Pruefzeit_max`, `Wiederholzeit` | const | intern | integer [s] | 3 / 12 / 3 / 5 |
| `Bahnuebergang_frei` | var | intern | boolean | Belegungssensor meldet frei |
| `Schranke_geschlossen` | var | intern | boolean | Endlage unten bestätigt |

---

## 4. Definitionsbereich (direkt in CREATE einfügbar)

```
@EventDriven

interface Sensor:
    in event Einfahrt_Signal
    in event Ausfahrt_Signal
    in event Verkehrsteilnehmer_erkannt
    in event Bahnuebergang_frei_gemeldet

interface Kamera:
    out event Pruefung_starten
    in event Gefahrraum_frei
    in event Hindernis_erkannt

interface Schranke:
    in event Schranke_unten_erreicht
    in event Schranke_oben_erreicht
    out event Schranke_schliessen
    out event Schranke_oeffnen

interface Autoampel:
    out event Licht_gruen
    out event Licht_gelb
    out event Licht_rot

interface Zugampel:
    out event Zug_Freigabe_erteilen
    out event Zug_Stop_Signal

interface Meldung:
    out event Hindernis_im_Gefahrraum
    out event Sichtpruefung_Stoerung

internal:
    event Zug_Einfahrt_Signal
    event Zug_Ausfahrt_Signal
    event Schranke_ist_unten
    event Schranke_ist_oben
    event Sichtpruefung_ok
    var Bahnuebergang_frei : boolean
    var Schranke_geschlossen : boolean
    const Gelbzeit : integer = 3
    const Vorwarnzeit : integer = 12
    const Pruefzeit_max : integer = 3
    const Wiederholzeit : integer = 5
```

> Falls `after Vorwarnzeit s` nicht akzeptiert wird, schreibt die Zahl direkt (`after 12s`). Mit Konstanten ist die Modelländerung aus Assignment Kap. 5 aber einfacher.

---

## 5. Oberste Ebene: Bahnuebergang – sechs orthogonale Regionen

Die Steuerung arbeitet vollständig automatisch. Das Statechart `Bahnuebergang` besteht aus **sechs orthogonalen Regionen**. Die Region `Sichtpruefung` enthält zusätzlich einen **zusammengesetzten Zustand** `Sicht_aktiv`. Damit nutzt das Modell **Nebenläufigkeit und Hierarchie**.

**Reihenfolge der Regionen** (= Ausführungsreihenfolge in einem RTC-Schritt, in CREATE über *Region Priority* einstellen):

1. `Sensorsignale`
2. `Belegung`
3. `Sichtpruefung`
4. `Zugampel`
5. `Schranke`
6. `Autoampel`

Warum diese Reihenfolge:
- `Belegung` läuft vor `Zugampel`, damit `Bahnuebergang_frei` im selben Schritt schon aktuell ist.
- `Zugampel` läuft vor `Schranke`, damit beim Ausfahrt-Signal `Zug_Stop_Signal` vor `Schranke_oeffnen` ausgegeben wird.

**Keine History (H/H\*):** Beim Start und nach jeder Zugdurchfahrt sollen alle Regionen in ihrer Grundstellung beginnen. Eine Fortsetzung alter Prüfzustände wäre unsicher.

### 5.0 Gesamtdiagramm

```mermaid
stateDiagram-v2
    state Bahnuebergang {
        [*] --> Durchfahrt_Signal
        Durchfahrt_Signal --> Stop_Signal : Sensor.Einfahrt_Signal / raise Zug_Einfahrt_Signal
        Stop_Signal --> Durchfahrt_Signal : Sensor.Ausfahrt_Signal / raise Zug_Ausfahrt_Signal
        --
        [*] --> Bahnuebergang_leer : / Bahnuebergang_frei = true
        Bahnuebergang_leer --> Bahnuebergang_voll : Sensor.Verkehrsteilnehmer_erkannt / Bahnuebergang_frei = false
        Bahnuebergang_voll --> Bahnuebergang_leer : Sensor.Bahnuebergang_frei_gemeldet / Bahnuebergang_frei = true
        --
        [*] --> Sicht_inaktiv
        Sicht_inaktiv --> Sicht_aktiv : Schranke_ist_unten
        Sicht_aktiv --> Sicht_inaktiv : Zug_Ausfahrt_Signal
        state Sicht_aktiv {
            [*] --> Sicht_pruefen
            Sicht_pruefen --> Sicht_frei : Kamera.Gefahrraum_frei / raise Sichtpruefung_ok
            Sicht_pruefen --> Sicht_Hindernis : Kamera.Hindernis_erkannt
            Sicht_pruefen --> Sicht_Stoerung : after Pruefzeit_max s
            Sicht_Hindernis --> Sicht_pruefen : Sensor.Bahnuebergang_frei_gemeldet
            Sicht_Hindernis --> Sicht_pruefen : after Wiederholzeit s
            Sicht_Stoerung --> Sicht_pruefen : after Wiederholzeit s
            Sicht_frei --> Sicht_Hindernis : Sensor.Verkehrsteilnehmer_erkannt
            Sicht_frei --> Sicht_pruefen : Sensor.Bahnuebergang_frei_gemeldet
        }
        --
        [*] --> Zugampel_rot
        Zugampel_rot --> Freigabe_pruefen : Zug_Einfahrt_Signal
        Freigabe_pruefen --> Zugampel_gruen : Sichtpruefung_ok [Bahnuebergang_frei && Schranke_geschlossen]
        Freigabe_pruefen --> Zugampel_rot : Zug_Ausfahrt_Signal
        Zugampel_gruen --> Freigabe_pruefen : Sensor.Verkehrsteilnehmer_erkannt / raise Zugampel.Zug_Stop_Signal
        Zugampel_gruen --> Zugampel_rot : Zug_Ausfahrt_Signal
        --
        [*] --> Schranke_oben : / Schranke_geschlossen = false
        Schranke_oben --> Schranke_wartet : Zug_Einfahrt_Signal
        Schranke_wartet --> Schranke_senkt : after Vorwarnzeit s
        Schranke_senkt --> Schranke_unten : Schranke.Schranke_unten_erreicht / Schranke_geschlossen = true
        Schranke_unten --> Schranke_hebt : Zug_Ausfahrt_Signal / Schranke_geschlossen = false
        Schranke_hebt --> Schranke_oben : Schranke.Schranke_oben_erreicht
        Schranke_hebt --> Schranke_senkt : Zug_Einfahrt_Signal
        --
        [*] --> Ampel_gruen
        Ampel_gruen --> Ampel_gelb : Zug_Einfahrt_Signal
        Ampel_gelb --> Ampel_rot : after Gelbzeit s
        Ampel_rot --> Ampel_gruen : Schranke_ist_oben
    }
```

> Mermaid zeigt weder Regionsnamen noch Entry-Aktionen noch Prioritäten. Diese stehen vollständig in den Tabellen 6.1–6.6 und gehören in CREATE in den jeweiligen Zustand bzw. die Transition.

---

## 6. Die Regionen im Detail

### 6.1 Region `Sensorsignale` (Ablaufsteuerung) – R1, R5

| Zustand | Bedeutung | entry |
|---|---|---|
| `Durchfahrt_Signal` (initial) | kein Zug im Abschnitt | – |
| `Stop_Signal` | Zug im Abschnitt | – |

| Von | Nach | Kante |
|---|---|---|
| `[*]` | `Durchfahrt_Signal` | – |
| `Durchfahrt_Signal` | `Stop_Signal` | `Sensor.Einfahrt_Signal / raise Zug_Einfahrt_Signal` |
| `Stop_Signal` | `Durchfahrt_Signal` | `Sensor.Ausfahrt_Signal / raise Zug_Ausfahrt_Signal` |

Eine doppelte Einfahrtmeldung in `Stop_Signal` wird verworfen. Damit ist das R1-Kriterium „keine weitere Ausgabe“ erfüllt.

### 6.2 Region `Belegung` (Sicherheitsüberwachung 1) – S1

| Zustand | Bedeutung | entry |
|---|---|---|
| `Bahnuebergang_leer` (initial) | niemand auf dem Übergang | – |
| `Bahnuebergang_voll` | Verkehrsteilnehmer auf dem Übergang | – |

| Von | Nach | Kante |
|---|---|---|
| `[*]` | `Bahnuebergang_leer` | `/ Bahnuebergang_frei = true` |
| `Bahnuebergang_leer` | `Bahnuebergang_voll` | `Sensor.Verkehrsteilnehmer_erkannt / Bahnuebergang_frei = false` |
| `Bahnuebergang_voll` | `Bahnuebergang_leer` | `Sensor.Bahnuebergang_frei_gemeldet / Bahnuebergang_frei = true` |

### 6.3 Region `Sichtpruefung` (Sicherheitsüberwachung 2) – S2a, S2b, R4c *(neu)*

Nachdem die Schranke unten ist, prüft eine Kamera automatisch, ob der Gefahrraum frei ist. Der Belegungssensor (Region `Belegung`) und die Kamera sind **zwei unabhängige Prüfungen** (diversitäre Redundanz). Der Zug erhält nur dann Fahrt, wenn beide „frei“ melden.

| Zustand | Ebene | Bedeutung | entry |
|---|---|---|---|
| `Sicht_inaktiv` (initial) | Region | keine Prüfung nötig (Schranke nicht unten) | – |
| `Sicht_aktiv` | Region, **zusammengesetzt** | Sichtprüfungsphase, solange die Schranke für diesen Zug unten ist | – |
| `Sicht_pruefen` (initial in `Sicht_aktiv`) | in `Sicht_aktiv` | Kamera-Ergebnis abwarten (max. 3 s) | `entry / raise Kamera.Pruefung_starten` |
| `Sicht_frei` | in `Sicht_aktiv` | Gefahrraum per Kamera als frei bestätigt | – |
| `Sicht_Hindernis` | in `Sicht_aktiv` | Hindernis erkannt, Wiederholung abwarten | `entry / raise Meldung.Hindernis_im_Gefahrraum` |
| `Sicht_Stoerung` | in `Sicht_aktiv` | keine Antwort innerhalb der Frist, Wiederholung abwarten | `entry / raise Meldung.Sichtpruefung_Stoerung` |

| Von | Nach | Kante | Prio |
|---|---|---|---|
| `[*]` | `Sicht_inaktiv` | – | |
| `Sicht_inaktiv` | `Sicht_aktiv` | `Schranke_ist_unten` | |
| `Sicht_aktiv` | `Sicht_inaktiv` | `Zug_Ausfahrt_Signal` | |
| `[*]` (in `Sicht_aktiv`) | `Sicht_pruefen` | – | |
| `Sicht_pruefen` | `Sicht_frei` | `Kamera.Gefahrraum_frei / raise Sichtpruefung_ok` | 1 |
| `Sicht_pruefen` | `Sicht_Hindernis` | `Kamera.Hindernis_erkannt` | 2 |
| `Sicht_pruefen` | `Sicht_Stoerung` | `after Pruefzeit_max s` | 3 |
| `Sicht_Hindernis` | `Sicht_pruefen` | `Sensor.Bahnuebergang_frei_gemeldet` | 1 |
| `Sicht_Hindernis` | `Sicht_pruefen` | `after Wiederholzeit s` | 2 |
| `Sicht_Stoerung` | `Sicht_pruefen` | `after Wiederholzeit s` | |
| `Sicht_frei` | `Sicht_Hindernis` | `Sensor.Verkehrsteilnehmer_erkannt` | 1 |
| `Sicht_frei` | `Sicht_pruefen` | `Sensor.Bahnuebergang_frei_gemeldet` | 2 |

**Erklärung der Designentscheidungen:**

- **Hierarchie `Sicht_aktiv`:** Eine einzige Transition `Zug_Ausfahrt_Signal` beendet die Prüfphase aus **jedem** Unterzustand. Ohne den zusammengesetzten Zustand bräuchte man vier gleiche Transitionen.
  - Keiner der Unterzustände reagiert selbst auf `Zug_Ausfahrt_Signal`, es gibt also keinen Prioritätskonflikt zwischen innen und außen.
- **Wiederanlauf (S2b):** `Sicht_Stoerung` kehrt nach `Wiederholzeit` automatisch nach `Sicht_pruefen` zurück. Beim erneuten Betreten wird `Pruefung_starten` wieder gesendet und der 3-s-Timer neu gestartet.
- **Verspätete Antworten werden verworfen:** In `Sicht_Stoerung` gibt es keine Transition für `Kamera.Gefahrraum_frei`. Eine Antwort nach Ablauf der Frist führt also **nicht** zur Freigabe (S2b, Zeitgrenzfall T4).
- **Neue Prüfung nach Frei-Meldung:** Meldet der Belegungssensor wieder „frei“, wird sofort erneut geprüft (aus `Sicht_Hindernis` und aus `Sicht_frei`).
  - Grund: Eine alte Kameraaufnahme ist nach einer Belegung nicht mehr aussagekräftig.
  - Gleichzeitig verhindert das ein Hängenbleiben, falls Kamera und Belegungssensor kurzzeitig unterschiedliche Ergebnisse liefern.
- **Wiederholungen sind unbegrenzt.** Die Zug-Ampel bleibt dabei immer rot (fail-safe), und jede Fehlprüfung wird gemeldet. Für die Fortschrittseigenschaft wird A6 angenommen (höchstens 2 Fehlprüfungen pro Durchfahrt).

### 6.4 Region `Zugampel` – R4, R7, S1

| Zustand | Bedeutung | entry |
|---|---|---|
| `Zugampel_rot` (initial) | Halt, kein Zug angemeldet | `entry / raise Zugampel.Zug_Stop_Signal` |
| `Freigabe_pruefen` | Zug angemeldet, Halt; wartet auf Schranke unten + Übergang frei + Sichtprüfung ok | – |
| `Zugampel_gruen` | Fahrt | `entry / raise Zugampel.Zug_Freigabe_erteilen` |

| Von | Nach | Kante | Prio |
|---|---|---|---|
| `[*]` | `Zugampel_rot` | – | |
| `Zugampel_rot` | `Freigabe_pruefen` | `Zug_Einfahrt_Signal` | |
| `Freigabe_pruefen` | `Zugampel_gruen` | `Sichtpruefung_ok [Bahnuebergang_frei && Schranke_geschlossen]` | 1 |
| `Freigabe_pruefen` | `Zugampel_rot` | `Zug_Ausfahrt_Signal` | 2 |
| `Zugampel_gruen` | `Freigabe_pruefen` | `Sensor.Verkehrsteilnehmer_erkannt / raise Zugampel.Zug_Stop_Signal` | 1 |
| `Zugampel_gruen` | `Zugampel_rot` | `Zug_Ausfahrt_Signal` | 2 |

**Fahrt gibt es nur über eine einzige Kante.** Der Trigger `Sichtpruefung_ok` stellt (c) sicher. Der Guard stellt (a) Schranke unten und (b) Belegung frei sicher. Damit ist R4 vollständig an genau einer Modellstelle umgesetzt. Das ist gut für die Verifikation.

`Freigabe_pruefen → Zugampel_rot` dient nur der Robustheit; nach A3 wird es nie benutzt.

### 6.5 Region `Schranke` – R3, R6

| Zustand | Bedeutung | entry |
|---|---|---|
| `Schranke_oben` (initial) | offen (Endlage oben) | `entry / raise Schranke_ist_oben` |
| `Schranke_wartet` | Vorwarnzeit läuft (12 s) | – |
| `Schranke_senkt` | Motor senkt (6–10 s) | `entry / raise Schranke.Schranke_schliessen` |
| `Schranke_unten` | geschlossen (Endlage unten) | `entry / raise Schranke_ist_unten` |
| `Schranke_hebt` | Motor hebt (6–10 s) | `entry / raise Schranke.Schranke_oeffnen` |

| Von | Nach | Kante | Prio |
|---|---|---|---|
| `[*]` | `Schranke_oben` | `/ Schranke_geschlossen = false` | |
| `Schranke_oben` | `Schranke_wartet` | `Zug_Einfahrt_Signal` | |
| `Schranke_wartet` | `Schranke_senkt` | `after Vorwarnzeit s` | |
| `Schranke_senkt` | `Schranke_unten` | `Schranke.Schranke_unten_erreicht / Schranke_geschlossen = true` | |
| `Schranke_unten` | `Schranke_hebt` | `Zug_Ausfahrt_Signal / Schranke_geschlossen = false` | |
| `Schranke_hebt` | `Schranke_oben` | `Schranke.Schranke_oben_erreicht` | 1 |
| `Schranke_hebt` | `Schranke_senkt` | `Zug_Einfahrt_Signal` | 2 |

`Schranke_hebt → Schranke_senkt` deckt den Grenzfall „Folgezug, während die Schranke noch hochfährt“ ab. Die Auto-Ampel ist dann noch rot, deshalb wird ohne Vorwarnzeit sofort wieder gesenkt. Nach der Endlage folgt wie gewohnt eine neue Sichtprüfung.

### 6.6 Region `Autoampel` – R1, R2, R6

| Zustand | Bedeutung | entry |
|---|---|---|
| `Ampel_gruen` (initial) | Fahrt für Straßenverkehr | `entry / raise Autoampel.Licht_gruen` |
| `Ampel_gelb` | 3 s Übergang | `entry / raise Autoampel.Licht_gelb` |
| `Ampel_rot` | Halt | `entry / raise Autoampel.Licht_rot` |

| Von | Nach | Kante |
|---|---|---|
| `[*]` | `Ampel_gruen` | – |
| `Ampel_gruen` | `Ampel_gelb` | `Zug_Einfahrt_Signal` |
| `Ampel_gelb` | `Ampel_rot` | `after Gelbzeit s` |
| `Ampel_rot` | `Ampel_gruen` | `Schranke_ist_oben` |

---

## 7. Ausführungssemantik

| Thema | Festlegung |
|---|---|
| Ausführungsmodell | `@EventDriven`, Run-to-Completion (RTC): Ein Event wird vollständig verarbeitet, bevor das nächste drankommt. |
| Gleichzeitige Events | Eingehende Events laufen in Ankunftsreihenfolge durch eine Queue, nie zwei im selben Schritt. |
| Interne Events (`raise Zug_Einfahrt_Signal`, `Sichtpruefung_ok`, …) | Sie werden direkt nach dem aktuellen RTC-Schritt verarbeitet, vor dem nächsten externen Event. Im CREATE-Simulator bestätigen. |
| Regionen | feste Reihenfolge 1–6 (Abschnitt 5) |
| Hierarchie | Die Transition von `Sicht_aktiv` und die Transitionen der Unterzustände haben nie denselben Trigger, also gibt es keinen Konflikt. |
| Prioritäten | laut Prio-Spalten; keine gleichzeitig schaltbaren Transitionen mit gleichem Trigger |
| Timer | `after X s` startet beim Betreten des Zustands und wird beim Verlassen gelöscht. Der Timer ist ein Event in der Queue. |
| **Timer und Eingabe im selben Takt** | In der ROS-Integration werden pro Simulationstakt (0,1 s) **zuerst fällige Timer**, dann Sensor-Eingaben verarbeitet. Eine Kamera-Antwort genau bei `Pruefzeit_max` gilt deshalb als **zu spät** (siehe T4b). |
| Nicht behandelte Events | werden verworfen, z. B. eine verspätete `Kamera.Gefahrraum_frei` in `Sicht_Stoerung` oder eine doppelte Einfahrtmeldung |
| Start | `Durchfahrt_Signal`, `Bahnuebergang_leer`, `Sicht_inaktiv`, `Zugampel_rot`, `Schranke_oben`, `Ampel_gruen`; die Entry-Aktionen setzen die Lichter. |
| Wiederanlauf | Nach einer Sichtprüfungs-Störung erfolgt automatisch eine neue Prüfung nach 5 s. Nach einem Neustart der Steuerung wird die Grundstellung ohne History eingenommen. |

---

## 8. Szenarien (Soll-Verhalten, Grundlage für Simulation und Tests)

Für alle Szenarien gilt: Simulationstakt 0,1 s, Schranke 8 s je Richtung, Kamera-Antwort 1 s (wenn nicht anders angegeben). Die Zeit t ist ab `Sensor.Einfahrt_Signal` gezählt.

### T1 – Normalbetrieb (R1–R7)

| t [s] | Eingabe | Zustandswechsel | Ausgabe | prüft |
|---|---|---|---|---|
| 0,0 | `Sensor.Einfahrt_Signal` | `Stop_Signal`; `Ampel_gelb`, `Schranke_wartet`, `Freigabe_pruefen` | `Licht_gelb` | R1 |
| 3,0 | Timer | `Ampel_rot` | `Licht_rot` | R2 |
| 12,0 | Timer | `Schranke_senkt` | `Schranke_schliessen` | R3 |
| 20,0 | `Schranke.Schranke_unten_erreicht` | `Schranke_unten` → `Sicht_aktiv.Sicht_pruefen` | `Kamera.Pruefung_starten` | |
| 21,0 | `Kamera.Gefahrraum_frei` | `Sicht_frei` → `Sichtpruefung_ok` → `Zugampel_gruen` | `Zug_Freigabe_erteilen` | R4, R7 (21 ≤ 25) |
| 72,0 | – | Zug erreicht den BÜ (ohne Halt) | – | A2 |
| 81,0 | `Sensor.Ausfahrt_Signal` | `Durchfahrt_Signal`; `Zugampel_rot`, `Schranke_hebt`, `Sicht_inaktiv` | `Zug_Stop_Signal`, `Schranke_oeffnen` | R5 |
| 89,0 | `Schranke.Schranke_oben_erreicht` | `Schranke_oben` → `Ampel_gruen` | `Licht_gruen` | R6 |

### T2 – Störfall 1: Übergang belegt (S1)

Ein Auto bleibt bei t = −1 s (noch grün) auf dem Übergang liegen und wird bei t = 40 s entfernt.

| t [s] | Eingabe | Erwartung |
|---|---|---|
| −1,0 | `Sensor.Verkehrsteilnehmer_erkannt` | `Bahnuebergang_voll`, `Bahnuebergang_frei = false` |
| 0 … 20 | wie T1 | Schranke unten bei t = 20; Sichtprüfung startet |
| 21,0 | `Kamera.Hindernis_erkannt` | `Sicht_Hindernis`, `Meldung.Hindernis_im_Gefahrraum`; Zug-Ampel **rot** |
| 26,0 → 27,0 / 32,0 → 33,0 / 38,0 → 39,0 | Timer (5 s nach dem Betreten von `Sicht_Hindernis`) → neue Prüfung, Kamera antwortet nach 1 s wieder „Hindernis“ | jedes Mal Meldung, Zug-Ampel **rot** |
| 40,0 | `Sensor.Bahnuebergang_frei_gemeldet` | `Bahnuebergang_leer`; sofort `Sicht_pruefen` mit `Pruefung_starten` |
| 41,0 | `Kamera.Gefahrraum_frei` | `Zugampel_gruen` |
| **Assertion** | | zwischen t = −1 und t = 41 kein `Zug_Freigabe_erteilen` |

### T3 – Störfall 2: Sichtprüfung

- **T3a Hindernis:** Die Kamera erkennt einen Gegenstand, den der Belegungssensor nicht erfasst. Sie meldet „Hindernis“ bis t = 30 und danach „frei“.
  - Erwartung:
    - Prüfung bei 20,0 → „Hindernis“ bei 21,0, Meldung
    - neue Prüfung bei 26,0 → „Hindernis“ bei 27,0, erneute Meldung
    - neue Prüfung bei 32,0 → „frei“ bei 33,0 → `Zug_Freigabe_erteilen` bei **33,0**
  - **Assertion:** vor 33,0 kein Fahrt-Signal, genau 2 Hindernis-Meldungen.
- **T3b Kamera-Ausfall + Wiederanlauf:** Die Kamera antwortet auf die erste Anfrage (t = 20) **nicht**, auf die zweite normal.
  - Erwartung:
    - `Meldung.Sichtpruefung_Stoerung` bei **23,0**
    - neue `Pruefung_starten` bei **28,0**
    - `Gefahrraum_frei` bei 29,0 → `Zug_Freigabe_erteilen` bei **29,0**
  - **Assertion:** zwischen 20 und 29 kein Fahrt-Signal.

### T4 – Zeitlicher Grenzfall: Kamera-Antwort an der Frist `Pruefzeit_max = 3 s`

| Variante | Antwort nach `Pruefung_starten` | Erwartung | Begründung |
|---|---|---|---|
| T4a | 2,9 s | Fahrt bei t = 22,9 | Antwort vor Fristablauf |
| T4b | 3,0 s | **Störung** bei 23,0; Antwort verworfen; neue Prüfung bei 28,0 | Im selben Takt wird erst der Timer verarbeitet, dann die Eingabe (Abschnitt 7). |
| T4c | 3,1 s | **Störung** bei 23,0; Antwort bei 23,1 verworfen | `Sicht_Stoerung` reagiert nicht auf `Gefahrraum_frei` |

### T5 – Grenzfall Folgezug (optional)

Bei t = 85 (Schranke hebt noch) kommt `Sensor.Einfahrt_Signal`.
- Erwartung: `Schranke_hebt → Schranke_senkt` sofort.
- Die Auto-Ampel bleibt rot.
- Nach der Endlage folgt eine neue Sichtprüfung.

---

## 9. Anforderungs-Zuordnung (Traceability)

| Anf. | Modellstelle | UPPAAL-Eigenschaft | Szenario |
|---|---|---|---|
| R1 | `Sensorsignale`: `Durchfahrt_Signal → Stop_Signal`; `Ampel_gruen → Ampel_gelb` | E1 (Plausibilität) | T1 |
| R2 | `Autoampel`: `after Gelbzeit s` | P6 (Zeit) | T1 |
| R3 | `Schranke`: `Schranke_wartet → Schranke_senkt` (`after Vorwarnzeit s`) | P6 (Zeit) | T1 |
| R4 | `Zugampel`: `Freigabe_pruefen → Zugampel_gruen` (Trigger `Sichtpruefung_ok`, Guard) | P1, P2 (Sicherheit) | T1–T4 |
| R5 | `Stop_Signal → Durchfahrt_Signal`; `Zugampel_gruen → Zugampel_rot`; `Schranke_unten → Schranke_hebt` | P4 (Fortschritt) | T1 |
| R6 | `Ampel_rot → Ampel_gruen` (Trigger `Schranke_ist_oben`) | P3 (Sicherheit), P4 | T1, T5 |
| R7 | Summe aus `Vorwarnzeit`, Schließdauer, `Pruefzeit_max` | P5 (Zeit, Beobachter) | T1 |
| S1 | Region `Belegung`; Guard `Bahnuebergang_frei`; `Zugampel_gruen → Freigabe_pruefen` | P1, E2 | T2 |
| S2a | `Sicht_pruefen → Sicht_Hindernis → Sicht_pruefen` | P1, E3 | T3a |
| S2b | `Sicht_pruefen → Sicht_Stoerung` (`after Pruefzeit_max s`) → `Sicht_pruefen` | P1, P7 (Zeit), E4 | T3b, T4a–c |

---

## 10. Übertragung nach UPPAAL

Die Abbildungsregeln sind dieselben wie in [erklaerung_und_naechste_schritte.md](./erklaerung_und_naechste_schritte.md), Kapitel 3:
- Region → Template
- `raise X` → `X!`, Trigger → `X?`
- `after` → Uhr + Invariante + Guard
- Kante mit Empfang **und** Senden → committed Location dazwischen

**Hierarchie in UPPAAL:** UPPAAL kennt keine zusammengesetzten Zustände. `Sicht_aktiv` wird deshalb aufgelöst: Jeder der vier Unterzustände bekommt eine eigene Kante `Zug_Ausfahrt_Signal?` → `Sicht_inaktiv`. Diese Abstraktion in der Doku nennen.

**Zeiteinheit:** In UPPAAL ist 1 Zeiteinheit = 1 s. Die Zeitgrenze T4 (2,9 / 3,0 / 3,1 s) wird deshalb **nur in der Simulation** geprüft. In UPPAAL wird gezeigt, dass Antworten mit `k > PRUEFZEIT_MAX` nie zu einer Freigabe führen (P1 gilt trotz verspäteter Kamera).

### Globale Deklarationen (Skizze)

```c
const int GELBZEIT = 3;
const int VORWARNZEIT = 12;
const int PRUEFZEIT_MAX = 3;
const int WIEDERHOLZEIT = 5;
const int MAX_FEHLPRUEFUNGEN = 2;   // Annahme A6

broadcast chan Einfahrt_Signal, Ausfahrt_Signal, Verkehrsteilnehmer_erkannt, Bahnuebergang_frei_gemeldet;
broadcast chan Schranke_unten_erreicht, Schranke_oben_erreicht, Schranke_schliessen, Schranke_oeffnen;
broadcast chan Pruefung_starten, Gefahrraum_frei, Hindernis_erkannt;
broadcast chan Hindernis_im_Gefahrraum, Sichtpruefung_Stoerung;
broadcast chan Zug_Einfahrt_Signal, Zug_Ausfahrt_Signal, Schranke_ist_unten, Schranke_ist_oben, Sichtpruefung_ok;
broadcast chan Licht_gruen, Licht_gelb, Licht_rot, Zug_Freigabe_erteilen, Zug_Stop_Signal;

bool Bahnuebergang_frei = true;
bool Schranke_geschlossen = false;
bool belegt = false;          // tatsaechlicher Zustand der Umgebung
bool zug_gruen = false;       // Zug "sieht" die Zug-Ampel
bool auto_gruen = true;       // Verkehr "sieht" die Auto-Ampel
int  fehlpruefungen = 0;      // pro Zugdurchfahrt
```

### Umgebungs-Templates

| Template | Locations (Invariante) | Kanten |
|---|---|---|
| `Zug` | `Fern`, `Annaeherung` (`x <= 58`), `Halt_vor_Signal`, `Im_Bahnuebergang` (`x <= 15`) | `Fern → Annaeherung: Einfahrt_Signal!, x = 0`; `Annaeherung → Im_Bahnuebergang: x >= 58 && zug_gruen, x = 0`; `Annaeherung → Halt_vor_Signal: x >= 58 && !zug_gruen`; `Halt_vor_Signal → Im_Bahnuebergang: zug_gruen, x = 0`; `Im_Bahnuebergang → Fern: x >= 9, Ausfahrt_Signal!, fehlpruefungen = 0` |
| `Motor` | `Oben`, `Senkt` (`y <= 10`), `Unten`, `Hebt` (`y <= 10`) | `Oben → Senkt: Schranke_schliessen?, y = 0`; `Senkt → Unten: y >= 6, Schranke_unten_erreicht!`; `Unten → Hebt: Schranke_oeffnen?, y = 0`; `Hebt → Oben: y >= 6, Schranke_oben_erreicht!`; `Hebt → Senkt: Schranke_schliessen?, y = 0` |
| `Verkehr` | `Frei`, `Belegt` (`z <= 10`), `Liegenbleiber` (`z <= 60`) | `Frei → Belegt: auto_gruen, Verkehrsteilnehmer_erkannt!, belegt = true, z = 0`; `Belegt → Frei: Bahnuebergang_frei_gemeldet!, belegt = false`; `Belegt → Liegenbleiber: z = 0`; `Liegenbleiber → Frei: Bahnuebergang_frei_gemeldet!, belegt = false` |
| `Kamera` | `Bereit`, `Prueft` (`k <= 4`) | `Bereit → Prueft: Pruefung_starten?, k = 0`; `Prueft → Bereit: k >= 1 && !belegt, Gefahrraum_frei!`; `Prueft → Bereit: k >= 1 && belegt, Hindernis_erkannt!`; `Prueft → Bereit: fehlpruefungen < MAX_FEHLPRUEFUNGEN, fehlpruefungen++` (Ausfall, keine Antwort) |

Die Kamera darf bis `k = 4 > PRUEFZEIT_MAX` antworten. Damit sind **verspätete Antworten** im Modell enthalten.

### Beobachter für Zeiteigenschaften

| Template | Kanten |
|---|---|
| `Beob_Sicht` | `Idle → Messen: Pruefung_starten?, b = 0`; `Messen → Idle: Sichtpruefung_ok?`; `Messen → Idle: Hindernis_im_Gefahrraum?`; `Messen → Idle: Sichtpruefung_Stoerung?` |
| `Beob_Freigabe` | `Idle → Messen: Zug_Einfahrt_Signal?, f = 0`; `Messen → Idle: Zug_Freigabe_erteilen?`; Abbruch bei Störung (R7 gilt nur im Normalbetrieb): `Messen → Idle: Hindernis_im_Gefahrraum?` und `Messen → Idle: Sichtpruefung_Stoerung?` |
| `Beob_Schranke` | `Idle → Messen: Zug_Einfahrt_Signal?, s = 0`; `Messen → Idle: Schranke_schliessen?` |

### Abfragen

| ID | Art | Anf. | Abfrage |
|---|---|---|---|
| P1 | Sicherheit | R4, S1, S2 | `A[] (Zugampel.Zugampel_gruen imply (Motor.Unten && Bahnuebergang_frei && Sichtpruefung.Sicht_frei))` |
| P2 | Sicherheit | R4 | `A[] not (Zug.Im_Bahnuebergang && belegt)` |
| P3 | Sicherheit | R6 | `A[] not (Autoampel.Ampel_gruen && !Motor.Oben)` |
| P4 | Fortschritt | R5, R6 | `Zug.Im_Bahnuebergang --> Autoampel.Ampel_gruen` |
| P5 | Zeit | R7 | `A[] (Beob_Freigabe.Messen imply Beob_Freigabe.f <= 25)` |
| P6 | Zeit | R3 | `A[] (Beob_Schranke.Messen imply Beob_Schranke.s <= VORWARNZEIT)` |
| P7 | Zeit | S2b | `A[] (Beob_Sicht.Messen imply Beob_Sicht.b <= PRUEFZEIT_MAX)` |
| P8 | Fortschritt | R4, S2 | `Zug.Halt_vor_Signal --> Zug.Im_Bahnuebergang` (unter A6, A7) |
| P9 | Deadlock | – | `A[] not deadlock` |
| E1–E4 | Plausibilität | – | `E<> Zug.Im_Bahnuebergang`, `E<> Verkehr.Liegenbleiber && Zugampel.Freigabe_pruefen`, `E<> Sichtpruefung.Sicht_Hindernis`, `E<> Sichtpruefung.Sicht_Stoerung` |

**Gegenbeispiel-Variante** (Assignment Kap. 3):
1. Kopie anlegen und in `Zugampel` den Guard `Bahnuebergang_frei && Schranke_geschlossen` entfernen; nur der Trigger `Sichtpruefung_ok?` bleibt.
2. P1 bzw. P2 schlägt fehl, wenn die Kamera „frei“ meldet, der Belegungssensor aber zuerst einen Verkehrsteilnehmer erkennt (Trace).
3. Guard wieder einsetzen und P1/P2 erneut prüfen.
4. Beide Modelldateien abgeben.

> Hinweis zu P5: Der Beobachter bricht die Messung bei jeder Störungsmeldung ab. Damit wird die 25-s-Frist nur im Normalbetrieb geprüft, genau wie R7 es formuliert. Ein Verkehrsteilnehmer, der den Übergang innerhalb von 10 s räumt (A7), ist vor dem Prüfzeitpunkt (t ≥ 18 s) wieder weg und stört die Messung nicht.

---

## 11. Übertragung nach ROS (generierter Code + Simulation)

- **Code-Generierung:** `.sgen` für Python (`rclpy`) oder C++ (`rclcpp`) → `src-gen/`, nie von Hand ändern.
- **Node `bahnuebergang_steuerung`** (handgeschrieben, nur Integration):
  - Topics → in events:
    - `/sensor/einfahrt`, `/sensor/ausfahrt`, `/sensor/belegt`, `/sensor/frei`
    - `/kamera/ergebnis` (`frei` | `hindernis`)
    - `/schranke/endlage` (`unten` | `oben`)
  - out events → Topics: `/autoampel/licht`, `/zugampel/signal`, `/schranke/befehl`, `/kamera/pruefung_starten`, `/meldung`.
  - Timer-Service für `after`: ROS-Timer auf **Simulationszeit** (`use_sim_time`). Pro Takt erst Timer, dann Eingaben (Abschnitt 7).
  - Single-Threaded Executor, damit RTC erhalten bleibt.
- **Node `umgebung_sim`** (handgeschrieben):
  - Zug: Position, 100 km/h, hält bei roter Zug-Ampel.
  - Schranke: Winkel 90° → 0° in 8 s.
  - Verkehrsteilnehmer: Liegenbleiber per Parameter.
  - **Kamera:** antwortet nach `kamera_antwortzeit` (Parameter, Standard 1,0 s) mit `frei`/`hindernis` je nach Belegung; `kamera_ausfall: [1]` lässt z. B. die 1. Anfrage unbeantwortet.
- **Szenarien** als Launch-Parameter: T1, T2, T3a, T3b, T4a–c (`kamera_antwortzeit = 2.9 | 3.0 | 3.1`), optional T5.
  - Aufzeichnen mit `rosbag`.
  - Auswerten mit Python-Assertions gegen die Akzeptanzkriterien aus Abschnitt 1, plus Plot über die Zeit (Schrankenwinkel, Ampeln, Zugposition, Meldungen).

---

## 12. Änderungen gegenüber v1 (`statecharts_vollstaendig.md`)

| Bereich | v1 | v2 |
|---|---|---|
| Anforderungen | ohne Akzeptanzkriterien | R1–R7, S1, S2a/b mit messbaren Kriterien und Toleranzen |
| Vorwarnzeit | 20 s | **12 s** (3 s Gelb + 9 s Räumzeit; realistischer, durch R7 begründet) |
| Neue Zeitparameter | – | `Pruefzeit_max = 3 s`, `Wiederholzeit = 5 s` |
| Annahmen | allgemein | A1–A8 mit konkreten Werten (Geschwindigkeit, Abstände, Schließdauer, Kamera) |
| Störfall 2 | Schranken-Timeout (Erweiterung) | **Sichtprüfung per Kamera** (Hindernis + Ausfall + Wiederanlauf); Schranken-Timeout entfernt |
| Regionen | 5 | **6** (neu: `Sichtpruefung` mit zusammengesetztem Zustand `Sicht_aktiv`) |
| Zug-Freigabe | `Schranke_ist_unten [Bahnuebergang_frei]` oder `Bahnuebergang_frei_gemeldet [Schranke_geschlossen]` | genau eine Kante: `Sichtpruefung_ok [Bahnuebergang_frei && Schranke_geschlossen]` |
| Interfaces | Sensor, Schranke, Autoampel, Zugampel | + `Kamera`, + `Meldung` |
| Szenarien | Normalablauf + Grenzfälle in Textform | T1–T5 mit Zeitpunkten, Erwartung und Assertions |
| UPPAAL | 3 Umgebungs-Templates, P1–P6 | + `Kamera`, Liegenbleiber, 3 Beobachter, P1–P9, E1–E4 |
