#!/bin/sh
# Installs on the TV itself. Run it as root, from the unpacked project:
#   sh install.sh                  the menu, and its logo page if Glasshouse is there
#   sh install.sh all              everything below as well
#   sh install.sh no-glasshouse    the same without the home: Glasshouse is not needed, and not touched if it is there
#   sh install.sh menu home splash banner      only what you name
#   sh install.sh page             the logo page without Glasshouse, until "page off" or 15 quiet minutes
#   sh install.sh remove           takes everything out again      sh install.sh status
#     home    the Glasshouse Home design        splash  black screen with a logo when changing inputs
#     banner  hides LG's "HDMI 1" banner when changing inputs
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=/var/lib/webos-quick-menu; HOOK=/var/lib/webosbrew/init.d/94-quick-menu
G=/var/lib/tvweb; LOG=$ROOT/state/log
LEGACY_OV=/media/developer/apps/usr/palm/applications/io.github.johnluck3331.quickmenu.menu
say() { echo "$*"; [ -d $ROOT/state ] && echo "$(date '+%F %T') $*" >> $LOG; }
want() { grep -qx "$1" $ROOT/state/parts 2>/dev/null; }
glasshouse() {   # brings Glasshouse in line with the chosen parts
  [ -f $G/lib/routes.js ] || return 0
  P=; { want menu || want home; } && P=page; want home && P="$P home"; { [ "$1" = off ] || want alone; } && P=
  R=$(node $ROOT/glasshouse/patch.js $P 2>&1); echo "$R" | grep '^note' | while read -r l; do say "$l"; done
  case "$R" in *changed) $G/tvwebctl restart >/dev/null 2>&1; say "Glasshouse updated";; *same) [ -z "$NEW" ] || $G/tvwebctl restart >/dev/null 2>&1;; *) say "Glasshouse not changed: $R";; esac
  md5sum < $G/lib/routes.js > $ROOT/state/seen
}
vpn_bridge() {
  BPID=$ROOT/state/wolfwire-bridge.pid
  [ -f $BPID ] && kill "$(cat $BPID 2>/dev/null)" 2>/dev/null || true
  rm -f $BPID
  [ "$1" = off ] && return 0
  if command -v node >/dev/null 2>&1 && [ -f $ROOT/tools/wolfwire-bridge.js ] && [ -d /var/lib/wolfwire ]; then
    (setsid node $ROOT/tools/wolfwire-bridge.js </dev/null >/dev/null 2>&1 &)
  fi
}
apply() {
  want menu && say "menu: $(sh $ROOT/quick-menu.sh on 2>&1)"
  want menu && vpn_bridge on
  want splash && say "$(sh $ROOT/tweaks/splash.sh on 2>&1)"
  if want banner; then
    B=$(sh $ROOT/tweaks/banner.sh 2>&1); RC=$?; say "banner: $B"
    [ $RC -eq 0 ] && (setsid sh $ROOT/tweaks/banner.sh refresh </dev/null >/dev/null 2>&1 &)
  fi
  glasshouse
}
[ "$(id -u)" = 0 ] || { echo "run this as root on the TV"; exit 1; }
case "$1" in
  boot)   # from the start-up hook, in the background. First what an input needs before it starts
    want splash && sh $ROOT/tweaks/splash.sh on >/dev/null 2>&1; want banner && sh $ROOT/tweaks/banner.sh >/dev/null 2>&1
    for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do
      luna-send -w 3000 -n 1 luna://com.webos.applicationManager/getAppInfo '{"id":"com.palm.app.settings"}' </dev/null 2>/dev/null | grep -q '"returnValue": *true' && break; sleep 3
    done
    apply; tail -n 200 $LOG > $LOG.new && mv $LOG.new $LOG
    # Only stay resident watching Glasshouse if Glasshouse integration is active.
    if [ -f $G/lib/routes.js ] && ! want alone; then
      while sleep 60; [ -f $ROOT/state/parts ]; do
        [ -f $G/lib/routes.js ] && [ "$(md5sum < $G/lib/routes.js)" != "$(cat $ROOT/state/seen 2>/dev/null)" ] && { sleep 20; glasshouse; }
      done
    fi ;;
  refresh) want home && glasshouse ;;   # after new logos
  page)
    HOW=$2; set -- "$2" $(cat $ROOT/state/page 2>/dev/null)   # what is asked, address, process
    [ -n "$3" ] && grep -q alone.js /proc/$3/cmdline 2>/dev/null && { [ "$1" = off ] || { echo "$2"; exit 0; }; kill $3; }
    rm -f $ROOT/state/page; [ "$1" = off ] && exit 0
    [ -d $ROOT/state ] || { echo "not installed"; exit 1; }
    (setsid node $ROOT/logo-page/alone.js $HOW </dev/null > $ROOT/state/page 2>/dev/null &)
    for i in 1 2 3 4 5 6 7 8; do [ -s $ROOT/state/page ] && break; sleep 1; done
    sed 's/ [0-9]*$//' $ROOT/state/page ;;
  status)
    [ -f $ROOT/state/parts ] || { echo "not installed"; exit 0; }
    echo "version: $(cat $ROOT/VERSION)"; echo "parts: $(tr '\n' ' ' < $ROOT/state/parts)"; echo "menu: $(sh $ROOT/quick-menu.sh status)"; tail -n 5 $LOG ;;
  remove)
    [ -d $ROOT ] || { echo "not installed"; exit 0; }
    [ -f $ROOT/state/lg-sound.pid ] && kill "$(cat $ROOT/state/lg-sound.pid 2>/dev/null)" 2>/dev/null || true
    rm -f $ROOT/state/lg-sound $ROOT/state/lg-sound.addr $ROOT/state/lg-sound.pid
    vpn_bridge off
    glasshouse off; sh $ROOT/tweaks/splash.sh off; sh $ROOT/tweaks/banner.sh off; echo "menu: $(sh $ROOT/quick-menu.sh remove)"
    rm -f $HOOK $ROOT/state/parts
    echo "Removed. $ROOT is no longer used, it still has your logos. Restart the TV before deleting it." ;;
  *)
    PARTS=; for a in "$@"; do case $a in
        all|no-glasshouse) PARTS="menu splash banner"; if [ $a = all ] && [ -f $G/lib/home.js ]; then PARTS="$PARTS home"; else PARTS="$PARTS alone"; fi ;;
        menu|home|splash|banner) PARTS="$PARTS $a" ;; *) sed -n '2,11s/^# \{0,1\}//p' "$0"; exit 1 ;; esac; done
    [ -n "$PARTS" ] || PARTS=menu
    [ -s "$HERE/tweaks/settings-keyfilter.js" ] && [ -s "$HERE/tweaks/QuickMenuUI.qml" ] && [ -s "$HERE/tweaks/HomeScreenUI.qml" ] && [ -s "$HERE/quick-menu.sh" ] || { echo "the project is incomplete, download it again"; exit 1; }
    case "$PARTS" in *home*) [ -f $G/lib/home.js ] || { echo "home needs Glasshouse, which is not installed"; exit 1; } ;; esac
    mkdir -p $ROOT/state $ROOT/splash
    if [ "$HERE" != $ROOT ]; then
      # Everything is copied before anything in use is touched. Your logos (app/mine) stay.
      rm -rf "${ROOT:?}/new"; mkdir $ROOT/new && cp -R "$HERE/app" "$HERE/glasshouse" "$HERE/logo-page" "$HERE/tools" "$HERE/tweaks" "$HERE/splash/presets" $ROOT/new/ || { rm -rf "${ROOT:?}/new"; echo "copy failed, is the TV's storage full?"; exit 1; }
      [ -d $ROOT/app/mine ] && { mkdir -p $ROOT/new/app/mine; cp -R $ROOT/app/mine/. $ROOT/new/app/mine/; }
      if grep -qE " ($LEGACY_OV|/usr/palm/applications/com\.palm\.app\.settings) " /proc/mounts; then
        sh "$HERE/quick-menu.sh" off >/dev/null
      fi
      rm -rf "${ROOT:?}/old"; mkdir $ROOT/old; mv $ROOT/app $ROOT/glasshouse $ROOT/logo-page $ROOT/tools $ROOT/tweaks $ROOT/splash/presets $ROOT/old/ 2>/dev/null
      mv $ROOT/new/presets $ROOT/splash/presets && mv $ROOT/new/* $ROOT/ && rm -rf "${ROOT:?}/new" "${ROOT:?}/old"
      cp "$HERE/quick-menu.sh" "$HERE/install.sh" "$HERE/LICENSE" "$HERE/VERSION" $ROOT/
    fi
    [ -f $ROOT/state/lg-sound.pid ] && kill "$(cat $ROOT/state/lg-sound.pid 2>/dev/null)" 2>/dev/null || true
    rm -f $ROOT/state/lg-sound $ROOT/state/lg-sound.addr $ROOT/state/lg-sound.pid
    mkdir -p $ROOT/app/mine $ROOT/wallpapers
    for f in inputs.js tv.js memory.js; do [ -f $ROOT/app/mine/$f ] || : > $ROOT/app/mine/$f; done
    chmod -R a+rX $ROOT/app $ROOT/splash $ROOT/tweaks $ROOT/wallpapers
    echo $PARTS | tr ' ' '\n' > $ROOT/state/parts
    if command -v node >/dev/null 2>&1; then
      node $ROOT/tools/tv-logos.js
      want splash && node $ROOT/tools/inputs.js || node $ROOT/tools/inputs.js --no-splash
    else
      echo "no node on this TV: words instead of logos"
    fi
    want splash || sh $ROOT/tweaks/splash.sh off >/dev/null; want banner || sh $ROOT/tweaks/banner.sh off >/dev/null
    want menu || sh $ROOT/quick-menu.sh off >/dev/null
    printf '#!/bin/sh\n# webOS Quick Menu. Undo: sh %s/install.sh remove\n(setsid sh %s/install.sh boot </dev/null >/dev/null 2>&1 &)\n' $ROOT $ROOT > $HOOK; chmod 755 $HOOK
    NEW=1; apply
    if [ -f $G/lib/routes.js ] && ! want alone; then echo "Your logos: open Glasshouse's address with /quick-menu at the end"; else echo "Your logos: sh $ROOT/install.sh page"; fi ;;
esac
