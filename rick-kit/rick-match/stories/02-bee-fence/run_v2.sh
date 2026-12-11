#!/bin/bash
cd "$(dirname "$0")"
B="C:/Program Files/Blender Foundation/Blender 5.3/blender.exe"; PYT=../../../../tools/tts-env/Scripts/python.exe
until grep -q ALLDONE dbg/secs_done.txt 2>/dev/null; do sleep 20; done
rm -rf dbg/probe_v2
"$B" -b -y --factory-startup -P anim_bee_sec.py -- --out "$(pwd)/dbg/probe_v2" --pct 40 --samples 4 --frames 300,340,380,395,420,450,475,500,545 > dbg/probe_v2.log 2>&1
$PYT -I sheet.py dbg/probe_v2 dbg/probe_v2.png 9 0.5 >> dbg/probe_v2.log 2>&1
echo PROBEDONE >> dbg/v2_state.txt
until [ -f dbg/go_v2 ]; do sleep 15; done
"$B" -b -y --factory-startup -P anim_bee_sec.py -- --out "$(pwd)/dbg/sec_4-6_v2" --pct 45 --samples 6 --frames 292-550 > dbg/sec_4-6_v2.log 2>&1
$PYT -I sheet.py dbg/sec_4-6_v2 ../../../../bee-project/out/blender_sec_4-6_v2_sheet.png 8 0.2 12 >> dbg/sec_4-6_v2.log 2>&1
echo V2DONE >> dbg/v2_state.txt
