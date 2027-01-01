#!/usr/bin/env bash
# Build-only tool. Keep the compilers, the secondary encoder and scratch files
# outside the directory that will be published by Pages.
set -euo pipefail
out=$(cd "$1" && pwd)
shift
cd "$(dirname "$0")"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

if [[ ${GITHUB_ACTIONS:-} == true ]]; then
  fetch() {
    curl --fail --silent --show-error --location --retry 3 --max-time 180 "$1" -o "$work/$2"
    echo "$3  $work/$2" | sha256sum --check --status
  }
  fetch 'https://github.com/anomalyco/blood/releases/download/v0.0.30/blood-0.0.30-linux-x86_64.tar.gz' \
    blood.tar.gz 634709a5df3dcea0b6922ad6d48c426cfe92987f1457c4a13e678ab4915cf1ab
  fetch 'https://storage.googleapis.com/downloads.webmproject.org/releases/webp/libwebp-1.5.0-linux-x86-64.tar.gz' \
    webp.tar.gz f4bf49f85991f50e86a5404d16f15b72a053bb66768ed5cc0f6d042277cc2bb8
  tar -xzf "$work/blood.tar.gz" -C "$work"
  tar -xzf "$work/webp.tar.gz" -C "$work" --strip-components=2 libwebp-1.5.0-linux-x86-64/bin/cwebp
  export PATH="$work:$PATH"
fi

blood pkg fetch
blood test --frozen
blood build --frozen --release -o "$work/pack"
export work out
printf '%s\0' "$@" | xargs -0 -n 2 -P 3 bash -c '
  "$work/pack" "$out/$1" "$out/$2" "$work/$1.candidate" && chmod 644 "$out/$2"
' _
