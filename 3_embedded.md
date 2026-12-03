# Embedded Systems Engineering

# State Charts

Prof. Dr.-Ing. Sebastian Schlesinger Professor of Business Computer Science Cybersecurity and Embedded Systems Engineering

Prof. Dr. Sebastian Schlesinger

### <u>Überblick über die gesamte Vorlesung</u>

Eingebettete Validierung und Entwurf Eingebetteter Systeme Implementierung Systeme Verifikation Modell-basierte Entwicklung

Definition Testen Programmiersprachen Endliche Signalfluss-Automaten orientierte Sprachen Eigenschaften Simulation (Simulink) Statecharts Betriebssysteme

Anforderungen Model Checking Modellierungssprachen Timed Automata SystemC Synthese

### <u>Überblick über die gesamte Vorlesung</u>

Eingebettete Validierung und Entwurf Eingebetteter Systeme Implementierung Systeme Verifikation Modell-basierte Entwicklung

Definition Testen Programmier-sprachen Endliche Endliche Signalfluss-Automaten Automaten orientierte Sprachen Eigenschaften Simulation (Simulink) Statecharts Betriebssysteme

Anforderungen Model Checking Modellierungssprachen Timed Automata SystemC Synthese

### <u>Übersicht über aktuelle Vorlesung</u>

1. Endliche Automaten
2. Statecharts

|•|Statechart-Konstrukte|
|---|---|
|•|Einschub: Syntax versus Semantik|
|•|Statechart-Semantik|
|•|Beispiele|

### <u>Übersicht über aktuelle Vorlesung</u>

1. Endliche Automaten
2. Statecharts

|•|Statechart-Konstrukte|
|---|---|
|•|Einschub: Syntax versus Semantik|
|•|Statechart-Semantik|
|•|Beispiele|

### <u>Recap: Endliche Automaten</u>

- *Finite State Machines* (FSM)
h X

- Zustandsdiagramm
- Übergänge markiert mit f
e[p]

- Externen Ereignissen (f,g,h,e) Y
g

- Bedingungen (p)
- Kann Ereignisse aussenden
h Z

- Beispiel:
- Ereignis e bewirkt Übergang von Zustand X nach Zustand Z, falls Bedingung p erfüllt ist.

### <u>Endliche Automaten</u>

Zwei Arten von FSMs: *Moore* und *Mealy*

- Für beide gilt:
- Kuller/Kästchen = Zustände (*Vertices*)
- Pfeile = Übergänge/Transitionen (*Edges*)
- Transitionen werden durch Ereignisse ausgelöst und durch Bedingungen (*Guards*) abgesichert
- Unterschiede beim Aussenden von Ereignissen

### <u>Moore Automaten</u>

- Ausgabeereignisse in den Zuständen h
X

- Wenn der Automat im Zustand X ist
f und Ereignis e auftritt Y e[p] und Bedingung p erfüllt ist, g gelangt der Automat in den Zustand Z.

- **Solange** Automat in Zustand Z wird das
h Z Ereignis a gesendet (beliebig viele Takte) a

### <u>Mealy Automaten</u>

- Ausgabeereignisse an den Transitionen h
X

- Wenn der Automat im Zustand X ist
f und Ereignis e auftritt Y und Bedingung p erfüllt ist, e[p]/a g gelangt der Automat in den Zustand Z.

- Während der Transition wird **einmalig**
h Z Ereignis a gesendet (genau ein Takt).

<u>Mathematisches Modell (Syntax)</u> 𝐸𝐴 = (𝑆, 𝑠, Σ, Γ, 𝛿, 𝜔)

𝑆 endliche Menge an Zuständen 𝑠₀ eindeutiger Startzustand (aus 𝑆) Σ endliche Menge an Eingabeereignissen Γ endliche Menge an Ausgabeereignissen 𝛿 Zustandsübergangsfunktion (𝑆 𝑥 Σ → 𝑆) 𝜔 Ausgabefunktion (𝑆 𝑥 Σ → Γ oder 𝑆 → Γ)

#### Mealy Moore

## Beispiel: Drehsperre

### Beispiel: Drehsperre

#### Bestandteile:

- **Münzeingabe:** akzeptiert nur 1€- Münzen
- **Bewegungssensor:** wird aktiviert, wenn sich die Sperre um 120° dreht **Verhalten**:
- Wird eine **Münze eingeworfen**, soll die **Drehsperre entriegelt** werden.
- Während einer **Drehung** soll die **Drehsperre verriegelt** sein.
Quelle: Wikimedia Commons

## Beispiel: Drehsperre

### <u>Beispiel: Drehsperre</u>

**Zustände**

- Verriegelt, entriegelt
Bestandteile:

- **Initialer** Zustand: verriegelt
- Münzeingabe: akzeptiert nur 1€-Münzen
- Bewegungssensor: wird aktiviert, wenn sich
**Ereignisse** die Sperre um 120° dreht

- Münze, Drehung
Verhalten:

- Wird eine Münze eingeworfen, soll die
**Übergänge** Drehsperre entriegelt werden.

|verriegelt entriegelt|Münze|Drehung|
|---|---|---|
||entriegelt entriegelt|verriegelt verriegelt|

- Während einer Drehung soll die Drehsperre verriegelt sein.

## Grafische Notation

### Grafische Notation

Kanten repräsentieren **Initialzustand** **Übergänge** Münze Drehungverriegelt entriegeltMünze Drehung Knoten repräsentieren **Zustände**

## Beispiel: Kaffeeautomat

### Beispiel: Kaffeeautomat

- Ein Automat verkauft Kaffee für 2€, akzeptiert 1€- oder 2€-Münzen.
- Überflüssige Münzen werden sofort zurückgegeben.
- Sobald 2€ bezahlt wurden, verstaut der Automat die Münzen und fängt an Kaffee zu kochen (ein Becher wird automatisch ausgegeben).
- Nachdem der Kaffee fertig ist, wartet der Automat bis der Becher entnommen wird.
- Solange der Becher noch nicht entnommen wurde, gibt der Automat weitere eingeworfene Münzen zurück. **Welche Zustände und Ereignisse hat der Automat?** **Zustände Ereignisse**
- **leer** / keine Münzen **(initial)** • **1€-Münze** eingeworfen
- **1€ bezahlt** • **2€-Münze** eingeworfen
- Kaffee **kochend** • Kaffee **fertig** gekocht
- Mit Becher **wartend** • Becher **entnommen** <u>Und wie sieht der Automat aus?</u>

## Kaffeeautomat

### Kaffeeautomat

1€-Münze … 2€-Münze fertig entnommen fertig wartend

2€-Münze

|fertig|…|… 1€-Münze 2€-Münze|
|---|---|---|
|entnommen||entnommen|

leer kochend

1€-Münze 1€ bezahlt 1€-Münze 2€-Münze fertig entnommen … Bei reaktiven deterministischen Systemen kann man **„Self-Loops“ weglassen**: Für alle Ereignisse, zu denen kein Übergang aus dem Zustand spezifiziert wird, wird ein Self-Loop angenommen.

## Moore-Automaten

### Moore-Automaten

Wenn 2€ empfangen werden, muss **die Kontrolleinheit dem** **Münzschlitz mitteilen**, dass er das Geld **verstauen** soll**.**

genommen fertig wartend

- Ausgabeereignisse **in den** **Zuständen**
2€-Münze <u>kochend</u>

- **Beim Betreten** desleer
verstauen Zustands „kochend“ wird das Ereignis „verstauen“ <u>1€-Münze</u> 1€ bezahlt gesendet 1€-Münze 2€-Münze

## Mealy-Automaten

### Mealy-Automaten

Wenn 2€ empfangen werden, muss **die Kontrolleinheit dem** **Münzschlitz mitteilen**, dass er das Geld **verstauen** soll**.**

genommen fertig wartend

- Ausgabeereignisse **an den** **Transitionen**
2€-Münze/verstauen

- **Während der Transition**leer kochend wird das Ereignis „verstauen“ gesendet
<u>1€-Münze</u> 1€ bezahlt 1€-Münze 2€-Münze

## Moore vs. Mealy

### Moore vs. Mealy

Welches Automatenmodell ist **mächtiger**? *Keins. Beide Modelle lassen sich ineinander überführen, sind also gleich mächtig!*

Welches Automatenmodell hat **mehr Zustände**? *Moore Automaten besitzen* <u>mindestens</u> *so viele Zustände wie äquivalente Mealy* *Automaten!*

## Beispiel: Mealy nach Moore

### Beispiel: Mealy nach Moore

Ein Mealy-Automat kann in einen äquivalenten Moore-Automaten überführt werden. Es entstehen aber häufig **zusätzliche Zustände**. 2€-Münze / 1€-Münze / zurückgeben zurückgeben

<u>entnommen</u> wartend fertig

2€-Münze / verstauen 2€-Münze / zurückgeben leer kochend 1€-Münze / zurückgeben

2€-Münze / zurückgeben 1€ bezahlt 1€-Münze 1€-Münze / verstauen

## Beispiel: Mealy nach Moore

### Beispiel: Mealy nach Moore

<u>wartend 2</u> entnommen zurückgeben 2€-Münze 1€-Münze <u>entnommenwartend</u> fertig

2€-Münze / verstauen 2€-Münze / zurückgeben leer kochend 1€-Münze / zurückgeben

2€-Münze / zurückgeben 1€ bezahlt 1€-Münze 1€-Münze / verstauen

## Mealy-nach Moore-Automat

### Mealy-nach Moore-Automat

<u>wartend 2</u> entnommen zurückgeben

2€-Münze 1€-Münze <u>entnommenwartend</u>fertig fertig 2€-Münze 2€-Münze<u>kochend kochend 2</u> leer verstauen zurückgeben 1€-Münze

2€-Münze / zurückgeben 1€ bezahlt 1€-Münze 1€-Münze

## Mealy-nach Moore-Automat

### Mealy-nach Moore-Automat

<u>wartend 2</u> entnommen zurückgeben 2€-Münze 1€-Münze

|entnommen|wartend|fertig|||
|---|---|---|---|---|
|||fertig|2€-Münze||
|leer|2€-Münze|kochend||kochend 2|
||2€-Münze|verstauen|1€-Münze|zurückgeben|

leer 2 zurückgeben 1€-Münze

2€-Münze 1€ bezahlt 1€-Münze 1€-Münze

## Vergleich: Mealy-Kaffeeautomat

### Vergleich: Mealy-Kaffeeautomat

2€-Münze / 1€-Münze / **Kompakter!** zurückgeben zurückgeben

<u>entnommen</u> wartend fertig

2€-Münze / verstauen 2€-Münze / zurückgeben leer kochend 1€-Münze / zurückgeben

2€-Münze / zurückgeben 1€ bezahlt 1€-Münze 1€-Münze / verstauen

## <u>Automaten: Vor- und Nachteile</u>

#### Diskutieren Sie Vor- und Nachteile von Endlichen Automaten für die

#### Modellierung eingebetteter

#### Systeme!

### <u>Automaten: Vor- und Nachteile</u>

|✓|Formale Semantik (Ermöglicht Verifikation)|
|---|---|
|✓|ausführbar|
|✓|Grafische Darstellung, sehr intuitiv|
|✓|Geeignet für Hardware und Software|
|•|Nur atomare Zustände (hierarchischer Entwurf mit Verfeinerungen nicht möglich)|
|•|Zustandsexplosion bei Nebenläufigkeit|

### <u>Tool</u>

[https://www.jflap.org](https://www.jflap.org)

### <u>Zustandsexplosion</u>

### Endliche Automaten haben keine Möglichkeit Nebenläufigkeit zu modellieren

Ø Ausmultiplizieren des gesamten möglichen Verhaltens nötig Ø Exponentieller Anstieg der Anzahl an Zuständen

### <u>Zustandsexplosion</u>

#### Beispiel

- Endlicher Automat wartet auf zwei Eingabesignale (a, b)
- Eingabesignale können in beliebiger Reihenfolge auftreten
- Automat sendet Ausgabesignal (o), wenn **beide** Eingabesignale angekommen sind
#### Wie viele Zustände hat der Automat?

#### Wie viele Zustände hat ein Automat, der auf

#### 3 (4, 5, 100) Eingabesignale wartet?

### Zustandsexplosion

abc ab a c b a b abc a abc abc b c a b c ab ab abc abc abc a / o b / o a / o b / o c / o ab abc **Wie viele Zustände hat ein Automat, der auf** **3 (4, 5, 100) Eingabesignale wartet?**

### <u>Übersicht über aktuelle Vorlesung</u>

1. Endliche Automaten
2. Statecharts

|•|Statechart-Konstrukte|
|---|---|
|•|Einschub: Syntax versus Semantik|
|•|Statechart-Semantik|
|•|Beispiele|

### <u>Modellierung größerer Systeme</u>

**Wie modelliert man folgende Zusammenhänge in Zustandsautomaten?**

- In allen Fahrzuständen führt Bremsen zum Stillstand.
- Das Radio funktioniert gleich, egal ob man fährt oder steht
- Wenn die Kupplung betätigt wurde, wähle den Gang.
- Abfahren besteht aus Angurten, Zündung einschalten, Gang einlegen und Gas geben.

### <u>Modellierung größerer Systeme</u>

**Wie modelliert man folgende Zusammenhänge in Zustandsautomaten?**

Zusammenfassen von Zuständen zu

- In allen Fahrzuständen führt Bremsen zum Stillstand.
einem Oberzustand

- Das Radio funktioniert gleich, egal ob man fährt oder steht
Erklären der Unabhängigkeit (Orthogonalität) von Zuständen

Verlangt nach Ausgabe, falls

- Wenn die Kupplung betätigt wurde, wähle den Gang.
Vorbedingung erfüllt

- Abfahren besteht aus Angurten, Zündung einschalten,
Verfeinerung eines Zustands Gang einlegen und Gas geben.

## Kantenbeschriftung

### <u>Kantenbeschriftung</u>

- Generelle Form der Kantenbeschriftung:
#### event [condition] / reaction

- *Event*: intern oder extern generiert
- *Condition*: Variablenbelegung (x = 5), interner Zustand (in X)
- *Reaction*: Variablenzuweisung (x := 7), Event senden

## Statechart-Konstrukte

### <u>Statechart-Konstrukte</u>

#### Erweiterungen in Zustandsdiagrammen:

- Oder-Zustand (XOR-Komposition)
- Und-Zustand (AND-Komposition)
- Hierarchie und Verfeinerung
- Broadcast
- Zusammenführung
- Historie
- Konditionalkonnektor
- Timer
- Entry-, Exit-, Throughout Actions

### <u>Oder-Zustand</u>

- Zusammenfassung eines Teils des Automaten zu einem Oberzustand
- Innerhalb Oberzustand:
- interner Anfangszustand (Default-Zustand)
- wird bei Übergang in Oberzustand eingenommen
- auch Übergänge in bzw. aus beliebigen internen Zuständen heraus möglich
- Oberzustand selbst ist kein Zustand, d.h. Automat ist immer in einem der internen Zustände
- Beispiel Auto: Alle Zustände, in denen PKW fährt, bilden Oberzustand. Ereignis „Bremsen“ führt heraus.

### <u>Hierarchie und Verfeinerung</u>

- Oberzustand aktiv genau dann wenn einer der Unterzustände aktiv
- höchstens ein Unterzustand aktiv
- schematisch dargestellt durch Schachtelung
- Vorteile
- Reduktion: Zusammenfassen ähnlicher Zustände, insgesamt weniger Kanten
- entspricht Entwurf mittels Verfeinerung

### <u>Beispiel Automat für Auto</u>

#### Fahren

Z_ein Zündung-aus

Z_aus gas_geben Halt bremsen

Fahrt gas_geben

#### Ausrollen Beschleunigen

vom_gas_gehen

### <u>Beispiel: Musik im Auto</u>

#### Musik-hören

Radio_aus R_aus

R_ein Radio_ein

### <u>Und-Zustand</u>

- Teilen eines Oberzustands in Teilautomaten
- Nebenläufige Ausführung der Teilautomaten
- Darstellung im Diagramm: Trennung durch gestrichelte Linien
- Bei Übergang in Und-Zustand:
- Jeder Teilautomat wird in seinem Anfangszustand gestartet

### <u>Beispiel Und-Komposition</u>

Einsteigen

#### Fahren Musik-hören

### <u>Bedingungen und Aktionen</u>

- das Ausführen von Transitionen kann wie in endlichen Automaten an Bedingungen geknüpft werden und Aktionen auslösen
- die Bedingung kann sich auf einen parallelen/nebenläufigen Teilautomaten beziehen
A A

Ereignis (Bedingung) / Aktion a (in C) / b

B B

### Beispiel: Gangschaltung

#### Fahren

Zündung-aus Z_ein Leerlauf Z_aus gas_geben (in Gang-eingelegt) / gang_ gang_ speed := speed + 1 Halt einlegen raus bremsen Gang-eingelegt Fahrtgas_geben (in Gang-eingelegt) / speed := speed + 1

#### Ausrollen Beschleunigen

vom_gas_gehen

#### Gangschaltung

### <u>Broadcast-Kommunikation</u>

- Ereignisse in Statecharts sind global sichtbar • das Auslösen eines Ereignisses stellt *Broadcast* an alle Teilautomaten dar • Ereignisse können daher zur Synchronisation nebenläufiger Prozesse verwendet werden • Eintritt eines Ereignisses löst Übergänge in allen
### Teilautomaten aus

### <u>Join (Zusammenführung)</u>

- Mehrere Übergänge, ausgehend von verschiedenen Teilautomaten eines Und-Zustands, können auf gemeinsamen Nachfolgezustand führen, der nicht zum Und-Zustand gehört.
- Diese Übergänge werden gemeinsam durchgeführt.
- Voraussetzung dafür: alle Ereignisse und Bedingungen, die zu diesen Übergängen führen, müssen eingetreten sein.

## Synchronisation durch Join

### Synchronisation durch Join

Mehrere **Übergänge aus verschiedene Teilautomaten** eines Und-Zustands können **auf gemeinsamen Nachfolgezustand** führen, der nicht zum Und-Zustand gehört.

<u>a</u> NA A <u>b</u> NB B

- Diese Übergänge werden **gemeinsam durchgeführt**.
- **Voraussetzung** dafür: **alle Ereignisseund Bedingungen**, die zu diesen Übergängen führen, müssen eingetreten sein.
- Im **Beispiel**: Übergang aus dem Und-Zustand hinaus **erst nachdem beide Ereignisse** **eintreten** (a und b)

## Synchronisation durch Join

### Synchronisation durch Join

Mehrere **Übergänge aus verschiedene Teilautomaten** eines Und-Zustands können **auf gemeinsamen Nachfolgezustand** führen, der nicht zum Und-Zustand gehört. a

||NA||A|
|---|---|---|---|
|Im Gegensatz dazu erfolgt hier der Übergang aus allen Unterzuständen, möglicherweise bevor a oder b auftreten:|NB|b|B|
||NA|a|A|
||NB|b|B|

<u>cancel</u>

## Nebenläufigkeit ohne Zustandsexplosion

### Nebenläufigkeit ohne <u>Zustandsexplosion</u>

#### Endlicher Automat Statechart

𝑎𝑏 a a b NA A b ത <u>aതb</u> <u>ab</u> NB B

b / o a / o 𝑎𝑏 Erweiterbar: ähnliche Teilautomaten

### <u>History (Gedächtnis)</u>

- Problem: Bei Eintritt in Oberzustand soll vorangegangener Zustand wieder eingenommen werden.
- Gelöst durch History H
- erinnert letzten Zustand auf oberster Ebene
- Rekursive History H<sup>*</sup>
- auch rekursiv für alle internen Zustände

## Beispiel: Musik im Auto mit Historie

### Beispiel: Musik im Auto mit Historie

H R_aus Radio_aus

R_ein Radio_ein Musik-hören

Beim **ersten Betreten** des Oberzustands ist das **Radio aus**, **danach** wird immer **der zuletzt besuchte Zustand** betreten.

## Zurücksetzen der History <u>Zurücksetzen der History</u>

- Beispiel: Herausnahme der Autobatterie löscht Speicher des Radiozustands
H Radio_aus R_aus Batterie_raus/ **history clear** R_ein (Musik-hören) Radio_ein Musik-hören Batterie-Manager

## Konditionalkonnektor

### Konditionalkonnektor

- Übersichtliche Darstellung einer Fallunterscheidung
- Kreis mit „C“ gekennzeichnet
- davon ausgehend mehrere Transitionen (Verzweigung)
- mind. eine Default-Transition ohne Trigger/Bedingung
anzahl < 10

C

## Timer

# Timer

- Zeit für eingebettete Systeme sehr wichtig
- Timer mit Timeout-Events:
*timeout* (*event*,*number*)

2 ms <u>timeout</u> X

a

Wenn *a* nicht innerhalb von *2* Y *ms* eintritt, wird die Transition zu *X*genommen.

## Entry-, Exit-, Throughout Actions

### Entry-, Exit-, <u>Throughout Actions</u>

- Spezifizieren Aktionen, die beim Betreten, Verlassen oder während des Aufenthalts in einem Zustand ausgeführt werden
- **entry** event1, var1 := 0 **exit** event2 **throughout** event3
Je nach Statechart-Dialekt wird statt **throughout** auch **during** verwendet oder eine Zeitangabe wie z.B. **every 5 sec**

### Charakterisierung von Statecharts

### Statecharts =

### Zustandsautomat + Hierarchie

### + Orthogonalität (Unabhängigkeit) + Broadcast-Kommunikation

### + History

### <u>Beispiel (von Harel): Digitale Uhr</u>

- Funktionen:

|•|Zeitangabe|
|---|---|
|•|Stundenbeep, Beepertest|
|•|Zwei unabhängige Alarme|
|•|Stoppuhr|
|•|Licht, Stromschwächenanzeige|

#### Zeichnen Sie ein Statechart, das das Verhalten dieser Uhr modelliert!

### <u>Beispiel (von Harel): Top-Level</u>

### Beispiel (von Harel): Erste Verfeinerung

### Beispiel (von Harel): Zweite Verfeinerung

### Beispiel (von Harel): Gesamtspezifikation

### Aktionen und Datenvariablen

- Es existieren verschiedene Statechart „Dialekte“ (z.B. UML, Stateflow)
- wichtige Erweiterung: Aktionen und Datenvariablen
- z.B. Funktionsaufrufe oder Zuweisungen an Transitionen oder als „entry“ und „exit“ in Zuständen (entry-Aktionen werden beim Betreten des Zustands ausgeführt, exit-Aktionen beim Verlassen)
A Aentry / init() exit / x : = 5 / x := x + 1 up / increaseTemperature() setY / y := x B B B

### <u>Syntax und Semantik</u>

- Es existieren verschiedene Statechart „Dialekte“
- Syntax ist bei allen Statechart-Arten (fast) gleich
- Zustände = Kästen oder Kreise
- Zustandsübergänge = Pfeile
- …
- Semantik abhängig von gewählter Statechart-Art

## Formale Semantik

**Für Programmiersprachen:** **Formale Semantik:** weist syntaktischen Elementen **Programmiersprachen:** Programme

|formale Bedeutung zu||x:=1;|
|---|---|---|
|||while x<3 do|
|In mathematischer Logik:|Semantik: -|denotationell: Ergebnis der Berechnung|
|Aussagenlogik: Formel A v B|-|(sinnvoll bei funktionalen Sprachen) operational: Zustandsübergangsfolge|
|Semantik: Wahrheitstafel||(sinnvoll bei imperativen Sprachen))|

```
x:=x+1
```
**Semantik für Beispielprogramm:**

|A v B|A = 0|A = 1|
|---|---|---|
|B = 0|0|1|
|B = 1|1|1|

- Ergebnis der Berechnung: (x = 3)
- Zustandsübergangsfolge: **(Z. 1, x = ?) → (Z. 2, x = 1) → (Z. 3, x = 1) → (Z. 2, x = 2)** **→ (Z. 3, x = 2) → (Z. 2, x = 3) → (Z. 4, x = 3) → …**

## Semantik: mehrere Möglichkeiten

### Semantik: mehrere Möglichkeiten

- In den folgenden Beispielen sind mehrere Übergangsfolgen mit unterschiedlichem Ergebnis möglich
(a) (b)
- Waspassiert in (a), wenn das System zuerst die Ereignisse e1 und e2 empfängt und dann e3 eintritt?
- Waspassiert in (b), wenn das System die Ereignisse x, x <u>empfängt?</u>

## Semantik: mehrere Möglichkeiten

### Semantik: mehrere Möglichkeiten

(a) (b)
a) Das System ist im Zustand s3 und kann nun mit e3 entweder nach s1 oder nach s2 gehen. *=> Child-first oder Parent-First execution*
b) Beim ersten x wird b ausgegeben. Dann kann der Übergang von t1 nach t2 genommen werden und dann gibt es einen Konflikt. Bei synchroner Semantik kann beim zweiten x die Transition t2->t1 gleichzeitig passieren und damit die Transition s1->s1 ungültig machen (gleichzeitig not a und a) <u>=> Sichtbarkeit gesendeter Ereignisse muss definiert werden</u>

## <u>Exkurs: Kompositionalität der Semantik</u>

**Bei Programmiersprachen:** **In der mathematischen Logik:** Semantik eines Programms: Wahrheitswert einer Formel:

- aus Semantik seiner direkten Teile
- aus Wahrheitswerten der Teilformeln
- rekursiv: auch aus der eigenen Semantik
**F** = **A** v **B** Programm = abstrakter Syntaxbaum (AST) **F** ist wahr gdw. **A** ist wahr oder **B** ist wahr **while b do S**

|nicht|b||S||
|---|---|---|---|---|
|kompositional|while if b then (S; else;|b do S =|while|b do S)|

**Problem:**

```
goto
```

## <u>Kompositionalität der Semantik</u>

#### Warum ist das wichtig?

## <u>Kompositionalität der Semantik</u>

- Kompositionalität: Bedeutung des Ganzen = Bedeutung der Teile + Kombinationsregel
- Ohne Kompositionalität: ganzes System analysieren
- Mit Kompositionalität: Teile analysieren, Kontrakte übertragen sich auf System, d.h. Verifikation der Teile überträgt sich auf Gesamtsystem
- Was ist kompositional?
- Programmiersprachen: denotationelle Semantik: ja, operationale Semantik: nicht vollständig (Verhalten hängt vom Kontext wie Speicherzustand, Scheduler, Umbegung ab)
Was ist mit FSMs und State Charts?

### <u>Kompositionalität von FSMs und State Charts</u>

- Sind FSMs kompositional?
- Ja, Komposition zweier FSMs M₁ = (Q, Σ, δ, q
1 1 1 <sub>0,1</sub>), M₂ = (Q₂, Σ, δ, q 2 2 <sub>0,2</sub>) ist M₁||M₂ = (Q₁×Q₂, Σ, δ, (q<sub>0,1</sub>, q<sub>0,2</sub>)), δ((q₁, q₂)) = (δ₁(q₁, a), δ₂(q₂, a))

- Sind Statecharts kompositional?
- Nein
- Globale Event-Broadcasts, Hierarchie, Transitionen über Ebenen etc. brechen es
- Ebenso synchrone Semantik (ein Event beeinflusst alles)
- Kompositionalität wird besser bei asynchroner Semantik

### <u>Semantik von Statecharts</u>

|•|Es existieren viele verschiedene Semantiken||
|---|---|---|
||(z.B. UML, Stateflow, Statemate, Safe State Machines)||
|•|Bestandteile der Semantik • • • •|Was ist ein Zustand? Wie finden Zustandsübergänge (Transitionen) statt? Ereignisverarbeitung Auflösung von Konflikten|
|•|Allgemein: •|Menge aktiver Zustände (+ Variablenbelegungen) = „semantischer“ Zustand|

### <u>Synchrone Abarbeitung</u>

- Mögliche Semantik für Statecharts
- In jedem Zeittakt:
- einer, mehrere oder alle Teilautomaten können einen Übergang durchführen
- Kombination aller möglichen Übergänge
- ergibt mögliche Übergänge des sequentiellen Prozesses
- Synchroner Ablauf

### <u>Asynchrone Abarbeitung</u>

- Weitere mögliche Semantik für Statecharts
- Kein einheitlicher Takt
- Auslösen und Abrufen von Events passiert nicht gleichzeitig
- Ausgelöste Events landen im Eventspeicher
- Können „irgendwann“ abgerufen werden
- Teilautomaten führen Übergänge unabhängig voneinander durch
- Asynchroner Ablauf

### Synchrone vs. Asynchrone Abarbeitung

#### Diskutieren Sie Vor- und Nachteile synchroner vs. asynchroner

#### Abarbeitung!

### Synchrone vs. Asynchrone Abarbeitung

Synchron ✓ besser vorhersagbar ✓ statisch analysierbar

- in der Regel weniger performant als asynchrone Abarbeitung
- Synchron für feste Zeitintervalle
- Alle 10ms soll der Messwert übermittelt werden
- Asynchron für Ereignissteuerung
- Wenn die Temperatur über einen bestimmten Wert steigt, soll die Kühlung angeschaltet werden

## Tool: Itemis CREATE

### Tool: Itemis CREATE

#### Alter Name: Yakindu

- Modellierung, Simulation, Testen und Code generieren

|•|animierte Simulation|
|---|---|
|•|Unit Testsfür Statecharts|
|•|Code Generatoren für C, C++, Java, Python|
|•|basiert auf Eclipse|

- Link: [https://www.itemis.com](https://www.itemis.com)
- Academic Use ist frei à Lizenzformular ausfüllen

## CREATE: Besonderheiten

### CREATE:Besonderheiten

- Variablen und Events werden im Interface deklariert
- Prioritäten an Transitionen und nebenläufigen Regionen
Quelle: CREATEDocumentation

- Zusätzliche Syntaxelemente, z.B.

## CREATE: Semantik

### CREATE:Semantik

- Oberzustände können *parent-first* oder *child-first* ausgeführt werden
- Unterscheidung zwischen event-driven und cycle-based execution
Quelle: CREATEDocumentation

## CREATE: run-to-completion steps

### CREATE:run-to-completion steps

- Ausführung basiert auf run-to-completion (RTC) steps
- Events triggern Transitionen
- Abhängig von gewählter Ausführung
- Cycle-based: Eingangs- und Zeitereignisse werden gesammelt und zu festen Zeitpunkten verarbeitet
- Event-driven: jedes Ereignis wird sofort in einem eigenen RTCverarbeitet

## CREATE: cycle-based Execution

### CREATE:cycle-based Execution

- Zeitgesteuert (cycle-based): periodische Ausführung (Intervall kann definiert werden)
- Bedingungen werden nur alle CYCLE_TIME ms geprüft

|||StateA|||Bei CYCLE_TIME = 1000ms sind beide Transitionen|
|---|---|---|---|---|---|
|after 200ms||2|1after 500ms||möglich (Priorität entscheidet), bei 200ms|
|StateB||||StateC|nur die zu StateB.|

- Events werden gesammelt und Transitionen gemäß Ausführungsreihenfolge ausgeführt
- ermöglicht Bedingungen wie [Event A & Event B]
- Events sind nur in noch nicht ausgeführten Orthogonal States sichtbar! (down-stream)
Quelle: CREATEDocumentation

## CREATE: event-driven Execution

### CREATE:event-driven Execution

- Ereignisgesteuert (event-driven): events werden sofort verarbeitet
- jedes Event triggert sofort (nach der Ausführung des aktuellen Steps) einen run-to- completion (RTC) step
- Bedingung [Event A & Event B] <u>nicht</u> möglich, da jedes Event seinen eigenen RTChat
StateA after 200ms after 500ms 2 1 StateB StateC

Quelle: CREATEDocumentation

## Model-Driven Development (MDD) Model-Driven Development (MDD)

Spezifikation Anforderungen

**Experte** Domänenspezifisches Funktionale Model Realisierung

Implementierungs-Implementierungs- **Entwickler** spezifisches Model details

**Generator** Zielcode Plattformspezifisch

## MDD mit Statecharts

### MDD mit Statecharts

- CCode generieren für Statecharts
<u>next</u> int **tick()**{ rot rot_gelb switch (state){ next next case rot: if (next) <u>next</u> gelb gruen state = rot_gelb; break; typedef int signaltype; case rot_gelb: signaltype next; if (next) typedef int statetype; state = gruen; statetype rot, rot_gelb, gruen, gelb; break; int main (){ ... int done; case gelb: do { if (next) get_inputs(); state = rot_gelb; done = **tick()**; break; put_outputs(); } } while (!done); return 0; return 0; <u>}</u> }

## MDD mit C R E A T E

### <u>MDD mit CREATE</u>

- CREATEbietet Code Generatoren für C, C++, Javaund Python
- Der generierte Code
- stelIt Interfaces zur Verfügung für den Zugriff auf Variablen und Events.
- initialisiert das Statechart.
- implementiert die Ausführungssemantik innerhalb eines run-to- completion (RTC) step.

### <u>Zusammenfassung</u>

|•|Endliche Automaten||
|---|---|---|
||• • •|Modellierung von Hard- und Software eindeutig, simulierbar und verifizierbar keine Hierarchie, Verfeinerung, Modularisierung, Zustandsexplosion bei Nebenläufigkeit|
|•|Nebenläufigkeit • • •|vermeidet Überspezifikation, erhöht das Optimierungspotential ermöglicht einen modularen/verteilten Entwurf Problem der kombinatorischen Zustandsexplosion|
|•|Statecharts • • • • •|erweitern endliche Automaten um Nebenläufigkeit, Hierarchie, Broadcast und History intuitiv gut verständlich, graphische Notation sehr gut zur Modellierung reaktiver und eingebetteter Systeme geeignet Zustandsexplosion wird graphisch vermieden, tritt aber (immer noch) bei der Verifikation auf Semantik nicht immer eindeutig|

### <u>Key Takeaway</u>

FSM: Statecharts: + einfach + Hierarchie + Nebenläufigkeit + formal – Semantik komplex – keine Nebenläufigkeit – Verifikation schwierig – Zustandsexplosion

Next Step: Timed Automata

- Timed Automata modellieren Zeit in ihrer Semantik direct
- Auch in State Charts ist Zeit (per Erweiterung) modellierbar, aber nur indirekt (nach Zeitablauf wird Signal emittiert), nicht als Teil ihrer Semantik
- Statecharts lösen das Strukturproblem – Timed Automata das Analyseproblem

### <u>Übung / Reflexion</u>

1. Welche Art von Systemen können mit Statecharts gut, welche weniger gut modelliert werden? Diskutieren Sie Beispiele!
2. Welche Probleme muss die Semantik von Statecharts lösen? Wann kann es Mehrdeutigkeiten geben?
3. Was ist der Unterschied zwischen einer synchronen und einer asynchronen Semantik?
4. Betrachten Sie die o.g. StateCharts.
1. Das System (a) empfängt die Ereignisse e1, e3, e2, e1. In welchem Zustand ist das System nach jedem Schritt?
2. Das System (b) empfängt die Ereignisse e1, e2. In welchem Zustand ist das System nach jedem Schritt? Was passiert, wenn nun e3 eintritt? Warum? Was muss danach passieren, um s4 zu erreichen?
3. Das System (c) empfängt die Ereignisse x, x. Welchen Konflikt gibt es? Wie laässt er sich auflösen oder verhindern?

### <u>Literatur</u>

- David Harel: Statecharts: A Visual Formalism for Complex Systems. Science of Computer Programming, Vol. 8, No. 3, S. 231-274, 1987.
- David Harel: On Visual Formalisms. Communications of the ACM (CACM), Vol. 31, No. 5, May 1988.