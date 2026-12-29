# DUNIA BLOXE — Film Guru + Skill Lengkap (satu file)

Satu file zip berisi film guru final + sampul, skill + semua settingan + engine untuk membuat film
animasi Shorts vertikal DUNIA BLOXE pakai kode AI Three.js/WebGL2, dirender
lokal atau di GPU Google Colab, **tanpa kuota video**. Watermark: **DUNIA
BLOXE**. Aturan produksi lengkap ada di `SKILL.md`, standar dunia/fisika/
kamera di `modul/FISIKA.md`.

## Cara install (3 langkah)

1. Ekstrak `DUNIA-BLOXE-FILM-GURU.zip`, buka terminal di folder hasilnya.
2. Jalankan sekali: `bash install.sh`
   (otomatis mendeteksi Colab GPU / komputer lokal, menginstall Node,
   ffmpeg, Chrome, dan dependensi npm, lalu verifikasi).
3. Render film contoh: `bash run.sh` → jadi `dunia-bloxe-film-guru.mp4`
   (720x1280, 75 detik, dialog ramai 7 suara, kamera sinematik ala dracin).

Di Google Colab: pilih **Runtime > Change runtime type > T4 GPU**, upload
zip ini, lalu jalankan notebook `dunia-bloxe-colab.ipynb` (Run all) — atau
di satu sel kosong:

```python
!unzip -o -q DUNIA-BLOXE-FILM-GURU.zip && bash install.sh && bash run.sh
```

MP4 hasilnya ada di panel file Colab, klik kanan > Download.

## Isi paket

- `SKILL.md` — semua settingan produksi: alur INFO, hook, dialog ramai
  banyak suara energik tanpa echo, dunia kota terhubung tanpa minimap,
  fisika anti-tembus, gaya jalan manusia, bangunan besar pintu lega,
  kendaraan Indonesia muat karakter, kamera sinematik ala dracin banyak
  sisi yang menutupi transisi aktor, grafik penuh 720x1280 tidak pecah,
  QA AI sebelum kirim, pengiriman link tanpa gambar.
- `install.sh` — install sekali jalan (Colab GPU / lokal) + verifikasi.
- `engine/app/` — engine studio Three.js/WebGL2 asli: karakter 6 jenis
  dasar, 1.000 variasi rambut (25 gaya x 40 warna), 8 warna kulit, 8 warna
  mata, 5 tipe badan, 7 aksesori, 100 profesi/kostum, lokasi, properti.
- `modul/` — `physics.ts` (anti-tembus, pantulan, gravitasi), `walk.ts`
  (gaya jalan manusia semua karakter + menyamping + mundur), `vehicles.ts`
  (katalog motor/mobil Indonesia tanpa logo merek), `FISIKA.md` (standar
  dunia, kamera, skala bangunan, grafis bersih).
- `contoh/guru/` — episode guru terbaru siap render: `entry.ts` (adegan
  + kamera + subtitle), `bundle.js`, `audio_final.wav`, `naskah.md`
  (dialog lengkap), `timing.json`, `index.html`.
- `film/` — MP4 final episode guru (75 detik) + sampul 9:16, siap unggah.
- `render.mjs` — render frame Chrome headless (GPU Colab terverifikasi
  GL_RENDERER bukan SwiftShader; lokal CPU tetap jalan), `run.sh` — render
  + gabung ffmpeg CRF 17 jadi MP4, `build.sh` — bundle ulang setelah
  `entry.ts` diedit, `setup.sh` — setup driver GPU Colab,
  `dunia-bloxe-colab.ipynb` — notebook Colab siap Run all.

## Membuat film baru

Salin folder `contoh/guru/` jadi folder cerita baru, edit `entry.ts`
(adegan, kamera banyak sisi, subtitle persis dialog, judul kuning garis
merah, watermark DUNIA BLOXE) dan ganti audionya dengan dialog TTS generik
energik per tokoh, lalu:

```bash
bash build.sh contoh/cerita-baru
CONTOH=contoh/cerita-baru bash run.sh
```

Ikuti `SKILL.md` untuk alur INFO → persetujuan → render → QA AI → kirim
link tanpa gambar.

## Batasan jujur

- Colab gratis: sesi bisa putus kalau idle, kuota GPU harian terbatas, GPU
  yang didapat bisa berubah (biasanya T4). Bila GL_RENDERER masih
  SwiftShader padahal GPU ada, render berhenti dengan pesan jelas.
- Di komputer lokal tanpa GPU, render CPU jalan tapi lambat (contoh 75 detik
  bisa sekitar satu jam); GPU mempercepat jauh.
- Paket merender contoh yang sudah jadi; cerita baru tetap perlu kode adegan
  + audio dialog baru, panduannya di `SKILL.md`.
