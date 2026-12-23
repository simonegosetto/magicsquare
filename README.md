# Magic Square

Rifacimento da zero del vecchio gioco Ionic. Questo README è l'analisi comune fra design e codice.
Fase attuale: uno spike per confrontare due varianti con poche persone, prima di investire in grafica e multiplayer.

| Cartella | Contenuto | Chi la tiene |
| --- | --- | --- |
| `docs/` | Regole, UX, asset, test con i giocatori | Codex |
| `packages/engine/` | Motore di regole, TypeScript puro e deterministico | Claude |
| `packages/engine/src/solver/` | Risolutore per griglie piccole | Claude |
| `apps/prototype/` | Prototipo giocabile in Phaser | Claude |
| `legacy/` | Vecchio codice, solo riferimento: non si modifica | nessuno |

## Avvio

Serve Node 22.12 o superiore.

```sh
npm install
npm run dev        # prototipo
npm test           # test
npm run typecheck
```

## Regole

Comuni alle due varianti, ricavate dal vecchio gioco:

- Si salta di 3 caselle in orizzontale o verticale, oppure di 2 in diagonale. Le caselle scavalcate non contano.
- Non si torna su una casella già toccata.
- La partita finisce quando non ci sono più mosse.

Le mosse vengono da `legacy/src/assets/data/coordinates.json`. Quel file ha un refuso: dalla casella (4,3), contando da 1, porta a (1,6) invece che a (6,1). Il motore usa la regola, non il refuso.

| Variante | Scopo | Come finisce |
| --- | --- | --- |
| `longest-path` | Toccare più caselle possibile | Tutte toccate: vinta. Nessuna mossa: finisce con un punteggio |
| `target` | Raggiungere l'obiettivo con poche mosse | Obiettivo raggiunto: vinta. Mosse finite o nessuna mossa: persa |

### Decise per il primo playtest

Il design è in `docs/`; i valori predefiniti sono in `defaultRules` (`packages/engine/src/rules.ts`).

| Regola | Campo | Valore |
| --- | --- | --- |
| Partenza, in entrambe le varianti | `start` | `seeded`: la decide il seed |
| Caselle bloccate, in entrambe le varianti | `blockedCount` | 0 |
| Obiettivo raggiunto con l'ultima mossa | nessuno | È una vittoria: si valuta prima dell'esaurimento delle mosse |
| Griglia completata in `longest-path` | nessuno | È una vittoria, `board_completed` |
| Numero di obiettivi | `targetCount` | 1 |

### Provvisorie

Si cambiano da `Rules` (`packages/engine/src/types.ts`).

| Regola | Campo | Valore attuale |
| --- | --- | --- |
| Distanza minima dell'obiettivo | `minTargetDistance` | 3 salti |
| Salti oltre al minimo | `moveSlack` | 2 |
| Annullare una mossa | nessuno | Non previsto |
| Punteggio | nessuno | Solo caselle toccate e salti fatti |

Da tenere presente nel design:

- Senza caselle bloccate il seed decide solo la partenza in `longest-path` (25 possibili su 5x5, 49 su 7x7, 100 su 10x10) e partenza più obiettivo in `target`. Seed diversi possono quindi dare lo stesso puzzle: «Nuovo puzzle» nel prototipo scarta quelli uguali al puzzle in corso.
- In `longest-path` la griglia si può completare da qualunque partenza, su 5x5, 7x7 e 10x10. Le prime due sono verificate con il risolutore, la 10x10 trovando un percorso completo da ognuna delle 100 partenze. Il massimo teorico è quindi sempre 25, 49 o 100.
- In `target` il limite di mosse è la distanza minima più `moveSlack`, quindi ogni puzzle generato ha una soluzione.
- La partenza libera (`start: 'free'`) resta disponibile nel motore per `longest-path`, ma il prototipo non la usa.
- Il lato minimo è 5. Sulle griglie 3x3 e 4x4 le mosse non collegano tutte le caselle, quindi completarle è impossibile.

### Grafica del prototipo

Segue lo studio «Briscola nella Fornace» in `docs/fornace/`: fondale, pedane, campanella, pose e tempi del salto sono gli stessi, ridisegnati con Phaser.

- Le immagini in `apps/prototype/src/assets/` sono le tavole di `docs/fornace/assets/` in WebP, con spazio vuoto fino a 2048 × 1024 per le mipmap. Se cambia una tavola vanno rigenerate, e i ritagli in `stage.ts` riallineati ad `atlante.json`.
- Il tempo registrato è quello del tocco. Contatore, mosse ed esito si aggiornano all'atterraggio, 605 ms dopo.
- I tocchi durante il volo non contano e non finiscono in `rejectedMoves`. I tempi fra una mossa e l'altra comprendono quindi almeno 605 ms di animazione, tranne con il movimento ridotto.
- Le caselle visitate mostrano le impronte al posto del numero della mossa.
- La griglia 10×10 storica si sceglie in entrambe le varianti, per la fase libera.

### Per Codex: punti aperti

`docs/` e prototipo coincidono e i seed del playtest sono fissati in `docs/playtest.md`: niente blocca le prove. Restano aperte queste scelte, già segnate nei documenti:

| Scelta | Dove | Quando serve |
| --- | --- | --- |
| Riallineare allo studio della fornace: campanella al posto di ◎, 10×10 nella scelta, animazioni, audio | `flusso-prototipo.md` | Prima del playtest |
| Colori delle caselle del vecchio gioco: lo studio della fornace non li usa, confermare che si tolgono | `varianti.md`, `regole-da-validare.md` | Prima della grafica definitiva |
| Annullare una mossa, pausa, vista della soluzione | `flusso-prototipo.md`, `varianti.md` | Dopo il primo playtest |
| Soglia di difficoltà e regole aggiuntive in `target` | `varianti.md` | Dopo il primo playtest, sulle partite registrate |
| Variante da sviluppare per prima, dimensione della griglia, destinazioni sempre evidenziate | `varianti.md`, `playtest.md` | Le decide il playtest |

## Formato di una partita

Ogni partita è un oggetto JSON (`GameRecord` in `packages/engine/src/types.ts`). Contiene tutto ciò che serve per rigiocarla.

```json
{
  "schemaVersion": 1,
  "id": "p2",
  "retryOf": "p1",
  "engineVersion": "0.2.0",
  "variant": "target",
  "size": { "width": 5, "height": 5 },
  "seed": "esempio",
  "rules": {
    "moves": [{ "dx": 3, "dy": 0 }, { "dx": -3, "dy": 0 }, { "dx": 0, "dy": 3 }, { "dx": 0, "dy": -3 },
              { "dx": 2, "dy": 2 }, { "dx": 2, "dy": -2 }, { "dx": -2, "dy": 2 }, { "dx": -2, "dy": -2 }],
    "start": "seeded",
    "blockedCount": 0,
    "targetCount": 1,
    "minTargetDistance": 3,
    "moveSlack": 2
  },
  "level": {
    "start": { "x": 3, "y": 1 },
    "blocked": [],
    "targets": [{ "x": 4, "y": 4 }],
    "moveLimit": 6
  },
  "startedAt": "2026-12-23T09:00:00.000Z",
  "durationMs": 6100,
  "sessionId": "k3f9",
  "moves": [
    { "x": 0, "y": 1, "t": 1800 },
    { "x": 2, "y": 3, "t": 3900 },
    { "x": 4, "y": 1, "t": 4700 },
    { "x": 4, "y": 4, "t": 6100 }
  ],
  "rejectedMoves": [{ "x": 4, "y": 4, "t": 900, "error": "cell_not_reachable" }],
  "result": { "outcome": "won", "reason": "targets_reached", "visited": 5, "jumps": 4 }
}
```

| Campo | Significato |
| --- | --- |
| `schemaVersion` | Versione di questo formato. Cambia solo se il formato non è più compatibile |
| `id` | Identificativo casuale della partita |
| `retryOf` | Facoltativo. `id` della partita di cui questa è un nuovo tentativo |
| `engineVersion` | Versione delle regole e del generatore |
| `variant`, `size`, `seed`, `rules` | Configurazione completa, valori predefiniti compresi |
| `level` | Livello giocato. È salvato per intero, così una partita vecchia resta rigiocabile se il generatore cambia |
| `startedAt` | Inizio, ISO 8601 in UTC |
| `durationMs` | Durata totale in millisecondi |
| `sessionId` | Facoltativo. Codice casuale che lega le partite della stessa persona; mai nomi o email |
| `moves` | Scelte del giocatore in ordine. `t` sono i millisecondi dall'inizio e non diminuisce mai |
| `rejectedMoves` | Tocchi non validi, con il motivo |
| `result` | Esito, motivo della fine, caselle toccate (`visited`) e salti (`jumps`) |

Le coordinate partono da 0: `x` cresce verso destra, `y` verso il basso.
Se la partenza è libera, `level.start` è `null` e la prima voce di `moves` è la scelta della partenza, che non conta come salto. Se la partenza è fissata, non compare in `moves`.

| `reason` | `outcome` | Quando |
| --- | --- | --- |
| `board_completed` | `won` | Toccate tutte le caselle libere |
| `targets_reached` | `won` | Toccati tutti gli obiettivi, anche con l'ultimo salto disponibile |
| `no_legal_moves` | `scored` o `lost` | Nessuna mossa possibile: `scored` in `longest-path`, `lost` in `target` |
| `move_limit_reached` | `lost` | Finiti i salti concessi |
| `player_quit` | `abandoned` | Il giocatore ha lasciato |

I segnali da misurare nei test si leggono così: `rejectedMoves` dice se le mosse si capiscono, `retryOf` e `sessionId` se si vuole riprovare, i tempi fra una mossa e l'altra dove ci si blocca.

## API del motore

`@magicsquare/engine` esporta solo funzioni pure: niente orologio, niente casualità esterna, stato immutabile.

| Funzione | Cosa fa |
| --- | --- |
| `createGame(config)` | Stato iniziale da configurazione e seed |
| `legalMoves(state)` | Caselle raggiungibili adesso |
| `jumpsFrom(state, cell)` | Tutte le destinazioni dentro la griglia da una casella, anche se già toccate o bloccate |
| `applyMove(state, cell)` | Nuovo stato, oppure il motivo del rifiuto |
| `abandonGame(state)` | Chiude la partita per abbandono |
| `createRecord(state, info)` | Partita registrata, da una partita finita |
| `replayGame(record)` | Rigioca una partita e verifica che l'esito torni |

Una mossa non valida restituisce un codice (`MoveError`); una configurazione impossibile lancia `EngineError` con un `code` stabile.
Chi cambia il generatore dei livelli o le regole aumenta `ENGINE_VERSION`: un test fissa il livello prodotto da un seed noto.

## Risolutore

Si importa da `@magicsquare/engine/solver` e lavora su uno stato del motore, a inizio partita o a metà.

| Funzione | Cosa fa |
| --- | --- |
| `solve(state, options?)` | Miglior seguito possibile, entro un tempo massimo (`timeLimitMs`, predefinito 1000) |
| `estimateDifficulty(state, solution, options?)` | Segnali per stimare la difficoltà |

| `status` | Significato |
| --- | --- |
| `optimal` | Ottimo dimostrato |
| `feasible` | Migliore trovato entro i limiti, forse migliorabile |
| `unsolvable` | Dimostrato che non c'è soluzione |
| `unknown` | Limiti raggiunti senza trovare una soluzione né escluderla |

- `winnable` dice se la partita si può vincere (`null` = non dimostrato). In `longest-path` vincere vuol dire toccare tutte le caselle: un percorso può essere ottimo e la griglia non completabile.
- Con più obiettivi, il minimo da usare per `Level.moveLimit` è `solve(...).jumps` sul livello senza limite, quando `status` è `optimal`.
- Con `timeLimitMs` il risultato può cambiare da una macchina all'altra. Per averlo riproducibile usare `timeLimitMs: null` e `nodeLimit`.
- Le mosse vengono dal motore. Il risolutore dà per scontato solo che non si ripassi su una casella e che i salti possibili non cambino durante la partita.
- I segnali di difficoltà (scelte forzate, mosse disponibili, vicoli ciechi e vittorie giocando a caso) sono una stima: non misurano la difficoltà percepita e vanno confrontati con le partite registrate.
