# Bahnübergang – Erklärung, Umsetzung in itemis CREATE & UPPAAL, Anforderungscheck und nächste Schritte

> Bezieht sich auf [statecharts_vollstaendig.md](./statecharts_vollstaendig.md) (das Modell), [assignment.md](./assignment.md) (Aufgabe), [Anforderunge.md](./Anforderunge.md) (eure Anforderungen) und die Notationsregeln aus `LösungStateChart.pdf`.

## Inhalt

1. Was zeigt die Systemübersicht genau?
2. Einbau in itemis CREATE (Schritt für Schritt)
3. Einbau in UPPAAL (Schritt für Schritt)
4. Check: Sind alle Anforderungen des Professors abgedeckt?
5. Warum entsprechen die Statecharts den Anforderungen?
6. `raise` – was ist das, und wo steht es in unseren Statecharts?
7. Nächste Schritte und was zum Abschluss noch fehlt

---

## 1. Was zeigt die Systemübersicht genau?

Die Systemübersicht (Abschnitt 1 in `statecharts_vollstaendig.md`) ist ein **Architekturdiagramm**, kein Zustandsdiagramm. Sie beantwortet die Frage aus Assignment Kap. 2.1:

> „Systemübersicht mit Steuerungskomponenten, Umgebung, Sensoren, Aktoren und Kommunikationsbeziehungen. Definiert die Schnittstellen.“

### 1.1 Die vier Blöcke

| Block | Inhalt | Gehört zu | Wird später … |
|---|---|---|---|
| **Umgebung** | Zug, Autos/Fußgänger | Außenwelt | in ROS als `umgebung_sim`-Node **simuliert** (handgeschrieben) und in UPPAAL als Templates `Zug` und `Verkehr` modelliert |
| **Sensoren** | Einfahrtsensor, Ausfahrtsensor, Belegungssensor am Übergang, Endlagenschalter der Schranke | Schnittstelle Umgebung → Steuerung | in ROS als Topics, in CREATE als `in event`, in UPPAAL als Kanäle `…!` (Umgebung sendet) |
| **Steuerung** | Statechart `Bahnuebergang` mit 5 parallelen Regionen | **euer System** | in CREATE modelliert, **Code wird generiert** |
| **Aktoren** | Auto-Ampel-Licht, Zug-Ampel, Schrankenmotor | Schnittstelle Steuerung → Umgebung | in CREATE als `out event` (mit `raise`), in ROS als Topics, die die Simulation verändern |

### 1.2 Die Pfeile

- **Durchgezogene Pfeile** zeigen echte Signale über die Systemgrenze. Das sind physikalische Größen oder Nachrichten, z. B. `Einfahrtsensor → Sensor.Einfahrt_Signal → Region Sensorsignale`. Der Text am Pfeil ist **genau der Eventname**, der im Definitionsbereich von CREATE steht.
- **Gestrichelte Pfeile** zeigen **interne** Kommunikation zwischen den Regionen der Steuerung:
  - **Broadcast-Events**: `Zug_Einfahrt_Signal`, `Zug_Ausfahrt_Signal`, `Schranke_ist_unten`, `Schranke_ist_oben`. Eine Region sendet sie mit `raise`, alle anderen können darauf reagieren.
  - **Gemeinsame Variablen**: `Bahnuebergang_frei` und `Schranke_geschlossen` werden von einer Region geschrieben und von einer anderen in Guards gelesen.
- **Rückwirkungspfeile** (`Auto-Ampel-Licht → Verkehr`, `Zug-Ampel → Zug`) schließen den Kreis. Die Ausgaben der Steuerung verändern die Umgebung: Der Zug hält bei Rot, die Autos fahren bei Grün. Genau das fordert Assignment Kap. 5 („Ausgaben beeinflussen den weiteren Simulationsverlauf“). Ohne diesen Kreis wäre es nur ein Abspielen von Zustandsfolgen, und das gibt **keine Punkte**.

### 1.3 Die fünf Regionen in der Steuerung – wer macht was?

| Region | Rolle im Assignment | Aufgabe |
|---|---|---|
| `Sensorsignale` | **Ablaufsteuerung** | übersetzt Sensor-Rohsignale in die Phase „Zug da / kein Zug“, filtert doppelte Meldungen und verteilt per Broadcast |
| `Belegung` | **Sicherheitsüberwachung** | merkt sich, ob jemand auf dem Übergang steht (Variable `Bahnuebergang_frei`) |
| `Zugampel` | Aktorsteuerung + Sicherheitslogik | gibt den Zug **nur** frei, wenn Schranke unten **und** Übergang frei sind |
| `Schranke` | Aktorsteuerung mit Timer | 20 s Vorwarnzeit, senken, Endlage abwarten, heben |
| `Autoampel` | Aktorsteuerung mit Timer | grün → gelb (3 s) → rot; grün erst, wenn die Schranke oben ist |

Damit ist die Assignment-Pflicht „mindestens zwei interagierende Komponenten, etwa Ablaufsteuerung und Sicherheitsüberwachung“ erfüllt: `Sensorsignale` und `Belegung` interagieren über `Zugampel`.

### 1.4 Systemübersicht ≠ etwas, das man in itemis „zeichnet“

Die Systemübersicht gehört in die **Doku**, z. B. als Mermaid- oder draw.io-Bild. In den Werkzeugen taucht sie so auf:

- **itemis CREATE**: als **Definitionsbereich**. Jede Schnittstelle der Übersicht ist dort ein `interface` mit `in`/`out event`, jede interne Beziehung ein `internal: event` oder `var`.
- **UPPAAL**: als **Liste der Templates und Kanäle**. Jeder Block (Zug, Motor, Verkehr, jede Region) wird ein Template, jeder Pfeil ein `broadcast chan` oder eine globale Variable.
- **ROS**: als **Node-/Topic-Graph**. `rqt_graph` sollte am Ende fast genauso aussehen wie die Übersicht. Ein Screenshot davon ist ein schöner Konsistenznachweis.

---

## 2. Einbau in itemis CREATE (Schritt für Schritt)

### 2.1 Projekt und Modell anlegen

1. `File → New → Project… → General → Project`, Name z. B. `bahnuebergang`.
2. Rechtsklick aufs Projekt → `New → Statechart Model`. Name: `Bahnuebergang.sct`. Domain: **Default**.
3. Den Editor öffnen. Links ist der **Definitionsbereich** (Textfeld), rechts der **Modellbereich** (Zeichenfläche).

### 2.2 Definitionsbereich

Kopiert den kompletten Block aus Abschnitt 2 von `statecharts_vollstaendig.md`, beginnend mit `@EventDriven`, in das linke Textfeld.

- Rote Unterstreichungen bedeuten Syntaxfehler. Typisch sind Umlaute, Tippfehler oder eine fehlende Einrückung.
- **Prof-Regel:** `@EventDriven` muss drinstehen, sonst gibt es Punktabzug.

### 2.3 Regionen anlegen (orthogonal)

1. Die Hauptregion ist schon da. Benennt sie per Doppelklick auf den Regionsnamen um in `Sensorsignale`.
2. Aus der Palette **Region** viermal auf die Zeichenfläche ziehen und benennen: `Belegung`, `Zugampel`, `Schranke`, `Autoampel`.
3. **Reihenfolge festlegen:** Die Regionen werden in einem Ausführungsschritt nacheinander abgearbeitet. Die Reihenfolge seht ihr an den kleinen Nummern an der Region. In den Properties (Statechart auswählen → Properties-View → *Region Priority*) könnt ihr sie umsortieren. Sie soll lauten:
   `Sensorsignale (1) → Belegung (2) → Zugampel (3) → Schranke (4) → Autoampel (5)`

### 2.4 Zustände, Entry-Knoten und Transitionen

Pro Region:

1. Einen **Entry**-Knoten (schwarzer Punkt) setzen und eine Transition zum Initialzustand ziehen.
2. **Zustände** aus der Palette einfügen und exakt wie in den Tabellen 4.1–4.5 benennen.
3. **Entry-Aktionen** in den Zustand schreiben (Doppelklick auf den Zustand, Text unter dem Namen), z. B. in `Schranke_senkt`:
   ```
   entry / raise Schranke.Schranke_schliessen
   ```
4. **Transitionen** ziehen und mit dem Text aus der Tabelle beschriften, z. B.:
   ```
   Schranke.Schranke_unten_erreicht / Schranke_geschlossen = true
   ```
5. **Entry-Transitionen mit Initialisierung** (Prof-Regel: Variablen initialisieren, an Entry-Transitionen nur Effekte):
   - In `Belegung`: `/ Bahnuebergang_frei = true`
   - In `Schranke`: `/ Schranke_geschlossen = false`
6. **Prioritäten:** Wenn ein Zustand mehrere ausgehende Transitionen hat (`Freigabe_pruefen`, `Zugampel_gruen`, `Schranke_hebt`), Zustand auswählen → Properties → *Transition Priority* → in die Reihenfolge der Prio-Spalte bringen.

### 2.5 Simulieren und testen

1. Rechtsklick auf `Bahnuebergang.sct` → `Run As → Statechart Simulation`.
2. In der **Simulation-View** rechts per Klick die in events auslösen und die aktiven Zustände (gelb markiert) sowie die Variablen beobachten.
3. Den Normalablauf aus Abschnitt 6 von `statecharts_vollstaendig.md` durchspielen:
   1. `Sensor.Einfahrt_Signal` auslösen. Ampel wird gelb, Schranke wartet, Zug-Ampel steht in `Freigabe_pruefen`.
   2. 3 s warten. Ampel wird rot.
   3. 20 s warten. `Schranke_senkt`.
   4. `Schranke.Schranke_unten_erreicht` auslösen. Zug-Ampel wird grün.
   5. `Sensor.Ausfahrt_Signal` auslösen. Zug-Ampel wird rot, Schranke hebt.
   6. `Schranke.Schranke_oben_erreicht` auslösen. Ampel wird grün.
4. Danach den S1-Fall durchspielen: Vor Schritt 4 `Sensor.Verkehrsteilnehmer_erkannt` auslösen. Die Zug-Ampel **muss** in `Freigabe_pruefen` bleiben.
5. **Wichtig für die Doku:** Prüft im Simulator, ob interne Events (`raise Zug_Einfahrt_Signal`) im selben Schritt oder im nächsten Schritt verarbeitet werden, und haltet das in der Semantikbeschreibung fest (Abschnitt 5).

### 2.6 Code generieren (für ROS)

1. Rechtsklick aufs Projekt → `New → Code Generator Model`. Generator **Python** (für `rclpy`) oder **C++** (für `rclcpp`) wählen und `Bahnuebergang.sct` auswählen.
2. Es entsteht eine `.sgen`-Datei, sinngemäß:
   ```
   GeneratorModel for create::python {
       statechart Bahnuebergang {
           feature Outlet {
               targetProject = "bahnuebergang"
               targetFolder  = "src-gen"
           }
       }
   }
   ```
   Den genauen Generator-Namen (`create::python`, `create::cpp`, …) legt der Wizard fest. Übernehmt ihn so.
3. Speichern. Der Code wird automatisch nach `src-gen/` erzeugt.
4. **Regel aus dem Assignment:** Dateien in `src-gen/` **nie von Hand ändern**. Euer ROS-Code ruft nur die generierte API auf (`raise_…` für in events, Observer/Callbacks für out events, Timer-Service).
5. Die `.sgen`-Datei und die verwendete CREATE-Version in der Doku angeben („Dokumentiert die Generierung einschließlich aller benötigten Einstellungen“).

---

## 3. Einbau in UPPAAL (Schritt für Schritt)

UPPAAL kennt **keine** Hierarchie, kein `raise`, keine Entry-Aktionen und kein `after`. Deshalb übersetzt man so:

| itemis CREATE | UPPAAL |
|---|---|
| Region | **Template** (eigener Automat) |
| Zustand | **Location** (gleicher Name!) |
| Initialzustand | Initial-Location (Doppelkreis) |
| `in event` von der Umgebung, z. B. `Sensor.Einfahrt_Signal` | `broadcast chan Einfahrt_Signal`. Die Umgebung sendet `Einfahrt_Signal!`, die Steuerung empfängt `Einfahrt_Signal?` |
| `raise X` (internes oder out event) | Sync **`X!`** an der Kante |
| Trigger `X` | Sync **`X?`** an der Kante |
| `after 20s` | lokale Uhr `c`: Reset `c = 0` auf der hineinführenden Kante, **Invariante** `c <= VORWARNZEIT` in der Location, **Guard** `c >= VORWARNZEIT` auf der herausführenden Kante |
| `var` / Guard `[Bahnuebergang_frei]` | globale `bool`-Variable, Guard `Bahnuebergang_frei` |
| Entry-Aktion `entry / raise X` | `X!` auf die **hineinführende** Kante verschieben |
| Kante mit Trigger **und** raise (z. B. `Sensor.Einfahrt_Signal / raise Zug_Einfahrt_Signal`) | UPPAAL erlaubt nur **eine** Synchronisation pro Kante. Deshalb eine **committed Location** dazwischen: `Einfahrt_Signal?` → (C) → `Zug_Einfahrt_Signal!` |

### 3.1 Vorgehen im Editor

1. **Global Declarations** (im Baum links: *Declarations*): den Deklarationsblock aus Abschnitt 9 von `statecharts_vollstaendig.md` einfügen.
2. **Templates anlegen** (`Edit → Insert Template`), insgesamt neun:
   - Steuerung: `Sensorsignale`, `Belegung`, `Zugampel`, `Schranke`, `Autoampel`
   - Umgebung: `Zug`, `Motor`, `Verkehr`
   - Beobachter für die Zeiteigenschaft: `Beobachter`
3. **Lokale Uhren** in den Templates deklarieren (z. B. `clock c;` in `Schranke` und `Autoampel`, `clock x;` in `Zug`).
4. **Locations, Kanten, Guards, Syncs und Updates** zeichnen. Die Felder einer Kante sind *Select, Guard, Sync, Update*.
5. **System Declarations**:
   ```c
   system Sensorsignale, Belegung, Zugampel, Schranke, Autoampel, Zug, Motor, Verkehr, Beobachter;
   ```
6. Im **Simulator**-Tab den Normalablauf durchklicken (gleicher Ablauf wie in CREATE). Das ist bereits eine erste Plausibilitätsprüfung.
7. Im **Verifier**-Tab die Abfragen P1–P6 und E1–E3 aus Abschnitt 9 eintragen, prüfen und das Ergebnis mit UPPAAL-Version notieren. Das ist die Ergebnistabelle aus Assignment Kap. 3.

### 3.2 Beispiel: Template `Schranke` in UPPAAL

```
Schranke_oben  --Zug_Einfahrt_Signal?, c = 0-->  Schranke_wartet  (Inv: c <= VORWARNZEIT)
Schranke_wartet --c >= VORWARNZEIT, Schranke_schliessen!-->  Schranke_senkt
Schranke_senkt --Schranke_unten_erreicht?, Schranke_geschlossen = true-->  (C) Unten_melden
(C) Unten_melden --Schranke_ist_unten!-->  Schranke_unten
Schranke_unten --Zug_Ausfahrt_Signal?, Schranke_geschlossen = false-->  (C) Hebt_befehlen
(C) Hebt_befehlen --Schranke_oeffnen!-->  Schranke_hebt
Schranke_hebt --Schranke_oben_erreicht?-->  (C) Oben_melden
(C) Oben_melden --Schranke_ist_oben!-->  Schranke_oben
Schranke_hebt --Zug_Einfahrt_Signal?-->  (C) Senk_befehlen  --Schranke_schliessen!-->  Schranke_senkt
```

Die committed Locations (C) sind kein Modellierungsfehler. Sie entsprechen genau dem Run-to-Completion-Schritt in CREATE, in dem ohne Zeitverlust Event empfangen und Folge-Event gesendet wird. Das gehört in die Beschreibung „Abbildung Ausführungs- ↔ Verifikationsmodell“ (Assignment Kap. 2.5).

**Vereinfachung für die Lampen:** Statt `Licht_gruen!` usw. könnt ihr in UPPAAL globale Variablen setzen (`auto_gruen = true`, `zug_gruen = true`). Die Lampen haben keinen eigenen Automaten; das spart Kanäle und committed Locations. Diese Abstraktion in der Doku begründen.

---

## 4. Check: Sind alle Anforderungen des Professors abgedeckt?

Legende:
- ✅ erledigt (im Modell bzw. in `statecharts_vollstaendig.md`)
- 🟡 vorbereitet, aber noch umzusetzen
- ❌ fehlt noch

### 4.1 Notationsanforderungen (LösungStateChart.pdf + Vorlesung)

| Anforderung des Profs | Status | Wo |
|---|---|---|
| `@EventDriven` | ✅ | Definitionsbereich, Zeile 1 |
| Definitions- und Modellbereich getrennt | ✅ | Abschnitt 2 und Abschnitte 3–4 |
| Interfaces mit Punkt-Notation (`Sensor.Einfahrt_Signal`) | ✅ | 4 Interfaces + `internal` |
| `in event` nur als Trigger, `out event` nur mit `raise` | ✅ | z. B. `Schranke.Schranke_unten_erreicht` (in) als Trigger, `raise Schranke.Schranke_schliessen` (out) |
| Jede Transition hat einen Trigger (Event oder `after`) | ✅ | auch `Freigabe_pruefen → Zugampel_gruen` hat Trigger + Guard |
| Guards enthalten nur Variablen | ✅ | `[Bahnuebergang_frei]`, `[Schranke_geschlossen]` |
| Entry-Transitionen nur mit Effekten, Variablen initialisiert | ✅ | `/ Bahnuebergang_frei = true`, `/ Schranke_geschlossen = false` |
| Kantenbeschriftung `Trigger [Guard] / Effekt` | ✅ | alle Tabellen |
| Prioritäten bei mehreren Ausgängen | ✅ | Prio-Spalten in 4.3 und 4.4 |
| Nebenläufigkeit / Hierarchie sinnvoll genutzt | ✅ | 5 orthogonale Regionen |
| Timer (`after`) | ✅ | `after Vorwarnzeit s`, `after Gelbzeit s` |

### 4.2 Assignment-Anforderungen

| Kap. | Anforderung | Status | Kommentar |
|---|---|---|---|
| Rahmen | ≥ 2 interagierende Komponenten | ✅ | Ablaufsteuerung (`Sensorsignale`) + Sicherheitsüberwachung (`Belegung`) + Aktorregionen |
| Rahmen | ≥ 1 Zeitbedingung | ✅ | 20 s Vorwarnzeit, 3 s Gelb |
| Rahmen | Normalablauf + ≥ 2 Stör-/Grenzfälle | 🟡 | Normalablauf ✅, S1 (Übergang belegt) ✅, Folgezug während Heben ✅. **Schranken-Timeout** (Abschnitt 8) noch ins Modell übernehmen |
| Rahmen | simulierte Sensoren/Aktoren mit Rückwirkung | 🟡 | konzipiert (Abschnitt 10), Code fehlt |
| 1.1 | Use-Case-Beschreibung, Systemgrenze, typischer Ablauf | 🟡 | Systemgrenze ✅, Ablauf ✅ (Abschnitt 6); **kurzer Fließtext zum Use Case/Nutzen fehlt** |
| 1.1 | ≥ 6 **prüfbare** Anforderungen mit IDs | 🟡 | R1–R6 + S1 vorhanden, aber **nicht prüfbar formuliert** (siehe 4.3) |
| 1.2 | Akzeptanzkriterium je Anforderung | ❌ | fehlt in `Anforderunge.md` |
| 1.3 | ≥ 2 Stör-/Grenzfälle beschrieben | 🟡 | S1 vorhanden; Schranken-Timeout und Zeitgrenze ergänzen |
| 1.4 | Annahmen getrennt (Umgebung vs. Steuerung) | 🟡 | vorhanden, aber „Annahmen an die Steuerung“ sind eigentlich **Umgebungsannahmen** (Sensoren, Nachrichten, Bremsweg). Umbenennen. S2 streichen |
| 2.1 | Systemübersicht + Schnittstellen | ✅ | Abschnitt 1 |
| 2.2 | ausführbares Statechart mit Initialzuständen, Events, Guards, Aktionen, Zeit | ✅ | Abschnitte 2–4 (noch in CREATE nachbauen) |
| 2.3 | Ausführungssemantik (gleichzeitige Events, Timeouts, Prioritäten, Start, Wiederanlauf) | ✅ | Abschnitt 5 (im Simulator bestätigen) |
| 2.4 | Verifikationsmodell inkl. Umgebung | 🟡 | Templates spezifiziert (Abschnitt 9), in UPPAAL zu bauen |
| 2.5 | Abbildung Statechart ↔ UPPAAL, Abstraktionen | 🟡 | Tabelle in Abschnitt 9 + Kapitel 3 hier; in der Doku ausformulieren |
| 3 | ≥ 5 Eigenschaften (2× Sicherheit, Fortschritt, Zeit, Deadlock) | 🟡 | P1–P6 formuliert, noch nicht ausgeführt |
| 3 | Plausibilitätsprüfungen (Erreichbarkeit) | 🟡 | E1–E3 formuliert |
| 3 | Gegenbeispiel mit Korrektur | 🟡 | Variante „Guard `[Bahnuebergang_frei]` entfernen“ geplant |
| 4 | Codegenerierung, generierter Code getrennt von handgeschriebenem | ❌ | `.sgen` anlegen, ROS-Wrapper schreiben |
| 4 | Modellzeit/Timer/Ereignisreihenfolge in der Implementierung beschreiben | ❌ | |
| 5 | Simulation mit 4 Szenarien (Normal, Stör 1, Stör 2, Zeitgrenze ×3) | ❌ | Szenarien skizziert (Abschnitte 6, 8, 10) |
| 5 | Logs mit Zeitstempeln, Assertions/Plots | ❌ | |
| 5 | Zuordnungstabelle Anforderung → Modell → Eigenschaft → Code → Test | 🟡 | Basis in Abschnitt 7; Spalten „Codebezug“ und „Test-ID“ ergänzen |
| 5 | Modelländerung einmal durch die ganze Kette | ❌ | vorbereitet: `Vorwarnzeit` 20 → 15 s ändern |

### 4.3 Eure Anforderungen: Problem und Verbesserungsvorschlag

Der Prof verlangt **prüfbare** Formulierungen mit **beobachtbarem Akzeptanzkriterium**. Formulierungen wie „sendet ein Signal“ oder „schaltet auf Rot“ ohne Zeitangabe sind nicht prüfbar. Außerdem weicht das Modell bewusst an zwei Stellen ab (gelbe Phase, grün erst nach Schranke oben). Die Anforderungen sollten deshalb an das Modell angeglichen werden. Vorschlag zum Ersetzen in `Anforderunge.md`:

| ID | Art | Anforderung | Akzeptanzkriterium |
|---|---|---|---|
| R1 | Funktion | Bei einer Meldung des Einfahrtsensors leitet die Steuerung den Schließvorgang ein. | Spätestens im selben Ausführungsschritt nach `Einfahrt_Signal` ist die Auto-Ampel gelb und der Vorwarntimer gestartet. |
| R2 | Zeit | Die Auto-Ampel zeigt nach der Einfahrtmeldung 3 s Gelb und dann Rot. | `Licht_rot` erfolgt 3 s (± 1 Simulationstick) nach `Einfahrt_Signal`. |
| R3 | Zeit | Die Schranke beginnt 20 s nach der Einfahrtmeldung zu schließen. | `Schranke_schliessen` erfolgt 20 s (± 1 Tick) nach `Einfahrt_Signal`, nie früher. |
| R4 | Sicherheit | Die Zug-Ampel ist nur grün, wenn die Schranke unten ist **und** der Übergang frei ist. | In keinem Log-Eintrag ist die Zug-Ampel grün, während die Schranke nicht in Endlage unten ist oder der Übergang belegt ist (UPPAAL P1/P2). |
| R5 | Funktion | Bei einer Meldung des Ausfahrtsensors wird die Zug-Ampel rot und die Schranke öffnet. | Im selben Ausführungsschritt nach `Ausfahrt_Signal` erfolgen `Zug_Stop_Signal` und `Schranke_oeffnen`. |
| R6 | Fortschritt / Sicherheit | Die Auto-Ampel wird erst grün, wenn die Schranke ihre obere Endlage gemeldet hat. | `Licht_gruen` erfolgt im selben Schritt wie `Schranke_oben_erreicht`, nie davor (P3, P4). |
| S1 | Sicherheit | Steht ein Verkehrsteilnehmer auf dem Übergang, bleibt oder wird die Zug-Ampel rot. | Nach `Verkehrsteilnehmer_erkannt` ist kein `Zug_Freigabe_erteilen` zu beobachten, bis `Bahnuebergang_frei_gemeldet` kommt (P2). |
| S2 *(neu, ersetzt Handbetrieb)* | Sicherheit / Zeit | Meldet die Schranke 10 s nach dem Schließbefehl keine Endlage unten, wird eine Störung gemeldet; die Zug-Ampel bleibt rot. | `Schranke_Stoerung_gemeldet` erfolgt 10 s nach `Schranke_schliessen`, wenn keine Endlage kommt; kein `Zug_Freigabe_erteilen` bis zur Endlagenmeldung. |

Die **Annahmen** sollten so umsortiert werden:

- **Umgebung:**
  - Sensoren melden korrekt, und es gibt keinen Nachrichtenverlust.
  - Die Sensorlatenz ist vernachlässigbar.
  - Der Zug hält vor roter Zug-Ampel (EBO).
  - Verkehrsteilnehmer fahren nicht bei Rot (StVO) und verlassen den Übergang innerhalb von 10 s.
  - Die Schranke braucht 4–6 s pro Bewegung.
  - Der Abstand vom Einfahrtsensor zum Übergang reicht für 20 s Vorwarnzeit plus Schließzeit.
  - Immer höchstens ein Zug ist im Abschnitt.
- **Steuerung:**
  - Ereignisse werden nacheinander im Run-to-Completion-Verfahren verarbeitet.
  - Die Zeiten beziehen sich auf die Simulationszeit.

---

## 5. Warum entsprechen die Statecharts den Anforderungen?

### 5.1 Fachlich: jede Anforderung hat eine konkrete Modellstelle

| Anf. | Warum ist sie erfüllt? |
|---|---|
| **R1** | `Sensorsignale` reagiert auf `Sensor.Einfahrt_Signal` und sendet `raise Zug_Einfahrt_Signal` als **Broadcast**. Im selben Schritt reagieren `Schranke`, `Autoampel` und `Zugampel`. Damit „sendet der Sensor ein Signal an Schranke und Autoampel“ – das ist R1. |
| **R2** | `Autoampel`: `Ampel_gruen --Zug_Einfahrt_Signal--> Ampel_gelb --after Gelbzeit s--> Ampel_rot`, und `Ampel_rot` hat `entry / raise Autoampel.Licht_rot`. Die Gelbphase ist eine realistische Verfeinerung (StVO). |
| **R3** | `Schranke`: `Schranke_oben --Zug_Einfahrt_Signal--> Schranke_wartet --after Vorwarnzeit s--> Schranke_senkt` mit `entry / raise Schranke.Schranke_schliessen`. Das sind exakt 20 s. |
| **R4** | Der einzige Weg nach `Zugampel_gruen` führt über `Freigabe_pruefen` mit `Schranke_ist_unten [Bahnuebergang_frei]` oder `Sensor.Bahnuebergang_frei_gemeldet [Schranke_geschlossen]`. Beide Bedingungen müssen wahr sein, egal in welcher Reihenfolge sie eintreten. |
| **R5** | `Sensorsignale`: `Stop_Signal --Sensor.Ausfahrt_Signal / raise Zug_Ausfahrt_Signal--> Durchfahrt_Signal`. Das ist wieder ein Broadcast an alle Regionen. |
| **R6** | `Schranke_unten --Zug_Ausfahrt_Signal--> Schranke_hebt` (Schranke geht hoch) und `Ampel_rot --Schranke_ist_oben--> Ampel_gruen` (Ampel grün, sobald oben). Sicherer als wörtlich „gleichzeitig“, weil sonst Autos unter die hochfahrende Schranke fahren. |
| **S1** | Die Region `Belegung` hält `Bahnuebergang_frei` aktuell. Ist jemand auf dem Übergang, ist der Guard in `Freigabe_pruefen` falsch, und die Zug-Ampel bleibt rot. Kommt jemand **während** Grün dazu, schaltet `Zugampel_gruen --Sensor.Verkehrsteilnehmer_erkannt--> Freigabe_pruefen` zurück auf Rot. Auch der Teil „Schranke hat Störung“ ist abgedeckt: Meldet die Schranke nie `unten`, kommt `Schranke_ist_unten` nie, und die Zug-Ampel bleibt in `Freigabe_pruefen`, also **rot**. Das ist ein „fail-safe“-Design. |

### 5.2 Formal: warum es „korrekt notiert“ ist

- **Kein Nichtdeterminismus:**
  - Aus keinem Zustand gehen zwei Transitionen mit demselben Trigger, die gleichzeitig schalten könnten.
  - Wo mehrere Ausgänge existieren, sind Prioritäten vergeben.
  - Die Reihenfolge der Regionen ist festgelegt, z. B. `Belegung` vor `Zugampel`, damit die Variable schon aktualisiert ist.
- **Keine Deadlocks durch fehlende Trigger:**
  - Jede Transition hat ein Event oder `after`.
  - Im alten Modell gab es Transitionen nur mit Guard (`Schranke_unten && Bahnübergang_leer`). In einem event-getriebenen Statechart würden die **nie** schalten, weil nichts sie auslöst.
- **Konsistente Grundstellung:**
  - Ampel grün, Schranke oben, Zug-Ampel rot, Übergang leer, kein Zug.
  - Das passt zur realen Ausgangslage. Im alten Modell war die Schranke unten und die Auto-Ampel rot, obwohl kein Zug da war.
- **Moore-Prinzip für Aktoren:**
  - Jede Lampe bzw. jeder Motorbefehl steht als `entry` im Zustand.
  - Dadurch gilt: In Zustand X ist Aktor Y immer in Stellung Z. Das macht Verifikation und Logauswertung einfach.
- **Namenskonvention erhalten:**
  - Eure Namen (`Ampel_rot/gruen`, `Zugampel_rot/gruen`, `Schranke_unten/oben`, `Stop_Signal`, `Durchfahrt_Signal`, `Bahnuebergang_leer/voll`, `Freigabe_pruefen`, `Zug_Einfahrt_Signal`, `Schranke_schliessen` …) sind beibehalten.
  - Es wurden nur Umlaute ersetzt und fehlende Zustände ergänzt.

### 5.3 Bewusste Abweichungen (in der Doku begründen!)

| Abweichung | Begründung |
|---|---|
| Gelbphase 3 s statt direkt Rot | realistisch (StVO); gleichzeitig die zweite Zeitbedingung für Verifikation und Zeitgrenzfall |
| Auto-Ampel grün erst bei `Schranke_oben_erreicht` | Sicherheit: kein Einfahren unter die sich bewegende Schranke |
| Kein Handbetrieb (S2 entfernt) | Teamentscheidung: vollautomatisch; reduziert Komplexität, Fokus auf Statecharts + ROS |
| Nur ein Zug gleichzeitig | Systemgrenze; Folgezug nur als Grenzfall „Einfahrt während Heben“ |

---

## 6. `raise` – was ist das, und wo steht es in unseren Statecharts?

### 6.1 Was `raise` bedeutet

In itemis CREATE heißt `raise X`: **„Löse jetzt das Event X aus.“** Es ist eine **Aktion** (steht also immer **hinter** dem `/`) und kein Trigger. Es gibt zwei Fälle:

1. **`raise` eines `out event`** → Nachricht **nach außen**, z. B. an einen Aktor.
   - Beispiel vom Prof: `after 3s / raise Status.arrived`. Der Fahrstuhl meldet nach außen, dass er angekommen ist.
   - Im generierten Code wird daraus ein Callback bzw. Observer. Euer ROS-Node hört darauf und publiziert ein Topic.
2. **`raise` eines internen `event`** → **Broadcast** innerhalb des Statecharts.
   - Andere Regionen können dieses Event als Trigger benutzen.
   - So „reden“ parallele Regionen miteinander (Vorlesung: Broadcast-Kommunikation in Statecharts).

Die Gegenrichtung: Ein `in event` wird **nicht** mit `raise` ausgelöst. Es kommt von außen, im Simulator per Klick und im Code per `raise_…()`-Methode aus dem ROS-Node. Im Statechart steht es nur **als Trigger vor** dem `/`. Genau das ist die Prof-Regel „in event nur als Trigger, out event nur mit raise“.

### 6.2 `raise` ist in unseren Statecharts sehr wohl drin

Es steht nur nicht überall sichtbar in den **Mermaid-Bildern**. Mermaid kann keine Entry-Aktionen in Zuständen darstellen. Deshalb stehen sie in den **Tabellen** 4.1–4.5 von `statecharts_vollstaendig.md`. In CREATE schreibt ihr sie in den Zustand. Vollständige Liste aller `raise`-Stellen:

| Region | Wo | `raise` | Art |
|---|---|---|---|
| Sensorsignale | Transition `Durchfahrt_Signal → Stop_Signal` | `raise Zug_Einfahrt_Signal` | intern (Broadcast) |
| Sensorsignale | Transition `Stop_Signal → Durchfahrt_Signal` | `raise Zug_Ausfahrt_Signal` | intern (Broadcast) |
| Zugampel | `Zugampel_rot` entry | `raise Zugampel.Zug_Stop_Signal` | out → Zug-Ampel |
| Zugampel | `Zugampel_gruen` entry | `raise Zugampel.Zug_Freigabe_erteilen` | out → Zug-Ampel |
| Zugampel | Transition `Zugampel_gruen → Freigabe_pruefen` | `raise Zugampel.Zug_Stop_Signal` | out → Zug-Ampel |
| Schranke | `Schranke_oben` entry | `raise Schranke_ist_oben` | intern (→ Autoampel) |
| Schranke | `Schranke_senkt` entry | `raise Schranke.Schranke_schliessen` | out → Motor |
| Schranke | `Schranke_unten` entry | `raise Schranke_ist_unten` | intern (→ Zugampel) |
| Schranke | `Schranke_hebt` entry | `raise Schranke.Schranke_oeffnen` | out → Motor |
| Autoampel | `Ampel_gruen` / `Ampel_gelb` / `Ampel_rot` entry | `raise Autoampel.Licht_gruen` / `Licht_gelb` / `Licht_rot` | out → Auto-Ampel |
| *(Erweiterung)* Schranke | `Schranke_Stoerung` entry | `raise Schranke.Schranke_Stoerung_gemeldet` | out → Störungsmeldung |

So würde z. B. der Zustand `Schranke_senkt` in CREATE aussehen:

```
┌──────────────────────────────────────────┐
│ Schranke_senkt                           │
├──────────────────────────────────────────┤
│ entry / raise Schranke.Schranke_schliessen │
└──────────────────────────────────────────┘
```

### 6.3 Warum `entry / raise` statt `raise` an der Transition?

Beides ist korrekt. Der Prof nutzt im Beutel-Beispiel selbst `entry / raise Sensor.check_dust`. Wir legen Aktorbefehle bewusst in `entry`:

- Egal **über welche Transition** man in `Schranke_senkt` kommt (normal aus `Schranke_wartet` oder beim Folgezug aus `Schranke_hebt`), der Motorbefehl wird **immer** gesendet. Man kann ihn an keiner Kante vergessen.

Interne Broadcasts (`Zug_Einfahrt_Signal`) stehen dagegen an der Transition, weil sie zum **Ereignis** gehören und nicht zum Zustand.

### 6.4 Und in UPPAAL?

Dort gibt es kein `raise`. Die Entsprechung ist die **Synchronisation**:
- `raise X` wird zu `X!` (senden).
- Ein Trigger `X` wird zu `X?` (empfangen).
- Interne Broadcasts werden zu `broadcast chan`, genau wie in der Vorlesung (nicht blockierend; wer nicht bereit ist, „verpasst“ die Nachricht, wie ein unbehandeltes Event in CREATE).

---

## 7. Nächste Schritte und was zum Abschluss noch fehlt

### Phase A – Anforderungen fertigstellen (½ Tag)

- [ ] `Anforderunge.md` durch die prüfbare Tabelle aus 4.3 ersetzen. S2 (Handbetrieb) streichen und das neue S2 (Schranken-Timeout) aufnehmen.
- [ ] Annahmen in Umgebung und Steuerung umsortieren (4.3).
- [ ] Kurzen Use-Case-Text schreiben: Problem, Nutzen, Systemgrenze, typischer Ablauf aus Nutzersicht (5–10 Sätze).
- [ ] Mindestens zwei Stör- und Grenzfälle beschreiben:
  - S1 Übergang belegt
  - S2 Schranken-Timeout
  - Zeitgrenze 9,9 / 10,0 / 10,1 s
  - optional: Folgezug während des Hebens

### Phase B – Statechart in itemis CREATE (1 Tag)

- [ ] Modell nach Kapitel 2 nachbauen.
- [ ] **Schranken-Timeout** (Abschnitt 8 der Statecharts-Datei) ins Hauptmodell übernehmen.
- [ ] Im Simulator alle Szenarien durchklicken. Semantik bei internen Events bestätigen und in Abschnitt 5 festhalten.
- [ ] Screenshots des Statecharts für die Doku exportieren. Das Modell selbst (`.sct`) wird mit abgegeben, da „editierbare Modelle“ gefordert sind.

### Phase C – UPPAAL (1–2 Tage)

- [ ] Templates nach Kapitel 3 bauen, inklusive Umgebung (`Zug`, `Motor`, `Verkehr`) und `Beobachter`.
- [ ] P1–P6 und E1–E3 prüfen. Ergebnistabelle mit Anf.-ID, Aussage, Abfrage, Annahmen, Ergebnis, UPPAAL-Version und Modellversion anlegen.
- [ ] Gegenbeispiel-Variante:
  1. Guard `Bahnuebergang_frei` entfernen.
  2. P2 schlägt fehl.
  3. Trace speichern und Ursache erklären.
  4. Guard wieder einsetzen und P2 erneut prüfen; jetzt ist sie erfüllt.
  5. **Beide Modelldateien** abgeben.
- [ ] Mapping-Tabelle CREATE ↔ UPPAAL in der Doku: Locations, Kanäle, committed Locations, Abstraktionen (Lampen als Variablen, ein Zug).

### Phase D – Codegenerierung (½–1 Tag)

- [ ] `.sgen` anlegen (Python für `rclpy` ist am einfachsten) und nach `src-gen/` generieren.
- [ ] Generierungseinstellungen und CREATE-Version dokumentieren.
- [ ] Beschreiben, wie `after` umgesetzt wird (Timer-Service mit ROS-Timer bzw. Simulationszeit `use_sim_time`) und warum ein Single-Threaded Executor das RTC-Prinzip erhält.

### Phase E – ROS-Simulation (2–3 Tage)

- [ ] ROS-2-Paket mit zwei Nodes:
  - `bahnuebergang_steuerung`: dünner Wrapper. Topics → `raise_…()`, out-Event-Callbacks → Topics.
  - `umgebung_sim`: Zugposition, Schrankenwinkel, Verkehrsteilnehmer. Rückwirkung über Ampelzustände.
- [ ] Logging: Zeitstempel, Eingaben, Zustandswechsel (aktive Zustände des generierten Codes abfragen), Aktorausgaben → CSV bzw. `rosbag`.
- [ ] Launch-Dateien bzw. Parameter für die Szenarien:
  - **T1** Normalbetrieb
  - **T2** Störfall 1: Verkehrsteilnehmer auf dem Übergang
  - **T3** Störfall 2: Schranke klemmt (Endlage kommt nicht bzw. zu spät) inkl. Wiederanlauf
  - **T4a/b/c** Zeitgrenze: Endlage bei 9,9 / 10,0 / 10,1 s nach dem Schließbefehl
- [ ] Auswertungsskript mit **Assertions** (z. B. „nie Zug-Ampel grün ∧ Schranke nicht unten“) und einem **Plot** (Zeitachse: Schrankenwinkel, Ampelzustände, Zugposition). Screenshots allein reichen nicht.
- [ ] Pro Szenario dokumentieren: Ausgangszustand, Eingaben, Parameter, erwartet, tatsächlich, bestanden ja/nein, ggf. Seed.

### Phase F – Nachvollziehbarkeit und Modelländerung (½ Tag)

- [ ] Zuordnungstabelle vervollständigen: Anforderung | Modellstelle | Eigenschaft (P-ID) | Codebezug (generierte Funktion) | Szenario (T-ID). Basis ist Abschnitt 7 der Statecharts-Datei.
- [ ] Kennzeichnen, welche Anforderungen nur per Simulation geprüft werden, und deren Grenzen nennen.
- [ ] **Modelländerung** einmal durch die ganze Kette:
  1. `Vorwarnzeit` 20 → 15 s ändern.
  2. In UPPAAL die betroffenen Eigenschaften (Zeit, Fortschritt) erneut prüfen.
  3. Code neu generieren.
  4. T1 wiederholen.
  5. Erwartete und beobachtete Wirkung vergleichen (Schließbefehl 5 s früher).

### Abgabe-Checkliste

- [ ] Doku: Use Case, Anforderungen + Akzeptanzkriterien, Annahmen, Systemübersicht, Schnittstellen, Statecharts, Semantik, UPPAAL-Modell + Mapping, Verifikationstabelle, Gegenbeispiel, Codegenerierung, Simulation, Szenario-Ergebnisse, Zuordnungstabelle, Modelländerung
- [ ] `Bahnuebergang.sct` + `.sgen` (CREATE)
- [ ] `bahnuebergang.xml` + `bahnuebergang_fehlerhaft.xml` (UPPAAL) + Query-Datei `.q`
- [ ] ROS-Paket (generierter Code in `src-gen/` getrennt von handgeschriebenem Code) + README mit Start-Befehlen
- [ ] Logs, Plots und Auswertungsskript

> **Tipp für eine sehr gute Note:** Der Prof bewertet vor allem die **durchgängige Kette**. Jede Anforderung soll sich vom Modell über die Verifikation und den Code bis zum Testlog verfolgen lassen. Lieber ein kleines, aber lückenlos nachvollziehbares System als ein großes mit Lücken.
