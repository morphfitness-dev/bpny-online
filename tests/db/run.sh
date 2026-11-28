#!/usr/bin/env bash
# Runs the database tests on a throw-away local PostgreSQL (16 or newer).
# Usage: tests/db/run.sh        (needs initdb/pg_ctl/psql; PG_BIN can point at their folder)
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; root="$here/../.."
PG_BIN="${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
export PATH="$PG_BIN:$PATH"
work="$(mktemp -d)"; port="${PG_TEST_PORT:-54329}"
as_pg=(); if [ "$(id -u)" = 0 ]; then chown postgres "$work"; as_pg=(runuser -u postgres --); fi
cleanup(){ "${as_pg[@]}" pg_ctl -D "$work/data" -m immediate stop >/dev/null 2>&1 || true; case "$work" in /tmp/*) rm -rf -- "$work";; esac; }
trap cleanup EXIT
"${as_pg[@]}" initdb -D "$work/data" -U postgres -A trust >/dev/null
"${as_pg[@]}" pg_ctl -D "$work/data" -o "-p $port -k $work -c listen_addresses=''" -l "$work/log" -w start >/dev/null
psql_(){ PGOPTIONS="-c client_min_messages=warning" psql -h "$work" -p "$port" -U postgres -d postgres -v ON_ERROR_STOP=1 -q "$@"; }
psql_ -f "$here/supabase-stub.sql" >/dev/null
for m in "$root"/supabase/migrations/*.sql; do echo "migration: $(basename "$m")"; psql_ -f "$m" >/dev/null; done
# every migration must be safe to run a second time (they are pasted into the SQL editor by hand)
for m in "$root"/supabase/migrations/*.sql; do psql_ -f "$m" >/dev/null; done
psql_ -f "$here/security.test.sql"
# re-running any single file on its own (as the admin page used to advise) must not lock the admin out
for m in "$root"/supabase/migrations/*.sql; do
  psql_ -f "$m" >/dev/null
  psql_ -f "$here/rerun.check.sql" || { echo "FAIL: the admin lost access after re-running $(basename "$m") on its own"; exit 1; }
done
echo "re-running each migration on its own is safe"
