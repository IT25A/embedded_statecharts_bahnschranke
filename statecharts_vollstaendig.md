# Bahnübergang – vollständige Statecharts (itemis CREATE) und Vorlage für UPPAAL/ROS

> Grundlage: `Anforderunge.md` (R1–R6, S1), `assignment.md`, Notation laut `LösungStateChart.pdf` und Vorlesung.
> Die Namen aus `statecharts_simple.md` (z. B. `Ampel_rot`, `Zugampel_gruen`, `Schranke_unten`, `Stop_Signal`, `Durchfahrt_Signal`, `Bahnuebergang_leer/voll`, `Zug_Einfahrt_Signal`, `Schranke_schliessen`, `Freigabe_pruefen`) wurden beibehalten. Umlaute wurden ersetzt (`ü` → `ue`), weil CREATE sie in Bezeichnern nicht erlaubt.

---

## 0. Notationsregeln (so wie der Prof sie verlangt)

| Regel | Umsetzung in diesem Modell |
|---|---|
| Nur `@EventDriven` | steht als erste Zeile im Definitionsbereich |
| Definitionsbereich und Modellbereich sind getrennt | Abschnitt 2 ist der Definitionsbereich, Abschnitte 3–4 sind der Modellbereich |
| Member gehören zu Interfaces und werden mit Punkt-Notation angesprochen | `Sensor.Einfahrt_Signal`, `Schranke.Schranke_schliessen`, … |
| `in event` nur als Trigger, `out event` nur mit `raise` | Sensoren und Endlagen sind `in`, Lampen, Motor und Meldungen sind `out` |
| **Jede** Transition zwischen Zuständen hat einen Trigger (Event oder `after`) | Es gibt keine Transition, die nur einen Guard hat |
| Guards enthalten nur Variablen, keine Events | `[Bahnuebergang_frei]`, `[Schranke_geschlossen]` |
| Entry-Transitionen haben nur Effekte und initialisieren Variablen | `/ Bahnuebergang_frei = true`, `/ Schranke_geschlossen = false` |
| Kantenbeschriftung `Trigger [Guard] / Effekt` | durchgängig verwendet |

**Hausregel für dieses Modell:**
- Aktor-Ausgaben (Lampen, Motor) stehen als `entry`-Aktion im Zustand (Moore-Stil: der Zustand bestimmt die Ausgabe).
- Interne Broadcasts und Variablenänderungen stehen an der Transition.

---

## 1. Gesamtsystemübersicht (Architektur)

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
        Endlage["Endlagenschalter Schranke"]
    end

    subgraph Steuerung["Statechart Bahnuebergang (itemis CREATE, generierter Code)"]
        direction TB
        Sensorsignale["Region Sensorsignale<br/>(Ablaufsteuerung)"]
        BelegungR["Region Belegung<br/>(Sicherheitsueberwachung)"]
        Zugampel["Region Zugampel"]
        Schranke["Region Schranke"]
        Autoampel["Region Autoampel"]
    end

    subgraph Aktoren
        Autolicht["Auto-Ampel-Licht"]
        Zuglicht["Zug-Ampel / Signal"]
        Motor["Schrankenmotor"]
    end

    Zug -->|"faehrt ein"| Einfahrt
    Zug -->|"vollstaendig ausgefahren"| Ausfahrt
    Verkehr -->|"steht auf / verlaesst Uebergang"| Belegung
    Motor -->|"Endlage erreicht"| Endlage

    Einfahrt -->|"Sensor.Einfahrt_Signal"| Sensorsignale
    Ausfahrt -->|"Sensor.Ausfahrt_Signal"| Sensorsignale
    Belegung -->|"Sensor.Verkehrsteilnehmer_erkannt<br/>Sensor.Bahnuebergang_frei_gemeldet"| BelegungR
    Endlage -->|"Schranke.Schranke_unten_erreicht<br/>Schranke.Schranke_oben_erreicht"| Schranke

    Sensorsignale -.->|"Zug_Einfahrt_Signal / Zug_Ausfahrt_Signal (Broadcast)"| Zugampel
    Sensorsignale -.->|"Broadcast"| Schranke
    Sensorsignale -.->|"Broadcast"| Autoampel
    BelegungR -.->|"var Bahnuebergang_frei"| Zugampel
    Schranke -.->|"Schranke_ist_unten / var Schranke_geschlossen"| Zugampel
    Schranke -.->|"Schranke_ist_oben"| Autoampel

    Autoampel -->|"Autoampel.Licht_gruen/gelb/rot"| Autolicht
    Zugampel -->|"Zugampel.Zug_Freigabe_erteilen<br/>Zugampel.Zug_Stop_Signal"| Zuglicht
    Schranke -->|"Schranke.Schranke_schliessen<br/>Schranke.Schranke_oeffnen"| Motor

    Autolicht -->|"Rueckwirkung: Verkehr haelt / faehrt"| Verkehr
    Zuglicht -->|"Rueckwirkung: Zug haelt / faehrt"| Zug
```

**Systemgrenze**
- Die Steuerung umfasst das Statechart, also den generierten Code.
- Zur Umgebung gehören: Zug, Verkehrsteilnehmer, Sensoren und Aktor-Hardware. In der Simulation sind sie handgeschrieben.
- Die Steuerung arbeitet **vollständig automatisch**. Eine manuelle Überschreibung bzw. ein Handbetrieb (früher S2) ist nicht vorgesehen.
- Bewusst nicht betrachtet werden: Betriebszentrale, Fahrdienstleitung und Stellwerk, mehrere Gleise und mehrere Züge gleichzeitig im Abschnitt, Bremskurven sowie Störungen an Sensoren und Motor. Die Störungen kommen erst in Abschnitt 8 dazu.

### Schnittstellen

| Event / Variable | Richtung | Von → Nach | Daten / Einheit | Bedeutung |
|---|---|---|---|---|
| `Sensor.Einfahrt_Signal` | in | Einfahrtsensor → Steuerung | – | Zug fährt in den Abschnitt ein (R1) |
| `Sensor.Ausfahrt_Signal` | in | Ausfahrtsensor → Steuerung | – | Zug hat den Abschnitt vollständig verlassen (R5) |
| `Sensor.Verkehrsteilnehmer_erkannt` | in | Belegungssensor → Steuerung | – | Jemand steht auf dem Übergang (S1) |
| `Sensor.Bahnuebergang_frei_gemeldet` | in | Belegungssensor → Steuerung | – | Der Übergang ist wieder frei |
| `Schranke.Schranke_unten_erreicht` | in | Endlagenschalter → Steuerung | – | Schranke ist vollständig unten |
| `Schranke.Schranke_oben_erreicht` | in | Endlagenschalter → Steuerung | – | Schranke ist vollständig oben |
| `Schranke.Schranke_schliessen` | out | Steuerung → Motor | – | Befehl: Schranke senken |
| `Schranke.Schranke_oeffnen` | out | Steuerung → Motor | – | Befehl: Schranke heben |
| `Autoampel.Licht_gruen/gelb/rot` | out | Steuerung → Auto-Ampel | – | Lampe schalten |
| `Zugampel.Zug_Freigabe_erteilen` | out | Steuerung → Zug-Ampel | – | Zug-Ampel grün (R4) |
| `Zugampel.Zug_Stop_Signal` | out | Steuerung → Zug-Ampel | – | Zug-Ampel rot |
| `Vorwarnzeit` | const | intern | 20 s | Wartezeit vor dem Senken der Schranke (R3) |
| `Gelbzeit` | const | intern | 3 s | Dauer von Gelb an der Auto-Ampel (R2) |
| `Bahnuebergang_frei` | var | intern | boolean | `true`, wenn niemand auf dem Übergang steht |
| `Schranke_geschlossen` | var | intern | boolean | `true`, solange die Schranke unten ist (Endlage bestätigt) |

---

## 2. Definitionsbereich (direkt in CREATE einfügbar)

```
@EventDriven

interface Sensor:
    in event Einfahrt_Signal
    in event Ausfahrt_Signal
    in event Verkehrsteilnehmer_erkannt
    in event Bahnuebergang_frei_gemeldet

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

internal:
    event Zug_Einfahrt_Signal
    event Zug_Ausfahrt_Signal
    event Schranke_ist_unten
    event Schranke_ist_oben
    var Bahnuebergang_frei : boolean
    var Schranke_geschlossen : boolean
    const Vorwarnzeit : integer = 20
    const Gelbzeit : integer = 3
```

> Falls eure CREATE-Version `after Vorwarnzeit s` nicht akzeptiert, schreibt direkt `after 20s` bzw. `after 3s`. Mit der Konstante ist die Modelländerung aus Kapitel 5 des Assignments allerdings einfacher, weil man den Wert nur an einer Stelle ändern muss.

---

## 3. Oberste Ebene: Bahnuebergang

Die Steuerung läuft **vollständig automatisch**. Es gibt keinen Hand- oder Sonderbetrieb. Das Statechart `Bahnuebergang` besteht deshalb direkt aus fünf **orthogonalen Regionen**. Die Nebenläufigkeit ist hier die fachlich sinnvolle Strukturierung: Ampeln, Schranke und Überwachung arbeiten gleichzeitig. Eine zusätzliche Hierarchieebene ist nicht nötig.

**Designentscheidung: keine History (H/H\*).** Es gibt keinen Zustand, der verlassen und später wieder betreten wird. Beim Start befindet sich jede Region in ihrer Grundstellung.

---

## 4. Bahnuebergang – fünf orthogonale Regionen

Die Reihenfolge der Regionen ist zugleich die Ausführungsreihenfolge in einem RTC-Schritt. In CREATE legt man sie über die Region-Priorität bzw. die Anordnung fest.

1. `Sensorsignale` (Ablaufsteuerung)
2. `Belegung` (Sicherheitsüberwachung)
3. `Zugampel`
4. `Schranke`
5. `Autoampel`

`Belegung` steht vor `Zugampel`, damit die Variable `Bahnuebergang_frei` schon aktualisiert ist. `Zugampel` steht vor `Schranke`, damit `Zug_Stop_Signal` vor `Schranke_oeffnen` ausgegeben wird.

### 4.0 Gesamtdiagramm Bahnuebergang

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
        [*] --> Zugampel_rot
        Zugampel_rot --> Freigabe_pruefen : Zug_Einfahrt_Signal
        Freigabe_pruefen --> Zugampel_gruen : Schranke_ist_unten [Bahnuebergang_frei]
        Freigabe_pruefen --> Zugampel_gruen : Sensor.Bahnuebergang_frei_gemeldet [Schranke_geschlossen]
        Zugampel_gruen --> Freigabe_pruefen : Sensor.Verkehrsteilnehmer_erkannt / raise Zugampel.Zug_Stop_Signal
        Zugampel_gruen --> Zugampel_rot : Zug_Ausfahrt_Signal
        Freigabe_pruefen --> Zugampel_rot : Zug_Ausfahrt_Signal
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

> Mermaid kann keine Regionsnamen und keine entry-Aktionen darstellen. Beides steht in den Tabellen 4.1–4.5. Beim Nachbau in CREATE die entry-Aktionen in das Textfeld des jeweiligen Zustands schreiben.

### 4.1 Region `Sensorsignale` (Ablaufsteuerung, R1, R5)

Die Region filtert die Sensorsignale. Doppelte Einfahrt-Events werden ignoriert. Erkannte Ein- und Ausfahrten verteilt sie als **Broadcast** an alle anderen Regionen.

| Zustand | Bedeutung | entry |
|---|---|---|
| `Durchfahrt_Signal` (initial) | Kein Zug im Abschnitt, Straße frei | – |
| `Stop_Signal` | Zug angemeldet bzw. im Abschnitt | – |

| Von | Nach | Kante |
|---|---|---|
| `[*]` | `Durchfahrt_Signal` | – |
| `Durchfahrt_Signal` | `Stop_Signal` | `Sensor.Einfahrt_Signal / raise Zug_Einfahrt_Signal` |
| `Stop_Signal` | `Durchfahrt_Signal` | `Sensor.Ausfahrt_Signal / raise Zug_Ausfahrt_Signal` |

### 4.2 Region `Belegung` (Sicherheitsüberwachung, S1)

| Zustand | Bedeutung | entry |
|---|---|---|
| `Bahnuebergang_leer` (initial) | niemand auf dem Übergang | – |
| `Bahnuebergang_voll` | Verkehrsteilnehmer auf dem Übergang | – |

| Von | Nach | Kante |
|---|---|---|
| `[*]` | `Bahnuebergang_leer` | `/ Bahnuebergang_frei = true` |
| `Bahnuebergang_leer` | `Bahnuebergang_voll` | `Sensor.Verkehrsteilnehmer_erkannt / Bahnuebergang_frei = false` |
| `Bahnuebergang_voll` | `Bahnuebergang_leer` | `Sensor.Bahnuebergang_frei_gemeldet / Bahnuebergang_frei = true` |

### 4.3 Region `Zugampel` (R4, S1)

| Zustand | Bedeutung | entry |
|---|---|---|
| `Zugampel_rot` (initial) | Zug-Ampel rot, kein Zug angemeldet | `entry / raise Zugampel.Zug_Stop_Signal` |
| `Freigabe_pruefen` | Zug angemeldet, Ampel bleibt rot; es wird auf „Schranke unten UND Übergang frei“ gewartet | – |
| `Zugampel_gruen` | Fahrfreigabe für den Zug | `entry / raise Zugampel.Zug_Freigabe_erteilen` |

| Von | Nach | Kante | Prio |
|---|---|---|---|
| `[*]` | `Zugampel_rot` | – | |
| `Zugampel_rot` | `Freigabe_pruefen` | `Zug_Einfahrt_Signal` | |
| `Freigabe_pruefen` | `Zugampel_gruen` | `Schranke_ist_unten [Bahnuebergang_frei]` | 1 |
| `Freigabe_pruefen` | `Zugampel_gruen` | `Sensor.Bahnuebergang_frei_gemeldet [Schranke_geschlossen]` | 2 |
| `Freigabe_pruefen` | `Zugampel_rot` | `Zug_Ausfahrt_Signal` | 3 |
| `Zugampel_gruen` | `Freigabe_pruefen` | `Sensor.Verkehrsteilnehmer_erkannt / raise Zugampel.Zug_Stop_Signal` | 1 |
| `Zugampel_gruen` | `Zugampel_rot` | `Zug_Ausfahrt_Signal` | 2 |

Die zwei Transitionen nach `Zugampel_gruen` decken beide Reihenfolgen ab:
- Die Schranke kommt unten an, während der Übergang schon frei ist (Normalfall).
- Der Übergang wird frei, während die Schranke schon unten ist (S1-Fall).

Genau dafür war im alten Modell der unzulässige Guard ohne Trigger `Schranke_unten && Bahnuebergang_leer` gedacht.

`Freigabe_pruefen → Zugampel_rot` dient nur der Robustheit: Es verhindert, dass die Region hängen bleibt, falls eine Ausfahrt ohne Freigabe gemeldet wird. Nach der Annahme „Lokführer hält sich an die EBO“ kommt das nicht vor.

### 4.4 Region `Schranke` (R3, R6)

| Zustand | Bedeutung | entry / exit |
|---|---|---|
| `Schranke_oben` (initial) | Schranke offen (Endlage oben) | `entry / raise Schranke_ist_oben` |
| `Schranke_wartet` | Vorwarnzeit läuft (20 s) | – |
| `Schranke_senkt` | Motor senkt | `entry / raise Schranke.Schranke_schliessen` |
| `Schranke_unten` | Schranke geschlossen (Endlage unten bestätigt) | `entry / raise Schranke_ist_unten` |
| `Schranke_hebt` | Motor hebt | `entry / raise Schranke.Schranke_oeffnen` |

| Von | Nach | Kante | Prio |
|---|---|---|---|
| `[*]` | `Schranke_oben` | `/ Schranke_geschlossen = false` | |
| `Schranke_oben` | `Schranke_wartet` | `Zug_Einfahrt_Signal` | |
| `Schranke_wartet` | `Schranke_senkt` | `after Vorwarnzeit s` | |
| `Schranke_senkt` | `Schranke_unten` | `Schranke.Schranke_unten_erreicht / Schranke_geschlossen = true` | |
| `Schranke_unten` | `Schranke_hebt` | `Zug_Ausfahrt_Signal / Schranke_geschlossen = false` | |
| `Schranke_hebt` | `Schranke_oben` | `Schranke.Schranke_oben_erreicht` | 1 |
| `Schranke_hebt` | `Schranke_senkt` | `Zug_Einfahrt_Signal` | 2 |

`Schranke_hebt → Schranke_senkt` deckt den Grenzfall ab, dass ein Folgezug kommt, während die Schranke noch hochfährt. Die Auto-Ampel ist dann noch rot, deshalb wird ohne Vorwarnzeit sofort wieder gesenkt.

### 4.5 Region `Autoampel` (R2, R6)

| Zustand | Bedeutung | entry |
|---|---|---|
| `Ampel_gruen` (initial) | Autos dürfen fahren | `entry / raise Autoampel.Licht_gruen` |
| `Ampel_gelb` | Übergangsphase (3 s) | `entry / raise Autoampel.Licht_gelb` |
| `Ampel_rot` | Autos müssen halten | `entry / raise Autoampel.Licht_rot` |

| Von | Nach | Kante |
|---|---|---|
| `[*]` | `Ampel_gruen` | – |
| `Ampel_gruen` | `Ampel_gelb` | `Zug_Einfahrt_Signal` |
| `Ampel_gelb` | `Ampel_rot` | `after Gelbzeit s` |
| `Ampel_rot` | `Ampel_gruen` | `Schranke_ist_oben` |

Die Auto-Ampel wird erst grün, wenn die Schranke ihre **obere Endlage gemeldet** hat und nicht schon beim Ausfahrt-Signal. Das ist sicherer als eine wörtliche Umsetzung von R6, weil sonst Autos unter eine noch hochfahrende Schranke fahren würden. Diese Abweichung in der Doku begründen.

---

## 5. Ausführungssemantik (für die Doku, Assignment Kap. 2.3)

| Thema | Festlegung |
|---|---|
| Ausführungsmodell | `@EventDriven`, Run-to-Completion (RTC): Ein eingehendes Event wird vollständig abgearbeitet, bevor das nächste verarbeitet wird. |
| Gleichzeitige Events | Eingehende Events werden in Ankunftsreihenfolge in einer Queue abgearbeitet. Es gibt nie zwei Events im selben Schritt. |
| Interne Events (`raise Zug_Einfahrt_Signal` …) | Sie kommen in die interne Queue und werden **direkt nach dem aktuellen RTC-Schritt** verarbeitet, vor dem nächsten `in event`. Im CREATE-Simulator nachprüfen und in der Doku festhalten. |
| Regionen | Alle aktiven Regionen reagieren im selben RTC-Schritt auf das Event, in der festen Reihenfolge aus Abschnitt 4. |
| Prioritäten | Bei mehreren Ausgängen aus einem Zustand gilt die Nummer in der Prio-Spalte. Gleiche Trigger kommen nicht vor; es gibt also keinen Nichtdeterminismus. |
| Timer | `after X s` startet beim Betreten des Zustands und wird beim Verlassen gelöscht. Der Timer ist ein Event wie jedes andere und läuft durch die Queue. |
| Nicht behandelte Events | Sie werden verworfen, z. B. `Sensor.Einfahrt_Signal` in `Stop_Signal` oder `Zug_Einfahrt_Signal` in `Schranke_unten`. |
| Start | Grundstellung: `Durchfahrt_Signal`, `Bahnuebergang_leer`, `Zugampel_rot`, `Schranke_oben`, `Ampel_gruen`. Die Entry-Aktionen geben die Ausgangslichter aus. |
| Wiederanlauf | Nach einem Neustart der Steuerung werden alle Regionen in der Grundstellung betreten, ohne History (siehe Abschnitt 3). |

---

## 6. Normalablauf als Szenario (Soll-Verhalten)

Annahme: Der Schrankenmotor braucht 6 s für jede Richtung.

| t [s] | Eingabe | Zustandswechsel | Ausgaben |
|---|---|---|---|
| 0 | `Sensor.Einfahrt_Signal` | `Durchfahrt_Signal → Stop_Signal`; Broadcast `Zug_Einfahrt_Signal`: `Ampel_gruen → Ampel_gelb`, `Schranke_oben → Schranke_wartet`, `Zugampel_rot → Freigabe_pruefen` | `Licht_gelb` |
| 3 | `after Gelbzeit` | `Ampel_gelb → Ampel_rot` | `Licht_rot` |
| 20 | `after Vorwarnzeit` | `Schranke_wartet → Schranke_senkt` | `Schranke_schliessen` |
| 26 | `Schranke.Schranke_unten_erreicht` | `Schranke_senkt → Schranke_unten`; dann `Schranke_ist_unten`: `Freigabe_pruefen → Zugampel_gruen` | `Zug_Freigabe_erteilen` |
| 40 | `Sensor.Ausfahrt_Signal` | `Stop_Signal → Durchfahrt_Signal`; Broadcast `Zug_Ausfahrt_Signal`: `Zugampel_gruen → Zugampel_rot`, `Schranke_unten → Schranke_hebt` | `Zug_Stop_Signal`, `Schranke_oeffnen` |
| 46 | `Schranke.Schranke_oben_erreicht` | `Schranke_hebt → Schranke_oben`; dann `Schranke_ist_oben`: `Ampel_rot → Ampel_gruen` | `Licht_gruen` |

**Grenzfall S1:** Bei t = 22 kommt `Sensor.Verkehrsteilnehmer_erkannt`, bei t = 35 `Sensor.Bahnuebergang_frei_gemeldet`.
- Bei t = 26 bleibt die Zug-Ampel in `Freigabe_pruefen` (Guard `Bahnuebergang_frei` ist false).
- Erst bei t = 35 schaltet sie nach `Zugampel_gruen`.

**Grenzfall Folgezug:** Bei t = 43 kommt `Sensor.Einfahrt_Signal`. Dann gilt `Schranke_hebt → Schranke_senkt`, und die Auto-Ampel bleibt rot.

---

## 7. Anforderungs-Zuordnung (Traceability-Grundlage)

| Anf. | Modellstelle | UPPAAL-Eigenschaft (Vorschlag) | Szenario |
|---|---|---|---|
| R1 | `Sensorsignale`: `Durchfahrt_Signal → Stop_Signal` mit `raise Zug_Einfahrt_Signal` | Plausibilität `E<> Stop_Signal` | T1 Normal |
| R2 | `Autoampel`: `Ampel_gruen → Ampel_gelb → Ampel_rot` (`after Gelbzeit s`) | zeitbeschränkt: rot spätestens 3 s nach Einfahrt | T1, T4 Zeitgrenze |
| R3 | `Schranke`: `Schranke_wartet → Schranke_senkt` (`after Vorwarnzeit s`) | zeitbeschränkt: Schliessbefehl genau nach 20 s | T1, T4 |
| R4 | `Zugampel`: `Freigabe_pruefen → Zugampel_gruen` mit Guards | Sicherheit: Zug-Ampel grün ⇒ Schranke unten ∧ Übergang frei | T1 |
| R5 | `Sensorsignale`: `Stop_Signal → Durchfahrt_Signal` mit `raise Zug_Ausfahrt_Signal` | Fortschritt: Ausfahrt ⇝ Schranke oben | T1 |
| R6 | `Schranke_unten → Schranke_hebt`, `Ampel_rot → Ampel_gruen` | Fortschritt: Zug im Übergang ⇝ Auto-Ampel grün | T1 |
| S1 | `Belegung` + Guard `[Bahnuebergang_frei]`, `Zugampel_gruen → Freigabe_pruefen` | Sicherheit: niemals Zug im Übergang ∧ Übergang belegt | T2 |

---

## 8. Erweiterung für Störfälle (wenn ihr sie später ergänzt)

Das Assignment verlangt mindestens zwei Stör- oder Grenzfälle. S1 (Übergang belegt) ist schon enthalten. Als zweiten Störfall bietet sich ein **Schranken-Timeout** an. Er ist klein, gut in UPPAAL prüfbar und deckt den ersten Teil von S1 („Schranke weist Störung auf“) ab.

- Neue Variable: `const Schliesszeit_max : integer = 10`
- Neues out event im Interface `Schranke`: `out event Schranke_Stoerung_gemeldet`
- Neuer Zustand in der Region `Schranke`: `Schranke_Stoerung` mit `entry / raise Schranke.Schranke_Stoerung_gemeldet`

| Von | Nach | Kante | Prio |
|---|---|---|---|
| `Schranke_senkt` | `Schranke_unten` | `Schranke.Schranke_unten_erreicht / Schranke_geschlossen = true` | 1 |
| `Schranke_senkt` | `Schranke_Stoerung` | `after Schliesszeit_max s` | 2 |
| `Schranke_Stoerung` | `Schranke_unten` | `Schranke.Schranke_unten_erreicht / Schranke_geschlossen = true` | |

Die Zug-Ampel bleibt automatisch in `Freigabe_pruefen`, also rot, weil `Schranke_ist_unten` nie kommt. Wiederanlauf: Sobald die Endlage doch noch gemeldet wird, läuft der Normalablauf weiter.

Für den **Zeitgrenzfall** im Assignment eignet sich genau dieses Timeout: `Schranke_unten_erreicht` bei 9,9 s, 10,0 s und 10,1 s nach dem Schliessbefehl. Bei 10,0 s entscheidet die Queue-Reihenfolge zwischen Timer-Event und Sensor-Event. Das ist ein guter Punkt für die Doku.

---

## 9. Übertragung in UPPAAL (Verifikationsmodell)

UPPAAL kennt keine Hierarchie. Die Abbildung sieht deshalb so aus:
- Jede Region wird ein **Template**.
- Interne Broadcasts werden zu `broadcast chan`.
- Die Umgebung bekommt eigene Templates.

| CREATE | UPPAAL |
|---|---|
| Region `Sensorsignale`, `Zugampel`, `Schranke`, `Autoampel`, `Belegung` | Templates mit denselben Locations (gleiche Namen verwenden!) |
| `in event` von Sensoren | `broadcast chan`: Ungehörte Events gehen verloren, genau wie in CREATE |
| interne Events (`Zug_Einfahrt_Signal`, `Schranke_ist_unten` …) | `broadcast chan`. Bei „Event empfangen und sofort weitersenden“ eine **committed** Location dazwischen (`Einfahrt? → C → Zug_Einfahrt_Signal!`) |
| `out event` an Aktoren | `broadcast chan`. Die Umgebungs-Templates (Motor) sind in jeder Location empfangsbereit |
| `after 20s` | lokale Uhr `c`: Reset beim Betreten, Invariante `c <= VORWARNZEIT`, Guard `c >= VORWARNZEIT` |
| `var Bahnuebergang_frei` | globale `bool`-Variable |

**Globale Deklarationen (Skizze)**

```c
const int VORWARNZEIT = 20;
const int GELBZEIT    = 3;
broadcast chan Einfahrt_Signal, Ausfahrt_Signal, Verkehrsteilnehmer_erkannt, Bahnuebergang_frei_gemeldet;
broadcast chan Schranke_unten_erreicht, Schranke_oben_erreicht;
broadcast chan Zug_Einfahrt_Signal, Zug_Ausfahrt_Signal, Schranke_ist_unten, Schranke_ist_oben;
broadcast chan Schranke_schliessen, Schranke_oeffnen, Licht_gruen, Licht_gelb, Licht_rot;
bool Bahnuebergang_frei = true;
bool Schranke_geschlossen = false;
bool zug_gruen = false;    // Zug "sieht" die Zug-Ampel
bool auto_gruen = true;    // Verkehr "sieht" die Auto-Ampel
```

**Umgebungs-Templates**

| Template | Locations | Kanten |
|---|---|---|
| `Zug` | `Fern`, `Wartet_vor_Signal`, `Im_Bahnuebergang` (Inv. `x <= 15`) | `Fern → Wartet_vor_Signal: Einfahrt_Signal!`; `Wartet → Im_Bahnuebergang: zug_gruen, x = 0`; `Im_Bahnuebergang → Fern: x >= 5, Ausfahrt_Signal!` |
| `Motor` | `Oben`, `Senkt` (Inv. `y <= 6`), `Unten`, `Hebt` (Inv. `y <= 6`) | `Oben → Senkt: Schranke_schliessen?, y = 0`; `Senkt → Unten: y >= 4, Schranke_unten_erreicht!`; `Unten → Hebt: Schranke_oeffnen?, y = 0`; `Hebt → Oben: y >= 4, Schranke_oben_erreicht!`; `Hebt → Senkt: Schranke_schliessen?, y = 0` |
| `Verkehr` | `Frei`, `Belegt` (Inv. `z <= 10`) | `Frei → Belegt: auto_gruen, Verkehrsteilnehmer_erkannt!, z = 0`; `Belegt → Frei: Bahnuebergang_frei_gemeldet!` |

Die Invariante in `Belegt` steht für die Annahme, dass Verkehrsteilnehmer den Übergang innerhalb von 10 s verlassen. Sie ist für die Fortschrittseigenschaft nötig.

**Abfragen (mindestens 5 + Plausibilität)**

| ID | Art | Anf. | Abfrage |
|---|---|---|---|
| P1 | Sicherheit | R4 | `A[] (Zug.Im_Bahnuebergang imply Motor.Unten)` |
| P2 | Sicherheit | S1 | `A[] not (Zug.Im_Bahnuebergang and Verkehr.Belegt)` |
| P3 | Sicherheit | R2/R4 | `A[] not (Zugampel.Zugampel_gruen and Autoampel.Ampel_gruen)` |
| P4 | Fortschritt | R6 | `Zug.Im_Bahnuebergang --> Autoampel.Ampel_gruen` |
| P5 | zeitbeschränkt | R2 | Beobachter: `Idle → Messen: Zug_Einfahrt_Signal?, b = 0`; `Messen → Idle: Licht_rot?`; Abfrage `A[] (Beobachter.Messen imply Beobachter.b <= GELBZEIT)` |
| P6 | Deadlock | – | `A[] not deadlock` |
| E1–E3 | Plausibilität | – | `E<> Zug.Im_Bahnuebergang`, `E<> (Zugampel.Freigabe_pruefen and Verkehr.Belegt)`, `E<> Schranke.Schranke_hebt` |

**Gegenbeispiel-Variante:** Entfernt in `Zugampel` den Guard `[Bahnuebergang_frei]`. Dann muss P2 verletzt sein. Gegenbeispiel-Trace sichern, Ursache erklären, Guard wieder einsetzen, P2 erneut prüfen.

---

## 10. Übertragung nach ROS (generierter Code + Simulation)

- **Code-Generierung:** In CREATE ein Generator-Modell (`.sgen`) für Python (passt zu `rclpy`) oder C++ (passt zu `rclcpp`) anlegen. Die Dateien in `src-gen/` werden **nie von Hand geändert**.
- **Node `bahnuebergang_steuerung`** (handgeschrieben, nur Integration):
  - ROS-Topics werden auf `in events` abgebildet, z. B. `/sensor/einfahrt` (`std_msgs/Empty`) → `raise` von `Sensor.Einfahrt_Signal`. Die genauen Methodennamen stehen im generierten Code.
  - Die `out events` werden per Observer/Callback auf Topics publiziert, z. B. `/autoampel/licht`, `/zugampel/signal`, `/schranke/befehl`.
  - Der Timer-Service für `after`-Trigger wird mit ROS-Timern implementiert. Mit `use_sim_time` beruhen die Zeiten auf Simulationszeit.
  - Ein Single-Threaded Executor sorgt dafür, dass Callbacks nacheinander laufen. So bleibt RTC erhalten.
- **Node `umgebung_sim`** (handgeschrieben):
  - Zugposition entlang einer Strecke; der Zug hält bei roter Zug-Ampel.
  - Schrankenwinkel 90° → 0° in 6 s; bei Endlage wird `/schranke/unten_erreicht` publiziert.
  - Verkehrsteilnehmer mit Seed-gesteuerter Zufallsankunft.
  - Damit entsteht die geforderte **Rückwirkung**: Die Ausgaben der Steuerung verändern die Simulation.
- **Szenarien** als Launch-Dateien und Parameter (T1 Normal, T2 Belegung, T3 Schranken-Timeout, T4 Zeitgrenze 9,9/10,0/10,1 s). Aufzeichnen mit `rosbag` und auswerten mit Assertions oder Plots über Python-Skripte.

---

## 11. Änderungen gegenüber `statecharts_simple.md`

| Problem im alten Modell | Korrektur |
|---|---|
| Kein Definitionsbereich, kein `@EventDriven`, keine Interfaces | Abschnitt 2 |
| Zug-Ampel-Transitionen nur mit Guard (`Schranke_unten && Bahnübergang_leer`), ohne Trigger | Trigger `Schranke_ist_unten` bzw. `Sensor.Bahnuebergang_frei_gemeldet` plus Variablen-Guard |
| Zustandsnamen (`Stop_Signal`, `Durchfahrt_Signal`, `Schranke_unten`) als Events bzw. Guards benutzt | interne Events (`Zug_Einfahrt_Signal` …) und Variablen (`Schranke_geschlossen`, `Bahnuebergang_frei`) |
| Events mit `&&`/`\|\|` verknüpft (`Einfahrt_keinSignal && Ausfahrt_Signal`) | ein Event pro Trigger, Ausfahrtsensor meldet die vollständige Ausfahrt (R5) |
| `Bahnübergang_leer/voll` nirgends modelliert | eigene Region `Belegung` mit Variable |
| Kein Timer, obwohl R3 20 s fordert | `after Vorwarnzeit s` und `after Gelbzeit s` |
| Schranke ohne Bewegungszustände und Endlagen | `Schranke_senkt`, `Schranke_hebt`, Endlagen-Events |
| Startzustand inkonsistent (`Ampel_rot`, `Schranke_unten`, aber kein Zug) | Grundstellung: Ampel grün, Schranke oben, Zug-Ampel rot |
| Umlaut im Bezeichner, Tippfehler `Einfaht_Signal` | `Bahnuebergang_…`, `Einfahrt_Signal` |
| Regionen lose nebeneinander, ohne gemeinsamen Rahmen | ein Statechart `Bahnuebergang` mit fünf orthogonalen Regionen und fester Ausführungsreihenfolge |
| Keine Gesamtübersicht und keine Schnittstellendefinition | Abschnitt 1 |
