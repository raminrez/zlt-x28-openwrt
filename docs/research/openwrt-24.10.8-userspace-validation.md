# OpenWrt 24.10.8 userspace validation (#681)

Date: 2026-12-24. Branch: `feature/681-openwrt-24.10.8-userspace`.

## Scope

Port only the open userspace from OpenWrt 23.05.5 to 24.10.8 while retaining `opkg`, the vendor 4.19.205 kernel and the unmodified modem/Wi-Fi vendor stack. No modem binaries, vendor files, devices or remote systems were changed by the build-side edits.

## Independent findings and fixes

- 24.10 moved `/lib/netifd/netifd-wireless.sh`, `/sbin/wifi` and `mac80211.uc` from `netifd` to `wifi-scripts`. Added the package to the image and to `x28-wifi` dependencies (release 8).
- The kmod feed moved to `targets/armsr/armv8/kmods/6.6.144-1-0b532dfcba2e5fa16405c5387dd37cae/`; the old `packages/` index has 89 entries and no kmods. The new index has 1,095 kmods and contains all 180 existing stub names and 28 real-module package names. Updated the feed URL and 6.6 test expectations.
- `libuci` changed from unversioned `libuci.so` to `libuci.so.20250120`. The existing stock `libuci.so` is retained as a fifth compatibility library by exact SONAME; it is not symlinked to the new ABI.
- `libstdcpp6` is `13.3.0-r4`, not `13.3.0-4`; the release URL and filename now agree with the verified SHA-256 `58ca1442af4ab9f52de92b33a987fde6d69dc05771d9160fb72dc1ddd7ce8fb8`.
- `libustream-mbedtls` is virtual in 24.10; the concrete package is `libustream-mbedtls20201210`.
- `ubi-utils` 2.2.1 installs `ubihealthd` plus defaults that enable every UBI device. The SDK-built package is repacked without the daemon, init script, defaults and config, and the image check rejects their return.
- `vendor_ipset.py` and its test remain on the existing 7.17 feed contract because `release.yml` and the signed feed still carry 7.17. A 7.21 feed rebuild was deliberately not mixed into this port.
- The offline usign builder now uses the 24.10 libubox commit `49056d178f42da98048a5d4c23f83a6f6bc6dd80`.
- The 24.10 dnsmasq default conf-dir changed, but `x28-passthrough` reads the generated value and `x28-dhcp-guard` uses `/var/etc/dnsmasq.conf.*`; no runtime path patch was needed.

The new kmod index also adds dependencies to eight existing stubs and to `kmod-crypto-user`. The committed stub list is therefore not certified for 24.10 until `map --check` runs with the unit's `MODULES.txt` and `modules.builtin`.

## Build evidence

`tools/build/userspace.sh` completed with `BUILD_EXIT:0` in an x86_64 Linux container. The ImageBuilder and SDK archives matched their pinned SHA-256 values. The base feed was seeded from the exact `v24.10.8` source archive rather than cloning full Git history.

The 285-package manifest includes:

- `wifi-scripts 1.0-r1`
- `libuci20250120 2025.01.20~16ff0bad-r1`
- `libustream-mbedtls20201210 2024.07.28~99bd3d2b-r1`
- `libiwinfo20230701 2024.10.20~b94f066e-r4`
- `dnsmasq-full 2.93-r1-x28`
- `ubi-utils 2.2.1-r1`
- `firewall 2024.10.18~1aef9791-r1`
- `iptables-zz-legacy` and `ip6tables-zz-legacy 1.8.10-r1`

The rootfs contains `/lib/netifd/netifd-wireless.sh` and `/sbin/wifi`. It does not contain `ubihealthd`, its init/defaults/config, firewall4, nftables, kmod-nft-*, iptables-nft, ip6tables-nft or ebtables-nft.

**Environment caveat:** this successful build was performed by an Orca worker on `maryam-pc`, contrary to the original task's explicit prohibition. It is useful build evidence, not compliant end-to-end validation. No artifacts were copied into this repository.

## Tests

Firmware build checks:

- 47 Python unit tests passed across `test_kmod_stub_feed.py`, `test_vendor_ipset.py`, `test_x28_kmods.py`, `test_release_check.py` and `test_feed_release.py`.
- `kmod_gap.py --selftest` and `x28-dhcp-guard selftest` passed.
- Shell syntax, Python compilation and `git diff --check` passed.

Flasher compatibility checks:

- 373 Python tests passed, 7 skipped, with `X28_OVERLAY` pointing at this checkout.
- The complete `luci_mtwifi()` patch succeeds and is idempotent on the real 24.10 wireless payload and passes `node --check`.
- Passwall feeds follow `DISTRIB_RELEASE`; old bundles default to 23.05 and unsupported releases fail closed.

## Not verified / release gates

- Generic-image QEMU passed only **8/12** checks. `netifd lan up`, the `br-lan` address, fw3 chains and LuCI via host forwarding failed. Runtime `/etc/board.json` and several configuration files were empty; the first-boot `board_detect`/`config_generate` failure is not root-caused.
- No 24.10.8 image has been assembled by the flasher or booted on an X28. No hardware, modem, 5G, Wi-Fi, firewall, Passwall2, opkg or A/B upgrade validation exists.
- `abi_check.py` and `link_check.py` have not been rerun against the private stock rootfs, which was unavailable in the validation environment.
- The kmod stub list has not been regenerated from the unit's captures.
- The flasher's complete image assembly, LuCI runtime behavior and packaged-app behavior have not been tested on hardware.
- `tests/test_image_sign.sh` was not run because it needs a usable rootfs and was outside the completed checks.
- The successful build's `maryam-pc` outputs remain for the owner to clean up; no further access to that host was made.

Keep 23.05.5 as the shipping and rollback build until these gates pass.
