#!/bin/sh
# Runs Quick Menu as a native QtQuick overlay inside surface-manager (via com.webos.surfacemanager.keyFilters).
# Stock LG Settings (com.palm.app.settings) stays 100% untouched on long-pressing Settings.
# usage: quick-menu.sh on | off | reload | status | remove
ROOT=$(cd "$(dirname "$0")" && pwd)
REG=$ROOT/tools/register-overlay.js
LEGACY_OV=/media/developer/apps/usr/palm/applications/io.github.johnluck3331.quickmenu.menu
LEGACY_SETTINGS=/usr/palm/applications/com.palm.app.settings
LEGACY_QML=/usr/lib/qml/QuickSettings/QuickSettings.qml

unmount_legacy() {
  while grep -q " $LEGACY_OV " /proc/mounts; do umount "$LEGACY_OV" 2>/dev/null || break; done
  while grep -q " $LEGACY_SETTINGS " /proc/mounts; do umount "$LEGACY_SETTINGS" 2>/dev/null || break; done
  while grep -q " $LEGACY_QML " /proc/mounts; do umount "$LEGACY_QML" 2>/dev/null || break; done
}

case "$1" in
  on)
    [ -s "$ROOT/tweaks/settings-keyfilter.js" ] && [ -s "$ROOT/tweaks/QuickMenuUI.qml" ] && [ -s "$ROOT/tweaks/HomeScreenUI.qml" ] || { echo "tweaks folder incomplete"; exit 1; }
    chmod -R a+rX "$ROOT/tweaks"
    unmount_legacy
    node "$REG" cleanup-legacy >/dev/null 2>&1 || true
    node "$REG" keyfilter-on >/dev/null 2>&1 || { echo "keyfilter failed"; exit 1; }
    echo "on (native-qml)" ;;
  reload)
    [ -s "$ROOT/tweaks/settings-keyfilter.js" ] && [ -s "$ROOT/tweaks/QuickMenuUI.qml" ] && [ -s "$ROOT/tweaks/HomeScreenUI.qml" ] || exit 0
    chmod -R a+rX "$ROOT/tweaks"
    node "$REG" keyfilter-on >/dev/null 2>&1 || true ;;
  off|remove)
    node "$REG" keyfilter-off >/dev/null 2>&1 || true
    unmount_legacy
    node "$REG" cleanup-legacy >/dev/null 2>&1 || true
    echo "$1 (native-qml)" ;;
  home-only)
    case "$2" in
      on) node "$REG" home-only-on ;;
      off) node "$REG" home-only-off ;;
      status|"") node "$REG" home-only-status ;;
      *) echo "usage: $0 home-only on|off|status"; exit 1 ;;
    esac ;;
  status)
    KF=$(node "$REG" status 2>/dev/null)
    echo "$KF (native-qml)" ;;
  *) echo "usage: $0 on|off|reload|home-only|status|remove"; exit 1 ;;
esac
