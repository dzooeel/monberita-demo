import {
  INITIAL_KEYWORDS,
  INITIAL_WILAYAH,
  KeywordItem,
  TemaKey,
  WilayahItem,
} from "@/data/keywordsData";
import { computeExportArticleKey } from "@/lib/exportKey";

export type DemoUserRole = "super_admin" | "admin";

export interface DemoUserRecord {
  id: number;
  username: string;
  nama_lengkap: string;
  password: string;
  role: DemoUserRole;
  aktif: boolean;
  last_login_wib: string;
  created_at: string;
}

export interface DemoNewsRow {
  rowNumber: number;
  tabName: string;
  no: number;
  tema: TemaKey;
  judulBerita: string;
  sumberBerita: string;
  tanggalBerita: string; // DD-MM-YYYY
  ringkasanBerita: string;
  sumberMedia: string;
  relevansi: string;
  catatan: string;
  indikatorTerdampak: string;
  dampakBekerja: string;
  dampakPengangguran: string;
  dampakBAK: string;
  dampakUpah: string;
  dampakKemiskinan: string;
  dampakKetimpangan: string;
  dampakIDI: string;
  verifikator: string;
  tanggalVerifikasi: string; // YYYY-MM-DD atau ""
}

export interface DemoTrashItem {
  id: number;
  tema: TemaKey;
  tabName: string;
  judulBerita: string;
  sumberBerita: string;
  tanggalBerita: string;
  ringkasanBerita: string;
  sumberMedia: string;
  relevansi: string;
  catatan: string;
  indikatorTerdampak: string;
  dampakBekerja: string;
  dampakPengangguran: string;
  dampakBAK: string;
  dampakUpah: string;
  dampakKemiskinan: string;
  dampakKetimpangan: string;
  dampakIDI: string;
  verifikator: string;
  tanggalVerifikasi: string;
  deletedBy: string;
  deletedAtWib: string;
}

export interface DemoScheduleConfig {
  frekuensi: string;
  waktuEksekusi: string;
  modeRentang: "H-1" | "MANUAL";
  dariTanggal: string;
  sampaiTanggal: string;
  maxBerita: string;
  schedulerAktif: boolean;
  lastRunSlot: string;
  lastRunStatus: string;
}

export interface DemoCrawlLogItem {
  id: number;
  db_key: string;
  sektor: string;
  trigger_type: string;
  started_at_wib: string;
  finished_at_wib: string;
  duration_sec: number;
  dari_tanggal: string;
  sampai_tanggal: string;
  max_berita: string;
  status: "Running" | "Berhasil" | "Gagal";
  berita_didapat: number;
  message: string;
}

export interface DemoMaintenanceState {
  enabled: boolean;
  message: string;
  updatedBy: string;
  updatedAtWib: string;
}

export interface DemoSessionState {
  version: number;
  users: DemoUserRecord[];
  sheets: Record<TemaKey, Record<string, DemoNewsRow[]>>;
  trash: DemoTrashItem[];
  keywords: KeywordItem[];
  wilayah: WilayahItem[];
  baselineKeywords: KeywordItem[] | null;
  baselineWilayah: WilayahItem[] | null;
  baselineMeta: { savedAtWib: string; keywordCount: number; wilayahCount: number } | null;
  schedules: Record<string, DemoScheduleConfig>;
  crawlLogs: DemoCrawlLogItem[];
  exportHistory: Record<string, Record<string, Record<string, string>>>;
  // exportHistory[username][tema]["tabName::articleKey"] = exportedAtWib
  maintenance: DemoMaintenanceState;
  nextIds: {
    user: number;
    trash: number;
    crawlLog: number;
    row: number;
  };
}

export const KETENAGAKERJAAN_TABS: string[] = [
  "1. Pertanian, Kehutanan, dan Perikanan",
  "2. Pertambangan dan Penggalian",
  "3. Industri Pengolahan",
  "4. Pengadaan Listrik dan Gas",
  "5. Pengadaan Air, Pengelolaan Sampah, Limbah, dan Daur Ulang",
  "6. Konstruksi",
  "7. Perdagangan Besar dan Eceran; Reparasi Kendaraan",
  "8. Transportasi dan Pergudangan",
  "9. Penyediaan Akomodasi dan Makan Minum",
  "10. Informasi dan Komunikasi",
  "11. Jasa Keuangan dan Asuransi",
  "12. Real Estat",
  "13. Jasa Perusahaan",
  "14. Administrasi Pemerintahan, Pertahanan, dan Jaminan Sosial Wajib",
  "15. Jasa Pendidikan",
  "16. Jasa Kesehatan dan Kegiatan Sosial",
  "17. Jasa Lainnya",
];

export const SINGLE_TABS_BY_TEMA: Record<TemaKey, string[]> = {
  Ketenagakerjaan: KETENAGAKERJAAN_TABS,
  Kemiskinan: ["Kemiskinan"],
  Ketimpangan: ["Ketimpangan dan Kesenjangan"],
  IDI: ["IDI"],
};

function makeRow(
  id: number,
  tema: TemaKey,
  tabName: string,
  no: number,
  partial: Partial<DemoNewsRow> & {
    judulBerita: string;
    sumberBerita: string;
    tanggalBerita: string;
    ringkasanBerita: string;
  }
): DemoNewsRow {
  return {
    rowNumber: 6 + id,
    tabName,
    no,
    tema,
    sumberMedia: "Berita Online",
    relevansi: "",
    catatan: "",
    indikatorTerdampak: "",
    dampakBekerja: "",
    dampakPengangguran: "",
    dampakBAK: "",
    dampakUpah: "",
    dampakKemiskinan: "",
    dampakKetimpangan: "",
    dampakIDI: "",
    verifikator: "",
    tanggalVerifikasi: "",
    ...partial,
  };
}

export const DEFAULT_DEMO_USERS: DemoUserRecord[] = [
  {
    id: 1,
    username: "superadmin",
    nama_lengkap: "Super Admin Demo",
    password: "demo123",
    role: "super_admin",
    aktif: true,
    last_login_wib: "08-12-2026 08:10 WIB",
    created_at: "2026-09-01T01:00:00Z",
  },
  {
    id: 2,
    username: "verifikator_rina",
    nama_lengkap: "Rina Kartika",
    password: "demo123",
    role: "admin",
    aktif: true,
    last_login_wib: "07-12-2026 16:45 WIB",
    created_at: "2026-09-02T02:00:00Z",
  },
  {
    id: 3,
    username: "verifikator_dimas",
    nama_lengkap: "Dimas Pratama",
    password: "demo123",
    role: "admin",
    aktif: true,
    last_login_wib: "07-12-2026 14:20 WIB",
    created_at: "2026-09-02T02:15:00Z",
  },
  {
    id: 4,
    username: "verifikator_nadia",
    nama_lengkap: "Nadia Kusuma",
    password: "demo123",
    role: "admin",
    aktif: true,
    last_login_wib: "06-12-2026 11:30 WIB",
    created_at: "2026-09-03T03:00:00Z",
  },
  {
    id: 5,
    username: "verifikator_budi",
    nama_lengkap: "Budi Santoso",
    password: "demo123",
    role: "admin",
    aktif: true,
    last_login_wib: "05-12-2026 09:50 WIB",
    created_at: "2026-09-04T04:00:00Z",
  },
];

export const DEMO_CRAWL_POOL: Array<
  Omit<DemoNewsRow, "rowNumber" | "no">
> = [
  // Ketenagakerjaan
  {
    tema: "Ketenagakerjaan",
    tabName: "3. Industri Pengolahan",
    judulBerita: "Pabrik Komponen Baterai Baru di Kawasan Industri Utara Serap 1.250 Pekerja Lokal",
    sumberBerita: "https://berita-demo.example.id/industri/pabrik-komponen-baterai-serap-1250-pekerja",
    tanggalBerita: "07-12-2026",
    ringkasanBerita: "Fasilitas manufaktur komponen baterai kendaraan listrik resmi memulai produksi komersial tahap pertama dengan merekrut 1.250 pekerja baru yang mayoritas berasal dari lulusan SMK setempat.",
    sumberMedia: "Berita Online",
    relevansi: "",
    catatan: "",
    indikatorTerdampak: "",
    dampakBekerja: "",
    dampakPengangguran: "",
    dampakBAK: "",
    dampakUpah: "",
    dampakKemiskinan: "",
    dampakKetimpangan: "",
    dampakIDI: "",
    verifikator: "",
    tanggalVerifikasi: "",
  },
  {
    tema: "Ketenagakerjaan",
    tabName: "1. Pertanian, Kehutanan, dan Perikanan",
    judulBerita: "Panen Raya Padi Organik di Sentra Pantura Dongkrak Pendapatan 420 Petani Mitra",
    sumberBerita: "https://berita-demo.example.id/pertanian/panen-raya-padi-organik-420-petani",
    tanggalBerita: "07-12-2026",
    ringkasanBerita: "Kelompok tani binaan mencatat kenaikan produktivitas sebesar 18% pada panen raya akhir tahun sehingga meningkatkan pendapatan bersih 420 petani penggarap dan buruh tani.",
    sumberMedia: "Berita Online",
    relevansi: "",
    catatan: "",
    indikatorTerdampak: "",
    dampakBekerja: "",
    dampakPengangguran: "",
    dampakBAK: "",
    dampakUpah: "",
    dampakKemiskinan: "",
    dampakKetimpangan: "",
    dampakIDI: "",
    verifikator: "",
    tanggalVerifikasi: "",
  },
  {
    tema: "Ketenagakerjaan",
    tabName: "7. Perdagangan Besar dan Eceran; Reparasi Kendaraan",
    judulBerita: "Ekspansi 12 Gerai Ritel Modern di Wilayah Metropolitan Buka 360 Lowongan Staf Toko",
    sumberBerita: "https://berita-demo.example.id/perdagangan/ekspansi-12-gerai-ritel-buka-360-loker",
    tanggalBerita: "06-12-2026",
    ringkasanBerita: "Jaringan ritel kebutuhan harian membuka 12 gerai baru menjelang akhir tahun dan merekrut 360 tenaga kerja untuk posisi kasir, pramuniaga, serta logistik gudang.",
    sumberMedia: "Berita Online",
    relevansi: "",
    catatan: "",
    indikatorTerdampak: "",
    dampakBekerja: "",
    dampakPengangguran: "",
    dampakBAK: "",
    dampakUpah: "",
    dampakKemiskinan: "",
    dampakKetimpangan: "",
    dampakIDI: "",
    verifikator: "",
    tanggalVerifikasi: "",
  },
  {
    tema: "Ketenagakerjaan",
    tabName: "9. Penyediaan Akomodasi dan Makan Minum",
    judulBerita: "Lonjakan Wisata Akhir Tahun, Pengelola Hotel Rekrut 210 Pekerja Paruh Waktu",
    sumberBerita: "https://berita-demo.example.id/pariwisata/hotel-rekrut-210-pekerja-akhir-tahun",
    tanggalBerita: "07-12-2026",
    ringkasanBerita: "Asosiasi perhotelan mencatat peningkatan okupansi hingga 92% menjelang libur akhir tahun, mendorong penambahan 210 tenaga harian dan staf layanan makanan.",
    sumberMedia: "Berita Online",
    relevansi: "",
    catatan: "",
    indikatorTerdampak: "",
    dampakBekerja: "",
    dampakPengangguran: "",
    dampakBAK: "",
    dampakUpah: "",
    dampakKemiskinan: "",
    dampakKetimpangan: "",
    dampakIDI: "",
    verifikator: "",
    tanggalVerifikasi: "",
  },
  {
    tema: "Ketenagakerjaan",
    tabName: "13. Jasa Perusahaan",
    judulBerita: "Bursa Kerja Digital Regional Hadirkan 38 Perusahaan dengan 1.850 Formasi Aktif",
    sumberBerita: "https://berita-demo.example.id/karir/bursa-kerja-digital-38-perusahaan-1850-formasi",
    tanggalBerita: "07-12-2026",
    ringkasanBerita: "Dinas ketenagakerjaan menggelar bursa kerja daring yang mempertemukan 38 perusahaan manufaktur dan jasa dengan pencari kerja lokal untuk 1.850 formasi penuh waktu.",
    sumberMedia: "Berita Online",
    relevansi: "",
    catatan: "",
    indikatorTerdampak: "",
    dampakBekerja: "",
    dampakPengangguran: "",
    dampakBAK: "",
    dampakUpah: "",
    dampakKemiskinan: "",
    dampakKetimpangan: "",
    dampakIDI: "",
    verifikator: "",
    tanggalVerifikasi: "",
  },
  // Kemiskinan
  {
    tema: "Kemiskinan",
    tabName: "Kemiskinan",
    judulBerita: "Penyaluran Bantuan Pangan Tahap Akhir Menjangkau 18.400 Keluarga Penerima Manfaat",
    sumberBerita: "https://berita-demo.example.id/sosial/bantuan-pangan-18400-kpm-desember",
    tanggalBerita: "07-12-2026",
    ringkasanBerita: "Pemerintah daerah menyelesaikan distribusi bantuan pangan beras 10 kg untuk 18.400 keluarga prasejahtera guna menjaga daya beli di penghujung tahun.",
    sumberMedia: "Berita Online",
    relevansi: "",
    catatan: "",
    indikatorTerdampak: "",
    dampakBekerja: "",
    dampakPengangguran: "",
    dampakBAK: "",
    dampakUpah: "",
    dampakKemiskinan: "",
    dampakKetimpangan: "",
    dampakIDI: "",
    verifikator: "",
    tanggalVerifikasi: "",
  },
  {
    tema: "Kemiskinan",
    tabName: "Kemiskinan",
    judulBerita: "Program Padat Karya Irigasi Desa Libatkan 640 Warga Berpenghasilan Rendah",
    sumberBerita: "https://berita-demo.example.id/sosial/padat-karya-irigasi-libatkan-640-warga",
    tanggalBerita: "06-12-2026",
    ringkasanBerita: "Rehabilitasi jaringan irigasi tersier di 14 desa dilaksanakan melalui skema padat karya tunai yang memberi upah harian bagi 640 kepala keluarga rentan.",
    sumberMedia: "Berita Online",
    relevansi: "",
    catatan: "",
    indikatorTerdampak: "",
    dampakBekerja: "",
    dampakPengangguran: "",
    dampakBAK: "",
    dampakUpah: "",
    dampakKemiskinan: "",
    dampakKetimpangan: "",
    dampakIDI: "",
    verifikator: "",
    tanggalVerifikasi: "",
  },
  {
    tema: "Kemiskinan",
    tabName: "Kemiskinan",
    judulBerita: "Harga Cabai dan Telur Naik 14 Persen, Pedagang Pasar Keluhkan Penurunan Belanja",
    sumberBerita: "https://berita-demo.example.id/ekonomi/harga-cabai-telur-naik-14-persen",
    tanggalBerita: "07-12-2026",
    ringkasanBerita: "Gangguan pasokan akibat curah hujan tinggi memicu kenaikan harga komoditas pangan pokok hingga 14%, menekan pengeluaran konsumsi rumah tangga berpenghasilan rendah.",
    sumberMedia: "Berita Online",
    relevansi: "",
    catatan: "",
    indikatorTerdampak: "",
    dampakBekerja: "",
    dampakPengangguran: "",
    dampakBAK: "",
    dampakUpah: "",
    dampakKemiskinan: "",
    dampakKetimpangan: "",
    dampakIDI: "",
    verifikator: "",
    tanggalVerifikasi: "",
  },
  // Ketimpangan
  {
    tema: "Ketimpangan",
    tabName: "Ketimpangan dan Kesenjangan",
    judulBerita: "Pembangunan Menara BTS Baru Persempit Kesenjangan Akses Internet di 24 Desa Selatan",
    sumberBerita: "https://berita-demo.example.id/digital/menara-bts-persempit-kesenjangan-24-desa",
    tanggalBerita: "07-12-2026",
    ringkasanBerita: "Pengoperasian 14 titik jaringan seluler baru membuka akses pembelajaran daring dan pemasaran UMKM digital bagi warga di 24 desa terpencil.",
    sumberMedia: "Berita Online",
    relevansi: "",
    catatan: "",
    indikatorTerdampak: "",
    dampakBekerja: "",
    dampakPengangguran: "",
    dampakBAK: "",
    dampakUpah: "",
    dampakKemiskinan: "",
    dampakKetimpangan: "",
    dampakIDI: "",
    verifikator: "",
    tanggalVerifikasi: "",
  },
  {
    tema: "Ketimpangan",
    tabName: "Ketimpangan dan Kesenjangan",
    judulBerita: "Disparitas Upah Minimum Antarwilayah Industri dan Perdesaan Masih Capai 2,1 Kali Lipat",
    sumberBerita: "https://berita-demo.example.id/ekonomi/disparitas-upah-minimum-antarwilayah-2026",
    tanggalBerita: "06-12-2026",
    ringkasanBerita: "Kajian ekonomi regional menyoroti kesenjangan upah antara koridor manufaktur dan wilayah agraris yang mendorong arus migrasi pekerja usia muda.",
    sumberMedia: "Berita Online",
    relevansi: "",
    catatan: "",
    indikatorTerdampak: "",
    dampakBekerja: "",
    dampakPengangguran: "",
    dampakBAK: "",
    dampakUpah: "",
    dampakKemiskinan: "",
    dampakKetimpangan: "",
    dampakIDI: "",
    verifikator: "",
    tanggalVerifikasi: "",
  },
  // IDI
  {
    tema: "IDI",
    tabName: "IDI",
    judulBerita: "Forum Musrenbang Terbuka Catat Kenaikan Partisipasi Perwakilan Perempuan Sebesar 22 Persen",
    sumberBerita: "https://berita-demo.example.id/demokrasi/musrenbang-partisipasi-perempuan-naik",
    tanggalBerita: "07-12-2026",
    ringkasanBerita: "Pelaksanaan musyawarah perencanaan pembangunan tingkat daerah tahun ini mencatat peningkatan keterlibatan aktif kelompok perempuan dan komunitas disabilitas.",
    sumberMedia: "Berita Online",
    relevansi: "",
    catatan: "",
    indikatorTerdampak: "",
    dampakBekerja: "",
    dampakPengangguran: "",
    dampakBAK: "",
    dampakUpah: "",
    dampakKemiskinan: "",
    dampakKetimpangan: "",
    dampakIDI: "",
    verifikator: "",
    tanggalVerifikasi: "",
  },
  {
    tema: "IDI",
    tabName: "IDI",
    judulBerita: "Portal Keterbukaan Informasi Anggaran Daerah Raih Predikat Informatif Tahun 2026",
    sumberBerita: "https://berita-demo.example.id/demokrasi/portal-keterbukaan-anggaran-informatif",
    tanggalBerita: "06-12-2026",
    ringkasanBerita: "Komisi Informasi mencatat peningkatan kepatuhan badan publik dalam mempublikasikan dokumen anggaran dan pengadaan secara terbuka kepada masyarakat.",
    sumberMedia: "Berita Online",
    relevansi: "",
    catatan: "",
    indikatorTerdampak: "",
    dampakBekerja: "",
    dampakPengangguran: "",
    dampakBAK: "",
    dampakUpah: "",
    dampakKemiskinan: "",
    dampakKetimpangan: "",
    dampakIDI: "",
    verifikator: "",
    tanggalVerifikasi: "",
  },
];

export function createInitialDemoState(): DemoSessionState {
  let rowSeq = 1;
  const sheets: Record<TemaKey, Record<string, DemoNewsRow[]>> = {
    Ketenagakerjaan: {},
    Kemiskinan: { Kemiskinan: [] },
    Ketimpangan: { "Ketimpangan dan Kesenjangan": [] },
    IDI: { IDI: [] },
  };
  for (const tab of KETENAGAKERJAAN_TABS) {
    sheets.Ketenagakerjaan[tab] = [];
  }

  const pushRow = (
    tema: TemaKey,
    tabName: string,
    partial: Partial<DemoNewsRow> & {
      judulBerita: string;
      sumberBerita: string;
      tanggalBerita: string;
      ringkasanBerita: string;
    }
  ) => {
    const arr = sheets[tema][tabName];
    const no = arr.length + 1;
    arr.push(makeRow(rowSeq++, tema, tabName, no, partial));
  };

  // Ketenagakerjaan: 1. Pertanian
  pushRow("Ketenagakerjaan", "1. Pertanian, Kehutanan, dan Perikanan", {
    judulBerita: "Kemarau Panjang Rendam Irigasi Kering, 620 Hektare Sawah Terancam Puso",
    sumberBerita: "https://berita-demo.example.id/pertanian/620-hektare-sawah-kekeringan",
    tanggalBerita: "04-09-2026",
    ringkasanBerita: "Penurunan debit air sungai menyebabkan 620 hektare lahan padi di empat kecamatan mengalami kekeringan sedang hingga berat, mengancam pendapatan ratusan buruh tani musiman.",
    relevansi: "Relevan",
    indikatorTerdampak: "Ketenagakerjaan, Kemiskinan",
    dampakBekerja: "2. Penurunan",
    dampakPengangguran: "1. Peningkatan",
    dampakBAK: "3. Tetap",
    dampakUpah: "2. Penurunan",
    dampakKemiskinan: "1. Peningkatan",
    verifikator: "Rina Kartika",
    tanggalVerifikasi: "2026-11-26",
  });
  pushRow("Ketenagakerjaan", "1. Pertanian, Kehutanan, dan Perikanan", {
    judulBerita: "Program Kemitraan Kentang Industri Dampingi 240 Petani Lokal di Sentra Dataran Tinggi",
    sumberBerita: "https://berita-demo.example.id/pertanian/kemitraan-kentang-240-petani",
    tanggalBerita: "12-09-2026",
    ringkasanBerita: "Perusahaan pengolahan pangan menggandeng 240 petani lokal melalui skema pendampingan budidaya dan jaminan serapan panen untuk menstabilkan pendapatan petani.",
    relevansi: "Relevan",
    catatan: "Peningkatan keterampilan & kestabilan usaha petani",
    indikatorTerdampak: "Ketenagakerjaan",
    dampakBekerja: "1. Peningkatan",
    dampakPengangguran: "2. Penurunan",
    dampakBAK: "3. Tetap",
    dampakUpah: "1. Peningkatan",
    verifikator: "Dimas Pratama",
    tanggalVerifikasi: "2026-11-28",
  });
  pushRow("Ketenagakerjaan", "1. Pertanian, Kehutanan, dan Perikanan", {
    judulBerita: "Gelombang Tinggi 4 Meter di Pantai Selatan, Ratusan Nelayan Hentikan Aktivitas Melaut",
    sumberBerita: "https://berita-demo.example.id/perikanan/gelombang-tinggi-nelayan-berhenti-melaut",
    tanggalBerita: "18-10-2026",
    ringkasanBerita: "Cuaca ekstrem memaksa nelayan pesisir selatan menambatkan perahu selama sepekan sehingga mengurangi jam kerja dan pendapatan harian pekerja sektor perikanan tangkap.",
    relevansi: "Relevan",
    indikatorTerdampak: "Ketenagakerjaan, Kemiskinan",
    dampakBekerja: "2. Penurunan",
    dampakPengangguran: "1. Peningkatan",
    dampakUpah: "2. Penurunan",
    verifikator: "Rina Kartika",
    tanggalVerifikasi: "2026-11-29",
  });
  pushRow("Ketenagakerjaan", "1. Pertanian, Kehutanan, dan Perikanan", {
    judulBerita: "Budidaya Melon Greenhouse BUMDes Serap 35 Tenaga Kerja Muda Desa",
    sumberBerita: "https://berita-demo.example.id/pertanian/melon-greenhouse-serap-35-pemuda",
    tanggalBerita: "05-11-2026",
    ringkasanBerita: "Pengembangan 4 unit greenhouse melon premium oleh BUMDes berhasil menciptakan lapangan kerja baru bagi 35 pemuda lokal dengan omzet panen perdana Rp48 juta.",
    relevansi: "",
    verifikator: "",
    tanggalVerifikasi: "",
  });

  // Ketenagakerjaan: 2. Pertambangan
  pushRow("Ketenagakerjaan", "2. Pertambangan dan Penggalian", {
    judulBerita: "Penertiban 14 Lokasi Galian C Tanpa Izin Hentikan Aktivitas Ratusan Pekerja Tambang",
    sumberBerita: "https://berita-demo.example.id/tambang/penertiban-14-galian-c-ilegal",
    tanggalBerita: "16-11-2026",
    ringkasanBerita: "Tim gabungan menertibkan 14 titik galian pasir dan batu ilegal karena merusak lingkungan, berdampak langsung pada terhentinya aktivitas kerja penggali dan sopir truk material.",
    relevansi: "Relevan",
    indikatorTerdampak: "Ketenagakerjaan",
    dampakBekerja: "2. Penurunan",
    dampakPengangguran: "1. Peningkatan",
    dampakBAK: "3. Tetap",
    dampakUpah: "2. Penurunan",
    verifikator: "Nadia Kusuma",
    tanggalVerifikasi: "2026-12-01",
  });
  pushRow("Ketenagakerjaan", "2. Pertambangan dan Penggalian", {
    judulBerita: "Operasional Tambang Batu Kapur Dihentikan Sementara untuk Audit Keselamatan Kerja",
    sumberBerita: "https://berita-demo.example.id/tambang/audit-keselamatan-tambang-kapur",
    tanggalBerita: "22-09-2026",
    ringkasanBerita: "Pemerintah daerah menyegel sementara area penambangan batu kapur hingga pengelola memenuhi standar izin lingkungan dan keselamatan pekerja.",
    relevansi: "Relevan",
    indikatorTerdampak: "Ketenagakerjaan",
    dampakBekerja: "2. Penurunan",
    dampakPengangguran: "1. Peningkatan",
    verifikator: "Budi Santoso",
    tanggalVerifikasi: "2026-11-25",
  });

  // Ketenagakerjaan: 3. Industri Pengolahan
  pushRow("Ketenagakerjaan", "3. Industri Pengolahan", {
    judulBerita: "Pabrik Kendaraan Listrik Baru Resmi Beroperasi, Serap 4.500 Pekerja Tahap Awal",
    sumberBerita: "https://berita-demo.example.id/industri/pabrik-ev-resmi-serap-4500-pekerja",
    tanggalBerita: "03-09-2026",
    ringkasanBerita: "Fasilitas perakitan kendaraan listrik di kawasan industri baru berdiri di atas lahan 110 hektare dengan investasi Rp10,5 triliun, menyerap 4.500 pekerja lokal dan diproyeksikan mencapai 15.000 pekerja saat kapasitas penuh.",
    relevansi: "Relevan",
    catatan: "Serapan terbesar triwulan III; target penuh 15.000 pekerja",
    indikatorTerdampak: "Ketenagakerjaan, Kemiskinan",
    dampakBekerja: "1. Peningkatan",
    dampakPengangguran: "2. Penurunan",
    dampakBAK: "2. Penurunan",
    dampakUpah: "1. Peningkatan",
    dampakKemiskinan: "2. Penurunan",
    verifikator: "Rina Kartika",
    tanggalVerifikasi: "2026-11-27",
  });
  pushRow("Ketenagakerjaan", "3. Industri Pengolahan", {
    judulBerita: "Portal Kerja Daerah Catat 18.200 Pencari Kerja Terserap ke Sektor Manufaktur",
    sumberBerita: "https://berita-demo.example.id/industri/portal-kerja-18200-terserap-manufaktur",
    tanggalBerita: "24-11-2026",
    ringkasanBerita: "Optimalisasi portal lowongan digital oleh dinas ketenagakerjaan berhasil menyalurkan 18.200 pencari kerja sepanjang 2026, mayoritas terserap di pabrik padat karya dan elektronik.",
    relevansi: "Relevan",
    indikatorTerdampak: "Ketenagakerjaan",
    dampakBekerja: "1. Peningkatan",
    dampakPengangguran: "2. Penurunan",
    dampakBAK: "2. Penurunan",
    dampakUpah: "1. Peningkatan",
    verifikator: "Dimas Pratama",
    tanggalVerifikasi: "2026-12-02",
  });
  pushRow("Ketenagakerjaan", "3. Industri Pengolahan", {
    judulBerita: "Efisiensi Industri Tekstil Sepanjang 2026, 1.180 Pekerja Terdampak PHK",
    sumberBerita: "https://berita-demo.example.id/industri/efisiensi-tekstil-1180-pekerja-phk",
    tanggalBerita: "27-11-2026",
    ringkasanBerita: "Tekanan pesanan ekspor dan kenaikan biaya operasional menyebabkan 1.180 pekerja di beberapa pabrik tekstil dan serat sintetis mengalami pemutusan hubungan kerja sejak awal tahun.",
    relevansi: "Relevan",
    catatan: "Mayoritas pekerja kontrak tidak diperpanjang",
    indikatorTerdampak: "Ketenagakerjaan, Kemiskinan",
    dampakBekerja: "2. Penurunan",
    dampakPengangguran: "1. Peningkatan",
    dampakBAK: "1. Peningkatan",
    dampakUpah: "2. Penurunan",
    dampakKemiskinan: "1. Peningkatan",
    verifikator: "Nadia Kusuma",
    tanggalVerifikasi: "2026-12-02",
  });
  pushRow("Ketenagakerjaan", "3. Industri Pengolahan", {
    judulBerita: "450 Pekerja Terdampak PHK Ikuti Pelatihan Reskilling Otomasi & Menjahit",
    sumberBerita: "https://berita-demo.example.id/industri/450-pekerja-phk-pelatihan-reskilling",
    tanggalBerita: "15-11-2026",
    ringkasanBerita: "Balai Latihan Kerja daerah menggelar pelatihan berbasis kompetensi bagi 450 pekerja terdampak PHK yang terhubung langsung dengan kebutuhan tenaga terampil 12 pabrik garmen.",
    relevansi: "Relevan",
    indikatorTerdampak: "Ketenagakerjaan",
    dampakBekerja: "1. Peningkatan",
    dampakPengangguran: "2. Penurunan",
    verifikator: "Dimas Pratama",
    tanggalVerifikasi: "2026-12-01",
  });
  pushRow("Ketenagakerjaan", "3. Industri Pengolahan", {
    judulBerita: "Pabrik Elektronik Rumah Tangga Ekspansi Lini Produksi AC dan Kulkas",
    sumberBerita: "https://berita-demo.example.id/industri/ekspansi-pabrik-elektronik-3-juta-unit",
    tanggalBerita: "14-10-2026",
    ringkasanBerita: "Produsen peralatan elektronik memperluas fasilitas manufaktur dengan kapasitas 3 juta unit per tahun guna memperkuat basis ekspor kawasan ASEAN.",
    relevansi: "Relevan",
    catatan: "Belum disebutkan angka pasti tambahan pekerja",
    indikatorTerdampak: "Ketenagakerjaan",
    dampakBekerja: "1. Peningkatan",
    dampakPengangguran: "2. Penurunan",
    verifikator: "Budi Santoso",
    tanggalVerifikasi: "2026-11-30",
  });
  pushRow("Ketenagakerjaan", "3. Industri Pengolahan", {
    judulBerita: "Pameran Produk Kerajinan Nasional Catat Kunjungan Meriah di Akhir Pekan",
    sumberBerita: "https://berita-demo.example.id/gaya-hidup/pameran-kerajinan-akhir-pekan",
    tanggalBerita: "19-10-2026",
    ringkasanBerita: "Acara pameran tahunan dimeriahkan pertunjukan musik dan kuliner, tanpa memuat data penyerapan tenaga kerja atau indikator ekonomi ketenagakerjaan.",
    relevansi: "Tidak Relevan",
    catatan: "Berita seremonial/hiburan tanpa dampak ketenagakerjaan",
    verifikator: "Rina Kartika",
    tanggalVerifikasi: "2026-11-28",
  });
  pushRow("Ketenagakerjaan", "3. Industri Pengolahan", {
    judulBerita: "Produsen Pangan Olahan Bangun Pabrik Baru Senilai Rp2,1 Triliun, Target Operasi 2028",
    sumberBerita: "https://berita-demo.example.id/industri/pabrik-pangan-olahan-rp2-triliun",
    tanggalBerita: "02-12-2026",
    ringkasanBerita: "Peletakan batu pertama pabrik pengolahan kakao dan pangan modern di kawasan industri timur mulai menyerap pekerja konstruksi dan diproyeksikan merekrut 600 operator saat beroperasi.",
    relevansi: "",
    verifikator: "",
    tanggalVerifikasi: "",
  });

  // Ketenagakerjaan: 6. Konstruksi
  pushRow("Ketenagakerjaan", "6. Konstruksi", {
    judulBerita: "Pembangunan Jembatan Gantung Desa Gunakan Skema Padat Karya Lokal",
    sumberBerita: "https://berita-demo.example.id/konstruksi/jembatan-padat-karya-lokal",
    tanggalBerita: "14-09-2026",
    ringkasanBerita: "Pekerjaan rekonstruksi jembatan penghubung antar-desa senilai Rp480 juta memprioritaskan tenaga kerja lokal dengan target penyelesaian 60 hari kerja.",
    relevansi: "Relevan",
    indikatorTerdampak: "Ketenagakerjaan",
    dampakBekerja: "1. Peningkatan",
    dampakPengangguran: "2. Penurunan",
    dampakUpah: "1. Peningkatan",
    verifikator: "Nadia Kusuma",
    tanggalVerifikasi: "2026-11-26",
  });
  pushRow("Ketenagakerjaan", "6. Konstruksi", {
    judulBerita: "Percepatan Pembangunan Rest Area Jalan Tol Serap Pekerja Konstruksi Regional",
    sumberBerita: "https://berita-demo.example.id/konstruksi/rest-area-tol-serap-pekerja",
    tanggalBerita: "30-11-2026",
    ringkasanBerita: "Operator jalan tol mempercepat konstruksi fasilitas rest area dan UMKM menjelang masa libur akhir tahun, melibatkan ratusan pekerja lapangan.",
    relevansi: "",
    verifikator: "",
    tanggalVerifikasi: "",
  });

  // Ketenagakerjaan: 7. Perdagangan
  pushRow("Ketenagakerjaan", "7. Perdagangan Besar dan Eceran; Reparasi Kendaraan", {
    judulBerita: "Bursa Kerja Daring Sektor Ritel Buka 650 Lowongan Termasuk Kuota Disabilitas",
    sumberBerita: "https://berita-demo.example.id/perdagangan/bursa-kerja-ritel-650-lowongan",
    tanggalBerita: "24-09-2026",
    ringkasanBerita: "Dua jaringan minimarket membuka total 650 posisi staf ritel dan gudang melalui aplikasi pencarian kerja daerah, termasuk 100 formasi khusus penyandang disabilitas.",
    relevansi: "Relevan",
    indikatorTerdampak: "Ketenagakerjaan",
    dampakBekerja: "1. Peningkatan",
    dampakPengangguran: "2. Penurunan",
    dampakBAK: "3. Tetap",
    dampakUpah: "1. Peningkatan",
    verifikator: "Dimas Pratama",
    tanggalVerifikasi: "2026-12-01",
  });
  pushRow("Ketenagakerjaan", "7. Perdagangan Besar dan Eceran; Reparasi Kendaraan", {
    judulBerita: "Kebakaran Pasar Tradisional Hanguskan 320 Kios, Aktivitas Pedagang Terhenti Sementara",
    sumberBerita: "https://berita-demo.example.id/perdagangan/kebakaran-pasar-320-kios",
    tanggalBerita: "22-10-2026",
    ringkasanBerita: "Sebanyak 320 kios dan los terdampak kebakaran pasar daerah. Pemerintah setempat menyiapkan lapak relokasi darurat agar pedagang dapat kembali berusaha.",
    relevansi: "Relevan",
    indikatorTerdampak: "Ketenagakerjaan, Kemiskinan",
    dampakBekerja: "2. Penurunan",
    dampakPengangguran: "1. Peningkatan",
    dampakUpah: "2. Penurunan",
    verifikator: "Rina Kartika",
    tanggalVerifikasi: "2026-11-29",
  });

  // Ketenagakerjaan: 8. Transportasi
  pushRow("Ketenagakerjaan", "8. Transportasi dan Pergudangan", {
    judulBerita: "Perusahaan Logistik Rantai Dingin Buka Hub Pengiriman Baru di Wilayah Perkotaan",
    sumberBerita: "https://berita-demo.example.id/transportasi/logistik-rantai-dingin-hub-baru",
    tanggalBerita: "26-09-2026",
    ringkasanBerita: "Pembukaan gudang berpendingin dan penambahan armada distribusi produk beku mendorong penyerapan pengemudi, admin logistik, dan tenaga bongkar muat.",
    relevansi: "Relevan",
    indikatorTerdampak: "Ketenagakerjaan",
    dampakBekerja: "1. Peningkatan",
    dampakPengangguran: "2. Penurunan",
    verifikator: "Budi Santoso",
    tanggalVerifikasi: "2026-11-27",
  });
  pushRow("Ketenagakerjaan", "8. Transportasi dan Pergudangan", {
    judulBerita: "Maskapai Penerbangan Perintis Buka Rekrutmen 8 Posisi Teknis dan Operasional",
    sumberBerita: "https://berita-demo.example.id/transportasi/rekrutmen-maskapai-8-posisi",
    tanggalBerita: "09-10-2026",
    ringkasanBerita: "Operator penerbangan regional membuka lowongan bagi lulusan S1 untuk penempatan kantor operasional dan bandara perintis.",
    relevansi: "Relevan",
    indikatorTerdampak: "Ketenagakerjaan",
    dampakBekerja: "1. Peningkatan",
    dampakPengangguran: "2. Penurunan",
    verifikator: "Budi Santoso",
    tanggalVerifikasi: "2026-12-01",
  });

  // Ketenagakerjaan: 9. Akomodasi & Mamin
  pushRow("Ketenagakerjaan", "9. Penyediaan Akomodasi dan Makan Minum", {
    judulBerita: "Sengketa PHK 95 Karyawan Hotel Bintang Empat Mediasi di Dinas Ketenagakerjaan",
    sumberBerita: "https://berita-demo.example.id/akomodasi/mediasi-phk-95-karyawan-hotel",
    tanggalBerita: "14-09-2026",
    ringkasanBerita: "Sebanyak 95 karyawan tetap dan kontrak hotel mengadukan pemutusan hubungan kerja sepihak dan menuntut kepastian hak pesangon melalui mediasi tripartit.",
    relevansi: "Relevan",
    indikatorTerdampak: "Ketenagakerjaan, Kemiskinan, Ketimpangan",
    dampakBekerja: "2. Penurunan",
    dampakPengangguran: "1. Peningkatan",
    dampakBAK: "3. Tetap",
    dampakUpah: "2. Penurunan",
    verifikator: "Nadia Kusuma",
    tanggalVerifikasi: "2026-11-26",
  });
  pushRow("Ketenagakerjaan", "9. Penyediaan Akomodasi dan Makan Minum", {
    judulBerita: "Pusat Kuliner Baru Resmi Dibuka, 160 Tenant UMKM Mulai Beroperasi",
    sumberBerita: "https://berita-demo.example.id/akomodasi/pusat-kuliner-160-tenant-umkm",
    tanggalBerita: "17-09-2026",
    ringkasanBerita: "Revitalisasi kawasan kuliner kota menampung 160 tenant makanan dan minuman lokal yang rata-rata mempekerjakan 2 hingga 4 karyawan per gerai.",
    relevansi: "Relevan",
    indikatorTerdampak: "Ketenagakerjaan",
    dampakBekerja: "1. Peningkatan",
    dampakPengangguran: "2. Penurunan",
    verifikator: "Rina Kartika",
    tanggalVerifikasi: "2026-11-28",
  });

  // Ketenagakerjaan: 10. Infokom
  pushRow("Ketenagakerjaan", "10. Informasi dan Komunikasi", {
    judulBerita: "Operator Telekomunikasi Buka 200 Formasi Teknisi Jaringan & Layanan Digital",
    sumberBerita: "https://berita-demo.example.id/infokom/telekomunikasi-buka-200-formasi",
    tanggalBerita: "24-09-2026",
    ringkasanBerita: "Dalam rangkaian bursa kerja daring regional, operator telekomunikasi membuka 200 lowongan untuk posisi teknisi lapangan dan pemasaran layanan broadband.",
    relevansi: "Relevan",
    indikatorTerdampak: "Ketenagakerjaan",
    dampakBekerja: "1. Peningkatan",
    dampakPengangguran: "2. Penurunan",
    dampakUpah: "1. Peningkatan",
    verifikator: "Dimas Pratama",
    tanggalVerifikasi: "2026-12-01",
  });

  // Ketenagakerjaan: 11. Jasa Keuangan
  pushRow("Ketenagakerjaan", "11. Jasa Keuangan dan Asuransi", {
    judulBerita: "Regulator Cabut Izin 15 BPR Sepanjang 2026, Termasuk 3 Bank Daerah",
    sumberBerita: "https://berita-demo.example.id/keuangan/pencabutan-izin-15-bpr-2026",
    tanggalBerita: "28-11-2026",
    ringkasanBerita: "Penutupan 15 Bank Perekonomian Rakyat sepanjang tahun berdampak pada pengurangan karyawan perbankan mikro dan proses likuidasi oleh LPS.",
    relevansi: "Relevan",
    indikatorTerdampak: "Ketenagakerjaan",
    dampakBekerja: "2. Penurunan",
    dampakPengangguran: "1. Peningkatan",
    verifikator: "Nadia Kusuma",
    tanggalVerifikasi: "2026-12-02",
  });

  // Ketenagakerjaan: 13. Jasa Perusahaan
  pushRow("Ketenagakerjaan", "13. Jasa Perusahaan", {
    judulBerita: "Job Fair Virtual Daerah 2026 Hadirkan 45 Perusahaan dan 1.350 Lowongan Kerja",
    sumberBerita: "https://berita-demo.example.id/karir/job-fair-virtual-45-perusahaan-1350-loker",
    tanggalBerita: "29-10-2026",
    ringkasanBerita: "Bursa kerja virtual lintas sektor membuka 1.350 lowongan dari 45 perusahaan nasional dan multinasional dengan jumlah pendaftar mencapai 4.200 pencari kerja.",
    relevansi: "Relevan",
    indikatorTerdampak: "Ketenagakerjaan",
    dampakBekerja: "1. Peningkatan",
    dampakPengangguran: "2. Penurunan",
    verifikator: "Rina Kartika",
    tanggalVerifikasi: "2026-12-01",
  });

  // Ketenagakerjaan: 14. Administrasi Pemerintahan
  pushRow(
    "Ketenagakerjaan",
    "14. Administrasi Pemerintahan, Pertahanan, dan Jaminan Sosial Wajib",
    {
      judulBerita: "24 ASN Pemerintah Kota Masuki Masa Pensiun per November 2026",
      sumberBerita: "https://berita-demo.example.id/pemerintahan/24-asn-pensiun-november-2026",
      tanggalBerita: "02-11-2026",
      ringkasanBerita: "Badan Kepegawaian Daerah mencatat 24 aparatur sipil negara memasuki batas usia pensiun pada periode November 2026.",
      relevansi: "Relevan",
      indikatorTerdampak: "Ketenagakerjaan",
      dampakBekerja: "2. Penurunan",
      dampakBAK: "1. Peningkatan",
      verifikator: "Budi Santoso",
      tanggalVerifikasi: "2026-11-28",
    }
  );

  // Ketenagakerjaan: 15. Jasa Pendidikan
  pushRow("Ketenagakerjaan", "15. Jasa Pendidikan", {
    judulBerita: "Gelombang Pensiun Picu Kekurangan 1.450 Guru SD dan SMP di Wilayah Perkotaan",
    sumberBerita: "https://berita-demo.example.id/pendidikan/kekurangan-1450-guru-sd-smp",
    tanggalBerita: "25-11-2026",
    ringkasanBerita: "Dinas Pendidikan melaporkan defisit sekitar 1.450 tenaga pengajar negeri akibat tingginya angka pensiun dalam dua tahun terakhir, mendorong usulan formasi PPPK baru.",
    relevansi: "Relevan",
    indikatorTerdampak: "Ketenagakerjaan",
    dampakBekerja: "2. Penurunan",
    dampakBAK: "1. Peningkatan",
    verifikator: "Dimas Pratama",
    tanggalVerifikasi: "2026-12-02",
  });
  pushRow("Ketenagakerjaan", "15. Jasa Pendidikan", {
    judulBerita: "Program Pemagangan Lulusan Perguruan Tinggi Lepas 240 Peserta Siap Kerja",
    sumberBerita: "https://berita-demo.example.id/pendidikan/pemagangan-240-lulusan-pt",
    tanggalBerita: "21-09-2026",
    ringkasanBerita: "Sebanyak 240 lulusan baru perguruan tinggi diberangkatkan mengikuti program pemagangan industri selama 6 bulan guna mempercepat transisi ke dunia kerja.",
    relevansi: "Relevan",
    indikatorTerdampak: "Ketenagakerjaan",
    dampakBekerja: "1. Peningkatan",
    dampakPengangguran: "2. Penurunan",
    verifikator: "Rina Kartika",
    tanggalVerifikasi: "2026-11-27",
  });

  // Ketenagakerjaan: 16. Jasa Kesehatan
  pushRow("Ketenagakerjaan", "16. Jasa Kesehatan dan Kegiatan Sosial", {
    judulBerita: "RSUD Daerah Buka Rekrutmen BLUD Gelombang III dengan 58 Formasi Tenaga Kesehatan",
    sumberBerita: "https://berita-demo.example.id/kesehatan/rsud-buka-58-formasi-blud",
    tanggalBerita: "26-11-2026",
    ringkasanBerita: "Rumah Sakit Umum Daerah membuka rekrutmen pegawai non-ASN BLUD sebanyak 58 formasi untuk dokter, perawat, apoteker, dan tenaga penunjang medis.",
    relevansi: "Relevan",
    indikatorTerdampak: "Ketenagakerjaan",
    dampakBekerja: "1. Peningkatan",
    dampakPengangguran: "2. Penurunan",
    verifikator: "Nadia Kusuma",
    tanggalVerifikasi: "2026-12-02",
  });

  // Ketenagakerjaan: 17. Jasa Lainnya
  pushRow("Ketenagakerjaan", "17. Jasa Lainnya", {
    judulBerita: "8 Destinasi Wisata Alam Populer untuk Liburan Akhir Pekan Bersama Keluarga",
    sumberBerita: "https://berita-demo.example.id/wisata/8-destinasi-wisata-populer",
    tanggalBerita: "21-09-2026",
    ringkasanBerita: "Daftar rekomendasi tempat wisata alam dan spot foto favorit wisatawan menjelang musim libur sekolah.",
    relevansi: "Tidak Relevan",
    catatan: "Konten lifestyle/pariwisata, bukan fenomena ketenagakerjaan",
    verifikator: "Budi Santoso",
    tanggalVerifikasi: "2026-11-26",
  });

  // Kemiskinan
  pushRow("Kemiskinan", "Kemiskinan", {
    judulBerita: "Harga Beras Medium Naik Rp1.200 per Kg, Rumah Tangga Miskin Kurangi Belanja Lauk",
    sumberBerita: "https://berita-demo.example.id/kemiskinan/harga-beras-naik-tekan-daya-beli",
    tanggalBerita: "10-10-2026",
    ringkasanBerita: "Kenaikan harga beras di pasar tradisional menekan pengeluaran pokok keluarga prasejahtera, mendorong pemerintah daerah menggelar operasi pasar murah di 18 titik.",
    relevansi: "Relevan",
    indikatorTerdampak: "Kemiskinan",
    dampakKemiskinan: "1. Peningkatan",
    dampakUpah: "2. Penurunan",
    verifikator: "Rina Kartika",
    tanggalVerifikasi: "2026-11-28",
  });
  pushRow("Kemiskinan", "Kemiskinan", {
    judulBerita: "Program Rehabilitasi 450 Rumah Tidak Layak Huni Rampung di 12 Kecamatan",
    sumberBerita: "https://berita-demo.example.id/kemiskinan/rehabilitasi-450-rutilahu-rampung",
    tanggalBerita: "04-11-2026",
    ringkasanBerita: "Bantuan perbaikan hunian layak bagi 450 keluarga berpenghasilan rendah telah selesai dilaksanakan dengan melibatkan tukang bangunan warga setempat.",
    relevansi: "Relevan",
    indikatorTerdampak: "Kemiskinan, Ketenagakerjaan",
    dampakKemiskinan: "2. Penurunan",
    dampakBekerja: "1. Peningkatan",
    verifikator: "Dimas Pratama",
    tanggalVerifikasi: "2026-12-01",
  });
  pushRow("Kemiskinan", "Kemiskinan", {
    judulBerita: "Pemutakhiran Data Tunggal Sosial Ekonomi Verifikasi Ulang 14.500 Penerima Bansos",
    sumberBerita: "https://berita-demo.example.id/kemiskinan/verifikasi-dtsen-14500-kpm",
    tanggalBerita: "19-11-2026",
    ringkasanBerita: "Dinas Sosial bersama pendamping desa melakukan verifikasi lapangan terhadap 14.500 keluarga penerima manfaat guna meningkatkan ketepatan sasaran PKH dan BPNT.",
    relevansi: "Relevan",
    indikatorTerdampak: "Kemiskinan",
    dampakKemiskinan: "2. Penurunan",
    verifikator: "Nadia Kusuma",
    tanggalVerifikasi: "2026-12-02",
  });
  pushRow("Kemiskinan", "Kemiskinan", {
    judulBerita: "Sebanyak 320 Keluarga Penerima PKH Lulus Graduasi Mandiri Lewat Usaha Mikro",
    sumberBerita: "https://berita-demo.example.id/kemiskinan/320-kpm-pkh-graduasi-mandiri",
    tanggalBerita: "26-11-2026",
    ringkasanBerita: "Pendampingan modal usaha mikro dan pemasaran digital berhasil mengantarkan 320 keluarga penerima manfaat keluar dari kepesertaan bantuan sosial secara mandiri.",
    relevansi: "Relevan",
    indikatorTerdampak: "Kemiskinan, Ketenagakerjaan",
    dampakKemiskinan: "2. Penurunan",
    dampakBekerja: "1. Peningkatan",
    dampakUpah: "1. Peningkatan",
    verifikator: "Budi Santoso",
    tanggalVerifikasi: "2026-12-03",
  });
  pushRow("Kemiskinan", "Kemiskinan", {
    judulBerita: "Kelangkaan LPG 3 Kg Bersubsidi di Tiga Kecamatan Bebani Pengeluaran Rumah Tangga",
    sumberBerita: "https://berita-demo.example.id/kemiskinan/kelangkaan-lpg-3kg-tiga-kecamatan",
    tanggalBerita: "03-12-2026",
    ringkasanBerita: "Keterlambatan pasokan gas bersubsidi menyebabkan harga eceran melambung hingga Rp25.000 per tabung dan mengganggu operasional pedagang makanan kecil.",
    relevansi: "",
    verifikator: "",
    tanggalVerifikasi: "",
  });

  // Ketimpangan
  pushRow("Ketimpangan", "Ketimpangan dan Kesenjangan", {
    judulBerita: "Kesenjangan Akses Fasilitas Kesehatan Antarwilayah Utara dan Selatan Masih Tinggi",
    sumberBerita: "https://berita-demo.example.id/ketimpangan/kesenjangan-faskes-utara-selatan",
    tanggalBerita: "15-10-2026",
    ringkasanBerita: "Rasio dokter spesialis dan rumah sakit rujukan di wilayah perkotaan tercatat tiga kali lebih tinggi dibandingkan kabupaten bagian selatan.",
    relevansi: "Relevan",
    indikatorTerdampak: "Ketimpangan",
    dampakKetimpangan: "1. Peningkatan",
    verifikator: "Dimas Pratama",
    tanggalVerifikasi: "2026-11-29",
  });
  pushRow("Ketimpangan", "Ketimpangan dan Kesenjangan", {
    judulBerita: "Beasiswa Pendidikan Tinggi Daerah Jangkau 1.200 Mahasiswa dari Keluarga Kurang Mampu",
    sumberBerita: "https://berita-demo.example.id/ketimpangan/beasiswa-1200-mahasiswa-daerah",
    tanggalBerita: "08-11-2026",
    ringkasanBerita: "Program beasiswa afirmasi memprioritaskan calon mahasiswa dari wilayah perdesaan guna mempersempit kesenjangan akses pendidikan tinggi.",
    relevansi: "Relevan",
    indikatorTerdampak: "Ketimpangan, Kemiskinan",
    dampakKetimpangan: "2. Penurunan",
    dampakKemiskinan: "2. Penurunan",
    verifikator: "Rina Kartika",
    tanggalVerifikasi: "2026-12-01",
  });
  pushRow("Ketimpangan", "Ketimpangan dan Kesenjangan", {
    judulBerita: "Kredit Usaha Mikro Tanpa Agunan Salurkan Rp85 Miliar ke Pelaku UMKM Perempuan",
    sumberBerita: "https://berita-demo.example.id/ketimpangan/kredit-mikro-rp85-miliar-umkm",
    tanggalBerita: "23-11-2026",
    ringkasanBerita: "Perluasan inklusi keuangan daerah menyalurkan pembiayaan mikro berbunga rendah kepada 6.400 pelaku UMKM perempuan di sektor pangan dan kerajinan.",
    relevansi: "",
    verifikator: "",
    tanggalVerifikasi: "",
  });

  // IDI
  pushRow("IDI", "IDI", {
    judulBerita: "Dialog Publik Revisi Peraturan Daerah Libatkan 42 Organisasi Masyarakat Sipil",
    sumberBerita: "https://berita-demo.example.id/idi/dialog-publik-perda-42-ormas",
    tanggalBerita: "18-10-2026",
    ringkasanBerita: "DPRD bersama pemerintah daerah menyelenggarakan konsultasi publik terbuka yang dihadiri 42 perwakilan organisasi masyarakat, akademisi, dan serikat pekerja.",
    relevansi: "Relevan",
    indikatorTerdampak: "IDI",
    dampakIDI: "1. Peningkatan",
    verifikator: "Nadia Kusuma",
    tanggalVerifikasi: "2026-11-30",
  });
  pushRow("IDI", "IDI", {
    judulBerita: "Aksi Unjuk Rasa Serikat Pekerja Berlangsung Damai dan Diterima Perwakilan Daerah",
    sumberBerita: "https://berita-demo.example.id/idi/aksi-damai-serikat-pekerja",
    tanggalBerita: "12-11-2026",
    ringkasanBerita: "Penyampaian aspirasi terkait penetapan upah minimum berlangsung tertib dengan audiensi langsung bersama dewan pengupahan daerah.",
    relevansi: "Relevan",
    indikatorTerdampak: "IDI, Ketenagakerjaan",
    dampakIDI: "1. Peningkatan",
    verifikator: "Budi Santoso",
    tanggalVerifikasi: "2026-12-01",
  });
  pushRow("IDI", "IDI", {
    judulBerita: "Survei Indeks Kepuasan Layanan Informasi Publik Daerah Meningkat Jadi 84,6 Poin",
    sumberBerita: "https://berita-demo.example.id/idi/indeks-layanan-informasi-publik-846",
    tanggalBerita: "01-12-2026",
    ringkasanBerita: "Digitalisasi permohonan informasi publik memangkas waktu respon rata-rata instansi dari 10 hari kerja menjadi 3 hari kerja.",
    relevansi: "",
    verifikator: "",
    tanggalVerifikasi: "",
  });

  // Sampel riwayat export awal untuk akun demo.
  const sampleExportedKetenagakerjaan: Record<string, string> = {};
  const markPreExported = (tabName: string, idx0: number, ts: string) => {
    const row = sheets.Ketenagakerjaan[tabName]?.[idx0];
    if (!row) return;
    const k = `${tabName}::${computeExportArticleKey(row.sumberBerita, row.judulBerita)}`;
    sampleExportedKetenagakerjaan[k] = ts;
  };
  markPreExported("1. Pertanian, Kehutanan, dan Perikanan", 0, "03-12-2026 14:37");
  markPreExported("1. Pertanian, Kehutanan, dan Perikanan", 1, "03-12-2026 14:37");
  markPreExported("3. Industri Pengolahan", 0, "03-12-2026 14:37");
  markPreExported("3. Industri Pengolahan", 1, "03-12-2026 14:37");
  markPreExported("3. Industri Pengolahan", 2, "03-12-2026 14:37");

  const defaultSchedules: Record<string, DemoScheduleConfig> = {
    ALL: {
      frekuensi: "Harian",
      waktuEksekusi: "03:00",
      modeRentang: "H-1",
      dariTanggal: "2026-12-01",
      sampaiTanggal: "2026-12-07",
      maxBerita: "-",
      schedulerAktif: true,
      lastRunSlot: "2026-12-07 03:00",
      lastRunStatus: "Berhasil (07-12-2026 03:18 WIB) - +24 berita baru",
    },
    Ketenagakerjaan: {
      frekuensi: "Harian",
      waktuEksekusi: "03:00",
      modeRentang: "H-1",
      dariTanggal: "2026-12-01",
      sampaiTanggal: "2026-12-07",
      maxBerita: "-",
      schedulerAktif: true,
      lastRunSlot: "2026-12-07 03:00",
      lastRunStatus: "Berhasil (07-12-2026 03:11 WIB) - +14 berita baru",
    },
    Kemiskinan: {
      frekuensi: "Harian",
      waktuEksekusi: "03:30",
      modeRentang: "H-1",
      dariTanggal: "2026-12-01",
      sampaiTanggal: "2026-12-07",
      maxBerita: "-",
      schedulerAktif: true,
      lastRunSlot: "2026-12-07 03:30",
      lastRunStatus: "Berhasil (07-12-2026 03:35 WIB) - +5 berita baru",
    },
    Ketimpangan: {
      frekuensi: "Harian",
      waktuEksekusi: "04:00",
      modeRentang: "H-1",
      dariTanggal: "2026-12-01",
      sampaiTanggal: "2026-12-07",
      maxBerita: "-",
      schedulerAktif: true,
      lastRunSlot: "2026-12-07 04:00",
      lastRunStatus: "Berhasil (07-12-2026 04:03 WIB) - +3 berita baru",
    },
    IDI: {
      frekuensi: "Harian",
      waktuEksekusi: "04:30",
      modeRentang: "H-1",
      dariTanggal: "2026-12-01",
      sampaiTanggal: "2026-12-07",
      maxBerita: "-",
      schedulerAktif: true,
      lastRunSlot: "2026-12-07 04:30",
      lastRunStatus: "Berhasil (07-12-2026 04:32 WIB) - +2 berita baru",
    },
  };

  const defaultLogs: DemoCrawlLogItem[] = [
    {
      id: 10,
      db_key: "Ketenagakerjaan",
      sektor: "SEMUA",
      trigger_type: "Otomatis (Scheduler)",
      started_at_wib: "07-12-2026 03:00:05",
      finished_at_wib: "07-12-2026 03:11:24",
      duration_sec: 679,
      dari_tanggal: "2026-12-06",
      sampai_tanggal: "2026-12-06",
      max_berita: "-",
      status: "Berhasil",
      berita_didapat: 14,
      message: "Selesai. 17/17 sektor diproses (4 batch), +14 berita baru.",
    },
    {
      id: 9,
      db_key: "Kemiskinan",
      sektor: "SEMUA",
      trigger_type: "Otomatis (Scheduler)",
      started_at_wib: "07-12-2026 03:30:02",
      finished_at_wib: "07-12-2026 03:34:41",
      duration_sec: 279,
      dari_tanggal: "2026-12-06",
      sampai_tanggal: "2026-12-06",
      max_berita: "-",
      status: "Berhasil",
      berita_didapat: 5,
      message: "Selesai! Total 5 berita baru berhasil disimpan ke tab Kemiskinan.",
    },
    {
      id: 8,
      db_key: "Ketimpangan",
      sektor: "SEMUA",
      trigger_type: "Otomatis (Scheduler)",
      started_at_wib: "07-12-2026 04:00:04",
      finished_at_wib: "07-12-2026 04:02:50",
      duration_sec: 166,
      dari_tanggal: "2026-12-06",
      sampai_tanggal: "2026-12-06",
      max_berita: "-",
      status: "Berhasil",
      berita_didapat: 3,
      message: "Selesai! Total 3 berita baru berhasil disimpan.",
    },
    {
      id: 7,
      db_key: "IDI",
      sektor: "SEMUA",
      trigger_type: "Otomatis (Scheduler)",
      started_at_wib: "07-12-2026 04:30:01",
      finished_at_wib: "07-12-2026 04:32:12",
      duration_sec: 131,
      dari_tanggal: "2026-12-06",
      sampai_tanggal: "2026-12-06",
      max_berita: "-",
      status: "Berhasil",
      berita_didapat: 2,
      message: "Selesai! Total 2 berita baru berhasil disimpan.",
    },
    {
      id: 6,
      db_key: "Ketenagakerjaan",
      sektor: "3. Industri Pengolahan",
      trigger_type: "Manual",
      started_at_wib: "06-12-2026 14:15:10",
      finished_at_wib: "06-12-2026 14:16:38",
      duration_sec: 88,
      dari_tanggal: "2026-12-01",
      sampai_tanggal: "2026-12-05",
      max_berita: "25",
      status: "Berhasil",
      berita_didapat: 8,
      message: "Penarikan manual sektor 3. Industri Pengolahan selesai (+8 berita).",
    },
    {
      id: 5,
      db_key: "Kemiskinan",
      sektor: "SEMUA",
      trigger_type: "Manual",
      started_at_wib: "05-12-2026 10:05:00",
      finished_at_wib: "05-12-2026 10:05:32",
      duration_sec: 32,
      dari_tanggal: "2026-12-01",
      sampai_tanggal: "2026-12-04",
      max_berita: "25",
      status: "Gagal",
      berita_didapat: 0,
      message: "Gagal menarik berita: server sumber sedang sibuk, coba lagi nanti.",
    },
  ];

  const defaultTrash: DemoTrashItem[] = [
    {
      id: 1,
      tema: "Ketenagakerjaan",
      tabName: "3. Industri Pengolahan",
      judulBerita: "Duplikat Berita: Pabrik Kendaraan Listrik Baru Resmi Beroperasi",
      sumberBerita: "https://berita-demo.example.id/duplikat/pabrik-ev-kawasan-copy",
      tanggalBerita: "03-09-2026",
      ringkasanBerita: "Berita duplikat dari media lain mengenai peresmian pabrik kendaraan listrik yang sama.",
      sumberMedia: "Berita Online",
      relevansi: "Tidak Relevan",
      catatan: "Duplikat berita utama",
      indikatorTerdampak: "",
      dampakBekerja: "",
      dampakPengangguran: "",
      dampakBAK: "",
      dampakUpah: "",
      dampakKemiskinan: "",
      dampakKetimpangan: "",
      dampakIDI: "",
      verifikator: "Rina Kartika",
      tanggalVerifikasi: "2026-11-30",
      deletedBy: "Rina Kartika",
      deletedAtWib: "04-12-2026 09:15",
    },
    {
      id: 2,
      tema: "Kemiskinan",
      tabName: "Kemiskinan",
      judulBerita: "Promo Diskon Belanja Akhir Tahun di Pusat Perbelanjaan Modern",
      sumberBerita: "https://berita-demo.example.id/promo/diskon-akhir-tahun",
      tanggalBerita: "20-11-2026",
      ringkasanBerita: "Artikel promosi ritel akhir tahun tanpa kaitan dengan indikator kemiskinan.",
      sumberMedia: "Berita Online",
      relevansi: "Tidak Relevan",
      catatan: "Bukan berita sosial ekonomi",
      indikatorTerdampak: "",
      dampakBekerja: "",
      dampakPengangguran: "",
      dampakBAK: "",
      dampakUpah: "",
      dampakKemiskinan: "",
      dampakKetimpangan: "",
      dampakIDI: "",
      verifikator: "Dimas Pratama",
      tanggalVerifikasi: "2026-12-01",
      deletedBy: "Dimas Pratama",
      deletedAtWib: "05-12-2026 11:20",
    },
  ];

  // Salin seed kata kunci dan wilayah, lalu isi metrik crawl awal agar selaras dengan log.
  const clonedKeywords: KeywordItem[] = (
    JSON.parse(JSON.stringify(INITIAL_KEYWORDS)) as KeywordItem[]
  ).map((kw, idx) => {
    const temaTabs = sheets[kw.tema] || {};
    const matchedRows = temaTabs[kw.sektor]?.length
      ? temaTabs[kw.sektor].length
      : Object.values(temaTabs).reduce((sum, arr) => sum + arr.length, 0);
    const hasSeedActivity = kw.aktif && matchedRows > 0 && idx % 3 === 0;
    return {
      ...kw,
      artikelTerjaring: hasSeedActivity ? Math.max(1, Math.min(matchedRows, 4)) : 0,
      terakhirCrawl: hasSeedActivity ? "07-12-2026 03:02 WIB" : "Belum dieksekusi",
    };
  });
  const clonedWilayah: WilayahItem[] = JSON.parse(
    JSON.stringify(INITIAL_WILAYAH)
  );

  return {
    version: 1,
    users: JSON.parse(JSON.stringify(DEFAULT_DEMO_USERS)),
    sheets,
    trash: defaultTrash,
    keywords: clonedKeywords,
    wilayah: clonedWilayah,
    baselineKeywords: JSON.parse(JSON.stringify(clonedKeywords)),
    baselineWilayah: JSON.parse(JSON.stringify(clonedWilayah)),
    baselineMeta: {
      savedAtWib: "01-12-2026 08:00 WIB",
      keywordCount: clonedKeywords.length,
      wilayahCount: clonedWilayah.length,
    },
    schedules: defaultSchedules,
    crawlLogs: defaultLogs,
    exportHistory: {
      superadmin: {
        Ketenagakerjaan: { ...sampleExportedKetenagakerjaan },
      },
      verifikator_rina: {
        Ketenagakerjaan: { ...sampleExportedKetenagakerjaan },
      },
    },
    maintenance: {
      enabled: false,
      message:
        "Saat ini sistem sedang dalam pemeliharaan dan sinkronisasi data oleh Super Admin.",
      updatedBy: "Super Admin Demo",
      updatedAtWib: "08-12-2026 08:00",
    },
    nextIds: {
      user: 6,
      trash: 3,
      crawlLog: 11,
      row: rowSeq + 10,
    },
  };
}
