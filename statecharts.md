# Statecharts: Bahnschranke

> Diese Datei ist eine ältere Zwischenfassung. Die originale Handskizze,
> vollständige Systemübersicht und überarbeitete Statecharts stehen in
> [statecharts_original.md](./statecharts_original.md).

## Neue Fassung für die Modellierung

### Systemübersicht

```mermaid
flowchart LR
    Zug[Simulierter Zug] --> Einfahrtssensor
    Zug --> Ausfahrtssensor
    Verkehr[Auto oder Fussgaenger] --> Belegungssensor

    Einfahrtssensor -->|zug_einfahrt_erkannt| Steuerung
    Ausfahrtssensor -->|zug_ausfahrt_erkannt| Steuerung
    Belegungssensor -->|belegt oder frei| Steuerung

    subgraph Steuerung
        Ablauf[Ablauf und Schranke]
        Autoampel[Auto-Ampel]
        Zugampel[Zug-Ampel]
    end

    Ablauf -->|schliessen / oeffnen| Schrankenaktor
    Schrankenaktor -->|Position / Stoerung| Ablauf
    Autoampel --> Autoampelaktor
    Zugampel --> Zugampelaktor
    Zugampel -->|zug_freigabe| Zug
```

### Schnittstellen und Guards

| Name | Typ | Bedeutung |
|---|---|---|
| `zug_einfahrt_erkannt` | Ereignis | Zug nähert sich; startet den Ablauf |
| `zug_ausfahrt_erkannt` | Ereignis | Zug hat den Übergang vollständig verlassen |
| `verkehrsteilnehmer_erkannt` | Ereignis | Übergang ist belegt |
| `uebergang_frei_erkannt` | Ereignis | Übergang ist frei |
| `schranke_unten_erreicht` | Ereignis | Schranke ist vollständig geschlossen |
| `schranke_oben_erreicht` | Ereignis | Schranke ist vollständig geöffnet |
| `schranke_stoerung` | Ereignis | Schrankenaktor ist gestört |
| `schranke_stoerung_beendet` | Ereignis | Schrankenaktor meldet die behobene Störung |
| `schranke_schliessen`, `schranke_oeffnen` | Aktorbefehl | Schranke bewegen |
| `zug_freigabe` | Ereignis | Zug darf fahren |
| `T_schliessen` | Zeit, Sekunden | 20 s vom Einfahrtssignal bis Schranke unten |
| `timer_schliessen` | Uhr, Sekunden | Wird beim Start des Schliessens auf 0 gesetzt |
| `schranke_stoerungsfrei` | Wahrheitswert | Rückmeldung, ob der Schrankenaktor störungsfrei ist |
| `pruefe_freigabe` | internes Ereignis | Sicherheitsbedingungen erneut prüfen |

```text
zugfahrt_sicher =
    schranke_unten && uebergang_frei && schranke_stoerungsfrei

strassenverkehr_sicher =
    schranke_oben && uebergang_frei && kein_zug && schranke_stoerungsfrei
```

Ein unbekannter Status gilt nicht als sicher. Die Ampelzustände steuern
direkt die jeweiligen Lampen: Rot bedeutet Halt, Grün bedeutet Freigabe.

### Schranke und Ablauf

Die Schliessbewegung beginnt beim Einfahrtssignal. 20 s später gilt die
Schranke als vollständig unten; es wird keine weitere Bewegungszeit
addiert. Die Öffnung wird ohne zusätzliche Zeit modelliert.

```mermaid
stateDiagram-v2
    [*] --> schranke_start
    schranke_start --> schranke_oben : schranke_oben_erreicht / pruefe_freigabe
    schranke_start --> schranke_unten : schranke_unten_erreicht / pruefe_freigabe
    schranke_oben --> schranke_senkt_sich : zug_einfahrt_erkannt / timer_schliessen := 0, schranke_schliessen
    schranke_senkt_sich --> schranke_unten : after(20s) / schranke_unten_erreicht, pruefe_freigabe
    schranke_unten --> schranke_hebt_sich : zug_ausfahrt_erkannt [uebergang_frei] / schranke_oeffnen
    schranke_unten --> schranke_hebt_sich : uebergang_frei_erkannt [kein_zug] / schranke_oeffnen
    schranke_hebt_sich --> schranke_oben : schranke_oben_erreicht / pruefe_freigabe
    schranke_start --> schranke_gestoert : schranke_stoerung
    schranke_oben --> schranke_gestoert : schranke_stoerung
    schranke_senkt_sich --> schranke_gestoert : schranke_stoerung
    schranke_unten --> schranke_gestoert : schranke_stoerung
    schranke_hebt_sich --> schranke_gestoert : schranke_stoerung
    schranke_gestoert --> schranke_start : schranke_stoerung_beendet
```

### Auto-Ampel

```mermaid
stateDiagram-v2
    [*] --> auto_ampel_rot
    auto_ampel_rot --> auto_ampel_gruen : pruefe_freigabe [strassenverkehr_sicher]
    auto_ampel_gruen --> auto_ampel_rot : zug_einfahrt_erkannt
    auto_ampel_gruen --> auto_ampel_rot : verkehrsteilnehmer_erkannt
    auto_ampel_gruen --> auto_ampel_rot : schranke_stoerung
```

### Zug-Ampel

```mermaid
stateDiagram-v2
    [*] --> zug_ampel_rot
    zug_ampel_rot --> zug_ampel_gruen : pruefe_freigabe [zugfahrt_sicher] / zug_freigabe
    zug_ampel_gruen --> zug_ampel_rot : zug_ausfahrt_erkannt
    zug_ampel_gruen --> zug_ampel_rot : verkehrsteilnehmer_erkannt
    zug_ampel_gruen --> zug_ampel_rot : schranke_stoerung
    zug_ampel_gruen --> zug_ampel_rot : pruefe_freigabe [!zugfahrt_sicher]
```

### Übergang und Zug

```mermaid
stateDiagram-v2
    [*] --> uebergang_unbekannt
    uebergang_unbekannt --> uebergang_frei : uebergang_frei_erkannt / pruefe_freigabe
    uebergang_unbekannt --> uebergang_belegt : verkehrsteilnehmer_erkannt
    uebergang_frei --> uebergang_belegt : verkehrsteilnehmer_erkannt
    uebergang_belegt --> uebergang_frei : uebergang_frei_erkannt / pruefe_freigabe
```

```mermaid
stateDiagram-v2
    [*] --> kein_zug
    kein_zug --> zug_wartet_auf_freigabe : zug_einfahrt_erkannt
    zug_wartet_auf_freigabe --> zug_ueberquert : zug_freigabe
    zug_ueberquert --> kein_zug : zug_ausfahrt_erkannt
```

### Anforderungen und Zeit

| Anforderung | Modellstelle |
|---|---|
| R1 | Einfahrtssignal startet Schliessablauf und setzt Auto-Ampel Rot |
| R2 | Auto-Ampel wechselt bei `zug_einfahrt_erkannt` auf Rot |
| R3 | Schranke erreicht 20 s nach dem Einfahrtssignal den Zustand `schranke_unten` |
| R4 | Guard `zugfahrt_sicher` |
| R5 | Ausfahrtssensor sendet `zug_ausfahrt_erkannt` |
| R6 | Schranke öffnet nach Zugausfahrt; Auto-Ampel erst bei `strassenverkehr_sicher` Grün |
| S1 | Schrankenstörung und Belegung halten Zug-Ampel Rot |
| S2 | Nicht modelliert; Anforderung anpassen oder begründet ausschliessen |

