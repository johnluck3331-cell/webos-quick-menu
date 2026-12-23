#!/bin/sh
# A dark screen with the device's logo when changing inputs, mounted over LG's grey PNG splash. usage: splash.sh on|off
D=$(cd "$(dirname "$0")/.." && pwd)/splash
each() { for i in 1 2 3 4; do src=$D/HDMI-${i}_splash.png; dst=/usr/palm/applications/com.webos.app.hdmi$i/assets/HDMI-${i}_splash.png; $1; done; }
mounted() { grep -q " $dst " /proc/mounts; }
off() { while mounted; do umount "$dst" || break; done; }
on() {
  [ -f "$src" ] && [ -f "$dst" ] && ! mounted || return
  mount --bind "$src" "$dst"
}
case "$1" in off) each off; echo "splash off" ;; on) each on; echo "splash on" ;; *) echo "usage: $0 on|off"; exit 1 ;; esac
