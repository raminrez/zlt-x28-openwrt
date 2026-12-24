# X28 DNS Control

Production design and verification record for `x28-dns-control`, developed in
[raminrez/zlt-x28-openwrt](https://github.com/raminrez/zlt-x28-openwrt).
Tracking: [issue #1](https://github.com/raminrez/zlt-x28-openwrt/issues/1).

## Final profile model

Personal and Work devices use **XODNS by default**. Only Direct-profile devices use a separate
resolver. Work-specific behavior is expressed with Direct domain exceptions from `snapp-dns`, not
with a separate Work resolver.

| Policy | Behavior |
|---|---|
| XODNS device | Healthy plain-DNS XODNS upstreams, then local DoH listeners |
| Direct device | Reserved source IP redirected to independent resolver on LAN port 5354 |
| XODNS domain | Uses XODNS when any XODNS path is healthy |
| Protected XODNS domain | Returns NXDOMAIN only when every XODNS path is unavailable |
| Direct domain | Always uses independent `127.0.0.1:5353` |
| Blocked domain | Always returns NXDOMAIN |

Client-owned VPN, DoH, or hardcoded IP connections can bypass router DNS. Protection is not a
network-wide kill switch.

## XODNS paths and precedence

The default XODNS order follows the vendor's router setup:

1. `85.208.255.182`
2. `85.208.255.71`
3. `127.0.0.1:5053`
4. `127.0.0.1:5054`

Unhealthy paths are omitted. During a complete XODNS outage, the ordinary chain is restored:
main dnsmasq → local dnsproxy `127.0.0.1:5353` → TCP `1.1.1.1` / `8.8.8.8` with plain fallback.
Protected domains remain NXDOMAIN instead of using that fallback.

Explicit Direct and Blocked rules take precedence over the device default and over imported
Iranian database entries. A dnsmasq `/domain/` rule also covers subdomains.

## Protected and direct scopes

- **All devices + XODNS + Protected:** LinkedIn and the agreed AI provider/platform list. Work and
  Personal therefore fail closed only during a complete XODNS outage.
- **All devices + Direct:** Stripe, Link, PayPal and their listed support domains, so payment
  traffic is not turned into NXDOMAIN during an XODNS outage.
- **Work + Direct:** `snapp.site`, `snapp.tech`, `snappcloud.io` and the internal Snapp services
  reported by `snapp-dns status`.
- **Iranian database:** separately managed lite/full source with validated updates and one
  last-known-good rollback. Imported entries never appear as thousands of custom-rule rows.

## Apply and recovery

Pending edits live in `/etc/config/x28-dns-control`; applied state and generated policy live under
`/etc/x28-dns-control`. Only the main policy is placed in `/tmp/dnsmasq.d`; direct policy and
candidates stay outside that directory so main dnsmasq cannot load the wrong profile.

Apply validates candidates with `dnsmasq --test`, saves UCI/DHCP state, writes generated files,
restarts only DNS services, and verifies real main/direct DNS answers. Failure restores UCI files,
staged deltas, generated policy, geosite state and package-owned firewall rules. Incomplete rollback
is reported rather than claimed as success.

The fw3 include recreates only package-owned NAT/filter chains on reload. A debounced watcher
refreshes policy after health changes without overlapping applies. Long operations run through the
background `job` endpoint to avoid rpcd's 30-second exec timeout.

Persistent policy is restored before dnsmasq starts by `x28-dns-control-policy` (START=18).
`x28-dns-control-direct` starts the direct resolver (START=95), and `x28-dns-control` runs the
watcher (START=96). `/lib/upgrade/keep.d/x28-dns-control` preserves `/etc/x28-dns-control`.

## Production backups

Recent non-empty router backups include:

- `/root/x28-dns-control-pre-20261224-140519.tgz`
- `/root/x28-dns-control-pre-xodns-plain-20261224-165208.tgz`
- `/root/x28-dns-control-pre-personal-default-20261224-174728.tgz`
- `/root/x28-dns-control-pre-protected-providers-20261224-183828.tgz`
- `/root/x28-dns-control-pre-work-ai-payments-20261224-184414.tgz`
- `/root/x28-dns-control-pre-work-xodns-default-20261224-185232.tgz`

The first backup also has a local copy at `~/x28-dns-control-pre-20261224-140519.tgz`.

## Verification completed

- Backend, watcher and native LuCI tests pass.
- kmod-stub feed: 23 tests pass; feed release: 6 tests pass.
- `release_check.py x28` produces `x28-dns-control_0.2.0-1_all.ipk`; release assembly asserts it.
- XODNS plain-DNS and DoH health checks work; DoH stop/start recovers.
- LinkedIn resolves through XODNS; Apple, Digikala, Aparat and Snapp scopes resolve through their
  intended direct paths.
- Per-device Direct redirection and removal verified with NAT/filter counters.
- fw3 reload preserves package-owned chains; Force-LAN-DNS remains.
- Geosite lite/full update and last-known-good rollback verified.
- Boot restore path tested without rebooting by removing and regenerating the temporary policy.
- Current Work MacBook has no forced direct-resolver redirect; it uses XODNS by default while
  Snapp scopes remain direct.

## Not verified / remaining work

- Full reboot and boot-time recovery.
- Logged-in browser click-through of the LuCI panel.
- `sysupgrade` preservation through `keep.d`.
- Complete plain-DNS + DoH outage induction with a separate rollback path.
- Crash-atomic recovery across the two UCI commits and faithful global `/tmp/.uci` integration tests.
- External XODNS recovery after a genuine provider outage.

Source history is in the fork. Original-repository issues #682 and #683 were closed at the owner's
request; all further issue and PR work belongs in `raminrez/zlt-x28-openwrt`.
