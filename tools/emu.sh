# bash tools/emu.sh <имя снимка> [команда adb shell …] — снимок экрана эмулятора в $TEMP
ADB=/c/Users/akmal/AppData/Local/Android/Sdk/platform-tools/adb.exe; n=$1; shift
[ -n "$1" ] && MSYS_NO_PATHCONV=1 $ADB shell "$@" && sleep ${W:-1}
MSYS_NO_PATHCONV=1 $ADB exec-out screencap -p > "$TEMP/$n.png"; ffmpeg -y -v error -i "$TEMP/$n.png" -vf scale=360:-1 "$TEMP/${n}_s.png"
