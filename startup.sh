#!/bin/sh
set -eu
ATLAS_PROJECT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd "$ATLAS_PROJECT_DIR"
exec npm run dev -- "$@"
