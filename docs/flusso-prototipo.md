# Flusso UX del prototipo

Obiettivo del prototipo: far capire una mossa, far leggere le destinazioni disponibili e rendere chiaro perché una partita finisce. Tutte le etichette sotto sono copy di prova.

## 1. Scelta e preparazione

Schermata iniziale con due pulsanti: «Percorso più lungo» e «Raggiungi l'obiettivo». Dopo la scelta, selezione 5×5 o 7×7 e «Inizia». Prima del tabellone, una frase spiega la variante: «Tocca una casella evidenziata. Non puoi tornare su quelle già usate.» Per la variante B aggiungere «Raggiungi la casella obiettivo entro N mosse». Con i valori attuali del motore, la variante A inizia con «Scegli una casella da cui partire» e tutte le caselle sono disponibili; nella B la partenza è già segnata. **Da validare:** se questa differenza aiuta o confonde.

## 2. Durante la partita

- Sul tabellone: percorso già percorso, casella corrente distinta, destinazioni legali evidenziate; obiettivo distinto nella variante B. Una casella non raggiungibile non deve sembrare premibile.
- Accanto al tabellone: variante A «Caselle toccate: X»; variante B «Mosse rimaste: N» e «Obiettivo: [casella]». Il budget non cambia quando si seleziona la partenza, **se** si conferma che conta solo le transizioni.
- Dopo una mossa valida: aggiornare posizione, percorso, contatore e destinazioni nello stesso passaggio. Registrare mossa e tempo nel formato comune.
- Su input non valido: non cambiare stato; mostrare per un istante «Scegli una casella evidenziata» oppure «Casella già usata». Il formato di registrazione del README prevede `rejectedMoves` separato dalle mosse accettate.
- Se le destinazioni sono zero, passare subito al risultato. Se l'obiettivo viene raggiunto o il budget arriva a zero, valutare l'esito con la priorità fissata nelle regole.

## 3. Risultato e riprova

Titolo e motivo esplicito, non solo il punteggio:

| Situazione | Titolo di prova | Motivo mostrato |
| --- | --- | --- |
| Variante A senza destinazioni | «Percorso concluso» | «Da questa casella non restano mosse disponibili.» |
| Variante B, obiettivo raggiunto | «Obiettivo raggiunto» | «Hai raggiunto la casella obiettivo in X mosse.» |
| Variante B, budget esaurito | «Mosse finite» | «Hai usato tutte le N mosse senza raggiungere l'obiettivo.» |
| Variante B, bloccato prima del budget | «Nessuna mossa disponibile» | «Non ci sono caselle raggiungibili non ancora usate.» |

Mostrare percorso finale, mosse usate e seed identificabile senza richiedere al giocatore di interpretarlo. Due azioni: «Riprova questo puzzle» (stesso seed e stessa partenza/obiettivo/budget) e «Nuovo puzzle» (nuovo seed). Per la variante A mostrare anche «Hai migliorato il tentativo precedente di X caselle» solo se esiste un tentativo confrontabile sullo stesso seed.

## Stati minimi da coprire

Preparazione → partita attiva → risultato → riprova/nuovo puzzle. Il tabellone non deve accettare altre mosse nello stato risultato. Se il caricamento o la generazione del puzzle fallisce, mostrare un messaggio e consentire di tornare alla scelta. **Da decidere:** annulla, pausa, vista soluzione, indicatore di ottimo e animazioni; nessuno è necessario per misurare la comprensione della regola nel primo test.
