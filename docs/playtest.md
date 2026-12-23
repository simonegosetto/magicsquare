# Protocollo di playtest — Magic Square

Stato: protocollo proposto. Serve a confrontare le due varianti e a trovare problemi di comprensione; non presuppone quale variante piaccia di più.

## Preparazione

- Reclutare 5–8 persone che non hanno visto il codice o le regole. Annotare familiarità con puzzle su griglia; evitare spiegazioni tecniche.
- Preparare per ogni variante un puzzle 5×5 introduttivo e uno 7×7, senza caselle bloccate. Registrare seed e casella iniziale determinata dal seed; verificare con il risolutore che gli obiettivi della variante B siano raggiungibili nel budget assegnato. Il formato di replay è nel README; resta da selezionare i seed effettivi. La scelta di zero blocchi riguarda questo primo test: Simone riporta che, in una prova 5×5 con sei blocchi, 57 griglie su 60 non erano completabili.
- Alternare l'ordine delle varianti tra partecipanti. Mantenere identici seed, partenza e budget quando si confrontano persone; usare un seed nuovo solo nella fase libera. Verificare quale partenza produce il nuovo seed: seed diversi possono dare la stessa configurazione visibile. Il facilitatore non rivela la geometria delle mosse prima della prima prova.
- Preparare un foglio di osservazione con ID partecipante anonimo, variante, dimensione, seed, esito, motivo finale, numero di mosse valide, tempo totale e note con timestamp. Il `sessionId` del formato di replay può collegare i tentativi della stessa persona senza raccoglierne il nome.

## Sessione, circa 20 minuti

1. **Avvio, 2 minuti.** «Prova il gioco pensando ad alta voce. Non stiamo valutando te; vogliamo capire cosa comunica l'interfaccia.» Chiedere di leggere la consegna sullo schermo.
2. **Primo tentativo, 5 minuti.** Lasciare giocare un 5×5 senza suggerimenti. La partenza è già segnata: osservare il primo salto, esitazioni e tocchi sulle caselle non evidenziate. Se resta fermo oltre 30 secondi, chiedere «Cosa ti aspetti che succeda se tocchi questa casella?» senza spiegare la regola.
3. **Comprensione, 3 minuti.** Chiedere «Quali caselle puoi toccare adesso?», «Perché questa non si può toccare?» e «Come capisci che la partita è finita?». Far indicare una destinazione prima di toccarla.
4. **Secondo tentativo, 5 minuti.** Offrire «Riprova questo puzzle» sullo stesso seed e con la stessa partenza. Chiedere quale salto cambierebbe e perché. Poi mostrare un 7×7 o la seconda variante, alternando l'ordine fra persone.
5. **Chiusura, 5 minuti.** Chiedere «Vorresti riprovare ancora? Con lo stesso puzzle o uno nuovo?», «Quale delle due varianti vorresti aprire domani?» e «Dove ti sei sentito bloccato?». Registrare risposta spontanea e breve motivazione, non soltanto un voto.

## Misure e segnali

| Domanda | Misura osservabile | Segnale da annotare |
| --- | --- | --- |
| Capisce le mosse? | Tempo fino alla prima mossa valida; numero di input respinti; risposta alle tre domande di comprensione. | Confusione tra casella corrente, casella visitata e destinazione; deduzione errata della geometria. |
| Vuole riprovare? | Scelta spontanea tra riprova, nuovo puzzle o stop; secondo tentativo avviato; variazione del risultato sullo stesso seed. | Desiderio espresso di correggere una scelta specifica o semplice curiosità per un nuovo tabellone. |
| Dove si blocca? | Pause oltre 10 secondi, richieste d'aiuto, abbandono, motivo finale e punto del percorso. | Punto in cui le destinazioni evidenziate non bastano a decidere, budget poco leggibile, fine partita inattesa. |

## Replay e analisi

Salvare per ogni tentativo seed, variante, dimensione, regole (con zero blocchi), livello e partenza, mosse accettate, `rejectedMoves`, tempi, esito e motivo finale nel `GameRecord` definito nel README. Collegare le note del facilitatore ai tempi del replay; annotare a mano eventuali input che il prototipo non registra. Nel riesame, riprodurre i tentativi in cui il giocatore si è fermato, ha scelto una casella non valida o ha detto di non capire la fine. Confrontare due tentativi sullo stesso seed nel punto del primo salto divergente. Verificare che il replay distingua `board_completed` da `no_legal_moves` e registri `targets_reached` quando l'obiettivo è raggiunto all'ultima mossa, prima di interpretare il comportamento del giocatore. Se replay ed esito osservato non coincidono, classificare il caso come difetto del prototipo.

## Decisioni dopo le sessioni

Raggruppare problemi ricorrenti con esempio di seed e punto del replay. Per ogni problema proporre un solo cambiamento verificabile (copy, evidenza delle mosse, contatore, regola), poi riprovare con persone nuove. Scegliere quale variante sviluppare per prima in base a comprensione, desiderio di riprova e tipi di blocco; un punteggio alto da solo non basta. Non fissare soglie statistiche con questo campione esplorativo.
