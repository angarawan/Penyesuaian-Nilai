import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Eye,
  RotateCcw,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react';
import {
  MenuKey,
  StudentAnalysisResult,
  StudentRecord,
  WeightConfig,
} from '../types/grade';
import { AnalysisStatusBadge } from './StatusIndicator';

interface AdjustmentViewProps {
  records: StudentRecord[];
  analysesMap: Record<string, StudentAnalysisResult>;
  weights: WeightConfig;
  onConfirmFormula: () => void;
  onRunBatchOptimization: () => void;
  onApproveAll: () => void;
  onCancelAll: () => void;
  onResetAll: () => void;
  onApplySingle: (id: string) => void;
  onApproveSingle: (id: string) => void;
  onCancelSingle: (id: string) => void;
  onResetSingle: (id: string) => void;
  onSelectStudent: (id: string) => void;
  onNavigate: (menu: MenuKey) => void;
}

export function AdjustmentView({
  records,
  analysesMap,
  weights,
  onConfirmFormula,
  onRunBatchOptimization,
  onApproveAll,
  onCancelAll,
  onResetAll,
  onApplySingle,
  onApproveSingle,
  onCancelSingle,
  onResetSingle,
  onSelectStudent,
  onNavigate,
}: AdjustmentViewProps) {
  if (records.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
        Belum ada data murid untuk disesuaikan.
      </div>
    );
  }

  const infeasibleStudents = records.filter(
    (r) => analysesMap[r.id].status === 'TIDAK DAPAT DISESUAIKAN'
  );
  const adjustedNotApproved = records.filter((r) => r.hasBeenAdjusted && !r.isApproved).length;
  const anyAdjusted = records.some((r) => r.hasBeenAdjusted);

  return (
    <div className="space-y-5">
      {/* Konfirmasi Rumus Sebelum Penyesuaian */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900">
              Konfirmasi Rumus Penyesuaian Kuadrat Terkecil
            </h2>
            {weights.formulaConfirmed ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Rumus Dikonfirmasi
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                <AlertTriangle className="w-3.5 h-3.5" />
                Perlu Konfirmasi Guru
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600 font-mono tabular-nums">
            Nilai Akhir = (Rata TP × {weights.tpWeight}%) + (SAS × {weights.sasWeight}%) + (Kehadiran × {weights.kehadiranWeight}%)
            {' · '}
            Praktik {weights.praktikWeight}% / Formatif {weights.formatifWeight}%
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!weights.formulaConfirmed && (
            <button
              onClick={onConfirmFormula}
              className="px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors whitespace-nowrap"
            >
              Konfirmasi Rumus Ini
            </button>
          )}
          <button
            onClick={() => onNavigate('pengaturan')}
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            Ubah Bobot
          </button>
          <button
            onClick={onRunBatchOptimization}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0F2342] rounded-lg hover:bg-[#193663] transition-colors whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Jalankan Penyesuaian Otomatis
          </button>
        </div>
      </div>

      {/* Peringatan Kasus Tidak Dapat Disesuaikan */}
      {infeasibleStudents.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-red-800">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Peringatan Integritas: {infeasibleStudents.length} Murid Tidak Dapat Disesuaikan Secara Wajar
          </div>
          <ul className="text-xs text-red-700 space-y-1 list-disc list-inside">
            {infeasibleStudents.map((r) => (
              <li key={r.id}>
                <strong>{r.original.nama}</strong> ({r.original.kelas}):{' '}
                {analysesMap[r.id].mathematicalReason}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Batch Approval & Reset Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-5 py-3.5">
        <div className="text-xs text-slate-700 font-medium">
          {adjustedNotApproved > 0
            ? `${adjustedNotApproved} murid telah disesuaikan dan menunggu persetujuan guru.`
            : anyAdjusted
            ? 'Semua penyesuaian saat ini telah disetujui dan siap diekspor.'
            : 'Klik "Jalankan Penyesuaian Otomatis" atau sesuaikan per murid di bawah ini.'}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onApproveAll}
            disabled={adjustedNotApproved === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            <Check className="w-3.5 h-3.5" />
            Setujui Semua
          </button>
          <button
            onClick={onCancelAll}
            disabled={!anyAdjusted}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            <XCircle className="w-3.5 h-3.5" />
            Batalkan Penyesuaian
          </button>
          <button
            onClick={onResetAll}
            disabled={!anyAdjusted}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Kembalikan Nilai Asli
          </button>
        </div>
      </div>

      {/* Daftar Murid & Hasil Penyesuaian */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#0F2342] text-white">
              <tr>
                <th className="py-3 px-3 text-left font-semibold">Nama Murid</th>
                <th className="py-3 px-2.5 text-right font-semibold">Rapor</th>
                <th className="py-3 px-2.5 text-right font-semibold">Awal</th>
                <th className="py-3 px-2.5 text-right font-semibold">Proyeksi / Akhir</th>
                <th className="py-3 px-2.5 text-right font-semibold">TP Target</th>
                <th className="py-3 px-2.5 text-right font-semibold">Total |Δ|</th>
                <th className="py-3 px-3 text-left font-semibold">Status & Alasan Matematis</th>
                <th className="py-3 px-3 text-left font-semibold">Persetujuan</th>
                <th className="py-3 px-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.map((r) => {
                const a = analysesMap[r.id];
                return (
                  <tr key={r.id} className="hover:bg-slate-50 align-top">
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="font-semibold text-slate-900">{r.original.nama}</div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {r.original.kelas} · SAS {r.original.nilaiSAS} · Hadir {a.attendance.persentaseKehadiran.toFixed(1)}%
                      </div>
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono tabular-nums font-bold text-[#0F2342]">
                      {r.original.nilaiRapor}
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono tabular-nums text-slate-600">
                      {a.nilaiAkhirAwal.toFixed(2)}
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono tabular-nums font-bold text-emerald-700">
                      {r.hasBeenAdjusted
                        ? a.nilaiAkhirSekarang.toFixed(2)
                        : a.nilaiAkhirProyeksi.toFixed(2)}
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono tabular-nums text-sky-700">
                      {a.tpTarget !== null ? a.tpTarget.toFixed(2) : '-'}
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono tabular-nums text-slate-700">
                      {a.totalAbsoluteDelta}
                    </td>
                    <td className="py-3 px-3 max-w-sm">
                      <div className="mb-1">
                        <AnalysisStatusBadge status={a.status} />
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        {a.mathematicalReason}
                      </p>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-xs">
                      {!r.hasBeenAdjusted ? (
                        <span className="text-slate-500">Belum disesuaikan</span>
                      ) : r.isApproved ? (
                        <span className="font-semibold text-emerald-700">Disetujui</span>
                      ) : (
                        <span className="font-semibold text-amber-700">Menunggu Setuju</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => onSelectStudent(r.id)}
                          className="p-1.5 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded"
                          title="Lihat Detail"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {a.isTargetFeasible && !r.hasBeenAdjusted && a.status === 'PERLU PENYESUAIAN' && (
                          <button
                            onClick={() => onApplySingle(r.id)}
                            className="px-2.5 py-1 text-xs font-semibold text-white bg-[#0F2342] hover:bg-[#193663] rounded"
                          >
                            Sesuaikan
                          </button>
                        )}
                        {r.hasBeenAdjusted && !r.isApproved && (
                          <>
                            <button
                              onClick={() => onApproveSingle(r.id)}
                              className="px-2.5 py-1 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded"
                            >
                              Setujui
                            </button>
                            <button
                              onClick={() => onCancelSingle(r.id)}
                              className="px-2.5 py-1 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded"
                            >
                              Batal
                            </button>
                          </>
                        )}
                        {r.hasBeenAdjusted && r.isApproved && (
                          <button
                            onClick={() => onResetSingle(r.id)}
                            className="px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
