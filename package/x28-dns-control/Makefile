include $(TOPDIR)/rules.mk

PKG_NAME:=x28-dns-control
PKG_VERSION:=0.2.0
PKG_RELEASE:=1
PKG_LICENSE:=GPL-2.0-only

include $(INCLUDE_DIR)/package.mk

define Package/x28-dns-control
  SECTION:=net
  CATEGORY:=Network
  SUBMENU:=IP Addresses and Names
  TITLE:=X28 split-DNS control panel
  DEPENDS:=+luci-base +luci-lua-runtime +lua +luci-lib-jsonc +luci-lib-nixio +dnsmasq-full +curl +bind-dig +flock
  PKGARCH:=all
endef

define Package/x28-dns-control/conffiles
/etc/config/x28-dns-control
endef

define Package/x28-dns-control/description
  Native LuCI panel for per-device and per-domain DNS policy, protected XODNS
  outage behavior, an independent direct resolver and Iranian geosite updates.
endef

define Build/Compile
endef

define Package/x28-dns-control/postinst
#!/bin/sh
[ -n "$$IPKG_INSTROOT" ] && exit 0
/etc/init.d/x28-dns-control-policy enable
/etc/init.d/x28-dns-control-direct enable
/etc/init.d/x28-dns-control enable
exit 0
endef

define Package/x28-dns-control/install
	$(INSTALL_DIR) $(1)/usr/sbin $(1)/usr/libexec $(1)/etc/uci-defaults $(1)/lib/upgrade/keep.d
	$(INSTALL_BIN) ./files/x28-dns-control $(1)/usr/sbin/x28-dns-control
	$(INSTALL_BIN) ./files/x28-dns-control-locked $(1)/usr/sbin/x28-dns-control-locked
	$(INSTALL_BIN) ./root/usr/sbin/x28-dns-control-watch $(1)/usr/sbin/x28-dns-control-watch
	$(INSTALL_BIN) ./root/etc/uci-defaults/99-x28-dns-control $(1)/etc/uci-defaults/99-x28-dns-control
	$(INSTALL_BIN) ./root/etc/init.d/x28-dns-control $(1)/etc/init.d/x28-dns-control
	$(INSTALL_BIN) ./root/etc/init.d/x28-dns-control-direct $(1)/etc/init.d/x28-dns-control-direct
	$(INSTALL_BIN) ./root/etc/init.d/x28-dns-control-policy $(1)/etc/init.d/x28-dns-control-policy
	$(INSTALL_BIN) ./root/usr/libexec/x28-dns-control-firewall $(1)/usr/libexec/x28-dns-control-firewall
	$(INSTALL_DATA) ./root/lib/upgrade/keep.d/x28-dns-control $(1)/lib/upgrade/keep.d/x28-dns-control
	$(INSTALL_DATA) ./root/etc/config/x28-dns-control $(1)/etc/config/x28-dns-control
	$(CP) ./root/usr/share $(1)/usr/
	$(INSTALL_DIR) $(1)/www
	$(CP) ./htdocs/* $(1)/www/
endef

$(eval $(call BuildPackage,x28-dns-control))
