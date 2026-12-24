#!/bin/sh
# Watcher state machine with fake health and refresh commands; no router access.
set -eu
ROOT=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
T=$(mktemp -d "${TMPDIR:-/tmp}/x28-dns-watch-test.XXXXXX")
trap 'rm -rf "$T"' EXIT INT TERM
cat > "$T/lua" <<'STUB'
#!/bin/sh
if [ -f "$X28_DNS_CONTROL_ROOT/outage" ]; then echo outage; else echo healthy; fi
STUB
cat > "$T/refresh" <<'STUB'
#!/bin/sh
echo refresh >> "$X28_DNS_CONTROL_ROOT/log"
[ ! -f "$X28_DNS_CONTROL_ROOT/fail" ] || { /bin/rm "$X28_DNS_CONTROL_ROOT/fail"; exit 1; }
exit 0
STUB
chmod +x "$T/lua" "$T/refresh"
export X28_DNS_CONTROL_ROOT="$T"
export X28_DNS_CONTROL_HEALTH="$T/health.json"
export X28_DNS_CONTROL_REFRESH="$T/refresh"
export X28_DNS_CONTROL_LUA="$T/lua"
export X28_DNS_CONTROL_WATCH_INTERVAL=1
count() { if [ -f "$T/log" ]; then grep -c refresh "$T/log"; else printf '0\n'; fi; }
"$ROOT/package/x28-dns-control/root/usr/sbin/x28-dns-control-watch" &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; rm -rf "$T"' EXIT INT TERM
# Initial healthy reconcile, then a confirmed outage reconcile.
for _ in 1 2 3 4 5 6 7 8 9 10; do
	[ "$(count)" -ge 1 ] && break
	sleep 1
done
: > "$T/outage"
for _ in 1 2 3 4 5 6 7 8 9 10; do
	[ "$(count)" -ge 2 ] && break
	sleep 1
done
[ "$(count)" = 2 ] || { echo "FAIL: startup and outage reconciliation" >&2; cat "$T/log"; exit 1; }
# A failed transition is retried on the next pass, not skipped or reset.
: > "$T/fail"
: > "$T/log"
rm "$T/outage"
for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
	[ "$(count)" -ge 2 ] && break
	sleep 1
done
[ "$(count)" -ge 2 ] || { echo "FAIL: failed recovery transition was not retried" >&2; cat "$T/log"; exit 1; }
echo 'x28-dns-control watch: ok'
