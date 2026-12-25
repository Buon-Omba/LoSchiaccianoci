# Schiaccianoci Match 3 (nome provvisorio)

Match-3 originale per Android ispirato allo Schiaccianoci di Hoffmann (1816) e Čajkovskij (1892), di pubblico dominio.
Rispondi in italiano. L'utente usa una distro basata su Arch (CachyOS): dai i comandi per Arch.

## Requisiti decisi dall'utente
- Meccaniche complete da match-3, senza tracking, pubblicità, acquisti, account o permessi Android.
- Gioco originale: niente nomi, personaggi, grafica o livelli di Candy Crush, Wonka o adattamenti moderni (Disney, Barbie).
- Lo Schiaccianoci deve essere palese: personaggi in scena, sipario, storia, un'ambientazione diversa per ogni livello.
- Volume limitato: tetto a -30 dB (`CAP = 0.0316`, scelto il 2026-12-25). Non alzare `CAP` in sound.js senza chiederlo. In gioco la voce si chiama solo "Volume", senza spiegazioni.
- Gli sprite disegnati a mano in codice non gli piacevano: usare solo sprite con licenza libera. In prova dal 2026-12-25: dolci del tabellone da OpenGameArt (`pezzi.js`, generato da `tools/pezzi.py`), il resto Fluent Emoji 3D.

## Struttura
Tutto il gioco è in `app/src/main/assets`, JS senza dipendenze né build:
- `engine.js` regole (gira anche in Node); `levels.js` generatore; `tuned.js` bilanciamento di 300 livelli (generato)
- `scenes.js` 20 quadri, 300 titoli, storia, fondali; `sprites.js` immagini (generato da `tools/sprites.py`); `art.js` pezzi e ostacoli
- `mappa.js` le animazioni al tocco degli oggetti sulla mappa, una per oggetto
- `sound.js` audio sintetizzato e limitatore; `ui.js` schermate, input, animazioni
- `MainActivity.java`: WebView senza rete, tasto Indietro, vibrazione, lettura del volume di sistema

## Comandi
- `node tools/test.js` va eseguito dopo ogni modifica a engine.js o levels.js
- `node tools/tune.js 300 > app/src/main/assets/tuned.js` dopo modifiche alle regole o al generatore
- `sh ./gradlew assembleDebug` compila l'APK (preparazione nel README)

## Stato
- Provato in Chrome: partite intere, vittoria, sconfitta, salvataggi, ruota, schermi 360x600 e 390x800.
- Compilato e provato il 2026-12-25 su un telefono Android 17 (1080x2392): margini, tasto Indietro, `volumeDb`, salvataggi, 60 fps a posto. Livello 1 giocato per intero; livelli 11, 16, 22, 31, 41, 53 e 300 solo per due mosse ciascuno.
- Il tema della Fata Confetto è trascritto a memoria: da controllare a orecchio.

## Prossimi passi
1. Sentire a orecchio sul telefono il tetto a -30 dB. 2. Scegliere il nome (proposte: Crac!, Mezzanotte a Confiturenburg, La Notte di Marie).
