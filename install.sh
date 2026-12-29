#!/bin/bash
# DUNIA BLOXE — install sekali jalan. Pakai: bash install.sh
# Mendeteksi Colab GPU / Linux lokal, install Node, ffmpeg, Chrome, dependensi npm, lalu verifikasi.
set -e
cd "$(dirname "$0")"
echo "== DUNIA BLOXE install =="
if command -v nvidia-smi > /dev/null 2>&1 && nvidia-smi > /dev/null 2>&1; then
  echo "GPU NVIDIA terdeteksi (mode Colab/GPU): menjalankan setup.sh"
  bash setup.sh
else
  echo "Tidak ada GPU NVIDIA: mode lokal (render CPU, lebih lambat tapi tetap jalan)."
  if command -v apt-get > /dev/null 2>&1; then
    SUDO=""; [ "$(id -u)" != "0" ] && command -v sudo > /dev/null && SUDO="sudo"
    $SUDO apt-get update -qq || true
    $SUDO apt-get install -y -qq nodejs npm ffmpeg wget curl unzip > /dev/null || echo "apt gagal sebagian; pastikan nodejs, npm, ffmpeg terinstall manual."
    if ! command -v google-chrome > /dev/null && ! command -v chromium > /dev/null && ! command -v chromium-browser > /dev/null; then
      wget -q https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb -O /tmp/chrome.deb && \
        ($SUDO apt-get install -y -qq /tmp/chrome.deb > /dev/null || $SUDO apt-get install -f -y -qq > /dev/null) || \
        echo "Chrome belum terinstall otomatis; install Google Chrome/Chromium lalu jalankan lagi."
    fi
  elif command -v brew > /dev/null 2>&1; then
    brew install node ffmpeg || true
    echo "Pastikan Google Chrome terinstall (brew install --cask google-chrome)."
  else
    echo "Install manual: Node.js, ffmpeg, Google Chrome/Chromium."
  fi
  npm install --silent
fi
echo "== Verifikasi =="
node --version
ffmpeg -version | head -1
for c in google-chrome chromium chromium-browser "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"; do
  if command -v "$c" > /dev/null 2>&1 || [ -x "$c" ]; then echo "Chrome: $c"; break; fi
done
test -f SKILL.md && test -f contoh/guru/bundle.js && test -f contoh/guru/audio_final.wav && echo "Paket lengkap: SKILL.md + contoh siap render."
echo "INSTALL BERES. Render contoh: bash run.sh   (hasil: dunia-bloxe-film-guru.mp4)"
