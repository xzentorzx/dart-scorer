#!/usr/bin/env bash
set -euo pipefail

"$(dirname "$0")/up.sh"

pnpm db:migrate
pnpm db:seed
