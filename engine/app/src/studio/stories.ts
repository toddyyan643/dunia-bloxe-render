import { LOC_TYPES, THEMES } from "./locations";
import { PROFESSIONS } from "./professions";
import { FINISHES, PROPS, propName } from "./props";

/* ============================================================
 *  10.000 IDE CERITA — setiap ide unik: (genre 20 × profesi 100 × varian 5)
 *  Tiap ide menunjuk ke latar (jenis+tema), profesi, dan 3 objek dari katalog.
 * ============================================================ */

const li = (id: string) => Math.max(0, LOC_TYPES.findIndex((t) => t.id === id));
const ti = (id: string) => Math.max(0, THEMES.findIndex((t) => t.id === id));

interface Genre {
  name: string;
  mood: string;
  themes: string[];
  locs: string[];
  objs: string[];
  look: string; // arahan visual
  music: string;
  triggers: string[];
  goals: string[];
}

const split = (s: string) => s.split(",").map((x) => x.trim());

export const GENRES: Genre[] = [
  { name: "Horor", mood: "mencekam", themes: split("berkabut,lapuk,merah,gotik"), locs: split("terbengkalai,rumah_sederhana,rumah_sakit,sd,kastil,penjara,mansion,pondok,museum,gereja,hotel,apartemen"), objs: split("boneka_seram,cermin_retak,kotak_musik,kursi_goyang,kereta_bayi,lilin,kandelar,buku_tua,tengkorak,pentagram,peti_mati,nisan,patung_malaikat,lentera,topeng,jam_kakek,sarang_laba"), look: "low-key, kabut tebal, lampu praktikal berkedip, warna dingin kehijauan", music: "drone rendah + denting piano sumbang", triggers: split("{obj} bergerak sendiri tepat pukul tiga pagi,suara tangisan terdengar dari balik dinding {place},semua lampu padam dan {obj} muncul di tempat yang berbeda,bayangan asing mengikuti setiap langkah,pintu yang terkunci terbuka sendiri"), goals: split("mengusir arwah yang terjebak,menemukan asal suara aneh,keluar hidup-hidup sebelum fajar,memecahkan kutukan lama,menyelamatkan rekan yang menghilang") },
  { name: "Komedi", mood: "kocak", themes: split("pastel,tropis,modern,senja,vintage"), locs: split("warung,kafe,sd,sma,ruko,pasar,minimarket,kantor,restoran"), objs: split("balon,hadiah,kue_ulang_tahun,gerobak_bakso,payung,bola,megafon,tas_sekolah,mesin_arkade,kardus,trofi"), look: "high-key, warna cerah jenuh, framing simetris ala sitkom", music: "pizzicato jenaka + efek boing", triggers: split("{obj} tertukar dengan milik orang penting,salah paham kecil membesar jadi gosip satu kota,pesanan {obj} datang seribu kali lipat,rekaman candid tersebar ke grup keluarga,lomba dadakan diumumkan tanpa persiapan"), goals: split("menyelamatkan muka sebelum viral,menggagalkan kekacauan sebelum jam makan siang,memenangkan lomba demi hadiah,meminta maaf dengan cara paling absurd,menyembunyikan kesalahan dari atasan") },
  { name: "Aksi", mood: "menegangkan", themes: split("malam,neon,industrial,korporat"), locs: split("pabrik,gudang,pencakar_langit,bandara,pelabuhan,markas_rahasia,bank,stasiun"), objs: split("mobil,motor,tameng,koper,brankas,drone,tabung_gas,drum_minyak,forklift,kontainer,genset"), look: "kontras tinggi, kamera genggam, lensa lebar, cahaya sodium & neon", music: "perkusi taiko + synth bass", triggers: split("sekelompok penyusup merebut {obj},bom waktu terpasang di dekat {obj},kejar-kejaran dimulai ketika {obj} dicuri,sandera ditahan di dalam {place},sistem keamanan {place} diretas dari dalam"), goals: split("melumpuhkan pelaku sebelum waktu habis,merebut kembali barang curian,mengevakuasi semua orang,menyusup tanpa ketahuan,menghentikan konvoi sebelum menyeberang") },
  { name: "Misteri", mood: "penuh teka-teki", themes: split("noir,klasik,berkabut,malam"), locs: split("mansion,perpustakaan,museum,polsek,hotel,rumah_mewah,kantor,observatorium"), objs: split("kunci_antik,peta_gulung,papan_bukti,telepon_kuno,koran,jam_pasir,buku_tua,senter,kompas,mesin_ketik"), look: "chiaroscuro, bayangan tirai, asap rokok, palet cokelat-hijau", music: "jazz noir + saksofon pelan", triggers: split("{obj} ditemukan di tempat yang mustahil,seseorang menghilang dari ruangan terkunci,pesan tanpa nama selalu menyebut {place},semua saksi memberi cerita berbeda,jam di {place} berhenti pada waktu yang sama setiap malam"), goals: split("menemukan siapa dalang sebenarnya,menyusun petunjuk sebelum jejak hilang,membuktikan orang tak bersalah,membongkar rahasia keluarga,membuka brankas rahasia") },
  { name: "Romansa", mood: "hangat", themes: split("senja,pastel,mewah,tropis,klasik"), locs: split("kafe,villa,perpustakaan,restoran,hotel,gereja,stasiun,rumah_mewah"), objs: split("buket_bunga,hadiah,kue_ulang_tahun,vas_bunga,piano,gitar,payung,bangku_taman,balon,lilin"), look: "golden hour, bokeh lembut, warna hangat peach-oranye", music: "piano solo + gesek hangat", triggers: split("surat cinta lama ditemukan di dalam {obj},dua orang berteduh di bawah {obj} yang sama,{obj} dikirim ke alamat yang salah,reuni setelah sepuluh tahun di {place},lagu lama diputar di {place}"), goals: split("mengungkapkan perasaan sebelum kereta berangkat,memenangkan kembali kepercayaan,menyatukan dua keluarga,menepati janji lama,menemukan pengirim misterius") },
  { name: "Fantasi", mood: "magis", themes: split("mistis,gotik,mewah,nusantara"), locs: split("kastil,pondok,observatorium,joglo,museum,gereja"), objs: split("tongkat_sihir,bola_kristal,kuali,mahkota,pedang_replika,buku_tua,portal,kristal,peta_gulung,tahta"), look: "cahaya volumetrik, partikel peri, palet zamrud-ungu", music: "orkestra penuh + paduan suara", triggers: split("{obj} bersinar dan memilih pemiliknya,gerbang ke dunia lain terbuka di {place},ramalan kuno menyebut nama sang tokoh,naga terakhir terbangun,kerajaan kehilangan sihirnya"), goals: split("mengembalikan {obj} ke altar asalnya,menutup gerbang sebelum bulan purnama,menyatukan tiga kerajaan,mematahkan kutukan raja,mencari penyihir yang hilang") },
  { name: "Fiksi Ilmiah", mood: "futuristik", themes: split("neon,korporat,modern"), locs: split("laboratorium,markas_rahasia,observatorium,pencakar_langit,studio_tv,bandara"), objs: split("robot,hologram,portal,mesin_waktu,kristal,roket_mini,drone,tabung_spesimen,satelit,server_rack"), look: "teal & magenta, anamorphic flare, layar holografik", music: "synth analog + denyut elektronik", triggers: split("{obj} menerima sinyal dari masa depan,AI di {place} menolak dimatikan,eksperimen dengan {obj} membuka retakan dimensi,satelit menangkap pesan dari planet asing,semua mesin berhenti serentak"), goals: split("memutus loop waktu sebelum reset,menghentikan AI yang memberontak,mengirim peringatan ke masa lalu,menutup portal sebelum menelan kota,menyelamatkan awak yang terjebak") },
  { name: "Drama Keluarga", mood: "mengharukan", themes: split("sederhana,senja,nusantara,modern,vintage"), locs: split("rumah_sederhana,joglo,apartemen,rumah_sakit,pasar,warung,ladang"), objs: split("kanvas_foto,meja_makan,radio_tua,telepon_kuno,jam_dinding,kereta_bayi,kursi_goyang,koran,kompor,hadiah"), look: "handheld lembut, cahaya jendela alami, warna hangat membumi", music: "gitar akustik + cello", triggers: split("warisan {obj} memicu perselisihan saudara,ayah pulang setelah bertahun-tahun merantau,{place} terancam dijual,rahasia lama terungkap di meja makan,ulang tahun terakhir sang nenek"), goals: split("menyatukan keluarga di satu meja,berdamai dengan masa lalu,mempertahankan {place} apa pun harganya,mengungkapkan kata maaf yang tertunda,menepati pesan terakhir ibu") },
  { name: "Thriller", mood: "mencekam", themes: split("noir,malam,merah,industrial"), locs: split("apartemen,gudang,penjara,rumah_sakit,kantor,bank,terbengkalai,hotel"), objs: split("koper,brankas,borgol,senter,telepon_kuno,papan_bukti,tumpukan_uang,jarum_suntik_prop,kunci_antik"), look: "dutch angle, lampu neon berkedip, bayangan keras", music: "dentuman rendah + string tremolo", triggers: split("telepon misterius menyebut isi {obj},tokoh sadar sedang diikuti sejak dari {place},{obj} berisi bukti yang diburu banyak pihak,rekan terdekat ternyata pengkhianat,penguntit tahu jadwal harian sang tokoh"), goals: split("keluar dari {place} sebelum pukul enam,mengirim bukti ke media tepat waktu,menjebak sang pengkhianat,melindungi saksi kunci,menghilangkan jejak sebelum diburu") },
  { name: "Petualangan", mood: "seru", themes: split("tropis,mistis,senja,lapuk"), locs: split("pondok,ladang,pelabuhan,museum,kastil,terbengkalai"), objs: split("peta_gulung,kompas,tenda,api_unggun,peti_harta,perahu,kunci_antik,senter,jaring,tongkat_sihir"), look: "lensa lebar, matahari kontra, warna hijau-emas", music: "orkestra petualang + perkusi suku", triggers: split("{obj} ternyata separuh dari peta harta,badai memaksa tim berlabuh di {place},jejak kaki raksasa menuju {place},kunci tua cocok dengan gembok di {place},sebuah ekspedisi hilang tanpa kabar"), goals: split("menemukan harta sebelum pesaing,menyeberangi hutan dalam tiga hari,membawa pulang artefak,menyelamatkan ekspedisi yang hilang,memetakan pulau yang tak ada di peta") },
  { name: "Sekolah", mood: "ceria", themes: split("pastel,tropis,modern,senja"), locs: split("sd,sma,kampus,perpustakaan"), objs: split("globe,tas_sekolah,buku_tumpuk,bola,lonceng,mikroskop,loker,kerangka,bendera_tiang,trofi"), look: "warna cerah, framing simetris, lensa tele untuk close-up", music: "gitar pop-rock ringan", triggers: split("pengumuman lomba antar-sekolah mengagetkan semua,{obj} hilang sehari sebelum ujian,murid baru membawa rahasia besar,festival sekolah terancam batal,kelas ditantang bersaing dengan sekolah sebelah"), goals: split("memenangkan lomba untuk menyelamatkan klub,menemukan pencuri {obj},lulus ujian bersama-sama,menyelamatkan festival,mendamaikan dua geng kelas") },
  { name: "Kriminal", mood: "kelam", themes: split("noir,malam,sederhana,industrial"), locs: split("polsek,penjara,bank,gudang,pengadilan,pasar"), objs: split("borgol,tumpukan_uang,brankas,mobil_polisi,papan_bukti,koper,tameng,kerucut,mobil,kunci_antik"), look: "grain film, lampu jalan sodium, warna kusam", music: "bass berat + gitar blues", triggers: split("perampokan {place} berjalan tidak sesuai rencana,{obj} bukti kunci hilang dari ruang barang bukti,informan ditemukan tak bernyawa,geng lama kembali menguasai {place},transaksi gelap digagalkan secara tak sengaja"), goals: split("menangkap dalang sebelum kabur ke luar negeri,membersihkan nama sendiri,membongkar jaringan di dalam kepolisian,mengamankan saksi,mengembalikan uang rakyat") },
  { name: "Sejarah Epik", mood: "megah", themes: split("nusantara,klasik,lapuk,senja"), locs: split("kastil,joglo,museum,dojo,masjid,pelabuhan"), objs: split("pedang_replika,peta_gulung,tameng,tahta,bendera_tiang,lentera,kunci_antik,perahu,mahkota"), look: "lensa anamorfik, kostum detail, debu & asap pertempuran", music: "gamelan + orkestra dramatis", triggers: split("utusan membawa {obj} dari seberang lautan,perebutan tahta mengguncang {place},pasukan asing mendarat di pelabuhan,surat rahasia ditemukan di {place},panglima tua memanggil murid terakhirnya"), goals: split("mempertahankan {place} dari pengepungan,menyatukan para pendekar,mengantar {obj} dengan selamat,menggagalkan pengkhianatan istana,menuliskan kisah yang nyaris dilupakan") },
  { name: "Survival", mood: "bertahan", themes: split("salju,mistis,berkabut,lapuk"), locs: split("pondok,ladang,terbengkalai,pelabuhan,proyek,pabrik"), objs: split("api_unggun,tenda,senter,kompas,peti_kayu,tabung_gas,genset,jerami,batu,lentera"), look: "desaturasi, napas berembun, kamera bahu", music: "ambient senyap + angin", triggers: split("badai memutus semua jalur menuju {place},persediaan tinggal tiga hari,{obj} satu-satunya sumber panas,pemandu menghilang di malam pertama,jembatan runtuh di belakang rombongan"), goals: split("bertahan sampai bantuan tiba,mencapai pos terdekat,menyalakan sinyal darurat,membagi sumber daya dengan adil,menemukan jalan keluar sebelum salju menutup jalur") },
  { name: "Supernatural", mood: "misterius", themes: split("berkabut,merah,gotik,mistis"), locs: split("gereja,masjid,rumah_sederhana,sma,rumah_sakit,kastil,pasar"), objs: split("pentagram,bola_kristal,lilin,kandelar,buku_tua,topeng,peti_mati,nisan,patung_malaikat,tongkat_sihir"), look: "kabut ungu, rim light biru, lensa vintage berhalasi", music: "paduan suara samar + gong jauh", triggers: split("{obj} memanggil roh yang terlupakan,seseorang mulai bisa mendengar bisikan di {place},ritual lama tak sengaja terulang,anak kecil menunjuk sosok yang tak terlihat orang dewasa,lonceng berbunyi tanpa ada yang menarik"), goals: split("menenangkan arwah penasaran,memutus ikatan dengan dunia seberang,menyelamatkan jiwa yang tertukar,menyegel kembali {obj},mengantar roh pulang") },
  { name: "Slice of Life", mood: "santai", themes: split("pastel,senja,tropis,modern,vintage"), locs: split("kafe,warung,ruko,apartemen,minimarket,perpustakaan,rumah_sederhana"), objs: split("gelas_kopi,sepeda,payung,buku,tanaman_pot,radio_tua,lampu_berdiri,koran,kue_ulang_tahun"), look: "natural light, warna pastel hangat, kamera tripod diam", music: "lo-fi beat + gitar lembut", triggers: split("hujan deras menahan semua orang di {place},pelanggan tetap berhenti datang tiba-tiba,{obj} mengingatkan pada hari yang indah,tetangga baru pindah ke sebelah,hari terakhir {place} buka"), goals: split("menikmati hari sederhana yang berarti,menyampaikan terima kasih yang tertunda,menjaga tradisi kecil,memulai kembali dari nol,berdamai dengan rutinitas") },
  { name: "Olahraga", mood: "bersemangat", themes: split("tropis,modern,senja,malam"), locs: split("gym,sma,sd,dojo,panggung"), objs: split("bola,ring_basket,gawang,barbel,samsak,ring_tinju,trofi,trophy_juara,matras,treadmill"), look: "slow motion, keringat & debu, kamera rendah heroik", music: "drum line + brass heroik", triggers: split("tim underdog lolos ke final tanpa pelatih,{obj} dipakai pada pertandingan terakhir sang legenda,cedera memaksa sang atlet bangkit lagi,rival lama kembali ke {place},dana klub dipotong sebulan sebelum turnamen"), goals: split("memenangkan final demi {place},membuktikan diri di depan rival,melatih tim agar kompak,kembali bertanding setelah cedera,mengibarkan nama kampung halaman") },
  { name: "Musikal", mood: "meriah", themes: split("neon,mewah,vintage,pastel"), locs: split("panggung,studio_tv,kafe,sma,museum,studio_film"), objs: split("gitar,piano,drum_set,keyboard_musik,mikrofon_standing,speaker,lampu_sorot,panggung_kecil,kotak_musik,radio_tua"), look: "lampu sorot berwarna, asap panggung, kamera crane menyapu", music: "lagu orisinal berirama pop-rock", triggers: split("pertunjukan malam ini kehilangan {obj},band bubar tepat sebelum audisi,lagu lama menjadi viral tiba-tiba,listrik padam di tengah konser,penyanyi utama hilang suara"), goals: split("tampil sempurna di panggung terbesar,menyatukan kembali band,menulis lagu penutup yang tepat,membuktikan bakat pada juri,mengumpulkan dana lewat konser amal") },
  { name: "Parodi Satir", mood: "sarkas", themes: split("pastel,vintage,neon,korporat"), locs: split("kantor,pencakar_langit,pengadilan,studio_tv,mall,bank"), objs: split("megafon,mesin_arkade,robot,trofi,tahta,mahkota,hadiah,balon,printer,galon"), look: "warna terlalu cerah, framing teatrikal, zoom cepat", music: "fanfare palsu + efek komikal", triggers: split("rapat penting dihadiri robot yang salah,{obj} dinobatkan sebagai karyawan terbaik,sidang berubah jadi kontes bakat,presenter berita terjebak dalam siaran langsung,aplikasi baru memerintah semua orang di {place}"), goals: split("menghentikan kebodohan sebelum bocor ke media,menyelamatkan reputasi perusahaan,memenangkan penghargaan tanpa kerja,mengungkap bahwa atasan adalah robot,keluar dari rapat tanpa akhir") },
  { name: "Animasi Keluarga", mood: "menghibur", themes: split("pastel,tropis,mistis,mewah"), locs: split("sd,ladang,villa,rumah_sederhana,museum,kafe,mall"), objs: split("balon,hadiah,kue_ulang_tahun,robot,drone,ayunan,bola,kuas,globe,tenda"), look: "palet permen, bentuk bulat, cahaya lembut tanpa bayangan keras", music: "orkestra riang + glockenspiel", triggers: split("{obj} ternyata bisa berbicara,anak-anak menemukan pintu rahasia di {place},robot kecil tersesat dan butuh teman,pesta ulang tahun hampir kacau,hewan peliharaan membawa surat dari luar angkasa"), goals: split("membawa teman baru pulang dengan selamat,menyelamatkan pesta tepat waktu,belajar berbagi dengan semua,menemukan arti keberanian,menyatukan seluruh kampung") },
  { name: "Sains & Penemuan", mood: "penuh rasa ingin tahu", themes: split("modern,korporat,neon,klasik"), locs: split("laboratorium,observatorium,kampus,museum,markas_rahasia"), objs: split("mikroskop,rak_tabung,teleskop,kristal,tabung_spesimen,hologram,robot,kerangka,globe,komputer"), look: "cahaya biru dingin, close-up alat presisi, rak fokus", music: "marimba minimalis + synth halus", triggers: split("percobaan dengan {obj} menghasilkan sesuatu yang tak terduga,data sensor di {place} menunjukkan pola mustahil,dana riset dipotong menjelang penemuan,spesimen langka hilang dari {place},rumus lama ditemukan di buku catatan kakek"), goals: split("mempublikasikan penemuan sebelum dicuri,membuktikan teori kepada skeptis,menyelamatkan spesimen terakhir,menyelesaikan rumus tepat waktu,mengungkap kebenaran di balik data") },
  { name: "Perang & Heroik", mood: "heroik", themes: split("industrial,lapuk,malam,senja"), locs: split("polsek,pelabuhan,stasiun,bandara,pondok,proyek"), objs: split("tameng,bendera_tiang,megafon,kompas,peta_gulung,jeruji,kotak_p3k,senter,motor,tangga"), look: "warna kusam, debu & asap, handheld", music: "brass rendah + snare halus", triggers: split("pos terakhir di {place} dikepung,pasokan terputus dan hanya tersisa {obj},radio menerima pesan terakhir komandan,penduduk sipil terjebak di {place},jembatan harus dipertahankan sampai fajar"), goals: split("mengevakuasi seluruh warga,mempertahankan pos sampai bantuan tiba,mengantar pesan penting menembus garis lawan,menyelamatkan rekan yang terluka,mengibarkan bendera di puncak") },
  { name: "Kuliner & Bisnis", mood: "menggugah selera", themes: split("nusantara,mewah,vintage,modern"), locs: split("restoran,kafe,warung,pasar,hotel,ruko"), objs: split("kompor,panci,oven,talenan,meja_saji,gerobak_bakso,mesin_kopi,wine_rack,etalase_kue,kasir"), look: "macro makanan beruap, cahaya hangat samping, warna kaya", music: "bossa nova + perkusi dapur", triggers: split("kritikus kuliner terkenal datang tanpa pemberitahuan,resep rahasia keluarga hilang bersama {obj},pesanan katering 500 porsi datang mendadak,pesaing membuka tepat di seberang {place},{place} nyaris bangkrut di bulan terakhir"), goals: split("menyajikan hidangan terbaik malam ini,mengembalikan resep warisan,memenangkan kompetisi memasak,menyelamatkan usaha keluarga,mencapai bintang pertama") },
  { name: "Detektif Anak", mood: "seru & misterius", themes: split("pastel,senja,modern,klasik"), locs: split("sd,perpustakaan,museum,rumah_sederhana,pasar,kafe"), objs: split("senter,peta_gulung,kompas,kunci_antik,buku,sepeda,tas_sekolah,kamera_foto,papan_bukti,koran"), look: "warna segar, sudut rendah ala mata anak, gerak lincah", music: "gitar jenaka + glockenspiel", triggers: split("{obj} milik penjaga sekolah hilang,kucing kampung menghilang bersama kunci {place},surat petunjuk terselip di buku perpustakaan,suara aneh terdengar dari {place} setiap sore,festival kampung terancam sabotase"), goals: split("menemukan pelaku sebelum bel berbunyi,memecahkan teka-teki sandi,membuktikan teman tidak bersalah,mengembalikan {obj} ke pemiliknya,menyelamatkan festival bersama-sama") },
];

export const GENRE_COUNT = GENRES.length;
export const STORY_COUNT = 10000;

const NAMES = split("Rani,Bayu,Sari,Dimas,Kirana,Raka,Nadia,Fajar,Laras,Arga,Mira,Teguh,Intan,Galih,Salsa,Bimo,Citra,Rizky,Dewi,Anton,Maya,Joko,Putri,Wawan,Tika,Hendra,Ayu,Rudi,Nova,Eko,Tari,Surya,Lestari,Damar,Wulan,Yudha,Ratna,Satria,Melati,Prabu");
const TIMES = split("malam Jumat Kliwon,subuh berkabut,hari hujan deras,senja yang sunyi,pagi pertama bulan baru,tengah hari yang terik,malam pemadaman listrik,akhir pekan panjang,menjelang pergantian tahun,hari ulang tahun kota");
const DEADLINES = split("matahari terbit,pukul dua belas malam,peluit terakhir,pintu ditutup,hujan reda,pengumuman diumumkan,sirene berbunyi,batas waktu seminggu,bulan purnama,kereta terakhir berangkat,lonceng berbunyi tiga kali,baterai terakhir habis");
const ANTAGONISTS = split("atasan yang licik,kolektor barang antik yang obsesif,tetangga yang terlalu ingin tahu,pesaing lama yang dendam,sindikat berjubah rapi,penjaga yang menyimpan rahasia,mantan rekan yang berkhianat,pejabat yang menutup-nutupi,bayangan tanpa wajah,kembaran yang tak pernah diakui,robot yang salah diprogram,orang kepercayaan yang diam-diam serakah");
const TWISTS = split("ternyata sang tokoh sendiri yang memulai semuanya,{obj} hanyalah umpan untuk mengalihkan perhatian,korban ternyata dalang yang berpura-pura,semua kejadian berulang dalam satu hari yang sama,sekutu terdekat adalah {antag},{place} ternyata dibangun di atas rahasia lama,bukti terpenting sudah ada di saku sejak awal,pemilik asli {obj} adalah orang yang paling tak terduga,penonton sadar itu hanya set film di dalam film,musuh dan sahabat bertukar peran di menit terakhir,pesan misterius dikirim oleh diri sang tokoh di masa depan,semua orang di {place} bersekongkol,hadiah terbesar justru berupa kehilangan,sang tokoh ternyata berada di dalam mimpi orang lain,{antag} ternyata hanya ingin pulang");
const ADJ = split("Terakhir,Tersembunyi,Berbisik,Bernyala,Terlarang,Hilang,Kembar,Abadi,Rahasia,Sunyi,Ajaib,Retak,Tengah Malam,Merah,Berdebu,Emas,Berkedip,Tak Bernama");
const NOUN_PLACE = (ti2: number, tp: number) => `${LOC_TYPES[tp].name.split(" ").slice(0, 3).join(" ")}`.replace(/\s+·.*/, "") + (ti2 >= 0 ? "" : "");

function hash(n: number, k: number) {
  let x = (n + 1) * 2654435761 + k * 40503 + 0x9e3779b9;
  x ^= x >>> 15;
  x = Math.imul(x, 2246822519);
  x ^= x >>> 13;
  x = Math.imul(x, 3266489917);
  x ^= x >>> 16;
  return x >>> 0;
}
const pick = <T,>(a: T[], n: number, k: number) => a[hash(n, k) % a.length];

export interface StoryIdea {
  n: number; // 0..9999
  no: string;
  title: string;
  genre: number;
  mood: string;
  prof: number;
  type: number;
  theme: number;
  view: "ext" | "int";
  objects: string[]; // 3 id properti
  finish: number;
  logline: string;
  twist: string;
  look: string;
  music: string;
  shots: string[];
  minutes: number;
  hero: string;
}

const cache = new Map<number, StoryIdea>();

export function storyAt(index: number): StoryIdea {
  const n = ((index % STORY_COUNT) + STORY_COUNT) % STORY_COUNT;
  const hit = cache.get(n);
  if (hit) return hit;
  const gi = n % GENRES.length;
  const prof = Math.floor(n / GENRES.length) % PROFESSIONS.length;
  const tier = Math.floor(n / (GENRES.length * PROFESSIONS.length)); // 0..4
  const G = GENRES[gi];
  const P = PROFESSIONS[prof];
  const typeId = pick(G.locs, n, 1);
  const type = li(typeId);
  const theme = ti(pick(G.themes, n, 2));
  const validObjs = G.objs.filter((o) => PROPS[o]);
  const o1 = pick(validObjs, n, 3);
  let o2 = pick(validObjs, n, 4);
  if (o2 === o1) o2 = validObjs[(validObjs.indexOf(o1) + 1) % validObjs.length];
  const profProps = P.props.filter((o) => PROPS[o] && o !== o1 && o !== o2);
  const o3 = profProps.length ? pick(profProps, n, 5) : pick(validObjs, n, 6);
  const finish = hash(n, 7) % FINISHES.length;
  const hero = pick(NAMES, n, 8);
  const place = LOC_TYPES[type].name;
  const obj = propName(o1).toLowerCase();
  const obj2 = propName(o2).toLowerCase();
  const antag = pick(ANTAGONISTS, n, 9);
  const fill = (s: string) => s.replace(/\{obj\}/g, obj).replace(/\{place\}/g, place.toLowerCase()).replace(/\{antag\}/g, antag);
  const trig = fill(pick(G.triggers, n + tier, 10));
  const goal = fill(pick(G.goals, n + tier * 3, 11)).split(" sebelum ")[0];
  const when = pick(TIMES, n, 12);
  const dead = pick(DEADLINES, n, 13);
  const twist = fill(pick(TWISTS, n + tier * 7, 14));
  const tpl = (hash(n, 15) + tier) % 5;
  const profName = P.name.toLowerCase();
  const logline = [
    `${hero}, seorang ${profName}, pada ${when} di ${place.toLowerCase()} mengalami kejadian ini: ${trig}. Dengan ${obj2} di tangan, ia harus ${goal} sebelum ${dead}.`,
    `Saat ${when}, ${trig} di ${place.toLowerCase()}. ${hero} sang ${profName} terseret ke dalam masalah, dan satu-satunya harapannya adalah ${obj2} — ia harus ${goal} sebelum ${dead}, sambil menghadapi ${antag}.`,
    `${hero} hanyalah ${profName} biasa, sampai ${trig}. Kini ${antag} mengejarnya; ia harus ${goal} sebelum ${dead}.`,
    `Di ${place.toLowerCase()}, ${when}: ${trig}. ${hero} (${profName}) dan ${obj2} menjadi kunci untuk ${goal} — waktunya hanya sampai ${dead}.`,
    `${antag} bergerak diam-diam. ${hero}, ${profName} yang tak pernah mencari masalah, mendapati ${trig}. Untuk ${goal}, ia hanya punya waktu hingga ${dead}.`,
  ][tpl];
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  const titles = [
    `${propName(o1)} ${pick(ADJ, n, 16)}`,
    `Rahasia ${place}`,
    `${P.name} Terakhir di ${place}`,
    `Malam ${propName(o1)}`,
    `${hero} dan ${propName(o1)}`,
    `Misteri ${propName(o2)} di ${place}`,
    `Ketika ${propName(o1)} Berbicara`,
    `${place} ${pick(ADJ, n, 17)}`,
  ];
  const title = titles[hash(n, 18) % titles.length];
  const view: "ext" | "int" = hash(n, 19) % 3 === 0 ? "ext" : "int";
  const locLabel = `${place} · ${THEMES[theme].name}`;
  const idea: StoryIdea = {
    n,
    no: "#" + String(n + 1).padStart(5, "0"),
    title,
    genre: gi,
    mood: G.mood,
    prof,
    type,
    theme,
    view,
    objects: [o1, o2, o3],
    finish,
    logline: cap(logline),
    twist: cap(twist),
    look: G.look,
    music: G.music,
    shots: [
      `Establishing — eksterior ${locLabel}, ${THEMES[theme].dark ? "malam/low-key" : "siang/high-key"}`,
      `Wide interior — ${P.name} ${hero} memasuki ${place.toLowerCase()}`,
      `Medium — ${hero} memegang ${propName(P.hold || o3).toLowerCase()}, kostum ${P.name}`,
      `Close-up insert — ${propName(o1)} (${FINISHES[finish]})`,
      `Reveal — ${twist}`,
    ],
    minutes: 3 + (hash(n, 20) % 8) * (tier + 1) * 2,
    hero,
  };
  void NOUN_PLACE;
  cache.set(n, idea);
  return idea;
}

let allCache: StoryIdea[] | null = null;
export function allStories(): StoryIdea[] {
  if (!allCache) {
    allCache = [];
    // urutan tampil diacak merata (bijektif) agar daftar beragam; nomor ide tetap tetap
    for (let i = 0; i < STORY_COUNT; i++) allCache.push(storyAt((i * 4999 + 1) % STORY_COUNT));
  }
  return allCache;
}
