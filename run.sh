#!/usr/bin/env bash
# Télécharge PocketBase si besoin puis lance la BDThèque sur http://127.0.0.1:8090
set -euo pipefail
cd "$(dirname "$0")"

PB_VERSION="0.40.6"

case "$(uname -s)" in
  Darwin) PB_OS="darwin" ;;
  Linux) PB_OS="linux" ;;
  *) echo "OS non supporté : $(uname -s)" >&2; exit 1 ;;
esac

case "$(uname -m)" in
  arm64|aarch64) PB_ARCH="arm64" ;;
  x86_64|amd64) PB_ARCH="amd64" ;;
  *) echo "Architecture non supportée : $(uname -m)" >&2; exit 1 ;;
esac

if [ ! -x ./pocketbase ]; then
  echo "Téléchargement de PocketBase $PB_VERSION ($PB_OS $PB_ARCH)…"
  curl -fsSL -o pocketbase.zip "https://github.com/pocketbase/pocketbase/releases/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_${PB_OS}_${PB_ARCH}.zip"
  unzip -o -q pocketbase.zip
  rm -f pocketbase.zip LICENSE.md
  echo "OK."
fi

exec ./pocketbase serve
