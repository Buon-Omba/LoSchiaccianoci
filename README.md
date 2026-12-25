# Schiaccianoci Match 3

Match-3 originale per Android (8.0+). Niente pubblicità, tracking, account, acquisti o permessi.

## Compilare su Arch Linux

```sh
sudo pacman -S --needed jdk17-openjdk android-tools
yay -S android-sdk-cmdline-tools-latest      # AUR

export JAVA_HOME=/usr/lib/jvm/java-17-openjdk
export ANDROID_HOME=$HOME/Android/Sdk
SDKM=/opt/android-sdk/cmdline-tools/latest/bin/sdkmanager
yes | $SDKM --sdk_root=$ANDROID_HOME --licenses   # accetta le licenze dell'SDK
$SDKM --sdk_root=$ANDROID_HOME "platforms;android-35" "build-tools;35.0.0"

sh ./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

La rete serve solo a Gradle per scaricare gli strumenti di compilazione, mai al gioco.

## Compilare senza PC

Carica la cartella in un repository GitHub: il workflow `APK` produce il file nella scheda Actions, alla voce `schiaccianoci`.

## Verificare che non ci sia rete

`$ANDROID_HOME/build-tools/35.0.0/aapt2 dump permissions app-debug.apk` non deve elencare permessi.

## Volume discreto

Il gioco non supera mai -40 dB rispetto al fondo scala quando il telefono è al massimo (`CAP` in `sound.js`). Da Android 9 legge il volume di sistema e compensa, quindi il livello all'altoparlante resta circa costante. Nelle impostazioni si può solo abbassare. Se sul tuo telefono è troppo forte o troppo piano, cambia `CAP`: 0.007 toglie 3 dB, 0.014 ne aggiunge 3.

## Fonti

Racconto di E.T.A. Hoffmann (1816) e balletto di P.I. Čajkovskij (1892), di pubblico dominio. Il tema della Fata Confetto è di Čajkovskij; le altre musiche e i livelli sono originali.

Strumenti musicali: VSCO 2 Community Edition e VCSL (CC0); celesta di stamperadam dalla Sonatina Symphonic Orchestra di Mattias Westlund (CC Sampling Plus 1.0, vieta l'uso in pubblicità). Licenze in `third_party/campioni`.

Dolci del tabellone: "candy pack 1" di lumimae da OpenGameArt, CC0 (`third_party/yaycandies/LICENSE`), preparati da `tools/pezzi.py`.

Personaggi, ostacoli e scene: Fluent Emoji di Microsoft, licenza MIT (`third_party/fluent-emoji/LICENSE`), in parte ricolorati e combinati da `tools/sprites.py`.

## Struttura

Tutto il gioco è in `app/src/main/assets`: `engine.js` (regole), `levels.js` (generatore), `tuned.js` (bilanciamento), `scenes.js` (20 quadri, 300 ambientazioni), `sprites.js` (immagini), `art.js` (pezzi e ostacoli), `sound.js` (audio), `ui.js` (schermate e animazioni). Si apre anche con un browser da `index.html`.

- `tools/musica`: genera i brani di `assets/musica` (richiede `sfizz_render`, numpy, ffmpeg, opusenc e le librerie in `~/.cache/schiaccianoci-campioni`)
- `node tools/test.js`: 400 partite con controllo delle regole
- `node tools/tune.js 300 > app/src/main/assets/tuned.js`: ricalcola mosse e stelle

Font Grandstander: SIL OFL 1.1 (`LICENSE-font.txt`).
