export type MenuKey =
  | 'dashboard'
  | 'impor'
  | 'murid'
  | 'analisis'
  | 'penyesuaian'
  | 'perbandingan'
  | 'riwayat'
  | 'pengaturan'
  | 'ekspor';

export interface AdjustableTPValues {
  tp1P: number;
  tp1F: number;
  tp2P: number;
  tp2F: number;
  tp3P: number;
  tp3F: number;
  tp4P: number;
  tp4F: number;
}

export type TPComponentKey = keyof AdjustableTPValues;

export const TP_COMPONENT_LABELS: Record<TPComponentKey, string> = {
  tp1P: 'TP1 Praktik',
  tp1F: 'TP1 Formatif',
  tp2P: 'TP2 Praktik',
  tp2F: 'TP2 Formatif',
  tp3P: 'TP3 Praktik',
  tp3F: 'TP3 Formatif',
  tp4P: 'TP4 Praktik',
  tp4F: 'TP4 Formatif',
};

export const TP_COMPONENT_KEYS: TPComponentKey[] = [
  'tp1P',
  'tp1F',
  'tp2P',
  'tp2F',
  'tp3P',
  'tp3F',
  'tp4P',
  'tp4F',
];

/**
 * Data asli yang TIDAK BOLEH diubah, dihapus, atau ditimpa dalam kondisi apa pun.
 */
export interface OriginalStudentData {
  readonly nama: string;
  readonly nis: string;
  readonly nisn: string;
  readonly kelas: string;
  readonly nilaiRapor: number;
  readonly hadir: number;
  readonly sakit: number;
  readonly izin: number;
  readonly alpa: number;
  readonly nilaiSAS: number;
  readonly tp1P: number;
  readonly tp1F: number;
  readonly tp2P: number;
  readonly tp2F: number;
  readonly tp3P: number;
  readonly tp3F: number;
  readonly tp4P: number;
  readonly tp4F: number;
  readonly ketercapaianR: string;
  readonly ketercapaianT: string;
}

export interface StudentRecord {
  id: string;
  original: OriginalStudentData;
  adjusted: AdjustableTPValues;
  /** Apakah penyesuaian sudah dijalankan untuk murid ini */
  hasBeenAdjusted: boolean;
  /** Apakah hasil penyesuaian sudah disetujui oleh guru */
  isApproved: boolean;
  /** Alasan matematis penyesuaian terakhir */
  adjustmentNote: string;
  /** Waktu modifikasi terakhir ISO string */
  lastModifiedAt: string | null;
}

export interface WeightConfig {
  /** Bobot total TP1-TP4 pada nilai akhir (default 70%) */
  tpWeight: number;
  /** Bobot SAS pada nilai akhir (default 20%) */
  sasWeight: number;
  /** Bobot Kehadiran pada nilai akhir (default 10%) */
  kehadiranWeight: number;
  /** Bobot masing-masing TP (total harus 100%) */
  tp1Weight: number;
  tp2Weight: number;
  tp3Weight: number;
  tp4Weight: number;
  /** Bobot Praktik vs Formatif (total harus 100%) */
  praktikWeight: number;
  formatifWeight: number;
  /** Ambang batas analisis untuk dashboard */
  batasKehadiranRendah: number;
  targetTPMinimal: number;
  /** Konfirmasi guru terhadap rumus aktif */
  formulaConfirmed: boolean;
}

export type AnalysisStatus = 'SESUAI' | 'PERLU PENYESUAIAN' | 'TIDAK DAPAT DISESUAIKAN';
export type VisualIndicator = 'HIJAU' | 'BIRU' | 'MERAH';

export interface AttendanceSummary {
  totalPertemuan: number;
  bobotKehadiran: number;
  persentaseKehadiran: number;
}

export interface TPBreakdown {
  tp1: number;
  tp2: number;
  tp3: number;
  tp4: number;
  rataRataTP: number;
  /** Nilai TP setelah dikalikan faktor persentase kehadiran berbobot untuk analisis dampak */
  tp1DenganKehadiran: number;
  tp2DenganKehadiran: number;
  tp3DenganKehadiran: number;
  tp4DenganKehadiran: number;
  rataRataTPDenganKehadiran: number;
}

export interface ComponentDiff {
  key: TPComponentKey;
  label: string;
  original: number;
  current: number;
  proposed: number;
  deltaFromOriginal: number;
  indicator: VisualIndicator;
}

export interface StudentAnalysisResult {
  studentId: string;
  attendance: AttendanceSummary;
  tpAwal: TPBreakdown;
  tpSekarang: TPBreakdown;
  tpTarget: number | null;
  isTargetFeasible: boolean;
  nilaiAkhirAwal: number;
  nilaiAkhirSekarang: number;
  nilaiAkhirProyeksi: number;
  selisihAwalTerhadapRapor: number;
  selisihSekarangTerhadapRapor: number;
  selisihProyeksiTerhadapRapor: number;
  status: AnalysisStatus;
  indicator: VisualIndicator;
  /** Usulan 8 nilai TP hasil optimasi kuadrat terkecil */
  proposedValues: AdjustableTPValues;
  /** Total kuadrat selisih dari nilai asli */
  totalSquaredDelta: number;
  /** Total perubahan absolut dari nilai asli */
  totalAbsoluteDelta: number;
  /** Penjelasan matematis transparan */
  mathematicalReason: string;
  /** Apakah nilai TP di bawah target minimal */
  isBelowTPTarget: boolean;
  /** Apakah kehadiran di bawah ambang batas */
  isLowAttendance: boolean;
  componentDiffs: ComponentDiff[];
}

export type HistoryActionType =
  | 'IMPOR_DATA'
  | 'SIMULASI_DATA'
  | 'PENYESUAIAN_OTOMATIS'
  | 'SETUJUI_PENYESUAIAN'
  | 'BATALKAN_PENYESUAIAN'
  | 'RESET_NILAI_ASLI'
  | 'UBAH_BOBOT'
  | 'EKSPOR_LAPORAN';

export interface ChangeHistoryEntry {
  id: string;
  timestamp: string;
  actionType: HistoryActionType;
  studentName: string;
  kelas: string;
  summary: string;
  details: string;
}

export type RequiredFieldKey =
  | 'nama'
  | 'nis'
  | 'nisn'
  | 'kelas'
  | 'nilaiRapor'
  | 'hadir'
  | 'sakit'
  | 'izin'
  | 'alpa'
  | 'nilaiSAS'
  | 'tp1P'
  | 'tp1F'
  | 'tp2P'
  | 'tp2F'
  | 'tp3P'
  | 'tp3F'
  | 'tp4P'
  | 'tp4F'
  | 'ketercapaianR'
  | 'ketercapaianT'
  | 'tpRT1'
  | 'tpRT2'
  | 'tpRT3'
  | 'tpRT4';

export type ColumnMapping = Record<RequiredFieldKey, string>;
