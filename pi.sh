#!/bin/bash
# تثبيت منارة على Raspberry Pi (Raspberry Pi OS بسطح المكتب)
# الاستعمال:  bash install.sh   (من داخل المجلد بعد فك الضغط)
#        أو:  curl -fsSL https://manara1.net/pi.sh | bash
set -e
if [ "$(id -u)" = "0" ]; then
  echo "شغّل التثبيت بالمستخدم العادي وليس root (بدون sudo)."; exit 1
fi
SRC="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" 2>/dev/null && pwd)"
BASE="$HOME/.local/share/manara"
BIN="$BASE/bin"
TMP=""
echo "== تثبيت منارة =="

# 1) الملفات: من المجلد نفسه، أو تنزيلها من الموقع
if [ ! -f "$SRC/app/index.html" ]; then
  echo "تنزيل ملفات منارة…"
  TMP=$(mktemp -d)
  until curl -fsSL -o "$TMP/m.tgz" "https://manara1.net/downloads/manara-pi.tar.gz"; do
    echo "يرجى توصيل الإنترنت لإكمال التنصيب… (إعادة المحاولة بعد 10 ثوانٍ)"; sleep 10
  done
  tar -xzf "$TMP/m.tgz" -C "$TMP"
  SRC="$TMP/manara-pi"
fi
mkdir -p "$BIN" "$BASE/app"
pkill -f "$BIN/manara-helper.py" 2>/dev/null || true
cp -f "$SRC/manara-helper.py" "$SRC/manara-start.sh" "$BIN/"
chmod +x "$BIN/manara-start.sh" "$BIN/manara-helper.py"
cp -rf "$SRC/app/fonts" "$BASE/app/"
cp -f "$SRC/app/"*.m4a "$BASE/app/" 2>/dev/null || true
# لا تُستبدل صفحة أحدث نزلت بالتحديث التلقائي
NEWB=$(grep -o 'BUILD_N = [0-9]*' "$SRC/app/index.html" | head -1 | grep -o '[0-9]*$' || true)
CURB=$(grep -o 'BUILD_N = [0-9]*' "$BASE/app/index.html" 2>/dev/null | head -1 | grep -o '[0-9]*$' || true)
if [ -z "$CURB" ] || [ "${NEWB:-0}" -ge "${CURB:-0}" ]; then cp -f "$SRC/app/index.html" "$BASE/app/index.html"; fi
cp -f "$SRC/manara.png" "$BASE/" 2>/dev/null || true

# 2) المتصفح والأدوات (موجودة غالباً في Raspberry Pi OS)
NEED=""
command -v chromium >/dev/null || command -v chromium-browser >/dev/null || NEED="$NEED chromium"
command -v curl >/dev/null || NEED="$NEED curl"
command -v python3 >/dev/null || NEED="$NEED python3"
if [ -n "${WAYLAND_DISPLAY:-}" ] || pgrep -x labwc >/dev/null || pgrep -x wayfire >/dev/null; then
  command -v wlr-randr >/dev/null || NEED="$NEED wlr-randr"
else
  command -v xrandr >/dev/null || NEED="$NEED x11-xserver-utils"
fi
if [ -n "$NEED" ]; then
  echo "تثبيت:$NEED (قد يطلب كلمة المرور)"
  T=0
  until sudo apt-get update -qq && sudo apt-get install -y $NEED; do
    T=$((T+1)); [ $T -ge 30 ] && { echo "تعذّر تثبيت:$NEED"; break; }
    echo "يرجى توصيل الإنترنت لإكمال التنصيب… (إعادة المحاولة بعد 10 ثوانٍ)"; sleep 10
  done
  if ! command -v chromium >/dev/null && ! command -v chromium-browser >/dev/null; then
    echo "لم يُثبَّت متصفح Chromium، ولا يمكن تشغيل منارة بدونه. صِل الإنترنت ثم أعد التثبيت."; exit 1
  fi
fi

# 3) التشغيل التلقائي عند الدخول (يعمل مع labwc وwayfire وLXDE)
DESK="[Desktop Entry]
Type=Application
Name=Manara
Name[ar]=منارة
Comment=Prayer times
Exec=$BIN/manara-start.sh
Icon=$BASE/manara.png
Terminal=false
Categories=Utility;"
mkdir -p "$HOME/.config/autostart" "$HOME/.local/share/applications"
echo "$DESK" > "$HOME/.config/autostart/manara.desktop"
echo "$DESK" > "$HOME/.local/share/applications/manara.desktop"
if [ -d "$HOME/Desktop" ]; then echo "$DESK" > "$HOME/Desktop/manara.desktop"; chmod +x "$HOME/Desktop/manara.desktop"; fi
# labwc لا يقرأ مجلد autostart في كل الإصدارات: سطر صريح (المشغّل يمنع التكرار)
mkdir -p "$HOME/.config/labwc"
touch "$HOME/.config/labwc/autostart"
grep -q "manara-start.sh" "$HOME/.config/labwc/autostart" || echo "$BIN/manara-start.sh &" >> "$HOME/.config/labwc/autostart"
if [ -f "$HOME/.config/wayfire.ini" ] && ! grep -q manara-start "$HOME/.config/wayfire.ini"; then
  if grep -q '^\[autostart\]' "$HOME/.config/wayfire.ini"; then
    sed -i "/^\[autostart\]/a manara = $BIN/manara-start.sh" "$HOME/.config/wayfire.ini"
  else printf '\n[autostart]\nmanara = %s\n' "$BIN/manara-start.sh" >> "$HOME/.config/wayfire.ini"; fi
fi

# 4) الدخول التلقائي لسطح المكتب، وعدم إطفاء الشاشة، ومزامنة الوقت
if command -v raspi-config >/dev/null; then
  sudo raspi-config nonint do_boot_behaviour B4 || true   # سطح المكتب مع دخول تلقائي
  sudo raspi-config nonint do_blanking 1 || true          # تعطيل إطفاء الشاشة
fi
sudo timedatectl set-ntp true 2>/dev/null || true
[ -n "$TMP" ] && rm -rf "$TMP"

echo
echo "تم تثبيت منارة بنجاح."
echo "- تعمل تلقائياً بملء الشاشة عند تشغيل الجهاز."
echo "- للخروج: حرّك الماوس واضغط ✕ في أعلى الشاشة."
echo "- للتشغيل يدوياً: أيقونة «منارة» على سطح المكتب أو في القائمة."
echo
echo "جارٍ تشغيل منارة…"
nohup "$BIN/manara-start.sh" >/dev/null 2>&1 &
