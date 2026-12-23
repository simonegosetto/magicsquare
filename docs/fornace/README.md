# Briscola nella Fornace

[Gioca sulla 10×10 storica](https://simonegosetto.github.io/magicsquare/fornace/?size=10&variant=longest-path) · [Suona la campana](https://simonegosetto.github.io/magicsquare/fornace/) · [Prototipo con replay](https://simonegosetto.github.io/magicsquare/)

![Tre salti di Briscola tra le pedane della fornace](Briscola-in-gioco.gif)

## Indicazioni per Claude

Simone vuole ritrovare la **10×10 del gioco originale** accanto a 5×5 e 7×7 in entrambe le varianti. La direzione visiva di riferimento è la fornace, con una bomba di feltro che guarda la destinazione, prende la rincorsa e atterra lasciando impronte sulla pedana di partenza. La miccia accesa dà vita al personaggio anche mentre il giocatore pensa. Il suo movimento a riposo lascia invariata la casella e non indica un conto alla rovescia.

[Briscola.html](Briscola.html) è una demo Canvas autonoma. Per usarla offline scarica il file e aprilo nel browser. Su GitHub Pages il workflow lo copia in `fornace/index.html`. La pagina iniziale del sito resta il prototipo Phaser per il [playtest](../playtest.md). La demo grafica non raccoglie sessioni e non esporta replay.

### Come integrare la demo nel prototipo

1. Aggiungi «10 × 10 · Storica» al selettore per entrambe le varianti. Conserva i quattro seed del primo confronto 5×5 e 7×7. Offri la 10×10 nella fase libera. La dimensione iniziale definitiva e la variante principale restano da scegliere.
2. Usa `@magicsquare/engine` come unica fonte delle regole. L'HTML incorpora una copia del motore 0.2.0 per funzionare offline, che resta invariata quando cambia il pacchetto. Riutilizza la logica grafica di `makeStage` e collega il rendering allo stato del prototipo. Conserva registrazione dei tempi, `sessionId` ed esportazione del replay.
3. Disegna le destinazioni di `legalMoves` in turchese con bordo e punto chiaro. Usa le impronte per le caselle visitate. In modalità obiettivo mostra la campanella anche quando è fuori portata. In Percorso più lungo mostra le caselle toccate, inclusa la partenza, su un massimo di 100 per la griglia storica.
4. Applica la mossa con `applyMove` una sola volta al tocco valido. Registra il tempo del tocco. Durante il volo sospendi gli altri salti, poi aggiorna pedane, contatore ed esito al contatto con il suolo. Un tocco errato produce una breve reazione senza consumare mosse. Mantieni pulsanti accessibili da tastiera, audio facoltativo e movimento ridotto.
5. Con «Riprova» conserva seed e configurazione. Con «Nuovo puzzle» scarta le configurazioni identiche a quella visibile anche se il seed cambia. La partenza è determinata dal seed, con zero blocchi in entrambe le varianti.

### Asset e animazione

Le due tavole trasparenti sono PNG da 1536 × 1024, con tre colonne e due righe di riquadri da 512 px. Gli indici partono da 0 e crescono da sinistra a destra, poi dall'alto in basso. [Il file per il rendering](assets/atlante.json) contiene i ritagli locali delle pedane e i punti di ancoraggio del personaggio e della scintilla, in pixel dall'angolo superiore sinistro di ogni riquadro.

| File | Uso |
| --- | --- |
| [fornace.png](assets/fornace.png) | Fondale senza griglia, con spazio centrale per le pedane. |
| [briscola.png](assets/briscola.png) | Pose 0–5 di Briscola. Usa i piedi come perno e specchia insieme personaggio e scintilla. |
| [pedane.png](assets/pedane.png) | Ceramica neutra, destinazione, impronte, campanella, seconda ceramica e molla. |
| [anteprima.png](anteprima.png) e [partita animata](Briscola-in-gioco.gif) | Riferimenti del rendering effettivo della demo. |
| [Scena illustrata](scena.png), [studio su fondo scuro](assets/briscola-studio.png) e [studio del salto](briscola-salto.gif) | Studi di movimento e atmosfera. |

| Tempo dal tocco | Posa | Azione |
| --- | --- | --- |
| Attesa | 0 | Respiro, sguardo e scintilla mobile. |
| 0–77 ms | 1 | Si sporge verso la pedana. |
| 78–174 ms | 2 | Si raccoglie per saltare. |
| 175–604 ms | 3 | Vola lungo una parabola. L'ombra segue la posizione a terra. |
| 605–722 ms | 4 | Atterra, comprime la molla e solleva scintille. Le nuove mosse sono attive. |
| 723–879 ms | 5 | Recupera l'equilibrio. In caso di vittoria festeggia. |

Gli studi precedenti [tre direzioni](../confronto-visivo-7x7.png) e [bombette in movimento](../bombette-in-movimento.gif) restano in archivio. Per l'integrazione usa le tavole trasparenti della fornace.

### Verifiche prima di integrare

- Prova i link diretti con `size=5`, `7` o `10` e `variant=target` o `longest-path`. Senza parametri la demo apre la campanella 5×5.
- Su `P10` Briscola parte da I2. Il salto a G4 lascia le impronte in I2 e porta il contatore a 2/100. Per questo seed è stato verificato un percorso di 99 salti con esito `board_completed`. La verifica riguarda questa partenza. Evita di eseguire una ricerca esaustiva 10×10 sul thread grafico.
- Su `T10` Briscola parte da D2 con 5 salti per arrivare a B8. Prova D2 → F4 → D6 → B8 per finire in anticipo e D2 → G2 → I4 → F4 → D6 → B8 per vincere all'ultimo salto. Anche con il contatore a zero l'esito deve essere `targets_reached`. Un vicolo cieco resta distinto da una griglia completata.
- Su un telefono vero controlla i tocchi sui bordi, la leggibilità della prima riga, la distinzione tra campanella e pedane disponibili, l'audio dopo il primo gesto e il cambio di orientamento. Questa prova resta aperta.
