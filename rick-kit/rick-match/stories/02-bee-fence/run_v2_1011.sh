#!/bin/bash
cd "$(dirname "$0")"
B="C:/Program Files/Blender Foundation/Blender 5.3/blender.exe"; PYT=../../../../tools/tts-env/Scripts/python.exe
until grep -q V279DONE dbg/v2_state.txt 2>/dev/null; do sleep 20; done
"$B" -b -y --factory-startup -P anim_bee_sec.py -- --out "$(pwd)/dbg/probe_v2_1011" --pct 40 --samples 4 --frames 933,1000,1033,1060,1090,1105,1125,1138 > dbg/probe_v2_1011.log 2>&1
$PYT -I sheet.py dbg/probe_v2_1011 dbg/probe_v2_1011.png 8 0.5 >> dbg/probe_v2_1011.log 2>&1
echo PROBE1011DONE >> dbg/v2_state.txt
until [ -f dbg/go_v2_1011 ]; do sleep 15; done
"$B" -b -y --factory-startup -P anim_bee_sec.py -- --out "$(pwd)/dbg/sec_10-11_v2" --pct 45 --samples 6 --frames 909-1143 > dbg/sec_10-11_v2.log 2>&1
$PYT -I sheet.py dbg/sec_10-11_v2 ../../../../bee-project/out/blender_sec_10-11_v2_sheet.png 8 0.2 12 >> dbg/sec_10-11_v2.log 2>&1
echo V21011DONE >> dbg/v2_state.txt
