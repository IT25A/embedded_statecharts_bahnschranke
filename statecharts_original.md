# Bahnschranke: ursprüngliche und überarbeitete Statecharts

## Plan und Ergebnis

1. Die erste, selbst erstellte Skizze unverändert sichern.
2. Den Ablauf ab „Zug kommt“ einschließlich Sensoren, Ampeln, Schranke und
   simuliertem Zug darstellen.
3. Initialzustände, Guards, Aktionen und die vorgegebene Zeit ergänzen.
4. Systemübersicht und Schnittstellen mit Assignment und Übungsfolien
   abgleichen.

Die unveränderte Skizze folgt zuerst. Die überarbeitete, logisch
zusammenhängende Fassung steht darunter.

## 1. Eure ursprüngliche Skizze – unverändert

```mermaid
stateDiagram-v2
    direction LR

    state "Auto-Ampel" as SubState1 {
        [*] --> Ampel_rot
        Ampel_rot --> Ampel_gruen : Durchfahrt_Signal
        Ampel_gruen --> Ampel_rot: Stop_Signal
    }

state "Zug-Ampel" as SubState2 {
     [*] --> Zugampel_rot
     Zugampel_rot-->Zugampel_gruen: Schranke_unten && Bahnübergang_leer 
     Zugampel_gruen --> Zugampel_rot: Schranke_oben || Bahnübergang_voll 

    }

    state "Schranke" as SubState3
    {
        [*] --> Schranke_unten
        Schranke_unten-->Schranke_oben:Durchfahrt_Signal
        Schranke_oben-->Schranke_unten:Stop_Signal && Bahnübergang_leer

    }

    state "Sensorsignale" as SubState4{
        [*] --> Stop_Signal
        Stop_Signal-->Durchfahrt_Signal: Einfahrt_keinSignal && Ausfahrt_Signal
        Durchfahrt_Signal-->
        Stop_Signal:Einfaht_Signal 
    }
```

### Sub-States: Zugschranke

1. Autoampel - Licht
2. Zugampel - Licht
3. Zug
4. Schranke
5. Sensor/Signal am Anfang
6. Sensor/Signal am Ende
7. (Auto/Verkehrsteilnehmer)

## 2. Was gegenüber der Skizze geklärt werden musste

- Die Auto-Ampel reagiert auf ein Sensorsignal; `Durchfahrt_Signal` und
  `Stop_Signal` sind ihre Ausgaben, keine Sensorsignale.
- Die Schranke muss bei Zugannäherung schließen. `Durchfahrt_Signal` darf
  nicht die Schranke öffnen, bevor der Zug vollständig ausgefahren ist.
- `Bahnübergang_leer` muss ein Zustand sein, der von einem Sensorereignis
  gesetzt wird. So ist klar, was in den Guards geprüft wird.
- Die Zug-Ampel darf nur bei geschlossener Schranke und freiem Übergang
  grün werden. Störung oder Belegung müssen eine Freigabe verhindern.
- Der Sensor erzeugt Ereignisse; er ist nicht selbst ein Ampelzustand.
- Die ursprüngliche Fassung hatte weder den Startablauf des Zuges noch
  Initialbedingungen, Zeitverhalten oder klare Aktor-Rückmeldungen.

## 3. Notation aus Vorlesung und Übung

Die Vorlesungsfolien verwenden:

```text
Ereignis [Bedingung] / Reaktion
```

- `&&` heißt UND, `||` heißt ODER, `!` heißt NICHT.
- Eine Bedingung darf den Zustand einer parallelen Region prüfen, z. B.
  `[in Schranke_unten]`.
- Die Regionen eines Und-Zustands laufen parallel. Ein globales Ereignis
  kann Übergänge in mehreren Regionen auslösen.
- In der CREATE-Übung hat jede normale Transition einen Trigger. Guards
  enthalten Bedingungen, keine Ereignisse; Aktionen senden Ausgaben mit
  `raise`. Timer lösen nach Ablauf ein Ereignis aus (`after 20s`).
- Die Mermaid-Diagramme unten erklären das Verhalten. Vor dem Import in
  CREATE müssen `in Zustand` und Aktionsnamen gegebenenfalls in dessen
  konkrete Syntax übertragen werden.

## 4. Systemübersicht

Anfangszustand der Simulation: Schranke und Übergang werden zuerst als
unbekannt behandelt; beide Ampeln starten rot. Erst bestätigte Rückmeldungen
„Schranke oben“ und „Übergang leer“ erlauben die Auto-Ampel auf grün. Danach
läuft der Normalfall: Zug kommt, Einfahrtssensor sendet das Signal,
Auto-Ampel wird rot, die Schranke schließt innerhalb der modellierten
20 Sekunden, und erst bei geschlossener Schranke und freiem Übergang erhält
der Zug Grün.

```mermaid
flowchart LR
    subgraph Umgebung
        Zug["Simulierter Zug"]
        Verkehr["Auto / Fussgaenger"]
    end

    subgraph Sensoren
        Einfahrt["Einfahrtssensor"]
        Ausfahrt["Ausfahrtssensor"]
        Belegung["Sensor am Bahnuebergang"]
    end

    subgraph Steuerung["Bahnschranke - parallele Regionen"]
        Sensorchart["Sensorsignale"]
        Autoampel["Auto-Ampel"]
        Zugampel["Zug-Ampel"]
        Schrankensteuerung["Schranke / Ablauf / Timer"]
        Uebergang["Bahnuebergang_leer oder Bahnuebergang_voll"]
        Signalkontrolle["Signalstatus"]
    end

    Signalpruefung["Signalueberwachung"]
    subgraph Aktoren
        Autosignal["Auto-Ampel-Licht"]
        Zugsignal["Zug-Ampel-Licht"]
        Schranke["Schrankenmotor"]
    end

    Zug -->|"Zug_kommt"| Einfahrt
    Einfahrt -->|"Einfahrt_Sensor"| Sensorchart
    Sensorchart -->|"Zug_Einfahrt_Signal (Broadcast)"| Autoampel
    Sensorchart -->|"Zug_Einfahrt_Signal (Broadcast)"| Schrankensteuerung
    Sensorchart -->|"Zug_Einfahrt_Signal"| Zug

    Autoampel -->|"Stop_Signal / Durchfahrt_Signal"| Autosignal
    Schrankensteuerung -->|"Schranke_schliessen / Schranke_oeffnen"| Schranke
    Schranke -->|"Schranke_unten_erreicht / Schranke_oben_erreicht"| Schrankensteuerung
    Schranke -->|"Schranke_Stoerung_erkannt"| Signalkontrolle
    Signalpruefung -->|"Signalstoerung_erkannt / Signalstoerung_beseitigt"| Signalkontrolle
    Signalkontrolle -->|"Schranke_Stoerung_erkannt / Signalstoerung_erkannt"| Autoampel
    Signalkontrolle -->|"Schranke_Stoerung_erkannt / Signalstoerung_erkannt"| Zugampel

    Belegung -->|"Verkehrsteilnehmer_erkannt / Bahnuebergang_frei_gemeldet"| Uebergang
    Uebergang -->|"Freigabe_pruefen"| Zugampel
    Uebergang -->|"Freigabe_pruefen"| Autoampel
    Schrankensteuerung -->|"Freigabe_pruefen"| Zugampel
    Schrankensteuerung -->|"Freigabe_pruefen"| Autoampel
    Zugampel -->|"Zug_Freigabe_erteilen / Zug_Stop_Signal"| Zugsignal
    Zugsignal -->|"Rot / Grün"| Zug

    Zug -->|"Ausfahrt_Sensor nach vollständiger Durchfahrt"| Ausfahrt
    Ausfahrt -->|"Zug_Ausfahrt_Signal (Broadcast)"| Sensorchart
    Sensorchart -->|"Zug_Ausfahrt_Signal"| Schrankensteuerung
    Sensorchart -->|"Zug_Ausfahrt_Signal"| Zugampel
    Sensorchart -->|"Zug_Ausfahrt_Signal"| Autoampel
    Sensorchart -->|"Freigabe_pruefen"| Autoampel
```

### Normalablauf in Reihenfolge

```mermaid
 sequenceDiagram
    autonumber
    actor Zug
    participant Einfahrt as Einfahrtssensor
    participant Steuerung as Steuerung
    participant Auto as Auto-Ampel
    participant Schranke as Schranke
    participant Belegung as Belegungssensor
    participant Zugampel as Zug-Ampel
    participant Ausfahrt as Ausfahrtssensor

    Zug->>Einfahrt: Zug_kommt
    Einfahrt->>Steuerung: Einfahrt_Sensor
    Steuerung-->>Auto: Zug_Einfahrt_Signal (Broadcast)
    Auto->>Auto: Ampel_rot / Stop_Signal
    Steuerung-->>Schranke: Zug_Einfahrt_Signal
    Schranke->>Schranke: Timer beginnt & Schliessbewegung
    Note over Schranke: Nach 20 s: Schranke_unten
    Belegung-->>Steuerung: Bahnuebergang_frei_gemeldet
    Steuerung-->>Zugampel: Freigabe_pruefen
    Zugampel->>Zugampel: Gruen nur bei Schranke_unten & Uebergang_leer
    Zugampel->>Zug: Zug_Freigabe_erteilen
    Zug->>Ausfahrt: Zug faehrt vollstaendig durch
    Ausfahrt->>Steuerung: Ausfahrt_Sensor / Zug_Ausfahrt_Signal
    Steuerung->>Zugampel: Zug_Ausfahrt_Signal
    Steuerung->>Auto: Zug_Ausfahrt_Signal
    Zugampel->>Zugampel: Zugampel_rot / Zug_Stop_Signal
    Steuerung->>Schranke: Oeffnen wenn Zug ausgefahren & Uebergang leer
    Schranke-->>Steuerung: Schranke_oben_erreicht
    Steuerung-->>Auto: Freigabe_pruefen
    Auto->>Auto: Gruen bei Schranke_oben & Uebergang_leer & kein Zug
```

## 5. Ereignisse, Zustände und Zeit

| Name | Art | Bedeutung |
|---|---|---|
| `Zug_kommt` | Umgebungsevent | Zug fährt in den Erfassungsbereich |
| `Einfahrt_Sensor` | Sensorevent | Einfahrtssensor erkennt den Zug |
| `Zug_Einfahrt_Signal` | internes Broadcast-Event | Meldet Zugannäherung an Schranke und Ampel |
| `Ausfahrt_Sensor` | Sensorevent | Zug hat den Bahnübergang vollständig verlassen |
| `Zug_Ausfahrt_Signal` | internes Broadcast-Event | Meldet vollständige Zugausfahrt |
| `Verkehrsteilnehmer_erkannt` | Sensorevent | Übergang ist belegt |
| `Bahnübergang_frei_gemeldet` | Sensorevent | Übergang ist leer |
| `Schranke_unten_erreicht` | Aktorrückmeldung / modelliertes Zeitsignal | Schranke ist vollständig geschlossen |
| `Schranke_oben_erreicht` | Aktorrückmeldung | Schranke ist vollständig geöffnet |
| `Schranke_Stoerung_erkannt` | Störereignis | Schrankenaktor meldet Störung |
| `Signalstoerung_erkannt` | Störereignis | Signalüberwachung meldet Signalstörung |
| `Signalstoerung_beseitigt` | Rückmeldung | Signalüberwachung ist wieder störungsfrei |
| `Freigabe_pruefen` | internes Event | Prüft Guards nach Änderung von Schranke, Belegung oder Störung |
| `Stop_Signal` / `Durchfahrt_Signal` | Auto-Aktor-Ausgabe | Auto-Ampel Rot / Grün |
| `Zug_Stop_Signal` / `Zug_Freigabe_erteilen` | Zug-Aktor-Ausgabe | Zug-Ampel Rot / Grün |
| `Schranke_schliessen` / `Schranke_oeffnen` | Aktorbefehle | Schrankenmotor schließen / öffnen |
| `T_schliessen = 20 s` | Zeitbedingung | Vom Start der Absenkung bis `Schranke_unten` |

`Bahnübergang_leer` und `Bahnübergang_voll` sind Zustände. `Signalstoerung`
und `Schranke_Stoerung` sind ebenfalls Zustände. Unbekannte Zustände gelten
nicht als sicher. Im Modell wird die Schranke 20 Sekunden nach der
Zugerkennung als vollständig unten angenommen; zusätzliche Bewegungszeiten
sind nicht festgelegt. Das ist eine Simulationsannahme, keine reale
Sicherheitsauslegung. Der Timer startet beim Eintritt in
`Schranke_senkt_sich`; in der Simulation erzeugt sein Timeout
`Schranke_unten_erreicht`. Ereignisse haben keine physikalische Einheit;
Zustandswerte sind die im jeweiligen Zustandsautomaten aufgeführten
Alternativen.

## 6. Statecharts der parallelen Regionen

### Auto-Ampel (`SubState1`)

Die Initialausgabe ist Rot. Ein grünes Signal wird erst ausgegeben, wenn
Schranke, Übergang, Zugstatus und Störungsstatus die Freigabe erlauben.
Beim Eintritt in `Ampel_rot` wird `Stop_Signal` ausgegeben; beim Start gilt
die rote Lampenausgabe ebenfalls.

```mermaid
stateDiagram-v2
    [*] --> Ampel_rot
    Ampel_rot --> Ampel_gruen : Freigabe_pruefen [in Schranke_oben && in Bahnübergang_leer && in Kein_Zug && !in Schranke_Stoerung && !in Signalstoerung] / Durchfahrt_Signal
    Ampel_rot --> Ampel_rot : Zug_Ausfahrt_Signal / Freigabe_pruefen
    Ampel_gruen --> Ampel_rot : Zug_Einfahrt_Signal / Stop_Signal
    Ampel_gruen --> Ampel_rot : Verkehrsteilnehmer_erkannt / Stop_Signal
    Ampel_gruen --> Ampel_rot : Schranke_Stoerung_erkannt / Stop_Signal
    Ampel_gruen --> Ampel_rot : Signalstoerung_erkannt / Stop_Signal
    Ampel_gruen --> Ampel_rot : Freigabe_pruefen [!in Schranke_oben || !in Bahnübergang_leer || !in Kein_Zug || in Schranke_Stoerung || in Signalstoerung] / Stop_Signal
```

### Zug-Ampel (`SubState2`)

`&&` verlangt, dass **alle** Bedingungen wahr sind. `||` bedeutet, dass
mindestens eine Bedingung wahr ist. Damit ist die Freigabe exakt:
Beim Start und beim Eintritt in `Zugampel_rot` wird `Zug_Stop_Signal`
ausgegeben.

```text
Zugampel_rot -> Zugampel_gruen:
    Zug wartet UND Schranke_unten UND Bahnübergang_leer
    UND keine Schrankenstörung UND keine Signalstörung

Zugampel_gruen -> Zugampel_rot:
    Bahnübergang nicht leer ODER Schranke nicht unten
    ODER Schrankenstörung ODER Signalstörung
```

```mermaid
stateDiagram-v2
    [*] --> Zugampel_rot
    Zugampel_rot --> Zugampel_gruen : Freigabe_pruefen [in Zug_wartet_auf_Freigabe && in Schranke_unten && in Bahnübergang_leer && !in Schranke_Stoerung && !in Signalstoerung] / Zug_Freigabe_erteilen
    Zugampel_gruen --> Zugampel_rot : Freigabe_pruefen [!in Bahnübergang_leer || in Schranke_oben || in Schranke_senkt_sich || in Schranke_hebt_sich || in Schranke_Start || in Schranke_Stoerung || in Signalstoerung] / Zug_Stop_Signal
    Zugampel_gruen --> Zugampel_rot : Verkehrsteilnehmer_erkannt / Zug_Stop_Signal
    Zugampel_gruen --> Zugampel_rot : Schranke_Stoerung_erkannt / Zug_Stop_Signal
    Zugampel_gruen --> Zugampel_rot : Signalstoerung_erkannt / Zug_Stop_Signal
    Zugampel_gruen --> Zugampel_rot : Zug_Ausfahrt_Signal / Zug_Stop_Signal
```

Die ODER-Guard nennt die Schrankenpositionen einzeln. `Schranke_Start`
bedeutet eine noch unbekannte Position und ist deshalb ebenfalls unsicher.

### Schranke und Ablauf (`SubState3`)

Die Schranke beginnt bei `Zug_Einfahrt_Signal` mit dem Schließen. Nach den
vorgegebenen 20 s gilt sie in dieser Simulation als vollständig unten. Eine
zusätzliche Bewegungszeit wird nicht angenommen. Nach der Zugausfahrt öffnet
sie nur bei leerem Übergang.

```mermaid
stateDiagram-v2
    [*] --> Schranke_Start
    Schranke_Start --> Schranke_oben : Schranke_oben_erreicht / Freigabe_pruefen
    Schranke_Start --> Schranke_unten : Schranke_unten_erreicht / Freigabe_pruefen

    Schranke_oben --> Schranke_senkt_sich : Zug_Einfahrt_Signal / Schranke_schliessen
    Schranke_senkt_sich --> Schranke_unten : after 20s / Schranke_unten_erreicht, Freigabe_pruefen

    Schranke_unten --> Schranke_hebt_sich : Zug_Ausfahrt_Signal [in Bahnübergang_leer] / Schranke_oeffnen
    Schranke_unten --> Schranke_hebt_sich : Bahnübergang_frei_gemeldet [in Kein_Zug] / Schranke_oeffnen
    Schranke_hebt_sich --> Schranke_oben : Schranke_oben_erreicht / Freigabe_pruefen

    Schranke_Start --> Schranke_Stoerung : Schranke_Stoerung_erkannt / Freigabe_pruefen
    Schranke_oben --> Schranke_Stoerung : Schranke_Stoerung_erkannt / Freigabe_pruefen
    Schranke_senkt_sich --> Schranke_Stoerung : Schranke_Stoerung_erkannt / Freigabe_pruefen
    Schranke_unten --> Schranke_Stoerung : Schranke_Stoerung_erkannt / Freigabe_pruefen
    Schranke_hebt_sich --> Schranke_Stoerung : Schranke_Stoerung_erkannt / Freigabe_pruefen
    Schranke_Stoerung --> Schranke_Start : Schranke_Stoerung_behoben / Freigabe_pruefen
```

### Sensorsignale (`SubState4`)

Die Sensoren sind Ereignisquellen. Die Ampelsignale sind Ausgaben und werden
nicht als Sensorzustände modelliert.

```mermaid
stateDiagram-v2
    [*] --> Sensor_bereit
    Sensor_bereit --> Zug_erkannt : Einfahrt_Sensor / Zug_Einfahrt_Signal
    Zug_erkannt --> Sensor_bereit : Ausfahrt_Sensor / Zug_Ausfahrt_Signal
```

### Bahnübergang und Verkehrsteilnehmer

```mermaid
stateDiagram-v2
    [*] --> Bahnübergang_unbekannt
    Bahnübergang_unbekannt --> Bahnübergang_leer : Bahnübergang_frei_gemeldet / Freigabe_pruefen
    Bahnübergang_unbekannt --> Bahnübergang_voll : Verkehrsteilnehmer_erkannt / Freigabe_pruefen
    Bahnübergang_leer --> Bahnübergang_voll : Verkehrsteilnehmer_erkannt / Freigabe_pruefen
    Bahnübergang_voll --> Bahnübergang_leer : Bahnübergang_frei_gemeldet / Freigabe_pruefen
```

### Signalkontrolle

Eine Signalstörung verhindert die Zugfreigabe. Sie ist im Anforderungstext
nicht ausdrücklich aufgeführt, wird hier aber als zusätzlicher Störfall
modelliert.

```mermaid
stateDiagram-v2
    [*] --> Signal_betriebsbereit
    Signal_betriebsbereit --> Signalstoerung : Signalstoerung_erkannt / Freigabe_pruefen
    Signalstoerung --> Signal_betriebsbereit : Signalstoerung_beseitigt / Freigabe_pruefen
```

### Zug in der Simulation

```mermaid
stateDiagram-v2
    [*] --> Kein_Zug
    Kein_Zug --> Zug_naehernd : Zug_kommt
    Zug_naehernd --> Zug_wartet_auf_Freigabe : Zug_Einfahrt_Signal / Freigabe_pruefen
    Zug_wartet_auf_Freigabe --> Zug_ueberquert : Zug_Freigabe_erteilen
    Zug_ueberquert --> Kein_Zug : Ausfahrt_Sensor
```

## 7. Ausführungsregeln

- Die Teilautomaten laufen parallel und starten gleichzeitig. Initial sind
  beide Ampeln rot, die Schranke und der Übergang unbekannt, kein Zug
  vorhanden und die Signalkontrolle betriebsbereit.
- Die Ereignisverarbeitung ist ereignisgesteuert. Ein ausgelöstes Ereignis
  kann mehrere parallele Regionen aktivieren (Broadcast); intern ausgelöste
  `Freigabe_pruefen`-Ereignisse werden im nächsten Run-to-completion-Schritt
  verarbeitet.
- Bei gleichzeitiger Belegungs- oder Störungsmeldung und Ablauf des
  20-s-Timers werden zuerst die neuen Zustände übernommen. Danach wird die
  Freigabe geprüft; ein belegter Übergang oder eine Störung hält die
  Zug-Ampel rot.
- Treffen Schrankenstörung und 20-s-Timeout gleichzeitig ein, hat der
  Störungsübergang Vorrang; die Schranke wird nicht als sicher geschlossen
  gemeldet.
- Nicht behandelte Ereignisse ändern keinen Zustand. Bei einer
  Schrankenstörung werden beide Ampeln rot. Nach Behebung geht die Schranke
  zurück nach `Schranke_Start` und wartet auf eine neue Positionsmeldung.
- Sensoren gelten gemäß Annahme als korrekt; Sensorfehler werden nicht
  modelliert. Eine Signalstörung ist dagegen als zusätzlicher Störfall
  enthalten.

## 8. Anforderungen und nächste Schritte

| Anforderung | Modellstelle |
|---|---|
| R1 | Einfahrtssensor sendet `Zug_Einfahrt_Signal` an Auto-Ampel und Schranke |
| R2 | Auto-Ampel wechselt bei `Zug_Einfahrt_Signal` auf Rot |
| R3 | Schranke erreicht 20 s nach Beginn des Schließens `Schranke_unten` |
| R4 | Zug-Ampel wird nur grün bei wartendem Zug, Schranke unten und Übergang leer |
| R5 | Ausfahrtssensor sendet `Zug_Ausfahrt_Signal` an Schranke und Auto-Ampel |
| R6 | Schranke öffnet nach Ausfahrt und freiem Übergang; Auto-Ampel wird erst bei Schranke oben grün |
| S1 | Schrankenstörung oder nicht leerer Übergang verhindert Zugfreigabe |
| S2 | Manueller Override ist in diesem automatischen Modell nicht enthalten; Anforderung anpassen oder Ausschluss begründen |

- Die Teilautomaten als parallele Regionen unter `Bahnschranke` anlegen;
  gemeinsame Ereignisse werden global übertragen.
- `Freigabe_pruefen` nach jeder relevanten Änderung der Schrankenposition,
  Belegung oder Störung auslösen. Ereignis steht vor dem Guard, nicht darin.
- Für R3 unmittelbar vor, genau bei und nach 20 s testen.
- Die Diagramme in CREATE übertragen und dort `in Zustand`, Events,
  Aktionen und `after 20s` mit der CREATE-Syntax prüfen.
- Danach das Verifikationsmodell, die formalen Abfragen und die
  Simulationsszenarien aus den Assignment-Abschnitten 3–5 erstellen.

