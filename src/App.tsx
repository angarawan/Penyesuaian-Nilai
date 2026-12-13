import { useEffect, useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import {
  Calculator,
  Download,
  FileSpreadsheet,
  GitCompareArrows,
  History,
  LayoutDashboard,
  Menu,
  PlayCircle,
  Settings2,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import {
  ChangeHistoryEntry,
  HistoryActionType,
  MenuKey,
  StudentAnalysisResult,
  StudentRecord,
  WeightConfig,
} from './types/grade';
import {
  analyzeStudent,
  DEFAULT_WEIGHTS,
  extractTPValues,
  validateWeights,
} from './utils/calculations';
import { createSimulationRecords } from './data/simulationData';
import { exportPDFPerMurid } from './utils/pdfExport';
import { DashboardView } from './components/DashboardView';
import { ImportView } from './components/ImportView';
import { StudentDataView } from './components/StudentDataView';
import { AnalysisView } from './components/AnalysisView';
import { AdjustmentView } from './components/AdjustmentView';
import { ComparisonView } from './components/ComparisonView';
import { HistoryView } from './components/HistoryView';
import { WeightsSettingsView } from './components/WeightsSettingsView';
import { ExportView } from './components/ExportView';
import { StudentDetailModal } from './components/StudentDetailModal';

const STORAGE_KEYS = {
  RECORDS: 'simape_pjok_records_v3',
  WEIGHTS: 'simape_pjok_weights_v1',
  HISTORY: 'simape_pjok_history_v1',
};

const MENU_ITEMS: { key: MenuKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'impor', label: 'Impor Data', icon: FileSpreadsheet },
  { key: 'murid', label: 'Data Murid', icon: Users },
  { key: 'analisis', label: 'Analisis Nilai', icon: Calculator },
  { key: 'penyesuaian', label: 'Penyesuaian Nilai TP', icon: SlidersHorizontal },
  { key: 'perbandingan', label: 'Perbandingan Nilai', icon: GitCompareArrows },
  { key: 'riwayat', label: 'Riwayat Perubahan', icon: History },
  { key: 'pengaturan', label: 'Pengaturan Bobot', icon: Settings2 },
  { key: 'ekspor', label: 'Ekspor Laporan', icon: Download },
];

const MENU_TITLES: Record<MenuKey, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard Analisis Nilai',
    subtitle: 'Ringkasan kesesuaian nilai rapor, kehadiran berbobot, dan grafik kelas',
  },
  impor: {
    title: 'Impor Data Excel & CSV',
    subtitle: 'Unggah file nilai sekolah dengan pemetaan kolom fleksibel',
  },
  murid: {
    title: 'Rekap Data Murid',
    subtitle: 'Tabel lengkap seluruh komponen penilaian dengan penguncian data asli',
  },
  analisis: {
    title: 'Analisis Nilai & Pengaruh Kehadiran',
    subtitle: 'Perhitungan TP Target (reverse calculation) dan dampak kehadiran pada TP',
  },
  penyesuaian: {
    title: 'Penyesuaian Nilai TP1–TP4',
    subtitle: 'Optimasi kuadrat terkecil 8 komponen TP dan persetujuan guru',
  },
  perbandingan: {
    title: 'Perbandingan Sebelum & Sesudah',
    subtitle: 'Tinjauan selisih 8 komponen TP dengan indikator Hijau, Biru, dan Merah',
  },
  riwayat: {
    title: 'Riwayat Perubahan Nilai',
    subtitle: 'Log waktu dan jejak audit setiap penyesuaian, persetujuan, dan ekspor',
  },
  pengaturan: {
    title: 'Pengaturan Bobot & Rumus',
    subtitle: 'Konfigurasi bobot TP, SAS, kehadiran, praktik, dan formatif (total 100%)',
  },
  ekspor: {
    title: 'Ekspor Laporan & Simulasi Uji',
    subtitle: 'Unduh Excel 6-sheet, CSV, PDF per kelas/murid, dan uji verifikasi matematis',
  },
};

function loadInitialRecords(): StudentRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.RECORDS);
    if (raw) {
      const parsed = JSON.parse(raw) as StudentRecord[];
      if (Array.isArray(parsed)) {
        return parsed.map((r) => ({
          ...r,
          original: Object.freeze({ ...r.original }),
        }));
      }
    }
  } catch {
    // Fallback to simulation data
  }
  return createSimulationRecords();
}

function loadInitialWeights(): WeightConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.WEIGHTS);
    if (raw) {
      const parsed = JSON.parse(raw) as WeightConfig;
      if (validateWeights(parsed).valid) return parsed;
    }
  } catch {
    // Fallback
  }
  return DEFAULT_WEIGHTS;
}

function loadInitialHistory(): ChangeHistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HISTORY);
    if (raw) {
      const parsed = JSON.parse(raw) as ChangeHistoryEntry[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback
  }
  return [
    {
      id: `hist-init-${Date.now()}`,
      timestamp: new Date().toISOString(),
      actionType: 'SIMULASI_DATA',
      studentName: '12 Murid Simulasi',
      kelas: 'X-A, X-B, XI-A, XI-B',
      summary: 'Data simulasi awal dimuat otomatis',
      details: 'Siap untuk analisis, penyesuaian balik, dan pengujian ekspor/impor.',
    },
  ];
}

export default function App() {
  const [activeMenu, setActiveMenu] = useState<MenuKey>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [records, setRecords] = useState<StudentRecord[]>(loadInitialRecords);
  const [weights, setWeights] = useState<WeightConfig>(loadInitialWeights);
  const [history, setHistory] = useState<ChangeHistoryEntry[]>(loadInitialHistory);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(records));
    } catch {
      // Ignore storage quota errors
    }
  }, [records]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.WEIGHTS, JSON.stringify(weights));
    } catch {
      // Ignore
    }
  }, [weights]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
    } catch {
      // Ignore
    }
  }, [history]);

  const analysesMap = useMemo(() => {
    const map: Record<string, StudentAnalysisResult> = {};
    for (const r of records) {
      map[r.id] = analyzeStudent(r, weights);
    }
    return map;
  }, [records, weights]);

  const appendHistory = (
    actionType: HistoryActionType,
    studentName: string,
    kelas: string,
    summary: string,
    details: string
  ) => {
    const entry: ChangeHistoryEntry = {
      id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      actionType,
      studentName,
      kelas,
      summary,
      details,
    };
    setHistory((prev) => [entry, ...prev]);
  };

  const handleImportSuccess = (
    imported: StudentRecord[],
    sourceName: string,
    warnings: string[]
  ) => {
    setRecords(imported);
    appendHistory(
      'IMPOR_DATA',
      `${imported.length} Murid`,
      Array.from(new Set(imported.map((r) => r.original.kelas))).join(', '),
      `Impor data dari ${sourceName}`,
      warnings.length > 0
        ? `Berhasil mengimpor ${imported.length} murid dengan ${warnings.length} catatan.`
        : `Seluruh ${imported.length} data murid berhasil dibaca dan dikunci.`
    );
    setActiveMenu('murid');
    Swal.fire({
      icon: 'success',
      title: 'Impor Data Berhasil',
      text: `${imported.length} data murid berhasil dimuat. Data asli dikunci (Read-Only).`,
      confirmButtonColor: '#0F2342',
    });
  };

  const handleLoadSimulation = () => {
    const sim = createSimulationRecords();
    setRecords(sim);
    appendHistory(
      'SIMULASI_DATA',
      `${sim.length} Murid Simulasi`,
      'X-A, X-B, XI-A, XI-B',
      'Memuat dataset simulasi 12 murid PJOK',
      'Mencakup variasi nilai rapor, SAS, kehadiran rendah, dan 1 kasus batas tidak dapat disesuaikan.'
    );
    Swal.fire({
      icon: 'success',
      title: 'Data Simulasi Dimuat',
      text: '12 data murid simulasi siap dianalisis dan diuji.',
      confirmButtonColor: '#0F2342',
    });
  };

  const handleConfirmFormula = () => {
    setWeights((prev) => ({ ...prev, formulaConfirmed: true }));
    Swal.fire({
      icon: 'success',
      title: 'Rumus Dikonfirmasi',
      text: 'Rumus bobot aktif telah dikonfirmasi guru.',
      confirmButtonColor: '#0F2342',
    });
  };

  const handleRunBatchOptimization = async () => {
    const wCheck = validateWeights(weights);
    if (!wCheck.valid) {
      Swal.fire({
        icon: 'error',
        title: 'Bobot Belum Valid',
        text: wCheck.errors.join(' '),
        confirmButtonColor: '#0F2342',
      });
      return;
    }

    const confirm = await Swal.fire({
      icon: 'question',
      title: 'Konfirmasi Jalankan Penyesuaian?',
      html: `
        <div style="text-align:left;font-size:13px;line-height:1.6;">
          <p><strong>Rumus Aktif:</strong><br/>
          Nilai Akhir = (Rata TP × ${weights.tpWeight}%) + (SAS × ${weights.sasWeight}%) + (Kehadiran × ${weights.kehadiranWeight}%)</p>
          <p style="margin-top:8px;">Sistem akan mengoptimalkan <strong>8 komponen TP</strong> (bilangan bulat 0–100) dengan perubahan kuadrat terkecil. Data terkunci (Rapor, SAS, Kehadiran, R/T, Identitas) <strong>tidak akan diubah</strong>.</p>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'Jalankan Optimasi',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#0F2342',
    });

    if (!confirm.isConfirmed) return;

    let adjustedCount = 0;
    let skippedInfeasible = 0;
    const now = new Date().toISOString();

    setRecords((prev) =>
      prev.map((r) => {
        const analysis = analysesMap[r.id];
        if (!analysis.isTargetFeasible) {
          skippedInfeasible++;
          return r;
        }
        if (analysis.status === 'SESUAI' && !r.hasBeenAdjusted) {
          return r;
        }
        adjustedCount++;
        return {
          ...r,
          adjusted: { ...analysis.proposedValues },
          hasBeenAdjusted: true,
          isApproved: false,
          adjustmentNote: analysis.mathematicalReason,
          lastModifiedAt: now,
        };
      })
    );

    setWeights((prev) => ({ ...prev, formulaConfirmed: true }));

    appendHistory(
      'PENYESUAIAN_OTOMATIS',
      `${adjustedCount} Murid`,
      'Semua Kelas',
      `Optimasi kuadrat terkecil dijalankan pada ${adjustedCount} murid`,
      `${skippedInfeasible} murid dilewati karena target berada di luar batas wajar 0–100.`
    );

    Swal.fire({
      icon: skippedInfeasible > 0 ? 'warning' : 'success',
      title: 'Penyesuaian Selesai Dihitung',
      text: `${adjustedCount} murid disesuaikan dan menunggu persetujuan guru.${
        skippedInfeasible > 0
          ? ` ${skippedInfeasible} murid tidak dapat disesuaikan karena melampaui rentang 0–100.`
          : ''
      }`,
      confirmButtonColor: '#0F2342',
    });
  };

  const handleApplySingle = (id: string) => {
    const target = records.find((r) => r.id === id);
    const analysis = analysesMap[id];
    if (!target || !analysis || !analysis.isTargetFeasible) return;

    const now = new Date().toISOString();
    setRecords((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              adjusted: { ...analysis.proposedValues },
              hasBeenAdjusted: true,
              isApproved: false,
              adjustmentNote: analysis.mathematicalReason,
              lastModifiedAt: now,
            }
          : r
      )
    );

    appendHistory(
      'PENYESUAIAN_OTOMATIS',
      target.original.nama,
      target.original.kelas,
      'Penyesuaian individual diterapkan',
      analysis.mathematicalReason
    );
  };

  const handleApproveSingle = (id: string) => {
    const target = records.find((r) => r.id === id);
    if (!target) return;
    setRecords((prev) =>
      prev.map((r) => (r.id === id ? { ...r, isApproved: true } : r))
    );
    appendHistory(
      'SETUJUI_PENYESUAIAN',
      target.original.nama,
      target.original.kelas,
      'Guru menyetujui hasil penyesuaian',
      `Nilai akhir menjadi ${analysesMap[id].nilaiAkhirSekarang.toFixed(2)} (Rapor ${target.original.nilaiRapor}).`
    );
    Swal.fire({
      icon: 'success',
      title: 'Disetujui',
      text: `Penyesuaian nilai untuk ${target.original.nama} telah disetujui.`,
      timer: 1500,
      showConfirmButton: false,
    });
  };

  const handleApproveAll = () => {
    const count = records.filter((r) => r.hasBeenAdjusted && !r.isApproved).length;
    if (count === 0) return;
    setRecords((prev) =>
      prev.map((r) => (r.hasBeenAdjusted ? { ...r, isApproved: true } : r))
    );
    appendHistory(
      'SETUJUI_PENYESUAIAN',
      `${count} Murid`,
      'Semua Kelas',
      `Persetujuan massal untuk ${count} murid`,
      'Seluruh hasil penyesuaian telah disetujui guru dan siap diekspor.'
    );
    Swal.fire({
      icon: 'success',
      title: 'Semua Penyesuaian Disetujui',
      text: `${count} penyesuaian nilai murid disetujui. Laporan siap diekspor.`,
      confirmButtonColor: '#15803D',
    });
  };

  const handleCancelSingle = (id: string) => {
    const target = records.find((r) => r.id === id);
    if (!target) return;
    setRecords((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              adjusted: extractTPValues(r.original),
              hasBeenAdjusted: false,
              isApproved: false,
              adjustmentNote: '',
              lastModifiedAt: new Date().toISOString(),
            }
          : r
      )
    );
    appendHistory(
      'BATALKAN_PENYESUAIAN',
      target.original.nama,
      target.original.kelas,
      'Penyesuaian dibatalkan, kembali ke nilai asli',
      'Delapan komponen TP dikembalikan ke nilai asli sebelum penyesuaian.'
    );
  };

  const handleCancelAll = async () => {
    const confirm = await Swal.fire({
      icon: 'warning',
      title: 'Batalkan Semua Penyesuaian?',
      text: 'Seluruh perubahan nilai TP akan dibatalkan dan dikembalikan ke nilai asli.',
      showCancelButton: true,
      confirmButtonText: 'Ya, Batalkan',
      cancelButtonText: 'Kembali',
      confirmButtonColor: '#DC2626',
    });
    if (!confirm.isConfirmed) return;

    setRecords((prev) =>
      prev.map((r) => ({
        ...r,
        adjusted: extractTPValues(r.original),
        hasBeenAdjusted: false,
        isApproved: false,
        adjustmentNote: '',
        lastModifiedAt: new Date().toISOString(),
      }))
    );
    appendHistory(
      'BATALKAN_PENYESUAIAN',
      'Semua Murid',
      'Semua Kelas',
      'Seluruh penyesuaian dibatalkan oleh guru',
      'Delapan komponen TP dikembalikan ke data asli.'
    );
  };

  const handleResetSingle = (id: string) => {
    const target = records.find((r) => r.id === id);
    if (!target) return;
    setRecords((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              adjusted: extractTPValues(r.original),
              hasBeenAdjusted: false,
              isApproved: false,
              adjustmentNote: '',
              lastModifiedAt: new Date().toISOString(),
            }
          : r
      )
    );
    appendHistory(
      'RESET_NILAI_ASLI',
      target.original.nama,
      target.original.kelas,
      'Reset ke nilai asli',
      'Seluruh komponen TP dikembalikan ke nilai awal impor.'
    );
  };

  const handleResetAll = async () => {
    const confirm = await Swal.fire({
      icon: 'warning',
      title: 'Reset Semua Nilai ke Data Asli?',
      text: 'Semua penyesuaian dan status persetujuan akan dihapus, mengembalikan seluruh komponen TP ke nilai asli.',
      showCancelButton: true,
      confirmButtonText: 'Reset ke Nilai Asli',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#0F2342',
    });
    if (!confirm.isConfirmed) return;

    setRecords((prev) =>
      prev.map((r) => ({
        ...r,
        adjusted: extractTPValues(r.original),
        hasBeenAdjusted: false,
        isApproved: false,
        adjustmentNote: '',
        lastModifiedAt: null,
      }))
    );
    appendHistory(
      'RESET_NILAI_ASLI',
      'Semua Murid',
      'Semua Kelas',
      'Reset menyeluruh ke nilai asli',
      'Seluruh data kembali ke kondisi awal sebelum penyesuaian.'
    );
    Swal.fire({
      icon: 'success',
      title: 'Nilai Dikembalikan ke Asli',
      timer: 1400,
      showConfirmButton: false,
    });
  };

  const handleSaveWeights = (next: WeightConfig) => {
    setWeights(next);
    appendHistory(
      'UBAH_BOBOT',
      'Pengaturan Sistem',
      '-',
      `Bobot diperbarui: TP ${next.tpWeight}%, SAS ${next.sasWeight}%, Kehadiran ${next.kehadiranWeight}%`,
      `Praktik ${next.praktikWeight}% / Formatif ${next.formatifWeight}% · TP1:${next.tp1Weight}% TP2:${next.tp2Weight}% TP3:${next.tp3Weight}% TP4:${next.tp4Weight}%`
    );
    Swal.fire({
      icon: 'success',
      title: 'Pengaturan Bobot Disimpan',
      text: 'Seluruh analisis dan target nilai telah diperbarui otomatis.',
      confirmButtonColor: '#15803D',
    });
  };

  const handleLogExport = (format: string, scope: string) => {
    appendHistory(
      'EKSPOR_LAPORAN',
      scope === 'SEMUA' ? 'Semua Murid' : scope,
      scope,
      `Ekspor laporan ${format}`,
      `Cakupan: ${scope}`
    );
    Swal.fire({
      icon: 'success',
      title: 'Laporan Berhasil Diunduh',
      text: `File ${format} telah dibuat.`,
      timer: 1600,
      showConfirmButton: false,
    });
  };

  const selectedRecord = selectedStudentId
    ? records.find((r) => r.id === selectedStudentId) ?? null
    : null;

  const pageMeta = MENU_TITLES[activeMenu];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#0F2342] text-white border-r border-slate-800">
        <div className="px-5 py-5 border-b border-white/10">
          <div className="text-base font-extrabold tracking-tight text-white">
            SIMAPE PJOK
          </div>
          <div className="text-[11px] text-slate-300 mt-0.5 leading-snug">
            Rekap & Penyesuaian Nilai Rapor
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Menu Utama">
          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeMenu === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setActiveMenu(item.key)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 text-[11px] text-slate-300 space-y-1">
          <div className="font-semibold text-white">Integritas Penilaian</div>
          <div>Data asli terkunci · Optimasi kuadrat terkecil 0–100</div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#0F2342] text-white flex flex-col h-full z-10">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <div>
                <div className="text-base font-extrabold">SIMAPE PJOK</div>
                <div className="text-[11px] text-slate-300">Rekap & Penyesuaian Nilai</div>
              </div>
              <button
                onClick={() => setMobileNavOpen(false)}
                className="p-2 rounded-lg text-slate-300 hover:bg-white/10"
                aria-label="Tutup menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {MENU_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeMenu === item.key;
                return (
                  <button
                    key={item.key}
                    onClick={() => {
                      setActiveMenu(item.key);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Context Header */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-700 hover:bg-slate-100"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {pageMeta.title}
              </h1>
              <p className="text-xs text-slate-500 truncate hidden sm:block">
                {pageMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleLoadSimulation}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <PlayCircle className="w-3.5 h-3.5 text-emerald-700" />
              Muat Simulasi
            </button>
            <button
              onClick={() => setActiveMenu('ekspor')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F2342] rounded-lg hover:bg-[#193663] transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Ekspor
            </button>
          </div>
        </header>

        {/* Workspace Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {activeMenu === 'dashboard' && (
            <DashboardView
              records={records}
              analysesMap={analysesMap}
              weights={weights}
              onNavigate={setActiveMenu}
              onLoadSimulation={handleLoadSimulation}
            />
          )}
          {activeMenu === 'impor' && (
            <ImportView
              onImportSuccess={handleImportSuccess}
              onLoadSimulation={handleLoadSimulation}
            />
          )}
          {activeMenu === 'murid' && (
            <StudentDataView
              records={records}
              analysesMap={analysesMap}
              onSelectStudent={(id) => setSelectedStudentId(id)}
            />
          )}
          {activeMenu === 'analisis' && (
            <AnalysisView
              records={records}
              analysesMap={analysesMap}
              weights={weights}
              onSelectStudent={(id) => setSelectedStudentId(id)}
            />
          )}
          {activeMenu === 'penyesuaian' && (
            <AdjustmentView
              records={records}
              analysesMap={analysesMap}
              weights={weights}
              onConfirmFormula={handleConfirmFormula}
              onRunBatchOptimization={handleRunBatchOptimization}
              onApproveAll={handleApproveAll}
              onCancelAll={handleCancelAll}
              onResetAll={handleResetAll}
              onApplySingle={handleApplySingle}
              onApproveSingle={handleApproveSingle}
              onCancelSingle={handleCancelSingle}
              onResetSingle={handleResetSingle}
              onSelectStudent={(id) => setSelectedStudentId(id)}
              onNavigate={setActiveMenu}
            />
          )}
          {activeMenu === 'perbandingan' && (
            <ComparisonView
              records={records}
              analysesMap={analysesMap}
              onApproveSingle={handleApproveSingle}
              onCancelSingle={handleCancelSingle}
            />
          )}
          {activeMenu === 'riwayat' && (
            <HistoryView
              history={history}
              onClearHistory={() => setHistory([])}
            />
          )}
          {activeMenu === 'pengaturan' && (
            <WeightsSettingsView
              weights={weights}
              onSaveWeights={handleSaveWeights}
            />
          )}
          {activeMenu === 'ekspor' && (
            <ExportView
              records={records}
              analysesMap={analysesMap}
              history={history}
              weights={weights}
              onApproveAll={handleApproveAll}
              onLogExport={handleLogExport}
              onNavigate={setActiveMenu}
            />
          )}
        </main>
      </div>

      {/* Modal Detail Murid */}
      {selectedRecord && (
        <StudentDetailModal
          record={selectedRecord}
          analysis={analysesMap[selectedRecord.id]}
          weights={weights}
          onClose={() => setSelectedStudentId(null)}
          onApplySingle={handleApplySingle}
          onApproveSingle={handleApproveSingle}
          onCancelSingle={handleCancelSingle}
          onResetSingle={handleResetSingle}
          onExportPDF={(rec, anal) => {
            exportPDFPerMurid(rec, anal, weights);
            handleLogExport('PDF Per Murid', rec.original.nama);
          }}
        />
      )}
    </div>
  );
}
