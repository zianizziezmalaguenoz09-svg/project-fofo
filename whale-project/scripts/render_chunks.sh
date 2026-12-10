#!/usr/bin/env bash
# Robust final render: 190-frame chunks, concurrency 4, up to 3 tries each, then lossless concat + audio mux.
cd "$(dirname "$0")/.."
T="$(cygpath -w "$PWD/.remotion-tmp")"; export TEMP="$T" TMP="$T" REMOTION_TMP="$T"
mkdir -p out/chunks .remotion-tmp
CH=190; TOTAL=1900
: > out/chunks/list.txt
for ((s=0; s<TOTAL; s+=CH)); do
  e=$((s+CH-1)); [ $e -ge $TOTAL ] && e=$((TOTAL-1))
  f=$(printf "out/chunks/c_%04d.mp4" $s)
  for try in 1 2 3; do
    [ -s "$f" ] && break
    echo "chunk $s-$e try $try $(date +%T)"
    npx remotion render src/index.ts WhaleShort "$f" --frames=$s-$e --scale 1.3333333333333333 --gl angle --crf 16 \
      --concurrency 4 --timeout 300000 --browser-executable "C:/Program Files/Google/Chrome/Application/chrome.exe" \
      > "out/chunks/log_$s.txt" 2>&1 || rm -f "$f"
  done
  [ -s "$f" ] || { echo "FAILED chunk $s"; exit 1; }
  echo "file '$(basename "$f")'" >> out/chunks/list.txt
done
ffmpeg -loglevel error -y -f concat -safe 0 -i out/chunks/list.txt -c copy out/final_video.mp4
ffmpeg -loglevel error -y -i out/final_video.mp4 -i audio/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart ../output/whale_final.mp4
ffmpeg -loglevel error -y -i ../output/whale_final.mp4 -c:v libx264 -b:v 22M -maxrate 30M -bufsize 60M -preset slow -pix_fmt yuv420p -c:a copy -movflags +faststart ../output/whale_UPLOAD.mp4
ffprobe -v error -count_frames -show_entries stream=width,height,nb_read_frames:format=duration -of csv=p=0 ../output/whale_final.mp4
ls -la ../output/whale_*.mp4
echo DONE
