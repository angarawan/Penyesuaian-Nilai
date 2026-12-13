import {
  Check,
  Download,
  Lock,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  StudentAnalysisResult,
  StudentRecord,
  WeightConfig,
} from '../types/grade';
import { parseTPIndex } from '../utils/calculations';
import { AnalysisStatusBadge, IndicatorLabel } from './StatusIndicator';

interface StudentDetailModalProps {
  record: StudentRecord;
  analysis: StudentAnalysisResult;
  weights: WeightConfig;
  onClose: () => void;
  onApplySingle: (id: string) => void;
  onApproveSingle: (id: string) => void;
  onCancelSingle: (id: string) => void;
  onResetSingle: (id: string) => void;
  onExportPDF: (record: StudentRecord, analysis: StudentAnalysisResult) => void;
}

export function StudentDetailModal({
  record,
  analysis,
  weights,
  onClose,
  onApplySingle,
  onApproveSingle,
  onCancelSingle,
  onResetSingle,
  onExportPDF,
}: StudentDetailModalProps) {
  const { original } = record;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 bg-[#0F2342] text-white shrink-0">
          <div>
            <p className="text-xs text-slate-300 font-medium">
              Detail Analisis & Penyesuaian Nilai Murid
            </p>
            <h2 id="student-modal-title" className="text-lg font-bold tracking-tight mt-0.5">
              {original.nama}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5 font-mono tabular-nums">
              NIS: {original.nis} · NISN: {original.nisn || '-'} · Kelas {original.kelas} · Persetujuan:{' '}
              {record.isApproved ? 'Disetujui Guru' : 'Menunggu Persetujuan'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Tutup detail murid"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto p-6 space-y-6">
          {/* Data Terkunci (Read-Only) */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Lock className="w-4 h-4 text-slate-500" />
                Data Asli Terkunci (Read-Only)
              </h3>
              <span className="text-xs text-slate-500">
                Tidak dapat diubah dalam kondisi apa pun
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-200 rounded-lg p-4">
              <div>
                <div className="text-xs text-slate-500">Nilai Rapor (Target)</div>
                <div className="text-xl font-bold font-mono tabular-nums text-[#0F2342]">
                  {original.nilaiRapor}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Nilai SAS</div>
                <div className="text-xl font-bold font-mono tabular-nums text-slate-800">
                  {original.nilaiSAS}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Kehadiran Berbobot</div>
                <div className="text-xl font-bold font-mono tabular-nums text-slate-800">
                  {analysis.attendance.persentaseKehadiran.toFixed(2)}%
                </div>
                <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                  H:{original.hadir} · S:{original.sakit} · I:{original.izin} · A:{original.alpa}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Ketercapaian TP (R & T)</div>
                <div className="mt-1.5 grid grid-cols-4 border border-slate-200 rounded bg-white text-center font-mono text-xs overflow-hidden">
                  {[0, 1, 2, 3].map((tpIdx) => {
                    const rIdx = parseTPIndex(original.ketercapaianR);
                    const tIdx = parseTPIndex(original.ketercapaianT);
                    const isR = rIdx === tpIdx;
                    const isT = tIdx === tpIdx;
                    return (
                      <div
                        key={tpIdx}
                        className="border-r last:border-r-0 border-slate-200 py-1 px-1"
                      >
                        <div className="text-[10px] text-slate-500 border-b border-slate-100 pb-0.5">
                          TP {tpIdx + 1}
                        </div>
                        <div
                          className={`pt-0.5 font-bold ${
                            isR
                              ? 'text-amber-700'
                              : isT
                              ? 'text-emerald-700'
                              : 'text-slate-300'
                          }`}
                        >
                          {isR && isT ? 'R/T' : isR ? 'R' : isT ? 'T' : '·'}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  R (Terendah): {original.ketercapaianR} · T (Tertinggi): {original.ketercapaianT}
                </div>
              </div>
            </div>
          </section>

          {/* Tahap 1 & 2: Perhitungan Kehadiran & Pengaruh terhadap TP */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-slate-200 rounded-lg p-4">
              <h4 className="text-xs font-bold text-slate-700 mb-2">
                Tahap 1 & 2 · Pengaruh Kehadiran pada TP
              </h4>
              <p className="text-xs text-slate-600 mb-3 font-mono tabular-nums">
                Bobot = ({original.hadir}×1) + ({original.sakit}×0,90) + ({original.izin}×0,80) + ({original.alpa}×0) ={' '}
                <strong>{analysis.attendance.bobotKehadiran}</strong> / {analysis.attendance.totalPertemuan} pertemuan (
                <strong>{analysis.attendance.persentaseKehadiran.toFixed(2)}%</strong>)
              </p>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-1.5 text-left font-medium">TP</th>
                    <th className="py-1.5 text-right font-medium">TP Murni</th>
                    <th className="py-1.5 text-right font-medium">× Kehadiran</th>
                  </tr>
                </thead>
                <tbody className="font-mono tabular-nums divide-y divide-slate-100">
                  <tr>
                    <td className="py-1.5 font-sans font-medium text-slate-700">TP1</td>
                    <td className="py-1.5 text-right">{analysis.tpSekarang.tp1.toFixed(2)}</td>
                    <td className="py-1.5 text-right text-slate-600">
                      {analysis.tpSekarang.tp1DenganKehadiran.toFixed(2)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 font-sans font-medium text-slate-700">TP2</td>
                    <td className="py-1.5 text-right">{analysis.tpSekarang.tp2.toFixed(2)}</td>
                    <td className="py-1.5 text-right text-slate-600">
                      {analysis.tpSekarang.tp2DenganKehadiran.toFixed(2)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 font-sans font-medium text-slate-700">TP3</td>
                    <td className="py-1.5 text-right">{analysis.tpSekarang.tp3.toFixed(2)}</td>
                    <td className="py-1.5 text-right text-slate-600">
                      {analysis.tpSekarang.tp3DenganKehadiran.toFixed(2)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 font-sans font-medium text-slate-700">TP4</td>
                    <td className="py-1.5 text-right">{analysis.tpSekarang.tp4.toFixed(2)}</td>
                    <td className="py-1.5 text-right text-slate-600">
                      {analysis.tpSekarang.tp4DenganKehadiran.toFixed(2)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="border border-slate-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold text-slate-700">
                  Tahap 3 & 4 · Reverse Calculation Nilai Akhir
                </h4>
                <AnalysisStatusBadge status={analysis.status} />
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-600">Rumus Aktif</span>
                  <span className="font-mono tabular-nums text-slate-800">
                    TP {weights.tpWeight}% · SAS {weights.sasWeight}% · Hadir {weights.kehadiranWeight}%
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-600">TP Target Dibutuhkan</span>
                  <span className="font-mono tabular-nums font-bold text-[#0F2342]">
                    {analysis.tpTarget !== null ? analysis.tpTarget.toFixed(2) : '-'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-600">Nilai Akhir Awal (Sebelum)</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {analysis.nilaiAkhirAwal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-600">Nilai Akhir Saat Ini</span>
                  <span className="font-mono tabular-nums font-bold text-emerald-700">
                    {analysis.nilaiAkhirSekarang.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-600">Proyeksi Optimasi Kuadrat Terkecil</span>
                  <span className="font-mono tabular-nums font-semibold text-sky-700">
                    {analysis.nilaiAkhirProyeksi.toFixed(2)} (Selisih {analysis.selisihProyeksiTerhadapRapor.toFixed(2)})
                  </span>
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-600 bg-slate-50 p-2.5 rounded border border-slate-200 leading-relaxed">
                {analysis.mathematicalReason}
              </p>
            </div>
          </section>

          {/* Tabel 8 Komponen TP yang Boleh Disesuaikan */}
          <section>
            <h3 className="text-sm font-bold text-slate-900 mb-2">
              Perbandingan 8 Komponen TP (Asli vs Saat Ini vs Usulan Optimasi)
            </h3>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-3 text-left font-semibold">Komponen</th>
                    <th className="py-2.5 px-3 text-right font-semibold">Nilai Asli</th>
                    <th className="py-2.5 px-3 text-right font-semibold">Saat Ini</th>
                    <th className="py-2.5 px-3 text-right font-semibold">Usulan Optimasi</th>
                    <th className="py-2.5 px-3 text-right font-semibold">Selisih Saat Ini</th>
                    <th className="py-2.5 px-3 text-left font-semibold">Indikator</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {analysis.componentDiffs.map((d) => (
                    <tr key={d.key} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-sans font-medium text-slate-800">{d.label}</td>
                      <td className="py-2 px-3 text-right text-slate-600">{d.original}</td>
                      <td className="py-2 px-3 text-right font-bold text-slate-900">{d.current}</td>
                      <td className="py-2 px-3 text-right text-sky-700 font-semibold">{d.proposed}</td>
                      <td
                        className={`py-2 px-3 text-right font-semibold ${
                          d.deltaFromOriginal > 0
                            ? 'text-sky-700'
                            : d.deltaFromOriginal < 0
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        {d.deltaFromOriginal > 0 ? `+${d.deltaFromOriginal}` : d.deltaFromOriginal}
                      </td>
                      <td className="py-2 px-3 font-sans">
                        <IndicatorLabel indicator={d.indicator} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50 shrink-0">
          <button
            onClick={() => onExportPDF(record, analysis)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Unduh PDF Murid
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {record.hasBeenAdjusted && (
              <button
                onClick={() => onResetSingle(record.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Kembalikan Nilai Asli
              </button>
            )}
            {analysis.isTargetFeasible && !record.hasBeenAdjusted && analysis.status === 'PERLU PENYESUAIAN' && (
              <button
                onClick={() => onApplySingle(record.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F2342] rounded-lg hover:bg-[#193663] transition-colors whitespace-nowrap"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Terapkan Penyesuaian
              </button>
            )}
            {record.hasBeenAdjusted && !record.isApproved && (
              <>
                <button
                  onClick={() => onCancelSingle(record.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors whitespace-nowrap"
                >
                  Batalkan
                </button>
                <button
                  onClick={() => onApproveSingle(record.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors whitespace-nowrap"
                >
                  <Check className="w-3.5 h-3.5" />
                  Setujui Penyesuaian
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
