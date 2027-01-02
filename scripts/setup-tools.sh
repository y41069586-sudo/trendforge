#!/bin/bash
# Installiert alles, was Engine und Website zum Prüfen brauchen. Einmal ausführen: bash scripts/setup-tools.sh
# Dieselben Schritte stehen als Setup-Skript in der Cloud-Umgebung.
set -u
cd "$(dirname "$0")/.."
root=$PWD
gh=https://github.com
bin=/usr/local/bin
dir=/opt/roblox
[ -w "$bin" ] && [ -w /opt ] || { bin=~/.local/bin; dir=~/roblox; }
mkdir -p "$bin" "$dir/zip"
failed=0
get() { curl -fsSL --retry 3 -o "$2" "$1" || { echo "FEHLT: $1"; failed=1; }; }

tool() { # Name, Version, Adresse
  if "$1" --version 2>/dev/null | grep -qF "$2"; then echo "da:    $1 $2"; return; fi
  get "$gh/$3" "$dir/zip/$1.zip"
  if unzip -oq "$dir/zip/$1.zip" -d "$bin" && chmod +x "$bin/$1"; then echo "neu:   $1 $2"; else failed=1; fi
}
PATH="$bin:$PATH"
tool rojo 7.7.1 rojo-rbx/rojo/releases/download/v7.7.1/rojo-7.7.1-linux-x86_64.zip
tool selene 0.33.0 Kampfkarren/selene/releases/download/0.33.0/selene-0.33.0-linux.zip
tool lune 0.11.2 lune-org/lune/releases/download/v0.11.2/lune-0.11.2-linux-x86_64.zip
tool luau-lsp 1.71.0 JohnnyMorganz/luau-lsp/releases/download/1.71.0/luau-lsp-linux-x86_64.zip
[ -s "$dir/globalTypes.d.luau" ] ||
  get https://raw.githubusercontent.com/JohnnyMorganz/luau-lsp/main/scripts/globalTypes.d.luau "$dir/globalTypes.d.luau"
# Die offizielle Roblox-Doku (Text CC BY 4.0, Beispiele MIT) zum Nachschlagen für die KI. Neu holen: Datei löschen.
[ -s "$dir/manual.txt" ] || get https://create.roblox.com/docs/llms-full.txt "$dir/manual.txt"
# Tabelle für die Suche nach Bedeutung (Model2Vec potion-base-8M, MIT), läuft ohne Netz und ohne Kosten.
mkdir -p "$dir/meaning"
for file in model.safetensors tokenizer.json; do
  [ -s "$dir/meaning/$file" ] ||
    get "https://huggingface.co/minishlab/potion-base-8M/resolve/bf8b056651a2c21b8d2565580b8569da283cab23/$file" "$dir/meaning/$file"
done

for part in "$root" "$root/engine"; do
  [ -d "$part/node_modules" ] || (cd "$part" && npm ci --no-audit --no-fund --loglevel=error) || failed=1
done

[ "$failed" = 0 ] && echo "Fertig. Prüfen mit: npm run check:all" || echo "Unvollständig, siehe oben."
echo "Für einzelne Engine-Befehle: export PATH=$bin:\$PATH RISEBRICK_TYPES=$dir/globalTypes.d.luau"
exit "$failed"
