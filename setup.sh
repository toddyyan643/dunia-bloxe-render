#!/bin/bash
# Setup Colab GPU: Chrome + driver NVIDIA GL/Vulkan cocok + Node + ffmpeg. Sekali jalan, tanpa edit.
set -e
cd "$(dirname "$0")"
nvidia-smi || { echo "GPU tidak terdeteksi. Di Colab: Runtime > Change runtime type > T4 GPU, lalu jalankan lagi."; exit 1; }
DRV=$(nvidia-smi --query-gpu=driver_version --format=csv,noheader | cut -d. -f1)
echo "Driver NVIDIA major: $DRV"
apt-get update -qq
apt-get install -y -qq wget curl unzip ffmpeg nodejs npm libvulkan1 vulkan-tools > /dev/null
if ! command -v google-chrome > /dev/null; then
  wget -q https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb -O /tmp/chrome.deb
  apt-get install -y -qq /tmp/chrome.deb > /dev/null || apt-get install -f -y -qq > /dev/null
fi
apt-get install -y -qq "libnvidia-gl-$DRV" > /dev/null || echo "libnvidia-gl-$DRV tidak ada di repo, lanjut dengan driver bawaan Colab"
google-chrome --version; node --version; ffmpeg -version | head -1
npm install --silent
echo "SETUP BERES"
