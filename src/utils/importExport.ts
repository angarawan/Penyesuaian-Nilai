import * as XLSX from 'xlsx';
import {
  ChangeHistoryEntry,
  ColumnMapping,
  OriginalStudentData,
  RequiredFieldKey,
  StudentAnalysisResult,
  StudentRecord,
  TP_COMPONENT_KEYS,
  WeightConfig,
} from '../types/grade';
import { clampScore, extractTPValues, parseTPIndex, round2 } from './calculations';

export interface ParsedSheetData {
  sheetNames: string[];
  activeSheet: string;
  headers: string[];
  rows: Record<string, unknown>[];
  allSheets: Record<string, { headers: string[]; rows: Record<string, unknown>[] }>;
}

export const FIELD_DEFINITIONS: {
  key: RequiredFieldKey;
  label: string;
  required: boolean;
  aliases: string[];
}[] = [
  {
    key: 'nis',
    label: 'NIS',
    required: true,
    aliases: ['nis', 'nis/nisn', 'nomor identitas', 'no identitas', 'id murid'],
  },
  {
    key: 'nisn',
    label: 'NISN',
    required: false,
    aliases: ['nisn', 'nomor induk siswa nasional'],
  },
  {
    key: 'nama',
    label: 'Nama Murid',
    required: true,
    aliases: ['nama murid', 'nama siswa', 'nama lengkap', 'nama', 'student name'],
  },
  {
    key: 'kelas',
    label: 'Kelas',
    required: true,
    aliases: ['kelas', 'rombel', 'class', 'tingkat'],
  },
  {
    key: 'nilaiRapor',
    label: 'Nilai Rapor',
    required: true,
    aliases: ['nilai rapor', 'rapor', 'nilai rapor asli', 'nilai akhir rapor'],
  },
  {
    key: 'hadir',
    label: 'Kehadiran: H (Hadir)',
    required: true,
    aliases: ['h', 'hadir', 'jumlah h', 'h (hadir)', 'kehadiran h'],
  },
  {
    key: 'sakit',
    label: 'Kehadiran: S (Sakit)',
    required: true,
    aliases: ['s', 'sakit', 'jumlah s', 's (sakit)', 'kehadiran s'],
  },
  {
    key: 'izin',
    label: 'Kehadiran: I (Izin)',
    required: true,
    aliases: ['i', 'izin', 'jumlah i', 'i (izin)', 'kehadiran i'],
  },
  {
    key: 'alpa',
    label: 'Kehadiran: A (Alpa)',
    required: true,
    aliases: ['a', 'alpa', 'alpha', 'jumlah a', 'a (alpa)', 'tanpa keterangan'],
  },
  {
    key: 'tp1P',
    label: 'TP1 Praktik',
    required: true,
    aliases: ['tp1 praktik', 'tp1-p', 'tp1 p', 'tp 1 praktik', 'tp1_p', 'tp1p'],
  },
  {
    key: 'tp1F',
    label: 'TP1 Formatif',
    required: true,
    aliases: ['tp1 formatif', 'tp1-f', 'tp1 f', 'tp 1 formatif', 'tp1_f', 'tp1f'],
  },
  {
    key: 'tp2P',
    label: 'TP2 Praktik',
    required: true,
    aliases: ['tp2 praktik', 'tp2-p', 'tp2 p', 'tp 2 praktik', 'tp2_p', 'tp2p'],
  },
  {
    key: 'tp2F',
    label: 'TP2 Formatif',
    required: true,
    aliases: ['tp2 formatif', 'tp2-f', 'tp2 f', 'tp 2 formatif', 'tp2_f', 'tp2f'],
  },
  {
    key: 'tp3P',
    label: 'TP3 Praktik',
    required: true,
    aliases: ['tp3 praktik', 'tp3-p', 'tp3 p', 'tp 3 praktik', 'tp3_p', 'tp3p'],
  },
  {
    key: 'tp3F',
    label: 'TP3 Formatif',
    required: true,
    aliases: ['tp3 formatif', 'tp3-f', 'tp3 f', 'tp 3 formatif', 'tp3_f', 'tp3f'],
  },
  {
    key: 'tp4P',
    label: 'TP4 Praktik',
    required: true,
    aliases: ['tp4 praktik', 'tp4-p', 'tp4 p', 'tp 4 praktik', 'tp4_p', 'tp4p'],
  },
  {
    key: 'tp4F',
    label: 'TP4 Formatif',
    required: true,
    aliases: ['tp4 formatif', 'tp4-f', 'tp4 f', 'tp 4 formatif', 'tp4_f', 'tp4f'],
  },
  {
    key: 'nilaiSAS',
    label: 'Nilai SAS',
    required: true,
    aliases: ['nilai sas', 'sas', 'pas', 'sumatif akhir semester'],
  },
  {
    key: 'ketercapaianR',
    label: 'Tingkat Ketercapaian TP (R)',
    required: false,
    aliases: [
      'tingkat ketercapaian tp (r)',
      'ketercapaian tp (r)',
      'ketercapaian r',
      'tp terendah',
      'tp (r)',
      'tp r',
      'r',
    ],
  },
  {
    key: 'ketercapaianT',
    label: 'Tingkat Ketercapaian TP (T)',
    required: false,
    aliases: [
      'tingkat ketercapaian tp (t)',
      'ketercapaian tp (t)',
      'ketercapaian t',
      'tp tertinggi',
      'tp (t)',
      'tp t',
      't',
    ],
  },
  {
    key: 'tpRT1',
    label: 'Ketercapaian TP 1 (R/T)',
    required: false,
    aliases: [
      'ketercapaian tp 1',
      'tingkat ketercapaian tp (r & t) tp 1',
      'tingkat ketercapaian tp (r&t) tp 1',
      'r/t tp 1',
      'tp 1 (r/t)',
      'tp 1',
    ],
  },
  {
    key: 'tpRT2',
    label: 'Ketercapaian TP 2 (R/T)',
    required: false,
    aliases: [
      'ketercapaian tp 2',
      'tingkat ketercapaian tp (r & t) tp 2',
      'tingkat ketercapaian tp (r&t) tp 2',
      'r/t tp 2',
      'tp 2 (r/t)',
      'tp 2',
    ],
  },
  {
    key: 'tpRT3',
    label: 'Ketercapaian TP 3 (R/T)',
    required: false,
    aliases: [
      'ketercapaian tp 3',
      'tingkat ketercapaian tp (r & t) tp 3',
      'tingkat ketercapaian tp (r&t) tp 3',
      'r/t tp 3',
      'tp 3 (r/t)',
      'tp 3',
    ],
  },
  {
    key: 'tpRT4',
    label: 'Ketercapaian TP 4 (R/T)',
    required: false,
    aliases: [
      'ketercapaian tp 4',
      'tingkat ketercapaian tp (r & t) tp 4',
      'tingkat ketercapaian tp (r&t) tp 4',
      'r/t tp 4',
      'tp 4 (r/t)',
      'tp 4',
    ],
  },
];

function normalizeHeader(h: string): string {
  return h
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function autoDetectColumnMapping(headers: string[]): ColumnMapping {
  const mapping = {} as ColumnMapping;
  const usedHeaders = new Set<string>();

  // Pass 1: kecocokan persis agar NIS tidak tertukar dengan NISN atau TP1 dengan TP10
  for (const field of FIELD_DEFINITIONS) {
    let matched = '';
    for (const h of headers) {
      if (usedHeaders.has(h)) continue;
      const nh = normalizeHeader(h);
      if (field.aliases.includes(nh)) {
        matched = h;
        break;
      }
    }
    if (matched) usedHeaders.add(matched);
    mapping[field.key] = matched;
  }

  // Pass 2: kecocokan parsial aman untuk kolom yang belum terpetakan
  for (const field of FIELD_DEFINITIONS) {
    if (mapping[field.key]) continue;
    let matched = '';
    for (const h of headers) {
      if (usedHeaders.has(h)) continue;
      const nh = normalizeHeader(h);
      if (field.key === 'nis' && nh.includes('nisn')) continue;
      if (
        field.aliases.some(
          (alias) => alias.length >= 3 && (nh.includes(alias) || alias.includes(nh))
        )
      ) {
        matched = h;
        break;
      }
    }
    if (matched) usedHeaders.add(matched);
    mapping[field.key] = matched;
  }

  return mapping;
}

/**
 * Membaca worksheet Excel dengan dukungan header 1 baris maupun 2 baris ter-merge
 * (misalnya: "TINGKAT KETERCAPAIAN TP (R & T)" yang menaungi subkolom "TP 1", "TP 2", "TP 3", "TP 4").
 */
function extractSheetHeadersAndRows(sheet: XLSX.WorkSheet): {
  headers: string[];
  rows: Record<string, unknown>[];
} {
  const aoa = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
  if (aoa.length === 0) return { headers: [], rows: [] };

  const merges = sheet['!merges'] ?? [];
  const row0 = aoa[0] ?? [];
  const row1 = aoa[1] ?? [];

  const hasHeaderMergeAcrossRow0 = merges.some(
    (m) => m.s.r === 0 && (m.e.c > m.s.c || m.e.r > m.s.r)
  );
  const row1LooksLikeSubheader =
    row1.length > 0 &&
    row1.some((cell) => {
      const s = String(cell ?? '').trim().toUpperCase();
      return (
        /^TP\s*[1-4]$/.test(s) ||
        s === 'PRAKTIK' ||
        s === 'FORMATIF' ||
        s === 'H' ||
        s === 'S' ||
        s === 'I' ||
        s === 'A'
      );
    });

  const isTwoRowHeader =
    aoa.length >= 3 && (hasHeaderMergeAcrossRow0 || row1LooksLikeSubheader);

  const maxCols = Math.max(row0.length, isTwoRowHeader ? row1.length : 0);
  const headers: string[] = [];
  const seenHeaders = new Map<string, number>();

  const mergedParentAtCol = new Map<number, string>();
  if (isTwoRowHeader) {
    for (const m of merges) {
      if (m.s.r === 0 && m.e.c > m.s.c) {
        const parentLabel = String(row0[m.s.c] ?? '').trim();
        for (let c = m.s.c; c <= m.e.c; c++) {
          if (parentLabel) mergedParentAtCol.set(c, parentLabel);
        }
      }
    }
  }

  for (let c = 0; c < maxCols; c++) {
    const top = String(row0[c] ?? '').trim() || mergedParentAtCol.get(c) || '';
    const sub = isTwoRowHeader ? String(row1[c] ?? '').trim() : '';
    let label = '';
    if (isTwoRowHeader) {
      if (top && sub && top.toLowerCase() !== sub.toLowerCase()) {
        label = `${top} ${sub}`;
      } else {
        label = sub || top;
      }
    } else {
      label = top;
    }

    if (!label) label = `Kolom_${c + 1}`;
    const count = seenHeaders.get(label) ?? 0;
    seenHeaders.set(label, count + 1);
    headers.push(count > 0 ? `${label} (${count + 1})` : label);
  }

  const startDataRow = isTwoRowHeader ? 2 : 1;
  const rows: Record<string, unknown>[] = [];
  for (let r = startDataRow; r < aoa.length; r++) {
    const rawRow = aoa[r] ?? [];
    const hasAnyValue = rawRow.some(
      (cell) => cell !== undefined && cell !== null && String(cell).trim() !== ''
    );
    if (!hasAnyValue) continue;
    const obj: Record<string, unknown> = {};
    headers.forEach((h, idx) => {
      obj[h] = rawRow[idx] ?? '';
    });
    rows.push(obj);
  }

  return { headers, rows };
}

export async function parseSpreadsheetFile(file: File): Promise<ParsedSheetData> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetNames = workbook.SheetNames;

  const allSheets: Record<string, { headers: string[]; rows: Record<string, unknown>[] }> = {};
  for (const name of sheetNames) {
    const sheet = workbook.Sheets[name];
    allSheets[name] = extractSheetHeadersAndRows(sheet);
  }

  let activeSheet = sheetNames[0] || '';
  if (sheetNames.includes('HASIL PENYESUAIAN')) {
    activeSheet = 'HASIL PENYESUAIAN';
  } else if (sheetNames.includes('DATA ASLI')) {
    activeSheet = 'DATA ASLI';
  }

  const active = allSheets[activeSheet] || { headers: [], rows: [] };

  return {
    sheetNames,
    activeSheet,
    headers: active.headers,
    rows: active.rows,
    allSheets,
  };
}

function parseNum(val: unknown, fallback = 0): number {
  if (typeof val === 'number' && !Number.isNaN(val)) return val;
  if (typeof val === 'string') {
    const cleaned = val.replace(',', '.').replace('%', '').trim();
    const n = Number(cleaned);
    return Number.isNaN(n) ? fallback : n;
  }
  return fallback;
}

function normalizeTPLabel(raw: string): string {
  const idx = parseTPIndex(raw);
  if (idx !== null) return `TP${idx + 1}`;
  return raw.trim() || '-';
}

export function buildRecordsFromMappedRows(
  rows: Record<string, unknown>[],
  mapping: ColumnMapping
): { records: StudentRecord[]; warnings: string[] } {
  const records: StudentRecord[] = [];
  const warnings: string[] = [];

  rows.forEach((row, idx) => {
    const rowNum = idx + 2;
    const nama = String(row[mapping.nama] ?? '').trim();
    const nis = String(row[mapping.nis] ?? '').trim();
    const nisn = mapping.nisn ? String(row[mapping.nisn] ?? '').trim() : '';
    const kelas = String(row[mapping.kelas] ?? '').trim();

    if (!nama) {
      warnings.push(`Baris ${rowNum}: Nama murid kosong, baris dilewati.`);
      return;
    }

    const nilaiRapor = clampScore(parseNum(row[mapping.nilaiRapor], -1));
    const nilaiSAS = clampScore(parseNum(row[mapping.nilaiSAS], -1));

    let ketR = mapping.ketercapaianR
      ? normalizeTPLabel(String(row[mapping.ketercapaianR] ?? ''))
      : '-';
    let ketT = mapping.ketercapaianT
      ? normalizeTPLabel(String(row[mapping.ketercapaianT] ?? ''))
      : '-';

    const matrixCols: [RequiredFieldKey, string][] = [
      ['tpRT1', 'TP1'],
      ['tpRT2', 'TP2'],
      ['tpRT3', 'TP3'],
      ['tpRT4', 'TP4'],
    ];
    for (const [colKey, tpLabel] of matrixCols) {
      const headerName = mapping[colKey];
      if (!headerName) continue;
      const cellVal = String(row[headerName] ?? '').trim().toUpperCase();
      if (cellVal === 'R') ketR = tpLabel;
      if (cellVal === 'T') ketT = tpLabel;
    }

    const orig: OriginalStudentData = {
      nama,
      nis: nis || `ID-${idx + 1}`,
      nisn: nisn || '-',
      kelas: kelas || 'Umum',
      nilaiRapor: nilaiRapor < 0 ? 0 : nilaiRapor,
      hadir: Math.max(0, Math.round(parseNum(row[mapping.hadir], 0))),
      sakit: Math.max(0, Math.round(parseNum(row[mapping.sakit], 0))),
      izin: Math.max(0, Math.round(parseNum(row[mapping.izin], 0))),
      alpa: Math.max(0, Math.round(parseNum(row[mapping.alpa], 0))),
      nilaiSAS: nilaiSAS < 0 ? 0 : nilaiSAS,
      tp1P: clampScore(parseNum(row[mapping.tp1P], 0)),
      tp1F: clampScore(parseNum(row[mapping.tp1F], 0)),
      tp2P: clampScore(parseNum(row[mapping.tp2P], 0)),
      tp2F: clampScore(parseNum(row[mapping.tp2F], 0)),
      tp3P: clampScore(parseNum(row[mapping.tp3P], 0)),
      tp3F: clampScore(parseNum(row[mapping.tp3F], 0)),
      tp4P: clampScore(parseNum(row[mapping.tp4P], 0)),
      tp4F: clampScore(parseNum(row[mapping.tp4F], 0)),
      ketercapaianR: ketR,
      ketercapaianT: ketT,
    };

    if (orig.hadir + orig.sakit + orig.izin + orig.alpa === 0) {
      warnings.push(`Baris ${rowNum} (${nama}): Total pertemuan kehadiran adalah 0.`);
    }

    records.push({
      id: `imp-${Date.now()}-${idx}-${orig.nis}`,
      original: Object.freeze(orig),
      adjusted: extractTPValues(orig),
      hasBeenAdjusted: false,
      isApproved: false,
      adjustmentNote: '',
      lastModifiedAt: null,
    });
  });

  return { records, warnings };
}

function rtMarkerForTP(r: OriginalStudentData, tpIndex: 1 | 2 | 3 | 4): string {
  const rIdx = parseTPIndex(r.ketercapaianR);
  const tIdx = parseTPIndex(r.ketercapaianT);
  const target = tpIndex - 1;
  if (rIdx === target && tIdx === target) return 'R/T';
  if (rIdx === target) return 'R';
  if (tIdx === target) return 'T';
  return '';
}

function autoFitSheetColumns(ws: XLSX.WorkSheet, rows: Record<string, unknown>[]): void {
  if (rows.length === 0) return;
  const keys = Object.keys(rows[0]);
  ws['!cols'] = keys.map((key) => {
    const maxDataLen = rows.reduce((max, row) => {
      const len = String(row[key] ?? '').length;
      return Math.max(max, len);
    }, key.length);
    return { wch: Math.min(36, Math.max(5, maxDataLen + 3)) };
  });
}

/**
 * Template sesuai urutan 26 kolom:
 * No | NIS | NISN | Nama Murid | Kelas | Nilai Rapor | H | S | I | A |
 * TP1 Praktik | TP1 Formatif | TP2 Praktik | TP2 Formatif | TP3 Praktik | TP3 Formatif | TP4 Praktik | TP4 Formatif |
 * Rata-rata TP Akhir | Nilai SAS | Tingkat Ketercapaian TP (R) | Tingkat Ketercapaian TP (T) |
 * Ketercapaian TP 1 | Ketercapaian TP 2 | Ketercapaian TP 3 | Ketercapaian TP 4
 */
export function downloadTemplateExcel(): void {
  const sampleRows = [
    {
      No: 1,
      NIS: '241001',
      NISN: '0084512301',
      'Nama Murid': 'Ahmad Fauzan Pratama',
      Kelas: 'X-A',
      'Nilai Rapor': 86,
      H: 16,
      S: 0,
      I: 0,
      A: 0,
      'TP1 Praktik': 84,
      'TP1 Formatif': 80,
      'TP2 Praktik': 86,
      'TP2 Formatif': 82,
      'TP3 Praktik': 82,
      'TP3 Formatif': 84,
      'TP4 Praktik': 85,
      'TP4 Formatif': 81,
      'Rata-rata TP Akhir': 83,
      'Nilai SAS': 82,
      'Tingkat Ketercapaian TP (R)': 'TP1',
      'Tingkat Ketercapaian TP (T)': 'TP2',
      'Ketercapaian TP 1': 'R',
      'Ketercapaian TP 2': 'T',
      'Ketercapaian TP 3': '',
      'Ketercapaian TP 4': '',
    },
    {
      No: 2,
      NIS: '241003',
      NISN: '0084512303',
      'Nama Murid': 'Rizky Ramadhan Hidayat',
      Kelas: 'X-A',
      'Nilai Rapor': 84,
      H: 13,
      S: 1,
      I: 1,
      A: 1,
      'TP1 Praktik': 80,
      'TP1 Formatif': 76,
      'TP2 Praktik': 79,
      'TP2 Formatif': 78,
      'TP3 Praktik': 82,
      'TP3 Formatif': 77,
      'TP4 Praktik': 81,
      'TP4 Formatif': 79,
      'Rata-rata TP Akhir': 79,
      'Nilai SAS': 78,
      'Tingkat Ketercapaian TP (R)': 'TP1',
      'Tingkat Ketercapaian TP (T)': 'TP4',
      'Ketercapaian TP 1': 'R',
      'Ketercapaian TP 2': '',
      'Ketercapaian TP 3': '',
      'Ketercapaian TP 4': 'T',
    },
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(sampleRows);
  // Sertakan formula Excel dinamis di kolom S (Rata-rata TP Akhir = AVERAGE(K..R))
  ws['S2'] = { t: 'n', f: 'AVERAGE(K2:R2)', v: 83 };
  ws['S3'] = { t: 'n', f: 'AVERAGE(K3:R3)', v: 79 };
  autoFitSheetColumns(ws, sampleRows);
  XLSX.utils.book_append_sheet(wb, ws, 'TEMPLATE NILAI PJOK');
  XLSX.writeFile(wb, 'Template_Import_SIMAPE_PJOK.xlsx');
}

export function exportToExcel6Sheets(
  records: StudentRecord[],
  analysesMap: Record<string, StudentAnalysisResult>,
  history: ChangeHistoryEntry[],
  weights: WeightConfig,
  classFilter?: string
): void {
  const filtered =
    classFilter && classFilter !== 'SEMUA'
      ? records.filter((r) => r.original.kelas === classFilter)
      : records;

  // 1. DATA ASLI (mengikuti urutan 26 kolom template)
  const sheetDataAsli = filtered.map((r, i) => {
    const a = analysesMap[r.id];
    return {
      No: i + 1,
      NIS: r.original.nis,
      NISN: r.original.nisn || '-',
      'Nama Murid': r.original.nama,
      Kelas: r.original.kelas,
      'Nilai Rapor': r.original.nilaiRapor,
      H: r.original.hadir,
      S: r.original.sakit,
      I: r.original.izin,
      A: r.original.alpa,
      'TP1 Praktik': r.original.tp1P,
      'TP1 Formatif': r.original.tp1F,
      'TP2 Praktik': r.original.tp2P,
      'TP2 Formatif': r.original.tp2F,
      'TP3 Praktik': r.original.tp3P,
      'TP3 Formatif': r.original.tp3F,
      'TP4 Praktik': r.original.tp4P,
      'TP4 Formatif': r.original.tp4F,
      'Rata-rata TP Akhir': a.tpAwal.rataRataTP,
      'Nilai SAS': r.original.nilaiSAS,
      'Tingkat Ketercapaian TP (R)': r.original.ketercapaianR,
      'Tingkat Ketercapaian TP (T)': r.original.ketercapaianT,
      'Ketercapaian TP 1': rtMarkerForTP(r.original, 1),
      'Ketercapaian TP 2': rtMarkerForTP(r.original, 2),
      'Ketercapaian TP 3': rtMarkerForTP(r.original, 3),
      'Ketercapaian TP 4': rtMarkerForTP(r.original, 4),
    };
  });

  // 2. ANALISIS NILAI
  const sheetAnalisis = filtered.map((r, i) => {
    const a = analysesMap[r.id];
    return {
      No: i + 1,
      NIS: r.original.nis,
      NISN: r.original.nisn || '-',
      'Nama Murid': r.original.nama,
      Kelas: r.original.kelas,
      'Nilai Rapor': r.original.nilaiRapor,
      'Nilai SAS': r.original.nilaiSAS,
      'Total Pertemuan': a.attendance.totalPertemuan,
      'Bobot Kehadiran': a.attendance.bobotKehadiran,
      'Persentase Kehadiran (%)': a.attendance.persentaseKehadiran,
      'TP1 Murni': a.tpAwal.tp1,
      'TP2 Murni': a.tpAwal.tp2,
      'TP3 Murni': a.tpAwal.tp3,
      'TP4 Murni': a.tpAwal.tp4,
      'Tingkat Ketercapaian TP (R)': r.original.ketercapaianR,
      'Tingkat Ketercapaian TP (T)': r.original.ketercapaianT,
      'Rata-rata TP Awal': a.tpAwal.rataRataTP,
      'Rata-rata TP x Kehadiran': a.tpAwal.rataRataTPDenganKehadiran,
      'TP Target': a.tpTarget ?? 'Tidak Layak',
      'Nilai Akhir Awal': a.nilaiAkhirAwal,
      'Selisih Awal': a.selisihAwalTerhadapRapor,
      Status: a.status,
      'Alasan Matematis': a.mathematicalReason,
    };
  });

  // 3. HASIL PENYESUAIAN (26 kolom persis template + kolom hasil verifikasi akhir di kanan)
  const sheetHasil = filtered.map((r, i) => {
    const a = analysesMap[r.id];
    return {
      No: i + 1,
      NIS: r.original.nis,
      NISN: r.original.nisn || '-',
      'Nama Murid': r.original.nama,
      Kelas: r.original.kelas,
      'Nilai Rapor': r.original.nilaiRapor,
      H: r.original.hadir,
      S: r.original.sakit,
      I: r.original.izin,
      A: r.original.alpa,
      'TP1 Praktik': r.adjusted.tp1P,
      'TP1 Formatif': r.adjusted.tp1F,
      'TP2 Praktik': r.adjusted.tp2P,
      'TP2 Formatif': r.adjusted.tp2F,
      'TP3 Praktik': r.adjusted.tp3P,
      'TP3 Formatif': r.adjusted.tp3F,
      'TP4 Praktik': r.adjusted.tp4P,
      'TP4 Formatif': r.adjusted.tp4F,
      'Rata-rata TP Akhir': a.tpSekarang.rataRataTP,
      'Nilai SAS': r.original.nilaiSAS,
      'Tingkat Ketercapaian TP (R)': r.original.ketercapaianR,
      'Tingkat Ketercapaian TP (T)': r.original.ketercapaianT,
      'Ketercapaian TP 1': rtMarkerForTP(r.original, 1),
      'Ketercapaian TP 2': rtMarkerForTP(r.original, 2),
      'Ketercapaian TP 3': rtMarkerForTP(r.original, 3),
      'Ketercapaian TP 4': rtMarkerForTP(r.original, 4),
      'Nilai Akhir Setelah Penyesuaian': a.nilaiAkhirSekarang,
      'Selisih Akhir': a.selisihSekarangTerhadapRapor,
      'Status Persetujuan': r.isApproved ? 'Disetujui Guru' : 'Belum Disetujui',
    };
  });

  // 4. PERBANDINGAN
  const sheetPerbandingan = filtered.map((r, i) => {
    const a = analysesMap[r.id];
    const rowObj: Record<string, unknown> = {
      No: i + 1,
      NIS: r.original.nis,
      NISN: r.original.nisn || '-',
      'Nama Murid': r.original.nama,
      Kelas: r.original.kelas,
      'Nilai Rapor': r.original.nilaiRapor,
      'Tingkat Ketercapaian TP (R)': r.original.ketercapaianR,
      'Tingkat Ketercapaian TP (T)': r.original.ketercapaianT,
      'Nilai Akhir Awal': a.nilaiAkhirAwal,
      'Nilai Akhir Setelah': a.nilaiAkhirSekarang,
      'Selisih Akhir': a.selisihSekarangTerhadapRapor,
    };
    TP_COMPONENT_KEYS.forEach((k) => {
      rowObj[`${k.toUpperCase()} Asli`] = r.original[k];
      rowObj[`${k.toUpperCase()} Akhir`] = r.adjusted[k];
      rowObj[`${k.toUpperCase()} Selisih`] = r.adjusted[k] - r.original[k];
    });
    rowObj['Indikator'] = a.indicator;
    rowObj['Alasan Penyesuaian'] = a.mathematicalReason;
    return rowObj;
  });

  // 5. REKAP KELAS
  const classes = Array.from(new Set(filtered.map((r) => r.original.kelas)));
  const sheetRekapKelas = classes.map((kelas) => {
    const group = filtered.filter((r) => r.original.kelas === kelas);
    const groupAnalyses = group.map((r) => analysesMap[r.id]);
    const avgRapor = round2(
      group.reduce((s, r) => s + r.original.nilaiRapor, 0) / group.length
    );
    const avgAwal = round2(
      groupAnalyses.reduce((s, a) => s + a.nilaiAkhirAwal, 0) / group.length
    );
    const avgAkhir = round2(
      groupAnalyses.reduce((s, a) => s + a.nilaiAkhirSekarang, 0) / group.length
    );
    const avgKeh = round2(
      groupAnalyses.reduce((s, a) => s + a.attendance.persentaseKehadiran, 0) / group.length
    );

    return {
      Kelas: kelas,
      'Jumlah Murid': group.length,
      'Sudah Sesuai': groupAnalyses.filter((a) => a.status === 'SESUAI').length,
      'Perlu Penyesuaian': groupAnalyses.filter((a) => a.status === 'PERLU PENYESUAIAN').length,
      'Tidak Dapat Disesuaikan': groupAnalyses.filter(
        (a) => a.status === 'TIDAK DAPAT DISESUAIKAN'
      ).length,
      'Rata-rata Kehadiran (%)': avgKeh,
      'Rata-rata Nilai Rapor': avgRapor,
      'Rata-rata Sebelum Penyesuaian': avgAwal,
      'Rata-rata Setelah Penyesuaian': avgAkhir,
      'Bobot Aktif': `TP ${weights.tpWeight}% | SAS ${weights.sasWeight}% | Kehadiran ${weights.kehadiranWeight}%`,
    };
  });

  // 6. RIWAYAT PERUBAHAN
  const sheetRiwayat =
    history.length > 0
      ? history.map((h, i) => ({
          No: i + 1,
          Waktu: new Date(h.timestamp).toLocaleString('id-ID'),
          'Jenis Perubahan': h.actionType,
          'Nama Murid': h.studentName,
          Kelas: h.kelas,
          Ringkasan: h.summary,
          Detail: h.details,
        }))
      : [
          {
            No: 1,
            Waktu: new Date().toLocaleString('id-ID'),
            'Jenis Perubahan': '-',
            'Nama Murid': '-',
            Kelas: '-',
            Ringkasan: 'Belum ada riwayat perubahan',
            Detail: '-',
          },
        ];

  const wb = XLSX.utils.book_new();
  const sheets: [string, Record<string, unknown>[]][] = [
    ['DATA ASLI', sheetDataAsli],
    ['ANALISIS NILAI', sheetAnalisis],
    ['HASIL PENYESUAIAN', sheetHasil],
    ['PERBANDINGAN', sheetPerbandingan],
    ['REKAP KELAS', sheetRekapKelas],
    ['RIWAYAT PERUBAHAN', sheetRiwayat],
  ];

  for (const [name, data] of sheets) {
    const ws = XLSX.utils.json_to_sheet(data);
    autoFitSheetColumns(ws, data);
    XLSX.utils.book_append_sheet(wb, ws, name);
  }

  const suffix = classFilter && classFilter !== 'SEMUA' ? `_${classFilter}` : '';
  XLSX.writeFile(wb, `SIMAPE_PJOK_Laporan${suffix}.xlsx`);
}

export function exportToCSV(
  records: StudentRecord[],
  analysesMap: Record<string, StudentAnalysisResult>,
  classFilter?: string
): void {
  const filtered =
    classFilter && classFilter !== 'SEMUA'
      ? records.filter((r) => r.original.kelas === classFilter)
      : records;

  const rows = filtered.map((r, i) => {
    const a = analysesMap[r.id];
    return {
      No: i + 1,
      NIS: r.original.nis,
      NISN: r.original.nisn || '-',
      'Nama Murid': r.original.nama,
      Kelas: r.original.kelas,
      'Nilai Rapor': r.original.nilaiRapor,
      H: r.original.hadir,
      S: r.original.sakit,
      I: r.original.izin,
      A: r.original.alpa,
      'TP1 Praktik': r.adjusted.tp1P,
      'TP1 Formatif': r.adjusted.tp1F,
      'TP2 Praktik': r.adjusted.tp2P,
      'TP2 Formatif': r.adjusted.tp2F,
      'TP3 Praktik': r.adjusted.tp3P,
      'TP3 Formatif': r.adjusted.tp3F,
      'TP4 Praktik': r.adjusted.tp4P,
      'TP4 Formatif': r.adjusted.tp4F,
      'Rata-rata TP Akhir': a.tpSekarang.rataRataTP,
      'Nilai SAS': r.original.nilaiSAS,
      'Tingkat Ketercapaian TP (R)': r.original.ketercapaianR,
      'Tingkat Ketercapaian TP (T)': r.original.ketercapaianT,
      'Ketercapaian TP 1': rtMarkerForTP(r.original, 1),
      'Ketercapaian TP 2': rtMarkerForTP(r.original, 2),
      'Ketercapaian TP 3': rtMarkerForTP(r.original, 3),
      'Ketercapaian TP 4': rtMarkerForTP(r.original, 4),
      'Kehadiran (%)': a.attendance.persentaseKehadiran,
      'Nilai Akhir Awal': a.nilaiAkhirAwal,
      'Nilai Akhir Setelah': a.nilaiAkhirSekarang,
      Status: a.status,
    };
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  const csv = '\uFEFF' + XLSX.utils.sheet_to_csv(ws);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const suffix = classFilter && classFilter !== 'SEMUA' ? `_${classFilter}` : '';
  link.download = `SIMAPE_PJOK_Hasil${suffix}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
