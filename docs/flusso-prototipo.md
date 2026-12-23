# Flusso UX del prototipo

Obiettivo del prototipo: far capire una mossa, far leggere le destinazioni disponibili e rendere chiaro perché una partita finisce. Tutte le etichette sotto sono copy di prova.

## 1. Scelta e preparazione

Schermata iniziale con due pulsanti: «Percorso più lungo» e «Raggiungi l'obiettivo». Dopo la scelta, selezione 5×5 o 7×7 e «Inizia». Il seed determina la partenza in entrambe le varianti e il primo tabellone la mostra già segnata. Una frase spiega: «Parti dalla casella segnata. Tocca una destinazione evidenziata. Non puoi tornare su quelle già usate.» Per la variante B aggiungere «Raggiungi la casella obiettivo entro N mosse». Nel primo playtest non ci sono caselle bloccate.

## 2. Durante la partita

- Sul tabellone: percorso già percorso, casella corrente distinta, destinazioni legali evidenziate; obiettivo distinto nella variante B. Una casella non raggiungibile non deve sembrare premibile.
- Accanto al tabellone: variante A «Caselle toccate: X»; variante B «Mosse rimaste: N» e «Obiettivo: ◎». Il simbolo ◎ coincide con quello sulla casella obiettivo, che non ha un nome o un numero sul tabellone. La partenza è già segnata e conta tra le caselle visitate, ma non consuma una mossa del budget.
- Dopo una mossa valida: aggiornare posizione, percorso, contatore e destinazioni nello stesso passaggio. Registrare mossa e tempo nel formato comune.
- Su input non valido: non cambiare stato; mostrare per un istante «Scegli una casella evidenziata» oppure «Casella già usata». Il formato di registrazione del README prevede `rejectedMoves` separato dalle mosse accettate.
- Dopo ogni salto, valutare prima la vittoria: griglia completata nella variante A oppure obiettivo raggiunto nella B. Nella B, raggiungere l'obiettivo con l'ultima mossa è vittoria anche se il budget arriva a zero. Solo dopo valutare budget esaurito e assenza di destinazioni.

## 3. Risultato e riprova

Titolo e motivo esplicito, non solo il punteggio:

| Situazione | Titolo di prova | Motivo mostrato |
| --- | --- | --- |
| Variante A, `board_completed` | «Griglia completata» | «Hai visitato tutte le caselle.» |
| Variante A senza destinazioni | «Percorso concluso» | «Da questa casella non restano mosse disponibili.» |
| Variante B, obiettivo raggiunto, anche all'ultima mossa | «Obiettivo raggiunto» | «Hai raggiunto la casella obiettivo in X mosse.» |
| Variante B, budget esaurito | «Mosse finite» | «Hai usato tutte le N mosse senza raggiungere l'obiettivo.» |
| Variante B, bloccato prima del budget | «Nessuna mossa disponibile» | «Non ci sono caselle raggiungibili non ancora usate.» |

Mostrare percorso finale, mosse usate e seed identificabile senza richiedere al giocatore di interpretarlo. «Riprova questo puzzle» conserva seed, partenza, obiettivo e budget; «Nuovo puzzle» seleziona un nuovo seed e scarta un livello identico a quello corrente. Le due azioni restano visibili anche durante la partita, insieme a «Torna alla scelta»: se il giocatore lascia un tentativo iniziato, registrarlo come `abandoned`. Per la variante A mostrare «Hai migliorato il tentativo precedente di X caselle» solo dopo un risultato confrontabile sullo stesso seed.

Quando la partita finisce per assenza di mosse, segnare con ✕ le caselle raggiungibili dal salto che sono già state usate. Il segno spiega perché il percorso si è fermato; non cambia il risultato né riabilita quelle caselle.

## Stati minimi da coprire

Preparazione → partita attiva → risultato → riprova/nuovo puzzle. Da partita attiva e risultato si può anche tornare alla scelta. Il tabellone non deve accettare altre mosse nello stato risultato. Se il caricamento o la generazione del puzzle fallisce, mostrare un messaggio e consentire di tornare alla scelta. **Da decidere:** annulla, pausa, vista soluzione e animazioni; nessuno è necessario per misurare la comprensione della regola nel primo test.
