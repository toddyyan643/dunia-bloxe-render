import * as THREE from "three";
import { box, mat, type Character } from "@/anim/character";
import { LOC_TYPES, THEMES } from "./locations";

/* ============================================================
 *  100 PROFESI — seragam, atribut, latar kerja & properti
 * ============================================================ */

export interface Profession {
  id: string;
  name: string;
  cat: string;
  shirt: string;
  pants: string;
  accent: string;
  head: string;
  outfit: string; // token dipisah "+"
  type: number; // index LOC_TYPES
  theme: number; // index THEMES
  hold: string;
  props: string[];
}

const li = (id: string) => Math.max(0, LOC_TYPES.findIndex((t) => t.id === id));
const ti = (id: string) => Math.max(0, THEMES.findIndex((t) => t.id === id));

// [nama, kategori, kemeja, celana, aksen, topi, atribut, tempat, tema, dipegang, properti]
type Row = [string, string, string, string, string, string, string, string, string, string, string];
const ROWS: Row[] = [
  /* Kesehatan */
  ["Dokter Umum", "Kesehatan", "#f4f4f4", "#3a4a6a", "#2a8ab0", "none", "coat+ls+steto+badge", "rumah_sakit", "modern", "stetoskop", "ranjang_rs,monitor_ekg,tiang_infus,rak_obat,kotak_p3k"],
  ["Perawat", "Kesehatan", "#8ad0d8", "#8ad0d8", "#ffffff", "nurse", "badge", "klinik", "modern", "clipboard", "ranjang_rs,kursi_roda,tiang_infus,timbangan"],
  ["Dokter Bedah", "Kesehatan", "#2a8a8a", "#2a8a8a", "#2a8a8a", "surgcap", "mask+ls", "rumah_sakit", "korporat", "jarum_suntik_prop", "lampu_operasi,ranjang_rs,monitor_ekg,tiang_infus"],
  ["Dokter Gigi", "Kesehatan", "#f4f4f4", "#3a6a8a", "#8ad0e0", "none", "coat+ls+mask", "klinik", "modern", "senter", "kursi_gigi,rak_obat,timbangan"],
  ["Apoteker", "Kesehatan", "#f4f4f4", "#4a4a5a", "#3a9a5a", "none", "coat+ls+badge", "klinik", "modern", "kotak_p3k", "rak_obat,kasir,galon"],
  ["Paramedis Ambulans", "Kesehatan", "#d9441a", "#2a2d34", "#ffd23a", "cap", "vest+badge", "rumah_sakit", "modern", "kotak_p3k", "ambulans,kursi_roda,ranjang_rs"],
  ["Radiografer", "Kesehatan", "#4a8aa8", "#3a4a5a", "#ffffff", "none", "badge+coat+ls", "rumah_sakit", "korporat", "clipboard", "mesin_xray,monitor_ekg,timbangan"],
  ["Dokter Hewan", "Kesehatan", "#3a9a6a", "#3a4a5a", "#ffffff", "none", "coat+steto", "klinik", "pastel", "stetoskop", "kandang_burung,timbangan,kotak_p3k,akuarium"],
  ["Psikolog", "Kesehatan", "#8a7ab8", "#3a3a4a", "#e8d8a8", "none", "ls+badge", "kantor", "modern", "buku", "sofa,lampu_berdiri,tanaman_pot,jam_pasir,rak_buku"],
  ["Peneliti Medis", "Kesehatan", "#f4f4f4", "#2a2d34", "#3ad8ff", "none", "coat+ls+goggles", "laboratorium", "korporat", "mikroskop", "rak_tabung,tabung_spesimen,komputer,mikroskop"],
  /* Pendidikan */
  ["Guru SD", "Pendidikan", "#5a8ac0", "#3a3a4a", "#ffd23a", "none", "tie+ls", "sd", "pastel", "buku", "papan_tulis,bangku_murid,globe,peta_dunia,lonceng"],
  ["Guru SMA", "Pendidikan", "#e8e4d8", "#3a4a5a", "#b3262e", "none", "tie+ls", "sma", "modern", "clipboard", "papan_tulis,bangku_murid,loker,layar_proyektor"],
  ["Dosen", "Pendidikan", "#5a4a3a", "#2a2d34", "#d4af37", "none", "suit+ls", "kampus", "klasik", "laptop", "podium,papan_tulis,rak_buku,bangku_murid"],
  ["Pustakawan", "Pendidikan", "#7a4a6a", "#3a3a4a", "#d8d0b0", "none", "ls+badge+glasses", "perpustakaan", "klasik", "buku", "rak_buku,meja_kerja,globe,buku_tumpuk,jam_kakek"],
  ["Kepala Sekolah", "Pendidikan", "#2a3a5a", "#2a3a5a", "#d4af37", "none", "suit+ls", "sma", "korporat", "clipboard", "bendera_tiang,meja_kerja,kursi_kantor,trofi"],
  ["Guru Olahraga", "Pendidikan", "#2a6ac0", "#2a2d34", "#ffffff", "cap", "whistle", "sma", "tropis", "bola", "gawang,ring_basket,matras,bola"],
  ["Guru Seni", "Pendidikan", "#d98a3a", "#3a3a4a", "#e84a4a", "beret", "apron", "sd", "pastel", "kuas", "easel,patung_marmer,vas_bunga,buku_tumpuk"],
  ["Guru Kimia", "Pendidikan", "#f4f4f4", "#3a4a5a", "#3af", "none", "coat+ls+goggles", "laboratorium", "modern", "rak_tabung", "rak_tabung,mikroskop,tabung_spesimen,kerangka"],
  /* Hukum & keamanan */
  ["Polisi", "Keamanan", "#3a4a7a", "#232a3e", "#d4af37", "police", "badge+ls+belt", "polsek", "modern", "tongkat_polisi", "mobil_polisi,borgol,tameng,papan_bukti,bendera_tiang"],
  ["Detektif", "Keamanan", "#8a6a4a", "#3a3a3a", "#c8a86a", "fedora", "coat+tie+ls", "polsek", "noir", "senter", "papan_bukti,meja_kerja,mesin_ketik,telepon_kuno,peta_gulung"],
  ["Hakim", "Hukum", "#16161c", "#16161c", "#ffffff", "none", "robe+collar", "pengadilan", "klasik", "palu_hakim", "podium,palu_hakim,timbangan_keadilan,rak_buku,bendera_tiang"],
  ["Jaksa Penuntut", "Hukum", "#2a2a34", "#2a2a34", "#b3262e", "none", "suit+ls", "pengadilan", "klasik", "clipboard", "podium,meja_kerja,rak_buku,timbangan_keadilan"],
  ["Pengacara", "Hukum", "#3a3a4a", "#3a3a4a", "#8a1a22", "none", "suit+ls", "pengadilan", "mewah", "tas_kerja", "meja_marmer,rak_buku,tas_kerja,timbangan_keadilan"],
  ["Sipir Penjara", "Keamanan", "#4a4e56", "#2a2d34", "#d4af37", "police", "badge+ls+belt", "penjara", "noir", "borgol", "jeruji,ranjang_susun,tameng,kerucut"],
  ["Satpam", "Keamanan", "#2a3a2a", "#1c241c", "#ffd23a", "cap", "badge+ls+belt", "kantor", "korporat", "senter", "kerucut,tameng,meja_kerja,komputer"],
  ["Tentara", "Keamanan", "#5a6a3a", "#4a5a2a", "#2a3a1a", "helmet", "belt+ls+badge", "pondok", "mistis", "senter", "tenda,api_unggun,kompas,peta_gulung"],
  ["Pemadam Kebakaran", "Keamanan", "#c8a02a", "#2a2d34", "#ffd23a", "fire", "vest+ls+belt", "damkar", "modern", "pemadam_tabung", "mobil_damkar,tangga,selang_gulung,pemadam_tabung"],
  ["Agen Rahasia", "Keamanan", "#1a1a20", "#1a1a20", "#b3262e", "none", "suit+ls+shades", "markas_rahasia", "neon", "koper", "meja_hacker,peta_dunia_digital,brankas,portal"],
  ["Polisi Lalu Lintas", "Keamanan", "#e8e4d0", "#3a3a4a", "#d4af37", "police", "badge+ls+vest", "polsek", "tropis", "kerucut", "kerucut,mobil_polisi,megafon,lampu_jalan"],
  ["Tim SAR", "Keamanan", "#e8661a", "#2a2d34", "#ffffff", "helmet", "vest+ls+belt", "pelabuhan", "senja", "megafon", "perahu,jaring,kotak_p3k,kompas,tangga"],
  /* Kuliner */
  ["Koki", "Kuliner", "#f4f4f4", "#3a3a4a", "#ffffff", "chef", "apron+ls", "restoran", "mewah", "sendok_masak", "kompor,panci,oven,talenan,meja_saji"],
  ["Barista", "Kuliner", "#5a4a3a", "#2a2d34", "#3a2a1a", "cap", "apron", "kafe", "vintage", "gelas_kopi", "mesin_kopi,bar_counter,gelas_kopi,etalase_kue"],
  ["Pelayan Restoran", "Kuliner", "#f4f4f4", "#1c1c22", "#b3262e", "none", "vest+tie+ls", "restoran", "klasik", "gelas_kopi", "meja_makan,kursi,bar_counter,wine_rack"],
  ["Pedagang Bakso", "Kuliner", "#e8e4d8", "#3a4a6a", "#d33", "bandana", "apron", "pasar", "nusantara", "sendok_masak", "gerobak_bakso,panci,kursi"],
  ["Patissier", "Kuliner", "#f6d0e0", "#3a3a4a", "#f08ac0", "chef", "apron+ls", "kafe", "pastel", "kue_ulang_tahun", "etalase_kue,oven,kue_ulang_tahun,hadiah"],
  ["Bartender", "Kuliner", "#1c1c22", "#1c1c22", "#b3262e", "none", "vest+tie+ls", "restoran", "noir", "gelas_kopi", "bar_counter,wine_rack,mesin_arkade,lampu_neon"],
  ["Pemilik Warung", "Kuliner", "#c86a8a", "#5a4a3a", "#f4f4f4", "none", "apron", "warung", "nusantara", "sendok_masak", "etalase_kue,kompor,panci,kulkas,tungku_kayu"],
  ["Kasir Minimarket", "Kuliner", "#2a6ac0", "#2a2d34", "#e8a81a", "cap", "vest+badge", "minimarket", "modern", "buku", "kasir,rak_toko,galon,kulkas"],
  /* Konstruksi & industri */
  ["Insinyur Sipil", "Konstruksi", "#e8e4d8", "#4a5a6a", "#f0b81a", "hardhat", "vest+ls", "proyek", "modern", "peta_gulung", "crane,mixer_semen,bata_tumpuk,helm_proyek"],
  ["Tukang Bangunan", "Konstruksi", "#c8a02a", "#3a4a6a", "#f0b81a", "hardhat", "overalls", "proyek", "sederhana", "palu", "bata_tumpuk,mixer_semen,gerobak,kotak_perkakas"],
  ["Arsitek", "Konstruksi", "#3a3a4a", "#2a2d34", "#e8d8a8", "none", "tie+ls+glasses", "kantor", "modern", "peta_gulung", "easel,meja_kerja,laptop,peta_gulung"],
  ["Montir Mobil", "Industri", "#2a5a8a", "#2a5a8a", "#e8a81a", "cap", "overalls+tools", "bengkel", "industrial", "kunci_inggris", "mobil,dongkrak,ban,kotak_perkakas,mesin_bor"],
  ["Pandai Besi", "Industri", "#6a4a3a", "#3a3a3a", "#8a8e96", "bandana", "apron+tools", "bengkel", "nusantara", "palu", "landasan,tungku_kayu,pedang_replika,drum_minyak"],
  ["Tukang Las", "Industri", "#6a6a3a", "#4a4a2a", "#ffa81a", "weld", "overalls+gloves", "pabrik", "industrial", "tabung_gas", "tabung_gas,pipa,roda_gigi,genset"],
  ["Operator Forklift", "Industri", "#e8a81a", "#2a2d34", "#ffffff", "hardhat", "vest", "gudang", "modern", "clipboard", "forklift,palet,peti_kayu,kardus"],
  ["Operator Derek", "Konstruksi", "#e8661a", "#3a3a4a", "#ffffff", "hardhat", "vest+ls", "proyek", "senja", "megafon", "crane,palet,bata_tumpuk"],
  ["Teknisi Listrik", "Industri", "#3a5a8a", "#2a2d34", "#ffd23a", "hardhat", "vest+tools+ls", "pabrik", "modern", "kunci_inggris", "tiang_listrik,genset,kotak_perkakas,tangga"],
  ["Buruh Pabrik", "Industri", "#5a7a9a", "#3a4a5a", "#ffd23a", "hardhat", "overalls", "pabrik", "industrial", "kunci_inggris", "roda_gigi,pipa,drum_minyak,palet,forklift"],
  ["Penjahit", "Industri", "#c8a0d0", "#3a3a4a", "#e84a8a", "none", "apron+tape", "ruko", "vintage", "gunting", "mesin_jahit,lemari,cermin_besar,kardus"],
  ["Tukang Kayu", "Industri", "#c89a60", "#4a3a2a", "#8a5a35", "cap", "apron+tools", "bengkel", "nusantara", "palu", "meja_kerja,mesin_bor,peti_kayu,kotak_perkakas"],
  /* Transportasi */
  ["Pilot", "Transportasi", "#f4f4f4", "#1c2a4a", "#d4af37", "pilot", "epaulet+tie+ls", "bandara", "korporat", "tas_kerja", "koper,peta_dunia_digital,kasir,troli"],
  ["Pramugari", "Transportasi", "#3a5aa0", "#3a5aa0", "#d33", "beret", "scarf+badge+ls", "bandara", "modern", "koper", "koper,troli,bangku_taman,tanaman_pot"],
  ["Masinis Kereta", "Transportasi", "#3a4a6a", "#2a2d34", "#ffd23a", "cap", "vest+ls+badge", "stasiun", "vintage", "senter", "jam_kakek,bangku_taman,koper,kotak_pos"],
  ["Kapten Kapal", "Transportasi", "#f4f4f4", "#1c2a4a", "#d4af37", "pilot", "epaulet+tie+ls", "pelabuhan", "senja", "kompas", "perahu,kontainer,kompas,peta_gulung,jaring"],
  ["Kurir Paket", "Transportasi", "#e8661a", "#2a2d34", "#ffffff", "cap", "backpack+vest", "ruko", "modern", "kardus", "kardus,motor,troli,peti_kayu"],
  ["Pengemudi Ojek Online", "Transportasi", "#2a9a4a", "#2a2d34", "#ffffff", "helmet", "backpack+ls", "ruko", "malam", "payung", "motor,lampu_jalan,kerucut,kotak_pos"],
  ["Petugas Darat Bandara", "Transportasi", "#e8a81a", "#2a2d34", "#ffffff", "helmet", "vest+headset", "bandara", "senja", "megafon", "kerucut,koper,troli,megafon"],
  /* Bisnis & kantor */
  ["Bankir", "Bisnis", "#1c2a4a", "#1c2a4a", "#d4af37", "none", "suit+ls", "bank", "mewah", "tumpukan_uang", "brankas,tumpukan_uang,kasir,koper,meja_marmer"],
  ["Manajer Kantor", "Bisnis", "#4a5a6a", "#2a2d34", "#b3262e", "none", "tie+ls+badge", "kantor", "korporat", "laptop", "meja_kerja,kursi_kantor,komputer,printer,galon"],
  ["CEO", "Bisnis", "#16161c", "#16161c", "#d4af37", "none", "suit+ls", "pencakar_langit", "korporat", "tas_kerja", "meja_marmer,sofa_chesterfield,peta_dunia_digital,brankas,patung_marmer"],
  ["Akuntan", "Bisnis", "#8a9ab0", "#2a2d34", "#3a3a4a", "none", "tie+ls+glasses", "kantor", "modern", "laptop", "meja_kerja,komputer,brankas,tumpukan_uang"],
  ["Resepsionis Hotel", "Bisnis", "#7a1a2a", "#1c1c22", "#d4af37", "none", "vest+badge+ls", "hotel", "mewah", "koper", "kasir,koper,vas_emas,sofa_chesterfield,karpet_merah"],
  ["Pedagang Pasar", "Bisnis", "#c8a060", "#5a4a3a", "#3a8a4a", "none", "apron", "pasar", "nusantara", "payung", "padi,jerami,peti_kayu,gerobak,kasir"],
  ["Agen Properti", "Bisnis", "#2a3a5a", "#2a3a5a", "#d4af37", "none", "suit+ls+badge", "rumah_mewah", "mewah", "kunci_antik", "kunci_antik,peta_gulung,vas_emas,mobil_sport"],
  /* Teknologi & sains */
  ["Programmer", "Teknologi", "#3a3a4a", "#2a2d34", "#3aff9a", "headset", "hoodie+glasses", "kantor", "neon", "laptop", "meja_hacker,komputer,server_rack,galon"],
  ["Hacker", "Teknologi", "#1c1c22", "#16161c", "#3aff6a", "hood", "ls+shades", "markas_rahasia", "neon", "laptop", "meja_hacker,server_rack,peta_dunia_digital,hologram"],
  ["Ilmuwan", "Sains", "#f4f4f4", "#2a2d34", "#3af", "none", "coat+ls+goggles", "laboratorium", "neon", "rak_tabung", "rak_tabung,tabung_spesimen,hologram,kristal,robot"],
  ["Astronom", "Sains", "#2a3a6a", "#2a2d34", "#ffd23a", "none", "scarf+ls", "observatorium", "malam", "teleskop", "teleskop,globe,papan_misteri,komputer,kompas"],
  ["Astronot", "Sains", "#f4f4f4", "#e8e8ee", "#d33", "astro", "belt+ls+badge", "markas_rahasia", "korporat", "roket_mini", "roket_mini,hologram,mesin_waktu,portal"],
  ["Teknisi Robot", "Sains", "#e8a81a", "#3a3a4a", "#ffffff", "cap", "overalls+goggles", "laboratorium", "neon", "kunci_inggris", "robot,drone,kotak_perkakas,hologram"],
  ["Ahli Geologi", "Sains", "#a88a5a", "#5a4a2a", "#f0b81a", "hardhat", "vest+backpack+ls", "pondok", "tropis", "kompas", "batu,kristal,kompas,peta_gulung,tenda"],
  /* Media & hiburan */
  ["Sutradara Film", "Film & Media", "#2a2d34", "#2a2d34", "#e8d8a8", "beret", "scarf+ls", "studio_film", "modern", "megafon", "kursi_sutradara,kamera_film,clapperboard,megafon,lampu_studio"],
  ["Kameramen", "Film & Media", "#3a3a3a", "#2a2d34", "#ffd23a", "cap", "vest+headset", "studio_film", "industrial", "kamera_foto", "kamera_film,dolly_rail,lampu_studio,reflektor"],
  ["Aktor", "Film & Media", "#16161c", "#16161c", "#b3262e", "none", "suit+ls", "studio_film", "klasik", "topeng", "clapperboard,lampu_studio,layar_hijau,kursi_sutradara,reflektor"],
  ["Penyiar Berita TV", "Film & Media", "#8a1a3a", "#2a2d34", "#ffffff", "none", "suit+ls+badge", "studio_tv", "korporat", "mic_wawancara", "kamera_film,lampu_studio,meja_kerja,peta_dunia_digital"],
  ["Jurnalis", "Film & Media", "#6a7a5a", "#3a3a4a", "#ffd23a", "cap", "vest+badge+ls", "studio_tv", "noir", "mic_wawancara", "mic_wawancara,kamera_foto,koran,mesin_ketik"],
  ["Fotografer", "Film & Media", "#3a3a3a", "#2a2d34", "#ffffff", "cap", "vest+bag", "museum", "klasik", "kamera_foto", "kamera_foto,reflektor,lampu_studio,easel"],
  ["Gitaris Band", "Hiburan", "#8a1a2a", "#16161c", "#d4af37", "none", "ls+scarf", "panggung", "neon", "gitar", "drum_set,speaker,keyboard_musik,lampu_sorot"],
  ["Penyanyi", "Hiburan", "#c82a8a", "#2a2d34", "#ffd23a", "none", "ls+badge", "panggung", "neon", "mikrofon_standing", "mikrofon_standing,speaker,panggung_kecil,lampu_sorot"],
  ["Pelukis", "Seni", "#e8e4d8", "#3a3a4a", "#e84a4a", "beret", "apron", "museum", "klasik", "kuas", "easel,patung_marmer,lukisan,vas_bunga"],
  ["DJ", "Hiburan", "#16161c", "#16161c", "#3ad8ff", "headset", "ls", "panggung", "neon", "mikrofon_standing", "speaker,speaker,keyboard_musik,lampu_neon"],
  ["Penata Rias", "Film & Media", "#f0a0c0", "#3a3a4a", "#ffffff", "none", "apron+badge", "studio_film", "pastel", "kuas", "cermin_besar,meja_kerja,lampu_studio,vas_bunga"],
  ["Sound Engineer", "Film & Media", "#2a2d34", "#2a2d34", "#3aff9a", "headset", "ls+badge", "studio_film", "neon", "boom_mic", "boom_mic,speaker,keyboard_musik,komputer"],
  /* Olahraga */
  ["Pesepak Bola", "Olahraga", "#d33a2a", "#ffffff", "#ffffff", "none", "jersey", "sma", "tropis", "bola", "gawang,bola,bendera_tiang,trofi"],
  ["Petinju", "Olahraga", "#b02a2a", "#2a2d34", "#ffd23a", "none", "gloves+belt", "gym", "malam", "trofi", "ring_tinju,samsak,trophy_juara,speaker"],
  ["Atlet Angkat Besi", "Olahraga", "#2a2d34", "#2a2d34", "#d4af37", "none", "belt", "gym", "industrial", "barbel", "barbel,matras,trophy_juara,galon"],
  ["Pelatih Silat", "Olahraga", "#f4f4f4", "#f4f4f4", "#16161c", "none", "gi+belt", "dojo", "nusantara", "pedang_replika", "matras,samsak,trophy_juara,lukisan"],
  ["Atlet Renang", "Olahraga", "#2a8ac8", "#2a8ac8", "#ffffff", "cap", "goggles", "villa", "tropis", "kompas", "kolam_renang,kursi,trophy_juara,galon"],
  /* Alam, budaya & petualangan */
  ["Petani", "Alam", "#a8c05a", "#5a4a2a", "#c8a84a", "caping", "overalls", "ladang", "tropis", "cangkul", "padi,jerami,cangkul,orang_sawah,kincir"],
  ["Nelayan", "Alam", "#2a5a8a", "#3a4a5a", "#e8a81a", "caping", "vest+ls", "pelabuhan", "tropis", "jaring", "perahu,jaring,peti_kayu,kontainer"],
  ["Pramuka", "Alam", "#8a6a3a", "#8a6a3a", "#d33", "beret", "scarf+badge+ls", "pondok", "tropis", "kompas", "tenda,api_unggun,kompas,bendera_tiang"],
  ["Arkeolog", "Alam", "#a89060", "#5a4a2a", "#6a4a22", "safari", "vest+backpack+ls", "museum", "lapuk", "peta_gulung", "peta_gulung,kunci_antik,peti_harta,tengkorak,pedang_replika"],
  ["Pemburu Hantu", "Seram", "#2a2d34", "#1c1c22", "#3aff6a", "hood", "backpack+headset", "terbengkalai", "berkabut", "senter", "boneka_seram,cermin_retak,kotak_musik,kursi_goyang,kandelar"],
  ["Penyihir", "Fantasi", "#4a2a7a", "#2a1a4a", "#ffd23a", "witch", "robe+collar", "kastil", "mistis", "tongkat_sihir", "kuali,bola_kristal,buku_tua,tongkat_sihir,kandelar"],
  ["Raja / Ratu", "Fantasi", "#8a1a22", "#2a1a1a", "#d4af37", "crown", "robe+cape", "kastil", "mewah", "mahkota", "tahta,karpet_merah,pilar_marmer,peti_harta,kandelar"],
  ["Ksatria", "Fantasi", "#8a8e96", "#4a4e56", "#d4af37", "helmet", "armor+cape", "kastil", "gotik", "pedang_replika", "tameng,pedang_replika,tahta,kandelar"],
  ["Tukang Kebun", "Alam", "#6a9a4a", "#5a4a2a", "#e8d070", "safari", "apron+gloves", "rumah_mewah", "tropis", "cangkul", "tanaman_pot,pohon_kecil,semak,bangku_taman,vas_bunga"],
  ["Penjaga Museum", "Budaya", "#3a4a3a", "#2a2d34", "#d4af37", "cap", "badge+ls+belt", "museum", "mewah", "senter", "patung_marmer,vas_emas,mahkota,kunci_antik,lukisan"],
  ["Penari Tradisional", "Budaya", "#c8322a", "#d4af37", "#d4af37", "crown", "sash+cape", "joglo", "nusantara", "payung", "lukisan,vas_bunga,lampu_berdiri,karpet"],
  ["Dukun Kampung", "Budaya", "#2a2a2a", "#2a2a2a", "#e8e4d8", "bandana", "sash+robe", "pondok", "mistis", "lentera", "lentera,lilin,kuali,bola_kristal,tengkorak"],
];

export const PROFESSIONS: Profession[] = ROWS.map((r, i) => ({
  id: "p" + i,
  name: r[0],
  cat: r[1],
  shirt: r[2],
  pants: r[3],
  accent: r[4],
  head: r[5],
  outfit: r[6],
  type: li(r[7]),
  theme: ti(r[8]),
  hold: r[9],
  props: r[10].split(","),
}));
export const PROF_COUNT = PROFESSIONS.length;
export const PROF_CATS = Array.from(new Set(PROFESSIONS.map((p) => p.cat)));

/* ---------------- memakaikan seragam ---------------- */
function add<T extends THREE.Object3D>(p: THREE.Object3D, o: T, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): T {
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  p.add(o);
  return o;
}
const B = (p: THREE.Object3D, w: number, h: number, d: number, c: string, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, r = 0.06) => add(p, box(w, h, d, c, r), x, y, z, rx, ry, rz);
function S(p: THREE.Object3D, r: number, c: string, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), mat(c, 0.55));
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  return add(p, m, x, y, z);
}
function CY(p: THREE.Object3D, r: number, h: number, c: string, x: number, y: number, z: number, rx = 0, rz = 0, rt = r, seg = 18) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, r, h, seg), mat(c, 0.55));
  m.castShadow = true;
  return add(p, m, x, y, z, rx, 0, rz);
}
function CN(p: THREE.Object3D, r: number, h: number, c: string, x: number, y: number, z: number, rx = 0, rz = 0, seg = 16) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat(c, 0.55));
  m.castShadow = true;
  return add(p, m, x, y, z, rx, 0, rz);
}
const dark = (c: string, k = 0.6) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();

export function dressCharacter(c: Character, p: Profession, showHat = true) {
  const T = c.torso;
  const H = c.head;
  const toks = p.outfit.split("+");
  const has = (t: string) => toks.includes(t);
  const a = p.accent;
  const sleeveCol = has("coat") ? "#f4f4f4" : has("robe") ? dark(p.shirt, 0.9) : p.shirt;

  if (has("ls") || has("coat") || has("suit") || has("robe")) {
    for (const arm of c.arms) {
      B(arm.s, 0.44, 0.7, 0.5, sleeveCol, 0, -0.3, 0, 0, 0, 0, 0.14);
      B(arm.e, 0.36, 0.62, 0.42, sleeveCol, 0, -0.26, 0, 0, 0, 0, 0.12);
      if (has("coat")) B(arm.e, 0.38, 0.1, 0.44, a, 0, -0.5, 0);
    }
  }
  if (has("coat")) {
    B(T, 1.32, 1.28, 0.74, "#f6f6f2", 0, 0.62, 0, 0, 0, 0, 0.14);
    B(T, 0.06, 1.2, 0.05, "#d0d0ca", 0, 0.62, 0.38);
    for (const s of [1, -1]) {
      B(T, 0.24, 0.5, 0.06, "#ffffff", s * 0.27, 1.22, 0.36, 0, 0, s * 0.4);
      B(T, 0.28, 0.3, 0.05, "#e8e8e2", s * 0.38, 0.45, 0.38);
    }
    B(c.hips, 1.32, 1.3, 0.72, "#f6f6f2", 0, -0.55, 0, 0, 0, 0, 0.1);
    B(c.hips, 0.05, 1.25, 0.05, "#d0d0ca", 0, -0.55, 0.37);
  }
  if (has("suit")) {
    B(T, 1.3, 1.26, 0.72, p.shirt, 0, 0.62, 0, 0, 0, 0, 0.14);
    B(T, 0.3, 0.95, 0.05, "#f4f4f4", 0, 0.8, 0.37);
    for (const s of [1, -1]) B(T, 0.3, 0.7, 0.06, dark(p.shirt, 1.2), s * 0.28, 0.95, 0.38, 0, 0, s * -0.3);
    B(T, 0.16, 0.7, 0.05, a, 0, 0.82, 0.4);
    B(T, 0.22, 0.12, 0.06, a, 0, 1.14, 0.4);
    B(c.hips, 1.3, 0.5, 0.7, p.shirt, 0, -0.1, 0, 0, 0, 0, 0.1);
  }
  if (has("tie") && !has("suit")) {
    B(T, 0.16, 0.7, 0.05, a, 0, 0.8, 0.36);
    B(T, 0.22, 0.12, 0.06, a, 0, 1.14, 0.37);
  }
  if (has("apron")) {
    B(T, 1.0, 1.3, 0.06, a, 0, 0.55, 0.36);
    B(T, 0.7, 0.4, 0.07, dark(a, 0.85), 0, 0.3, 0.39);
    B(T, 0.1, 0.5, 0.06, a, 0.34, 1.35, 0.35);
    B(T, 0.1, 0.5, 0.06, a, -0.34, 1.35, 0.35);
    B(c.hips, 1.0, 0.7, 0.06, a, 0, -0.15, 0.36);
  }
  if (has("vest")) {
    for (const s of [1, -1]) B(T, 0.46, 1.1, 0.08, a, s * 0.3, 0.66, 0.37);
    B(T, 1.24, 1.0, 0.1, a, 0, 0.66, -0.36);
    for (const y of [0.4, 0.95]) B(T, 1.28, 0.12, 0.74, "#f2f2ee", 0, y, 0, 0, 0, 0, 0.02);
  }
  if (has("overalls")) {
    B(T, 0.8, 0.75, 0.07, p.pants, 0, 0.62, 0.36);
    for (const s of [1, -1]) B(T, 0.14, 0.9, 0.06, p.pants, s * 0.32, 1.06, 0.36);
    B(T, 0.2, 0.2, 0.05, dark(p.pants, 1.3), 0, 0.62, 0.4);
  }
  if (has("robe")) {
    B(T, 1.34, 1.3, 0.76, p.shirt, 0, 0.62, 0, 0, 0, 0, 0.14);
    B(c.hips, 1.5, 1.8, 0.86, p.shirt, 0, -0.75, 0, 0, 0, 0, 0.12);
    B(T, 0.2, 1.4, 0.06, a, 0, 0.55, 0.39);
  }
  if (has("collar")) {
    B(T, 1.0, 0.18, 0.6, "#f6f6f2", 0, 1.3, 0.05);
    B(T, 0.5, 0.6, 0.05, "#f6f6f2", 0, 1.0, 0.38);
  }
  if (has("cape")) {
    B(T, 1.4, 2.4, 0.09, a, 0, 0.1, -0.42, 0.06, 0, 0, 0.04);
    B(T, 1.5, 0.2, 0.7, a, 0, 1.3, -0.05);
  }
  if (has("armor")) {
    B(T, 1.3, 1.26, 0.74, "!#9aa0a8".slice(1), 0, 0.62, 0, 0, 0, 0, 0.16);
    B(T, 0.3, 0.3, 0.06, a, 0, 0.8, 0.4);
    for (const s of [1, -1]) {
      S(T, 0.38, "#aab0b8", s * 0.8, 1.2, 0, 1, 0.7, 1);
      B(c.hips, 0.5, 0.9, 0.6, "#8a8e96", s * 0.27, -0.55, 0);
    }
  }
  if (has("steto")) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 20, Math.PI * 1.6), mat("#18181c"));
    add(T, m, 0, 1.0, 0.34, 0, 0, Math.PI * 0.7);
    S(T, 0.1, "#9aa0a8", 0, 0.62, 0.4);
  }
  if (has("badge")) {
    B(T, 0.26, 0.3, 0.04, "#e8e8e2", -0.38, 0.88, 0.4);
    B(T, 0.2, 0.06, 0.05, a, -0.38, 0.94, 0.42);
    B(T, 0.14, 0.1, 0.05, "#d4af37", 0.36, 0.95, 0.4);
  }
  if (has("belt") || has("tools")) {
    B(T, 1.26, 0.18, 0.74, "#2a2420", 0, 0.12, 0, 0, 0, 0, 0.04);
    B(T, 0.24, 0.2, 0.06, "#d4af37", 0, 0.12, 0.39);
    if (has("tools")) {
      B(c.hips, 0.3, 0.4, 0.2, "#6a4a2a", 0.5, 0.0, 0.3);
      B(c.hips, 0.12, 0.9, 0.06, "#9aa0a8", -0.5, -0.1, 0.38, 0, 0, 0.1);
    } else B(c.hips, 0.3, 0.4, 0.2, "#2a2420", 0.5, 0.0, 0.3);
  }
  if (has("scarf")) {
    B(T, 1.0, 0.26, 0.76, a, 0, 1.3, 0, 0, 0, 0, 0.1);
    B(T, 0.26, 0.8, 0.06, a, 0.2, 0.9, 0.4);
  }
  if (has("hoodie")) {
    B(T, 1.0, 0.34, 0.8, p.shirt, 0, 1.34, -0.12, 0, 0, 0, 0.14);
    B(T, 0.9, 0.3, 0.06, dark(p.shirt, 0.85), 0, 0.2, 0.37);
  }
  if (has("epaulet")) {
    for (const s of [1, -1]) {
      B(T, 0.44, 0.08, 0.5, a, s * 0.7, 1.3, 0);
      B(T, 0.4, 0.04, 0.5, "#16161c", s * 0.7, 1.35, 0);
    }
    B(T, 0.3, 0.14, 0.05, a, 0.34, 0.9, 0.4);
  }
  if (has("backpack")) {
    B(T, 0.96, 1.1, 0.46, a, 0, 0.7, -0.55, 0, 0, 0, 0.14);
    B(T, 0.7, 0.4, 0.14, dark(a, 0.8), 0, 0.45, -0.83);
    for (const s of [1, -1]) B(T, 0.12, 1.0, 0.06, dark(a, 0.7), s * 0.34, 0.8, 0.36);
  }
  if (has("bag")) {
    B(T, 0.08, 1.5, 0.05, "#3a2a1a", 0, 0.65, 0.36, 0, 0, 0.7);
    B(c.hips, 0.7, 0.6, 0.3, "#4a3220", -0.7, -0.1, 0.1);
  }
  if (has("jersey")) {
    for (const s of [1, -1]) B(T, 0.08, 1.2, 0.68, a, s * 0.62, 0.66, 0, 0, 0, 0, 0.02);
    B(T, 0.62, 0.72, 0.04, a, 0, 0.7, 0.36);
    B(T, 0.14, 0.45, 0.05, p.shirt, -0.12, 0.7, 0.39);
    B(T, 0.3, 0.12, 0.05, p.shirt, 0.1, 0.9, 0.39);
    B(c.hips, 0.04, 0.8, 0.54, a, 0.48, -0.36, 0);
  }
  if (has("gi")) {
    for (const s of [1, -1]) B(T, 0.34, 1.0, 0.06, "#eeeeea", s * 0.2, 0.9, 0.37, 0, 0, s * -0.5);
    B(T, 1.26, 0.16, 0.74, a, 0, 0.1, 0, 0, 0, 0, 0.03);
    B(T, 0.14, 0.7, 0.06, a, 0.1, -0.2, 0.37);
  }
  if (has("gloves")) for (const arm of c.arms) S(arm.e, 0.34, has("overalls") ? "#6a4a2a" : "#b02a2a", 0, -0.7, 0.02, 1, 1, 1.05);
  if (has("whistle")) {
    B(T, 0.04, 0.7, 0.03, "#18181c", 0.1, 1.0, 0.36);
    S(T, 0.1, "#cfd2d8", 0.1, 0.68, 0.4);
  }
  if (has("tape")) {
    B(T, 0.12, 0.8, 0.04, "#f6e8a8", 0.3, 1.0, 0.37, 0, 0, 0.2);
    B(T, 0.12, 0.8, 0.04, "#f6e8a8", -0.3, 1.0, 0.37, 0, 0, -0.2);
  }
  if (has("headset")) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.05, 8, 24, Math.PI), mat("#18181c"));
    add(H, m, 0, 0.7, 0, 0, 0, 0);
    for (const s of [1, -1]) B(H, 0.18, 0.4, 0.4, "#18181c", s * 0.72, 0.68, 0.0, 0, 0, 0, 0.08);
    CY(H, 0.02, 0.8, "#18181c", 0.56, 0.4, 0.3, 0.9, 0.3);
    S(H, 0.07, "#222", 0.4, 0.15, 0.5);
  }
  if (has("glasses")) {
    for (const s of [1, -1]) {
      const m = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.028, 8, 20), mat("#18181c"));
      add(H, m, s * 0.23, 0.73, 0.575);
    }
    B(H, 0.1, 0.03, 0.03, "#18181c", 0, 0.76, 0.575, 0, 0, 0, 0.01);
  }
  if (has("shades")) {
    for (const s of [1, -1]) B(H, 0.4, 0.22, 0.05, "#101014", s * 0.23, 0.73, 0.575, 0, 0, 0, 0.05);
    B(H, 0.1, 0.05, 0.05, "#101014", 0, 0.78, 0.575);
  }
  if (has("goggles")) {
    B(H, 1.34, 0.08, 1.1, "#3a3a3a", 0, 1.1, 0, 0, 0, 0, 0.02);
    for (const s of [1, -1]) CY(H, 0.2, 0.14, "#3ad8ff", s * 0.28, 1.1, 0.58, Math.PI / 2, 0, 0.2);
  }
  if (has("mask")) {
    B(H, 0.95, 0.46, 0.07, "#8ad0e0", 0, 0.38, 0.575, 0, 0, 0, 0.04);
    for (const s of [1, -1]) B(H, 0.04, 0.3, 0.5, "#8ad0e0", s * 0.5, 0.4, 0.3);
  }

  /* ---- penutup kepala ---- */
  if (!showHat) return;
  const hc = p.head;
  const top = 1.3;
  const hat = a;
  const base = p.shirt;
  if (hc === "cap") {
    S(H, 0.78, base === "#f4f4f4" ? "#2a2d34" : dark(base, 0.9), 0, top + 0.1, -0.02, 1, 0.62, 1);
    B(H, 1.0, 0.08, 0.6, dark(base, 0.7), 0, top - 0.12, 0.72, 0.1);
    S(H, 0.1, hat, 0, top + 0.5, 0, 1, 0.5, 1);
  } else if (hc === "hardhat") {
    S(H, 0.82, hat === "#ffffff" || p.shirt === "#e8e4d8" ? "#f0b81a" : "#f0b81a", 0, top + 0.1, -0.02, 1, 0.7, 1.05);
    B(H, 1.5, 0.1, 1.5, "#f0b81a", 0, top - 0.04, 0.0, 0, 0, 0, 0.05);
    B(H, 0.2, 0.18, 1.2, "#e0a810", 0, top + 0.6, 0, 0, 0, 0, 0.05);
  } else if (hc === "chef") {
    CY(H, 0.62, 0.35, "#ffffff", 0, top + 0.1, -0.02);
    S(H, 0.74, "#ffffff", 0, top + 0.72, -0.02, 1, 0.85, 1);
    S(H, 0.4, "#ffffff", 0.45, top + 0.55, 0.1);
    S(H, 0.4, "#ffffff", -0.45, top + 0.55, -0.1);
  } else if (hc === "nurse") {
    B(H, 0.9, 0.34, 0.3, "#ffffff", 0, top + 0.1, 0.28, 0.2, 0, 0, 0.06);
    B(H, 0.3, 0.07, 0.04, "#d22a2a", 0, top + 0.12, 0.45, 0.2);
    B(H, 0.07, 0.3, 0.04, "#d22a2a", 0, top + 0.12, 0.45, 0.2);
  } else if (hc === "surgcap") {
    S(H, 0.8, a, 0, top + 0.05, -0.04, 1, 0.78, 1.05);
    B(H, 1.4, 0.3, 1.25, a, 0, top - 0.1, -0.04, 0, 0, 0, 0.12);
  } else if (hc === "police" || hc === "pilot") {
    const crown = hc === "pilot" ? "#f4f4f4" : dark(base, 0.85);
    B(H, 1.4, 0.5, 1.2, crown, 0, top + 0.28, -0.02, 0, 0, 0, 0.16);
    B(H, 1.44, 0.2, 1.24, hc === "pilot" ? "#16161c" : dark(base, 0.6), 0, top + 0.08, -0.02, 0, 0, 0, 0.05);
    B(H, 1.1, 0.07, 0.6, "#16161c", 0, top - 0.05, 0.72, 0.15);
    S(H, 0.13, "#d4af37", 0, top + 0.2, 0.62, 1, 1.1, 0.4);
  } else if (hc === "beret") {
    S(H, 0.82, a === "#ffffff" ? "#b3262e" : a, 0.14, top + 0.12, -0.04, 1.15, 0.35, 1.1);
    S(H, 0.08, a, 0.14, top + 0.34, -0.04);
  } else if (hc === "fire") {
    S(H, 0.84, "#e8c01a", 0, top + 0.1, -0.02, 1, 0.75, 1.05);
    B(H, 1.5, 0.1, 1.9, "#e8c01a", 0, top - 0.06, -0.3, 0.05, 0, 0, 0.05);
    B(H, 0.3, 0.5, 0.1, "#b3262e", 0, top + 0.25, 0.7, 0, 0, 0, 0.04);
    B(H, 0.16, 0.2, 1.4, "#e0b010", 0, top + 0.7, 0, 0, 0, 0, 0.05);
  } else if (hc === "helmet") {
    S(H, 0.85, p.shirt === "#5a6a3a" ? "#4a5a2a" : dark(base, 0.8), 0, top + 0.08, -0.02, 1, 0.78, 1.05);
    B(H, 1.5, 0.12, 1.3, dark(base, 0.7), 0, top - 0.1, -0.02, 0, 0, 0, 0.05);
  } else if (hc === "grad") {
    B(H, 1.6, 0.07, 1.6, "#16161c", 0, top + 0.28, 0, 0, 0.7, 0);
    B(H, 1.0, 0.2, 1.0, "#16161c", 0, top + 0.12, 0);
  } else if (hc === "bandana") {
    B(H, 1.46, 0.24, 1.22, a, 0, top - 0.1, -0.02, 0, 0, 0, 0.05);
    B(H, 0.3, 0.45, 0.1, a, 0.2, top - 0.3, -0.7, 0, 0, 0.3);
  } else if (hc === "hood") {
    B(H, 1.56, 0.4, 1.36, p.shirt, 0, top + 0.1, -0.05, 0, 0, 0, 0.16);
    B(H, 1.56, 1.4, 0.34, p.shirt, 0, 0.7, -0.68, 0, 0, 0, 0.14);
    for (const s of [1, -1]) B(H, 0.2, 1.1, 1.0, p.shirt, s * 0.8, 0.82, -0.05, 0, 0, 0, 0.08);
  } else if (hc === "crown") {
    CY(H, 0.6, 0.3, "#d4af37", 0, top + 0.12, 0);
    for (let i = 0; i < 6; i++) CN(H, 0.12, 0.4, "#d4af37", Math.cos((i / 6) * 6.283) * 0.55, top + 0.45, Math.sin((i / 6) * 6.283) * 0.55, 0, 0, 5);
    S(H, 0.08, "#d22", 0, top + 0.14, 0.6);
  } else if (hc === "astro") {
    S(H, 1.0, "#9fd6ef", 0, 0.68, 0.04, 1.02, 1.0, 1.0).material = new THREE.MeshStandardMaterial({ color: "#9fd6ef", transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.3, depthWrite: false });
    CY(H, 0.7, 0.2, "#f4f4f4", 0, -0.06, 0);
    B(H, 1.5, 0.12, 1.3, "#e8e8ee", 0, 0.1, 0, 0, 0, 0, 0.04);
  } else if (hc === "weld") {
    B(H, 1.5, 0.3, 1.3, "#2a2d34", 0, top, 0, 0, 0, 0, 0.1);
    B(H, 1.4, 1.0, 0.16, "#2a2d34", 0, top + 0.3, 0.65, -1.2, 0, 0, 0.08);
    B(H, 1.0, 0.3, 0.05, "#3aff9a", 0, top + 0.5, 0.78, -1.2);
  } else if (hc === "fedora") {
    B(H, 1.7, 0.1, 1.6, "#6a5a3a", 0, top, 0, 0, 0, 0.08, 0.05);
    B(H, 1.1, 0.55, 1.0, "#6a5a3a", 0, top + 0.28, 0, 0, 0, 0, 0.14);
    B(H, 1.12, 0.14, 1.02, "#2a2420", 0, top + 0.12, 0, 0, 0, 0, 0.05);
  } else if (hc === "caping") {
    CN(H, 1.35, 0.8, "#d8b84a", 0, top + 0.34, 0, 0, 0, 22);
  } else if (hc === "safari") {
    CY(H, 0.9, 0.08, "#c8a86a", 0, top - 0.02, 0, 0, 0, 1.0, 20);
    S(H, 0.7, "#c8a86a", 0, top + 0.08, 0, 1, 0.7, 1);
    CY(H, 0.74, 0.14, "#6a4a22", 0, top + 0.1, 0);
  } else if (hc === "witch") {
    CY(H, 1.1, 0.07, "#1a1030", 0, top - 0.02, 0, 0, 0, 1.1, 20);
    CN(H, 0.7, 1.7, "#1a1030", 0.05, top + 0.9, 0, 0, 0.12, 18);
    CY(H, 0.72, 0.16, a, 0, top + 0.12, 0);
  }
}
