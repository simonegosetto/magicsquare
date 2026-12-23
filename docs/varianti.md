# Magic Square — brief delle due varianti

Stato: proposta per il prototipo e il playtest. Le decisioni ancora aperte sono indicate come **ipotesi**. Il codice Ionic è un riferimento per le mosse, non una specifica del nuovo gioco.

## Nucleo comune

Si sceglie una prima casella, poi si costruisce un percorso scegliendo solo caselle raggiungibili dalla posizione corrente e mai visitate. Il tabellone mostra il percorso, la posizione corrente e le prossime destinazioni. Le griglie da provare sono 5×5 e 7×7; la griglia 10×10 appartiene al legacy. Una partita deve poter essere ricreata da seed, sequenza di mosse e tempi secondo il formato definito nel README da chi implementa il motore. I documenti qui non fissano quel formato.

Per il primo prototipo suggerisco che i colori delle bombe siano solo decorativi: nel legacy l'immagine è assegnata casualmente ma non entra nel controllo delle mosse o nel punteggio. **Da decidere:** mantenerli come linguaggio visivo, sostituirli o eliminarli.

## Variante A — percorso più lungo

**Promessa al giocatore:** «Quante caselle riesci a toccare prima di restare senza mosse?» Si tenta di massimizzare la lunghezza del percorso senza ripassare. Una scelta può aprire spazio o chiudere future possibilità; il risultato è immediatamente confrontabile con il proprio tentativo precedente.

**Proposta di ciclo:** scegli una casella iniziale; a ogni turno seleziona una destinazione disponibile; la partita termina quando non ce ne sono più. Il risultato è il numero di caselle visitate, inclusa la prima. Mostrare anche il massimo teorico per quel seed, se il risolutore lo fornisce in tempo utile, consente di distinguere una soluzione ottima da un tentativo migliorabile.

**Ipotesi da validare:** prima casella libera come nel legacy o partenza fissata dal seed; disponibilità del massimo teorico durante la partita; possibilità di annullare una mossa. Il motore attuale usa partenza libera e niente annulla per questa variante. Se si confrontano tentativi sullo stesso seed, registrare anche la casella iniziale e distinguere il suo effetto da quello delle mosse successive.

## Variante B — obiettivo in mosse limitate

**Promessa al giocatore:** «Raggiungi l'obiettivo prima di esaurire le mosse.» È un rompicapo breve: ogni mossa consuma una risorsa e può lasciare l'obiettivo irraggiungibile.

**Proposta di ciclo:** mostra chiaramente partenza, casella obiettivo e budget prima del primo input. Il giocatore seleziona solo destinazioni legali e non visitate. Vince quando entra nella casella obiettivo entro il budget. Perde se finisce il budget senza raggiungerla o resta senza destinazioni. Il risultato principale è vittoria/sconfitta; il numero di mosse usate serve per confrontare soluzioni vincenti.

**Ipotesi da validare:** cosa conta come mossa (qui: una transizione, esclusa la casella iniziale); se l'obiettivo debba essere una casella o un punteggio; se il budget sia esatto o un massimo; eventuali ostacoli. Per il primo test suggerisco casella obiettivo, budget massimo e nessun ostacolo. Il risolutore dovrebbe verificare che ogni puzzle proposto abbia almeno una soluzione, ma la soglia di difficoltà resta da scegliere.

## Scelte di prodotto ancora aperte

| Tema | Domanda per la prova | Ipotesi iniziale |
| --- | --- | --- |
| Dimensione | 5×5 insegna la regola e 7×7 sostiene tentativi ripetuti? | Provare entrambe per entrambe le varianti. |
| Partenza | La libertà iniziale è interessante o crea confusione? | Partenza libera nella variante A e fissata dal seed nella B, come nei valori attuali del motore. |
| Aiuti | Evidenziare le destinazioni fa capire la regola senza togliere la sfida? | Evidenziarle sempre. |
| Fallimento | Il giocatore capisce perché la partita è finita? | Mostrare motivo concreto e stato finale. |
| Riprova | Serve più voglia di battere il proprio risultato o di risolvere un puzzle? | Misurarlo nel playtest, non assumere un vincitore. |

**Fuori dal primo test, salvo diversa scelta:** online competitivo, effetti speciali delle bombe, progressione e classifiche. Il legacy mostra un confronto multiplayer per punti, ma non è necessario per valutare queste due varianti.
