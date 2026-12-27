#!/bin/bash
set -eu
cd "$(dirname "$0")"
PATH="${TOOLS:-$ANDROID_HOME/build-tools/34.0.0}:$PATH"
platform=${PLATFORM:-$ANDROID_HOME/platforms/android-34/android.jar}
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
if [ -n "${ECJ:-}" ]; then
 java -jar "$ECJ" -proc:none -1.8 -classpath "$platform" -d "$out" Main.java
else
 javac --release 8 -classpath "$platform" -d "$out" Main.java
fi
d8 --min-api 24 --lib "$platform" --output "$out" "$out"/store/laza/app/*.class
aapt package -M AndroidManifest.xml -S res -A assets -I "$platform" -F "$out/app.apk"
(cd "$out" && aapt add app.apk classes.dex)
zipalign 4 "$out/app.apk" "$out/ready.apk"
key=${DEBUG_KEY:-$HOME/.android/laza-debug.jks}
mkdir -p "$(dirname "$key")"
if [ ! -f "$key" ]; then
 keytool -genkeypair -alias test -keyalg RSA -keystore "$key" -storepass android -dname CN=Lazastore -validity 3650
fi
apksigner sign --ks "$key" --ks-pass pass:android --out Lazastore.apk "$out/ready.apk"
apksigner verify Lazastore.apk
