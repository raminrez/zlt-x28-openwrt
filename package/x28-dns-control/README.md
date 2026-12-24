# X28 DNS Control

Native LuCI panel and production backend for the split-DNS design, developed in the [raminrez/zlt-x28-openwrt fork](https://github.com/raminrez/zlt-x28-openwrt).

## Behavior

- Discovers real DHCP leases and saves XODNS or Direct profiles as pending UCI policy. Personal and Work both use XODNS by default; only Direct devices bypass it. Apply creates only package-owned `x28_dns_*` DHCP reservations; it never changes LAN addressing or Wi-Fi.
- Personal and Work clients use policy-aware main dnsmasq with XODNS by default. Only Direct-profile source IPs redirect TCP/UDP port 53 to an independent resolver on port 5354, before the existing Force-LAN-DNS rule. The resolver binds loopback and the existing LAN address so redirected queries can reach it; a package-owned filter chain allows port 5354 only from those reserved source IPs and drops other LAN clients. The service uses a separate `x28-dns-control-policy` init script (START=18) to restore the persisted main policy before dnsmasq starts at boot; `x28-dns-control` (START=96) runs the watchdog and reconciles the policy after boot.
- Long operations (apply, geosite download/rollback, health refresh) run through the backend's `job` command in the background so rpcd's 30 s exec timeout cannot kill them mid-apply; the panel polls the unlocked `status` endpoint until `job.running` is 0 and reports `job.error`.
- Custom domains support XODNS, Direct and Blocked. Domain rules override the matching device profile. Personal-only rules never enter the direct resolver; Work-only rules never enter the main resolver.
- Personal and Work devices use XODNS as their default resolver through healthy local DoH listeners 5053/5054 and plain-DNS service addresses `85.208.255.71`/`85.208.255.182`. Unhealthy upstreams are omitted. Direct devices and explicit Direct/Blocked rules remain independent. When no XODNS path answers, XODNS devices fall back to `127.0.0.1:5353`, protected names return NXDOMAIN, and ordinary names use that fallback. Direct domains remain direct.
- The independent fallback chain remains local dnsproxy 5353 → TCP 1.1.1.1/8.8.8.8 with plain fallback. XODNS is the default for Personal and Work, not a dependency for Direct devices or the fallback itself.
- The Iranian database has its own managed store. Lite/full downloads accept only valid `domain:` entries, test generated dnsmasq syntax (even while geosite is disabled), retain one previous database, and activate only after Apply. Database rules are all-devices: they go to both main dnsmasq and the direct resolver, ahead of explicit domain rules so an explicit rule wins.
- `snapp-dns` remains a complementary Mac integration. The router does not claim to know Cisco, managed-scope or public-IP-registration state.

Client VPN, client DoH and hardcoded IP connections can bypass router DNS policy. Protection is domain-scoped, not a network-wide kill switch. On this unit DHCPv6 and RA are disabled on LAN, so clients use IPv4 DNS; a client that manually points at the router's IPv6 link-local DNS listener would bypass the per-device IPv4 redirect. Any DHCP edits pending in UCI outside `x28_dns_*` are committed by Apply because UCI commits are per package; the backend restores the previous `dhcp` and `x28-dns-control` files and staged deltas if the apply fails.

## Apply and rollback

Pending edits are in `/etc/config/x28-dns-control`. Applied state is `/etc/x28-dns-control/applied.json`. Apply validates candidate files with `dnsmasq --test`, saves DHCP/UCI state, writes generated files atomically, restarts only DNS services, and updates only the `x28_dns_profiles` NAT chain. A service failure restores the previous configuration and generated files, then rebuilds the package-owned NAT rules from the restored applied state (or clears the chain if this was the first apply). If that cleanup fails, the backend reports that manual firewall rollback is still required.

Before production deployment, back up at least `/etc/config/dhcp`, `/etc/config/firewall`, `/etc/config/https-dns-proxy`, `/etc/firewall.user`, and existing package files. Apply refuses while `https-dns-proxy.config.force_dns` is `1` (set it to `0`) or `dnsmasq_config_update` is neither unset nor `-`; this package owns profile redirection without duplicate DoH redirects. State under `/etc/x28-dns-control` is kept by `/lib/upgrade/keep.d/x28-dns-control`.

## Checks

```sh
# Uses temporary UCI, leases, probes and service stubs; no live DNS or router access.
X28_DNS_CONTROL_DNSMASQ=/opt/homebrew/opt/dnsmasq/sbin/dnsmasq tests/test_dns_control.sh
node tests/test_dns_control_luci.cjs
```

On OpenWrt, run `tests/test_dns_control.sh` with Lua 5.1 and the test modules available, or use the same isolated harness in a development container. The suite covers validation, policy separation, protected and ordinary outage behavior, reservation preservation, geosite update/rollback, and service-failure restoration.

The old mock backend and prototype scenario/dataset controls are intentionally removed.
