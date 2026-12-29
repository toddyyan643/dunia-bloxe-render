---
name: dunia_bloxe_animation
title: DUNIA BLOXE — Skill Film Animasi Three.js
description: Membuat film animasi Shorts vertikal DUNIA BLOXE dengan kode AI Three.js/WebGL2 yang dirender lokal atau di GPU Colab tanpa kuota video — cerita hook konflik di awal, dialog ramai banyak suara energik, dunia kota terhubung dengan fisika anti-tembus, kamera sinematik ala dracin banyak sisi, bangunan besar muat karakter, grafik penuh 720x1280, QA AI sebelum kirim, dan pengiriman link tanpa gambar.
---

# DUNIA BLOXE — Skill Film Animasi Three.js

Paket ini berisi semua settingan produksi film animasi DUNIA BLOXE. Bila
file ini ter-install (lihat `install.sh`), agent langsung bisa membuat film
seperti contoh di `contoh/guru/` (episode guru terbaru; film final + sampulnya di `film/`) tanpa menanyakan settingan lagi.
Standar teknis rinci dunia/fisika/kamera ada di `modul/FISIKA.md`; file ini
adalah aturan produksinya. Bila ada pertentangan, aturan terbaru dari user
yang menang.

## Aturan inti (tidak boleh dilanggar)

- Film dibuat pakai **kode AI** (Three.js/WebGL2, dirender frame demi frame
  secara lokal atau di GPU Colab). **Dilarang memakai kuota video generasi**
  untuk jalur ini, dan dilarang mengganti adegan dengan gambar tempelan.
- Watermark selalu **DUNIA BLOXE**, di tengah tepat di bawah judul. Nama
  studio lama tidak dipakai lagi di watermark, judul, caption, maupun hashtag
  (hashtag: `#DuniaBloxe`).
- Ada satu kata/dialog lama dari cerita bawaan engine yang **dilarang user**:
  jangan pernah memakainya di video, judul, caption, narasi, subtitle, atau
  nama file. Setiap cerita ditulis baru dan original; jangan memakai ulang
  naskah bawaan engine. Periksa naskah, judul, caption, subtitle, dan nama
  file terhadap kata terlarang itu sebelum render dan sebelum kirim.
- Format: vertikal 9:16, **720x1280 penuh** (render internal penuh, bukan
  upscale dari resolusi kecil — grafik tidak boleh pecah), 24 fps, H.264 +
  AAC, encoding CRF 17 preset medium.
- Judul di video: huruf besar + tanda seru, kuning garis tepi merah, di atas.
  Judul unggahan: kalimat biasa + `#animasi #shorts`. Caption pendek tanpa
  spoiler, ada hook dan pertanyaan, hashtag `#DuniaBloxe #animasi #shorts`.
- Subtitle putih di kotak hitam semi-transparan, **bawah-tengah (lower
  third)**, tidak pernah di tengah layar, tidak menutupi wajah tokoh.
  Subtitle persis ucapan siapa pun yang sedang bicara.
- CTA penutup animasi, persis: "Kalau kalian suka animasi seperti ini,
  jangan lupa like, comment, dan share ya. Terima kasih."

## Alur produksi

1. **Ide**: hook konflik kuat di awal agar tidak di-skip saat scroll;
   konflik/anomali terlihat jelas di detik pertama tanpa bergantung narasi.
   Kualitas harus kuat sampai akhir, bukan hanya pembuka: tiap adegan ada
   ketegangan naik, petunjuk kecil, atau payoff. Target penonton luas;
   jangan pernah menjanjikan viral atau jumlah views tertentu.
2. Bila user menolak ide ("cerita lain"), ganti ide seketika tanpa membela
   ide lama. Bila user memilih ide lain dari rekomendasi, kerjakan pilihan
   user tanpa berdebat. Kata kunci dari bahasa user sendiri dipertahankan di
   judul/caption.
3. **INFO dulu**: tampilkan judul, pemeran + suaranya, dan dialog lengkap
   semua adegan, lalu tunggu persetujuan user ("Buat sekarang") sebelum
   render. Durasi/struktur yang user tentukan menggantikan default.
4. Setelah disetujui: render penuh, cek frame (QA AI di bawah), perbaiki
   bug yang ditemukan, cek lagi, buat sampul 9:16 (judul kuning, punchline,
   watermark DUNIA BLOXE), lalu kirim paket akhir. Tidak ada gerbang
   persetujuan tambahan di tengah.
5. Selama render lama, beri kabar kemajuan konkret (frame berapa dari
   berapa, tahap apa) sebelum user harus bertanya.
6. Spesifikasi yang user tambahkan saat render berjalan: catat, dan jujur
   bedakan mana yang masuk render kali ini dan mana yang untuk berikutnya;
   jangan menjanjikan semua tambahan pasti terpasang sebelum frame dicek.

## Suara dan dialog

- Format dialog ramai (pemeran lebih dari 2): narator hanya membawakan
  suasana cerita dan CTA penutup; dialog diisi suara masing-masing tokoh.
- Semua suara generik gaya YouTuber Indonesia yang energik dan semangat,
  pengucapan jelas, **tanpa echo/reverb dan tanpa artifact AI**. Dialog
  cewek suara cewek energik; dialog cowok suara cowok yang berbeda dari
  narator; siapkan beberapa suara berbeda untuk para pemeran. Jangan
  mengkloning/meniru suara orang nyata; sebut sekali bahwa suaranya generik.
- Musik lembut sesuai tema, di-duck di bawah dialog. Loudness akhir sekitar
  -16 LUFS, true peak di bawah -1 dB. Transkrip hasil akhir dan bandingkan
  dengan naskah/subtitle sebelum kirim.

## Dunia, fisika, dan kendaraan

Standar lengkap + rumusnya di `modul/FISIKA.md`. Ringkasnya:

- **Anti-tembus**: tidak ada karakter/objek yang saling tembus, termasuk
  pagar dan semua properti. Tabrakan memantul (restitusi) dengan gravitasi
  -9,8 m/s²; hanya adegan luar angkasa tanpa gravitasi yang boleh melayang
  sungguhan, tetap memantul saat tabrakan. Modul: `modul/physics.ts`.
- **Gaya jalan manusia** untuk semua karakter di semua film
  (`modul/walk.ts`): kaki kiri-kanan melangkah bergantian berirama, ayunan
  tangan berlawanan, kaki menapak diam terhadap tanah (tidak diseret/
  skating). Jalan menyamping memakai model langkah menyamping tersendiri;
  jalan mundur juga beda modelnya.
- **Kota dunia terbuka**: jalan-jalan saling terhubung (persimpangan, gang,
  jalan utama tersambung, tidak ada jalan putus di lahan kosong), lengkap
  trotoar dan marka. Bangunan latar saling berdempetan agar kota tidak
  kosong; ada bukit dan gunung berbangunan; gunung/bangunan jauh terlihat
  kecil sesuai perspektif jarak.
- **Peta tidak ditampilkan di film** (tanpa minimap). Peta kota dan nama
  jalan hanya pengetahuan internal untuk navigasi berkendara. Plang nama
  jalan hanya boleh terbaca saat kamera menyorotnya DAN nama jalan itu
  disebutkan di dialog.
- **Bangunan besar muat karakter**: rumah/gedung dibesarkan dan ditinggikan
  sebanding karakter (pintu minimal 1,25x tinggi karakter, standar 5,8 x
  2,4 unit); karakter bisa memegang gagang, membuka pintu berengsel, dan
  masuk rumah dengan lega tanpa menunduk/tembus kusen; interior terlihat
  saat pintu terbuka. Collider mengikuti ukuran bangunan dan daun pintu.
- **Kendaraan** (`modul/vehicles.ts`, tanpa logo merek): katalog motor
  Indonesia (matik ramping seperti Vario, matik retro bulat seperti Scoopy,
  tipe Honda/Yamaha lain, Kawasaki Ninja dan KLX) dan mobil (sport seperti
  Ferrari, sedan premium seperti BMW, supercar seperti Lamborghini,
  hypercar seperti Bugatti), bentuk/proporsi diriset mendekati aslinya,
  interior dan eksterior mirip aslinya (jok, dasbor, setir, panel
  instrumen, konsol, spion). Ukuran dibesarkan agar muat karakter:
  pengemudi duduk sepenuhnya di dalam kabin, roda berputar dan berbelok
  mengikuti arah, tabrakan memantul, kaca jendela samping bisa dibuka-turun
  pada shot samping.
- **Objek benda harus ada dan dipegang**: benda yang disebut/dibutuhkan
  adegan (mis. sayur dan uang di pasar; kertas ujian, pensil, termometer
  di kelas) benar-benar ada dan terlihat, dan semuanya dipegang/dipakai
  seperti aktivitas manusia sungguhan: tangan menempel di benda, benda
  mengikuti tangan saat bergerak dan berpindah tangan terlihat alami,
  tidak melayang, tidak sekadar dekorasi, tidak tembus tangan/meja.
- **Grafis bersih**: tidak ada garis-garis mengganggu (tanpa grid lantai,
  tanpa outline tebal bergetar, anti z-fighting), antialias aktif, tekstur
  anisotropy maksimum, frame JPEG kualitas 0,97.
- Efek ledakan/cahaya bersinar memakai dasar rumus kimia/fisika cahaya
  (ekspansi gas, partikel, pijar benda hitam, intensitas 1/d²), visual aman.

## Kamera sinematik ala dracin (SeaDream/Seedream 2.5)

- Push-in lambat dramatis saat hook, orbit halus mengelilingi tokoh,
  close-up wajah bergantian mengikuti pembicara (shot/reverse-shot,
  over-shoulder), rack focus latar buram dengan fokus berpindah antar
  tokoh, low angle heroik, whip-pan lembut antar pembicara, dolly/pan halus
  mengikuti emosi, pull-back emosional penutup. Semua gerakan ease-in-out,
  tokoh utama tidak keluar frame, subtitle tidak menutupi wajah.
- **Kamera menutupi transisi aktor**: saat aktor berpindah posisi/keadaan
  (turun dari motor, masuk mobil/rumah, gabung kerumunan), aktor benar-benar
  bergerak sampai tujuan ATAU kamera bergerak tepat saat itu (whip-pan,
  orbit, rack focus, push-in, cut-on-motion ke aktor lain) sehingga
  perpindahan tidak kelihatan menghilang tiba-tiba. Dilarang pop-in/pop-out/
  teleport terlihat; semua perpindahan ada caranya dan terlihat alami.
- **Tidak satu arah**: satu adegan dialog ramai memakai minimal 3 sisi
  kamera berbeda dari sisi terbaik (depan, samping kiri/kanan,
  over-shoulder, belakang bahu, high angle, low angle), sambil zoom in/out
  mengikuti emosi dan shoot bergantian ke banyak aktor sesuai pembicara.
- **Zoom muka pembicara + fokus berpindah (seperti film dracin)**: kamera
  zoom lambat ke muka yang sedang bicara, bergantian mengikuti pembicara,
  dan sesekali sorot/fokus kamera dipindahkan (rack focus) ke lawan bicara
  atau benda penting adegan agar adegan hidup, tidak diam di satu muka.
- **Dilarang muka menempel**: jarak wajah antar tokoh selalu dijaga;
  dilarang adegan muka tokoh menempel berdekatan seperti ciuman. Adegan
  dibuat bagus dan nyaman ditonton; kedekatan emosional ditunjukkan lewat
  ekspresi, zoom, dan fokus berpindah, bukan wajah yang menempel.
- Pohon/properti tidak boleh menutupi tokoh utama, termasuk adegan
  melambaikan tangan penutup.

## QA AI sebelum kirim (wajib)

Cek hasil video pakai AI sebelum dikirim: tile frame tiap 3 detik + frame
kunci tiap adegan (hook, close-up dialog, reveal, penutup). Periksa:
interpenetrasi antar karakter/objek, garis grafis, irama langkah kaki,
pengemudi di dalam mobil, skala kendaraan dan bangunan/pintu, subtitle
tidak menutupi wajah, ejaan judul/watermark, tidak ada aktor
menghilang/muncul tiba-tiba, minimal 3 sisi kamera per adegan dialog,
pohon tidak menutupi tokoh utama, tidak ada muka menempel seperti
ciuman, objek adegan ada dan dipegang mengikuti tangan, zoom muka
pembicara dan perpindahan fokus terlihat. Bug yang ditemukan diperbaiki lalu dicek
lagi. Laporkan cacat sisa dengan jujur di ringkasan pengiriman.

## Pengiriman akhir

- **Berinisiatif tanpa disuruh**: antisipasi langkah berikutnya yang
  berguna, siapkan/kerjakan yang sudah jelas arahnya, dan kirim hasil
  yang selesai langsung **tanpa menunggu aba-aba/sinyal user**.
- Setiap full video selesai, langsung kirim paketnya sebagai gelembung pesan
  yang benar-benar terpisah, tanpa minta otorisasi lagi di chat (user sudah
  setuju): (1) ringkasan selesai + cacat sisa + masa berlaku link, tanpa
  link; (2) judul unggahan sendiri; (3) caption sendiri, hanya caption;
  (4) link sampul sendiri; (5) link HTTPS full video sendirian sebagai
  satu-satunya isi gelembung terakhir. **Tanpa gambar/lampiran sampul**,
  jangan membundel caption dengan link.
- Bila user meminta "link" / "link tanpa gambar", kirim hanya link HTTPS
  full-nya saja. Bila meminta "caption", kirim hanya teks caption-nya.
- Upload full video dan sampul dalam perintah terpisah, full video dulu.
  Link penyimpanan ada masa berlakunya dan bisa dibuka siapa pun yang punya
  link; sebut masa berlakunya di ringkasan. Bila link kedaluwarsa, upload
  ulang dari master lokal (tanpa kuota generasi) lalu kirim link barunya.

## Isi paket dan cara membuat film baru

- `engine/app/` — engine studio Three.js/WebGL2 asli (karakter 6 jenis
  dasar, 1.000 variasi rambut, 8 warna kulit, 8 warna mata, 5 tipe badan,
  7 aksesori, 100 profesi/kostum; lokasi, properti, rambut).
- `modul/` — `physics.ts`, `walk.ts`, `vehicles.ts`, `FISIKA.md`.
- `contoh/guru/` — episode guru terbaru siap render: `entry.ts` (adegan
  + kamera + subtitle), `bundle.js` (sudah ter-bundle), `audio_final.wav`
  (dialog ramai 7 suara), `naskah.md` (dialog lengkap), `timing.json`,
  `index.html`. `film/` — MP4 final episode guru + sampulnya, siap unggah.
- `render.mjs` — render frame Chrome headless (GPU Colab atau lokal),
  verifikasi GL_RENDERER. `run.sh` — render + gabung ffmpeg jadi MP4.
  `build.sh` — bundle ulang `entry.ts` setelah diedit (esbuild).
  `setup.sh` — setup GPU Colab. `install.sh` — install sekali jalan.
  `dunia-bloxe-colab.ipynb` — notebook Colab siap jalan.
- Film baru: salin folder contoh, edit `entry.ts` (adegan, kamera,
  subtitle, judul, watermark DUNIA BLOXE) dan ganti audionya, jalankan
  `bash build.sh`, lalu `bash run.sh`. Audio dialog dibuat dengan TTS
  generik energik per tokoh sesuai aturan suara di atas.
