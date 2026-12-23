# Regole da validare rispetto al legacy

Questo inventario distingue il comportamento osservabile nel codice Ionic da ciò che va scelto per il nuovo motore. Riferimenti: `legacy/src/app/core/components/game/game.component.ts`, `legacy/src/app/core/components/game/square/square.ts`, `legacy/src/assets/data/coordinates.json`, `legacy/src/app/core/components/game/game.component.html`, `legacy/src/app/multiplayer/multiplayer.page.ts`.

| Aspetto | Evidenza nel legacy | Decisione / verifica per il prototipo |
| --- | --- | --- |
| Griglia | `gameInit()` crea 10 righe e 10 colonne, con coordinate 1…10. | Le prove richieste usano 5×5 e 7×7. Confermare se la stessa geometria di movimento scala senza eccezioni. |
| Prima scelta | Se `squarePrev` è assente, qualsiasi casella non visitata viene accettata. | Decisione nuova: partenza fissata dal seed in entrambe le varianti. Il giocatore vede la casella iniziale prima del primo salto. |
| Mossa successiva | È valida solo se la destinazione figura nell'elenco della casella corrente in `coordinates.json`. | Definire la regola geometrica una sola volta nel motore; confrontare i vicini generati con la tabella legacy, inclusi bordi e angoli. |
| Geometria apparente | Esempi: `11 → 33, 14, 41`; `44 → 14, 41, 26, 47, 66, 74, 62, 22`. Sono spostamenti di tre in linea o di due in diagonale. | Il README e il motore attuali usano questa geometria, correggendo il refuso della tabella `43 → 16` al posto di `43 → 61`. Validare con i giocatori se la regola si comprende. |
| Ritorno | `squareClick()` ignora le caselle con `clicked = true`. | Confermare divieto di ripassare; il requisito delle due varianti lo presuppone. |
| Punteggio | `squareCounter()` conta le caselle `clicked`, compresa la prima. | Variante A: usare questo conteggio. Variante B: distinguere caselle visitate da mosse consumate. |
| Fine naturale | Dopo ogni mossa successiva alla prima, `isFinished()` cerca una destinazione non visitata; se non ne trova emette `gameFinished` e mostra il conteggio. | Distinguere griglia completata, nessuna mossa, obiettivo raggiunto e budget esaurito. Controllare anche la partenza fissata, che il legacy non controlla subito. |
| Input illegale | Clic su casella visitata o non presente tra le destinazioni non cambia lo stato; non appare una spiegazione. | Evidenziare le mosse legali e dare un feedback breve per un input non valido. Non registrarlo come mossa nel replay. |
| Aspetto delle caselle | Ogni casella riceve casualmente uno di cinque colori; l'immagine appare dopo il clic. Il colore non è consultato nella validazione o nel punteggio. | Decidere se eliminare i colori o renderli pura decorazione deterministica da seed. Nessun potere implicito. |
| Reset | `gameReset()` ricrea griglia e immagini. | «Riprova» conserva seed, regole, livello e partenza; «Nuovo puzzle» sceglie un nuovo seed e la relativa configurazione di partenza. Seed diversi possono portare alla stessa partenza. |
| Caselle bloccate | Non compaiono nella griglia legacy. | Decisione: zero caselle bloccate in entrambe le varianti nel primo playtest. Simone riporta 57 griglie non completabili su 60 in una prova 5×5 con sei blocchi; non estendere il risultato ad altri casi. |
| Multiplayer | Invia coordinate dei clic al server e confronta i punti quando entrambi risultano finiti. | Fuori dal prototipo iniziale; non dedurre da questo regole di tempo o parità per le nuove varianti. |

## Casi da verificare con il motore e il risolutore

1. Tutte le destinazioni generate sono dentro la griglia e nessuna è la casella corrente.
2. Da ciascuna casella, gli spostamenti previsti hanno lo stesso comportamento sui quattro lati e negli angoli, a meno di una differenza voluta e documentata.
3. La casella iniziale fissata dal seed conta tra le visitate nella variante A ma non consuma il budget di transizioni nella variante B.
4. Una casella già visitata non ricompare tra le mosse disponibili, anche se la geometria la renderebbe raggiungibile.
5. Se non esistono mosse legali subito dopo la partenza, la partita termina e mostra «Nessuna mossa disponibile», salvo che la griglia sia già completata.
6. Nella variante A, visitare tutte le caselle termina con `board_completed` e vittoria, distinto dal vicolo cieco `no_legal_moves`.
7. Nella variante B, l'ingresso nell'obiettivo all'ultima mossa consentita è vittoria: `targets_reached` precede `move_limit_reached`. Con budget a zero fuori dall'obiettivo è sconfitta. Simone riferisce che il motore applica già questa precedenza.
8. Con zero caselle bloccate, le configurazioni del primo test sono riproducibili dal seed; «Riprova» mantiene la partenza e «Nuovo puzzle» seleziona un nuovo seed. Controllare nell'UX il caso in cui due seed producano la stessa partenza.
9. Seed e stessa sequenza di mosse producono tabellone, stato, esito e motivo finale identici. I tempi registrati descrivono il comportamento del giocatore ma non cambiano la validità delle mosse, **salvo** scelta esplicita di una regola a tempo.

Il formato di seed, mosse e tempi è quello del README scritto da Claude. Questi esempi sono criteri di comportamento e non propongono uno schema alternativo. Nel motore le coordinate partono da 0; nella tabella legacy partono da 1.
