# Render DUNIA BLOXE di GitHub Actions

Paket ini bisa merender film contoh guru (75 detik, 720x1280) di GitHub
Actions, tanpa komputer sendiri menyala. Workflow-nya ada di
`.github/workflows/render.yml`.

## Cara pakai

1. Buat repo baru di GitHub (boleh private).
2. Upload **seluruh isi** folder ini ke repo itu, termasuk folder
   `.github` (folder ini kadang tersembunyi, pastikan ikut ter-upload).
   Struktur di repo harus seperti ini:

   ```
   .github/workflows/render.yml
   SKILL.md
   README.md
   README-GITHUB-ACTIONS.md
   install.sh / build.sh / run.sh / setup.sh
   render.mjs
   package.json
   engine/  modul/  contoh/guru/  film/
   ```

3. Buka tab **Actions** di repo, pilih workflow
   **Render DUNIA BLOXE (5 komputer)**, klik **Run workflow**.
4. Render dibagi ke **5 komputer (runner) paralel**, tiap komputer
   mengerjakan 360 frame: shard 0 frame 0-360, shard 1 frame 360-720,
   shard 2 frame 720-1080, shard 3 frame 1080-1440, shard 4 frame
   1440-1800. Tiap shard meng-upload artifact frame-nya
   (`frames-shard-0` sampai `frames-shard-4`, tersimpan 7 hari).
5. Job terakhir **Gabung semua shard jadi MP4** mengunduh kelima
   artifact frame, memeriksa jumlahnya tepat 1800, menggabungkannya
   dengan audio (`merge.sh`), lalu meng-upload artifact final
   **dunia-bloxe-film-guru** berisi `dunia-bloxe-film-guru.mp4`
   (tersimpan 30 hari). Unduh artifact final itu dari halaman run.
6. Render juga jalan otomatis setiap push ke branch `main`/`master`
   yang mengubah `contoh/`, `engine/`, `modul/`, atau `render.mjs`.

## Jujur soal kecepatan

- GitHub Actions gratis **tidak menyediakan GPU**. Render jalan di CPU
  runner `ubuntu-latest` (sekitar 4 core) memakai SwiftShader, dengan
  `ALLOW_CPU=1` dan 4 worker paralel di dalam Xvfb.
- Karena dibagi 5 komputer, waktu dinding render penuh kira-kira
  **seperlima** render satu komputer (tiap shard 360 frame), ditambah
  waktu install/build di tiap komputer dan job merge. Tetap jauh lebih
  lambat dari GPU (Colab T4 atau komputer sendiri ber-GPU).
- **Menit Actions yang terpakai kira-kira 5x lipat** dibanding satu
  komputer, karena kelima runner berjalan bersamaan dan menitnya
  dihitung per runner. Di repo private ini menghabiskan kuota menit
  gratis bulanan jauh lebih cepat; repo public gratis tanpa kuota
  menit untuk runner standar, tapi kode dan filmnya bisa dilihat
  siapa saja.
- Batas satu job GitHub Actions adalah **6 jam**; workflow ini dibatasi
  350 menit supaya berhenti rapi sebelum batas itu.
- Film final yang sudah jadi juga ada di folder `film/`, tidak perlu
  render ulang kalau hanya mau mengunggahnya.

## Film baru

Salin `contoh/guru/` jadi folder cerita baru, edit `entry.ts` dan ganti
audio dialognya, sesuaikan langkah build/render di workflow
(`build.sh contoh/cerita-baru` dan `CONTOH=contoh/cerita-baru`), lalu
push. Semua settingan produksi ada di `SKILL.md`.
