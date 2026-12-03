Embedded Systems Engineering Projektassignment

HWR Berlin *·* Wintersemester 2026/27 Prof. Dr.-Ing. Sebastian Schlesinger

# Vom Use Case zum simulierten System

### Projektassignment: Model-Driven Engineering

## Euer Auftrag

Entwickelt ein eingebettetes System für einen selbst gewählten Anwendungsfall. Beschreibt seine Anforderungen, modelliert sein Verhalten, verifiziert ausgewählte Eigenschaften und überführt die Steuerungsmodelle durch Codegenerierung in eine ausführbare Implementierung. Führt den erzeugten Code anschließend in einer Simulation aus und überprüft, ob das System die Anforderungen erfüllt.

**Use Case** *−→* **Anforderungen** *−→* **Modelle** *−→* **Verifikation** *−→* **Codegenerierung** *−→* **Simulation**

Die Entwicklung ist iterativ: Erkenntnisse aus Verifikation und Simulation fließen in Anforderungen und Modelle zurück. Ziel ist eine nachvollziehbare Entwicklungskette, in der Modelle die Implementierung tatsächlich bestimmen.

**Simulation genügt vollständig.** Eine Ausführung auf realen Robotern ist freiwillig und keine Voraussetzung für die volle Punktzahl. Da nur wenige Roboter verfügbar sind, wird der Hardwarezugang nicht bewertet.

## Lernziele

Nach Abschluss könnt ihr einen Anwendungsfall sinnvoll abgrenzen, Verhalten und Zeitbedingungen präzise modellieren, formale Eigenschaften prüfen und Gegenbeispiele auswerten. Ihr könnt eine modellgetriebene Implementierung reproduzieren und erklären, welche Aussagen die Verifikation für das Modell und welche Aussagen die Simulation für die Implementierung ermöglicht.

## Umfang und Rahmen

Wählt einen kleinen, aber vollständigen Anwendungsfall. Geeignet sind beispielsweise ein Transportroboter mit Hindernisbehandlung, die Koordination zweier Roboter an einer Engstelle, eine Sortieranlage oder eine automatische Tür mit Sicherheitsüberwachung. Ein nichtrobotisches eingebettetes System ist ebenso möglich.

Euer System muss folgende Aspekte sinnvoll enthalten:

- mindestens zwei interagierende Komponenten, etwa Ablaufsteuerung und Sicherheitsüberwachung; zwei Roboter sind nicht erforderlich;
- mindestens eine explizite Zeitbedingung, etwa Timeout oder Reaktionsfrist;
- einen Normalablauf sowie mindestens zwei unterschiedliche Stör- oder Grenzfälle;
- simulierte Sensoreingaben und Aktorausgaben mit einer nachvollziehbaren Rückwirkung auf die simulierte Umgebung. Eine einfache diskrete Umgebungssimulation reicht aus; eine aufwendige 3D-Welt oder eine vollständige Navigationslösung ist nicht erforderlich. Teamgröße, Abgabetermin und organisatorischer Ablauf werden separat bekannt gegeben.

## 1 Use Case und Anforderungen

Beschreibt das Problem, den Nutzen und die Systemgrenze: Was übernimmt eure Steuerung, was gehört zur Umgebung, und was wird bewusst nicht betrachtet? Beschreibt einen typischen Ablauf aus Sicht der späteren Nutzung.

1. Formuliert mindestens **sechs prüfbare Anforderungen** mit eindeutigen IDs (z.B. R1–R6). Deckt dabei Funktionalität, Sicherheit, Fortschritt und Zeitverhalten ab. Vermeidet unbestimmte Formulierungen wie „reagiert schnell“.
2. Legt für jede Anforderung ein beobachtbares Akzeptanzkriterium fest. Beispiel: Nach dem Ausbleiben eines Sensorsignals wird spätestens nach einer festgelegten Zeit die Fahrfreigabe entzogen.
3. Beschreibt mindestens zwei Stör- oder Grenzfälle, etwa einen Signalausfall, eine blockierte Ressource oder ein Ereignis genau an einer Timeout-Grenze.
4. Haltet Annahmen explizit fest, z.B. über Sensorlatenz, Nachrichtenverlust, Bremsverhalten oder die spätere Freigabe einer blockierten Strecke. Trennt Annahmen über die Umgebung von Anforderungen an die Steuerung. **Ergebnis:** Kurze Use-Case-Beschreibung, Anforderungstabelle mit Akzeptanzkriterien und dokumentierte Umgebungsannahmen.
## 2 Architektur und Verhaltensmodelle

1. Zeichnet eine Systemübersicht mit Steuerungskomponenten, Umgebung, Sensoren, Aktoren und Kom- munikationsbeziehungen. Definiert die Schnittstellen: Ereignisse, Daten, Einheiten und gegebenenfalls Wertebereiche.
2. Modelliert das Steuerungsverhalten als ausführbare Statecharts oder in einem vergleichbaren präzisen Formalismus. Gebt Initialzustände, Ereignisse, Guards, Aktionen und Zeitbedingungen an. Nutzt Hierarchie oder Nebenläufigkeit, wenn dies fachlich sinnvoll ist.
3. Legt die Ausführungssemantik fest: Wie werden gleichzeitige Ereignisse, Timeouts, Prioritäten und nicht behandelte Ereignisse verarbeitet? Was passiert beim Start, im Fehlerfall und beim Wiederanlauf?
4. Erstellt ein geeignetes Verifikationsmodell, beispielsweise als Netzwerk von Timed Automata in UPPAAL. Modelliert auch das für die Eigenschaften relevante Umgebungsverhalten einschließlich der betrachteten Störungen.
5. Beschreibt die Abbildung zwischen Ausführungs- und Verifikationsmodell. Welche Zustände und Ereignisse entsprechen einander? Welche Details werden abstrahiert? Welche Annahmen schränken die Aussagekraft ein? **Ergebnis:** Architekturübersicht, editierbare Modelle, lesbare Diagramme sowie eine Beschreibung von Semantik, Abstraktionen und Modellzuordnung. **Werkzeuge:** Die aus der Veranstaltung bekannten Statecharts und Timed Automata bieten sich an. Prüft früh, ob eure verfügbare Werkzeugkette den benötigten Codeexport unterstützt.

## 3 Eigenschaften formal verifizieren

Verifiziert mindestens **fünf Eigenschaften** mit Bezug auf eure Anforderungen. Enthalten sein müssen:

1. **Zwei Sicherheitseigenschaften:** Unerwünschte Zustände oder Kombinationen werden niemals erreicht, beispielsweise gleichzeitige Freigaben für eine gemeinsam genutzte Engstelle.
2. **Eine Fortschrittseigenschaft:** Auf eine Anforderung folgt unter expliziten Annahmen schließlich eine passende Reaktion. Die bloße Erreichbarkeit eines Zielzustands genügt dafür nicht.
3. **Eine zeitbeschränkte Eigenschaft:** Eine Reaktion erfolgt innerhalb einer festgelegten Frist. Definiert auslösendes Ereignis, Zielereignis und Zeiteinheit. Verwendet bei Bedarf einen Beobachterautomaten, der eine Fristverletzung erkennt.
4. **Deadlock-Freiheit:** Prüft das zusammengesetzte System einschließlich Umgebung. Erläutert gegebenenfalls, wie beabsichtigte Endzustände modelliert sind. Dokumentiert für jede Eigenschaft die Anforderungs-ID, die natürlichsprachliche Aussage, die ausführbare formale Abfrage, notwendige Annahmen und das Prüfergebnis. Gebt Werkzeugversion und verwendete Modellversion an. Ein abgebrochener oder unentschiedener Prüflauf ist kein Nachweis. **Plausibilität der Nachweise:** Prüft zusätzlich, dass relevante Auslöser und Betriebszustände tatsächlich erreichbar sind. Eine Aussage über eine Fehlerreaktion ist wenig aussagekräftig, wenn das Modell den Fehler niemals zulässt. Begründet bei Fortschrittseigenschaften insbesondere eure Annahmen über Umgebung und Zeitfortschritt. **Arbeit mit Gegenbeispielen:** Dokumentiert mindestens eine verletzte Eigenschaft mit Gegenbeispiel, Ursache, Korrektur und erneutem Prüfergebnis. Falls euer Ausgangsmodell keine Verletzung zeigt, erzeugt dafür eine separate fehlerhafte Modellvariante, etwa durch eine entfernte Schutzbedingung. Gebt beide Varianten ab. Schwächt Anforderungen nicht lediglich ab, damit die Abfragen erfolgreich sind. **Ergebnis:** Ausführbare Verifikationsabfragen, Ergebnistabelle und ein nachvollziehbar analysiertes Gegenbeispiel einschließlich Korrektur.
## 4 Modelle in Code überführen

Generiert den Code für die wesentliche zustandsbasierte Steuerungslogik automatisch aus euren Ausführungsmodellen. Ein vorhandener Generator oder ein eigener kleiner Generator ist zulässig.

Handgeschriebener Code darf Sensor- und Aktoranbindung, Kommunikation, Simulationsumgebung und Laufzeitintegration übernehmen. Trennt ihn klar vom generierten Code und verändert generierte Dateien nicht nachträglich von Hand. Dokumentiert die Generierung einschließlich aller benötigten Einstellungen.

Erläutert, wie Modellzeit, Timer, Ereignisreihenfolge und Nebenläufigkeit in der Implementierung umgesetzt werden. Bei getrennten Verifikations- und Ausführungsmodellen ist die Übereinstimmung zu begründen; der Nachweis am Verifikationsmodell beweist nicht automatisch die Korrektheit des erzeugten Codes.

**Ergebnis:** Ausführbare Generierung, erzeugter Steuerungscode, Integrationscode und eine Beschreibung der Abbildung von Modellsemantik auf Laufzeitverhalten.

## 5 Generierten Code in der Simulation validieren

Bindet den erzeugten Code in eine simulierte Umgebung ein. Die Steuerung muss simulierte Sensordaten verarbeiten und durch ihre Ausgaben den weiteren Simulationsverlauf beeinflussen. Ein reines Abspielen vorgefertigter Zustandsfolgen oder ausschließliches Simulieren des Modells im Modellierungswerkzeug genügt nicht.

Eine eigene kleine Umgebungssimulation ist ebenso zulässig wie eine vorhandene Robotiksimulation. Beschreibt die simulierte Dynamik und ihre Vereinfachungen. Definiert, ob eure Zeitbedingungen auf Simulati- onszeit oder realer Laufzeit beruhen.

### Pflichtszenarien

#### Führt mindestens vier reproduzierbare Szenarien aus:

1. **Normalbetrieb:** Der Use Case wird erfolgreich durchlaufen.
2. **Störfall 1:** Eine ausgewählte Störung wird gezielt ausgelöst; die spezifizierte Fehlerreaktion wird geprüft.
3. **Störfall 2:** Eine andere Störung oder kritische Interaktion tritt auf; prüft das vorgesehene Verhalten einschließlich Wiederanlauf, sofern vorgesehen.
4. **Zeitlicher Grenzfall:** Prüft ein relevantes Ereignis unmittelbar vor, an und nach einer festgelegten Zeitgrenze als drei Varianten dieses Szenarios. Begründet das erwartete Verhalten anhand eurer Semantik und Zeitauflösung. Haltet je Szenario Ausgangszustand, Eingaben bzw. Störungsinjektion, Parameter, erwartetes Verhalten, tatsächliches Ergebnis und bestanden/nicht bestanden fest. Gebt bei Zufallseinflüssen den Seed an. Pro- tokolliert mindestens Zeitstempel, relevante Zustandswechsel, Eingaben und Aktorausgaben. Verwendet Messwerte, Assertions oder Plots für die Auswertung; Screenshots allein genügen nicht.
### Nachvollziehbarkeit und Modelländerung

Erstellt eine kompakte Zuordnungstabelle für alle Anforderungen:

|Anforderung|Modellstelle|Eigenschaft|Codebezug|Szenario|
|---|---|---|---|---|
|R...|Zustand/Transition|Abfrage-ID gründung|oder Be- Generierte Funktion|Test-ID|

Nicht jede Anforderung muss formal verifiziert werden. Kennzeichnet, welche Anforderungen ihr durch Simulation prüft und welche Grenzen dabei bleiben.

Demonstriert außerdem an **einer kleinen Modelländerung**, etwa einer geänderten Timeout-Dauer, die Entwicklungskette erneut: Modell ändern, betroffene Eigenschaften prüfen, Code neu generieren und ein betroffenes Simulationsszenario wiederholen. Dokumentiert die erwarteten und beobachteten Auswirkungen.

**Ergebnis:** Startbare Simulation, Szenarien mit Testauswertung und Logs, Zuordnungstabelle sowie Nachweis einer durchgängigen Modelländerung.

### Optionale Hardwareausführung

Wer Zugang zu einem geeigneten Roboter hat, kann den generierten Steuerungscode zusätzlich auf Hardware ausführen. Dokumentiert notwendige Adapter sowie Unterschiede zur Simulation. Die verpflichtenden Simulationsnachweise bleiben bestehen; die Hardwaredemonstration führt weder zu Zusatzpunkten noch zu Nachteilen für andere Teams.