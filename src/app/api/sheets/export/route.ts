import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";

interface ExportRowPayload {
  no?: number;
  judulBerita?: string;
  sumberBerita?: string;
  tanggalBerita?: string;
  ringkasanBerita?: string;
  sumberMedia?: string;
  relevansi?: string;
  catatan?: string;
  indikatorTerdampak?: string;
  dampakBekerja?: string;
  dampakPengangguran?: string;
  dampakBAK?: string;
  dampakUpah?: string;
  dampakKemiskinan?: string;
  dampakKetimpangan?: string;
  dampakIDI?: string;
  verifikator?: string;
  tanggalVerifikasi?: string;
}

interface ExportTabPayload {
  tabName: string;
  rows: ExportRowPayload[];
  verified: number;
  unverified: number;
  relevan: number;
  tidakRelevan: number;
  belumDinilai: number;
}

function getNowWIBFormatted(): string {
  const now = new Date();
  const wib = new Date(
    now.toLocaleString("en-US", { timeZone: "Asia/Jakarta" })
  );
  const dd = String(wib.getDate()).padStart(2, "0");
  const mm = String(wib.getMonth() + 1).padStart(2, "0");
  const yyyy = wib.getFullYear();
  const hh = String(wib.getHours()).padStart(2, "0");
  const min = String(wib.getMinutes()).padStart(2, "0");
  return `${dd}-${mm}-${yyyy} ${hh}:${min}`;
}

function formatDateDDMMYYYY(raw?: string): string {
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

function makeUniqueExcelTabName(raw: string, usedNames: Set<string>): string {
  const base =
    String(raw || "Sheet")
      .replace(/[\\/*?:[\]]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 31) || "Sheet";

  if (!usedNames.has(base.toLowerCase())) {
    usedNames.add(base.toLowerCase());
    return base;
  }

  for (let i = 2; i < 100; i++) {
    const suffix = ` (${i})`;
    const cand = `${base.slice(0, 31 - suffix.length)}${suffix}`;
    if (!usedNames.has(cand.toLowerCase())) {
      usedNames.add(cand.toLowerCase());
      return cand;
    }
  }
  return base;
}

function buildSectorWorksheet(
  wb: ExcelJS.Workbook,
  sheetTitle: string,
  tema: string,
  tabName: string,
  rows: ExportRowPayload[],
  filterSummaryLine: string
) {
  const ws = wb.addWorksheet(sheetTitle, {
    views: [{ state: "frozen", xSplit: 2, ySplit: 5 }],
  });

  ws.mergeCells("A1:R1");
  const titleCell = ws.getCell("A1");
  titleCell.value = `Kertas Kerja Verifikasi Berita & Fenomena Sosial Ekonomi - ${tema}`;
  titleCell.font = {
    name: "Arial",
    size: 12,
    bold: true,
    color: { argb: "FF1E3A5F" },
  };
  titleCell.alignment = { vertical: "middle", horizontal: "left" };
  ws.getRow(1).height = 24;

  ws.mergeCells("A2:R2");
  const subCell = ws.getCell("A2");
  subCell.value = `Sektor: ${tabName}  |  ${filterSummaryLine}  |  Total: ${rows.length} berita`;
  subCell.font = {
    name: "Arial",
    size: 9,
    italic: true,
    color: { argb: "FF475569" },
  };
  subCell.alignment = { vertical: "middle", horizontal: "left" };
  ws.getRow(2).height = 18;
  ws.getRow(3).height = 8;

  ws.getRow(4).values = [
    "No.",
    "Judul Berita",
    "Sumber Berita",
    "Tanggal Berita",
    "Ringkasan Berita",
    "Sumber (Kategori Media)",
    "Relevansi",
    "Catatan",
    "Indikator Terdampak",
    "Dampak Indikator",
    "",
    "",
    "",
    "",
    "",
    "",
    "Verifikator",
    "Tanggal Verifikasi",
  ];
  ws.getRow(5).values = [
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "Bekerja",
    "Pengangguran",
    "BAK",
    "Upah / Pendapatan",
    "Kemiskinan",
    "Ketimpangan",
    "IDI",
    "",
    "",
  ];

  const singleCols = [1, 2, 3, 4, 5, 6, 7, 8, 9, 17, 18];
  for (const c of singleCols) {
    ws.mergeCells(4, c, 5, c);
  }
  ws.mergeCells(4, 10, 4, 16);

  const headerBorder: Partial<ExcelJS.Borders> = {
    top: { style: "thin", color: { argb: "FFCBD5E1" } },
    bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
    left: { style: "thin", color: { argb: "FFCBD5E1" } },
    right: { style: "thin", color: { argb: "FFCBD5E1" } },
  };

  for (const rNum of [4, 5]) {
    const row = ws.getRow(rNum);
    row.height = 22;
    for (let c = 1; c <= 18; c++) {
      const cell = row.getCell(c);
      cell.font = {
        name: "Arial",
        size: 10,
        bold: true,
        color: { argb: "FFFFFFFF" },
      };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: {
          argb: rNum === 4 && c >= 10 && c <= 16 ? "FF1E3A5F" : "FF1F4E78",
        },
      };
      cell.alignment = {
        horizontal: "center",
        vertical: "middle",
        wrapText: true,
      };
      cell.border = headerBorder;
    }
  }

  const dataBorder: Partial<ExcelJS.Borders> = {
    top: { style: "thin", color: { argb: "FFD9D9D9" } },
    bottom: { style: "thin", color: { argb: "FFD9D9D9" } },
    left: { style: "thin", color: { argb: "FFD9D9D9" } },
    right: { style: "thin", color: { argb: "FFD9D9D9" } },
  };

  rows.forEach((item, idx) => {
    const excelRow = ws.getRow(6 + idx);
    excelRow.values = [
      idx + 1,
      item.judulBerita || "",
      item.sumberBerita || "",
      formatDateDDMMYYYY(item.tanggalBerita),
      item.ringkasanBerita || "",
      item.sumberMedia || "",
      item.relevansi || "",
      item.catatan || "",
      item.indikatorTerdampak || "",
      item.dampakBekerja || "",
      item.dampakPengangguran || "",
      item.dampakBAK || "",
      item.dampakUpah || "",
      item.dampakKemiskinan || "",
      item.dampakKetimpangan || "",
      item.dampakIDI || "",
      item.verifikator === "-" ? "" : item.verifikator || "",
      formatDateDDMMYYYY(item.tanggalVerifikasi),
    ];

    excelRow.height = 18;
    for (let c = 1; c <= 18; c++) {
      const cell = excelRow.getCell(c);
      cell.font = { name: "Arial", size: 10, color: { argb: "FF0F172A" } };
      cell.border = dataBorder;
      cell.alignment = {
        horizontal:
          c === 1 || c === 4 || c === 6 || c === 7 || c === 18
            ? "center"
            : "left",
        vertical: "middle",
        wrapText: false,
      };
    }
  });

  const widths = [
    7, 46, 38, 15, 55, 18, 16, 34, 26, 16, 16, 16, 18, 16, 16, 16, 20, 18,
  ];
  widths.forEach((w, i) => {
    ws.getColumn(i + 1).width = w;
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const tema = String(body?.tema || "Ketenagakerjaan");
    const perTabExport: ExportTabPayload[] = Array.isArray(body?.perTabExport)
      ? body.perTabExport
      : [];
    const filterSummaryLine = String(
      body?.filterSummaryLine || "Semua Bulan | Semua Status | Semua Relevansi"
    );
    const includeRekap = body?.includeRekap !== false;
    const filename = String(body?.filename || `${tema} - Demo.xlsx`).replace(
      /["\r\n]/g,
      ""
    );
    const markedCount = Number(body?.markedCount || 0);

    if (perTabExport.length === 0) {
      return NextResponse.json(
        { success: false, error: "Pilih minimal 1 sektor untuk diekspor." },
        { status: 400 }
      );
    }

    const wb = new ExcelJS.Workbook();
    wb.creator = "MonBerita - Sistem Monitoring Berita & Fenomena Sosial Ekonomi";
    wb.created = new Date();

    const usedTabNames = new Set<string>();

    if (includeRekap) {
      usedTabNames.add("rekap");
      const wsRekap = wb.addWorksheet("REKAP", {
        views: [{ state: "frozen", ySplit: 4 }],
      });

      wsRekap.mergeCells("A1:H1");
      const rTitle = wsRekap.getCell("A1");
      rTitle.value = `Rekapitulasi Export Berita & Fenomena Sosial Ekonomi - ${tema}`;
      rTitle.font = {
        name: "Arial",
        size: 12,
        bold: true,
        color: { argb: "FF1E3A5F" },
      };
      rTitle.alignment = { vertical: "middle", horizontal: "left" };
      wsRekap.getRow(1).height = 24;

      wsRekap.mergeCells("A2:H2");
      const rSub = wsRekap.getCell("A2");
      rSub.value = `${filterSummaryLine}  |  Diekspor: ${getNowWIBFormatted()} WIB (Mode Demo)`;
      rSub.font = {
        name: "Arial",
        size: 9,
        italic: true,
        color: { argb: "FF475569" },
      };
      rSub.alignment = { vertical: "middle", horizontal: "left" };
      wsRekap.getRow(2).height = 18;
      wsRekap.getRow(3).height = 8;

      wsRekap.getRow(4).values = [
        "No.",
        "Sektor / Tab",
        "Total Berita",
        "Sudah Diverifikasi",
        "Belum Diverifikasi",
        "Relevan",
        "Tidak Relevan",
        "Belum Dinilai",
      ];
      wsRekap.getRow(4).height = 24;

      const thinBorder: Partial<ExcelJS.Borders> = {
        top: { style: "thin", color: { argb: "FFD9D9D9" } },
        bottom: { style: "thin", color: { argb: "FFD9D9D9" } },
        left: { style: "thin", color: { argb: "FFD9D9D9" } },
        right: { style: "thin", color: { argb: "FFD9D9D9" } },
      };

      for (let c = 1; c <= 8; c++) {
        const cell = wsRekap.getRow(4).getCell(c);
        cell.font = {
          name: "Arial",
          size: 10,
          bold: true,
          color: { argb: "FFFFFFFF" },
        };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FF1F4E78" },
        };
        cell.alignment = { horizontal: "center", vertical: "middle" };
        cell.border = thinBorder;
      }

      let grandTotal = 0;
      let grandVerif = 0;
      let grandUnverif = 0;
      let grandRel = 0;
      let grandTdk = 0;
      let grandBlm = 0;

      perTabExport.forEach((sec, idx) => {
        const rowNum = 5 + idx;
        const row = wsRekap.getRow(rowNum);
        const total = Array.isArray(sec.rows) ? sec.rows.length : 0;
        row.values = [
          idx + 1,
          sec.tabName,
          total,
          sec.verified || 0,
          sec.unverified || 0,
          sec.relevan || 0,
          sec.tidakRelevan || 0,
          sec.belumDinilai || 0,
        ];
        row.height = 19;
        for (let c = 1; c <= 8; c++) {
          const cell = row.getCell(c);
          cell.font = { name: "Arial", size: 10, color: { argb: "FF0F172A" } };
          cell.border = thinBorder;
          cell.alignment = {
            horizontal: c === 2 ? "left" : c === 1 ? "center" : "right",
            vertical: "middle",
          };
          if (c >= 3) cell.numFmt = "#,##0";
        }
        grandTotal += total;
        grandVerif += sec.verified || 0;
        grandUnverif += sec.unverified || 0;
        grandRel += sec.relevan || 0;
        grandTdk += sec.tidakRelevan || 0;
        grandBlm += sec.belumDinilai || 0;
      });

      const totRow = wsRekap.getRow(5 + perTabExport.length);
      totRow.values = [
        "",
        "TOTAL",
        grandTotal,
        grandVerif,
        grandUnverif,
        grandRel,
        grandTdk,
        grandBlm,
      ];
      totRow.height = 21;
      for (let c = 1; c <= 8; c++) {
        const cell = totRow.getCell(c);
        cell.font = {
          name: "Arial",
          size: 10,
          bold: true,
          color: { argb: "FF1E3A5F" },
        };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFEFF6FF" },
        };
        cell.border = thinBorder;
        cell.alignment = {
          horizontal: c === 2 ? "left" : c === 1 ? "center" : "right",
          vertical: "middle",
        };
        if (c >= 3) cell.numFmt = "#,##0";
      }

      [7, 46, 15, 19, 19, 14, 16, 15].forEach((w, i) => {
        wsRekap.getColumn(i + 1).width = w;
      });
    }

    for (const sec of perTabExport) {
      const uniqueTitle = makeUniqueExcelTabName(sec.tabName, usedTabNames);
      buildSectorWorksheet(
        wb,
        uniqueTitle,
        tema,
        sec.tabName,
        Array.isArray(sec.rows) ? sec.rows : [],
        filterSummaryLine
      );
    }

    const buffer = await wb.xlsx.writeBuffer();
    const totalExportedRows = perTabExport.reduce(
      (sum, s) => sum + (Array.isArray(s.rows) ? s.rows.length : 0),
      0
    );

    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "X-Export-Total-Rows": String(totalExportedRows),
        "X-Export-Total-Tabs": String(perTabExport.length),
        "X-Export-Marked-Count": String(markedCount),
        "Cache-Control": "no-store",
      },
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Gagal mengekspor data ke Excel.";
    return NextResponse.json(
      {
        success: false,
        error: message,
      },
      { status: 500 }
    );
  }
}
