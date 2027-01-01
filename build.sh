#!/bin/bash
set -eu
cd "$(dirname "$0")"
PATH="${TOOLS:-$ANDROID_HOME/build-tools/36.0.0}:$PATH"
platform=${PLATFORM:-$ANDROID_HOME/platforms/android-36/android.jar}
target=${BUILD_TARGET:-both}
case "$target" in apk|aab|both) ;; *) echo "Invalid BUILD_TARGET" >&2; exit 2;; esac
if [ "$target" = aab ]; then : "${BUNDLETOOL:?Required for AAB}"; fi
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
if [ -n "${ECJ:-}" ]; then
 java -jar "$ECJ" -proc:none -1.8 -classpath "$platform" -d "$out" Main.java
else
 javac --release 8 -classpath "$platform" -d "$out" Main.java
fi
d8 --min-api 23 --lib "$platform" --output "$out" "$out"/store/laza/app/*.class
key=${DEBUG_KEY:-$HOME/.android/laza-debug.jks}
if [ -n "${KEYSTORE_BASE64:-}" ]; then
 : "${STORE_PASSWORD:?}" "${KEY_PASSWORD:?}" "${KEY_ALIAS:?}"
 key="$out/upload.jks"
 printf %s "$KEYSTORE_BASE64" | base64 --decode > "$key"
 unset KEYSTORE_BASE64
else
 export STORE_PASSWORD=android KEY_PASSWORD=android KEY_ALIAS=test
 mkdir -p "$(dirname "$key")"
 if [ ! -f "$key" ]; then
  keytool -genkeypair -alias test -keyalg RSA -keystore "$key" -storepass android -dname CN=Lazastore -validity 3650
 fi
fi
if [ "$target" != aab ]; then
aapt package -M AndroidManifest.xml -S res -A assets -I "$platform" -F "$out/app.apk"
(cd "$out" && aapt add app.apk classes.dex)
zipalign 4 "$out/app.apk" "$out/ready.apk"
apksigner sign --ks "$key" --ks-key-alias "$KEY_ALIAS" --ks-pass env:STORE_PASSWORD --key-pass env:KEY_PASSWORD --out Lazastore.apk "$out/ready.apk"
apksigner verify Lazastore.apk
fi

# Supply BUNDLETOOL to also produce an Android App Bundle.
if [ "$target" != apk ] && [ -n "${BUNDLETOOL:-}" ]; then
 aapt2 compile --dir res -o "$out/res.zip"
 aapt2 link --proto-format -I "$platform" --manifest AndroidManifest.xml -A assets -o "$out/base.zip" "$out/res.zip"
 mkdir -p "$out/module/manifest" "$out/module/dex"
 unzip -q "$out/base.zip" -d "$out/module"
 mv "$out/module/AndroidManifest.xml" "$out/module/manifest/"
 cp "$out/classes.dex" "$out/module/dex/"
 (cd "$out/module" && zip -qr ../module.zip .)
 java -jar "$BUNDLETOOL" build-bundle --modules="$out/module.zip" --output="$out/unsigned.aab"
 signer=(jarsigner)
 if ! command -v jarsigner >/dev/null; then
  signer=(java -m jdk.jartool/sun.security.tools.jarsigner.Main)
 fi
 "${signer[@]}" -keystore "$key" -storepass:env STORE_PASSWORD -keypass:env KEY_PASSWORD -signedjar Lazastore.aab "$out/unsigned.aab" "$KEY_ALIAS"
 "${signer[@]}" -verify Lazastore.aab
 java -jar "$BUNDLETOOL" validate --bundle=Lazastore.aab
fi
