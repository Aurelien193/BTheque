#!/usr/bin/env bash
# Télécharge PocketBase si besoin puis lance la BDThèque sur http://127.0.0.1:8090
set -euo pipefail
cd "$(dirname "$0")"

PB_VERSION="0.40.6"

if [ ! -x ./pocketbase ]; then
  echo "Téléchargement de PocketBase $PB_VERSION…"
  curl -fsSL -o pocketbase.zip \
    "https://github.com/pocketbase/pocketbase/releases/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_amd64.zip"
  unzip -o -q pocketbase.zip
  rm -f pocketbase.zip LICENSE.md
  echo "OK."
fi

exec ./pocketbase serve
