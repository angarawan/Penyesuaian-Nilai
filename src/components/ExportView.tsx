import { useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  ShieldCheck,
} from 'lucide-react';
import {
  ChangeHistoryEntry,
  MenuKey,
  StudentAnalysisResult,
  StudentRecord,
  WeightConfig,
} from '../types/grade';
import {
  runSimulationVerification,
  SimulationCheckResult,
} from '../data/simulationData';
import { exportToCSV, exportToExcel6Sheets } from '../utils/importExport';
import { exportPDFPerMurid, exportPDFRekap } from '../utils/pdfExport';

interface ExportViewProps {
  records: StudentRecord[];
  analysesMap: Record<string, StudentAnalysisResult>;
  history: ChangeHistoryEntry[];
  weights: WeightConfig;
  onApproveAll: () => void;
  onLogExport: (format: string, scope: string) => void;
  onNavigate: (menu: MenuKey) => void;
}

export function ExportView({
  records,
  analysesMap,
  history,
  weights,
  onApproveAll,
  onLogExport,
  onNavigate,
}: ExportViewProps) {
  const [selectedClass, setSelectedClass] = useState('SEMUA');
  const [selectedStudentId, setSelectedStudentId] = useState(records[0]?.id ?? '');
  const [simResult, setSimResult] = useState<SimulationCheckResult | null>(null);

  const classes = useMemo(
    () => Array.from(new Set(records.map((r) => r.original.kelas))).sort(),
    [records]
  );

  const pendingApprovals = records.filter((r) => r.hasBeenAdjusted && !r.isApproved);
  const canExportAdjusted = pendingApprovals.length === 0;

  const ensureApprovedBeforeExport = (): boolean => {
    if (!canExportAdjusted) {
      Swal.fire({
        icon: 'warning',
        title: 'Menunggu Persetujuan Guru',
        text: `Masih ada ${pendingApprovals.length} murid dengan penyesuaian yang belum disetujui. Setujui hasil penyesuaian terlebih dahulu sebelum mengekspor.`,
        confirmButtonColor: '#0F2342',
      });
      return false;
    }
    return true;
  };

  const handleExcelExport = () => {
    if (records.length === 0) return;
    if (!ensureApprovedBeforeExport()) return;
    exportToExcel6Sheets(records, analysesMap, history, weights, selectedClass);
    onLogExport('Excel (.xlsx 6-Sheet)', selectedClass);
  };

  const handleCSVExport = () => {
    if (records.length === 0) return;
    if (!ensureApprovedBeforeExport()) return;
    exportToCSV(records, analysesMap, selectedClass);
    onLogExport('CSV', selectedClass);
  };

  const handlePDFRekap = (mode: 'semua' | 'kelas') => {
    if (records.length === 0) return;
    if (!ensureApprovedBeforeExport()) return;
    const targetClass = mode === 'semua' ? 'SEMUA' : selectedClass;
    exportPDFRekap(records, analysesMap, weights, targetClass);
    onLogExport(mode === 'semua' ? 'PDF Rekap Semua' : `PDF Kelas ${targetClass}`, targetClass);
  };

  const handlePDFMurid = () => {
    if (records.length === 0) return;
    if (!ensureApprovedBeforeExport()) return;
    const targetId = selectedStudentId || records[0]?.id;
    const rec = records.find((r) => r.id === targetId);
    if (!rec) return;
    exportPDFPerMurid(rec, analysesMap[rec.id], weights);
    onLogExport('PDF Per Murid', rec.original.nama);
  };

  const handleRunSimulationTest = () => {
    const res = runSimulationVerification(weights);
    setSimResult(res);
  };

  return (
    <div className="space-y-6">
      {/* Persetujuan Guru Gate */}
      {records.length > 0 && !canExportAdjusted && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900">
              <div className="font-bold">
                Ekspor Terkunci Sementara: {pendingApprovals.length} Penyesuaian Belum Disetujui
              </div>
              <p className="mt-0.5">
                Sesuai aturan perlindungan data, seluruh hasil penyesuaian harus menunggu persetujuan guru sebelum diekspor.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onNavigate('perbandingan')}
              className="px-3 py-2 text-xs font-semibold text-amber-900 bg-white border border-amber-300 rounded-lg hover:bg-amber-100 whitespace-nowrap"
            >
              Tinjau Perubahan
            </button>
            <button
              onClick={onApproveAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              Setujui Semua Sekarang
            </button>
          </div>
        </div>
      )}

      {records.length > 0 && canExportAdjusted && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs text-emerald-900 font-medium">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
          Seluruh data siap diekspor. Tidak ada penyesuaian tertunda yang belum disetujui.
        </div>
      )}

      {/* Export Options Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Excel & CSV */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Ekspor Spreadsheet Excel (.xlsx) & CSV
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              File Excel berisi 6 sheet lengkap: <span className="font-mono">DATA ASLI</span>,{' '}
              <span className="font-mono">ANALISIS NILAI</span>,{' '}
              <span className="font-mono">HASIL PENYESUAIAN</span>,{' '}
              <span className="font-mono">PERBANDINGAN</span>,{' '}
              <span className="font-mono">REKAP KELAS</span>, dan{' '}
              <span className="font-mono">RIWAYAT PERUBAHAN</span>.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Filter Kelas Ekspor
            </label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              disabled={records.length === 0}
              className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-900"
            >
              <option value="SEMUA">Semua Kelas ({records.length} murid)</option>
              {classes.map((c) => (
                <option key={c} value={c}>
                  Kelas {c}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              onClick={handleExcelExport}
              disabled={records.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0F2342] rounded-lg hover:bg-[#193663] disabled:opacity-40 transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Unduh Excel 6-Sheet (.xlsx)
            </button>
            <button
              onClick={handleCSVExport}
              disabled={records.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Unduh CSV (.csv)
            </button>
          </div>
        </div>

        {/* PDF Reports */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Ekspor Laporan PDF Resmi
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              Unduh rekap keseluruhan, laporan per kelas, atau rincian individual per murid dalam format PDF siap cetak.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => handlePDFRekap('semua')}
              disabled={records.length === 0}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-40 whitespace-nowrap"
            >
              <FileText className="w-4 h-4" />
              PDF Rekap Semua Kelas
            </button>
            <button
              onClick={() => handlePDFRekap('kelas')}
              disabled={records.length === 0}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#0F2342] bg-slate-100 hover:bg-slate-200 rounded-lg disabled:opacity-40 whitespace-nowrap"
            >
              <FileText className="w-4 h-4" />
              PDF Kelas ({selectedClass})
            </button>
          </div>

          <div className="border-t border-slate-200 pt-3 space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Laporan Individu Per Murid (PDF)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <select
                value={selectedStudentId || records[0]?.id || ''}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                disabled={records.length === 0}
                className="flex-1 text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-900"
              >
                {records.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.original.nama} ({r.original.kelas})
                  </option>
                ))}
              </select>
              <button
                onClick={handlePDFMurid}
                disabled={records.length === 0}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0F2342] rounded-lg hover:bg-[#193663] disabled:opacity-40 whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                Unduh PDF Murid
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modul I: Pengujian & Simulasi Matematis */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-[#0F2342]" />
              Simulasi & Verifikasi Integritas Rumus (12 Murid)
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Menguji keakuratan optimasi kuadrat terkecil, integritas data terkunci, rentang 0–100, dan deteksi kasus ekstrem.
            </p>
          </div>
          <button
            onClick={handleRunSimulationTest}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0F2342] rounded-lg hover:bg-[#193663] whitespace-nowrap self-start sm:self-auto"
          >
            <FlaskConical className="w-3.5 h-3.5" />
            Jalankan Uji Verifikasi
          </button>
        </div>

        {simResult && (
          <div className="border-t border-slate-200 pt-4 space-y-3">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span
                className={`font-bold flex items-center gap-1.5 ${
                  simResult.passed ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {simResult.passed ? 'SELURUH PENGUJIAN LOLOS' : 'TERDAPAT KEGAGALAN UJI'}
              </span>
              <span className="text-slate-600 font-mono tabular-nums">
                Total: {simResult.totalStudents} · Sesuai: {simResult.sesuaiCount} · Perlu Penyesuaian:{' '}
                {simResult.perluPenyesuaianCount} · Tidak Layak: {simResult.tidakDapatDisesuaikanCount}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {simResult.checks.map((c) => (
                <div
                  key={c.name}
                  className={`p-3 rounded-lg border text-xs ${
                    c.passed
                      ? 'bg-emerald-50/50 border-emerald-200 text-emerald-900'
                      : 'bg-red-50 border-red-200 text-red-900'
                  }`}
                >
                  <div className="font-bold">{c.name}</div>
                  <div className="text-[11px] mt-0.5 opacity-90">{c.detail}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
