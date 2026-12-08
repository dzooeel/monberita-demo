"use client";

import {
  INITIAL_KEYWORDS,
  INITIAL_WILAYAH,
  KeywordItem,
  TemaKey,
  WilayahKategori,
} from "@/data/keywordsData";
import { computeExportArticleKey } from "@/lib/exportKey";
import {
  createInitialDemoState,
  DEMO_CRAWL_POOL,
  DemoNewsRow,
  DemoScheduleConfig,
  DemoSessionState,
  DemoTrashItem,
  DemoUserRole,
  SINGLE_TABS_BY_TEMA,
} from "@/lib/demoSeedData";

const STORAGE_KEY_STATE = "monberita_demo_state_v1";
const STORAGE_KEY_ACTIVE_USER = "monberita_demo_active_user_v1";

export interface DemoActiveUser {
  id: number;
  username: string;
  namaLengkap: string;
  role: DemoUserRole;
}

type DemoRequestBody = Record<string, unknown> | null;

const MONTH_ORDER = [
  "01",
  "02",
  "03",
  "04",
  "05",
  "06",
  "07",
  "08",
  "09",
  "10",
  "11",
  "12",
];

const MONTH_META: Record<string, { label: string; short: string }> = {
  "01": { label: "Januari", short: "Jan" },
  "02": { label: "Februari", short: "Feb" },
  "03": { label: "Maret", short: "Mar" },
  "04": { label: "April", short: "Apr" },
  "05": { label: "Mei", short: "Mei" },
  "06": { label: "Juni", short: "Jun" },
  "07": { label: "Juli", short: "Jul" },
  "08": { label: "Agustus", short: "Agu" },
  "09": { label: "September", short: "Sep" },
  "10": { label: "Oktober", short: "Okt" },
  "11": { label: "November", short: "Nov" },
  "12": { label: "Desember", short: "Des" },
};

const SHORT_SECTOR_LABELS: Record<number, string> = {
  1: "Pertanian",
  2: "Pertambangan",
  3: "Industri Pengolahan",
  4: "Listrik dan Gas",
  5: "Air dan Sampah",
  6: "Konstruksi",
  7: "Perdagangan",
  8: "Transportasi",
  9: "Akomodasi Makan Minum",
  10: "Informasi Komunikasi",
  11: "Jasa Keuangan",
  12: "Real Estat",
  13: "Jasa Perusahaan",
  14: "Administrasi Pemerintahan",
  15: "Jasa Pendidikan",
  16: "Jasa Kesehatan",
  17: "Jasa Lainnya",
};

function getNowWIBParts() {
  const now = new Date();
  const wib = new Date(
    now.toLocaleString("en-US", { timeZone: "Asia/Jakarta" })
  );
  const yyyy = wib.getFullYear();
  const mm = String(wib.getMonth() + 1).padStart(2, "0");
  const dd = String(wib.getDate()).padStart(2, "0");
  const hh = String(wib.getHours()).padStart(2, "0");
  const min = String(wib.getMinutes()).padStart(2, "0");
  const sec = String(wib.getSeconds()).padStart(2, "0");
  return {
    dateISO: `${yyyy}-${mm}-${dd}`,
    dateDMY: `${dd}-${mm}-${yyyy}`,
    timeHHMM: `${hh}:${min}`,
    timeHHMMSS: `${hh}:${min}:${sec}`,
    fullWib: `${dd}-${mm}-${yyyy} ${hh}:${min}`,
    fullWibSec: `${dd}-${mm}-${yyyy} ${hh}:${min}:${sec}`,
    slot: `${yyyy}-${mm}-${dd} ${hh}:${min}`,
  };
}

function normalizeTema(raw?: unknown): TemaKey {
  const s = String(raw || "").trim().toLowerCase();
  if (s === "kemiskinan") return "Kemiskinan";
  if (s === "ketimpangan") return "Ketimpangan";
  if (s === "idi") return "IDI";
  return "Ketenagakerjaan";
}

function parseToISODate(raw?: string): string {
  const clean = String(raw || "").trim();
  if (!clean || clean === "-") return "";
  const isoMatch = clean.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  const dmyMatch = clean.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (dmyMatch) {
    return `${dmyMatch[3]}-${dmyMatch[2].padStart(2, "0")}-${dmyMatch[1].padStart(2, "0")}`;
  }
  return "";
}

function formatToDDMMYYYY(raw?: string): string {
  const s = String(raw || "").trim();
  if (!s || s === "-") return "";
  const isoMatch = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    return `${isoMatch[3].padStart(2, "0")}-${isoMatch[2].padStart(2, "0")}-${isoMatch[1]}`;
  }
  const dmyMatch = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (dmyMatch) {
    return `${dmyMatch[1].padStart(2, "0")}-${dmyMatch[2].padStart(2, "0")}-${dmyMatch[3]}`;
  }
  return s;
}

function getMonthCode(rawDate: string): string {
  const iso = parseToISODate(rawDate);
  return iso.length >= 7 ? iso.slice(5, 7) : "";
}

function isRowVerified(row: DemoNewsRow): boolean {
  const rel = (row.relevansi || "").trim().toLowerCase();
  const verif = (row.verifikator || "").trim();
  return (
    (rel === "relevan" || rel === "tidak relevan") &&
    verif !== "" &&
    verif !== "-"
  );
}

function renumberTabRows(rows: DemoNewsRow[]): DemoNewsRow[] {
  return rows.map((r, idx) => ({
    ...r,
    no: idx + 1,
    rowNumber: idx + 6,
  }));
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

// Penyimpanan state sesi (sessionStorage)
export function loadDemoState(): DemoSessionState {
  if (typeof window === "undefined") {
    return createInitialDemoState();
  }
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY_STATE);
    if (!raw) {
      const fresh = createInitialDemoState();
      window.sessionStorage.setItem(STORAGE_KEY_STATE, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw) as DemoSessionState;
    if (!parsed || !parsed.sheets || !parsed.users) {
      const fresh = createInitialDemoState();
      window.sessionStorage.setItem(STORAGE_KEY_STATE, JSON.stringify(fresh));
      return fresh;
    }
    return parsed;
  } catch {
    return createInitialDemoState();
  }
}

export function saveDemoState(state: DemoSessionState): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY_STATE, JSON.stringify(state));
  } catch {
    // Abaikan jika kuota storage penuh.
  }
}

export function loadActiveDemoUser(): DemoActiveUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY_ACTIVE_USER);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoActiveUser;
      if (parsed && parsed.username && parsed.role) return parsed;
    }
    // Fallback dari cookie saat sessionStorage kosong setelah refresh/navigasi.
    const match = document.cookie.match(/(?:^|;\s*)monberita_demo_session=([^;]+)/);
    if (match?.[1]) {
      const rawToken = decodeURIComponent(match[1]);
      const b64 = rawToken
        .replace(/-/g, "+")
        .replace(/_/g, "/")
        .padEnd(rawToken.length + ((4 - (rawToken.length % 4)) % 4), "=");
      const jsonStr = decodeURIComponent(
        atob(b64)
          .split("")
          .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
          .join("")
      );
      const payload = JSON.parse(jsonStr);
      if (payload?.username && payload?.role) {
        const recovered: DemoActiveUser = {
          id: Number(payload.id) || 1,
          username: String(payload.username),
          namaLengkap: String(payload.namaLengkap || payload.username),
          role: payload.role === "super_admin" ? "super_admin" : "admin",
        };
        window.sessionStorage.setItem(
          STORAGE_KEY_ACTIVE_USER,
          JSON.stringify(recovered)
        );
        return recovered;
      }
    }
  } catch {
  }
  return null;
}

export function saveActiveDemoUser(user: DemoActiveUser | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!user) {
      window.sessionStorage.removeItem(STORAGE_KEY_ACTIVE_USER);
    } else {
      window.sessionStorage.setItem(
        STORAGE_KEY_ACTIVE_USER,
        JSON.stringify(user)
      );
    }
  } catch {
  }
}

export function resetDemoSessionState(keepActiveUser = false): DemoSessionState {
  const fresh = createInitialDemoState();
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(STORAGE_KEY_STATE, JSON.stringify(fresh));
      if (!keepActiveUser) {
        window.sessionStorage.removeItem(STORAGE_KEY_ACTIVE_USER);
      }
    } catch {
    }
  }
  return fresh;
}

function checkMaintenanceBlock(
  state: DemoSessionState,
  user: DemoActiveUser | null
): Response | null {
  if (state.maintenance.enabled && user && user.role !== "super_admin") {
    return jsonResponse(
      {
        success: false,
        error:
          "Sistem sedang dalam Mode Maintenance oleh Super Admin. Perubahan data sementara dikunci.",
      },
      503
    );
  }
  return null;
}

// Handler: /api/auth
async function handleAuth(
  method: string,
  body: DemoRequestBody,
  realFetch: typeof window.fetch
): Promise<Response> {
  if (method === "GET") {
    const active = loadActiveDemoUser();
    if (!active) {
      return jsonResponse({ authenticated: false, user: null }, 200);
    }
    return jsonResponse({ authenticated: true, user: active }, 200);
  }

  if (method === "POST") {
    const username = String(body?.username || "").trim().toLowerCase();
    const password = String(body?.password || "");

    // Reset state sesi saat login agar sesi baru selalu mulai dari data awal.
    const freshState = resetDemoSessionState(false);

    const found = freshState.users.find(
      (u) => u.username.toLowerCase() === username
    );
    if (!found || found.password !== password) {
      return jsonResponse(
        {
          success: false,
          error:
            "Nama pengguna atau kata sandi tidak sesuai. (Demo: superadmin / demo123 atau verifikator_rina / demo123)",
        },
        401
      );
    }

    if (!found.aktif) {
      return jsonResponse(
        {
          success: false,
          error: "Akun ini sedang dinonaktifkan.",
        },
        403
      );
    }

    const nowWib = getNowWIBParts();
    found.last_login_wib = nowWib.fullWib;
    saveDemoState(freshState);

    const demoUser: DemoActiveUser = {
      id: found.id,
      username: found.username,
      namaLengkap: found.nama_lengkap,
      role: found.role,
    };
    saveActiveDemoUser(demoUser);

    // Set cookie lewat route server agar proteksi di proxy.ts tetap aktif.
    try {
      await realFetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demoUser }),
      });
    } catch {
    }

    return jsonResponse({ success: true, user: demoUser }, 200);
  }

  if (method === "PATCH") {
    const active = loadActiveDemoUser();
    if (!active) {
      return jsonResponse(
        { success: false, error: "Sesi telah berakhir. Silakan masuk kembali." },
        401
      );
    }
    const state = loadDemoState();
    const oldPassword = String(body?.oldPassword || "");
    const newPassword = String(body?.newPassword || "").trim();
    const target = state.users.find((u) => u.id === active.id);
    if (!target) {
      return jsonResponse(
        { success: false, error: "Akun pengguna tidak ditemukan." },
        404
      );
    }
    if (target.password !== oldPassword) {
      return jsonResponse(
        { success: false, error: "Kata sandi lama tidak sesuai." },
        400
      );
    }
    if (newPassword.length < 6) {
      return jsonResponse(
        { success: false, error: "Kata sandi baru minimal 6 karakter." },
        400
      );
    }
    target.password = newPassword;
    saveDemoState(state);
    return jsonResponse({
      success: true,
      message:
        "Kata sandi berhasil diperbarui untuk sesi demo ini (otomatis reset setelah keluar).",
    });
  }

  if (method === "DELETE") {
    // Bersihkan state sesi saat logout.
    resetDemoSessionState(false);
    try {
      await realFetch("/api/auth", { method: "DELETE" });
    } catch {
    }
    return jsonResponse({ success: true }, 200);
  }

  return jsonResponse({ success: false, error: "Method not allowed" }, 405);
}

// Handler: /api/maintenance
function handleMaintenance(method: string, body: DemoRequestBody): Response {
  const state = loadDemoState();

  if (method === "GET") {
    return jsonResponse({
      success: true,
      enabled: state.maintenance.enabled,
      message: state.maintenance.message,
      updatedBy: state.maintenance.updatedBy,
      updatedAtWib: state.maintenance.updatedAtWib,
    });
  }

  if (method === "PUT" || method === "POST") {
    const active = loadActiveDemoUser();
    if (!active || active.role !== "super_admin") {
      return jsonResponse(
        {
          success: false,
          error: "Hanya Super Admin yang dapat mengubah Mode Maintenance.",
        },
        403
      );
    }
    const nowWib = getNowWIBParts();
    state.maintenance = {
      enabled: Boolean(body?.enabled),
      message:
        String(body?.message || "").trim() ||
        "Saat ini sistem sedang dalam pemeliharaan dan pembaruan data oleh Super Admin.",
      updatedBy: active.namaLengkap,
      updatedAtWib: nowWib.fullWib,
    };
    saveDemoState(state);
    return jsonResponse({
      success: true,
      ...state.maintenance,
      notice: state.maintenance.enabled
        ? "Mode Maintenance diaktifkan pada sesi demo ini."
        : "Mode Maintenance dinonaktifkan.",
    });
  }

  return jsonResponse({ success: false, error: "Method not allowed" }, 405);
}

// Handler: /api/sheets
function computeOverview(state: DemoSessionState, tema: TemaKey) {
  const tabs = SINGLE_TABS_BY_TEMA[tema];
  const temaSheets = state.sheets[tema] || {};

  let totalBerita = 0;
  let totalRelevan = 0;
  let totalTidakRelevan = 0;
  let sudahDiverifikasi = 0;
  let belumDiverifikasi = 0;

  const sectorStats: {
    sektor: string;
    total: number;
    verified: number;
    unverified: number;
    relevan: number;
  }[] = [];

  const impactMap: Record<
    string,
    { label: string; peningkatan: number; penurunan: number; tetap: number }
  > = {
    Bekerja: { label: "Bekerja", peningkatan: 0, penurunan: 0, tetap: 0 },
    Pengangguran: {
      label: "Pengangguran",
      peningkatan: 0,
      penurunan: 0,
      tetap: 0,
    },
    BAK: { label: "BAK", peningkatan: 0, penurunan: 0, tetap: 0 },
    Upah: {
      label: "Upah / Pendapatan",
      peningkatan: 0,
      penurunan: 0,
      tetap: 0,
    },
    Kemiskinan: { label: "Kemiskinan", peningkatan: 0, penurunan: 0, tetap: 0 },
    Ketimpangan: {
      label: "Ketimpangan",
      peningkatan: 0,
      penurunan: 0,
      tetap: 0,
    },
    IDI: { label: "IDI", peningkatan: 0, penurunan: 0, tetap: 0 },
  };

  const countImpact = (key: string, val: string) => {
    const v = (val || "").toLowerCase();
    if (!v) return;
    if (v.includes("peningkatan")) impactMap[key].peningkatan++;
    else if (v.includes("penurunan")) impactMap[key].penurunan++;
    else if (v.includes("tetap")) impactMap[key].tetap++;
  };

  const allTemaRows: { row: DemoNewsRow; tabName: string }[] = [];

  const nameToUser = new Map<string, { username: string; namaLengkap: string }>();
  for (const u of state.users) {
    nameToUser.set(u.nama_lengkap.toLowerCase(), {
      username: u.username,
      namaLengkap: u.nama_lengkap,
    });
    nameToUser.set(u.username.toLowerCase(), {
      username: u.username,
      namaLengkap: u.nama_lengkap,
    });
  }

  const buildVerifierMap = () => {
    const map = new Map<
      string,
      {
        username: string;
        namaLengkap: string;
        relevan: number;
        tidakRelevan: number;
        total: number;
      }
    >();
    // Sertakan semua akun aktif agar rekap tetap menampilkan verifikator dengan 0 verifikasi.
    for (const u of state.users) {
      map.set(u.username.toLowerCase(), {
        username: u.username,
        namaLengkap: u.nama_lengkap,
        relevan: 0,
        tidakRelevan: 0,
        total: 0,
      });
    }
    return map;
  };

  const verifierTemaMap = buildVerifierMap();
  const verifierAllMap = buildVerifierMap();

  const addVerifierRow = (
    targetMap: ReturnType<typeof buildVerifierMap>,
    row: DemoNewsRow
  ) => {
    if (!isRowVerified(row)) return;
    const rawVerif = (row.verifikator || "").trim();
    const matched = nameToUser.get(rawVerif.toLowerCase());
    const key = matched
      ? matched.username.toLowerCase()
      : rawVerif.toLowerCase();
    let entry = targetMap.get(key);
    if (!entry) {
      entry = {
        username: matched ? matched.username : rawVerif,
        namaLengkap: matched ? matched.namaLengkap : rawVerif,
        relevan: 0,
        tidakRelevan: 0,
        total: 0,
      };
      targetMap.set(key, entry);
    }
    const rel = (row.relevansi || "").trim().toLowerCase();
    if (rel === "relevan") entry.relevan++;
    else if (rel === "tidak relevan") entry.tidakRelevan++;
    entry.total++;
  };

  for (const tabName of tabs) {
    const rows = temaSheets[tabName] || [];
    let secVerified = 0;
    let secRelevan = 0;

    for (const row of rows) {
      totalBerita++;
      const verif = isRowVerified(row);
      const rel = (row.relevansi || "").trim().toLowerCase();
      if (verif) {
        sudahDiverifikasi++;
        secVerified++;
        addVerifierRow(verifierTemaMap, row);
      } else {
        belumDiverifikasi++;
      }
      if (rel === "relevan") {
        totalRelevan++;
        secRelevan++;
        countImpact("Bekerja", row.dampakBekerja);
        countImpact("Pengangguran", row.dampakPengangguran);
        countImpact("BAK", row.dampakBAK);
        countImpact("Upah", row.dampakUpah);
        countImpact("Kemiskinan", row.dampakKemiskinan);
        countImpact("Ketimpangan", row.dampakKetimpangan);
        countImpact("IDI", row.dampakIDI);
      } else if (rel === "tidak relevan") {
        totalTidakRelevan++;
      }

      allTemaRows.push({ row, tabName });
    }

    sectorStats.push({
      sektor: tabName,
      total: rows.length,
      verified: secVerified,
      unverified: rows.length - secVerified,
      relevan: secRelevan,
    });
  }

  (["Ketenagakerjaan", "Kemiskinan", "Ketimpangan", "IDI"] as TemaKey[]).forEach(
    (tKey) => {
      const tTabs = SINGLE_TABS_BY_TEMA[tKey];
      for (const tName of tTabs) {
        const rows = state.sheets[tKey]?.[tName] || [];
        for (const r of rows) {
          addVerifierRow(verifierAllMap, r);
        }
      }
    }
  );

  const sortVerifiers = (map: ReturnType<typeof buildVerifierMap>) =>
    Array.from(map.values()).sort(
      (a, b) => b.total - a.total || a.namaLengkap.localeCompare(b.namaLengkap)
    );

  const recentNews = allTemaRows
    .slice()
    .sort((a, b) => {
      const da = parseToISODate(a.row.tanggalBerita);
      const db = parseToISODate(b.row.tanggalBerita);
      return db.localeCompare(da);
    })
    .slice(0, 12)
    .map(({ row, tabName }) => ({
      tema,
      sektor: tabName,
      judulBerita: row.judulBerita,
      sumberBerita: row.sumberBerita,
      tanggalBerita: row.tanggalBerita,
      relevansi: row.relevansi,
      verifikator: row.verifikator,
      tanggalVerifikasi: row.tanggalVerifikasi,
      isVerified: isRowVerified(row),
    }));

  const impactKeysByTema: Record<TemaKey, string[]> = {
    Ketenagakerjaan: ["Bekerja", "Pengangguran", "BAK", "Upah"],
    Kemiskinan: ["Kemiskinan", "Upah", "Bekerja"],
    Ketimpangan: ["Ketimpangan", "Upah", "Kemiskinan"],
    IDI: ["IDI"],
  };

  const impactStats = impactKeysByTema[tema].map((k) => impactMap[k]);

  return {
    success: true,
    summary: {
      totalBerita,
      totalRelevan,
      totalTidakRelevan,
      sudahDiverifikasi,
      belumDiverifikasi,
      totalSektor: tabs.length,
    },
    sectorStats,
    impactStats,
    verifierStatsTema: sortVerifiers(verifierTemaMap),
    verifierStatsAll: sortVerifiers(verifierAllMap),
    recentNews,
  };
}

const ALL_TEMAS: TemaKey[] = [
  "Ketenagakerjaan",
  "Kemiskinan",
  "Ketimpangan",
  "IDI",
];

function detectAllSelectedTemas(indikatorRaw?: unknown): TemaKey[] {
  const indikator = String(indikatorRaw || "").trim().toLowerCase();
  if (!indikator || indikator === "-") return [];

  const targetTemas = new Set<TemaKey>();
  if (
    indikator.includes("ketenagakerjaan") ||
    indikator.includes("tenaga kerja") ||
    indikator.includes("bekerja") ||
    indikator.includes("pengangguran") ||
    indikator.includes("upah") ||
    indikator.includes("bak") ||
    indikator.includes("angkatan kerja")
  ) {
    targetTemas.add("Ketenagakerjaan");
  }
  if (
    indikator.includes("kemiskinan") ||
    indikator.includes("miskin") ||
    indikator.includes("bantuan sosial")
  ) {
    targetTemas.add("Kemiskinan");
  }
  if (
    indikator.includes("ketimpangan") ||
    indikator.includes("kesenjangan") ||
    indikator.includes("gini")
  ) {
    targetTemas.add("Ketimpangan");
  }
  if (
    indikator.includes("idi") ||
    indikator.includes("demokrasi") ||
    indikator.includes("kebebasan") ||
    indikator.includes("kesetaraan")
  ) {
    targetTemas.add("IDI");
  }
  return Array.from(targetTemas);
}

function detectBestKetenagakerjaanTab(
  state: DemoSessionState,
  judul: string,
  ringkasan: string
): string {
  const availableTabs = SINGLE_TABS_BY_TEMA.Ketenagakerjaan;
  const titleLower = (judul || "").toLowerCase();
  const combinedText = `${judul || ""} ${ringkasan || ""}`.toLowerCase();
  const scores: Record<string, number> = {};

  for (const kw of state.keywords) {
    if (kw.tema !== "Ketenagakerjaan" || !kw.aktif) continue;
    if (kw.sektor.startsWith("0.")) continue;
    if (!availableTabs.includes(kw.sektor)) continue;

    for (const term of kw.terms || []) {
      const cleanTerm = String(term || "").trim().toLowerCase();
      if (cleanTerm.length >= 3 && combinedText.includes(cleanTerm)) {
        const inTitle = titleLower.includes(cleanTerm);
        scores[kw.sektor] = (scores[kw.sektor] || 0) + (inTitle ? 3 : 1);
      }
    }
  }

  let bestTab = "";
  let maxScore = 0;
  for (const [sektor, score] of Object.entries(scores)) {
    if (score > maxScore) {
      maxScore = score;
      bestTab = sektor;
    }
  }

  if (bestTab) return bestTab;
  return (
    availableTabs.find((t) => t.startsWith("17.")) || availableTabs[0] || ""
  );
}

function findMatchingRowInTema(
  state: DemoSessionState,
  targetTema: TemaKey,
  matchKeys: Set<string>
): { tabName: string; index: number } | null {
  const tabs = SINGLE_TABS_BY_TEMA[targetTema] || [];
  for (const tName of tabs) {
    const list = state.sheets[targetTema]?.[tName] || [];
    const idx = list.findIndex((r) =>
      matchKeys.has(computeExportArticleKey(r.sumberBerita, r.judulBerita))
    );
    if (idx !== -1) {
      return { tabName: tName, index: idx };
    }
  }
  return null;
}

function removeMatchingRowsFromTema(
  state: DemoSessionState,
  targetTema: TemaKey,
  matchKeys: Set<string>
): boolean {
  let removedAny = false;
  const tabs = SINGLE_TABS_BY_TEMA[targetTema] || [];
  for (const tName of tabs) {
    const list = state.sheets[targetTema]?.[tName] || [];
    const filtered = list.filter(
      (r) =>
        !matchKeys.has(computeExportArticleKey(r.sumberBerita, r.judulBerita))
    );
    if (filtered.length !== list.length) {
      state.sheets[targetTema][tName] = renumberTabRows(filtered);
      removedAny = true;
    }
  }
  return removedAny;
}

function handleSheets(method: string, url: URL, body: DemoRequestBody): Response {
  const state = loadDemoState();
  const active = loadActiveDemoUser();

  if (method === "GET") {
    const mode = url.searchParams.get("mode");
    const temaParam = url.searchParams.get("tema") || "Ketenagakerjaan";

    if (mode === "overview") {
      const tema = normalizeTema(temaParam);
      return jsonResponse(computeOverview(state, tema));
    }

    if (mode === "trash") {
      const filterTema = temaParam.toUpperCase();
      const filtered =
        filterTema === "ALL" || filterTema === "SEMUA"
          ? state.trash
          : state.trash.filter(
              (t) => t.tema.toLowerCase() === filterTema.toLowerCase()
            );
      return jsonResponse({
        success: true,
        items: filtered,
        totalCount: state.trash.length,
      });
    }

    const tema = normalizeTema(temaParam);
    const availableTabs = SINGLE_TABS_BY_TEMA[tema];
    const requestedTab = url.searchParams.get("tab") || "";
    const activeTab =
      requestedTab && availableTabs.includes(requestedTab)
        ? requestedTab
        : availableTabs[0];

    const rows = renumberTabRows(state.sheets[tema]?.[activeTab] || []);
    return jsonResponse({
      success: true,
      tema,
      availableTabs,
      activeTab,
      data: rows,
    });
  }

  const maintBlock = checkMaintenanceBlock(state, active);
  if (maintBlock) return maintBlock;

  if (method === "POST") {
    const action = String(body?.action || "");

    if (action === "create") {
      const tema = normalizeTema(body?.tema);
      const tabName =
        String(body?.tabName || "").trim() || SINGLE_TABS_BY_TEMA[tema][0];
      const judulBerita = String(body?.judulBerita || "").trim();
      if (!judulBerita) {
        return jsonResponse(
          { success: false, error: "Judul berita wajib diisi." },
          400
        );
      }

      if (!state.sheets[tema][tabName]) {
        state.sheets[tema][tabName] = [];
      }

      const existing = state.sheets[tema][tabName];
      const newRow: DemoNewsRow = {
        rowNumber: existing.length + 6,
        tabName,
        no: existing.length + 1,
        tema,
        judulBerita,
        sumberBerita: String(body?.sumberBerita || "").trim(),
        tanggalBerita: formatToDDMMYYYY(String(body?.tanggalBerita || "")),
        ringkasanBerita: String(body?.ringkasanBerita || "").trim(),
        sumberMedia: String(body?.sumberMedia || "Surat Kabar").trim(),
        relevansi: String(body?.relevansi || "").trim(),
        catatan: String(body?.catatan || "").trim(),
        indikatorTerdampak: "",
        dampakBekerja: "",
        dampakPengangguran: "",
        dampakBAK: "",
        dampakUpah: "",
        dampakKemiskinan: "",
        dampakKetimpangan: "",
        dampakIDI: "",
        verifikator: String(body?.verifikator || "").trim(),
        tanggalVerifikasi: String(body?.tanggalVerifikasi || "").trim(),
      };

      state.sheets[tema][tabName] = renumberTabRows([...existing, newRow]);
      saveDemoState(state);

      return jsonResponse({
        success: true,
        message: `Berita baru berhasil ditambahkan ke "${tabName}".`,
      });
    }

    if (action === "restore") {
      const trashId = Number(body?.trashId);
      const idx = state.trash.findIndex((t) => t.id === trashId);
      if (idx === -1) {
        return jsonResponse(
          { success: false, error: "Item tempat sampah tidak ditemukan." },
          404
        );
      }
      const item = state.trash[idx];
      const tema = normalizeTema(item.tema);
      const tabName = SINGLE_TABS_BY_TEMA[tema].includes(item.tabName)
        ? item.tabName
        : SINGLE_TABS_BY_TEMA[tema][0];

      const existing = state.sheets[tema][tabName] || [];
      const restoredRow: DemoNewsRow = {
        rowNumber: existing.length + 6,
        tabName,
        no: existing.length + 1,
        tema,
        judulBerita: item.judulBerita,
        sumberBerita: item.sumberBerita,
        tanggalBerita: item.tanggalBerita,
        ringkasanBerita: item.ringkasanBerita,
        sumberMedia: item.sumberMedia,
        relevansi: item.relevansi,
        catatan: item.catatan,
        indikatorTerdampak: item.indikatorTerdampak,
        dampakBekerja: item.dampakBekerja,
        dampakPengangguran: item.dampakPengangguran,
        dampakBAK: item.dampakBAK,
        dampakUpah: item.dampakUpah,
        dampakKemiskinan: item.dampakKemiskinan,
        dampakKetimpangan: item.dampakKetimpangan,
        dampakIDI: item.dampakIDI,
        verifikator: item.verifikator,
        tanggalVerifikasi: item.tanggalVerifikasi,
      };

      state.sheets[tema][tabName] = renumberTabRows([...existing, restoredRow]);
      state.trash.splice(idx, 1);
      saveDemoState(state);

      return jsonResponse({
        success: true,
        restoredTemas: [tema],
        message: `Berita berhasil dipulihkan ke ${tema} (${tabName}).`,
      });
    }

    if (action === "move_sector") {
      const tema = normalizeTema(body?.tema);
      const sourceTab = String(body?.sourceTab || "").trim();
      const targetTab = String(body?.targetTab || "").trim();
      const rowNumber = Number(body?.rowNumber);
      const judulMatch = String(body?.judulBerita || "").trim().toLowerCase();

      if (!sourceTab || !targetTab || sourceTab === targetTab) {
        return jsonResponse(
          { success: false, error: "Sektor asal dan tujuan tidak valid." },
          400
        );
      }

      const sourceRows = state.sheets[tema]?.[sourceTab] || [];
      const sumberMatch = String(body?.sumberBerita || "").trim();
      const moveKey = judulMatch
        ? computeExportArticleKey(sumberMatch, String(body?.judulBerita || ""))
        : "";
      let foundIdx = -1;
      if (moveKey) {
        foundIdx = sourceRows.findIndex(
          (r) => computeExportArticleKey(r.sumberBerita, r.judulBerita) === moveKey
        );
      }
      if (foundIdx === -1 && judulMatch) {
        foundIdx = sourceRows.findIndex(
          (r) => r.judulBerita.trim().toLowerCase() === judulMatch
        );
      }
      if (foundIdx === -1) {
        foundIdx = sourceRows.findIndex((r) => r.rowNumber === rowNumber);
      }
      if (foundIdx === -1) {
        return jsonResponse(
          { success: false, error: "Baris berita tidak ditemukan di sektor asal." },
          404
        );
      }

      const [moved] = sourceRows.splice(foundIdx, 1);
      state.sheets[tema][sourceTab] = renumberTabRows(sourceRows);

      const targetRows = state.sheets[tema]?.[targetTab] || [];
      state.sheets[tema][targetTab] = renumberTabRows([
        ...targetRows,
        { ...moved, tabName: targetTab },
      ]);
      saveDemoState(state);

      return jsonResponse({
        success: true,
        message: `Berita berhasil dipindahkan ke "${targetTab}".`,
      });
    }

    return jsonResponse({ success: false, error: "Aksi tidak dikenal." }, 400);
  }

  if (method === "PATCH") {
    const tema = normalizeTema(body?.tema);
    const tabName = String(body?.tabName || "").trim();
    const rowNumber = Number(body?.rowNumber);
    const origJudulRaw = String(
      body?.originalJudulBerita || body?.judulBerita || ""
    ).trim();
    const origSumberRaw = String(
      body?.originalSumberBerita || body?.sumberBerita || ""
    ).trim();
    const origJudul = origJudulRaw.toLowerCase();
    const origLookupKey = origJudulRaw
      ? computeExportArticleKey(origSumberRaw, origJudulRaw)
      : "";

    const rows = state.sheets[tema]?.[tabName];
    if (!rows) {
      return jsonResponse(
        { success: false, error: "Tab sektor tidak ditemukan." },
        404
      );
    }

    let idx = -1;
    if (origLookupKey) {
      idx = rows.findIndex(
        (r) =>
          computeExportArticleKey(r.sumberBerita, r.judulBerita) ===
          origLookupKey
      );
    }
    if (idx === -1 && origJudul) {
      idx = rows.findIndex(
        (r) => r.judulBerita.trim().toLowerCase() === origJudul
      );
    }
    if (idx === -1) {
      idx = rows.findIndex((r) => r.rowNumber === rowNumber);
    }
    if (idx === -1) {
      // Hindari 404 jika request duplikat tiba setelah baris dipindahkan ke tema lain.
      const incomingTemas = detectAllSelectedTemas(body?.indikatorTerdampak);
      if (
        origLookupKey &&
        incomingTemas.length > 0 &&
        !incomingTemas.includes(tema)
      ) {
        const keySet = new Set<string>([origLookupKey]);
        const syncedAlready: string[] = [];
        for (const t of incomingTemas) {
          const found = findMatchingRowInTema(state, t, keySet);
          if (found) {
            syncedAlready.push(
              t === "Ketenagakerjaan"
                ? `Ketenagakerjaan (${found.tabName})`
                : t
            );
          }
        }
        if (syncedAlready.length > 0) {
          return jsonResponse({
            success: true,
            resolvedRowNumber: rowNumber,
            rowShifted: false,
            removedFromCurrentTema: true,
            syncedTo: syncedAlready,
          });
        }
      }
      return jsonResponse(
        { success: false, error: "Baris berita tidak ditemukan." },
        404
      );
    }

    const prevRow = rows[idx];
    const origKey = computeExportArticleKey(
      prevRow.sumberBerita,
      prevRow.judulBerita
    );

    const updated: DemoNewsRow = {
      ...prevRow,
      judulBerita:
        body?.judulBerita !== undefined
          ? String(body.judulBerita).trim()
          : prevRow.judulBerita,
      sumberBerita:
        body?.sumberBerita !== undefined
          ? String(body.sumberBerita).trim()
          : prevRow.sumberBerita,
      tanggalBerita:
        body?.tanggalBerita !== undefined
          ? formatToDDMMYYYY(String(body.tanggalBerita))
          : prevRow.tanggalBerita,
      ringkasanBerita:
        body?.ringkasanBerita !== undefined
          ? String(body.ringkasanBerita).trim()
          : prevRow.ringkasanBerita,
      sumberMedia:
        body?.sumberMedia !== undefined
          ? String(body.sumberMedia).trim()
          : prevRow.sumberMedia,
      relevansi:
        body?.relevansi !== undefined
          ? String(body.relevansi).trim()
          : prevRow.relevansi,
      catatan:
        body?.catatan !== undefined
          ? String(body.catatan).trim()
          : prevRow.catatan,
      indikatorTerdampak:
        body?.indikatorTerdampak !== undefined
          ? String(body.indikatorTerdampak).trim()
          : prevRow.indikatorTerdampak,
      dampakBekerja:
        body?.dampakBekerja !== undefined
          ? String(body.dampakBekerja).trim()
          : prevRow.dampakBekerja,
      dampakPengangguran:
        body?.dampakPengangguran !== undefined
          ? String(body.dampakPengangguran).trim()
          : prevRow.dampakPengangguran,
      dampakBAK:
        body?.dampakBAK !== undefined
          ? String(body.dampakBAK).trim()
          : prevRow.dampakBAK,
      dampakUpah:
        body?.dampakUpah !== undefined
          ? String(body.dampakUpah).trim()
          : prevRow.dampakUpah,
      dampakKemiskinan:
        body?.dampakKemiskinan !== undefined
          ? String(body.dampakKemiskinan).trim()
          : prevRow.dampakKemiskinan,
      dampakKetimpangan:
        body?.dampakKetimpangan !== undefined
          ? String(body.dampakKetimpangan).trim()
          : prevRow.dampakKetimpangan,
      dampakIDI:
        body?.dampakIDI !== undefined
          ? String(body.dampakIDI).trim()
          : prevRow.dampakIDI,
      verifikator:
        body?.verifikator !== undefined
          ? String(body.verifikator).trim()
          : prevRow.verifikator,
      tanggalVerifikasi:
        body?.tanggalVerifikasi !== undefined
          ? String(body.tanggalVerifikasi).trim()
          : prevRow.tanggalVerifikasi,
    };

    rows[idx] = updated;

    // Sinkronisasi lintas tema berdasarkan indikatorTerdampak.
    const syncedTo: string[] = [];
    let removedFromCurrentTema = false;
    const newKey = computeExportArticleKey(
      updated.sumberBerita,
      updated.judulBerita
    );
    const matchKeys = new Set<string>([origKey, newKey]);
    const prevTemas = detectAllSelectedTemas(prevRow.indikatorTerdampak);
    const selectedTemas = detectAllSelectedTemas(updated.indikatorTerdampak);

    for (const targetTema of selectedTemas) {
      if (targetTema === tema) continue;
      const existingMatch = findMatchingRowInTema(state, targetTema, matchKeys);
      if (existingMatch) {
        const targetList = state.sheets[targetTema][existingMatch.tabName];
        const prevTargetRow = targetList[existingMatch.index];
        targetList[existingMatch.index] = {
          ...updated,
          tema: targetTema,
          tabName: existingMatch.tabName,
          no: prevTargetRow.no,
          rowNumber: prevTargetRow.rowNumber,
        };
        syncedTo.push(
          targetTema === "Ketenagakerjaan"
            ? `Ketenagakerjaan (${existingMatch.tabName})`
            : targetTema
        );
      } else {
        const targetTab =
          targetTema === "Ketenagakerjaan"
            ? detectBestKetenagakerjaanTab(
                state,
                updated.judulBerita,
                updated.ringkasanBerita
              )
            : SINGLE_TABS_BY_TEMA[targetTema][0];
        const targetList = state.sheets[targetTema][targetTab] || [];
        state.sheets[targetTema][targetTab] = renumberTabRows([
          ...targetList,
          {
            ...updated,
            tema: targetTema,
            tabName: targetTab,
          },
        ]);
        syncedTo.push(
          targetTema === "Ketenagakerjaan"
            ? `Ketenagakerjaan (${targetTab})`
            : targetTema
        );
      }
    }

    // Hapus salinan di tema lain yang centangnya baru dicabut.
    for (const otherTema of ALL_TEMAS) {
      if (otherTema === tema) continue;
      if (!selectedTemas.includes(otherTema) && prevTemas.includes(otherTema)) {
        removeMatchingRowsFromTema(state, otherTema, matchKeys);
      }
    }

    // Pindahkan keluar jika tema saat ini tidak lagi termasuk di indikatorTerdampak.
    if (selectedTemas.length > 0 && !selectedTemas.includes(tema)) {
      rows.splice(idx, 1);
      state.sheets[tema][tabName] = renumberTabRows(rows);
      removedFromCurrentTema = true;
    }

    saveDemoState(state);

    return jsonResponse({
      success: true,
      resolvedRowNumber: updated.rowNumber,
      rowShifted: updated.rowNumber !== rowNumber,
      removedFromCurrentTema,
      syncedTo,
    });
  }

  if (method === "DELETE") {
    const action = String(body?.action || "");

    if (action === "permanent_delete") {
      const trashId = Number(body?.trashId);
      const before = state.trash.length;
      state.trash = state.trash.filter((t) => t.id !== trashId);
      saveDemoState(state);
      return jsonResponse({
        success: true,
        message:
          state.trash.length < before
            ? "Berita dihapus permanen dari tempat sampah."
            : "Item tidak ditemukan.",
      });
    }

    if (action === "empty_trash") {
      const filterTema = String(body?.tema || "ALL").toUpperCase();
      if (filterTema === "ALL" || filterTema === "SEMUA") {
        state.trash = [];
      } else {
        state.trash = state.trash.filter(
          (t) => t.tema.toUpperCase() !== filterTema
        );
      }
      saveDemoState(state);
      return jsonResponse({
        success: true,
        message: "Tempat sampah berhasil dikosongkan.",
      });
    }

    // Soft-delete baris ke tempat sampah.
    const tema = normalizeTema(body?.tema);
    const tabName = String(body?.tabName || "").trim();
    const rowNumber = Number(body?.rowNumber);
    const judulMatch = String(body?.judulBerita || "").trim().toLowerCase();

    const rows = state.sheets[tema]?.[tabName] || [];
    const delSumber = String(body?.sumberBerita || "").trim();
    const delKey = judulMatch
      ? computeExportArticleKey(delSumber, String(body?.judulBerita || ""))
      : "";
    let idx = -1;
    if (delKey) {
      idx = rows.findIndex(
        (r) => computeExportArticleKey(r.sumberBerita, r.judulBerita) === delKey
      );
    }
    if (idx === -1 && judulMatch) {
      idx = rows.findIndex(
        (r) => r.judulBerita.trim().toLowerCase() === judulMatch
      );
    }
    if (idx === -1) {
      idx = rows.findIndex((r) => r.rowNumber === rowNumber);
    }
    if (idx === -1) {
      return jsonResponse(
        { success: false, error: "Baris berita tidak ditemukan." },
        404
      );
    }

    const [removed] = rows.splice(idx, 1);
    state.sheets[tema][tabName] = renumberTabRows(rows);

    const nowWib = getNowWIBParts();
    const trashItem: DemoTrashItem = {
      id: state.nextIds.trash++,
      tema,
      tabName,
      judulBerita: removed.judulBerita,
      sumberBerita: removed.sumberBerita,
      tanggalBerita: removed.tanggalBerita,
      ringkasanBerita: removed.ringkasanBerita,
      sumberMedia: removed.sumberMedia,
      relevansi: removed.relevansi,
      catatan: removed.catatan,
      indikatorTerdampak: removed.indikatorTerdampak,
      dampakBekerja: removed.dampakBekerja,
      dampakPengangguran: removed.dampakPengangguran,
      dampakBAK: removed.dampakBAK,
      dampakUpah: removed.dampakUpah,
      dampakKemiskinan: removed.dampakKemiskinan,
      dampakKetimpangan: removed.dampakKetimpangan,
      dampakIDI: removed.dampakIDI,
      verifikator: removed.verifikator,
      tanggalVerifikasi: removed.tanggalVerifikasi,
      deletedBy: active?.namaLengkap || "Pengguna Demo",
      deletedAtWib: nowWib.fullWib,
    };

    state.trash.unshift(trashItem);
    saveDemoState(state);

    return jsonResponse({
      success: true,
      message: "Berita dipindahkan sementara ke Tempat Sampah.",
    });
  }

  return jsonResponse({ success: false, error: "Method not allowed" }, 405);
}

// Handler: /api/sheets/export
function sanitizeFilenameSegment(raw: string): string {
  return String(raw || "")
    .replace(/[\\/:*?"<>|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function formatMonthLabel(selectedMonths: string[], forFilename = false): string {
  const ordered = MONTH_ORDER.filter((k) => selectedMonths.includes(k));
  if (ordered.length === 0 || ordered.length === MONTH_ORDER.length) {
    return "Semua Bulan";
  }
  if (ordered.length === 1) return MONTH_META[ordered[0]].label;
  if (forFilename) {
    if (ordered.length <= 3) {
      return ordered.map((k) => MONTH_META[k].short).join(", ");
    }
    return `${ordered.length} Bulan`;
  }
  return ordered.map((k) => MONTH_META[k].label).join(", ");
}

function buildExportFilename(params: {
  tema: string;
  selectedTabs: string[];
  totalTabsInTema: number;
  selectedMonths: string[];
  verifFilter: string;
  relevansiFilter: string;
  exportHistoryFilter: string;
}): string {
  const temaClean = sanitizeFilenameSegment(params.tema) || "Ketenagakerjaan";
  let scopePart = temaClean;
  if (temaClean.toLowerCase() === "ketenagakerjaan") {
    if (
      params.selectedTabs.length === 0 ||
      params.selectedTabs.length >= params.totalTabsInTema
    ) {
      scopePart = `${temaClean} (Semua Sektor)`;
    } else if (params.selectedTabs.length === 1) {
      const tabClean = sanitizeFilenameSegment(params.selectedTabs[0]);
      const numMatch = tabClean.match(/^(\d+)\./);
      const num = numMatch ? Number(numMatch[1]) : 0;
      const shortSector =
        (num && SHORT_SECTOR_LABELS[num]) ||
        tabClean.split(",")[0].trim().slice(0, 36);
      scopePart = `${temaClean} (${shortSector})`;
    } else {
      scopePart = `${temaClean} (${params.selectedTabs.length} Sektor)`;
    }
  }

  const segments: string[] = [scopePart];
  segments.push(formatMonthLabel(params.selectedMonths, true));
  if (params.verifFilter === "SUDAH") segments.push("Sudah Diverifikasi");
  else if (params.verifFilter === "BELUM") segments.push("Belum Diverifikasi");

  if (params.relevansiFilter === "RELEVAN") segments.push("Relevan");
  else if (params.relevansiFilter === "TIDAK_RELEVAN")
    segments.push("Tidak Relevan");
  else if (params.relevansiFilter === "BELUM") segments.push("Belum Dinilai");

  if (params.exportHistoryFilter === "BELUM") segments.push("Belum Diexport");
  else if (params.exportHistoryFilter === "SUDAH")
    segments.push("Sudah Diexport");

  return `${segments.join(" - ")}.xlsx`;
}

async function handleExport(
  method: string,
  url: URL,
  body: DemoRequestBody,
  realFetch: typeof window.fetch
): Promise<Response> {
  const active = loadActiveDemoUser();
  if (!active) {
    return jsonResponse(
      { success: false, error: "Sesi telah berakhir. Silakan masuk kembali." },
      401
    );
  }
  const state = loadDemoState();
  const usernameKey = active.username.toLowerCase();

  if (method === "GET") {
    const tema = normalizeTema(url.searchParams.get("tema"));
    const tabName = String(url.searchParams.get("tabName") || "").trim();
    const userTemaMap = state.exportHistory[usernameKey]?.[tema] || {};
    const totalCountForTema = Object.keys(userTemaMap).length;

    const exportedMap: Record<string, string> = {};
    for (const [compoundKey, ts] of Object.entries(userTemaMap)) {
      const sepIdx = compoundKey.indexOf("::");
      if (sepIdx === -1) continue;
      const kTab = compoundKey.slice(0, sepIdx);
      const artKey = compoundKey.slice(sepIdx + 2);
      if (!tabName || kTab === tabName) {
        exportedMap[artKey] = ts;
      }
    }

    return jsonResponse({
      success: true,
      tema,
      tabName,
      totalCountForTema,
      exportedMap,
    });
  }

  if (method === "DELETE") {
    let temaParam: TemaKey | undefined;
    if (body?.tema && String(body.tema).toUpperCase() !== "ALL") {
      temaParam = normalizeTema(String(body.tema));
    }

    let deletedCount = 0;
    if (state.exportHistory[usernameKey]) {
      if (temaParam) {
        deletedCount = Object.keys(
          state.exportHistory[usernameKey][temaParam] || {}
        ).length;
        state.exportHistory[usernameKey][temaParam] = {};
      } else {
        for (const t of Object.keys(state.exportHistory[usernameKey])) {
          deletedCount += Object.keys(
            state.exportHistory[usernameKey][t] || {}
          ).length;
        }
        state.exportHistory[usernameKey] = {};
      }
      saveDemoState(state);
    }

    return jsonResponse({
      success: true,
      deletedCount,
      message: temaParam
        ? `Riwayat export Anda pada tema ${temaParam} berhasil direset (${deletedCount} berita).`
        : `Seluruh riwayat export Anda berhasil direset (${deletedCount} berita).`,
    });
  }

  if (method === "POST") {
    const maintBlock = checkMaintenanceBlock(state, active);
    if (maintBlock) return maintBlock;

    const tema = normalizeTema(body?.tema);
    const allTabs = SINGLE_TABS_BY_TEMA[tema];
    const requestedTabs: string[] = Array.isArray(body?.selectedTabs)
      ? body.selectedTabs.map((t: unknown) => String(t || "").trim()).filter(Boolean)
      : [];
    const targetTabs =
      requestedTabs.length > 0
        ? allTabs.filter((t) => requestedTabs.includes(t))
        : allTabs;

    if (targetTabs.length === 0) {
      return jsonResponse(
        { success: false, error: "Pilih minimal 1 sektor untuk diekspor." },
        400
      );
    }

    const selectedMonths: string[] = Array.isArray(body?.selectedMonths)
      ? body.selectedMonths.map((m: unknown) => String(m || "").trim()).filter(Boolean)
      : [];
    const monthSet =
      selectedMonths.length >= MONTH_ORDER.length
        ? new Set<string>()
        : new Set(selectedMonths);

    const verifFilter = String(body?.verifFilter || "SEMUA").toUpperCase();
    const relevansiFilter = String(body?.relevansiFilter || "SEMUA").toUpperCase();
    const exportHistoryFilter = String(
      body?.exportHistoryFilter || "SEMUA"
    ).toUpperCase();
    const markAsExported = body?.markAsExported !== false;
    const searchTerm = String(body?.searchTerm || "").trim();
    const searchLower = searchTerm.toLowerCase();
    const includeRekap = body?.includeRekap !== false;

    const existingHistoryMap = state.exportHistory[usernameKey]?.[tema] || {};
    const nowWib = getNowWIBParts();
    let markedCount = 0;

    const perTabExport: {
      tabName: string;
      rows: DemoNewsRow[];
      verified: number;
      unverified: number;
      relevan: number;
      tidakRelevan: number;
      belumDinilai: number;
    }[] = [];

    for (const tabName of targetTabs) {
      const sourceRows = state.sheets[tema]?.[tabName] || [];
      const filteredRows: DemoNewsRow[] = [];
      let verified = 0;
      let unverified = 0;
      let relevan = 0;
      let tidakRelevan = 0;
      let belumDinilai = 0;

      for (const row of sourceRows) {
        if (monthSet.size > 0 && !monthSet.has(getMonthCode(row.tanggalBerita))) {
          continue;
        }
        const isVerif = isRowVerified(row);
        if (verifFilter === "SUDAH" && !isVerif) continue;
        if (verifFilter === "BELUM" && isVerif) continue;

        const relLower = (row.relevansi || "").trim().toLowerCase();
        if (relevansiFilter === "RELEVAN" && relLower !== "relevan") continue;
        if (relevansiFilter === "TIDAK_RELEVAN" && relLower !== "tidak relevan")
          continue;
        if (
          relevansiFilter === "BELUM" &&
          (relLower === "relevan" || relLower === "tidak relevan")
        ) {
          continue;
        }

        if (searchLower) {
          const matched =
            row.judulBerita.toLowerCase().includes(searchLower) ||
            row.sumberBerita.toLowerCase().includes(searchLower) ||
            row.ringkasanBerita.toLowerCase().includes(searchLower) ||
            row.catatan.toLowerCase().includes(searchLower) ||
            row.verifikator.toLowerCase().includes(searchLower);
          if (!matched) continue;
        }

        const compoundKey = `${tabName}::${computeExportArticleKey(
          row.sumberBerita,
          row.judulBerita
        )}`;
        const alreadyExported = Boolean(existingHistoryMap[compoundKey]);
        if (exportHistoryFilter === "BELUM" && alreadyExported) continue;
        if (exportHistoryFilter === "SUDAH" && !alreadyExported) continue;

        filteredRows.push(row);
        if (isVerif) verified++;
        else unverified++;
        if (relLower === "relevan") relevan++;
        else if (relLower === "tidak relevan") tidakRelevan++;
        else belumDinilai++;

        if (markAsExported) {
          if (!state.exportHistory[usernameKey]) {
            state.exportHistory[usernameKey] = {};
          }
          if (!state.exportHistory[usernameKey][tema]) {
            state.exportHistory[usernameKey][tema] = {};
          }
          state.exportHistory[usernameKey][tema][compoundKey] = nowWib.fullWib;
          markedCount++;
        }
      }

      perTabExport.push({
        tabName,
        rows: filteredRows,
        verified,
        unverified,
        relevan,
        tidakRelevan,
        belumDinilai,
      });
    }

    if (markAsExported && markedCount > 0) {
      saveDemoState(state);
    }

    const monthLabelFull = formatMonthLabel(selectedMonths, false);
    const verifLabel =
      verifFilter === "SUDAH"
        ? "Sudah Diverifikasi"
        : verifFilter === "BELUM"
          ? "Belum Diverifikasi"
          : "Semua Status";
    const relevansiLabel =
      relevansiFilter === "RELEVAN"
        ? "Relevan"
        : relevansiFilter === "TIDAK_RELEVAN"
          ? "Tidak Relevan"
          : relevansiFilter === "BELUM"
            ? "Belum Dinilai"
            : "Semua Relevansi";

    const filterParts = [
      `Bulan: ${monthLabelFull}`,
      `Status: ${verifLabel}`,
      `Relevansi: ${relevansiLabel}`,
    ];
    if (exportHistoryFilter === "BELUM") {
      filterParts.push("Riwayat Export: Belum Pernah Diexport");
    } else if (exportHistoryFilter === "SUDAH") {
      filterParts.push("Riwayat Export: Sudah Diexport");
    }
    if (searchTerm) filterParts.push(`Pencarian: "${searchTerm}"`);
    const filterSummaryLine = filterParts.join("  |  ");

    const filename = buildExportFilename({
      tema,
      selectedTabs: targetTabs,
      totalTabsInTema: allTabs.length,
      selectedMonths,
      verifFilter,
      relevansiFilter,
      exportHistoryFilter,
    });

    // Teruskan data terfilter ke route server untuk menghasilkan file .xlsx dengan ExcelJS.
    return realFetch("/api/sheets/export", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tema,
        perTabExport,
        filterSummaryLine,
        includeRekap,
        filename,
        markedCount,
      }),
    });
  }

  return jsonResponse({ success: false, error: "Method not allowed" }, 405);
}

// Handler: /api/keywords
function buildBaselineInfo(state: DemoSessionState) {
  if (!state.baselineMeta) {
    return {
      exists: false,
      keywordCount: 0,
      wilayahCount: 0,
      savedBy: "",
      savedAtWib: "",
    };
  }
  return {
    exists: true,
    keywordCount: state.baselineMeta.keywordCount,
    wilayahCount: state.baselineMeta.wilayahCount,
    savedBy: "Super Admin Demo",
    savedAtWib: state.baselineMeta.savedAtWib,
  };
}

function handleKeywords(method: string, url: URL, body: DemoRequestBody): Response {
  const state = loadDemoState();
  const active = loadActiveDemoUser();

  if (method === "GET") {
    return jsonResponse({
      success: true,
      data: state.keywords,
      wilayah: state.wilayah,
      baseline: buildBaselineInfo(state),
    });
  }

  const maintBlock = checkMaintenanceBlock(state, active);
  if (maintBlock) return maintBlock;

  if (method === "POST") {
    const action = String(body?.action || "");

    if (action === "save_baseline") {
      const nowWib = getNowWIBParts();
      state.baselineKeywords = JSON.parse(JSON.stringify(state.keywords));
      state.baselineWilayah = JSON.parse(JSON.stringify(state.wilayah));
      state.baselineMeta = {
        savedAtWib: `${nowWib.fullWib} WIB`,
        keywordCount: state.keywords.length,
        wilayahCount: state.wilayah.length,
      };
      saveDemoState(state);
      return jsonResponse({
        success: true,
        baseline: buildBaselineInfo(state),
        message: `Baseline berhasil disimpan (${state.keywords.length} kelompok kata kunci & ${state.wilayah.length} wilayah).`,
      });
    }

    if (action === "restore_baseline") {
      if (!state.baselineKeywords || !state.baselineWilayah) {
        return jsonResponse(
          { success: false, error: "Belum ada snapshot baseline yang tersimpan." },
          404
        );
      }
      state.keywords = JSON.parse(JSON.stringify(state.baselineKeywords));
      state.wilayah = JSON.parse(JSON.stringify(state.baselineWilayah));
      saveDemoState(state);
      return jsonResponse({
        success: true,
        baseline: buildBaselineInfo(state),
        message: "Konfigurasi kata kunci & wilayah berhasil dipulihkan ke baseline.",
      });
    }

    if (action === "restore_default_merge") {
      let addedKw = 0;
      const existingIds = new Set(state.keywords.map((k) => k.id));
      for (const defKw of INITIAL_KEYWORDS) {
        if (!existingIds.has(defKw.id)) {
          state.keywords.push(JSON.parse(JSON.stringify(defKw)));
          addedKw++;
        }
      }
      let addedWil = 0;
      const existingWilNames = new Set(
        state.wilayah.map((w) => w.nama.toLowerCase())
      );
      for (const defW of INITIAL_WILAYAH) {
        if (!existingWilNames.has(defW.nama.toLowerCase())) {
          state.wilayah.push(JSON.parse(JSON.stringify(defW)));
          addedWil++;
        }
      }
      saveDemoState(state);
      return jsonResponse({
        success: true,
        baseline: buildBaselineInfo(state),
        message: `Pemulihan gabungan selesai (+${addedKw} kelompok kata kunci, +${addedWil} wilayah bawaan ditambahkan).`,
      });
    }

    if (action === "reset") {
      state.keywords = JSON.parse(JSON.stringify(INITIAL_KEYWORDS));
      state.wilayah = JSON.parse(JSON.stringify(INITIAL_WILAYAH));
      saveDemoState(state);
      return jsonResponse({
        success: true,
        baseline: buildBaselineInfo(state),
        message: "Daftar kata kunci & wilayah dikembalikan ke pengaturan pabrik.",
      });
    }

    if (body?.target === "wilayah") {
      const kategori = (body?.kategori || "Kabupaten") as WilayahKategori;
      const names: string[] = Array.isArray(body?.names)
        ? body.names.map((n: unknown) => String(n || "").trim()).filter(Boolean)
        : [];
      let added = 0;
      for (const nama of names) {
        const exists = state.wilayah.some(
          (w) => w.nama.toLowerCase() === nama.toLowerCase()
        );
        if (!exists) {
          state.wilayah.push({
            id: `wil-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
            nama,
            kategori,
            aktif: true,
          });
          added++;
        }
      }
      saveDemoState(state);
      return jsonResponse({
        success: true,
        message:
          added > 0
            ? `${added} wilayah baru (${kategori}) berhasil ditambahkan.`
            : "Seluruh wilayah yang dimasukkan sudah terdaftar.",
      });
    }

    const tema = normalizeTema(body?.tema);
    const sektor = String(body?.sektor || "").trim();
    const subKategori = String(body?.subKategori || "Kata Kunci Tambahan").trim();
    const terms: string[] = Array.isArray(body?.terms)
      ? body.terms.map((t: unknown) => String(t || "").trim()).filter(Boolean)
      : [];

    if (!sektor || terms.length === 0) {
      return jsonResponse(
        { success: false, error: "Sektor dan kata kunci wajib diisi." },
        400
      );
    }

    const existingGroup = state.keywords.find(
      (k) =>
        k.tema === tema &&
        k.sektor === sektor &&
        k.subKategori.toLowerCase() === subKategori.toLowerCase()
    );

    if (existingGroup) {
      const existingLower = new Set(
        existingGroup.terms.map((t) => t.toLowerCase())
      );
      for (const term of terms) {
        if (!existingLower.has(term.toLowerCase())) {
          existingGroup.terms.push(term);
        }
      }
      existingGroup.query = existingGroup.terms
        .map((t) => (t.includes(" ") ? `"${t}"` : t))
        .join(" OR ");
    } else {
      const newItem: KeywordItem = {
        id: `kw-demo-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        tema,
        sektor,
        subKategori,
        terms,
        query: terms.map((t) => (t.includes(" ") ? `"${t}"` : t)).join(" OR "),
        aktif: true,
        artikelTerjaring: 0,
        terakhirCrawl: "Belum dieksekusi",
      };
      state.keywords.unshift(newItem);
    }

    saveDemoState(state);
    return jsonResponse({
      success: true,
      message: `${terms.length} kata kunci berhasil ditambahkan ke kelompok "${subKategori}".`,
    });
  }

  if (method === "PATCH") {
    if (body?.target === "wilayah") {
      if (body?.bulkKategori) {
        const kat = String(body.bulkKategori);
        const aktif = Boolean(body.aktif);
        state.wilayah = state.wilayah.map((w) =>
          w.kategori === kat ? { ...w, aktif } : w
        );
        saveDemoState(state);
        return jsonResponse({ success: true });
      }
      const id = String(body?.id || "");
      const aktif = Boolean(body?.aktif);
      state.wilayah = state.wilayah.map((w) =>
        w.id === id ? { ...w, aktif } : w
      );
      saveDemoState(state);
      return jsonResponse({ success: true });
    }

    const id = String(body?.id || "");
    const target = state.keywords.find((k) => k.id === id);
    if (!target) {
      return jsonResponse(
        { success: false, error: "Kelompok kata kunci tidak ditemukan." },
        404
      );
    }
    if (typeof body?.aktif === "boolean") {
      target.aktif = body.aktif;
    }
    if (Array.isArray(body?.terms)) {
      const cleaned = body.terms
        .map((t: unknown) => String(t || "").trim())
        .filter(Boolean);
      if (cleaned.length === 0) {
        state.keywords = state.keywords.filter((k) => k.id !== id);
      } else {
        target.terms = cleaned;
        target.query = cleaned
          .map((t: string) => (t.includes(" ") ? `"${t}"` : t))
          .join(" OR ");
      }
    }
    saveDemoState(state);
    return jsonResponse({ success: true });
  }

  if (method === "DELETE") {
    const target = url.searchParams.get("target");
    const id = url.searchParams.get("id") || "";
    if (target === "wilayah") {
      state.wilayah = state.wilayah.filter((w) => w.id !== id);
      saveDemoState(state);
      return jsonResponse({ success: true, message: "Wilayah berhasil dihapus." });
    }
    state.keywords = state.keywords.filter((k) => k.id !== id);
    saveDemoState(state);
    return jsonResponse({
      success: true,
      message: "Kelompok kata kunci berhasil dihapus.",
    });
  }

  return jsonResponse({ success: false, error: "Method not allowed" }, 405);
}

// Handler: /api/scheduler
function handleScheduler(method: string, body: DemoRequestBody): Response {
  const state = loadDemoState();
  const active = loadActiveDemoUser();
  const nowWib = getNowWIBParts();

  if (method === "GET") {
    return jsonResponse({
      success: true,
      schedules: state.schedules,
      activeJobs: [],
      serverTimeWIB: {
        dateISO: nowWib.dateISO,
        timeHHMM: nowWib.timeHHMM,
      },
    });
  }

  if (method === "PUT") {
    const maintBlock = checkMaintenanceBlock(state, active);
    if (maintBlock) return maintBlock;

    const dbKey = String(body?.dbKey || "Ketenagakerjaan");
    const config = body?.config as Partial<DemoScheduleConfig>;
    if (!config) {
      return jsonResponse(
        { success: false, error: "Konfigurasi jadwal tidak valid." },
        400
      );
    }

    const prev = state.schedules[dbKey] || {
      frekuensi: "Harian",
      waktuEksekusi: "03:00",
      modeRentang: "H-1" as const,
      dariTanggal: nowWib.dateISO,
      sampaiTanggal: nowWib.dateISO,
      maxBerita: "-",
      schedulerAktif: true,
      lastRunSlot: "",
      lastRunStatus: "-",
    };

    state.schedules[dbKey] = {
      ...prev,
      ...config,
    };
    saveDemoState(state);

    return jsonResponse({
      success: true,
      schedules: state.schedules,
      message: `Jadwal penarikan untuk ${dbKey} berhasil diperbarui.`,
    });
  }

  return jsonResponse({ success: false, error: "Method not allowed" }, 405);
}

// Handler: /api/crawl (simulasi streaming NDJSON)
function handleSimulatedCrawl(body: DemoRequestBody): Response {
  const state = loadDemoState();
  const active = loadActiveDemoUser();
  const maintBlock = checkMaintenanceBlock(state, active);
  if (maintBlock) return maintBlock;

  const requestedTema = String(body?.tema || "Ketenagakerjaan");
  const requestedSektor = String(body?.sektor || "SEMUA");
  const dariTanggal = String(body?.dariTanggal || "H-1");
  const sampaiTanggal = String(body?.sampaiTanggal || "H-1");
  const maxBerita = String(body?.maxBerita || "-");

  const encoder = new TextEncoder();
  const startedWib = getNowWIBParts();

  const stream = new ReadableStream({
    async start(controller) {
      const emit = (payload: Record<string, unknown>) => {
        controller.enqueue(encoder.encode(JSON.stringify(payload) + "\n"));
      };
      const wait = (ms: number) =>
        new Promise((resolve) => setTimeout(resolve, ms));

      try {
        emit({
          progress: 8,
          status: `Menghubungkan ke sumber berita (${requestedTema})...`,
        });
        await wait(450);

        emit({
          progress: 26,
          status:
            requestedSektor === "SEMUA"
              ? `Memindai kata kunci aktif pada seluruh sektor ${requestedTema}...`
              : `Memindai kata kunci aktif untuk sektor ${requestedSektor}...`,
        });
        await wait(550);

        emit({
          progress: 52,
          status: "Mengekstrak judul, tanggal terbit, dan ringkasan artikel...",
        });
        await wait(550);

        emit({
          progress: 76,
          status: "Menyaring duplikat & mengelompokkan ke tab sektor tujuan...",
        });
        await wait(450);

        const currentState = loadDemoState();
        const targetTemas: TemaKey[] =
          requestedTema === "ALL"
            ? ["Ketenagakerjaan", "Kemiskinan", "Ketimpangan", "IDI"]
            : [normalizeTema(requestedTema)];

        const isSpecificKetenagakerjaanTab =
          requestedTema === "Ketenagakerjaan" &&
          requestedSektor !== "SEMUA" &&
          SINGLE_TABS_BY_TEMA.Ketenagakerjaan.includes(requestedSektor);

        const candidates = DEMO_CRAWL_POOL.filter((item) => {
          if (!targetTemas.includes(item.tema)) return false;
          if (isSpecificKetenagakerjaanTab && item.tabName !== requestedSektor) {
            return false;
          }
          return true;
        });

        const existingKeys = new Set<string>();
        for (const tKey of targetTemas) {
          for (const tab of SINGLE_TABS_BY_TEMA[tKey]) {
            for (const row of currentState.sheets[tKey]?.[tab] || []) {
              existingKeys.add(
                computeExportArticleKey(row.sumberBerita, row.judulBerita)
              );
            }
          }
        }

        const freshToInsert: Array<Omit<DemoNewsRow, "rowNumber" | "no">> = [];
        for (const cand of candidates) {
          const k = computeExportArticleKey(cand.sumberBerita, cand.judulBerita);
          if (!existingKeys.has(k)) {
            freshToInsert.push(cand);
            existingKeys.add(k);
          }
        }

        const maxNum = Number(maxBerita);
        let picked =
          Number.isFinite(maxNum) && maxNum > 0
            ? freshToInsert.slice(0, maxNum)
            : freshToInsert;

        // Jika seluruh kandidat pool sudah masuk, buat 1 artikel simulasi tambahan.
        if (picked.length === 0) {
          const fallbackTema = targetTemas[0];
          const fallbackTab =
            requestedTema !== "ALL" &&
            requestedSektor !== "SEMUA" &&
            SINGLE_TABS_BY_TEMA[fallbackTema].includes(requestedSektor)
              ? requestedSektor
              : SINGLE_TABS_BY_TEMA[fallbackTema][0];
          const batchSeq = currentState.nextIds.crawlLog;
          const nowParts = getNowWIBParts();
          picked = [
            {
              tema: fallbackTema,
              tabName: fallbackTab,
              judulBerita: `Perkembangan Terbaru Indikator ${fallbackTema} pada Sektor ${fallbackTab.replace(/^\d+\.\s*/, "")} (#${batchSeq})`,
              sumberBerita: `https://berita-demo.example.id/berita/${fallbackTema.toLowerCase()}-${batchSeq}`,
              tanggalBerita: nowParts.dateDMY,
              ringkasanBerita: `Ringkasan berita terbaru terkait perkembangan ${fallbackTema} pada sektor ${fallbackTab.replace(/^\d+\.\s*/, "")}.`,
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
        }

        const touchedTabs = new Set<string>();
        for (const item of picked) {
          const list = currentState.sheets[item.tema][item.tabName] || [];
          const newRow: DemoNewsRow = {
            ...item,
            no: list.length + 1,
            rowNumber: list.length + 6,
          };
          currentState.sheets[item.tema][item.tabName] = renumberTabRows([
            ...list,
            newRow,
          ]);
          touchedTabs.add(item.tabName);
        }

        const finishedWib = getNowWIBParts();

        currentState.keywords = currentState.keywords.map((kw) => {
          if (
            targetTemas.includes(kw.tema) &&
            (requestedSektor === "SEMUA" || kw.sektor === requestedSektor) &&
            kw.aktif
          ) {
            return {
              ...kw,
              artikelTerjaring:
                kw.artikelTerjaring + Math.max(1, Math.ceil(picked.length / 3)),
              terakhirCrawl: `${finishedWib.fullWib} WIB`,
            };
          }
          return kw;
        });

        const summaryMsg = `Penarikan selesai. +${picked.length} berita baru ditambahkan ke ${touchedTabs.size} tab sektor.`;
        if (currentState.schedules[requestedTema]) {
          currentState.schedules[requestedTema] = {
            ...currentState.schedules[requestedTema],
            lastRunSlot: finishedWib.slot,
            lastRunStatus: `Berhasil (${finishedWib.fullWib} WIB) - +${picked.length} berita baru`,
          };
        }

        currentState.crawlLogs.unshift({
          id: currentState.nextIds.crawlLog++,
          db_key: requestedTema,
          sektor: requestedSektor,
          trigger_type: "Manual",
          started_at_wib: startedWib.fullWibSec,
          finished_at_wib: finishedWib.fullWibSec,
          duration_sec: 3,
          dari_tanggal: dariTanggal === "H-1" ? finishedWib.dateISO : dariTanggal,
          sampai_tanggal:
            sampaiTanggal === "H-1" ? finishedWib.dateISO : sampaiTanggal,
          max_berita: maxBerita,
          status: "Berhasil",
          berita_didapat: picked.length,
          message: summaryMsg,
        });

        saveDemoState(currentState);

        emit({
          progress: 100,
          status: summaryMsg,
          done: true,
        });
      } catch (err: unknown) {
        emit({
          error:
            err instanceof Error
              ? err.message
              : "Penarikan berita gagal dijalankan.",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "application/x-ndjson",
      "Cache-Control": "no-store",
    },
  });
}

// Handler: /api/crawl-logs
function handleCrawlLogs(method: string, url: URL): Response {
  const state = loadDemoState();
  const active = loadActiveDemoUser();

  if (method === "GET") {
    const limit = Number(url.searchParams.get("limit") || 200);
    return jsonResponse({
      success: true,
      logs: state.crawlLogs.slice(0, limit),
    });
  }

  if (method === "DELETE") {
    if (!active || active.role !== "super_admin") {
      return jsonResponse(
        {
          success: false,
          error: "Hanya Super Admin yang dapat menghapus riwayat penarikan.",
        },
        403
      );
    }

    const idParam = url.searchParams.get("id");
    const idsParam = url.searchParams.get("ids");

    if (idParam) {
      const idNum = Number(idParam);
      state.crawlLogs = state.crawlLogs.filter((l) => l.id !== idNum);
      saveDemoState(state);
      return jsonResponse({
        success: true,
        message: `Log penarikan #${idNum} berhasil dihapus.`,
      });
    }

    if (idsParam) {
      const idSet = new Set(
        idsParam
          .split(",")
          .map((s) => Number(s.trim()))
          .filter(Number.isFinite)
      );
      state.crawlLogs = state.crawlLogs.filter((l) => !idSet.has(l.id));
      saveDemoState(state);
      return jsonResponse({
        success: true,
        message: `${idSet.size} log penarikan terpilih berhasil dihapus.`,
      });
    }

    const total = state.crawlLogs.length;
    state.crawlLogs = [];
    saveDemoState(state);
    return jsonResponse({
      success: true,
      message: `Seluruh ${total} riwayat penarikan berhasil dihapus.`,
    });
  }

  return jsonResponse({ success: false, error: "Method not allowed" }, 405);
}

// Handler: /api/users
function handleUsers(method: string, url: URL, body: DemoRequestBody): Response {
  const state = loadDemoState();
  const active = loadActiveDemoUser();

  if (!active || active.role !== "super_admin") {
    return jsonResponse(
      {
        success: false,
        error: "Akses ditolak. Halaman ini khusus untuk Super Admin.",
      },
      403
    );
  }

  if (method === "GET") {
    const safeUsers = state.users.map((u) => ({
      id: u.id,
      username: u.username,
      nama_lengkap: u.nama_lengkap,
      role: u.role,
      aktif: u.aktif,
      last_login_wib: u.last_login_wib,
    }));
    return jsonResponse({
      success: true,
      users: safeUsers,
      currentUserId: active.id,
    });
  }

  if (method === "POST") {
    const username = String(body?.username || "").trim();
    const namaLengkap = String(body?.namaLengkap || "").trim();
    const password = String(body?.password || "");
    const role: DemoUserRole =
      body?.role === "super_admin" ? "super_admin" : "admin";

    if (!username || !namaLengkap || password.length < 6) {
      return jsonResponse(
        {
          success: false,
          error:
            "Nama pengguna, nama lengkap, dan kata sandi minimal 6 karakter wajib diisi.",
        },
        400
      );
    }

    const exists = state.users.some(
      (u) => u.username.toLowerCase() === username.toLowerCase()
    );
    if (exists) {
      return jsonResponse(
        {
          success: false,
          error: `Nama pengguna "${username}" sudah digunakan.`,
        },
        409
      );
    }

    const nowWib = getNowWIBParts();
    state.users.push({
      id: state.nextIds.user++,
      username,
      nama_lengkap: namaLengkap,
      password,
      role,
      aktif: true,
      last_login_wib: "-",
      created_at: nowWib.dateISO,
    });
    saveDemoState(state);

    return jsonResponse({
      success: true,
      message: `Akun "${username}" berhasil ditambahkan pada sesi demo ini.`,
    });
  }

  if (method === "PATCH") {
    const id = Number(body?.id);
    const target = state.users.find((u) => u.id === id);
    if (!target) {
      return jsonResponse(
        { success: false, error: "Akun pengguna tidak ditemukan." },
        404
      );
    }

    if (typeof body?.aktif === "boolean") {
      if (target.id === active.id && !body.aktif) {
        return jsonResponse(
          {
            success: false,
            error: "Anda tidak dapat menonaktifkan akun Anda sendiri.",
          },
          400
        );
      }
      target.aktif = body.aktif;
      saveDemoState(state);
      return jsonResponse({
        success: true,
        message: `Akun "${target.username}" berhasil ${
          target.aktif ? "diaktifkan" : "dinonaktifkan"
        }.`,
      });
    }

    const nextUsername = String(body?.username || target.username).trim();
    const duplicate = state.users.some(
      (u) =>
        u.id !== target.id &&
        u.username.toLowerCase() === nextUsername.toLowerCase()
    );
    if (duplicate) {
      return jsonResponse(
        {
          success: false,
          error: `Nama pengguna "${nextUsername}" sudah digunakan akun lain.`,
        },
        409
      );
    }

    target.username = nextUsername;
    if (body?.namaLengkap) {
      target.nama_lengkap = String(body.namaLengkap).trim();
    }
    if (body?.role === "super_admin" || body?.role === "admin") {
      target.role = body.role;
    }
    if (body?.newPassword && String(body.newPassword).trim().length >= 6) {
      target.password = String(body.newPassword).trim();
    }

    saveDemoState(state);
    return jsonResponse({
      success: true,
      message: `Data akun "${target.username}" berhasil diperbarui.`,
    });
  }

  if (method === "DELETE") {
    const id = Number(url.searchParams.get("id"));
    if (id === active.id) {
      return jsonResponse(
        {
          success: false,
          error: "Anda tidak dapat menghapus akun Anda sendiri.",
        },
        400
      );
    }
    const target = state.users.find((u) => u.id === id);
    if (!target) {
      return jsonResponse(
        { success: false, error: "Akun tidak ditemukan." },
        404
      );
    }
    state.users = state.users.filter((u) => u.id !== id);
    saveDemoState(state);
    return jsonResponse({
      success: true,
      message: `Akun "${target.username}" berhasil dihapus.`,
    });
  }

  return jsonResponse({ success: false, error: "Method not allowed" }, 405);
}

// Dispatcher utama interceptor /api/*
export async function handleDemoApiRequest(
  input: RequestInfo | URL,
  init: RequestInit | undefined,
  realFetch: typeof window.fetch
): Promise<Response | null> {
  const rawUrl =
    typeof input === "string"
      ? input
      : input instanceof URL
        ? input.toString()
        : input.url;

  const url = new URL(rawUrl, window.location.origin);
  if (url.origin !== window.location.origin) return null;
  if (!url.pathname.startsWith("/api/")) return null;

  const method = (
    init?.method ||
    (typeof input !== "string" && !(input instanceof URL) ? input.method : "GET")
  ).toUpperCase();

  let parsedBody: DemoRequestBody = null;
  if (init?.body && typeof init.body === "string") {
    try {
      parsedBody = JSON.parse(init.body);
    } catch {
      parsedBody = null;
    }
  }

  switch (url.pathname) {
    case "/api/auth":
      return handleAuth(method, parsedBody, realFetch);
    case "/api/maintenance":
      return handleMaintenance(method, parsedBody);
    case "/api/sheets":
      return handleSheets(method, url, parsedBody);
    case "/api/sheets/export":
      return handleExport(method, url, parsedBody, realFetch);
    case "/api/keywords":
      return handleKeywords(method, url, parsedBody);
    case "/api/scheduler":
      return handleScheduler(method, parsedBody);
    case "/api/crawl":
      return handleSimulatedCrawl(parsedBody);
    case "/api/crawl-logs":
      return handleCrawlLogs(method, url);
    case "/api/users":
      return handleUsers(method, url, parsedBody);
    default:
      return null;
  }
}
