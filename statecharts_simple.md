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

