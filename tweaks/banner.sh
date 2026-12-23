#!/bin/sh
# Hides LG's input banner ("HDMI 3 / XBOX") when an input starts; pressing OK still shows it.
# LG's file is not changed: a modified copy is mounted over it. Undo: banner.sh off
# Supports LG 75NANO913PA (webOS 6.5.3) and upstream webOS 11.2 SimpleBanner.qml.
F6=/usr/palm/applications/com.webos.app.inputcommon/qml/TvComponent/Banner/InputBanner/SimpleBanner.qml
F11=/usr/palm/applications/com.webos.app.inputcommon/qml/UserInterfaceLayer/Containers/MainViewLayer/InputBanner/SimpleBanner.qml
D=$(cd "$(dirname "$0")/.." && pwd)/state
KNOWN6=5a883baf9a1e9573a1bcffdc66112f4c
KNOWN11=d8856e02ed6452f390f7009d9ea64af1
if [ -f "$F6" ]; then F=$F6; MODE=6; KNOWN=$KNOWN6; else F=$F11; MODE=11; KNOWN=$KNOWN11; fi
mounted() { grep -q " $F " /proc/mounts; }
if [ "$1" = off ]; then while mounted; do umount "$F" || break; done; echo "banner back"; exit 0; fi
ask() { luna-send -w 3000 -n 1 "luna://com.webos.applicationManager/$1" "$2" 2>/dev/null; }
stale() {
  ask running '{}' | tr -d '\r\n ' | sed 's/{/\n/g' | grep -E '"id":"com.webos.app.hdmi[1-4]"' | while read l; do
    a=$(echo "$l" | grep -oE 'com\.webos\.app\.hdmi[1-4]' | head -1); p=$(echo "$l" | grep -oE '"processid":"[0-9]+' | grep -oE '[0-9]+$')
    [ -n "$p" ] || continue
    t=$(sed 's/.*) //' /proc/$p/stat 2>/dev/null | cut -d' ' -f20)
    [ -n "$t" ] && [ $((t/100)) -lt "$(cat $D/applied 2>/dev/null || echo 0)" ] && echo $a
  done
}
refresh() {
  n=0
  while [ $n -lt 2000 ]; do
    L=$(stale); [ -z "$L" ] && return
    FG=$(ask getForegroundAppInfo '{}' | grep -oE 'com\.webos\.app\.[a-z0-9]+' | head -1)
    [ -n "$FG" ] && for a in $L; do
      [ $a = "$FG" ] || { ask closeByAppId "{\"id\":\"$a\"}" >/dev/null; echo "$(date '+%F %T') banner: closed $a once (in front: $FG)" >> $D/log; }
    done
    n=$((n+1)); sleep 30
  done
}
[ "$1" = stale ] && { stale; exit 0; }
[ "$1" = refresh ] && { refresh; exit 0; }
mounted && { echo "already applied"; exit 0; }
[ -f "$F" ] || { echo "SimpleBanner.qml not found: not applied"; exit 1; }
[ "$(md5sum < "$F" | cut -d' ' -f1)" = "$KNOWN" ] || { echo "other version of the file: not applied"; exit 1; }
mkdir -p $D
if [ "$MODE" = 6 ]; then
  sed 's|bannerStyle\.zappingBannerHeight|&\n    opacity: isLaunchingBanner ? 0 : 1|' "$F" > $D/SimpleBanner.qml
else
  sed 's|^    height: styleSheet.banner.zappingBannerHeight$|&\n    opacity: interfaces[C.NAME_INBANNER] \&\& interfaces[C.NAME_INBANNER].isLaunchingBanner ? 0 : 1|' "$F" > $D/SimpleBanner.qml
fi
[ "$(grep -c 'isLaunchingBanner ? 0 : 1' $D/SimpleBanner.qml)" = 1 ] || { echo "patch did not fit: not applied"; exit 1; }
chmod 644 $D/SimpleBanner.qml
mount --bind $D/SimpleBanner.qml "$F" && cut -d. -f1 /proc/uptime > $D/applied && echo "banner hidden"
