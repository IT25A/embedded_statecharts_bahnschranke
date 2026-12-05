/* Bahnuebergang - Verifikationsabfragen (UPPAAL 5)
   Aufruf: verifyta -t 1 bahnuebergang.xml bahnuebergang.q */

/* P1 Sicherheit (R4, S1): Der Zug ist nie im Bahnuebergang, waehrend dieser belegt ist. */
A[] not (Zug.Im_Bahnuebergang && belegt)

/* P2 Sicherheit (R4, S2): Die Zug-Ampel ist nur gruen, wenn die Schranke unten ist oder die Sichtpruefung bestaetigt wurde. */
A[] (Zugampel.Zugampel_gruen imply (Schranke.Schranke_unten || sicht_ok))

/* P3 Sicherheit (R2, R4): Auto-Ampel und Zug-Ampel sind nie gleichzeitig gruen. */
A[] not (Autoampel.Ampel_gruen && Zugampel.Zugampel_gruen)

/* P4 Fortschritt (R4, R5, S1, S2): Jeder angemeldete Zug faehrt schliesslich durch (unter A5, A6). */
Zug.Annaeherung --> Zug.Im_Bahnuebergang

/* P4b Fortschritt (R5): Jeder Zug verlaesst den Abschnitt wieder. */
Zug.Im_Bahnuebergang --> Zug.Fern

/* P5 Zeit (R3): Spaetestens VORWARNZEIT s nach der Einfahrt wird die Schranke geschlossen. */
A[] (Beob_Schranke.Messen imply Beob_Schranke.b <= VORWARNZEIT)

/* P6 Zeit (R6): Spaetestens OEFFNUNGSZEIT s nach der Ausfahrt ist die Auto-Ampel gruen (ohne Folgezug). */
A[] (Beob_Ampel.Messen imply Beob_Ampel.a <= OEFFNUNGSZEIT)

/* P7 Deadlock-Freiheit des Gesamtsystems inkl. Umgebung. */
A[] not deadlock

/* E1 Plausibilitaet: Normalablauf (Fahrt ohne Stoerung) ist erreichbar. */
E<> Zug.Im_Bahnuebergang && !sicht_ok

/* E2 Plausibilitaet: Stoerfall S1 (Uebergang belegt) ist erreichbar. */
E<> Steuerung.Bahnuebergang_voll

/* E3 Plausibilitaet: Stoerfall S2 (Schranke gestoert) ist erreichbar. */
E<> Schranke.Schranke_gestoert && Steuerung.Sichtpruefung

/* E4 Plausibilitaet: Fahrt nach erfolgreicher Sichtpruefung ist erreichbar. */
E<> Zug.Im_Bahnuebergang && sicht_ok

/* E5 Plausibilitaet: Der Zug muss vor dem Signal halten (nur im Stoerfall). */
E<> Zug.Halt_vor_Signal

/* E6 Plausibilitaet: Folgezug waehrend die Schranke oeffnet (Grenzfall T4) ist erreichbar. */
E<> Steuerung.C_Folgezug

/* Z1 Zusatz (S1, S2): Der Zug haelt nur im Stoerfall vor dem Signal; sonst ist die Fahrt rechtzeitig erteilt. */
A[] (Zug.Halt_vor_Signal imply (Steuerung.Bahnuebergang_voll || Steuerung.Sichtpruefung || sicht_ok))

