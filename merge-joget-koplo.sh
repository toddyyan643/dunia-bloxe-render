#!/bin/bash
set -e
cd "$(dirname "$0")"
COUNT=$(ls frames/f*.jpg 2>/dev/null | wc -l)
echo "Frame terkumpul: $COUNT"
if [ "$COUNT" -ne 2280 ]; then
  echo "ERROR: frame harus 2280, terkumpul $COUNT. Cek artifact shard yang hilang."
  exit 1
fi
ffmpeg -y -framerate 24 -i frames/f%05d.jpg -i episode/joget-koplo/audio_final.wav \
  -c:v libx264 -crf 16 -preset medium -tune animation -g 48 -pix_fmt yuv420p -r 24 -c:a aac -t 95 dunia-bloxe-film-joget-koplo.mp4
ls -lh dunia-bloxe-film-joget-koplo.mp4
echo "MP4 JADI: dunia-bloxe-film-joget-koplo.mp4"
