#!/bin/sh
# Runs Quick Menu as a standalone hidden overlay app (io.github.johnluck3331.quickmenu.menu)
# triggered by short-pressing the Settings button (via surface-manager keyfilter).
# Stock LG Settings (com.palm.app.settings) stays 100% untouched on long-pressing Settings.
# usage: quick-menu.sh on | off | reload | preload | status | remove
ROOT=$(cd "$(dirname "$0")" && pwd)
APP=$ROOT/app
SAM=luna://com.webos.applicationManager
ID=io.github.johnluck3331.quickmenu.menu
TARGET=/media/developer/apps/usr/palm/applications/$ID
REG=$ROOT/tools/register-overlay.js
LEGACY_SETTINGS=/usr/palm/applications/com.palm.app.settings
LEGACY_QML=/usr/lib/qml/QuickSettings/QuickSettings.qml

luna() { luna-send -w 5000 -n 1 "$1" "$2" </dev/null 2>&1; }
mounted() { grep -q " $TARGET " /proc/mounts; }
unmount() { while mounted; do umount "$TARGET" || return 1; done; }
unmount_legacy() {
  while grep -q " $LEGACY_SETTINGS " /proc/mounts; do umount "$LEGACY_SETTINGS" 2>/dev/null || break; done
  while grep -q " $LEGACY_QML " /proc/mounts; do umount "$LEGACY_QML" 2>/dev/null || break; done
}
stop() { luna $SAM/closeByAppId "{\"id\":\"$ID\"}" >/dev/null; }
prep() {
  mkdir -p "$APP/mine"
  for f in inputs.js tv.js memory.js; do [ -f "$APP/mine/$f" ] || : > "$APP/mine/$f"; done
}

case "$1" in
  on)
    [ -s "$APP/index.html" ] && [ -s "$APP/appinfo.json" ] || { echo "app folder incomplete: $APP"; exit 1; }
    prep
    stop
    unmount
    unmount_legacy
    node "$REG" install >/dev/null 2>&1 || { echo "overlay install failed"; exit 1; }
    mount --bind "$APP" "$TARGET" || { echo "mount failed"; exit 1; }
    node "$REG" keyfilter-on >/dev/null 2>&1 || { unmount; echo "keyfilter failed"; exit 1; }
    echo "on ($ID)" ;;
  reload)   # after new logos: close any open instance so next press loads fresh logos
    mounted || exit 0
    prep
    stop ;;
  off)
    stop
    node "$REG" keyfilter-off >/dev/null 2>&1 || true
    unmount
    unmount_legacy
    echo "off" ;;
  remove)
    stop
    unmount
    unmount_legacy
    node "$REG" uninstall >/dev/null 2>&1 || true
    echo "removed" ;;
  status)
    KF=$(node "$REG" status 2>/dev/null)
    mounted && echo "on ($ID, $KF)" || echo "off ($ID, $KF)" ;;
  *) echo "usage: $0 on|off|reload|status|remove"; exit 1 ;;
esac
