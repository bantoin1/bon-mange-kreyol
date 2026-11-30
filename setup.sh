#!/usr/bin/env bash
# ==================================================================
#  Bon Manje Kreyol - setup and launch for macOS (also works on Linux)
#
#  Open Terminal in this folder and run:   bash setup.sh
#  It installs Node.js if needed (with Homebrew), then runs
#  scripts/setup.mjs, which installs the libraries, prepares the MySQL
#  database and opens the app in your browser. Extra options are
#  passed along, for example:   bash setup.sh --skip-db --port 4000
# ==================================================================
set -eo pipefail
cd "$(dirname "$0")"

# Homebrew's folders are not always on the PATH of a new shell.
for dir in /opt/homebrew/bin /usr/local/bin; do
  if [ -d "$dir" ]; then PATH="$dir:$PATH"; fi
done

node_ok() {
  command -v node >/dev/null 2>&1 &&
    node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>20||(a===20&&b>=9)?0:1)"
}

if ! node_ok; then
  echo
  echo "Node.js 20.9 or newer is required but was not found."
  if ! command -v brew >/dev/null 2>&1; then
    echo "Please install Node.js LTS from https://nodejs.org (or Homebrew from https://brew.sh)"
    echo "and run this script again."
    exit 1
  fi

  read -r -p "Install Node.js now using Homebrew? [Y/n] " answer
  if [[ "$answer" =~ ^[Nn] ]]; then
    echo "Please install Node.js LTS from https://nodejs.org and run this script again."
    exit 1
  fi
  if brew list node >/dev/null 2>&1; then brew upgrade node; else brew install node; fi
  hash -r

  if ! node_ok; then
    echo "Node.js was installed, but this Terminal cannot find it yet."
    echo "Open a new Terminal window and run: bash setup.sh"
    exit 1
  fi
fi

exec node scripts/setup.mjs "$@"
