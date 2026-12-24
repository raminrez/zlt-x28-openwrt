#!/usr/bin/env bash
# Build the OpenWrt 24.10 userspace rootfs for the X28: the open half of the native image.
# Official prebuilt packages only; no vendor files (those are added locally, see docs/BUILD.md).
# Runs on Linux x86_64 (CI, a workstation, or `docker --platform linux/amd64`).
#
#   tools/build/userspace.sh [OUT_DIR]        # default: out/
set -euo pipefail

VERSION=24.10.8
IB=openwrt-imagebuilder-$VERSION-armsr-armv8.Linux-x86_64
IB_SHA256=8b35f66bfa9acac7776c1ffb2b78884ca1d5a1d50b468e0935d5cfbe81f9a643  # from the release sha256sums
URL=https://downloads.openwrt.org/releases/$VERSION/targets/armsr/armv8/$IB.tar.zst

# The stock X28 kernel (4.19) has no nf_tables: use the iptables firewall (fw3) instead of
# firewall4. luci-app-firewall only needs uci-firewall, which fw3 provides (#164).
PACKAGES="-firewall4 -nftables -kmod-nft-offload -kmod-nft-core -kmod-nft-fib -kmod-nft-nat -iptables-nft -ip6tables-nft -ebtables-nft -nftables-json
  firewall iptables-zz-legacy ip6tables-zz-legacy ebtables-legacy
  luci-base luci-mod-admin-full luci-theme-bootstrap luci-app-package-manager
  luci-app-firewall luci-proto-ipv6 luci-proto-ppp
  iwinfo rpcd-mod-iwinfo block-mount ubi-utils wireless-tools wifi-scripts
  uhttpd uhttpd-mod-ubus rpcd-mod-luci libustream-mbedtls20201210 px5g-mbedtls
  -dnsmasq dnsmasq-full libmnl0
  openvpn-openssl luci-app-openvpn xl2tpd ppp-mod-pptp wireguard-tools luci-proto-wireguard
  luci-app-passwall2 xray-core iptables-mod-tproxy iptables-mod-socket iptables-mod-iprange
  iptables-mod-conntrack-extra iptables-mod-extra"

# Passwall2 and xray come from the Passwall build feeds, signed with the key in package/x28-feed (#198).
PASSWALL=https://master.dl.sourceforge.net/project/openwrt-passwall-build/releases/packages-24.10/aarch64_generic
PASSWALL_KEY=0abda65a492b4887

OUT=$(mkdir -p "${1:-out}" && cd "${1:-out}" && pwd)
WORK=${WORK:-work}
mkdir -p "$WORK"
[ -f "$WORK/$IB.tar.zst" ] || curl -fL --retry 3 -o "$WORK/$IB.tar.zst" "$URL"
echo "$IB_SHA256  $WORK/$IB.tar.zst" | sha256sum -c -
command -v zstd >/dev/null || { echo "zstd is required to extract the 24.10 ImageBuilder" >&2; exit 1; }
[ -d "$WORK/$IB" ] || tar -C "$WORK" --zstd -xf "$WORK/$IB.tar.zst"
grep -q '^src/gz passwall2 ' "$WORK/$IB/repositories.conf" ||
  sed -i "/^## This is the local package repository/i src/gz passwall2 $PASSWALL/passwall2\nsrc/gz passwall_packages $PASSWALL/passwall_packages\n" \
    "$WORK/$IB/repositories.conf"
cp "$(dirname "$0")/../../package/x28-feed/files/passwall.pub" "$WORK/$IB/keys/$PASSWALL_KEY"

# libiwinfo with the mtwifi backend (#165) and ubi-utils (#183): ImageBuilder installs local packages/ and prefers release 2.
"$(dirname "$0")/sdk_packages.sh" "$WORK/sdk"
mkdir -p "$WORK/$IB/packages"
cp "$WORK"/sdk/*.ipk "$WORK/$IB/packages/"

make -C "$WORK/$IB" image PROFILE=generic PACKAGES="$(echo $PACKAGES)" FILES="$(cd "$(dirname "$0")" && pwd)/files" BIN_DIR="$OUT"

# The rootfs carries armsr's 6.6 kernel modules from dependencies; the X28 assembly replaces them.
ls -l "$OUT"
grep -q '^libiwinfo20230701 - 2024\.10\.20~b94f066e-r4$' "$OUT"/*.manifest ||
  { echo "the image did not take the mtwifi libiwinfo" >&2; exit 1; }
grep -q '^wifi-scripts - ' "$OUT"/*.manifest || { echo "the image lacks netifd's wireless scripts" >&2; exit 1; }
if tar -tzf "$OUT"/*-rootfs.tar.gz | grep -E '(^|/)ubihealthd$|etc/config/ubihealthd$'; then
  echo "ubihealthd ended up in the image" >&2
  exit 1
fi
# The preinit hook relies on this block's extroot behaviour (#183).
grep -q '^ebtables-legacy - ' "$OUT"/*.manifest || { echo "the image lacks ebtables-legacy for bridged Wi-Fi clients" >&2; exit 1; }
grep -q '^wireless-tools - ' "$OUT"/*.manifest || { echo "the image lacks iwpriv (wireless-tools), which the WPS button needs (#262)" >&2; exit 1; }
grep -q '^ubi-utils - ' "$OUT"/*.manifest && grep -q '^block-mount - ' "$OUT"/*.manifest ||
  { echo "the image lacks ubi-utils or the expected block-mount" >&2; exit 1; }
# Our dnsmasq-full has ipset and no nftset (#203): the feed's build would pull nftables-json in.
grep -q '^dnsmasq-full - .*-x28$' "$OUT"/*.manifest || { echo "the image did not take our dnsmasq-full" >&2; exit 1; }
grep -q '^luci-app-passwall2 - ' "$OUT"/*.manifest && grep -q '^xray-core - ' "$OUT"/*.manifest ||
  { echo "the image lacks Passwall2 or xray" >&2; exit 1; }
if grep -qE '^(firewall4|nftables[a-z-]*|kmod-nft-[a-z-]*|iptables-nft|ip6tables-nft|ebtables-nft) ' "$OUT"/*.manifest; then
  echo "firewall4/nftables ended up in the image" >&2
  exit 1
fi
