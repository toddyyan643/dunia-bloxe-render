#!/bin/bash
set -e
cd "$(dirname "$0")"
COUNT=$(ls frames/f*.jpg 2>/dev/null | wc -l)
echo "Frame terkumpul: $COUNT"
if [ "$COUNT" -ne 1800 ]; then
  echo "ERROR: frame harus 1800, terkumpul $COUNT. Cek artifact shard yang hilang."
  exit 1
fi
ffmpeg -y -framerate 24 -i frames/f%05d.jpg -i episode/kursi-depan/audio_final.wav \
  -c:v libx264 -crf 16 -preset medium -tune animation -g 48 -pix_fmt yuv420p -r 24 -c:a aac -shortest dunia-bloxe-film-kursi-depan.mp4
ls -lh dunia-bloxe-film-kursi-depan.mp4
echo "MP4 JADI: dunia-bloxe-film-kursi-depan.mp4"
