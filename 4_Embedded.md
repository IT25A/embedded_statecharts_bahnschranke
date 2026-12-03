### Embedded Systems Engineering

### Timed Automata

Prof. Dr.-Ing. Sebastian Schlesinger Professor of Business Computer Science Cybersecurity and Embedded Systems Engineering

## Diese Vorlesung

Validierung Einführung Entwurf Implementierung und Verifikation Eingebettete Model-Driven Systeme Ada Engineering Testen Besonderheiten Endliche C für ES eingebetteter Automaten Signalfluss-Software orientierte Sprachen Simulation Statecharts Rust Software Programmiersprachen Engineering Timed Echtzeit-SystemC Automata Spezifikations Modellierungssprachen betriebssysteme Verifikation -sprachen

##### Schwerpunkte/Vorlesungen Zusätzliche Aspekte

## Inhalt

- Einführung
- Semantik
- Netzwerke von Timed Automata
- UPPAAL
- Fazit

# Motivation

- FSMs können Hard- und Software formal spezifizieren, simulieren, verifizieren + besitzen intuitive grafische Darstellung
- Aber: berücksichtigen keine Zeit
- Zeitbehaftung + Echtzeit sind zentrale nichtfunktionale Eigenschaften von eingebetteten Systemen
- Daher: benötigen Modell, dass Zeit explizit berücksichtigt!

## Timed Automata

**Erweitern** klassische endliche Automaten um Uhren:

- Uhren laufen **ständig** (kein Anhalten)
- Alle Uhren laufen mit der selben Geschwindigkeit (**perfekte** Uhren, **synchron** und **uniform**)
- Uhren können durch Transitionen auf 0 **zurückgesetzt** werden
- Uhren können das Schalten von Transitionen **beeinflussen** (Uhrenbedingungen)
- Wertebereich der Uhren: **positive reelle** Zahlen (ℝ+)
- Zeit als explizite, kontinuierliche Größe (reelle Werte)
- Grundlage für die Modellierung und Analyse von Systemen mit Echtzeitverhalten

## TA in der Praxis

- Bang & Olufsen: Audio- und Videoprotokolle
- LEGO® MindstormsTM
- Control Program Synthesis
- Verification of RCXTM Systems
- Philips: Audioprotokolle
- Verschiedene andere Protokolle:
- Bounded Retransmission Protocol
- Collision Avoidance Protocol
- Commercial Field Bus Protocol
- TDMA (Time Division Multiple Access) Protokoll (wird z.B. in FlexRay verwendet)
- Fischer’s Mutual Exclusion Protocol

## Einführungsbeispiel

**Doppelklick-Schalter**:

- Klick an, klick aus
- Wenn zweimal hintereinander innerhalb von 3 Zeiteinheiten geklickt wird, heller
**Ereignis** klick **Wertzuweisung Location**

klick klick off low bright **x:=0 x** £ **3** **Guard** klick **x>3**

- Eine Uhr 𝑥
- Bei Ereignis klick: Übergang zu low. Dabei wird Uhr x auf 0 zurückgesetzt.
- Bei erneutem klick:
- Wenn innerhalb von 3 Zeiteinheiten: Übergang zu bright.
- Sonst: Übergang zu off.

## Einführungsbeispiel: Fortsetzung

**Zusätzliche Anforderung**: nach *genau* 300 Zeiteinheiten wieder dunkler

klick

klick klick off low bright

|x:=0|x £ 3|bright|
|---|---|---|
||y:=0|y £ 300|
|klick||Invariante|
|x>3|y=300||

- Zusätzliche Uhr 𝑦
- In bright läuft eine Uhr:
- Spätestens nach 300 Zeiteinheiten muss bright verlassen werden
- 300 Zeiteinheit später ist der Übergang zu low möglich
*Was wäre, wenn der Übergang stattdessen* <u>spätestens</u> *nach 300 Zeiteinheiten stattfinden* *soll?*

|Anwendungsbeispiel klick off x:=0 klick x>3|klick low|klick x £ 3 y:=0 y>300|bright y £ 300|
|---|---|---|---|
||||10|

|Anwendungsbeispiel klick off x:=0 klick x>3|klick low|klick x £ 3 y:=0 y≥300|bright y £ 300|
|---|---|---|---|
||||11|

# Uhren

- Uhren werden durch Variablen 𝑥, 𝑦, 𝑧, … aus einer Menge 𝐶 repräsentiert
- Eine Uhrenbelegung v ordnet jeder Uhr in 𝐶 eine nichtnegative reelle Zahl zu, d.h. 𝑣: 𝐶 → ℝ<sup>+</sup>
- 𝑉𝐶: Menge der Uhrenbelegungen in 𝐶

## Uhrenbedingungen

**Zwei Arten: Selbe Syntax**: Konjunktion von atomaren **An Transitionen: Guards („Wächter“)** Vergleichsaussagen der Form

|Transitionen können nur stattfinden, wenn|Vergleichsaussagen der Form||
|---|---|---|
|die aktuelle Uhrenbelegung den Guard|||
|erfüllt (enable progress)|𝑥 ≃ 𝑑 oder 𝑥 – 𝑦|≃ 𝑑|

wobei 𝑑 **ganzzahlig** und ≃ eine **An Zuständen: Invarianten** Vergleichsoperation aus {<, ≤, =, ≥, >}

- Der Automat kann nur in einem Zustand verweilen, so lange die Invariante erfüllt ist (ensure progress) • F(C) : Menge der
Uhrenbedingungen über der

- Die Verletzung einer Invariante kann ggf.
Uhrenmenge C nur durch einen Zustandsübergang verhindert werden

a, x:=0 S2 S1**Invariante** x<2 x>1, b **Guard**

## Syntax

Ein Timed Automaton ist ein Tupela, x:=0 S2 S1 x<2 x>1, b 𝑇𝐴 = (𝐿, 𝑙₀, 𝐸 ∪ 𝜏, 𝐶, Inv, 𝑇) mit**Beispiel:**

||• 𝐿 =|𝑠₁, 𝑠₂|
|---|---|---|
|𝐿 – (endliche) Menge von Kontrollzuständen (locations,|• 𝑙₀ = 𝑠₁||
|Stellen)|• 𝐸 =|𝑎, 𝑏, 𝜏|
|𝑙₀ ∈ 𝐿 – Anfangszustand|• 𝐶 =|𝑥|

•

•

- 𝐸 – endliches Alphabet von Ereignissen, • Invarianten:
𝜏 ist spezielles internes Ereignis

||𝑠₁|wahr|
|---|---|---|
|𝐶 – endliche Menge von Uhren|𝑠₂|𝑥 < 2|

•

- Inv: 𝐿 → F(𝐶) – ordnet jedem Kontrollzustand eine Invariante zu
- 𝑇 – Transitionsrelation (Zustandsübergänge)

## Transitionsrelation

Die Transitionsrelation 𝑇 eines TA ist definiert alsa, x:=0 S2 S1 x<2 x>1, b T ⊆ L × (E ∪ {𝜏}) ´ F(C) ´ Γ(C) ´ L **Beispiel:** Transitionen: Ein Element 𝑡 = (𝑙₁, 𝑒, 𝑔, 𝑟, 𝑙<sub>2</sub>) bezeichnet 𝑎,𝑤𝑎ℎ𝑟,𝑥≔0 𝑠₁ s₂

- Eine Transition von 𝑙₁ nach 𝑙₂𝑏,𝑥>1,∅
s₂ s₁

- mit Ereignis 𝑒
- einer Uhrenbedingung 𝑔 (Guard)
- und einer Menge von Wertzuweisungen zu Uhren 𝑟 (Zurücksetzen von Uhren)

## Erweiterungen

Die formale Definition von TA **enthält nur die Essenz** von echtzeitfähigen zustandsbasierten Modellen.

*Wichtig, um Zeiteigenschaften zu verstehen und Methoden zur* *Verifikation zu entwickeln.*

**In der Praxis** wird das Modell um verschiedene Konzepte **erweitert:**

- Parallele Komposition
- Kommunikation
- Synchronisation
- Variablen Zunächst wollen wir aber das **Zeitverhalten gründlich verstehen**.

# Inhalt

- Einführung
- Semantik
- Netzwerke von Timed Automata
- UPPAAL
- Fazit

# Verhalten von Timed Automata

##### Müssen Verhalten präzise beschreiben. Beispiele:

- Welche Übergänge sind im Kontrollzustand low möglich? *Es kommt auf die Uhrenbelegung an! Der Kontrollzustand allein ist eine* *unvollständige Beschreibung des Automatenzustandes.*
- Kann im Zustand bright Zeit vergehen? *Ja, solange die Invariante nicht verletzt wird.*
- Kann während des Übergangs von off nach low Zeit vergehen? *Zeit vergeht nur in Zuständen, sonst wäre die Uhrbelegung nicht eindeutig (ist* *die Zeit vor oder nach der Zurücksetzung von* 𝑥 *vergangen?).*
klick

<u>klick</u> klickbright off low

|/ 𝑥 ≔ 0|𝑥 ≤ 3|𝑥 ≤ 300|
|---|---|---|
||/ 𝑥 ≔ 0||
|klick|||
|𝑥 > 3|𝑥 = 300||

/ 𝑥 ≔ 0 𝑥 ≤ 3 𝑥 ≤ 300

## Semantik: Transitionssystem

Die TA Semantik bestimmt ein **Transitionssytem** aus **Konfigurationen** + **Übergängen:**

- Eine **Konfiguration** 𝒍, 𝒗 besteht aus Kontrollzustand 𝑙 und Uhrenbelegung 𝑣
- Die Initialkonfiguration 𝒍<sub>𝟎</sub>, 𝒗<sub>𝟎</sub> besteht aus dem Initialzustand 𝑙₀ und der Uhrenbelegung 𝑣₀, in der alle Uhren auf 0 gestellt sind.
- Es gibt zwei Arten von Übergängen: **Zeitschritte** und **diskrete Transitionen** **Timed Automaton: Transitionssystem:**
klick (off; 0)

<u>klick</u> low klick bright off / 𝑥 ≔ 0 𝑥 ≤ 3 𝑥 ≤ 300 / 𝑥 ≔ 0 klick 𝑥 > 3 ሾ𝑥 = 300ሿ

## Semantik: Transitionssystem

Die TA Semantik bestimmt ein **Transitionssytem** aus **Konfigurationen** + **Übergängen:**

- Es gibt zwei Arten von Übergängen: **Zeitschritte** und **diskrete Transitionen** **Zeitschritt** (timed step, delay)
𝛿 𝑙, 𝑣 → 𝑙, 𝑣 + 𝛿

- Kontrollzustand bleibt gleich
- Werte aller Uhren werden uniform um ein positives δ erhöht
**Timed Automaton: Transitionssystem:** klick (off; 0)

<u>klick</u> low klick bright (off; 3) off

|/ 𝑥 ≔ 0|𝑥 ≤ 3|𝑥 ≤ 300||
|---|---|---|---|
||/ 𝑥 ≔ 0|||
|klick|||(off; 3,1)|
|𝑥 > 3|ሾ𝑥 = 300ሿ||(off; 300)|

/ 𝑥 ≔ 0 𝑥 ≤ 3 𝑥 ≤ 300

## Semantik: Transitionssystem

Die TA Semantik bestimmt ein **Transitionssytem** aus **Konfigurationen** + **Übergängen:**

- Es gibt zwei Arten von Übergängen: **Zeitschritte** und **diskrete Transitionen**

|Diskrete Transition|(𝑙, 𝑣) → (𝑙, 𝑣 )|𝑒 ′|′|
|---|---|---|---|
|• Entsprechend einem Element 𝑙 grafischen Darstellung) • Uhrbelegung 𝑣 muss den Guard 𝑔 der Transition erfüllen • Neue Uhrbelegung 𝑣′ enthält zurückgesetzte Uhren|𝑙′ der Transitionsrelation (entlang einer Kante in der|||

𝑒,𝑔,𝑟

**Timed Automaton: Transitionssystem:** klick klick (off; 0) (low; 0)

<u>klick</u> low klick bright (off; 3) off

|/ 𝑥 ≔ 0|𝑥 ≤ 3|𝑥 ≤ 300||
|---|---|---|---|
||/ 𝑥 ≔ 0|||
|klick|||(off; 3,1)|
|𝑥 > 3|ሾ𝑥 = 300ሿ||(off; 300)|

/ 𝑥 ≔ 0 𝑥 ≤ 3 𝑥 ≤ 300

Zeit

## Semantik: Transitionssystem

Die TA Semantik bestimmt ein **Transitionssytem** aus **Konfigurationen** + **Übergängen:**

- Es gibt zwei Arten von Übergängen: **Zeitschritte** und **diskrete Transitionen**
- Zeitschritte und diskrete Transitionen werden beliebig hintereinander ausgeführt.
- Allerdings nur möglich, wenn **keine Invariante verletzt** wird!
- Beide Arten von Übergang sind verboten, wenn im erreichten Zustand eine Invariante verletzt wird.
**Timed Automaton: Transitionssystem:** klick klick (off; 0) (low; 0) (bright; 0)

<u>klick</u> low klick bright (off; 3) (low; 3) (bright; 3) off

|/ 𝑥 ≔ 0|𝑥 ≤ 3|𝑥 ≤ 300||||
|---|---|---|---|---|---|
||/ 𝑥 ≔ 0|||||
|𝑥 > 3 klick|ሾ𝑥 = 300ሿ||(off; 3,1) (off; 300)|(low; 3,1) (low; 300)|(bright; 3,1) (bright; 300)|

/ 𝑥 ≔ 0 𝑥 ≤ 3 𝑥 ≤ 300

Zeit 𝜏

## Semantik: Pfade

- Ein Transitionssystem bestimmt eine Menge **möglicher** **Pfade**.
- Ein **Pfad** ist eine endliche oder unendliche Sequenz von Transitionen und Konfigurationen:
##### 𝑎0 𝑎1 𝑎2 𝑎3

𝑙₀, 𝑣₀ 𝑙₁, 𝑣₁ 𝑙₂, 𝑣₂ 𝑙₃, 𝑣₃ … mit

- 𝑙₀, 𝑣₀ ist die initiale Konfiguration
- Jedes 𝑎<sub>𝑖</sub> ist eine diskrete Transition oder ein Zeitschritt

# Inhalt

- Einführung
- Semantik
- Netzwerke von Timed Automata
- UPPAAL
- Fazit

# Netzwerke von Timed Automata

**Netzwerk** = mehrere TA, die parallel laufen und miteinander kommunizieren

Die Ereignismenge der TA wird partitioniert in

- 𝑐? Eingaben, passend zu…
- 𝑐! …Ausgaben, und
- t interne Ereignisse
- Jede Transition darf nur mit höchstens einer Eingabe <u>oder</u> einer Ausgabe beschriftet sein

## Parallele Ausführung

- **Synchroner Zeitverlauf** (synchrone, uniforme Uhren): alle Uhren laufen gleichmäßig
- **Verschachtelte diskrete Schritte** (*interleaving*):
- Nicht-synchronisierte Schritte jedes Automaten werden einzeln ausgeführt
- Übergang eines einzelnen Automaten
- **Synchronisation**: Ein- und Ausgabeereignisse: synchronisierte Schritte werden gleichzeitig von beiden Automaten ausgeführt
- **Kommunikation**: gemeinsame Variablen (in UPPAAL)

Analogie:

## Binäre Synchronisation

Telefonieren

- Sender: e! (Ausgabeereignis)
- Empfänger: e? (Eingabeereignis)
e! e? 𝑥 0 Zeit S2 S2 1 S1 S1 𝑥 ≤ 2 𝑥 ≤ 3 2 𝑥 ≥ 1 𝑥 ≥ 2 3

- Blockierend!
- Wenn ein Kommunikationspartner nicht empfangsbereit ist, muss der andere warten _ e! und e? schalten gleichzeitig
- Bei mehreren möglichen Kommunikationspartnern: paarweise Synchronisation

Analogie: Radio,

## Broadcast Synchronisation

Präsenz-Vorlesung

- Spezieller Synchronisationsmechanismus in <u>UPPAAL</u>
- Ein Sender kann an mehrere Empfänger senden
e! 𝑥 0 e? e? Zeit S2 1 S1 S2 S2 S1 S1 𝑥 ≤ 2 2 𝑥 ≤ 3 𝑥 ≤ 3 3 𝑥 ≥ 1 𝑥 ≥ 2 𝑥 ≥ 2

- Nicht-blockierend!
- Der Sender muss nicht warten
- Alle empfangsbereiten Empfänger synchronisieren mit dem Sender, alle anderen “verpassen” die Nachricht

# Parallelkomposition

Zwei Automaten können in einem kombiniert werden, mit dem gleichen Verhalten wie eine parallele Ausführung:

- Kontrollzustände sind **Paare der originalen Kontrollzustände**
- Initialzustand ist das Paar der originalen Initialzustände
Außer es gibt weitere Kommunikationspartner

- Produkt ist ein **geschlossenes System**, hat nur das **interne Ereignis** 𝝉im System
- Die **Uhren sind vereinigt**, Uhren mit gleichen Namen teilen beide Automaten
Uhren sind global. Bei

- Invarianten sind zusammengesetzt
UPPAAL gibt es auch lokale Uhren, diese

- **Interne Transitionen** der Teilautomaten sind **verschachtelt** werden nicht geteilt.
- Andere Transitionen sind **synchronisiert**

# Parallelkomposition

Das **Produkt** zweier Timed Automata 𝑇𝐴₁, 𝑇𝐴₂ ist definiert als

𝑇𝐴₁ || 𝑇𝐴₂ ∶= (𝐿₁ ´ 𝐿, (𝐿<sub>0,1</sub>, 𝐿<sub>0,2</sub>), {𝜏}, 𝐶₁ ∪𝐶, Inv, 𝑇) 2 2

*mit* Inv(𝑠, 𝑠 ) = Inv(𝑠 ) ∧ Inv(𝑠 ) 1 2 1 2

Zusammengesetzte Transitionen:

- **Synchronisation**: Sender in 𝑇𝐴₁ und Empfänger in 𝑇𝐴₂ (oder umgekehrt)
- **Verschachtelung**:
- Interner Schritt in 𝑇𝐴₁: 𝑇𝐴₁ arbeitet unabhängig
- Interner Schritt in 𝑇𝐴₂: 𝑇𝐴₂ arbeitet unabhängig

## Parallelkomposition: Transitionen

##### Synchronisation:

𝑐!,𝑔1,𝑟1 𝑐?,𝑔2,𝑟2 Für 𝑙₁ 𝑙₁<sup>′</sup> in TA₁ und 𝑙₂ 𝑙₂<sup>′</sup> in TA₂ 𝑐?,𝑔1,𝑟1 𝑐!,𝑔2,𝑟2 (oder 𝑙₁ 𝑙₁<sup>′</sup> in 𝑇𝐴₁ und 𝑙₂ 𝑙₂<sup>′</sup> in 𝑇𝐴₂)

𝜏,𝑔1∧𝑔2,𝑟1∪𝑟2 t ≔ 𝑙₁, 𝑙₂ 𝑙₁<sup>′</sup>, 𝑙₂<sup>′</sup>

**Verschachtelung**: 𝑇𝐴₁ arbeitet 𝜏,𝑔1,𝑟1 𝜏,𝑔1,𝑟1 unabhängig Für 𝑙₁ 𝑙₁<sup>′</sup> in 𝑇𝐴₁: t ≔ 𝑙₁, 𝑙₂ 𝑙₁<sup>′</sup>, 𝑙₂

𝜏,𝑔2,𝑟2 𝜏,𝑔2,𝑟2𝑇𝐴₂ arbeitet Für 𝑙₂ 𝑙₂<sup>′</sup> in 𝑇𝐴₂: t ≔ 𝑙₁, 𝑙₂ 𝑙₁, 𝑙₂<sup>′</sup> unabhängig

## Parallelkomposition: n Automaten

Das **Produkt** von 𝑛 Timed Automata ist definiert als

𝑇𝐴₁|| … ||𝑇𝐴<sub>𝑛</sub> ≔ 𝐿₁ × ⋯ × 𝐿<sub>𝑛</sub>, (𝐿<sub>0,1</sub>,…,𝐿<sub>0,𝑛</sub>), {𝜏, 𝐶₁ ∪⋯∪𝐶<sub>𝑛</sub>, Inv(𝑙₁, …, 𝑙<sub>𝑛</sub>), 𝑇)

*mit* Inv 𝑙₁, …, 𝑙<sub>𝑛</sub> = Inv 𝑙₁ ∧⋯∧ Inv(𝑙<sub>𝑛</sub>)

Zusammengesetzte Transitionen:

|||𝑎!,𝑔𝑖,𝑟𝑖||𝑎?,𝑔𝑗,𝑟𝑗||
|---|---|---|---|---|---|
|• für 𝑖 ≠ 𝑗 und 𝑙|𝒕 ≔|𝑙 𝝉,𝒈𝒊∧𝒈𝒋,𝒓𝒊∪𝒓𝒋 𝒍|<sub>𝑖</sub><sup>′</sup> und 𝑙|<sub>𝑗</sub> 𝒍 𝒍<sup>′</sup><sub>𝒊</sub>\𝒍|𝑙<sub>𝑗</sub><sup>′</sup> <sub>𝒊</sub> 𝒍<sup>′</sup><sub>𝒋</sub>\𝒍<sub>𝒋</sub>|
|• für 𝑙|𝜏,𝑔,𝑟𝑙<sub>𝑖</sub><sup>′</sup> 𝒕 ≔|𝒍𝝉,𝒈,𝒓|𝒍 𝒍<sup>′</sup><sub>𝒊</sub>\𝒍|<sub>𝒊</sub>||

<sub>𝑖</sub>

<sub>𝑖</sub>

𝑙 ist ein Vektor von Kontrollzuständen 𝑙 = 𝑙₁, … 𝑙<sub>𝑛</sub> und 𝑙 𝑙<sub>𝑖</sub><sup>′</sup>\𝑙<sub>𝑖</sub> beschreibt, dass in Vektor 𝑙 an der i-ten Stelle 𝑙<sub>𝑖</sub> durch 𝑙<sub>𝑖</sub><sup>′</sup> ersetzt wird.

# Beispiel: Parallelkomposition

Automat 1 Parallelkomposition [ wir wissen:

||s1t1||x == 3, y == 3]|s2t1|||
|---|---|---|---|---|---|---|
||x<=3||x==3|x==5|x<=5||
|[wir wissen:||x==2||t||[wir wissen: x == 5, y == 5]|
|x == 2, y == 2]||||x:=0|||

s1t1 x == 3, y == 3] s2t1

|s3t1|y>=3|s3t2|
|---|---|---|
|x<=2|y:=0 [wir wissen: x == 0, y == 5]|x<=2, y<=5|

##### Automat 2

##### Nicht erreichbare zusammengesetzte Stellen:

s1t2 s2t2 x<=3, x<=5, y<=5 y<=5

### Beispiel: Bahnübergang

#### ⇨ kann als nebenläufige (parallele) Komposition von 3 Timed Automata modelliert werden

#### „Bahnübergang“ besteht aus drei Komponenten:

– Zug (*train*) – Schranke (*gate*)

– Kontrolleinheit (*controller*)

### Zug als TA

•Zug (*train*) sendet mindestens 2 Zeiteinheiten (ZE) vor Erreichen des Bahnübergangs das Signal *approach* an die Kontrolleinheit (*controller*), bleibt maximal 3 ZE im Übergang und sendet das Signal *exit* beim Verlassen

approach!, x := 0 t₀ t₁

x >= 2, in, x := 0 exit! TRAIN

t₃ t₂ x ≤ 3 out? x ≤ 3

### Schranke als TA

•Öffnet und schließt wenn Signal kommt

•Schranke (*gate*) benötigt maximal 1 ZE für das Schließen, 1-2 ZE für das Öffnen

lower?, y := 0 g₁ g₀ y ≤ 1

down! y ≥ 1, up! GATE

g₃ g₂ y ≤ 2 raise?, y := 0

## Kontrolleinheit als TA

•Kontrolleinheit ( *controller*) sendet genau 1 ZE nach Erhalt des Signals *approach* das Kommando *lower* an die Schranke (*gate*) und das Kommando *raise* nicht mehr als 1 ZE nach Erhalt des Signals *exit*

##### Modellieren Sie die Kontrolleinheit als Timed Automaton!

## Kontrolleinheit als TA

•Kontrolleinheit ( *controller*) sendet genau 1 ZE nach Erhalt des Signals *approach* das Kommando *lower* an die Schranke (*gate*) und das Kommando *raise* nicht mehr als 1 ZE nach Erhalt des Signals *exit*

##### Modellieren Sie die Kontrolleinheit als Timed Automaton!

approach?, z := 0 c₁ c₀ z ≤ 1

z = 1, lower! raise! CONTROLLER

c₃ c₂ z ≤ 1 exit?, z:= 0

### Beispiel-Netzwerk

approach!, x := 0 lower?, y := 0 g₁ t₀ t₁ g₀ y ≤ 1

x >= 2, y ≥ 1, down! exit! TRAIN in!, GATE up! x := 0

|t₃|t₂|g₃|
|---|---|---|
|x ≤ 3|x ≤ 3|y ≤ 2|

g₂ out! raise?, y := 0

approach?, z := 0 c₁ c₀ z ≤ 1

z = 1, lower! raise! CONTROLLER

c₃ c₂ z ≤ 1 exit?, z:= 0

# Inhalt

- Einführung
- Semantik
- Netzwerke von Timed Automata
- UPPAAL
- Fazit

## UPPAAL

- Tool zur Modellierung, Simulation und Verifikation von TA
- Erste Version 1995, heute in Version 4
- Entwickelt in einer Kooperation von UPPsala (SE) und AALborg (DK) University
- GUI in Java, Algorithmen in C++
Kostenloser Download: www.uppaal.org

## UPPAAL Notation

##### Invarianten, Guards etc. sind farblich kodiert:

**Synchronisation**

**Locationname**

**Initialzustand**

**Invariante** **Update**

**Guard**

## UPPAAL Besonderheiten

*UPPAAL Timed Automata* erweitern klassische TA um zusätzliche Konzepte:

- **Templates** zur Parametrisierung der Automaten
- **Integer-Variablen** und Konstanten, u.a. Arrays (Einschränkung des Wertebereichs möglich)
- **Locationtypen**: *normal, urgent, commited*
- Binäre und **Broadcast Synchronisation**
- **Prioritäten** für Kanäle und Prozesse
Nicht für Modelchecker

- Generierung von **Zufallswerten** (*selections*)
verwendbar

## Urgent und Commited Locations

##### UUrgent: es darf keine Zeit vergehen.

Urgent Locations reduzieren die Anzahl der Uhren in einem Modell und somit die Komplexität der Analyse.

C**Committed**: es darf keine Zeit vergehen. Zusätzlich: es dürfen zunächst keine Automaten weitergehen, die nicht in einer Commited Location sind. Committed Locations reduzieren Interleaving im Produktautomat (und die Anzahl der Uhren).

## Urgent Location: Beispiel

- Eine Nachricht wird auf Kanal a empfangen und sofort auf Kanal b weitergesendet.
- Beide Automaten sind äquivalent.
##### Automat A Automat B

## Urgent Channels

Priorisiert einen Kanal: es darf keine Zeit vergehen, wenn eine Urgent Action-Transition genommen werden kann.

##### Einschränkung: keine Zeit-Guards erlaubt

## Aufbau von UPPAAL-Modellen

**Globale Deklarationen** Integer-Variablen, Uhren, Kanäle, Funktionen, Arrays von Variablen, Uhren oder Kanälen

Globale **Timed Automata Templates** Deklarationen

- Parametrisierte TA, die beliebig oft instanziiert
Templates + lok. werden könnenDeklarationen

- Erlaubt mehrere homogene KomponentenSystem
Deklarationen **System Deklarationen**

- Weitere globale Variablen
- Beschreibung von *Prozessen*: instanziierte TA Templates
- Beschreibung des *Systems*: Parallelkomposition von Prozessen

# Fazit

- Timed Automata (TA) erlauben direkte **Spezifikation** von **Zeit und Zeitschranken**
- TA ermöglichen die einfache Spezifikation und Analyse von **Echtzeitsystemen**
- **Parallelkomposition** erlaubt die Spezifikation nebenläufiger Prozesse mit TAs
- Timed Automata können in **UPPAAL** modelliert, simuliert und verifiziert werden