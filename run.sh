#!/bin/bash
# Render contoh + gabung jadi MP4 720x1280. Pakai: bash run.sh [jumlahFrame]
set -e
cd "$(dirname "$0")"
node render.mjs "$1"
# Mode shard (FRAME_START/FRAME_END): hanya render potongan frame ini,
# penggabungan MP4 dilakukan job merge setelah semua shard terkumpul.
if [ -n "$FRAME_START" ]; then
  echo "SHARD SELESAI: frame $FRAME_START-$FRAME_END di folder frames/"
  ls frames | wc -l
  exit 0
fi
ffmpeg -y -framerate 24 -i frames/f%05d.jpg -i contoh/ijazah/audio_final.wav \
  -c:v libx264 -crf 16 -preset medium -tune animation -g 48 -pix_fmt yuv420p -r 24 -c:a aac -shortest dunia-bloxe-film-ijazah.mp4
ls -lh dunia-bloxe-film-ijazah.mp4
echo "MP4 JADI: dunia-bloxe-film-ijazah.mp4"
