#!/bin/bash
cd "$(dirname "$0")"
B="C:/Program Files/Blender Foundation/Blender 5.3/blender.exe"; PYT=../../../../tools/tts-env/Scripts/python.exe
until grep -q V2DONE dbg/v2_state.txt 2>/dev/null; do sleep 20; done
"$B" -b -y --factory-startup -P anim_bee_sec.py -- --out "$(pwd)/dbg/probe_v2_79" --pct 40 --samples 4 --frames 654,675,698,705,730,755,770,820,886 > dbg/probe_v2_79.log 2>&1
$PYT -I sheet.py dbg/probe_v2_79 dbg/probe_v2_79.png 9 0.5 >> dbg/probe_v2_79.log 2>&1
echo PROBE79DONE >> dbg/v2_state.txt
until [ -f dbg/go_v2_79 ]; do sleep 15; done
"$B" -b -y --factory-startup -P anim_bee_sec.py -- --out "$(pwd)/dbg/sec_7-9_v2" --pct 45 --samples 6 --frames 551-908 > dbg/sec_7-9_v2.log 2>&1
$PYT -I sheet.py dbg/sec_7-9_v2 ../../../../bee-project/out/blender_sec_7-9_v2_sheet.png 8 0.2 12 >> dbg/sec_7-9_v2.log 2>&1
echo V279DONE >> dbg/v2_state.txt
