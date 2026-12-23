#!/bin/sh
# Controls and auto-connects the user's LG Bluetooth sound system (LG MINI(AC:DF)).
# Lightweight BusyBox script (~300 KB RAM only while in "auto" mode; 0 RAM in "on"/"off").
# usage: lg-sound.sh on|off|auto|boot|stop|status [mac]
ROOT=$(cd "$(dirname "$0")/.." && pwd)
STATE_DIR=$ROOT/state
MODE_FILE=$STATE_DIR/lg-sound
ADDR_FILE=$STATE_DIR/lg-sound.addr
PID_FILE=$STATE_DIR/lg-sound.pid
DEFAULT_ADDR="08:ef:3b:13:ac:df"
BT=luna://com.webos.service.btaudiosrc
PWR=luna://com.webos.service.tvpower/power
SET=luna://com.webos.settingsservice

mkdir -p "$STATE_DIR"
ADDR="${2:-$(cat "$ADDR_FILE" 2>/dev/null)}"
[ -n "$ADDR" ] || ADDR="$DEFAULT_ADDR"
[ -n "$2" ] && printf '%s\n' "$ADDR" > "$ADDR_FILE"

luna() { luna-send -w 4000 -n 1 "$1" "$2" </dev/null 2>&1; }
stop_watch() {
  if [ -f "$PID_FILE" ]; then
    P=$(cat "$PID_FILE" 2>/dev/null)
    if [ -n "$P" ] && grep -q 'lg-sound\.sh' "/proc/$P/cmdline" 2>/dev/null; then
      kill "$P" 2>/dev/null || true
    fi
    rm -f "$PID_FILE"
  fi
}
is_active() { luna "$PWR/getPowerState" '{}' | grep -q '"state" *: *"Active"'; }
bt_connected() { luna "$BT/getConnectedDevice" '{}' | grep -q '"connected" *: *true'; }
connect_now() { luna "$BT/connect" "{\"address\":\"$ADDR\"}" | grep -q '"returnValue" *: *true'; }
disconnect_now() {
  luna "$BT/disconnect" "{\"address\":\"$ADDR\"}" >/dev/null
  luna "$SET/setSystemSettings" '{"category":"sound","settings":{"soundOutput":"tv_speaker"}}' >/dev/null
}

case "$1" in
  on)
    stop_watch
    printf 'on\n' > "$MODE_FILE"
    bt_connected || connect_now || true
    echo "on ($ADDR)" ;;
  off)
    stop_watch
    printf 'off\n' > "$MODE_FILE"
    disconnect_now
    echo "off ($ADDR)" ;;
  auto)
    stop_watch
    printf 'auto\n' > "$MODE_FILE"
    (setsid sh "$0" watch "$ADDR" </dev/null >/dev/null 2>&1 &)
    echo "auto ($ADDR)" ;;
  watch)
    echo "$$" > "$PID_FILE"
    WAS_OFF=0
    WAIT=15
    while [ "$(cat "$MODE_FILE" 2>/dev/null)" = "auto" ]; do
      if is_active; then
        if [ "$WAS_OFF" = 1 ]; then
          WAS_OFF=0
          sleep 3
        fi
        if bt_connected; then
          WAIT=15
        else
          if connect_now; then
            WAIT=15
          else
            WAIT=25
          fi
        fi
        sleep "$WAIT"
      else
        WAS_OFF=1
        sleep 8
      fi
    done
    rm -f "$PID_FILE" ;;
  boot)
    [ "$(cat "$MODE_FILE" 2>/dev/null)" = "auto" ] && exec sh "$0" auto "$ADDR"
    exit 0 ;;
  stop)
    stop_watch
    echo "stopped" ;;
  status)
    M=$(cat "$MODE_FILE" 2>/dev/null || echo off)
    echo "mode=$M addr=$ADDR" ;;
  *) echo "usage: $0 on|off|auto|boot|stop|status [mac]"; exit 1 ;;
esac
