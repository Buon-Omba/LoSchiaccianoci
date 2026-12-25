# Schiaccianoci Match 3

<p align="center">
  <a href="https://github.com/Buon-Omba/SchiaccianociMatch3/releases/download/v1.0/Schiaccianoci-trailer.mp4"><img src="docs/trailer.gif" width="300" alt="Trailer di Lo Schiaccianoci"></a><br>
  <a href="https://github.com/Buon-Omba/SchiaccianociMatch3/releases/download/v1.0/Schiaccianoci-trailer.mp4">▶ Guarda il trailer con l'audio</a> · <a href="https://github.com/Buon-Omba/SchiaccianociMatch3/releases/latest">⬇ Scarica l'APK</a>
</p>
<p align="center"><sub>Musica del trailer: Trepak dallo Schiaccianoci di Čajkovskij, U.S. Marine Corps Band (<a href="https://archive.org/details/TrepakFromTheNutcracker">pubblico dominio</a>).</sub></p>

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

Le build si fanno in locale. Il workflow `APK` su GitHub parte solo a mano (scheda Actions → APK → Run workflow) e produce il file alla voce `schiaccianoci`.

## Verificare che non ci sia rete

`$ANDROID_HOME/build-tools/35.0.0/aapt2 dump permissions app-debug.apk` non deve elencare permessi.

## Volume

Il gioco non supera mai -30 dB rispetto al fondo scala quando il telefono è al massimo (`CAP` in `sound.js`). Da Android 9 legge il volume di sistema e compensa, quindi il livello all'altoparlante resta circa costante. Nelle impostazioni si può solo abbassare.

## Fonti

Racconto di E.T.A. Hoffmann (1816) e balletto di P.I. Čajkovskij (1892), di pubblico dominio. Il tema della Fata Confetto è di Čajkovskij; le altre musiche e i livelli sono originali.

Strumenti musicali: VSCO 2 Community Edition e VCSL (CC0); celesta registrata da stamperadam su Freesound (CC0, https://freesound.org/people/stamperadam/packs/6166/). Licenze in `third_party/campioni`.

Dolci del tabellone: "candy pack 1" di lumimae da OpenGameArt, CC0 (`third_party/yaycandies/LICENSE`), preparati da `tools/pezzi.py`.

Personaggi, ostacoli e scene: Fluent Emoji di Microsoft, licenza MIT (`third_party/fluent-emoji/LICENSE`), in parte ricolorati e combinati da `tools/sprites.py`.

## Struttura

Tutto il gioco è in `app/src/main/assets`: `engine.js` (regole), `levels.js` (generatore), `tuned.js` (bilanciamento), `scenes.js` (20 quadri, 300 ambientazioni), `sprites.js` (immagini), `art.js` (pezzi e ostacoli), `sound.js` (audio), `ui.js` (schermate e animazioni). Si apre anche con un browser da `index.html`.

- `tools/musica`: genera i brani di `assets/musica` (richiede `sfizz_render`, numpy, ffmpeg, opusenc e le librerie in `~/.cache/schiaccianoci-campioni`)
- `node tools/test.js`: 400 partite con controllo delle regole
- `node tools/tune.js 300 > app/src/main/assets/tuned.js`: ricalcola mosse e stelle

Font Grandstander: SIL OFL 1.1 (`LICENSE-font.txt`).

## Licenza

Il codice e i contenuti fatti per il gioco (script, testi, livelli, musiche originali e logo) sono sotto licenza **MIT** ([LICENSE](LICENSE)), © 2026 Buon-Omba. Chi li riusa, anche per venderli, deve lasciare l'avviso di copyright e il testo della licenza.

Non sono coperti dalla MIT, e tengono la loro licenza, le immagini, i caratteri e i campioni musicali di altri elencati in Fonti (testi in `third_party` e in `app/src/main/assets/licenze`).
