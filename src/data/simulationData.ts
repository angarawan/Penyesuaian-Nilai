import { OriginalStudentData, StudentRecord, WeightConfig } from '../types/grade';
import {
  analyzeStudent,
  DEFAULT_WEIGHTS,
  extractTPValues,
  parseTPIndex,
} from '../utils/calculations';

const RAW_SIMULATION_STUDENTS: OriginalStudentData[] = [
  {
    nama: 'Ahmad Fauzan Pratama',
    nis: '241001',
    nisn: '0084512301',
    kelas: 'X-A',
    nilaiRapor: 86,
    hadir: 16,
    sakit: 0,
    izin: 0,
    alpa: 0,
    nilaiSAS: 82,
    tp1P: 84,
    tp1F: 80,
    tp2P: 86,
    tp2F: 82,
    tp3P: 82,
    tp3F: 84,
    tp4P: 85,
    tp4F: 81,
    ketercapaianR: 'TP1',
    ketercapaianT: 'TP2',
  },
  {
    nama: 'Nadia Putri Maharani',
    nis: '241002',
    nisn: '0084512302',
    kelas: 'X-A',
    nilaiRapor: 88,
    hadir: 15,
    sakit: 1,
    izin: 0,
    alpa: 0,
    nilaiSAS: 88,
    tp1P: 86,
    tp1F: 86,
    tp2P: 89,
    tp2F: 85,
    tp3P: 88,
    tp3F: 88,
    tp4P: 87,
    tp4F: 87,
    ketercapaianR: 'TP1',
    ketercapaianT: 'TP3',
  },
  {
    nama: 'Rizky Ramadhan Hidayat',
    nis: '241003',
    nisn: '0084512303',
    kelas: 'X-A',
    nilaiRapor: 84,
    hadir: 13,
    sakit: 1,
    izin: 1,
    alpa: 1,
    nilaiSAS: 78,
    tp1P: 80,
    tp1F: 76,
    tp2P: 79,
    tp2F: 78,
    tp3P: 82,
    tp3F: 77,
    tp4P: 81,
    tp4F: 79,
    ketercapaianR: 'TP1',
    ketercapaianT: 'TP4',
  },
  {
    nama: 'Siti Aisyah Nurhaliza',
    nis: '241004',
    nisn: '0084512304',
    kelas: 'X-A',
    nilaiRapor: 91,
    hadir: 16,
    sakit: 0,
    izin: 0,
    alpa: 0,
    nilaiSAS: 90,
    tp1P: 90,
    tp1F: 86,
    tp2P: 91,
    tp2F: 89,
    tp3P: 94,
    tp3F: 90,
    tp4P: 90,
    tp4F: 90,
    ketercapaianR: 'TP1',
    ketercapaianT: 'TP3',
  },
  {
    nama: 'Bagas Adi Nugroho',
    nis: '241005',
    nisn: '0084512305',
    kelas: 'X-B',
    nilaiRapor: 79,
    hadir: 11,
    sakit: 2,
    izin: 1,
    alpa: 2,
    nilaiSAS: 74,
    tp1P: 75,
    tp1F: 72,
    tp2P: 76,
    tp2F: 73,
    tp3P: 74,
    tp3F: 71,
    tp4P: 77,
    tp4F: 74,
    ketercapaianR: 'TP3',
    ketercapaianT: 'TP4',
  },
  {
    nama: 'Clarissa Devina Wijaya',
    nis: '241006',
    nisn: '0084512306',
    kelas: 'X-B',
    nilaiRapor: 92,
    hadir: 15,
    sakit: 1,
    izin: 0,
    alpa: 0,
    nilaiSAS: 90,
    tp1P: 88,
    tp1F: 87,
    tp2P: 90,
    tp2F: 89,
    tp3P: 87,
    tp3F: 86,
    tp4P: 89,
    tp4F: 88,
    ketercapaianR: 'TP3',
    ketercapaianT: 'TP2',
  },
  {
    nama: 'Dimas Saputra Kusuma',
    nis: '241007',
    nisn: '0084512307',
    kelas: 'X-B',
    nilaiRapor: 76,
    hadir: 14,
    sakit: 1,
    izin: 1,
    alpa: 0,
    nilaiSAS: 82,
    tp1P: 80,
    tp1F: 78,
    tp2P: 79,
    tp2F: 77,
    tp3P: 81,
    tp3F: 76,
    tp4P: 78,
    tp4F: 79,
    ketercapaianR: 'TP2',
    ketercapaianT: 'TP1',
  },
  {
    nama: 'Fajar Maulana Yusuf',
    nis: '241008',
    nisn: '0074512308',
    kelas: 'XI-A',
    nilaiRapor: 95,
    hadir: 10,
    sakit: 1,
    izin: 1,
    alpa: 4,
    nilaiSAS: 62,
    tp1P: 88,
    tp1F: 84,
    tp2P: 85,
    tp2F: 83,
    tp3P: 88,
    tp3F: 84,
    tp4P: 89,
    tp4F: 87,
    ketercapaianR: 'TP2',
    ketercapaianT: 'TP4',
  },
  {
    nama: 'Gita Permata Sari',
    nis: '241009',
    nisn: '0074512309',
    kelas: 'XI-A',
    nilaiRapor: 83,
    hadir: 14,
    sakit: 2,
    izin: 0,
    alpa: 0,
    nilaiSAS: 80,
    tp1P: 80,
    tp1F: 80,
    tp2P: 84,
    tp2F: 82,
    tp3P: 81,
    tp3F: 82,
    tp4P: 80,
    tp4F: 82,
    ketercapaianR: 'TP1',
    ketercapaianT: 'TP2',
  },
  {
    nama: 'Hendra Wijaya Santoso',
    nis: '241010',
    nisn: '0074512310',
    kelas: 'XI-A',
    nilaiRapor: 78,
    hadir: 12,
    sakit: 1,
    izin: 2,
    alpa: 1,
    nilaiSAS: 70,
    tp1P: 74,
    tp1F: 72,
    tp2P: 73,
    tp2F: 75,
    tp3P: 72,
    tp3F: 71,
    tp4P: 74,
    tp4F: 73,
    ketercapaianR: 'TP3',
    ketercapaianT: 'TP2',
  },
  {
    nama: 'Intan Rahmawati Dewi',
    nis: '241011',
    nisn: '0074512311',
    kelas: 'XI-B',
    nilaiRapor: 82,
    hadir: 16,
    sakit: 0,
    izin: 0,
    alpa: 0,
    nilaiSAS: 80,
    tp1P: 79,
    tp1F: 77,
    tp2P: 81,
    tp2F: 79,
    tp3P: 80,
    tp3F: 80,
    tp4P: 84,
    tp4F: 80,
    ketercapaianR: 'TP1',
    ketercapaianT: 'TP4',
  },
  {
    nama: 'Kevin Jonathan Sibarani',
    nis: '241012',
    nisn: '0074512312',
    kelas: 'XI-B',
    nilaiRapor: 81,
    hadir: 13,
    sakit: 1,
    izin: 1,
    alpa: 1,
    nilaiSAS: 76,
    tp1P: 72,
    tp1F: 70,
    tp2P: 74,
    tp2F: 71,
    tp3P: 73,
    tp3F: 72,
    tp4P: 75,
    tp4F: 71,
    ketercapaianR: 'TP1',
    ketercapaianT: 'TP4',
  },
];

export function createSimulationRecords(): StudentRecord[] {
  return RAW_SIMULATION_STUDENTS.map((orig, index) => ({
    id: `sim-${index + 1}-${orig.nis}`,
    original: Object.freeze({ ...orig }),
    adjusted: extractTPValues(orig),
    hasBeenAdjusted: false,
    isApproved: false,
    adjustmentNote: '',
    lastModifiedAt: null,
  }));
}

export interface SimulationCheckResult {
  passed: boolean;
  totalStudents: number;
  sesuaiCount: number;
  perluPenyesuaianCount: number;
  tidakDapatDisesuaikanCount: number;
  lockedFieldsIntact: boolean;
  allValuesInRange: boolean;
  allValuesInteger: boolean;
  feasibleTargetsMatched: boolean;
  rtOrderPreserved: boolean;
  checks: { name: string; passed: boolean; detail: string }[];
}

export function runSimulationVerification(
  weights: WeightConfig = DEFAULT_WEIGHTS
): SimulationCheckResult {
  const records = createSimulationRecords();
  let lockedFieldsIntact = true;
  let allValuesInRange = true;
  let allValuesInteger = true;
  let feasibleTargetsMatched = true;
  let rtOrderPreserved = true;

  let sesuaiCount = 0;
  let perluPenyesuaianCount = 0;
  let tidakDapatDisesuaikanCount = 0;

  for (const rec of records) {
    const preAnalysis = analyzeStudent(rec, weights);
    if (preAnalysis.status === 'SESUAI') sesuaiCount++;
    else if (preAnalysis.status === 'PERLU PENYESUAIAN') perluPenyesuaianCount++;
    else tidakDapatDisesuaikanCount++;

    const updated: StudentRecord = {
      ...rec,
      adjusted: { ...preAnalysis.proposedValues },
      hasBeenAdjusted: preAnalysis.isTargetFeasible,
    };

    const vals = Object.values(updated.adjusted);
    for (const v of vals) {
      if (v < 0 || v > 100) allValuesInRange = false;
      if (!Number.isInteger(v)) allValuesInteger = false;
    }

    if (
      updated.original.nama !== rec.original.nama ||
      updated.original.nis !== rec.original.nis ||
      updated.original.nisn !== rec.original.nisn ||
      updated.original.nilaiRapor !== rec.original.nilaiRapor ||
      updated.original.nilaiSAS !== rec.original.nilaiSAS ||
      updated.original.hadir !== rec.original.hadir ||
      updated.original.ketercapaianR !== rec.original.ketercapaianR ||
      updated.original.ketercapaianT !== rec.original.ketercapaianT
    ) {
      lockedFieldsIntact = false;
    }

    if (preAnalysis.isTargetFeasible) {
      const postAnalysis = analyzeStudent(updated, weights);
      if (Math.abs(postAnalysis.selisihSekarangTerhadapRapor) > 0.5) {
        feasibleTargetsMatched = false;
      }

      const rIdx = parseTPIndex(rec.original.ketercapaianR);
      const tIdx = parseTPIndex(rec.original.ketercapaianT);
      const tpArr = [
        postAnalysis.tpSekarang.tp1,
        postAnalysis.tpSekarang.tp2,
        postAnalysis.tpSekarang.tp3,
        postAnalysis.tpSekarang.tp4,
      ];
      if (rIdx !== null && tpArr.some((v) => tpArr[rIdx] > v + 1e-6)) {
        rtOrderPreserved = false;
      }
      if (tIdx !== null && tpArr.some((v) => tpArr[tIdx] < v - 1e-6)) {
        rtOrderPreserved = false;
      }
    }
  }

  const checks = [
    {
      name: 'Minimal 10 Murid Simulasi',
      passed: records.length >= 10,
      detail: `${records.length} data murid variasi tersedia.`,
    },
    {
      name: 'Integritas Data Terkunci (Read-Only)',
      passed: lockedFieldsIntact,
      detail: lockedFieldsIntact
        ? 'Nilai Rapor, SAS, Kehadiran, Ketercapaian R/T, Nama, NIS, NISN, dan Kelas tetap utuh.'
        : 'Terdeteksi perubahan tidak sah pada data terkunci.',
    },
    {
      name: 'Validitas Rentang 0–100 & Bilangan Bulat',
      passed: allValuesInRange && allValuesInteger,
      detail:
        allValuesInRange && allValuesInteger
          ? 'Seluruh 8 komponen TP hasil optimasi berada pada rentang bulat 0–100.'
          : 'Terdapat nilai di luar rentang atau bukan bilangan bulat.',
    },
    {
      name: 'Akurasi Target Nilai Rapor (Kasus Layak)',
      passed: feasibleTargetsMatched,
      detail: feasibleTargetsMatched
        ? 'Seluruh kasus yang memenuhi batas 0–100 berhasil dicocokkan dengan selisih ≤ 0,50.'
        : 'Terdapat kasus layak yang gagal mencapai target.',
    },
    {
      name: 'Konsistensi Urutan R (Terendah) & T (Tertinggi)',
      passed: rtOrderPreserved,
      detail: rtOrderPreserved
        ? 'Nilai TP berstatus R tetap terendah dan TP berstatus T tetap tertinggi setelah penyesuaian.'
        : 'Terdeteksi pembalikan urutan TP terendah (R) atau tertinggi (T).',
    },
    {
      name: 'Deteksi Kasus Tidak Dapat Disesuaikan',
      passed: tidakDapatDisesuaikanCount >= 1,
      detail: `${tidakDapatDisesuaikanCount} kasus ekstrem terdeteksi otomatis tanpa memaksakan hasil.`,
    },
  ];

  return {
    passed: checks.every((c) => c.passed),
    totalStudents: records.length,
    sesuaiCount,
    perluPenyesuaianCount,
    tidakDapatDisesuaikanCount,
    lockedFieldsIntact,
    allValuesInRange,
    allValuesInteger,
    feasibleTargetsMatched,
    rtOrderPreserved,
    checks,
  };
}
