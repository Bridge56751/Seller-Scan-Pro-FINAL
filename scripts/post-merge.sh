#!/usr/bin/env bash
set -euo pipefail
pnpm install --frozen-lockfile
# Development schema only. Production schema changes belong to the platform publish flow.
pnpm run db:push -- --force
