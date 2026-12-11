#!/bin/bash
cd "$(dirname "$0")"
B="C:/Program Files/Blender Foundation/Blender 5.3/blender.exe"; PYT=../../../../tools/tts-env/Scripts/python.exe
until grep -q V21011DONE dbg/v2_state.txt 2>/dev/null; do sleep 20; done
"$B" -b -y --factory-startup -P anim_bee_sec.py -- --out "$(pwd)/dbg/probe_v2_1214" --pct 40 --samples 4 --frames 1150,1170,1200,1230,1258,1264,1285,1305,1325,1345,1385,1405,1420,1480,1515,1535,1552 > dbg/probe_v2_1214.log 2>&1
$PYT -I sheet.py dbg/probe_v2_1214 dbg/probe_v2_1214.png 9 0.45 >> dbg/probe_v2_1214.log 2>&1
echo PROBE1214DONE >> dbg/v2_state.txt
until [ -f dbg/go_v2_1214 ]; do sleep 15; done
"$B" -b -y --factory-startup -P anim_bee_sec.py -- --out "$(pwd)/dbg/sec_12-14_v2" --pct 45 --samples 6 --frames 1144-1555 > dbg/sec_12-14_v2.log 2>&1
$PYT -I sheet.py dbg/sec_12-14_v2 ../../../../bee-project/out/blender_sec_12-14_v2_sheet.png 8 0.2 12 >> dbg/sec_12-14_v2.log 2>&1
echo V21214DONE >> dbg/v2_state.txt
