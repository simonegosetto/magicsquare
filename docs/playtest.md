# Protocollo di playtest — Magic Square

Stato: protocollo proposto. Serve a confrontare le due varianti e a trovare problemi di comprensione; non presuppone quale variante piaccia di più.

## Preparazione

- Reclutare 5–8 persone che non hanno visto il codice o le regole. Annotare familiarità con puzzle su griglia; evitare spiegazioni tecniche.
- Preparare per ogni variante un puzzle 5×5 introduttivo e uno 7×7, senza caselle bloccate, usando i seed della tabella sotto. Il formato di replay è nel README. La scelta di zero blocchi riguarda questo primo test: Simone riporta che, in una prova 5×5 con sei blocchi, 57 griglie su 60 non erano completabili.
- Nella schermata iniziale, chi conduce la prova seleziona variante e dimensione e inserisce il seed della tabella nel campo «Seed». Prima di ogni nuovo partecipante usa «Nuova persona», che crea un nuovo `sessionId`; verifica poi che il seed immesso sia quello assegnato. Alla fine esporta le partite e conserva il file insieme al foglio di osservazione.
- Alternare l'ordine delle varianti tra partecipanti. Mantenere identici seed, partenza e budget quando si confrontano persone; usare un seed nuovo solo nella fase libera. Verificare quale partenza produce il nuovo seed: seed diversi possono dare la stessa configurazione visibile. Il facilitatore non rivela la geometria delle mosse prima della prima prova.
- Preparare un foglio di osservazione con ID partecipante anonimo, variante, dimensione, seed, esito, motivo finale, numero di mosse valide, tempo totale e note con timestamp. Il `sessionId` del formato di replay può collegare i tentativi della stessa persona senza raccoglierne il nome.

### Seed fissati per il primo confronto

Le coordinate qui servono a verificare la generazione: partono da 0, con `x` verso destra e `y` verso il basso. Il facilitatore inserisce il seed, non le coordinate. I valori sono stati controllati con il motore 0.2.0 e il risolutore; dimostrano che i puzzle sono risolvibili, non quanto siano difficili per una persona.

| Variante | Griglia | Seed | Partenza | Obiettivo | Budget | Verifica |
| --- | --- | --- | --- | --- | --- | --- |
| Percorso più lungo | 5×5 | `P5` | (0, 1) | — | — | Tutte le 25 caselle raggiungibili in un percorso. |
| Percorso più lungo | 7×7 | `P7` | (3, 6) | — | — | Tutte le 49 caselle raggiungibili in un percorso. |
| Raggiungi l'obiettivo | 5×5 | `T5` | (2, 1) | (0, 4) | 6 salti | Soluzione minima di 4 salti. |
| Raggiungi l'obiettivo | 7×7 | `T7` | (5, 5) | (5, 0) | 7 salti | Soluzione minima di 5 salti. |

Usare gli stessi quattro seed per tutti i partecipanti nel confronto. Nella fase libera, «Nuovo puzzle» può generare altri seed; non sostituire i quattro puzzle fissati durante il confronto.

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
| Dove si blocca? | Pause oltre 10 secondi, richieste d'aiuto, uso di «Torna alla scelta» o «Nuovo puzzle» prima della fine, motivo finale e punto del percorso. | Punto in cui le destinazioni evidenziate non bastano a decidere, budget poco leggibile, fine partita inattesa; un tentativo lasciato a metà compare come `abandoned`. |

## Replay e analisi

Salvare per ogni tentativo seed, variante, dimensione, regole (con zero blocchi), livello e partenza, mosse accettate, `rejectedMoves`, tempi, esito e motivo finale nel `GameRecord` definito nel README. Collegare le note del facilitatore ai tempi del replay; annotare a mano eventuali input che il prototipo non registra. Nel riesame, riprodurre i tentativi in cui il giocatore si è fermato, ha scelto una casella non valida o ha detto di non capire la fine. Confrontare due tentativi sullo stesso seed nel punto del primo salto divergente. Verificare che il replay distingua `board_completed` da `no_legal_moves` e registri `targets_reached` quando l'obiettivo è raggiunto all'ultima mossa, prima di interpretare il comportamento del giocatore. Se replay ed esito osservato non coincidono, classificare il caso come difetto del prototipo.

## Decisioni dopo le sessioni

Raggruppare problemi ricorrenti con esempio di seed e punto del replay. Per ogni problema proporre un solo cambiamento verificabile (copy, evidenza delle mosse, contatore, regola), poi riprovare con persone nuove. Scegliere quale variante sviluppare per prima in base a comprensione, desiderio di riprova e tipi di blocco; un punteggio alto da solo non basta. Non fissare soglie statistiche con questo campione esplorativo.
