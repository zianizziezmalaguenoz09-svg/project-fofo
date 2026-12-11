#!/bin/bash
cd "$(dirname "$0")"
B="C:/Program Files/Blender Foundation/Blender 5.3/blender.exe"
PYT=../../../../tools/tts-env/Scripts/python.exe
for spec in "4-6:292-550" "7-9:551-908" "10-11:909-1143" "12-14:1144-1555"; do
  L=${spec%%:*}; R=${spec##*:}
  "$B" -b -y --factory-startup -P anim_bee_sec.py -- --out "$(pwd)/dbg/sec_${L}_v1" --pct 45 --samples 6 --frames $R > dbg/sec_${L}.log 2>&1
  $PYT -I sheet.py dbg/sec_${L}_v1 ../../../../bee-project/out/blender_sec_${L}_v1_sheet.png 8 0.2 12 >> dbg/sec_${L}.log 2>&1
  echo "done $L" >> dbg/secs_done.txt
done
echo ALLDONE >> dbg/secs_done.txt
