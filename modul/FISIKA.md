# Fisika, Dunia, dan Katalog Kendaraan — Pipeline Render Three.js DUNIA BLOXE

Aturan user 2026-12-27, berlaku untuk semua produksi berikutnya (termasuk draft
pasar kardus): dilarang karakter/objek tembus satu sama lain, termasuk pagar
dan semua properti; tabrakan harus mental/memantul mengikuti hukum fisika dan
gravitasi, kecuali adegan luar angkasa tanpa gravitasi boleh melayang
sungguhan. Tanpa kuota video generasi; render lokal frame demi frame.

## Lapisan fisika (`render/physics.ts`)

- Karakter = kapsul vertikal: lingkaran XZ radius badan (0,56 × skala tokoh)
  + tinggi kapsul. Properti statis = AABB (gedung, meja, papan, pagar tembok,
  pilar, tepi karpet), lingkaran (tiang bendera, batang pohon, tiang papan
  nama jalan), atau segmen beradius (panel gerbang/pagar yang berayun).
  Kendaraan = lingkaran-lingkaran sepanjang bodi.
- Koreografi adegan adalah target pegas: `a = k·(target − pos) − c·v`
  (k=26, c=9,5), kecepatan dibatasi 7 m/s. Potongan adegan (cut) dengan
  lompatan target > 2,6 m menempatkan tokoh langsung di titik baru.
- Langkah simulasi tetap dt = 1/120 detik, 3 iterasi resolusi tabrakan per
  langkah agar kerumunan stabil. `physicsStats.maxPenetration` harus ≈ 0
  (terukur < 0,00005 m pada v3) dan frame detik kunci wajib dilihat visual.

### Rumus yang dipakai

- Gravitasi: `vy += g·dt; y += vy·dt` dengan g = −9,8 m/s². Lantai y=0;
  menyentuh tanah dengan |vy| > 0,6 memantul `vy = −vy·0,25`, selain itu
  berhenti. Lompatan kecil tokoh bersorak = impuls `vy = √(2·|g|·h)`.
- Luar angkasa: `gravity = 0` pada PhysicsWorld. Objek melayang dengan
  kecepatan konstan (hukum Newton I) dan tetap memantul saat tabrakan.
  Hanya untuk adegan luar angkasa.
- Tabrakan: dorong keluar sepanjang sumbu penetrasi terkecil (normal n),
  lalu pantulkan komponen kecepatan normal dengan restitusi e = 0,35:
  `v_n' = −e·v_n`, komponen tangensial diredam gesekan `v_t' = 0,82·v_t`.
  Antar-tokoh memakai impuls dua arah berbobot massa:
  `J = −(1+e)·v_rel·n / (1/m_a + 1/m_b)`.
- Objek dinamis kecil (kelopak bunga, bola, map jatuh): gravitasi + hambatan
  udara `v *= e^(−drag·dt)` (drag 2,2; vertikal 1,2) sehingga kelopak turun
  melayang, mental menyamping bila menabrak kapsul tokoh, memantul kecil di
  tanah/karpet lalu diam.
- Perspektif skala jarak: ukuran tampak ∝ 1/jarak dari kamera
  (`s_tampak = s_asli · f / z`). Gunung/bangunan jauh dibuat besar secara
  fisik tetapi tampak kecil dari dataran rendah; jangan mengecilkan modelnya
  secara artifisial, letakkan jauh dan biarkan proyeksi perspektif bekerja.
- Efek ledakan (produksi berikutnya, visual aman): dasar kimia/fisika =
  reaksi eksotermik melepaskan energi, gas panas berekspansi cepat
  (PV = nRT, volume membesar saat suhu naik), gelombang kejut dan partikel
  terlempar dengan kecepatan awal lalu ditarik gravitasi + drag seperti objek
  dinamis di atas, pijar mengikuti radiasi benda hitam (warna bergeser
  putih→kuning→oranye→merah saat mendingin, hukum Wien λ_maks ∝ 1/T).
- Efek cahaya bersinar: emisi permukaan pijar + intensitas cahaya titik
  berbanding terbalik kuadrat jarak `I = I0 / d²`, halo transparan berlapis
  untuk glow matahari/lampu/LED. Di v3 cukup matahari + halo dan LED menyala.

## Dunia kota (game dunia terbuka)

- Jalan saling terhubung, tidak ada jalan buntu putus di lahan kosong:
  Jl. Pendidikan (jalan utama depan sekolah) × Jl. Melati (samping kiri) ×
  Jl. Bukit Indah (samping kanan menuju bukit) × jalan belakang sekolah
  membentuk lingkar kota; gang depan gerbang + zebra cross tersambung ke
  persimpangan. Lengkap trotoar dan marka garis tengah kuning.
- Peta kota/nama jalan: sejak v4 TIDAK ditampilkan di film (lihat aturan
  v4 di bawah); hanya pengetahuan internal untuk navigasi berkendara.
  (v3 sempat menampilkan minimap + papan nama terbaca; sudah dicabut.)
- Bangunan latar saling berdempetan tanpa celah (deretan rumah/toko/gedung
  kiri, kanan, dan belakang sekolah) agar kota tidak kosong; semua punya
  collider AABB. Bukit dan gunung bersalju di kejauhan dengan bangunan kecil
  di lereng/kakinya, tampak kecil sesuai perspektif.

## Katalog kendaraan (`render/vehicles.ts`, tanpa logo merek)

Motor (`buildMotor`): vario (matik ramping tajam, dek rata, LED menyipit),
scoopy (matik retro bulat, lampu bundar, jok cokelat), bebek (sayap samping,
jok panjang), yamaha (fairing runcing, LED sipit), ninja (sport fairing
penuh, tangki besar, buntut runcing, windscreen), klx (trail tinggi, spakbor
menjulang, ban tahu kasar). Semua: jok bertingkat, dek kaki matik, setang,
spion, panel/lampu, knalpot, suspensi visual, roda berputar `θ = s/r` dan
roda depan berbelok mengikuti kemudi di tikungan. Pengendara duduk berhelm
dengan visor, tangan di setang.

Mobil (`buildSportCar` + mobil utama di adegan): ferrari (sport rendah lebar,
hidung panjang, intake samping), bmw (sedan premium, gril ginjal ganda tanpa
logo), lamborghini (supercar bersudut wedge, sayap belakang), bugatti
(hypercar rendah lebar, gril tapal kuda tanpa logo, LED berderet, sayap
belakang). Eksterior: bodi berlekuk kap/atap/bagasi/fender, cat metalik
mengkilap memantulkan cahaya matahari, kaca transparan berkilau, spion,
gagang pintu, gril, lampu depan LED menyala, lampu belakang merah, velg
multi-jari, ban berprofil, bayangan kontak. Interior mobil yang disetir:
jok depan-belakang + sandaran kepala, dasbor, setir di tangan pengemudi,
panel instrumen dan layar tengah menyala, konsol tengah, spion dalam, pilar
A/C, plafon; kaca jendela samping turun terbuka lalu naik lagi pada shot
samping. Kendaraan ikut fisika: collider lingkaran sepanjang bodi, berhenti
tanpa menembus pagar/tokoh, roda berputar dan berbelok saat menikung di
persimpangan jalan terhubung.

Di v3 tampil: mobil biru disetir tokoh lewat Jl. Pendidikan, menikung ke
Jl. Bukit Indah, kaca turun saat melintas depan kamera lalu naik lagi;
motor matik ramping merah dan matik retro krem dikendarai tokoh berhelm
melintasi persimpangan; mobil sport merah, supercar kuning, dan hypercar
biru parkir di jalan samping sebagai latar.

## Aturan v4 (2026-12-28): peta, kamera sinematik, gaya jalan

- Peta kota dan nama jalan HANYA pengetahuan internal Muse untuk navigasi
  berkendara; TIDAK ditampilkan di film (tanpa minimap). Plang nama jalan
  hanya boleh terlihat terbaca saat kamera menyorotnya DAN nama jalan itu
  disebutkan di dialog; bila dialog tidak menyebutnya, papan ditampilkan
  kosong/dari belakang atau di luar frame. Kendaraan tetap berjalan di
  jaringan jalan yang benar (Jl. Pendidikan x Jl. Melati x Jl. Bukit Indah
  x jalan belakang, lingkar kota).
- Kamera wajib sinematik: keyframe posisi+target dengan interpolasi
  smoothstep (ease-in-out) — dolly-in saat hook, pan mengikuti tokoh,
  close-up wajah saat reveal, tracking menyamping saat tokoh berjalan,
  pull-back lebar penutup. Gerakan halus, tidak patah-patah.
- Gaya jalan bersama (`render/walk.ts`), berlaku SEMUA karakter yang
  berjalan di semua film (murid, guru, kepala sekolah, pejalan kaki latar,
  pengiring), bukan hanya tokoh utama. Fase langkah dihitung dari jarak
  nyata yang ditempuh badan fisika (anti-skating/diseret): siklus 2 langkah
  = 1,5 m x skala tokoh. Paha berayun bergantian, lutut menekuk saat kaki
  melayang maju, tangan berayun berlawanan, badan naik-turun 2x per siklus,
  torso condong/berputar/goyang, amplitudo mengikuti kecepatan nyata dan
  melunak saat mulai/berhenti.
- Model langkah menyamping (strafe) beda dari jalan maju: terdeteksi saat
  komponen kecepatan samping dominan terhadap arah hadap badan. Badan tetap
  menghadap arah pandang, kaki arah gerak melangkah keluar, kaki lain
  merapat/menyilang ringan bergantian (abduksi legLz/legRz), lutut menekuk
  saat kaki berpindah, pinggul bergeser/miring ke arah gerak, tangan
  terangkat kecil menjaga keseimbangan, siklus lebih rapat (0,95 m x skala).
- Model jalan mundur juga beda: fase ayunan terbalik, lutut menekuk saat
  kaki di belakang, badan condong ke belakang, kepala menoleh mengecek.
- Tokoh yang menunduk harus menghadap tokoh yang dihormati: arah badan =
  atan2(dx, dz) ke posisi tokoh tujuan, baik kilas balik maupun penutup.

## Aturan v5 (2026-12-28): grafis bersih, langkah manusia, kendaraan muat karakter

- Garis-garis grafis mengganggu di v4 penyebabnya: garis grid lantai tipis
  melintasi lapangan, OutlineEffect tebal yang bergetar di tepi objek, dan
  render internal 432x768 tanpa antialias yang di-upscale ke 720x1280
  (aliasing/moire, termasuk tekstur jendela bangunan jauh). Standar bersih:
  render internal 540x960 + antialias di-upscale halus ke 720x1280, OutlineEffect
  dimatikan, tidak ada garis grid lantai, permukaan tanah/jalan/marka memakai
  material datar tanpa outline dengan polygonOffset dan ketinggian berjenjang
  anti z-fighting, tekstur canvas anisotropy 8, JPEG frame kualitas 0,93.
- Langkah kaki seperti manusia asli (`render/walk.ts` v5), semua karakter:
  siklus 2 langkah, tiap kaki menapak 60% siklus dan melayang 40% bergantian
  kiri-kanan berirama dengan tumpuan ganda singkat; tidak pernah dua kaki
  melayang bersamaan saat berjalan. Kaki menapak bergerak linear ke belakang
  relatif pinggul persis kecepatan badan (fase dari jarak nyata badan fisika
  antar-frame), sehingga kaki diam terhadap tanah, tidak skating/diseret.
  Tumit menyentuh dulu, telapak rata di tengah tumpuan, tumit terangkat lalu
  ujung kaki mendorong (pitch pergelangan kaki footL/footR di Pose).
  Posisi kaki target diselesaikan IK dua tulang paha+betis: lutut hampir
  lurus saat menapak, menekuk saat melayang. Pinggul naik-turun 2x per
  siklus (tertinggi tengah tumpuan satu kaki, terendah tumpuan ganda) dan
  bergoyang ke sisi penapak; tangan berayun berlawanan kaki sesisi.
  Model menyamping dan mundur memakai prinsip tumpuan yang sama.
- Kendaraan muat karakter: mobil utama dibesarkan (skala 1,22, panjang
  ~6 m) dengan kabin tinggi MPV; pengemudi duduk SEPENUHNYA di dalam kabin
  (pinggul di jok, kepala di bawah plafon, tangan di setir, kaki menekuk di
  ruang kaki, tidak ada badan menembus atap/pintu/kaca) dan terlihat wajar
  lewat kaca serta saat jendela turun. Motor dibesarkan (skala 1,5),
  pengendara duduk di jok dengan helm menutupi kepala dan tangan di setang;
  mobil sport parkir skala 1,3. Collider kendaraan mengikuti ukuran baru.

## Standar kamera sinematik ala dracin (2026-12-28, gaya Seedream/SeaDream 2.5)

Berlaku untuk semua film berikutnya, menggantikan kamera lebar statis:
- Lensa FOV 50 (kompresi ruang lembut ala drama), medium close-up tokoh:
  jarak kamera ditarik ~1,38x dari titik tatap agar wajah + badan atas utuh
  dalam frame vertikal 9:16 (tokoh kartun besar, kepala tidak terpotong).
- Push-in lambat dramatis saat hook/konflik memuncak; orbit halus
  mengelilingi dua tokoh saat dialog emosional; close-up wajah bergantian
  mengikuti siapa yang bicara (shot/reverse-shot, over-shoulder);
  whip-pan lembut antar pembicara (transisi kamera ~0,35 detik);
  low angle heroik saat tokoh menjelaskan/membela; slow dolly menyamping
  saat reveal dengan close-up objek bukti; tracking mengikuti gerak;
  pull-back emosional lebar di penutup. Semua gerakan interpolasi
  smoothstep ease-in-out, tidak patah, tokoh utama tidak keluar frame,
  subtitle bawah tidak menutupi wajah.
- Rack focus: tokoh/objek fokus tajam, latar buram lembut (bokeh), titik
  fokus berpindah antar tokoh mengikuti dialog. Depth-of-field asli berat
  di CPU lokal, jadi disimulasikan efisien per frame di kanvas 2D: frame
  diburamkan dengan downscale 144x256 lalu upscale, area elips di sekitar
  titik fokus digambar tajam dengan mask radial bergradasi. Cara ini jujur
  simulasi, bukan DOF optik sungguhan.
- Kamera ditempatkan di sisi depan-samping arah hadap pembicara agar wajah
  terlihat (bukan punggung), dan jalur kamera tidak menembus kerumunan
  (cek frame reveal tidak tertutup badan tokoh lain).

### Kamera menutupi transisi aktor + banyak sisi (2026-12-28, episode berikutnya)

Aturan user: manfaatkan kamera sinematik SeaDream/Seedream 2.5 ala dracin
untuk memindahkan kamera saat aktor bertransisi agar tidak kelihatan
menghilang tiba-tiba, dan pengambilan gambar jangan hanya satu arah.
- Setiap perpindahan posisi aktor ada caranya dan terlihat alami: aktor
  benar-benar berjalan/bergerak sampai tujuan (mis. turun dari motor lalu
  melangkah menjauh, masuk mobil/rumah lewat pintu), ATAU kamera bergerak
  tepat saat reposisi terjadi — whip-pan, orbit, rack focus berpindah,
  push-in, atau cut-on-motion ke aktor lain — sehingga perpindahan terjadi
  di luar frame. Dilarang pop-in/pop-out/teleport terlihat di dalam frame.
- Satu adegan dialog ramai memakai minimal 3 sisi kamera berbeda, dipilih
  dari sisi terbaik: depan, samping kiri, samping kanan, over-shoulder,
  belakang bahu, high angle, low angle heroik. Sambil zoom in/out mengikuti
  emosi adegan dan shoot bergantian ke banyak aktor sesuai siapa yang bicara.
- Checklist QA pengambilan gambar sebelum kirim: tidak ada aktor
  menghilang/muncul tiba-tiba; minimal 3 sisi kamera berbeda per adegan
  dialog; zoom mengikuti emosi; wajah pembicara terlihat; subtitle bawah
  tidak menutupi wajah; pohon/properti tidak menutupi tokoh utama,
  termasuk adegan melambaikan tangan penutup.

## Standar skala bangunan muat karakter (2026-12-28, video kakak-motor v4)

Berlaku untuk semua film berikutnya. Tinggi karakter kartun ~4,5 unit
(skala 1), jadi bangunan latar tidak boleh seperti mainan:
- Pintu rumah/gedung minimal 1,25x tinggi karakter: standar 5,8 unit
  tinggi x 2,4 unit lebar (1,29x), kusen jelas, gagang tuas di y2,1
  terjangkau tangan karakter, anak tangga di depan pintu.
- Rumah deretan depan tinggi 10,6-15 unit, gedung belakang 16,5-25 unit,
  bangunan samping 11-13,4 unit; plafon di atas kepala dengan lega,
  atap pelana tinggi (rise >= 2,4 unit) di atas plafon.
- Jendela sebanding karakter 1,9 x 2,7 unit dengan bingkai dan palang,
  lantai dasar y3,5, lantai atas y8,4/12,2; teras/kanopi di y6,7 di atas
  pintu dengan pilar setinggi kanopi; papan nama usaha di atas kanopi.
- Dinding depan berongga pintu sungguhan (segmen kiri/kanan/ambang),
  daun pintu berengsel pivot di kusen dan bisa dibuka berputar ke dalam,
  interior terlihat: lantai, dinding dalam hangat, meja, rak, lampu
  gantung. Karakter bisa memegang gagang, membuka pintu, dan masuk
  dengan lega tanpa menunduk/tembus kusen.
- Collider mengikuti ukuran baru: dinding bangunan AABB, celah pintu
  hanya selebar daun pintu, daun pintu collider segmen mengikuti sudut
  engsel tiap frame, dinding samping/belakang rumah yang dimasuki
  terpisah agar interior bisa dimasuki tapi tidak tembus dinding.
- Pagar (2,2 unit) dan tiang listrik (11,5 unit) juga sebanding
  karakter; rumah di bukit/gunung jauh dibesarkan juga, tetap terlihat
  kecil murni karena perspektif jarak.


## Setting terbaru (2026-12-29)

- Kamera sinematik ala dracin: zoom lambat ke muka yang sedang bicara
  bergantian, sesekali sorot/fokus berpindah (rack focus) ke lawan bicara
  atau benda penting; minimal 3 sisi kamera per adegan dialog; gerakan
  kamera menutupi transisi aktor agar tidak menghilang tiba-tiba.
- Dilarang adegan muka tokoh menempel berdekatan seperti ciuman; jarak
  wajah antar tokoh selalu dijaga, adegan nyaman ditonton.
- Objek benda adegan (sayur, uang, kertas ujian, pensil, termometer, dll)
  harus benar-benar ada/terlihat dan dipegang seperti aktivitas manusia:
  mengikuti tangan, berpindah tangan alami, tidak melayang/tembus.
- Bangunan besar dan tinggi sebanding karakter, pintu lega bisa dipegang
  gagangnya, dibuka, dan dimasuki tanpa menunduk.
- Grafik render internal penuh 720x1280 tanpa upscale agar tidak pecah;
  pohon/properti tidak menutupi tokoh utama termasuk penutup melambai.
