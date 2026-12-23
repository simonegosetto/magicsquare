# Magic Square — brief delle due varianti

Stato: decisioni per il primo playtest, con le scelte ancora aperte indicate come **ipotesi**. Il codice Ionic è un riferimento per le mosse, non una specifica del nuovo gioco. Il motore e il prototipo vanno allineati alle decisioni qui sotto.

## Nucleo comune

La casella iniziale è determinata dal seed in entrambe le varianti. Da lì si costruisce un percorso scegliendo solo caselle raggiungibili dalla posizione corrente e mai visitate. Il tabellone mostra il percorso, la posizione corrente e le prossime destinazioni. Nel primo playtest non ci sono caselle bloccate. Le griglie da provare sono 5×5 e 7×7; la griglia 10×10 appartiene al legacy. Una partita deve poter essere ricreata da seed, sequenza di mosse e tempi secondo il formato definito nel README da chi implementa il motore. I documenti qui non fissano quel formato.

Per il primo prototipo suggerisco che i colori delle bombe siano solo decorativi: nel legacy l'immagine è assegnata casualmente ma non entra nel controllo delle mosse o nel punteggio. **Da decidere:** mantenerli come linguaggio visivo, sostituirli o eliminarli.

## Variante A — percorso più lungo

**Promessa al giocatore:** «Quante caselle riesci a toccare prima di restare senza mosse?» Si tenta di massimizzare la lunghezza del percorso senza ripassare. Una scelta può aprire spazio o chiudere future possibilità; il risultato è immediatamente confrontabile con il proprio tentativo precedente.

**Ciclo deciso per il test:** il seed determina la casella iniziale; a ogni turno si seleziona una destinazione disponibile. Se si visitano tutte le caselle, la partita termina con una vittoria per griglia completata. Se finiscono prima le destinazioni, termina con il numero di caselle visitate, inclusa la prima, e il motivo «nessuna mossa disponibile». Mostrare anche il massimo teorico per quella configurazione, se il risolutore lo fornisce in tempo utile, può distinguere una soluzione ottima da un tentativo migliorabile.

**Decisione:** la partenza è fissata dal seed. Con partenza libera e zero caselle bloccate, cambiare seed lascerebbe invariata la griglia della variante; «Nuovo puzzle» deve quindi usare un nuovo seed da cui ricavare una configurazione di partenza, mentre «Riprova» conserva seed e partenza. Seed diversi potrebbero produrre la stessa partenza: il flusso deve evitare di promettere un tabellone diverso in ogni caso. **Ipotesi da validare:** mostrare il massimo teorico durante la partita e consentire di annullare una mossa.

## Variante B — obiettivo in mosse limitate

**Promessa al giocatore:** «Raggiungi l'obiettivo entro il numero di mosse disponibile.» È un rompicapo breve: ogni mossa consuma una risorsa e può lasciare l'obiettivo irraggiungibile.

**Ciclo deciso per il test:** mostra chiaramente partenza, casella obiettivo e budget prima del primo input. Il giocatore seleziona solo destinazioni legali e non visitate. Vince quando entra nella casella obiettivo entro il budget, anche se usa l'ultima mossa disponibile. Il raggiungimento dell'obiettivo prevale sull'esaurimento del budget nello stesso passaggio. Perde se finisce il budget senza raggiungerla o resta senza destinazioni. Il risultato principale è vittoria/sconfitta; il numero di mosse usate serve per confrontare soluzioni vincenti.

**Decisioni per il test:** una mossa è una transizione, esclusa la casella iniziale; l'obiettivo è una casella; il budget è un massimo; non ci sono caselle bloccate. Il risolutore deve verificare che ogni puzzle proposto abbia almeno una soluzione. **Ipotesi da validare:** soglia di difficoltà e possibili regole aggiuntive per fasi successive. Simone riporta che in una prova con sei caselle bloccate su 5×5, 57 griglie su 60 non erano completabili; questo dato motiva l'esclusione dei blocchi dal primo test e non dimostra lo stesso risultato per altre configurazioni.

## Scelte di prodotto ancora aperte

| Tema | Domanda per la prova | Ipotesi iniziale |
| --- | --- | --- |
| Dimensione | 5×5 insegna la regola e 7×7 sostiene tentativi ripetuti? | Provare entrambe per entrambe le varianti. |
| Aiuti | Evidenziare le destinazioni fa capire la regola senza togliere la sfida? | Evidenziarle sempre. |
| Fallimento | Il giocatore capisce perché la partita è finita? | Mostrare motivo concreto e stato finale. |
| Riprova | Serve più voglia di battere il proprio risultato o di risolvere un puzzle? | Misurarlo nel playtest, non assumere un vincitore. |

**Fuori dal primo test, salvo diversa scelta:** online competitivo, effetti speciali delle bombe, progressione e classifiche. Il legacy mostra un confronto multiplayer per punti, ma non è necessario per valutare queste due varianti.
