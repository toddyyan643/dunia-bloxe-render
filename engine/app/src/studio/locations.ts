import * as THREE from "three";
import { buildProp, PROPS } from "./props";

/* ============================================================
 *  1000 LATAR = 50 jenis tempat × 20 tema
 *  Tiap latar punya tampilan EKSTERIOR dan INTERIOR.
 * ============================================================ */

type Roof = "gable" | "hip" | "flat" | "joglo" | "dome" | "saw" | "shed" | "hangar";

export interface LocType {
  id: string;
  name: string;
  cat: string;
  w: number;
  d: number;
  floors: number;
  roof: Roof;
  feats: string[];
  room: [number, number];
  kit: string[];
  sign: string;
}

const T = (id: string, name: string, cat: string, w: number, d: number, floors: number, roof: Roof, feats: string[], room: [number, number], kit: string[], sign = ""): LocType => ({ id, name, cat, w, d, floors, roof, feats, room, kit, sign });

export const LOC_TYPES: LocType[] = [
  T("rumah_sederhana", "Rumah Sederhana", "Hunian", 12, 9, 1, "gable", ["chimney", "fence", "porch"], [20, 14], ["sofa", "tv", "karpet", "lampu_berdiri", "rak_buku", "meja_makan", "kursi", "kulkas", "tanaman_pot", "jam_dinding", "lukisan", "kanvas_foto"]),
  T("rumah_mewah", "Rumah Mewah", "Hunian", 20, 11, 2, "hip", ["columns", "gate", "garage", "pool", "balcony"], [28, 18], ["sofa_chesterfield", "kandelar_kristal", "piano", "perapian", "lukisan", "karpet", "meja_marmer", "vas_emas", "patung_marmer", "tangga_melengkung", "tirai", "wine_rack", "pilar_marmer"]),
  T("mansion", "Mansion Klasik", "Hunian", 26, 12, 3, "hip", ["columns", "gate", "fountain", "clock", "balcony"], [32, 20], ["kandelar_kristal", "tangga_melengkung", "pilar_marmer", "karpet_merah", "jam_kakek", "patung_marmer", "lukisan", "perapian", "sofa_chesterfield", "vas_emas", "piano", "tirai", "kandelar"]),
  T("villa", "Villa Tepi Kolam", "Hunian", 18, 10, 2, "shed", ["pool", "balcony", "palm"], [26, 16], ["sofa", "tv", "karpet", "bar_counter", "tanaman_pot", "lukisan", "meja_marmer", "lampu_berdiri", "akuarium", "tirai"]),
  T("joglo", "Rumah Joglo Tradisional", "Hunian", 16, 12, 1, "joglo", ["porch", "lantern", "fence"], [24, 16], ["meja_makan", "kursi", "jam_kakek", "lemari", "tungku_kayu", "radio_tua", "vas_bunga", "lampu_berdiri", "karpet", "kanvas_foto", "tanaman_pot"]),
  T("apartemen", "Apartemen Tingkat", "Hunian", 16, 9, 6, "flat", ["balcony", "tank", "antenna"], [18, 13], ["sofa", "tv", "karpet", "kulkas", "meja_makan", "kursi", "tempat_tidur", "lemari", "tanaman_pot", "jam_dinding", "mesin_cuci"]),
  T("ruko", "Ruko Tiga Lantai", "Komersial", 12, 8, 3, "flat", ["shopfront", "awning", "sign", "antenna"], [18, 13], ["rak_toko", "kasir", "kursi", "meja_kerja", "lampu_neon", "galon", "tanaman_pot", "kardus", "troli"], "RUKO"),
  T("warung", "Warung Makan", "Komersial", 9, 7, 1, "shed", ["awning", "sign", "lantern"], [14, 11], ["meja_makan", "kursi", "kursi", "etalase_kue", "kompor", "panci", "kulkas", "radio_tua", "gelas_kopi", "jam_dinding"], "WARUNG"),
  T("minimarket", "Minimarket 24 Jam", "Komersial", 14, 9, 1, "flat", ["shopfront", "awning", "sign", "parking"], [20, 14], ["rak_toko", "rak_toko", "rak_toko", "kasir", "kulkas", "galon", "troli", "lampu_neon"], "24 JAM"),
  T("supermarket", "Supermarket", "Komersial", 24, 14, 1, "flat", ["shopfront", "sign", "parking", "cart"], [30, 20], ["rak_toko", "rak_toko", "rak_toko", "rak_toko", "kasir", "troli", "troli", "kulkas", "etalase_kue", "meja_saji"], "SUPERMARKET"),
  T("mall", "Pusat Perbelanjaan", "Komersial", 30, 14, 4, "flat", ["shopfront", "sign", "glasswall", "parking"], [34, 22], ["air_mancur", "bangku_taman", "tanaman_pot", "lampu_neon", "kasir", "rak_toko", "patung_marmer", "kandelar_kristal", "balon"], "MALL"),
  T("restoran", "Restoran Mewah", "Kuliner", 15, 10, 2, "hip", ["awning", "sign", "lantern", "columns"], [24, 16], ["meja_makan", "meja_makan", "kursi", "bar_counter", "wine_rack", "kandelar_kristal", "piano", "vas_bunga", "oven", "tirai"], "RESTO"),
  T("kafe", "Kafe Santai", "Kuliner", 11, 8, 1, "shed", ["awning", "sign", "porch", "terrace"], [17, 12], ["bar_counter", "mesin_kopi", "meja_makan", "kursi", "kursi", "tanaman_pot", "lampu_berdiri", "etalase_kue", "gitar", "gelas_kopi"], "CAFE"),
  T("hotel", "Hotel Bintang Lima", "Komersial", 24, 12, 8, "flat", ["columns", "sign", "glasswall", "fountain"], [30, 18], ["kandelar_kristal", "sofa_chesterfield", "karpet_merah", "meja_marmer", "vas_emas", "kasir", "pilar_marmer", "patung_marmer", "koper", "tanaman_pot", "lukisan"], "HOTEL"),
  T("kantor", "Gedung Kantor", "Perkantoran", 18, 10, 5, "flat", ["glasswall", "sign", "flagpole", "parking"], [26, 16], ["meja_kerja", "meja_kerja", "kursi_kantor", "kursi_kantor", "komputer", "printer", "galon", "rak_buku", "tanaman_pot", "layar_proyektor", "laptop", "tas_kerja"], "KANTOR"),
  T("pencakar_langit", "Gedung Pencakar Langit", "Perkantoran", 16, 16, 14, "flat", ["glasswall", "antenna", "helipad", "sign"], [30, 20], ["meja_kerja", "kursi_kantor", "peta_dunia_digital", "sofa_chesterfield", "meja_marmer", "tanaman_pot", "brankas", "komputer", "podium", "patung_marmer"], "TOWER"),
  T("sd", "Sekolah Dasar", "Pendidikan", 22, 8, 2, "gable", ["flagpole", "fence", "yard", "sign", "gate"], [24, 16], ["papan_tulis", "bangku_murid", "bangku_murid", "bangku_murid", "bangku_murid", "bangku_murid", "bangku_murid", "globe", "peta_dunia", "tas_sekolah", "lonceng", "buku_tumpuk"], "SD NEGERI"),
  T("sma", "SMA / Sekolah Menengah", "Pendidikan", 26, 9, 3, "flat", ["flagpole", "fence", "yard", "sign", "gate", "clock"], [26, 16], ["papan_tulis", "bangku_murid", "bangku_murid", "bangku_murid", "bangku_murid", "bangku_murid", "loker", "peta_dunia", "kerangka", "tas_sekolah", "layar_proyektor"], "SMA"),
  T("kampus", "Gedung Kampus", "Pendidikan", 26, 11, 4, "flat", ["columns", "sign", "flagpole", "clock", "yard"], [30, 20], ["papan_tulis", "bangku_murid", "bangku_murid", "bangku_murid", "bangku_murid", "laptop", "layar_proyektor", "podium", "rak_buku", "mikroskop"], "UNIVERSITAS"),
  T("perpustakaan", "Perpustakaan Megah", "Pendidikan", 20, 12, 2, "hip", ["columns", "clock", "sign", "yard"], [28, 18], ["rak_buku", "rak_buku", "rak_buku", "rak_buku", "meja_kerja", "kursi", "globe", "buku_tumpuk", "lampu_berdiri", "kandelar_kristal", "jam_kakek", "tangga_melengkung"], "PERPUSTAKAAN"),
  T("rumah_sakit", "Rumah Sakit", "Kesehatan", 26, 11, 5, "flat", ["redcross", "ambulance", "sign", "glasswall", "helipad"], [28, 18], ["ranjang_rs", "ranjang_rs", "tiang_infus", "monitor_ekg", "kursi_roda", "kotak_p3k", "rak_obat", "lampu_operasi", "timbangan", "mesin_xray"], "RUMAH SAKIT"),
  T("klinik", "Klinik Kesehatan", "Kesehatan", 14, 9, 2, "gable", ["redcross", "sign", "porch"], [20, 14], ["ranjang_rs", "meja_kerja", "kursi", "rak_obat", "timbangan", "kotak_p3k", "kursi_gigi", "tanaman_pot", "kursi_roda"], "KLINIK"),
  T("polsek", "Kantor Polisi", "Pelayanan", 17, 10, 2, "flat", ["sign", "flagpole", "policecar", "fence", "gate"], [24, 16], ["meja_kerja", "kursi_kantor", "papan_bukti", "komputer", "jeruji", "tameng", "borgol", "galon", "bendera_tiang", "kerucut"], "POLISI"),
  T("damkar", "Pos Pemadam Kebakaran", "Pelayanan", 20, 10, 2, "flat", ["garage", "sign", "firetruck", "siren"], [26, 16], ["mobil_damkar", "tangga", "pemadam_tabung", "selang_gulung", "tempat_tidur", "kotak_p3k", "meja_kerja", "kursi"], "DAMKAR"),
  T("pengadilan", "Gedung Pengadilan", "Pelayanan", 22, 12, 2, "flat", ["columns", "sign", "flagpole", "pediment"], [28, 18], ["podium", "palu_hakim", "timbangan_keadilan", "meja_kerja", "kursi", "bendera_tiang", "rak_buku", "meja_makan", "pilar_marmer", "lukisan"], "PENGADILAN"),
  T("penjara", "Lembaga Pemasyarakatan", "Pelayanan", 26, 10, 2, "flat", ["watchtower", "barbed", "bars", "gate", "sign"], [26, 16], ["jeruji", "jeruji", "ranjang_susun", "ranjang_susun", "wastafel", "kursi", "meja_makan", "papan_bukti", "borgol"], "LAPAS"),
  T("bank", "Bank Sentral", "Keuangan", 20, 11, 3, "flat", ["columns", "pediment", "sign", "flagpole"], [26, 16], ["brankas", "tumpukan_uang", "kasir", "kasir", "meja_kerja", "kursi", "komputer", "jam_dinding", "pilar_marmer", "koper", "sofa_chesterfield"], "BANK"),
  T("pabrik", "Pabrik Manufaktur", "Industri", 28, 14, 2, "saw", ["silos", "chimneys", "pipes", "fence", "sign"], [32, 20], ["roda_gigi", "pipa", "forklift", "palet", "kardus", "drum_minyak", "genset", "mesin_bor", "tabung_gas", "mixer_semen", "kotak_perkakas"], "PABRIK"),
  T("gudang", "Gudang Logistik", "Industri", 26, 14, 1, "shed", ["rollers", "pallets", "fence", "sign"], [32, 20], ["peti_kayu", "kardus", "palet", "forklift", "drum_minyak", "kontainer", "troli", "gerobak", "meja_kerja"], "GUDANG"),
  T("bengkel", "Bengkel Mobil", "Industri", 15, 10, 1, "shed", ["rollers", "sign", "tires"], [22, 15], ["mobil", "dongkrak", "kotak_perkakas", "ban", "mesin_bor", "meja_kerja", "drum_minyak", "tabung_gas", "landasan", "kunci_inggris"], "BENGKEL"),
  T("bandara", "Terminal Bandara", "Transportasi", 34, 12, 3, "hangar", ["glasswall", "runway", "plane", "sign", "tower"], [36, 22], ["koper", "bangku_taman", "kasir", "troli", "tanaman_pot", "layar_proyektor", "peta_dunia_digital", "kursi", "lampu_neon"], "BANDARA"),
  T("stasiun", "Stasiun Kereta", "Transportasi", 26, 10, 2, "hangar", ["tracks", "clock", "sign", "train"], [32, 18], ["bangku_taman", "jam_kakek", "kasir", "koper", "troli", "lampu_jalan", "tanaman_pot", "kotak_pos", "kursi"], "STASIUN"),
  T("studio_film", "Studio Film", "Hiburan", 26, 14, 1, "flat", ["sign", "hangarwall", "trailer", "light"], [34, 22], ["kamera_film", "lampu_studio", "lampu_studio", "boom_mic", "reflektor", "dolly_rail", "kursi_sutradara", "clapperboard", "layar_hijau", "panggung_kecil"], "STUDIO"),
  T("studio_tv", "Studio Televisi", "Hiburan", 22, 12, 2, "flat", ["sign", "antenna", "satellite", "glasswall"], [28, 18], ["kamera_film", "lampu_studio", "lampu_studio", "meja_kerja", "kursi", "layar_hijau", "mic_wawancara", "sofa", "peta_dunia_digital"], "TV"),
  T("museum", "Museum Nasional", "Budaya", 24, 12, 2, "flat", ["columns", "pediment", "sign", "yard"], [30, 20], ["patung_marmer", "lukisan", "lukisan", "jam_kakek", "kerangka", "peti_harta", "pedang_replika", "vas_emas", "tabung_spesimen", "peta_gulung", "mahkota", "kunci_antik"], "MUSEUM"),
  T("masjid", "Masjid Besar", "Ibadah", 20, 16, 1, "dome", ["minaret", "dome", "columns", "yard"], [28, 20], ["karpet_merah", "pilar_marmer", "kandelar_kristal", "podium", "rak_buku", "jam_dinding", "lampu_berdiri", "vas_bunga"], "MASJID"),
  T("gereja", "Gereja Katedral", "Ibadah", 16, 20, 2, "gable", ["steeple", "stained", "yard", "columns"], [28, 22], ["kandelar", "kandelar", "podium", "bangku_taman", "bangku_taman", "bangku_taman", "patung_malaikat", "karpet_merah", "lilin", "pilar_marmer", "kandelar_kristal"], "GEREJA"),
  T("laboratorium", "Laboratorium Sains", "Sains", 20, 10, 2, "flat", ["glasswall", "sign", "satellite", "tank"], [26, 17], ["mikroskop", "rak_tabung", "tabung_spesimen", "meja_kerja", "komputer", "kerangka", "robot", "hologram", "kristal", "kotak_p3k", "teleskop"], "LAB"),
  T("gym", "Pusat Kebugaran", "Olahraga", 20, 12, 1, "flat", ["sign", "glasswall", "parking"], [28, 18], ["barbel", "treadmill", "treadmill", "samsak", "matras", "ring_tinju", "trophy_juara", "galon", "speaker", "bangku_taman"], "GYM"),
  T("pasar", "Pasar Tradisional", "Komersial", 24, 12, 1, "shed", ["awning", "stalls", "lantern", "sign"], [30, 18], ["gerobak_bakso", "gerobak", "peti_kayu", "kardus", "padi", "jerami", "kasir", "kursi", "mesin_jahit", "payung", "tiang_listrik"], "PASAR"),
  T("terbengkalai", "Gedung Terbengkalai", "Seram", 20, 10, 3, "flat", ["broken", "vines", "fence", "graffiti"], [26, 17], ["kursi_goyang", "sarang_laba", "kereta_bayi", "cermin_retak", "tempat_tidur", "nisan", "lentera", "boneka_seram", "kotak_musik", "tengkorak"], ""),
  T("kastil", "Kastil Kuno", "Seram", 24, 14, 3, "hip", ["towers", "gate", "moat", "banners"], [34, 22], ["tahta", "karpet_merah", "kandelar", "kandelar", "pilar_marmer", "perapian", "patung_malaikat", "peti_harta", "pedang_replika", "tameng", "mahkota", "lukisan"], ""),
  T("pondok", "Pondok di Hutan", "Alam", 10, 8, 1, "gable", ["chimney", "woodpile", "forest", "porch"], [16, 12], ["tempat_tidur", "tungku_kayu", "meja_makan", "kursi", "lentera", "peta_gulung", "lemari", "karpet", "kompas", "senter"], ""),
  T("dojo", "Dojo Padepokan Bela Diri", "Budaya", 18, 11, 1, "joglo", ["porch", "lantern", "yard", "gate"], [24, 16], ["matras", "matras", "samsak", "pedang_replika", "lukisan", "karpet", "lampu_berdiri", "trophy_juara"], "DOJO"),
  T("observatorium", "Observatorium Bintang", "Sains", 14, 14, 2, "dome", ["dome", "satellite", "yard"], [22, 16], ["teleskop", "komputer", "meja_kerja", "peta_dunia_digital", "kursi_kantor", "globe", "papan_misteri", "kompas"], "OBSERVATORIUM"),
  T("markas_rahasia", "Markas Rahasia", "Fiksi", 22, 12, 2, "flat", ["bunker", "antenna", "satellite", "barbed"], [30, 20], ["meja_hacker", "peta_dunia_digital", "papan_misteri", "server_rack", "server_rack", "hologram", "robot", "portal", "kristal", "mesin_waktu", "brankas"], ""),
  T("proyek", "Proyek Konstruksi", "Industri", 22, 12, 3, "flat", ["scaffold", "crane", "fence", "sign"], [28, 18], ["mixer_semen", "bata_tumpuk", "kotak_perkakas", "helm_proyek", "gerobak", "palet", "genset", "drum_minyak", "tangga", "mesin_bor"], "PROYEK"),
  T("ladang", "Ladang & Sawah", "Alam", 12, 8, 1, "gable", ["paddy", "hut", "forest"], [20, 14], ["jerami", "padi", "cangkul", "gerobak", "orang_sawah", "kincir", "peti_kayu", "kolam", "tungku_kayu", "tenda"], ""),
  T("pelabuhan", "Pelabuhan Kapal", "Transportasi", 28, 10, 2, "flat", ["dock", "containers", "crane", "sign"], [32, 20], ["kontainer", "peti_kayu", "perahu", "jaring", "forklift", "drum_minyak", "kardus", "palet", "megafon", "kompas"], "PELABUHAN"),
  T("panggung", "Panggung Konser", "Hiburan", 26, 12, 1, "flat", ["truss", "sign", "crowd", "light"], [34, 22], ["panggung_kecil", "drum_set", "gitar", "keyboard_musik", "speaker", "speaker", "mikrofon_standing", "lampu_sorot", "lampu_sorot", "mesin_arkade"], "KONSER"),
];

// ketersediaan prop pengganti (id tidak dikenal akan dilewati)
export const LOC_TYPE_COUNT = LOC_TYPES.length;

export interface Theme {
  id: string;
  name: string;
  wall: string;
  trim: string;
  roof: string;
  ground: string;
  sky: string;
  horizon: string;
  fog: [number, number];
  sun: string;
  sunI: number;
  hemiI: number;
  glass: string;
  glow: boolean;
  tags: string[];
  iWall: string;
  iFloor: string;
  iFloor2: string;
  floorPat: "planks" | "checker" | "tiles" | "concrete" | "carpet";
  wallPat: "plain" | "stripes" | "bricks" | "panel";
  light: string;
  lightI: number;
  dark: boolean;
  mood: string;
}

const TH = (id: string, name: string, mood: string, o: Omit<Theme, "id" | "name" | "mood">): Theme => ({ id, name, mood, ...o });

export const THEMES: Theme[] = [
  TH("mewah", "Mewah Emas", "mewah", { wall: "#efe6d2", trim: "#d4af37", roof: "#3a2a22", ground: "#7ab05a", sky: "#7fb6ee", horizon: "#e8f1fb", fog: [50, 120], sun: "#fff0d0", sunI: 2.0, hemiI: 1.6, glass: "#9fd0ea", glow: false, tags: ["trees", "gold", "lamps", "cars", "flowers"], iWall: "#e8dcc0", iFloor: "#f0ebe0", iFloor2: "#2a2a2e", floorPat: "checker", wallPat: "panel", light: "#ffe2b0", lightI: 130, dark: false }),
  TH("modern", "Modern Minimalis", "modern", { wall: "#e8eaec", trim: "#2a2d34", roof: "#4a4f58", ground: "#9ab88a", sky: "#8cc2f0", horizon: "#eef5fb", fog: [60, 130], sun: "#ffffff", sunI: 2.0, hemiI: 1.7, glass: "#7fb4d8", glow: false, tags: ["trees", "lamps"], iWall: "#eceeee", iFloor: "#c9c4ba", iFloor2: "#b8b2a6", floorPat: "planks", wallPat: "plain", light: "#fff4e0", lightI: 100, dark: false }),
  TH("klasik", "Klasik Eropa", "klasik", { wall: "#dccfb2", trim: "#f6f0e0", roof: "#6a3a34", ground: "#6fa352", sky: "#8ab8e6", horizon: "#f0e8d8", fog: [45, 110], sun: "#fff0d8", sunI: 1.8, hemiI: 1.5, glass: "#8ab0c8", glow: false, tags: ["trees", "lamps", "flowers", "gold"], iWall: "#d8c9a6", iFloor: "#7a4a2a", iFloor2: "#5a3418", floorPat: "planks", wallPat: "stripes", light: "#ffd9a0", lightI: 110, dark: false }),
  TH("nusantara", "Tradisional Nusantara", "tradisional", { wall: "#caa66a", trim: "#6a3a1a", roof: "#8a3a22", ground: "#7ab050", sky: "#86c4ee", horizon: "#f4ecd6", fog: [45, 110], sun: "#fff0c8", sunI: 1.9, hemiI: 1.6, glass: "#6a4a2a", glow: false, tags: ["palm", "lantern", "flowers", "trees"], iWall: "#b89060", iFloor: "#8a5a35", iFloor2: "#6a4220", floorPat: "planks", wallPat: "panel", light: "#ffcf86", lightI: 100, dark: false }),
  TH("industrial", "Industrial Loft", "industrial", { wall: "#9a5a44", trim: "#2a2d34", roof: "#4a4f58", ground: "#8a8a86", sky: "#a8c0d8", horizon: "#dfe4e8", fog: [40, 100], sun: "#ffe8d0", sunI: 1.6, hemiI: 1.4, glass: "#7a8a98", glow: false, tags: ["lamps", "cars"], iWall: "#9a5a44", iFloor: "#6a6a68", iFloor2: "#5a5a58", floorPat: "concrete", wallPat: "bricks", light: "#ffd8a0", lightI: 90, dark: false }),
  TH("neon", "Futuristik Neon", "cyberpunk", { wall: "#1c1a30", trim: "#3ad8ff", roof: "#14122a", ground: "#1a1826", sky: "#12082a", horizon: "#5a1a6a", fog: [20, 70], sun: "#9a8aff", sunI: 0.7, hemiI: 0.7, glass: "#3a8aff", glow: true, tags: ["neon", "lamps", "cars", "stars"], iWall: "#1c1a30", iFloor: "#14122a", iFloor2: "#241a44", floorPat: "tiles", wallPat: "panel", light: "#c06aff", lightI: 110, dark: true }),
  TH("berkabut", "Seram Berkabut", "horor", { wall: "#6a6e66", trim: "#3a3c38", roof: "#2a2c2a", ground: "#4a5242", sky: "#5a6a6a", horizon: "#8a9690", fog: [14, 62], sun: "#aabcb4", sunI: 0.6, hemiI: 0.7, glass: "#1a1c1a", glow: false, tags: ["dead", "fog", "crack", "moon", "crows"], iWall: "#5a5e56", iFloor: "#3a3228", iFloor2: "#2a241c", floorPat: "planks", wallPat: "stripes", light: "#a8c8b0", lightI: 55, dark: true }),
  TH("lapuk", "Terbengkalai Lapuk", "horor", { wall: "#8a8272", trim: "#5a5448", roof: "#4a4238", ground: "#7a7a56", sky: "#a8b0a8", horizon: "#d0cfc0", fog: [20, 80], sun: "#fff0d0", sunI: 1.3, hemiI: 1.1, glass: "#2a2e2a", glow: false, tags: ["crack", "vines", "dead", "crows"], iWall: "#8a8272", iFloor: "#5a4a3a", iFloor2: "#4a3c2c", floorPat: "planks", wallPat: "bricks", light: "#e8d8b0", lightI: 50, dark: true }),
  TH("merah", "Horor Bulan Darah", "horor", { wall: "#4a2a2c", trim: "#1c1012", roof: "#1c1012", ground: "#2a2020", sky: "#1a0508", horizon: "#6a1a1a", fog: [12, 58], sun: "#ff5a4a", sunI: 0.8, hemiI: 0.5, glass: "#c8322a", glow: true, tags: ["dead", "fog", "crack", "bloodmoon", "crows", "stars"], iWall: "#3a1c20", iFloor: "#241214", iFloor2: "#1a0c0e", floorPat: "tiles", wallPat: "stripes", light: "#ff4a3a", lightI: 70, dark: true }),
  TH("gotik", "Gotik Gelap", "gotik", { wall: "#35343c", trim: "#1c1a22", roof: "#16151c", ground: "#2e3a2e", sky: "#1c1a30", horizon: "#4a4a62", fog: [20, 85], sun: "#8a9aff", sunI: 0.9, hemiI: 0.8, glass: "#6a4ac8", glow: true, tags: ["dead", "moon", "fog", "stars", "crows", "gold"], iWall: "#2e2c36", iFloor: "#1c1a22", iFloor2: "#2e2c3a", floorPat: "checker", wallPat: "panel", light: "#b88aff", lightI: 80, dark: true }),
  TH("sederhana", "Kumuh Sederhana", "kumuh", { wall: "#b8a888", trim: "#7a6a52", roof: "#8a7a62", ground: "#9a9a82", sky: "#9ec0dc", horizon: "#e6e2d4", fog: [30, 90], sun: "#fff0d8", sunI: 1.7, hemiI: 1.4, glass: "#7a8a8a", glow: false, tags: ["trash", "lamps", "graffiti"], iWall: "#b8a888", iFloor: "#9a8a72", iFloor2: "#8a7a62", floorPat: "concrete", wallPat: "plain", light: "#ffe0a0", lightI: 60, dark: false }),
  TH("tropis", "Tropis Asri", "tropis", { wall: "#f0ead0", trim: "#3a8a5a", roof: "#c8643a", ground: "#5aa83a", sky: "#4aaef0", horizon: "#e0f4ff", fog: [60, 140], sun: "#fff6d0", sunI: 2.2, hemiI: 1.7, glass: "#6ac8e0", glow: false, tags: ["palm", "flowers", "trees"], iWall: "#f0e8c8", iFloor: "#c9a06a", iFloor2: "#a88050", floorPat: "planks", wallPat: "panel", light: "#fff0c0", lightI: 100, dark: false }),
  TH("salju", "Musim Dingin Salju", "dingin", { wall: "#e8ecf2", trim: "#8a6a4a", roof: "#f4f8fc", ground: "#f2f6fa", sky: "#c8d8ea", horizon: "#eef3f8", fog: [20, 90], sun: "#e8f0ff", sunI: 1.6, hemiI: 1.6, glass: "#ffd890", glow: true, tags: ["snow", "trees", "lamps"], iWall: "#e0d0b8", iFloor: "#8a5a35", iFloor2: "#6a4220", floorPat: "planks", wallPat: "panel", light: "#ffc880", lightI: 100, dark: false }),
  TH("senja", "Senja Hangat", "romantis", { wall: "#e8c8a0", trim: "#8a4a2a", roof: "#7a3a2a", ground: "#8a9a52", sky: "#ff9a5a", horizon: "#ffd8a0", fog: [40, 110], sun: "#ff9a4a", sunI: 2.0, hemiI: 1.1, glass: "#ffcf80", glow: true, tags: ["trees", "lamps", "flowers"], iWall: "#e0b890", iFloor: "#8a5a35", iFloor2: "#6a4220", floorPat: "planks", wallPat: "plain", light: "#ff9a4a", lightI: 100, dark: false }),
  TH("malam", "Malam Kota", "malam", { wall: "#4a4a5a", trim: "#8a8a9a", roof: "#2a2a34", ground: "#2a2a30", sky: "#0a0e24", horizon: "#2a3050", fog: [20, 80], sun: "#8a9aff", sunI: 0.7, hemiI: 0.7, glass: "#ffd070", glow: true, tags: ["lamps", "cars", "stars", "moon", "neon"], iWall: "#3a3a4a", iFloor: "#2a2a30", iFloor2: "#3a3a42", floorPat: "tiles", wallPat: "plain", light: "#ffd9a0", lightI: 90, dark: true }),
  TH("pastel", "Pastel Ceria", "ceria", { wall: "#f7d6e4", trim: "#ffffff", roof: "#a8d8f0", ground: "#a8e08a", sky: "#a8dcff", horizon: "#fff0f8", fog: [60, 140], sun: "#ffffff", sunI: 2.0, hemiI: 1.9, glass: "#bfe8ff", glow: false, tags: ["trees", "flowers", "balloons"], iWall: "#fbe4ee", iFloor: "#f4e8c8", iFloor2: "#e8d8b0", floorPat: "checker", wallPat: "stripes", light: "#fff4e0", lightI: 100, dark: false }),
  TH("korporat", "Kaca & Baja Korporat", "korporat", { wall: "#8aa8c0", trim: "#c8d4dc", roof: "#5a6a78", ground: "#aab4ba", sky: "#7ab4ec", horizon: "#e6f0f8", fog: [60, 140], sun: "#ffffff", sunI: 2.0, hemiI: 1.7, glass: "#4a88c0", glow: false, tags: ["lamps", "cars", "trees"], iWall: "#dfe6ea", iFloor: "#8a8f98", iFloor2: "#7a7f88", floorPat: "tiles", wallPat: "plain", light: "#f4f8ff", lightI: 110, dark: false }),
  TH("vintage", "Vintage 80-an", "retro", { wall: "#d8b48a", trim: "#3a7a7a", roof: "#8a4a3a", ground: "#8aa05a", sky: "#e8b48a", horizon: "#fbe8cc", fog: [40, 100], sun: "#ffd8a0", sunI: 1.7, hemiI: 1.3, glass: "#7ac0b8", glow: false, tags: ["lamps", "cars", "flowers"], iWall: "#d0a878", iFloor: "#8a5a35", iFloor2: "#5a3a22", floorPat: "checker", wallPat: "stripes", light: "#ffc880", lightI: 90, dark: false }),
  TH("noir", "Kriminal Noir", "noir", { wall: "#3a3c40", trim: "#6a6c72", roof: "#1c1d20", ground: "#26272a", sky: "#2a2c34", horizon: "#5a5c64", fog: [10, 60], sun: "#c8d0e0", sunI: 0.8, hemiI: 0.8, glass: "#e8c870", glow: true, tags: ["lamps", "rain", "fog", "cars"], iWall: "#34363a", iFloor: "#2a2a2c", iFloor2: "#1c1c1e", floorPat: "checker", wallPat: "stripes", light: "#ffd890", lightI: 70, dark: true }),
  TH("mistis", "Mistis Hutan Ajaib", "fantasi", { wall: "#7a8a6a", trim: "#c8b88a", roof: "#3a5a4a", ground: "#2e5a3a", sky: "#2a3a6a", horizon: "#8ac8b8", fog: [12, 65], sun: "#aaf0d8", sunI: 1.0, hemiI: 0.9, glass: "#aaf0ff", glow: true, tags: ["trees", "fireflies", "fog", "moon", "stars", "flowers"], iWall: "#5a6a50", iFloor: "#3a4a30", iFloor2: "#2a3a24", floorPat: "carpet", wallPat: "panel", light: "#9affd0", lightI: 80, dark: true }),
];

export const THEME_COUNT = THEMES.length;
export const LOC_COUNT = LOC_TYPES.length * THEMES.length; // 1000

export type LocView = "ext" | "int";
export interface LocSpec {
  type: number;
  theme: number;
  view: LocView;
}
export const locAt = (i: number) => {
  const n = ((i % LOC_COUNT) + LOC_COUNT) % LOC_COUNT;
  return { type: Math.floor(n / THEMES.length), theme: n % THEMES.length };
};
export const locIndex = (type: number, theme: number) => type * THEMES.length + theme;

/* ---------------- tekstur & material ---------------- */
const texCache = new Map<string, THREE.CanvasTexture>();
function canvasTex(key: string, draw: (c: CanvasRenderingContext2D, s: number) => void, rx = 1, ry = 1) {
  const k = `${key}|${rx}|${ry}`;
  let t = texCache.get(k);
  if (t) return t;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  draw(cv.getContext("2d")!, 256);
  t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  texCache.set(k, t);
  return t;
}
const shade = (c: string, k: number) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();
function floorTexture(pat: Theme["floorPat"], c1: string, c2: string, rx: number, ry: number) {
  return canvasTex(`f${pat}${c1}${c2}`, (g, s) => {
    g.fillStyle = c1;
    g.fillRect(0, 0, s, s);
    g.fillStyle = c2;
    g.strokeStyle = shade(c1, 0.6);
    g.lineWidth = 3;
    if (pat === "checker") {
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2) g.fillRect((x * s) / 4, (y * s) / 4, s / 4, s / 4);
    } else if (pat === "planks") {
      for (let i = 0; i < 6; i++) {
        g.fillStyle = i % 2 ? c1 : shade(c1, 0.88);
        g.fillRect(0, (i * s) / 6, s, s / 6);
        g.strokeRect(0, (i * s) / 6, s, s / 6);
        const o = (i * 61) % 200;
        g.beginPath();
        g.moveTo(o, (i * s) / 6);
        g.lineTo(o, ((i + 1) * s) / 6);
        g.stroke();
      }
    } else if (pat === "tiles") {
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
        g.fillStyle = (x + y) % 3 ? c1 : c2;
        g.fillRect((x * s) / 4 + 2, (y * s) / 4 + 2, s / 4 - 4, s / 4 - 4);
      }
    } else if (pat === "concrete" || pat === "carpet") {
      for (let i = 0; i < 1400; i++) {
        g.fillStyle = Math.random() > 0.5 ? c2 : shade(c1, 0.8);
        g.globalAlpha = 0.25;
        g.fillRect(Math.random() * s, Math.random() * s, pat === "carpet" ? 3 : 2, pat === "carpet" ? 3 : 2);
      }
      g.globalAlpha = 1;
    }
  }, rx, ry);
}
function wallTexture(pat: Theme["wallPat"], c1: string, c2: string, rx: number, ry: number) {
  return canvasTex(`w${pat}${c1}${c2}`, (g, s) => {
    g.fillStyle = c1;
    g.fillRect(0, 0, s, s);
    if (pat === "stripes") {
      g.fillStyle = shade(c1, 0.92);
      for (let i = 0; i < 8; i++) g.fillRect((i * s) / 4, 0, s / 8, s);
    } else if (pat === "bricks") {
      g.strokeStyle = shade(c1, 0.65);
      g.lineWidth = 3;
      for (let y = 0; y < 8; y++) {
        g.beginPath();
        g.moveTo(0, (y * s) / 8);
        g.lineTo(s, (y * s) / 8);
        g.stroke();
        for (let x = 0; x < 4; x++) {
          g.beginPath();
          g.moveTo(((x + (y % 2) * 0.5) * s) / 4, (y * s) / 8);
          g.lineTo(((x + (y % 2) * 0.5) * s) / 4, ((y + 1) * s) / 8);
          g.stroke();
        }
      }
    } else if (pat === "panel") {
      g.strokeStyle = shade(c1, 0.8);
      g.lineWidth = 5;
      g.strokeRect(22, 22, s - 44, s - 44);
      g.strokeStyle = shade(c1, 1.1);
      g.lineWidth = 2;
      g.strokeRect(34, 34, s - 68, s - 68);
    }
    void c2;
  }, rx, ry);
}
function groundTexture(c: string, rx: number, ry: number) {
  return canvasTex(`g${c}`, (g, s) => {
    g.fillStyle = c;
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 1800; i++) {
      g.fillStyle = Math.random() > 0.5 ? shade(c, 0.88) : shade(c, 1.12);
      g.globalAlpha = 0.5;
      g.fillRect(Math.random() * s, Math.random() * s, 3, 3);
    }
    g.globalAlpha = 1;
  }, rx, ry);
}
const signCache = new Map<string, THREE.CanvasTexture>();
function signTexture(text: string, bg: string, fg: string) {
  const key = text + bg + fg;
  let t = signCache.get(key);
  if (t) return t;
  const cv = document.createElement("canvas");
  cv.width = 1024;
  cv.height = 180;
  const g = cv.getContext("2d")!;
  g.fillStyle = bg;
  g.fillRect(0, 0, 1024, 180);
  g.fillStyle = fg;
  g.font = `900 ${text.length > 9 ? 96 : 118}px Arial, sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 512, 98);
  g.strokeStyle = fg;
  g.lineWidth = 10;
  g.strokeRect(8, 8, 1008, 164);
  t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  signCache.set(key, t);
  return t;
}

const mats = new Map<string, THREE.Material>();
function M(col: string): THREE.Material {
  let m = mats.get(col);
  if (!m) {
    if (col[0] === "*") {
      m = new THREE.MeshBasicMaterial({ color: col.slice(1), toneMapped: false });
      m.userData.outlineParameters = { visible: false };
    } else if (col[0] === "~") {
      m = new THREE.MeshStandardMaterial({ color: col.slice(1), transparent: true, opacity: 0.5, roughness: 0.1, metalness: 0.3 });
    } else m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 });
    mats.set(col, m);
  }
  return m;
}
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
function bx(p: THREE.Object3D, w: number, h: number, d: number, col: string | THREE.Material, x: number, y: number, z: number, ry = 0, rz = 0, shadow = true) {
  const m = new THREE.Mesh(boxGeo, typeof col === "string" ? M(col) : col);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  m.rotation.set(0, ry, rz);
  m.castShadow = shadow && !(typeof col === "string" && /^[*~]/.test(col));
  m.receiveShadow = true;
  p.add(m);
  return m;
}
function cyl(p: THREE.Object3D, r: number, h: number, col: string, x: number, y: number, z: number, seg = 16, rt = r) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, r, h, seg), M(col));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  p.add(m);
  return m;
}
function cone(p: THREE.Object3D, r: number, h: number, col: string, x: number, y: number, z: number, seg = 4, ry = Math.PI / 4) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), M(col));
  m.position.set(x, y, z);
  m.rotation.y = ry;
  m.castShadow = true;
  p.add(m);
  return m;
}
function sph(p: THREE.Object3D, r: number, col: string, x: number, y: number, z: number, sy = 1, detail = 2) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, detail), M(col));
  m.position.set(x, y, z);
  m.scale.y = sy;
  m.castShadow = true;
  p.add(m);
  return m;
}
const rnd = (seed: number) => {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
};

/* ---------------- hasil ---------------- */
export interface LocResult {
  group: THREE.Group;
  background: THREE.Color;
  fog: THREE.Fog;
  hemi: number;
  sun: { color: string; intensity: number; pos: [number, number, number] };
  cam: { pos: [number, number, number]; target: [number, number, number]; max: number };
  charZ: number;
  update: (t: number) => void;
  props: string[];
  info: { floors: number; w: number; d: number; lights: string };
}

function skyDome(g: THREE.Group, top: string, horizon: string, stars: boolean, seed: number) {
  const geo = new THREE.SphereGeometry(150, 24, 16);
  const col: number[] = [];
  const a = new THREE.Color(top);
  const b2 = new THREE.Color(horizon);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const k = Math.pow(Math.max(0, pos.getY(i) / 150), 0.6);
    const c2 = b2.clone().lerp(a, k);
    col.push(c2.r, c2.g, c2.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.userData.outlineParameters = { visible: false };
  m.material.userData.outlineParameters = { visible: false };
  g.add(m);
  if (stars) {
    const r = rnd(seed);
    const pts: number[] = [];
    for (let i = 0; i < 260; i++) {
      const th = r() * Math.PI * 2;
      const ph = r() * 1.2 + 0.1;
      pts.push(Math.cos(th) * Math.cos(ph) * 140, Math.sin(ph) * 140, Math.sin(th) * Math.cos(ph) * 140);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const sm = new THREE.PointsMaterial({ color: "#ffffff", size: 1.6, fog: false, sizeAttenuation: false });
    sm.userData.outlineParameters = { visible: false };
    const p = new THREE.Points(sg, sm);
    p.userData.outlineParameters = { visible: false };
    g.add(p);
  }
}

function tree(p: THREE.Object3D, x: number, z: number, s: number, th: Theme, palm = false) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  if (palm) {
    for (let i = 0; i < 6; i++) bx(g, 0.5, 1, 0.5, "#8a6a42", i * 0.12, 0.5 + i * 1, 0, 0, -i * 0.04);
    for (let i = 0; i < 7; i++) {
      const l = bx(g, 3.4, 0.12, 0.7, th.dark ? "#2a4a2a" : "#3f9a3a", Math.cos(i * 0.9) * 1.5 + 0.6, 6.3, Math.sin(i * 0.9) * 1.5, -i * 0.9, 0);
      l.rotation.z = -0.4;
    }
  } else {
    cyl(g, 0.35, 3, "#6b4a33", 0, 1.5, 0, 8);
    const greens = th.dark ? ["#2a4a2e", "#33563a", "#243f28"] : th.tags.includes("snow") ? ["#e4eef4", "#d4e2ea", "#2e5a3a"] : ["#4f8f3a", "#5da443", "#3f7c33"];
    for (let i = 0; i < 9; i++) sph(g, 1.1, greens[i % 3], Math.sin(i * 2.4) * 1.1, 3.6 + (i % 4) * 0.5, Math.cos(i * 2.4) * 1.0, 1, 0);
  }
  g.scale.setScalar(s);
  p.add(g);
}
function deadTree(p: THREE.Object3D, x: number, z: number, s: number) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  cyl(g, 0.4, 5, "#2e2620", 0, 2.5, 0, 6, 0.2);
  for (let i = 0; i < 7; i++) {
    const m = cyl(g, 0.12, 2.4 - (i % 3) * 0.4, "#2e2620", Math.cos(i * 1.5) * 0.6, 3.6 + (i % 3) * 0.6, Math.sin(i * 1.5) * 0.6, 5, 0.04);
    m.rotation.set(Math.sin(i * 1.5) * 1.0, 0, -Math.cos(i * 1.5) * 1.0);
  }
  g.scale.setScalar(s);
  p.add(g);
}
function streetLamp(p: THREE.Object3D, x: number, z: number, glow: boolean, col = "#ffe6a8") {
  cyl(p, 0.14, 6, "#2a2d34", x, 3, z, 8);
  bx(p, 1.1, 0.14, 0.2, "#2a2d34", x + 0.4, 6, z);
  bx(p, 0.6, 0.16, 0.4, "*" + col, x + 0.8, 5.9, z);
  void glow;
}
function carMesh(p: THREE.Object3D, x: number, z: number, ry: number, col: string) {
  const c = buildProp("mobil");
  c.position.set(x, 0, z);
  c.rotation.y = ry;
  p.add(c);
  c.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && col) {
      /* warna bawaan sudah cukup */
    }
  });
}

/* ---------------- EKSTERIOR ---------------- */
function buildExterior(type: LocType, th: Theme, seed: number): LocResult {
  const r = rnd(seed);
  const g = new THREE.Group();
  const FH = 4.6;
  const { w, d, floors } = type;
  const bh = floors * FH;
  const front = -3; // muka bangunan
  const cz = front - d / 2;
  const snow = th.tags.includes("snow");
  const stars = th.tags.includes("stars");
  skyDome(g, th.sky, th.horizon, stars, seed);

  // tanah
  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ map: groundTexture(th.ground, 60, 60), roughness: th.tags.includes("neon") ? 0.25 : 0.95, metalness: th.tags.includes("neon") ? 0.3 : 0 }));
  gnd.rotation.x = -Math.PI / 2;
  gnd.receiveShadow = true;
  gnd.material.userData.outlineParameters = { visible: false };
  g.add(gnd);
  // jalan & trotoar
  const road = new THREE.Mesh(new THREE.PlaneGeometry(300, 9), new THREE.MeshStandardMaterial({ color: th.dark ? "#1a1a1e" : "#4a4c52", roughness: 0.6 }));
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.02, 16);
  road.receiveShadow = true;
  road.material.userData.outlineParameters = { visible: false };
  g.add(road);
  for (let x = -60; x < 60; x += 6) bx(g, 3, 0.02, 0.25, th.dark ? "#9a9a8a" : "#ece6d0", x, 0.04, 16, 0, 0, false);
  bx(g, 300, 0.25, 4, th.tags.includes("snow") ? "#e8eef4" : "#b8b4aa", 0, 0.12, 9.5);
  bx(g, w + 8, 0.2, d + 5, th.tags.includes("snow") ? "#dfe6ee" : "#c4bfb2", 0, 0.1, cz + 1.2);

  const wallMat = new THREE.MeshStandardMaterial({ map: wallTexture(th.wallPat === "bricks" ? "bricks" : "plain", th.wall, th.trim, Math.max(1, w / 6), Math.max(1, bh / 6)), roughness: 0.85 });
  // badan bangunan
  const body = bx(g, w, bh, d, wallMat, 0, bh / 2, cz);
  void body;
  const glassCol = th.glow ? "*#ffd27a" : th.glass;
  const dim = th.glow ? "#3a4a6a" : th.glass;
  const glasswall = type.feats.includes("glasswall");
  const shop = type.feats.includes("shopfront");
  // jendela
  const cols = Math.max(2, Math.floor((w - 1) / (glasswall ? 2.4 : 3.6)));
  for (let f = 0; f < floors; f++) {
    for (let i = 0; i < cols; i++) {
      const x = -w / 2 + (w / cols) * (i + 0.5);
      if (f === 0 && Math.abs(x) < 2.2) continue;
      if (f === 0 && shop) continue;
      const y = f * FH + FH * 0.58;
      const ww = glasswall ? w / cols - 0.25 : 1.8;
      const hh = glasswall ? FH - 0.8 : 2.2;
      const lit = th.glow ? r() > 0.35 : true;
      bx(g, ww + 0.4, hh + 0.4, 0.14, th.trim, x, y, front + 0.04, 0, 0, false);
      bx(g, ww, hh, 0.18, lit ? glassCol : dim, x, y, front + 0.06, 0, 0, false);
      if (!glasswall) {
        bx(g, 0.1, hh, 0.22, th.trim, x, y, front + 0.1, 0, 0, false);
        bx(g, ww + 0.6, 0.18, 0.5, th.trim, x, y - hh / 2 - 0.1, front + 0.2, 0, 0, false);
      }
      if (type.feats.includes("bars")) for (let k = -2; k <= 2; k++) bx(g, 0.06, hh, 0.06, "#1a1a1a", x + k * (ww / 5), y, front + 0.2, 0, 0, false);
      if (th.tags.includes("crack") && r() > 0.55) bx(g, ww * 0.9, 0.2, 0.12, "#3a2a1c", x, y + (r() - 0.5), front + 0.2, 0, (r() - 0.5) * 0.6, false);
      if (type.feats.includes("balcony") && f > 0) {
        bx(g, ww + 1, 0.2, 1.4, th.trim, x, y - hh / 2 - 0.1, front + 0.7);
        bx(g, ww + 1, 0.8, 0.1, th.trim, x, y - hh / 2 + 0.4, front + 1.35, 0, 0, false);
      }
    }
    // pelat lantai
    bx(g, w + 0.5, 0.3, d + 0.5, th.trim, 0, (f + 1) * FH - 0.05, cz, 0, 0, false);
  }
  // pintu
  const dw = type.id === "gudang" || type.id === "bengkel" || type.id === "damkar" ? 5.5 : 2.4;
  const rollers = type.feats.includes("rollers") || type.feats.includes("garage") || type.feats.includes("siren");
  if (shop || glasswall) {
    bx(g, Math.min(w - 2, 10), 3.4, 0.16, "~#a8d8f0", 0, 1.9, front + 0.08, 0, 0, false);
    bx(g, Math.min(w - 2, 10) + 0.4, 0.35, 0.2, th.trim, 0, 3.7, front + 0.1, 0, 0, false);
  }
  if (rollers) {
    bx(g, dw + 0.5, 3.8, 0.2, th.trim, 0, 1.9, front + 0.06, 0, 0, false);
    for (let k = 0; k < 8; k++) bx(g, dw, 0.35, 0.2, k % 2 ? "#b8bcc2" : "#a8acb2", 0, 0.3 + k * 0.45, front + 0.12, 0, 0, false);
  } else {
    bx(g, 2.9, 3.9, 0.2, th.trim, 0, 1.95, front + 0.05, 0, 0, false);
    bx(g, 2.4, 3.6, 0.24, th.dark ? "#2a1a14" : "#6a3a1e", 0, 1.8, front + 0.08, 0, 0, false);
    bx(g, 0.14, 0.14, 0.3, "!#d4af37".slice(1), 0.9, 1.7, front + 0.25, 0, 0, false);
    for (let s2 = 0; s2 < 3; s2++) bx(g, 4 - s2 * 0.4, 0.2, 1.2 - s2 * 0.3, "#b0aa9c", 0, 0.1 + s2 * 0.1, front + 0.9 + s2 * 0.3 - 0.4, 0, 0, false);
  }
  if (th.glow) {
    const lamp = bx(g, 1, 0.3, 0.3, "*#ffe6a8", 0, 4.4, front + 0.3, 0, 0, false);
    void lamp;
  }
  // papan nama
  if (type.sign) {
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w - 2, 9), 1.6), new THREE.MeshBasicMaterial({ map: signTexture(type.sign, th.dark ? "#12121a" : "#1d3a6a", th.trim === "#f6f0e0" || th.dark ? "#ffd070" : "#ffffff"), toneMapped: false }));
    sg.position.set(0, shop ? 4.4 : Math.min(bh - 0.8, FH + 0.6), front + 0.3);
    sg.material.userData.outlineParameters = { visible: false };
    g.add(sg);
    bx(g, Math.min(w - 2, 9) + 0.3, 1.9, 0.2, th.trim, 0, sg.position.y, front + 0.15, 0, 0, false);
  }
  // atap
  const roofY = bh;
  const rc = th.roof;
  if (type.roof === "gable") {
    for (const s of [1, -1]) bx(g, w + 1.4, 0.3, d / 2 / Math.cos(0.5) + 0.8, rc, 0, roofY + d / 4 * Math.tan(0.5) + 0.2, cz + (s * d) / 4, 0, 0).rotation.x = s * 0.5;
    bx(g, w, d / 2 * Math.tan(0.5), 0.2, th.wall, 0, roofY + (d / 4) * Math.tan(0.5), front + 0.02, 0, 0, false);
  } else if (type.roof === "hip") {
    const m = cone(g, Math.max(w, d) * 0.62, 4.2, rc, 0, roofY + 2.1, cz, 4);
    m.scale.set(w / Math.max(w, d) * 1.02, 1, d / Math.max(w, d) * 1.02);
  } else if (type.roof === "joglo") {
    for (let i = 0; i < 3; i++) {
      const m = cone(g, (Math.max(w, d) * (0.7 - i * 0.18)), 1.8, rc, 0, roofY + 0.9 + i * 1.5, cz, 4);
      m.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
    }
  } else if (type.roof === "dome") {
    const dm = new THREE.Mesh(new THREE.SphereGeometry(Math.min(w, d) * 0.45, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: th.id === "mewah" ? "#d4af37" : "#3a9a6a", metalness: 0.5, roughness: 0.35 }));
    dm.position.set(0, roofY, cz);
    dm.castShadow = true;
    g.add(dm);
    cyl(g, 0.12, 2, "#d4af37", 0, roofY + Math.min(w, d) * 0.45 + 0.8, cz, 8);
  } else if (type.roof === "saw") {
    for (let i = 0; i < 5; i++) {
      const m = bx(g, w / 5, 1.8, d, rc, -w / 2 + (i + 0.5) * (w / 5), roofY + 0.9, cz);
      m.rotation.z = 0.0;
      bx(g, w / 5, 1.4, d, "*#9ad0e8".replace("*", "~"), -w / 2 + (i + 0.5) * (w / 5) + w / 10 - 0.1, roofY + 1.2, cz, 0, 0, false).scale.x = 0.08;
    }
  } else if (type.roof === "shed") {
    const m = bx(g, w + 1.2, 0.3, d + 1.2, rc, 0, roofY + 0.6, cz);
    m.rotation.x = -0.15;
    bx(g, w + 1.2, 0.25, 0.3, th.trim, 0, roofY + 0.2, front + 0.7, 0, 0, false);
  } else if (type.roof === "hangar") {
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(d / 2 + 0.5, d / 2 + 0.5, w + 1, 18, 1, true, 0, Math.PI), new THREE.MeshStandardMaterial({ color: th.roof, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.2 }));
    arch.rotation.z = Math.PI / 2;
    arch.rotation.y = Math.PI / 2;
    arch.position.set(0, roofY, cz);
    arch.rotation.set(0, 0, Math.PI / 2);
    arch.rotateX(Math.PI / 2);
    g.add(arch);
  } else {
    bx(g, w + 0.6, 0.5, d + 0.6, th.trim, 0, roofY + 0.25, cz);
  }
  if (snow && type.roof !== "dome") bx(g, w + 0.8, 0.4, d + 0.8, "#f4f8fc", 0, roofY + (type.roof === "flat" ? 0.7 : 0.1), cz, 0, 0, false).scale.y = type.roof === "flat" ? 1 : 0.2;

  // ----- fitur khusus -----
  for (const f of type.feats) {
    if (f === "columns") {
      const n = Math.max(4, Math.floor(w / 3.5));
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + 1 + (i * (w - 2)) / (n - 1);
        cyl(g, 0.5, bh > 10 ? FH * 1.5 : FH * floors * 0.9, th.id === "gotik" ? "#4a4a54" : "#f4f0e6", x, (bh > 10 ? FH * 1.5 : FH * floors * 0.9) / 2, front + 1.4, 14);
        bx(g, 1.3, 0.4, 1.3, th.trim, x, bh > 10 ? FH * 1.5 : FH * floors * 0.9, front + 1.4, 0, 0, false);
      }
    } else if (f === "pediment") {
      const tri = new THREE.Mesh(new THREE.ConeGeometry(w * 0.42, 2.6, 3), M(th.trim));
      tri.scale.set(1, 1, 0.15);
      tri.rotation.set(0, Math.PI / 2, 0);
      tri.rotation.set(0, 0, 0);
      tri.position.set(0, bh + 1.3, front + 0.5);
      tri.rotateY(Math.PI / 2);
      tri.scale.set(0.15, 1, 1);
      tri.visible = false;
      g.add(tri);
      const shape = new THREE.Shape();
      shape.moveTo(-w * 0.45, 0);
      shape.lineTo(w * 0.45, 0);
      shape.lineTo(0, 2.6);
      const pg = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false }), M(th.trim));
      pg.position.set(0, bh + 0.2, front + 0.3);
      pg.castShadow = true;
      g.add(pg);
    } else if (f === "gate") {
      bx(g, 1.2, 4.6, 1.2, th.trim, -w / 2 - 2, 2.3, 6);
      bx(g, 1.2, 4.6, 1.2, th.trim, w / 2 + 2, 2.3, 6);
      const gp = buildProp("gerbang_besi");
      gp.position.set(0, 0, 6);
      gp.scale.setScalar(Math.min(1, (w + 2) / 8.4));
      if (th.tags.includes("gold") || th.id === "kastil") g.add(gp);
      for (let x = -w / 2 - 2; x <= w / 2 + 2; x += 1) bx(g, 0.1, 2.2, 0.1, th.dark ? "#1a1a1a" : th.tags.includes("gold") ? "#c9a24a" : "#8a8a84", x, 1.1, 6, 0, 0, false);
    } else if (f === "fence") {
      for (let x = -w / 2 - 3; x <= w / 2 + 3; x += 0.9) bx(g, 0.14, 1.8, 0.14, th.dark ? "#2a2a2a" : "#c8c2b4", x, 0.9, 6.2, 0, 0, false);
      bx(g, w + 6.4, 0.12, 0.12, th.dark ? "#2a2a2a" : "#b8b2a4", 0, 1.5, 6.2, 0, 0, false);
      bx(g, w + 6.4, 0.12, 0.12, th.dark ? "#2a2a2a" : "#b8b2a4", 0, 0.5, 6.2, 0, 0, false);
    } else if (f === "chimney") {
      bx(g, 1.2, 3, 1.2, "#8a5a44", w / 3, bh + 2.2, cz - d / 4);
    } else if (f === "porch") {
      bx(g, 5, 0.3, 2.6, th.trim, 0, 0.3, front + 1.3);
      for (const s of [1, -1]) bx(g, 0.3, 3.6, 0.3, th.trim, s * 2.2, 2, front + 2.4);
      bx(g, 5.4, 0.3, 2.8, rc, 0, 4, front + 1.3);
    } else if (f === "pool") {
      bx(g, 7, 0.2, 4, "#e8e6e0", w / 2 + 6, 0.1, cz + 3);
      bx(g, 6.4, 0.1, 3.4, "~#3ac8e8", w / 2 + 6, 0.22, cz + 3, 0, 0, false);
    } else if (f === "fountain") {
      const fp = buildProp("air_mancur");
      fp.position.set(0, 0, 8);
      g.add(fp);
    } else if (f === "palm") {
      tree(g, -w / 2 - 4, 4, 1, th, true);
      tree(g, w / 2 + 4, 3, 1.1, th, true);
    } else if (f === "clock") {
      bx(g, 3, 4.5, 3, th.trim, 0, bh + 2.2, cz);
      cone(g, 2.4, 2.6, rc, 0, bh + 5.8, cz, 4);
      cyl(g, 1, 0.2, "#f6f2e4", 0, bh + 2.6, cz + 1.55, 20).rotation.x = Math.PI / 2;
      bx(g, 0.1, 0.8, 0.1, "#111", 0, bh + 2.8, cz + 1.7, 0, 0, false);
      bx(g, 0.6, 0.1, 0.1, "#111", 0.2, bh + 2.6, cz + 1.7, 0, 0, false);
    } else if (f === "flagpole") {
      const fp = buildProp("bendera_tiang");
      fp.position.set(-w / 2 - 1.5, 0, 6.5);
      g.add(fp);
    } else if (f === "antenna") {
      cyl(g, 0.12, 7, "#8a8e96", w / 3, bh + 3.5, cz, 6);
      for (let k = 0; k < 4; k++) bx(g, 1.6 - k * 0.3, 0.08, 0.08, "#8a8e96", w / 3, bh + 3 + k * 1.1, cz, 0, 0, false);
      sph(g, 0.18, "*#ff3a3a".slice(1), w / 3, bh + 7.1, cz, 1, 0);
    } else if (f === "tank") {
      cyl(g, 1.4, 2.6, "#7a7e86", -w / 3, bh + 2, cz, 12);
      for (const s of [1, -1]) bx(g, 0.2, 1.6, 0.2, "#5a5e66", -w / 3 + s, bh + 0.8, cz);
    } else if (f === "helipad") {
      bx(g, 6, 0.2, 6, "#4a4e56", 0, bh + 0.4, cz);
      bx(g, 0.5, 0.04, 3, "#ffd23a", -0.8, bh + 0.52, cz, 0, 0, false);
      bx(g, 0.5, 0.04, 3, "#ffd23a", 0.8, bh + 0.52, cz, 0, 0, false);
      bx(g, 1.6, 0.04, 0.5, "#ffd23a", 0, bh + 0.52, cz, 0, 0, false);
    } else if (f === "awning") {
      for (let i = 0; i < 10; i++) bx(g, w / 10, 0.2, 2.2, i % 2 ? "#e8e4d8" : th.id === "pastel" ? "#f08ac0" : "#b8323a", -w / 2 + (i + 0.5) * (w / 10), 3.6, front + 1.1, 0, 0, false).rotation.x = 0.25;
    } else if (f === "parking") {
      for (let i = 0; i < 4; i++) bx(g, 0.1, 0.02, 3.4, "#e8e4d8", -6 + i * 4, 0.05, 11.5, 0, 0, false);
      carMesh(g, -4, 11.6, Math.PI / 2, "");
    } else if (f === "redcross") {
      bx(g, 3, 0.9, 0.2, "#d22a2a", 0, bh - 1.4, front + 0.2, 0, 0, false);
      bx(g, 0.9, 3, 0.2, "#d22a2a", 0, bh - 1.4, front + 0.22, 0, 0, false);
    } else if (f === "ambulance") {
      const a = buildProp("ambulans");
      a.position.set(w / 2 - 3, 0, 5.5);
      a.rotation.y = 0.3;
      g.add(a);
    } else if (f === "policecar") {
      const a = buildProp("mobil_polisi");
      a.position.set(w / 2 - 3, 0, 5.5);
      a.rotation.y = -0.3;
      g.add(a);
    } else if (f === "firetruck") {
      const a = buildProp("mobil_damkar");
      a.position.set(w / 2 - 5, 0, 6);
      g.add(a);
    } else if (f === "minaret") {
      cyl(g, 0.9, 16, "#f4f0e4", w / 2 + 2, 8, cz + 2, 12, 0.7);
      cyl(g, 1.4, 0.4, th.trim, w / 2 + 2, 12, cz + 2, 12);
      sph(g, 1, "#3a9a6a", w / 2 + 2, 16.4, cz + 2, 1.2, 1);
      cyl(g, 0.9, 16, "#f4f0e4", -w / 2 - 2, 8, cz + 2, 12, 0.7);
      sph(g, 1, "#3a9a6a", -w / 2 - 2, 16.4, cz + 2, 1.2, 1);
    } else if (f === "steeple") {
      bx(g, 4, 14, 4, th.wall, 0, 7, front + 1);
      cone(g, 3.2, 8, rc, 0, 18, front + 1, 4);
      bx(g, 0.25, 2, 0.25, "#d4af37".replace("#", "#"), 0, 23.2, front + 1, 0, 0, false);
      bx(g, 1.2, 0.25, 0.25, "#d4af37", 0, 23.6, front + 1, 0, 0, false);
      bx(g, 1.8, 2.4, 0.2, th.id === "merah" ? "*#ff3a2a" : "~#5a8aff", 0, 8, front + 3.1, 0, 0, false);
    } else if (f === "stained") {
      for (let i = 0; i < 3; i++) bx(g, 1.2, 3, 0.2, ["~#d03a5a", "~#3a6ad0", "~#e8c83a"][i], -4 + i * 4, 5, front + 0.1, 0, 0, false);
    } else if (f === "silos") {
      for (let i = 0; i < 3; i++) {
        cyl(g, 1.8, 10, "#aab0b8", -w / 2 - 3 + i * 0.5, 5 + 0, cz - 2 + i * 3.8, 14);
        sph(g, 1.8, "#aab0b8", -w / 2 - 3 + i * 0.5, 10, cz - 2 + i * 3.8, 0.5, 1);
      }
    } else if (f === "chimneys") {
      for (let i = 0; i < 2; i++) {
        cyl(g, 1, 12, "#8a5a44", w / 3 + i * 3.5, bh + 6, cz - 3, 12, 0.7);
        bx(g, 1.6, 0.4, 1.6, th.dark ? "#ff6a3a".replace("#", "*#") : "#2a2d34", w / 3 + i * 3.5, bh + 12.2, cz - 3, 0, 0, false);
      }
    } else if (f === "pipes") {
      cyl(g, 0.3, d, "#8a8e96", w / 2 + 0.4, 3, cz, 8).rotation.x = Math.PI / 2;
      cyl(g, 0.3, 6, "#c0392b", w / 2 + 0.4, 3, front + 0.5, 8);
    } else if (f === "pump") {
      bx(g, w, 0.5, 8, th.trim, 0, 5.4, 9);
      for (const x of [-w / 2 + 1, w / 2 - 1]) bx(g, 0.5, 5.4, 0.5, th.trim, x, 2.7, 6);
      for (let i = 0; i < 3; i++) {
        bx(g, 1, 2.6, 0.9, "#d33", -3 + i * 3, 1.3, 9);
        bx(g, 0.7, 0.8, 0.05, "*#8af", -3 + i * 3, 1.9, 9.5, 0, 0, false);
      }
    } else if (f === "runway") {
      bx(g, 90, 0.1, 12, "#2a2c30", 0, 0.05, -34, 0, 0, false);
      for (let x = -40; x < 40; x += 6) bx(g, 3, 0.02, 0.4, "#ece6d0", x, 0.12, -34, 0, 0, false);
    } else if (f === "plane") {
      const pg = new THREE.Group();
      cyl(pg, 1.3, 14, "#f2f2f2", 0, 2.4, 0, 14).rotation.z = Math.PI / 2;
      bx(pg, 3, 0.2, 12, "#e8e8ec", 0.5, 2, 0);
      bx(pg, 2, 2.6, 0.2, "#2a6ac0", -6.5, 4, 0);
      pg.position.set(-w / 2 - 2, 0, -24);
      pg.rotation.y = 0.2;
      g.add(pg);
    } else if (f === "tower") {
      cyl(g, 1, 12, "#dcdcd6", w / 2 + 4, 6, cz, 10);
      bx(g, 4, 2, 4, "~#8ac8e8", w / 2 + 4, 13, cz);
      bx(g, 4.4, 0.4, 4.4, "#444", w / 2 + 4, 14.2, cz);
    } else if (f === "tracks") {
      bx(g, 90, 0.05, 0.14, "#8a8a8e", 0, 0.2, -cz - 2, 0, 0, false);
      bx(g, 90, 0.05, 0.14, "#8a8a8e", 0, 0.2, -cz - 3.2, 0, 0, false);
      for (let x = -44; x < 44; x += 1) bx(g, 0.3, 0.06, 2.2, "#4a3a2a", x, 0.12, -cz - 2.6, 0, 0, false);
    } else if (f === "train") {
      for (let i = 0; i < 3; i++) {
        bx(g, 6, 2.8, 2.4, i === 0 ? "#c0392b" : "#e8e8ec", -w / 3 + i * 6.3, 2, cz - 3);
        bx(g, 5, 0.9, 0.1, "~#9ad0ea", -w / 3 + i * 6.3, 2.6, cz - 1.8, 0, 0, false);
      }
    } else if (f === "trailer") {
      bx(g, 7, 3, 2.6, "#d8d4c8", -w / 2 - 6, 1.8, 3);
      bx(g, 1.4, 0.2, 0.2, "#888", -w / 2 - 6, 3.4, 3, 0, 0, false);
    } else if (f === "light") {
      for (const x of [-6, 6]) {
        cyl(g, 0.12, 8, "#2a2d34", x, 4, 7, 8);
        bx(g, 1.8, 1.2, 0.5, "#222", x, 8.2, 7, 0, 0.2);
        bx(g, 1.5, 0.9, 0.1, "*#fff6d8", x, 8.2, 7.3, 0, 0.2, false);
      }
    } else if (f === "satellite") {
      const sp = buildProp("satelit");
      sp.position.set(-w / 2 + 2, bh, cz);
      sp.scale.setScalar(1.6);
      g.add(sp);
    } else if (f === "broken") {
      for (let i = 0; i < 7; i++) bx(g, 0.2, 2.8, 0.1, "#4a3a28", -w / 2 + 1.5 + (i * (w - 3)) / 6, 2 + (i % 3) * 3.2, front + 0.25, 0, (i % 2 ? 0.8 : -0.8), false);
      bx(g, 4, 2.4, 0.4, th.wall, w / 2 - 1.5, bh - 1, cz + d / 2 + 0.1).visible = false;
      for (let i = 0; i < 6; i++) bx(g, 1 + r(), 0.5 + r(), 0.8, "#6a6458", -5 + i * 2, 0.3, 4.8 + r(), r() * 3, 0.1);
    } else if (f === "vines") {
      for (let i = 0; i < 24; i++) bx(g, 0.2, 1.6 + r() * 3, 0.1, th.dark ? "#2a4a2a" : "#3f7a32", -w / 2 + r() * w, 1 + r() * (bh - 1), front + 0.22, 0, 0, false);
    } else if (f === "graffiti") {
      for (let i = 0; i < 4; i++) bx(g, 2 + r() * 2, 1.2, 0.05, ["#e63a8a", "#3ae6c8", "#e6d83a", "#8a3ae6"][i], -w / 2 + 3 + i * (w / 4.4), 1.8, front + 0.25, 0, (r() - 0.5) * 0.4, false);
    } else if (f === "towers") {
      for (const s of [1, -1]) {
        cyl(g, 2.6, 22, th.wall, s * (w / 2), 11, cz, 12);
        cone(g, 3.2, 5, rc, s * (w / 2), 24.5, cz, 12, 0);
        bx(g, 1.2, 2, 0.2, "*#ffcf6a", s * (w / 2), 15, cz + 2.6, 0, 0, false);
      }
    } else if (f === "moat") {
      bx(g, w + 10, 0.1, 4, "~#3a6a7a", 0, 0.08, 1.8, 0, 0, false);
      bx(g, 4, 0.2, 5, "#6a4a2a", 0, 0.2, 1.8);
    } else if (f === "banners") {
      for (const s of [-1, 1]) bx(g, 1.6, 4, 0.1, "#8a1a22", s * 6, 8, front + 0.3, 0, 0, false);
    } else if (f === "woodpile") {
      for (let i = 0; i < 8; i++) cyl(g, 0.3, 2, "#8a5a35", w / 2 + 2 + (i % 4) * 0.55, 0.3 + Math.floor(i / 4) * 0.55, cz, 8).rotation.x = Math.PI / 2;
    } else if (f === "forest") {
      for (let i = 0; i < 14; i++) tree(g, -40 + r() * 80, -14 - r() * 20 + (i % 2) * 8, 1.4 + r(), th);
    } else if (f === "paddy") {
      bx(g, 80, 0.08, 26, th.dark ? "#2a4a2a" : "#7ab04a", 0, 0.06, 0, 0, 0, false);
      for (let i = 0; i < 6; i++) bx(g, 80, 0.2, 0.25, "#6a5a3a", 0, 0.12, -10 + i * 4.5, 0, 0, false);
      for (let i = 0; i < 40; i++) bx(g, 0.2, 0.8, 0.2, "#9ac83a", -30 + r() * 60, 0.45, -10 + r() * 22, 0, 0, false);
    } else if (f === "hut") {
      bx(g, 5, 0.3, 4, "#8a6a42", w / 2 + 6, 1.8, 2);
      cone(g, 4, 2.4, "#c8a84a", w / 2 + 6, 4.2, 2, 4);
    } else if (f === "dock") {
      bx(g, 140, 0.1, 60, "~#3a7a9a", 0, 0.05, 40, 0, 0, false);
      bx(g, w + 20, 0.5, 8, "#8a8a86", 0, 0.25, 9);
      const b1 = buildProp("perahu");
      b1.position.set(-8, 0.2, 18);
      b1.rotation.y = 0.5;
      g.add(b1);
    } else if (f === "containers") {
      const cc = ["#2a6ab8", "#c0392b", "#e8a81a", "#2a8a5a"];
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) bx(g, 2.6, 2.6, 6.4, cc[(i + j) % 4], -w / 2 - 6 + i * 3, 1.3 + j * 2.6, cz + 4, 0, 0);
    } else if (f === "crane") {
      const cp = buildProp("crane");
      cp.position.set(w / 2 + 3, 0, cz);
      cp.scale.setScalar(1.2);
      g.add(cp);
    } else if (f === "scaffold") {
      for (let f2 = 0; f2 < floors; f2++) for (let i = 0; i <= 6; i++) {
        bx(g, 0.15, FH, 0.15, "#b8bcc2", -w / 2 + (i * w) / 6, f2 * FH + FH / 2, front + 1.5, 0, 0, false);
        if (i < 6) bx(g, w / 6, 0.14, 1.5, "#a08a5a", -w / 2 + (i + 0.5) * (w / 6), (f2 + 1) * FH - 0.4, front + 0.8, 0, 0, false);
      }
    } else if (f === "truss") {
      bx(g, w, 0.4, 0.4, "#3a3d44", 0, 10, front + 6);
      for (const s of [1, -1]) bx(g, 0.4, 10, 0.4, "#3a3d44", (s * w) / 2, 5, front + 6);
      for (let i = 0; i < 6; i++) bx(g, 0.8, 0.8, 0.5, i % 2 ? "*#ff3a8a" : "*#3ad8ff", -w / 2 + 2 + i * ((w - 4) / 5), 9.4, front + 6.4, 0, 0, false);
    } else if (f === "crowd") {
      for (let i = 0; i < 30; i++) bx(g, 0.8, 2.6, 0.8, ["#3a4a6a", "#6a3a3a", "#3a6a4a", "#6a6a3a"][i % 4], -12 + r() * 24, 1.3, 7 + r() * 4, r(), 0, false);
    } else if (f === "terrace") {
      for (let i = 0; i < 3; i++) {
        const t2 = buildProp("meja_makan");
        t2.scale.setScalar(0.5);
        t2.position.set(-3 + i * 3, 0, 5);
        g.add(t2);
      }
    } else if (f === "yard") {
      bx(g, w + 6, 0.06, 6, th.dark ? "#2a4a2a" : th.tags.includes("snow") ? "#eef4f8" : "#7ab04a", 0, 0.07, 4.2, 0, 0, false);
      for (let i = 0; i < 4; i++) tree(g, -w / 2 - 4 + i * (w / 3 + 2.6), 7.4, 0.8, th);
    } else if (f === "hangarwall") {
      bx(g, w, 0.5, 0.3, "#ffd23a", 0, 7, front + 0.2, 0, 0, false);
    } else if (f === "stalls") {
      for (let i = 0; i < 5; i++) {
        bx(g, 3.4, 0.2, 2.8, ["#c0392b", "#2a8a5a", "#e8a81a", "#2a6ab8", "#e8e4d8"][i], -w / 2 + 2.8 + i * (w / 5.4), 3.8, 5.4, 0, 0, false).rotation.x = 0.2;
        bx(g, 3, 1.2, 1.4, "#8a6a42", -w / 2 + 2.8 + i * (w / 5.4), 0.6, 5.4);
      }
    } else if (f === "lantern") {
      for (let i = 0; i < 5; i++) sph(g, 0.4, "*#ff4a2a".slice(1) ? "*#ff4a2a" : "#f33", -w / 2 + 2 + i * ((w - 4) / 4), 3.9, front + 1.2, 1.3, 1);
    } else if (f === "siren") {
      bx(g, 1.4, 0.5, 0.5, "*#ff2a2a", w / 2 - 1.5, bh + 0.4, front + 0.4, 0, 0, false);
    } else if (f === "watchtower") {
      for (const s of [1, -1]) {
        bx(g, 3, 9, 3, th.wall, (s * w) / 2, 4.5 + bh / 2, cz);
        bx(g, 3.6, 2, 3.6, "~#8ac", (s * w) / 2, 10 + bh / 2, cz);
        bx(g, 4, 0.5, 4, th.roof, (s * w) / 2, 11.4 + bh / 2, cz);
        bx(g, 0.6, 0.6, 0.6, "*#fff6c8", (s * w) / 2, 10 + bh / 2, cz + 2, 0, 0, false);
      }
    } else if (f === "barbed") {
      for (let x = -w / 2 - 4; x <= w / 2 + 4; x += 1.5) bx(g, 0.1, 2.2, 0.1, "#3a3a3e", x, 1.1, 7, 0, 0, false);
      for (const y of [1.6, 2, 2.4]) bx(g, w + 8, 0.03, 0.03, "#8a8a90", 0, y, 7, 0, 0, false);
    } else if (f === "bunker") {
      bx(g, w + 6, 3, 4, "#4a4e56", 0, 1.5, 3);
      bx(g, 6, 3.6, 0.3, "#2a2c30", 0, 1.8, 5.1);
      bx(g, 5, 0.5, 0.1, "*#3aff6a", 0, 3.1, 5.3, 0, 0, false);
    } else if (f === "cart") {
      for (let i = 0; i < 3; i++) {
        const tp = buildProp("troli");
        tp.position.set(-4 + i * 1.4, 0, 6);
        g.add(tp);
      }
    } else if (f === "tires") {
      const tp = buildProp("ban");
      tp.position.set(w / 2 + 2, 0, 5);
      g.add(tp);
    } else if (f === "pallets") {
      for (let i = 0; i < 3; i++) {
        const pp = buildProp("palet");
        pp.position.set(-w / 2 - 3, i * 0.5, 4);
        g.add(pp);
      }
    }
  }

  // ----- lingkungan sesuai tema -----
  const tg = th.tags;
  if (tg.includes("trees") && !type.feats.includes("forest")) for (const [x, z, s] of [[-w / 2 - 6, 5, 1.2], [w / 2 + 6, 6, 1.3], [-w / 2 - 12, -6, 1.5], [w / 2 + 12, -8, 1.4]]) tree(g, x, z, s, th);
  if (tg.includes("palm") && !type.feats.includes("palm")) for (const x of [-w / 2 - 5, w / 2 + 5, -w / 2 - 10, w / 2 + 10]) tree(g, x, 5 + r() * 2, 1, th, true);
  if (tg.includes("dead")) {
    for (const [x, z, s] of [[-w / 2 - 5, 4, 1.2], [w / 2 + 6, 3, 1.4], [-w / 2 - 10, -6, 1.6], [w / 2 + 11, -5, 1.3], [-8, 8, 0.9], [9, 8.2, 1]]) deadTree(g, x, z, s);
    for (let i = 0; i < 6; i++) {
      const n = buildProp("nisan");
      n.position.set(-w / 2 - 3 + i * 2.1 + r(), 0, 7.6 + r() * 1.2);
      n.rotation.y = (r() - 0.5) * 0.6;
      n.scale.setScalar(0.9);
      g.add(n);
    }
  }
  if (tg.includes("gold")) {
    for (const x of [-w / 2 - 1, w / 2 + 1]) streetLamp(g, x, 7.5, true, "#ffe0a0");
    for (let i = 0; i < 8; i++) sph(g, 0.8, "#2e7a3a", -w / 2 + 1 + i * ((w - 2) / 7), 0.8, 5.6, 1.1, 1);
  }
  if (tg.includes("lamps")) for (const x of [-12, 8, 24, -28]) streetLamp(g, x, 8, th.glow, th.glow ? "#ffd890" : "#fff2c8");
  if (tg.includes("cars")) {
    carMesh(g, -10, 14, Math.PI / 2, "");
    carMesh(g, 12, 18, -Math.PI / 2, "");
  }
  if (tg.includes("flowers")) for (let i = 0; i < 16; i++) sph(g, 0.22, ["#e63a5a", "#f6d33a", "#ffffff", "#c83ad8"][i % 4], -w / 2 + 0.5 + i * (w / 15.5), 0.35, front + 1.7, 1, 0);
  if (tg.includes("neon")) {
    const cols = ["*#ff3a9a", "*#3ad8ff", "*#9a3aff", "*#3aff9a"];
    for (let i = 0; i < 5; i++) bx(g, 0.2, 5 + i, 0.2, cols[i % 4], -w / 2 - 8 + i * ((w + 16) / 4), (5 + i) / 2 + 0.5, front + 0.5, 0, 0, false);
    bx(g, w, 0.2, 0.2, cols[0], 0, bh + 0.3, front + 0.4, 0, 0, false);
    bx(g, w, 0.2, 0.2, cols[1], 0, 0.3, front + 0.4, 0, 0, false);
  }
  if (tg.includes("trash")) for (let i = 0; i < 9; i++) bx(g, 0.8 + r() * 0.6, 0.6, 0.7, ["#3a4a3a", "#4a3a3a", "#5a5a5a"][i % 3], -w / 2 + r() * w, 0.35, 8 + r() * 0.8, r());
  if (tg.includes("graffiti") && !type.feats.includes("graffiti")) for (let i = 0; i < 3; i++) bx(g, 2.4, 1.2, 0.05, ["#e63a8a", "#3ae6c8", "#e6d83a"][i], -w / 2 + 3 + i * 4, 1.8, front + 0.25, 0, (r() - 0.5) * 0.4, false);
  if (tg.includes("balloons")) for (let i = 0; i < 6; i++) { const bp = buildProp("balon"); bp.position.set(-w / 2 + 1 + i * (w / 5.4), 0, 5.8); g.add(bp); }
  if (tg.includes("crack") && !type.feats.includes("broken")) for (let i = 0; i < 5; i++) bx(g, 0.5, 0.2, 0.3, "#2a2a28", -w / 2 + r() * w, 0.1, 4 + r() * 3, r() * 3, 0, false);

  // bulan / matahari
  if (tg.includes("moon") || tg.includes("bloodmoon")) {
    const mm = new THREE.Mesh(new THREE.SphereGeometry(6, 20, 14), new THREE.MeshBasicMaterial({ color: tg.includes("bloodmoon") ? "#e83a2a" : "#f4f0d8", fog: false }));
    mm.position.set(40, 42, -110);
    mm.material.userData.outlineParameters = { visible: false };
    mm.userData.outlineParameters = { visible: false };
    g.add(mm);
  } else if (!th.dark) {
    const sm = new THREE.Mesh(new THREE.SphereGeometry(5, 16, 12), new THREE.MeshBasicMaterial({ color: th.id === "senja" ? "#ff7a2a" : "#fff6c8", fog: false }));
    sm.position.set(50, th.id === "senja" ? 14 : 55, -110);
    sm.material.userData.outlineParameters = { visible: false };
    sm.userData.outlineParameters = { visible: false };
    g.add(sm);
  }
  // gedung latar jauh
  for (let i = 0; i < 14; i++) {
    const hh = 8 + r() * (type.cat === "Alam" ? 3 : 26);
    if (type.cat === "Alam" || tg.includes("palm")) {
      const hill = sph(g, 18 + r() * 12, th.dark ? "#1e3a2a" : "#5a9a4a", -90 + i * 14, -3, -80 - r() * 15, 0.5, 1);
      hill.castShadow = false;
    } else {
      const bm = bx(g, 7 + r() * 6, hh, 7 + r() * 6, shade(th.wall, 0.75 + r() * 0.2), -90 + i * 14, hh / 2, -70 - r() * 10, 0, 0, false);
      void bm;
      if (th.glow) for (let k = 0; k < 6; k++) bx(g, 0.8, 0.9, 0.1, r() > 0.4 ? "*#ffd27a" : "*#2a3a5a", -90 + i * 14 + (r() - 0.5) * 5, 3 + r() * (hh - 4), -65 - r() * 3, 0, 0, false);
    }
  }
  // kabut tanah
  const fogPlanes: THREE.Mesh[] = [];
  if (tg.includes("fog")) {
    for (let i = 0; i < 4; i++) {
      const fp = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshBasicMaterial({ color: "#d8e0dc", transparent: true, opacity: 0.16, depthWrite: false, fog: false }));
      fp.rotation.x = -Math.PI / 2;
      fp.position.y = 0.5 + i * 0.9;
      fp.material.userData.outlineParameters = { visible: false };
      fp.userData.outlineParameters = { visible: false };
      g.add(fp);
      fogPlanes.push(fp);
    }
  }
  // partikel
  const part = particles(tg, g, r);

  // lampu
  const key = new THREE.PointLight(th.light, th.dark ? 140 : 0, 0, 2);
  key.position.set(0, 7, 12);
  g.add(key);
  if (th.dark && !th.glow) key.intensity = 80;

  const distV = Math.min(70, Math.max(24, Math.max(w * 0.8, bh * 1.1) + 12));
  return {
    group: g,
    background: new THREE.Color(th.horizon),
    fog: new THREE.Fog(th.horizon, th.fog[0], th.fog[1]),
    hemi: th.hemiI,
    sun: { color: th.sun, intensity: th.sunI, pos: [10, 24, 14] },
    cam: { pos: [0, 5 + Math.min(bh, 24) * 0.3, 15 + distV * 0.72], target: [0, Math.min(4 + bh * 0.25, 12), -1], max: 150 },
    charZ: 5.5,
    update: (t) => {
      part?.(t);
      fogPlanes.forEach((f, i) => (f.position.x = Math.sin(t * 0.15 + i) * 3));
      key.intensity = th.dark ? (th.tags.includes("bloodmoon") ? 80 + Math.sin(t * 7) * 15 : 110) : 0;
    },
    props: [...new Set(type.feats.filter((f) => f === "pool" || f === "fountain").map((f) => (f === "pool" ? "kolam_renang" : "air_mancur")))],
    info: { floors, w, d, lights: th.dark ? "low-key / malam" : "natural / siang" },
  };
}

function particles(tags: string[], g: THREE.Group, r: () => number): ((t: number) => void) | null {
  const kind = tags.includes("snow") ? "snow" : tags.includes("rain") ? "rain" : tags.includes("fireflies") ? "fly" : null;
  if (!kind) return null;
  const N = kind === "rain" ? 700 : 400;
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (r() - 0.5) * 50;
    pos[i * 3 + 1] = r() * 20;
    pos[i * 3 + 2] = (r() - 0.5) * 40 + 6;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: kind === "fly" ? "#d8ff7a" : kind === "rain" ? "#aabcd8" : "#ffffff", size: kind === "snow" ? 0.28 : kind === "rain" ? 0.1 : 0.22, transparent: true, opacity: kind === "rain" ? 0.7 : 0.9 });
  m.userData.outlineParameters = { visible: false };
  const pts = new THREE.Points(geo, m);
  pts.userData.outlineParameters = { visible: false };
  pts.frustumCulled = false;
  g.add(pts);
  return (t) => {
    const a = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < N; i++) {
      if (kind === "fly") {
        a.setY(i, 1.5 + ((i * 7) % 6) + Math.sin(t * 0.8 + i) * 0.6);
        a.setX(i, pos[i * 3] + Math.sin(t * 0.5 + i * 1.3) * 1.2);
      } else {
        const sp = kind === "rain" ? 0.7 : 0.05;
        let y = a.getY(i) - sp;
        if (y < 0) y = 20;
        a.setY(i, y);
        if (kind === "snow") a.setX(i, a.getX(i) + Math.sin(t + i) * 0.01);
      }
    }
    a.needsUpdate = true;
  };
}

/* ---------------- INTERIOR ---------------- */
function buildInterior(type: LocType, th: Theme, seed: number): LocResult {
  const r = rnd(seed);
  const g = new THREE.Group();
  const [W, D] = type.room;
  const H = type.id === "gereja" || type.id === "masjid" || type.id === "mall" || type.id === "bandara" || type.id === "kastil" ? 11 : type.id === "pabrik" || type.id === "gudang" || type.id === "studio_film" ? 10 : 7.4;
  skyDome(g, th.dark ? "#06060c" : "#16161e", th.dark ? "#101018" : "#2a2a34", false, seed);

  // lantai
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: floorTexture(th.floorPat, th.iFloor, th.iFloor2, W / 6, D / 6), roughness: th.id === "mewah" ? 0.25 : 0.8, metalness: th.id === "mewah" ? 0.2 : 0 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.material.userData.outlineParameters = { visible: false };
  g.add(floor);
  bx(g, W + 6, 0.4, D + 6, "#1a1a20", 0, -0.22, 0, 0, 0, false);
  // dinding belakang & samping (menghadap ke dalam)
  const wm = (len: number) => new THREE.MeshStandardMaterial({ map: wallTexture(th.wallPat, th.iWall, th.trim, len / 6, H / 6), roughness: 0.9 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wm(W));
  back.position.set(0, H / 2, -D / 2);
  back.receiveShadow = true;
  back.material.userData.outlineParameters = { visible: false };
  g.add(back);
  for (const s of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(D, H), wm(D));
    sw.position.set(s * (W / 2), H / 2, 0);
    sw.rotation.y = -s * (Math.PI / 2);
    sw.receiveShadow = true;
    sw.material.userData.outlineParameters = { visible: false };
    g.add(sw);
  }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ color: shade(th.iWall, 0.8), roughness: 1 }));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = H;
  ceil.material.userData.outlineParameters = { visible: false };
  g.add(ceil);
  // plint & molding
  const gold = th.tags.includes("gold") || th.id === "mewah";
  const trimC = gold ? "#d4af37" : th.trim;
  bx(g, W, 0.5, 0.2, trimC, 0, 0.25, -D / 2 + 0.1, 0, 0, false);
  bx(g, W, 0.4, 0.3, trimC, 0, H - 0.2, -D / 2 + 0.15, 0, 0, false);
  for (const s of [-1, 1]) {
    bx(g, 0.2, 0.5, D, trimC, s * (W / 2 - 0.1), 0.25, 0, 0, 0, false);
    bx(g, 0.3, 0.4, D, trimC, s * (W / 2 - 0.15), H - 0.2, 0, 0, 0, false);
  }
  // balok langit-langit
  for (let x = -W / 2 + 4; x < W / 2; x += 6) bx(g, 0.5, 0.6, D, shade(th.iFloor2, 0.8), x, H - 0.3, 0, 0, 0, false);

  // ------- slot dinding belakang: jendela / pintu / properti -------
  const kit = type.kit.filter((id) => PROPS[id]);
  const wallProps = kit.filter((id) => PROPS[id][2] === "w");
  const floorProps = kit.filter((id) => PROPS[id][2] === "f");
  const ceilProps = kit.filter((id) => PROPS[id][2] === "c");
  const nb = Math.max(2, Math.floor((W - 3) / 5.4));
  const slotW = (W - 2) / nb;
  const used: string[] = [];
  const place = (id: string, x: number, z: number, ry: number, s = 1) => {
    const p = buildProp(id);
    p.position.set(x, 0, z);
    p.rotation.y = ry;
    p.scale.setScalar(s);
    g.add(p);
    used.push(id);
    return p;
  };
  const queueWall = [...wallProps];
  for (let i = 0; i < nb; i++) {
    const x = -W / 2 + 1 + slotW * (i + 0.5);
    if (i === nb - 1) {
      // pintu
      bx(g, 3.6, 5.6, 0.3, trimC, x, 2.8, -D / 2 + 0.15, 0, 0, false);
      bx(g, 3, 5.2, 0.35, th.dark ? "#26180f" : "#6a3a1e", x, 2.6, -D / 2 + 0.2, 0, 0, false);
      bx(g, 0.2, 0.2, 0.4, "#d4af37", x + 1.1, 2.6, -D / 2 + 0.4, 0, 0, false);
      continue;
    }
    const wp = queueWall.shift();
    if (wp) place(wp, x, -D / 2 + 0.7, 0);
    else {
      const wc = th.tags.includes("bloodmoon") ? "*#ff4a3a" : th.dark ? "*#4a5a8a" : "*#bfe6ff";
      bx(g, 3.6, 3.6, 0.2, trimC, x, 4, -D / 2 + 0.12, 0, 0, false);
      bx(g, 3.2, 3.2, 0.24, wc, x, 4, -D / 2 + 0.14, 0, 0, false);
      bx(g, 0.14, 3.2, 0.28, trimC, x, 4, -D / 2 + 0.16, 0, 0, false);
      bx(g, 3.2, 0.14, 0.28, trimC, x, 4, -D / 2 + 0.16, 0, 0, false);
      if (th.tags.includes("gold") || th.id === "klasik") {
        bx(g, 0.9, 5, 0.3, "#8a1a22", x - 2.1, 3.6, -D / 2 + 0.4, 0, 0, false);
        bx(g, 0.9, 5, 0.3, "#8a1a22", x + 2.1, 3.6, -D / 2 + 0.4, 0, 0, false);
      }
    }
  }
  // dinding samping
  const nsd = Math.max(2, Math.floor((D - 4) / 5));
  for (const s of [-1, 1]) {
    for (let i = 0; i < nsd; i++) {
      const z = -D / 2 + 4 + ((D - 8) / Math.max(1, nsd - 1)) * i * 0.9 - 0.5;
      const wp = queueWall.shift();
      if (wp) place(wp, s * (W / 2 - 0.9), z, s * -Math.PI / 2 * -1 + (s === -1 ? 0 : 0)).rotation.y = s === -1 ? Math.PI / 2 : -Math.PI / 2;
      else if (i % 2 === 0) {
        const wc = th.dark ? "*#4a5a8a" : "*#bfe6ff";
        bx(g, 0.2, 3.2, 3.2, wc, s * (W / 2 - 0.1), 4, z, 0, 0, false);
        bx(g, 0.26, 3.6, 0.14, trimC, s * (W / 2 - 0.12), 4, z, 0, 0, false);
      }
    }
  }
  // furnitur lantai
  const sx = [-0.3, 0.3, -0.16, 0.16, -0.38, 0.38, 0, -0.3, 0.3, -0.16, 0.16, 0];
  const sz = [-0.04, -0.04, -0.26, -0.26, 0.2, 0.2, -0.32, 0.16, 0.16, 0.34, 0.34, 0.08];
  const queueFloor = [...floorProps];
  const bigItems = new Set(["mobil", "mobil_damkar", "kontainer", "forklift", "ring_tinju", "panggung_kecil", "kolam_renang", "ambulans", "mobil_polisi", "mobil_sport", "dolly_rail", "kolam"]);
  for (let i = 0; i < sx.length && queueFloor.length; i++) {
    const id = queueFloor.shift()!;
    const big = bigItems.has(id);
    const x = sx[i] * W;
    const z = sz[i] * D - (big ? 2 : 0);
    // sisakan area karakter (tengah depan)
    if (Math.abs(x) < 3 && z > D * 0.06) {
      queueFloor.unshift(id);
      continue;
    }
    place(id, x, z, Math.atan2(-x * 0.15, 6) + (r() - 0.5) * 0.2, big ? 0.8 : 1);
  }
  // gantung
  ceilProps.forEach((id, i) => {
    const p = buildProp(id);
    p.position.set(i % 2 ? W / 4 : -W / 4, H, i < 2 ? 0 : -D / 4);
    g.add(p);
    used.push(id);
  });
  if (kit.some((id) => id === "kandelar_kristal")) {
    const p = buildProp("kandelar_kristal");
    p.position.set(0, H, -D * 0.1);
    p.scale.setScalar(1.3);
    g.add(p);
  }
  // lampu langit-langit
  for (const x of [-W / 3, 0, W / 3]) {
    cyl(g, 0.04, 1.2, "#2a2d34", x, H - 0.6, 0, 6);
    sph(g, 0.4, "*" + th.light, x, H - 1.4, 0, 0.7, 1);
  }

  // dekor tema
  if (th.tags.includes("crack") || th.tags.includes("dead")) {
    for (let i = 0; i < 4; i++) {
      const sw = buildProp("sarang_laba");
      sw.position.set(i % 2 ? W / 2 - 0.4 : -W / 2 + 0.4, 0, -D / 2 + 0.2 + (i > 1 ? 0 : 0));
      sw.rotation.y = i % 2 ? -Math.PI / 4 : Math.PI / 4;
      sw.scale.setScalar(1.2);
      g.add(sw);
    }
    for (let i = 0; i < 5; i++) {
      const c = buildProp("lilin");
      c.position.set(-W * 0.3 + r() * W * 0.6, 0, -D * 0.1 + r() * D * 0.4);
      g.add(c);
    }
    for (let i = 0; i < 10; i++) bx(g, 0.1 + r() * 0.3, 0.02, 1.5 + r(), "#2a241c", -W / 2 + r() * W, 0.03, -D / 2 + r() * D, r() * 3, 0, false);
    const bw = buildProp("boneka_seram");
    bw.position.set(W * 0.28, 0, D * 0.32);
    bw.rotation.y = -0.6;
    g.add(bw);
  }
  if (th.tags.includes("neon")) {
    const cols = ["*#ff3a9a", "*#3ad8ff", "*#9a3aff"];
    bx(g, W, 0.15, 0.15, cols[0], 0, 6.4, -D / 2 + 0.2, 0, 0, false);
    bx(g, W, 0.15, 0.15, cols[1], 0, 1.4, -D / 2 + 0.2, 0, 0, false);
    for (const s of [-1, 1]) bx(g, 0.15, 0.15, D, cols[2], s * (W / 2 - 0.2), 6.2, 0, 0, 0, false);
    const nn = buildProp("lampu_neon");
    nn.position.set(-W / 4, 0, -D / 2 + 0.2);
    g.add(nn);
  }
  if (gold) {
    for (const s of [-1, 1]) {
      const p = buildProp("pilar_marmer");
      p.position.set(s * (W / 2 - 1.2), 0, -D / 2 + 1.4);
      p.scale.set(1, H / 5.8, 1);
      g.add(p);
    }
  }
  if (th.id === "nusantara") for (let i = 0; i < 4; i++) sph(g, 0.5, "*#ff4a2a", -W / 3 + i * (W / 4.5), H - 1.4, 2 + i * 0.3, 1.3, 1);
  const tgs = th.tags.includes("fireflies") ? ["fly"] : [];
  const part = tgs.length ? particles(["fireflies"], g, r) : null;

  // pencahayaan
  const lights: THREE.PointLight[] = [];
  for (const [x, z] of [[-W / 4, 0], [W / 4, 0], [0, D / 4]] as [number, number][]) {
    const pl = new THREE.PointLight(th.light, th.lightI, 0, 1.6);
    pl.position.set(x, H - 1.6, z);
    g.add(pl);
    lights.push(pl);
  }
  const flick = th.dark && (th.tags.includes("crack") || th.tags.includes("dead") || th.id === "noir");
  const camD = Math.max(D / 2 + 10, W * 0.62);
  return {
    group: g,
    background: new THREE.Color("#0c0c12"),
    fog: new THREE.Fog("#0c0c12", 60, 200),
    hemi: th.dark ? 0.55 : 1.0,
    sun: { color: th.light, intensity: th.dark ? 0.25 : 0.7, pos: [6, H + 6, 10] },
    cam: { pos: [0, 5.2, camD + 5], target: [0, 2.8, -2], max: 90 },
    charZ: D * 0.2,
    update: (t) => {
      part?.(t);
      lights.forEach((l, i) => {
        l.intensity = flick ? th.lightI * (0.7 + 0.3 * Math.sin(t * (6 + i * 2.3) + i) * Math.sin(t * 1.7 + i * 4)) : th.lightI;
      });
    },
    props: [...new Set(used)],
    info: { floors: 1, w: W, d: D, lights: th.dark ? "low-key / sumber praktikal" : "high-key / lembut" },
  };
}

export function buildLocation(spec: LocSpec): LocResult {
  const type = LOC_TYPES[spec.type];
  const th = THEMES[spec.theme];
  const seed = spec.type * 97 + spec.theme * 31 + 7;
  return spec.view === "ext" ? buildExterior(type, th, seed) : buildInterior(type, th, seed);
}

export const locName = (spec: { type: number; theme: number }) => `${LOC_TYPES[spec.type].name} · ${THEMES[spec.theme].name}`;
