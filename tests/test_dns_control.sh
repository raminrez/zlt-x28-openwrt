#!/bin/sh
# Isolated backend checks: fake UCI/leases/probes/services; no live DNS or router access.
set -eu
ROOT=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
BACKEND="$ROOT/package/x28-dns-control/files/x28-dns-control"
T=$(mktemp -d "${TMPDIR:-/tmp}/x28-dns-control-test.XXXXXX")
trap 'rm -rf "$T"' EXIT INT TERM
SANDBOX="$T/sandbox"
mkdir -p "$SANDBOX/etc/config" "$SANDBOX/tmp/dnsmasq.d" "$SANDBOX/bin" "$SANDBOX/usr/libexec" "$SANDBOX/etc/init.d"
cp "$ROOT/package/x28-dns-control/root/etc/config/x28-dns-control" "$SANDBOX/etc/config/"
cat > "$SANDBOX/etc/config/https-dns-proxy" <<'EOF'
config main 'config'
	option force_dns '0'
	option dnsmasq_config_update '-'
EOF
cat > "$SANDBOX/etc/config/network" <<'EOF'
config interface 'lan'
	option ipaddr '192.168.70.1'
EOF
cat > "$SANDBOX/etc/config/dhcp" <<'EOF'
config dnsmasq
	option domainneeded '1'
config host 'unrelated'
	option mac 'aa:bb:cc:dd:ee:ff'
	option ip '192.168.70.99'
EOF
cat > "$SANDBOX/tmp/dhcp.leases" <<'EOF'
2000000000 02:00:00:00:00:01 192.168.70.101 Personal-Mac *
2000000000 02:00:00:00:00:02 192.168.70.102 Work-Laptop *
2000000000 02:00:00:00:00:03 192.168.70.103 TV *
EOF
export X28_DNS_CONTROL_ROOT="$SANDBOX"
export X28_DNS_CONTROL_UCI="$SANDBOX/etc/config"
export PATH="$SANDBOX/bin:$PATH"
export LUA_PATH="$ROOT/tests/dns_control_lua/?.lua;$ROOT/tests/dns_control_lua/?/init.lua;;"
export X28_DNS_CONTROL_DNSMASQ="${X28_DNS_CONTROL_DNSMASQ:-/usr/sbin/dnsmasq}"
export LUA="${LUA:-lua}"
for command in dig curl sha256sum uci; do
	cat > "$SANDBOX/bin/$command" <<EOF
#!/bin/sh
exec "$SANDBOX/bin/test-command-$command" "\$@"
EOF
	chmod +x "$SANDBOX/bin/$command"
done
for service in dnsmasq x28-dns-control-direct; do
	path="$SANDBOX/etc/init.d/$service"
	cat > "$path" <<'EOF'
#!/bin/sh
echo "$0 $*" >> "$X28_DNS_CONTROL_ROOT/service.log"
if [ -n "${X28_DNS_CONTROL_TEST_FAIL_ONCE:-}" ] && [ ! -f "$X28_DNS_CONTROL_ROOT/failure-used" ]; then
	: > "$X28_DNS_CONTROL_ROOT/failure-used"
	exit 1
fi
if [ "${X28_DNS_CONTROL_TEST_FAIL_SERVICE:-}" = "$(basename "$0")" ]; then exit 1; fi
exit "${X28_DNS_CONTROL_TEST_FAIL:-0}"
EOF
	chmod +x "$path"
done
cat > "$SANDBOX/usr/libexec/x28-dns-control-firewall" <<'EOF'
#!/bin/sh
echo "$0 $*" >> "$X28_DNS_CONTROL_ROOT/service.log"
if [ -n "${X28_DNS_CONTROL_TEST_FAIL_ONCE:-}" ] && [ ! -f "$X28_DNS_CONTROL_ROOT/failure-used" ]; then
	: > "$X28_DNS_CONTROL_ROOT/failure-used"
	exit 1
fi
if [ "${X28_DNS_CONTROL_TEST_FAIL_SERVICE:-}" = "$(basename "$0")" ]; then exit 1; fi
exit "${X28_DNS_CONTROL_TEST_FAIL:-0}"
EOF
chmod +x "$SANDBOX/usr/libexec/x28-dns-control-firewall"
cat > "$SANDBOX/bin/test-command-dig" <<'EOF'
#!/bin/sh
port=
domain=
server=127.0.0.1
while [ "$#" -gt 0 ]; do
	case "$1" in -p) port=$2; shift 2;; +*) shift;; @85.208.255.71) server=85.208.255.71; shift;; @85.208.255.182) server=85.208.255.182; shift;; @*) shift;; A) shift;; *) domain=$1; shift;; esac
done
if [ -f "$X28_DNS_CONTROL_ROOT/xodns-down" ] && { [ "$port" = 5053 ] || [ "$port" = 5054 ] || [ "$server" != 127.0.0.1 ]; }; then exit 0; fi
if [ -f "$X28_DNS_CONTROL_ROOT/xodns-partial" ] && { [ "$port" = 5053 ] || [ "$server" != 127.0.0.1 ]; }; then exit 0; fi
echo "edge.example.test."
case "$domain" in apple.com) echo 17.253.144.10;; linkedin.com) echo 85.208.255.182;; *) echo 192.0.2.10;; esac
EOF
cat > "$SANDBOX/bin/test-command-curl" <<'EOF'
#!/bin/sh
out=
while [ "$#" -gt 0 ]; do
	case "$1" in --output) out=$2; shift 2;; *) shift;; esac
done
if [ -f "$X28_DNS_CONTROL_ROOT/geosite-invalid" ]; then echo 'domain:not a domain' > "$out"; exit 0; fi
n=1
while [ "$n" -le 1200 ]; do echo "domain:site$n.example"; n=$((n+1)); done > "$out"
echo 'domain:digikala.com' >> "$out"
echo 'domain:ir' >> "$out"
echo 'domain:xn--mgba3a4f16a' >> "$out"
EOF
cat > "$SANDBOX/bin/test-command-sha256sum" <<'EOF'
#!/bin/sh
if [ -x /sbin/sha256sum ]; then /sbin/sha256sum "$@"; else /usr/bin/shasum -a 256 "$@"; fi
EOF
cat > "$SANDBOX/bin/test-command-uci" <<'EOF'
#!/bin/sh
# Only "changes" is used by the backend. The real UCI CLI handles production dirty state.
case " $* " in
	*" changes "*) echo "x28-dns-control.settings.protection='1'"; exit 0;;
esac
exit 0
EOF
chmod +x "$SANDBOX/bin/test-command-"*

call() {
	"${LUA:-lua}" "$BACKEND" "$@" > "$T/result.json"
	python3 - "$T/result.json" <<'PY'
import json,sys
with open(sys.argv[1]) as f: json.load(f)
PY
}
field() {
	python3 - "$T/result.json" "$1" <<'PY'
import json,sys
with open(sys.argv[1]) as f: data=json.load(f)
value=data
for part in sys.argv[2].split('.'):
	value=value[int(part)] if isinstance(value,list) else value[part]
print(value)
PY
}
expect() {
	[ "$1" = "$2" ] || { echo "FAIL: $3 (got $1, want $2)" >&2; exit 1; }
}
fails() {
	if "${LUA:-lua}" "$BACKEND" "$@" > "$T/error.json" 2>&1; then echo "FAIL: unexpectedly passed: $*" >&2; exit 1; fi
	python3 - "$T/error.json" <<'PY'
import json,sys
with open(sys.argv[1]) as f: assert json.load(f).get('error')
PY
}
call status refresh
expect "$(field production)" 1 'production state'
expect "$(field healthy)" 1 'XODNS probe'
expect "$(field devices.0.name)" Personal-Mac 'actual lease discovery'
expect "$(field devices.0.reserved)" 0 'lease starts unreserved'
fails reserve missing Personal
call reserve lease-020000000001 Personal
expect "$(field devices.0.reserved)" 1 'reservation saved'
call profile lease-020000000001 Work
expect "$(field devices.0.profile)" Work 'profile saved'
fails profile lease-020000000001 Invalid
call reserve lease-020000000003 Direct
call domain-set '' Example.COM XODNS 'All devices' 1
expect "$(field domains.1.name)" example.com 'domain normalized'
expect "$(field dirty)" 1 'pending changes reported dirty'
call domain-set example.com example.com Direct 'All devices' 1
expect "$(field domains.1.protect)" 0 'Direct clears protection'
fails domain-set '' 'not a domain' XODNS 'All devices' 0
fails domain-set '' linkedin.com XODNS 'All devices' 0
call domain-set '' ordinary.example XODNS 'Personal profile' 0
call domain-set '' work-only.example Direct 'Work profile' 0
call domain-set '' blocked.example Blocked 'All devices' 0
call apply
MAIN="$SANDBOX/tmp/dnsmasq.d/x28-dns-control.conf"
DIRECT="$SANDBOX/etc/x28-dns-control/direct-policy.conf"
CANDIDATE="$SANDBOX/etc/x28-dns-control/candidate/direct.conf"
grep -q 'server=/example.com/127.0.0.1#5353' "$MAIN"
grep -q 'server=127.0.0.1#5053 # XODNS Personal default' "$MAIN"
grep -q 'server=127.0.0.1#5054 # XODNS Personal default' "$MAIN"
grep -q 'server=85.208.255.71 # XODNS Personal default' "$MAIN"
grep -q 'server=85.208.255.182 # XODNS Personal default' "$MAIN"
: > "$SANDBOX/xodns-partial"
call refresh
grep -q 'server=127.0.0.1#5054 # XODNS Personal default' "$MAIN"
! grep -q 'server=127.0.0.1#5053 # XODNS Personal default' "$MAIN"
! grep -q 'server=85.208.255.71 # XODNS Personal default' "$MAIN"
! grep -q 'server=85.208.255.182 # XODNS Personal default' "$MAIN"
rm "$SANDBOX/xodns-partial"
call refresh
grep -q 'server=127.0.0.1#5053 # XODNS Personal default' "$MAIN"
grep -q 'server=127.0.0.1#5054 # XODNS Personal default' "$MAIN"
grep -q 'server=85.208.255.71 # XODNS Personal default' "$MAIN"
grep -q 'server=85.208.255.182 # XODNS Personal default' "$MAIN"
grep -q 'address=/blocked.example/' "$MAIN"
grep -q 'server=/work-only.example/127.0.0.1#5353' "$DIRECT"
! grep -q 'ordinary.example' "$DIRECT"
! grep -q 'work-only.example' "$MAIN"
! find "$SANDBOX/tmp/dnsmasq.d" -type f | grep -v '/x28-dns-control.conf$' | grep -q .
! grep -q 'candidate' "$SANDBOX/etc/x28-dns-control/direct-dnsmasq.conf"
grep -q 'listen-address=127.0.0.1,192.168.70.1' "$SANDBOX/etc/x28-dns-control/direct-dnsmasq.conf"
grep -q '192.168.70.101' "$SANDBOX/etc/config/dhcp"
grep -q '192.168.70.103' "$SANDBOX/etc/config/dhcp"
grep -q "config host 'unrelated'" "$SANDBOX/etc/config/dhcp"
"${LUA:-lua}" "$BACKEND" firewall-rules > "$T/firewall.txt"
expect "$(cat "$T/firewall.txt")" '192.168.70.103' 'only Direct source identities redirect'
: > "$SANDBOX/xodns-down"
call refresh
grep -q 'address=/linkedin.com/' "$MAIN"
grep -q 'server=/ordinary.example/127.0.0.1#5353' "$MAIN"
grep -q 'server=/digikala.com/127.0.0.1#5353' "$MAIN"
"${LUA:-lua}" "$BACKEND" selftest
rm "$SANDBOX/xodns-down"
call geosite-set 1 lite
call domain-set '' site1.example Blocked 'All devices' 0
call geosite-update lite
expect "$(field geosite.count)" 1203 'validated geosite count'
grep -Fq 'address=/site1.example/' "$SANDBOX/etc/x28-dns-control/candidate/main.conf"
! grep -Fq 'server=/site1.example/127.0.0.1#5353 # Iranian database' "$SANDBOX/etc/x28-dns-control/candidate/main.conf"
expect "$(field geosite.pending)" 1 'downloaded database waits for apply'
grep -Fq 'server=/site2.example/127.0.0.1#5353 # Iranian database' "$CANDIDATE"
grep -Fq 'server=/ir/127.0.0.1#5353 # Iranian database' "$CANDIDATE"
grep -Fq 'server=/site2.example/127.0.0.1#5353 # Iranian database' "$SANDBOX/etc/x28-dns-control/candidate/main.conf"
! test -e "$SANDBOX/etc/x28-dns-control/geosite/current.txt"
call apply
grep -Fq 'server=/site2.example/127.0.0.1#5353 # Iranian database' "$DIRECT"
grep -Fq 'server=/site2.example/127.0.0.1#5353 # Iranian database' "$MAIN"
grep -Fq 'server=/site2.example/127.0.0.1#5353 # Iranian database' "$SANDBOX/etc/x28-dns-control/main-policy.conf"
# A disabled geosite update is still validated with the candidate database.
rm -f "$SANDBOX/etc/x28-dns-control/geosite/current.txt"
call geosite-set 0 lite
call geosite-update lite
grep -Fq 'server=/site2.example/127.0.0.1#5353 # Iranian database' "$CANDIDATE"
call geosite-set 1 lite
call apply
grep -Fq 'server=/site2.example/127.0.0.1#5353 # Iranian database' "$DIRECT"
cp "$SANDBOX/etc/x28-dns-control/geosite/current.txt" "$T/geosite-good"
call geosite-update full
call apply
expect "$(field geosite.count)" 1203 'second database applied'
expect "$(field geosite.previous_count)" 1203 'previous database retained'
: > "$SANDBOX/geosite-invalid"
fails geosite-update full
cmp "$T/geosite-good" "$SANDBOX/etc/x28-dns-control/geosite/previous.txt"
! test -e "$SANDBOX/etc/x28-dns-control/geosite/pending.txt"
rm "$SANDBOX/geosite-invalid"
call geosite-rollback
expect "$(field geosite.pending)" 1 'rollback waits for apply'
call apply
cmp "$T/geosite-good" "$SANDBOX/etc/x28-dns-control/geosite/current.txt"
expect "$(field geosite.count)" 1203 'last-known-good rollback'
cp "$SANDBOX/etc/config/dhcp" "$T/dhcp-before-failure"
cp "$MAIN" "$T/main-before-failure"
X28_DNS_CONTROL_TEST_FAIL_ONCE=1
export X28_DNS_CONTROL_TEST_FAIL_ONCE
fails apply
unset X28_DNS_CONTROL_TEST_FAIL_ONCE
cmp "$T/dhcp-before-failure" "$SANDBOX/etc/config/dhcp"
cmp "$T/main-before-failure" "$MAIN"
! grep -q 'x28-dns-control-firewall clear' "$SANDBOX/service.log"
python3 - "$T/error.json" <<'PY'
import json,sys
assert 'restored' in json.load(open(sys.argv[1]))['error']
PY
X28_DNS_CONTROL_TEST_FAIL_ONCE=1
X28_DNS_CONTROL_TEST_FAIL_SERVICE=dnsmasq
export X28_DNS_CONTROL_TEST_FAIL_ONCE X28_DNS_CONTROL_TEST_FAIL_SERVICE
fails apply
unset X28_DNS_CONTROL_TEST_FAIL_ONCE X28_DNS_CONTROL_TEST_FAIL_SERVICE
python3 - "$T/error.json" <<'PY'
import json,sys
assert 'rollback is incomplete' in json.load(open(sys.argv[1]))['error']
PY
rm -f "$SANDBOX/failure-used"
X28_DNS_CONTROL_TEST_FAIL_ONCE=1
export X28_DNS_CONTROL_TEST_FAIL_ONCE
: > "$SANDBOX/xodns-down"
fails refresh
unset X28_DNS_CONTROL_TEST_FAIL_ONCE
rm "$SANDBOX/xodns-down"
cmp "$T/main-before-failure" "$MAIN"
! find "$SANDBOX/tmp/dnsmasq.d" -type f | grep -v '/x28-dns-control.conf$' | grep -q .
python3 - "$T/error.json" <<'PY'
import json,sys
assert 'previous DNS policy was restored' in json.load(open(sys.argv[1]))['error']
PY
# First-apply rollback has no previous state, so it clears the package NAT chain.
rm -f "$SANDBOX/failure-used" "$SANDBOX/etc/x28-dns-control/applied.json" "$SANDBOX/etc/x28-dns-control/direct-dnsmasq.conf"
X28_DNS_CONTROL_TEST_FAIL_ONCE=1
export X28_DNS_CONTROL_TEST_FAIL_ONCE
fails apply
unset X28_DNS_CONTROL_TEST_FAIL_ONCE
grep -q 'x28-dns-control-firewall clear' "$SANDBOX/service.log"
python3 - "$T/error.json" <<'PY'
import json,sys
assert 'restored' in json.load(open(sys.argv[1]))['error']
PY
# The background job entry point reports completion and error through status.
"${LUA:-lua}" "$BACKEND" job apply > "$T/result.json"
python3 - "$T/result.json" <<'PY'
import json,sys
assert 'job' in json.load(open(sys.argv[1]))
PY
for _ in 1 2 3 4 5; do
	call status
	[ "$(field job.ok 2>/dev/null || true)" = 1 ] && break
	sleep 1
done
expect "$(field job.ok)" 1 'background apply job succeeded'
"${LUA:-lua}" "$BACKEND" job unknown-command > "$T/result.json" 2>/dev/null || true
fails unknown-command
# Firewall helper owns only its two chains and drops non-reserved access to 5354.
cat > "$T/fake-iptables" <<'EOF'
#!/bin/sh
echo "$*" >> "$X28_DNS_CONTROL_ROOT/iptables.log"
case " $* " in
	*" -C "*) exit 1;;
esac
exit 0
EOF
cat > "$T/fake-backend" <<'EOF'
#!/bin/sh
printf '192.168.70.101\n192.168.70.103\n'
EOF
chmod +x "$T/fake-iptables" "$T/fake-backend"
: > "$SANDBOX/etc/x28-dns-control/applied.json"
X28_DNS_CONTROL_ROOT="$SANDBOX" X28_DNS_CONTROL_IPTABLES="$T/fake-iptables" X28_DNS_CONTROL_BACKEND="$T/fake-backend" \
	"$ROOT/package/x28-dns-control/root/usr/libexec/x28-dns-control-firewall"
grep -q -- '-t nat -A x28_dns_profiles -s 192.168.70.101 -p udp --dport 53 -j REDIRECT --to-ports 5354' "$SANDBOX/iptables.log"
grep -q -- '-t filter -A x28_dns_direct -s 192.168.70.103 -j ACCEPT' "$SANDBOX/iptables.log"
grep -q -- '-t filter -A x28_dns_direct -j DROP' "$SANDBOX/iptables.log"
: > "$SANDBOX/iptables.log"
X28_DNS_CONTROL_ROOT="$SANDBOX" X28_DNS_CONTROL_IPTABLES="$T/fake-iptables" X28_DNS_CONTROL_BACKEND="$T/fake-backend" \
	"$ROOT/package/x28-dns-control/root/usr/libexec/x28-dns-control-firewall" clear
grep -q -- '-t filter -X x28_dns_direct' "$SANDBOX/iptables.log"
grep -q -- '-t nat -X x28_dns_profiles' "$SANDBOX/iptables.log"
python3 -m json.tool "$ROOT/package/x28-dns-control/root/usr/share/luci/menu.d/x28-dns-control.json" >/dev/null
python3 -m json.tool "$ROOT/package/x28-dns-control/root/usr/share/rpcd/acl.d/x28-dns-control.json" >/dev/null
node --check "$ROOT/package/x28-dns-control/htdocs/luci-static/resources/view/x28-dns-control/panel-v2.js"
echo 'x28-dns-control backend: ok'
