#!/bin/sh
# Replaces LG's Quick Settings (com.palm.app.settings on webOS 6.5 / 75NANO913PA, or com.webos.app.quicksettings on newer webOS)
# with the app next to this script. Nothing of LG's is modified: the folder is bind-mounted over the original,
# so "off" or a reboot without the boot hook undoes it.
# usage: quick-menu.sh on | off | reload | status | lg
ROOT=$(cd "$(dirname "$0")" && pwd)
APP=$ROOT/app
SAM=luna://com.webos.applicationManager
if [ -d /usr/palm/applications/com.webos.app.quicksettings ]; then
  ID=com.webos.app.quicksettings
else
  ID=com.palm.app.settings
fi
TARGET=/usr/palm/applications/$ID
QML=/usr/lib/qml/QuickSettings/QuickSettings.qml
SHIM=$ROOT/tweaks/QuickSettings.qml

luna() { luna-send -w 5000 -n 1 "$1" "$2" 2>&1; }
mounted() { grep -q " $TARGET " /proc/mounts; }
qml_mounted() { grep -q " $QML " /proc/mounts; }
kind() { luna $SAM/getAppInfo "{\"id\":\"$ID\"}" | grep -oE '"type": *"[a-z]+"' | grep -oE '[a-z]+"$' | tr -d '"'; }
unmount() { while mounted; do umount "$TARGET" || return 1; done; }
unmount_qml() { while qml_mounted; do umount "$QML" || return 1; done; }
mount_qml() { [ -f "$QML" ] && [ -f "$SHIM" ] && ! qml_mounted && mount --bind "$SHIM" "$QML" >/dev/null 2>&1 || true; }
# On webOS 7+, SAM rereads a QML manifest when blocked/released. On webOS 6.5, com.palm.app.settings is already type=web.
reread() {
  luna $SAM/blockSystemApp "{\"id\":\"$ID\",\"forceBlockSystemApp\":false}" | grep -q '"returnValue": *true' || return 1
  for i in 1 2 3 4 5; do
    luna $SAM/releaseBlockSystemApp "{\"id\":\"$ID\"}" | grep -q '"returnValue": *true' && return 0
    sleep 1
  done
  return 1
}
restore() { unmount; [ "$(kind)" = web ] || reread >/dev/null 2>&1; }
stop() { luna $SAM/closeByAppId "{\"id\":\"$ID\"}" >/dev/null; }
load() { luna $SAM/launch "{\"id\":\"$ID\",\"params\":{\"preload\":\"full\"},\"preload\":\"full\"}" >/dev/null; }
prep() {
  mkdir -p "$APP/mine"
  for f in inputs.js tv.js memory.js; do [ -f "$APP/mine/$f" ] || : > "$APP/mine/$f"; done
  if [ "$ID" = "com.palm.app.settings" ]; then
    for h in index.multi.html index.multi.2.html index.ur.html index.zh.html; do
      cp -f "$APP/index.html" "$APP/$h"
    done
  fi
}

case "$1" in
  on)
    [ -s "$APP/index.html" ] && [ -s "$APP/appinfo.json" ] || { echo "app folder incomplete: $APP"; exit 1; }
    prep
    stop
    unmount && mount --bind "$APP" "$TARGET" || { restore; echo "mount failed, LG's menu restored"; exit 1; }
    if [ "$(kind)" != web ]; then
      reread; sleep 1
    fi
    [ "$(kind)" = web ] || { restore; echo "not picked up, LG's menu restored"; exit 1; }
    [ "$ID" = "com.palm.app.settings" ] && mount_qml
    load
    echo "on ($ID)" ;;
  reload)   # after new logos: the page is loaded again
    mounted || exit 0
    prep
    stop; sleep 1
    load ;;
  lg)       # temporarily open stock LG Settings, then automatically restore Quick Menu when closed
    stop
    unmount
    luna $SAM/launch "{\"id\":\"com.palm.app.settings\",\"params\":{\"target\":\"general\"}}" >/dev/null
    (setsid sh -c '
      sleep 4
      i=0
      while [ $i -lt 450 ]; do
        luna-send -w 2000 -n 1 luna://com.webos.applicationManager/running "{}" 2>/dev/null | grep -q "\"id\":\"com.palm.app.settings\"" || break
        i=$((i+1)); sleep 2
      done
      [ -f "'"$ROOT"'/state/parts" ] && grep -qx menu "'"$ROOT"'/state/parts" && sh "'"$ROOT"'/quick-menu.sh" on >/dev/null 2>&1
    ' </dev/null >/dev/null 2>&1 &)
    echo "lg" ;;
  off)
    stop
    unmount_qml
    restore; sleep 1; echo "off ($(kind))" ;;
  status)
    mounted && echo "on ($ID, $(kind))" || echo "off ($ID, $(kind))" ;;
  *) echo "usage: $0 on|off|reload|status|lg"; exit 1 ;;
esac
