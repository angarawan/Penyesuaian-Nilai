import { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import {
  StudentAnalysisResult,
  StudentRecord,
  TP_COMPONENT_KEYS,
  TP_COMPONENT_LABELS,
  VisualIndicator,
} from '../types/grade';
import { IndicatorLabel } from './StatusIndicator';

interface ComparisonViewProps {
  records: StudentRecord[];
  analysesMap: Record<string, StudentAnalysisResult>;
  onApproveSingle: (id: string) => void;
  onCancelSingle: (id: string) => void;
}

export function ComparisonView({
  records,
  analysesMap,
  onApproveSingle,
  onCancelSingle,
}: ComparisonViewProps) {
  const [search, setSearch] = useState('');
  const [indicatorFilter, setIndicatorFilter] = useState<'SEMUA' | VisualIndicator>('SEMUA');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      const a = analysesMap[r.id];
      const matchInd = indicatorFilter === 'SEMUA' || a.indicator === indicatorFilter;
      const matchQ =
        !q ||
        r.original.nama.toLowerCase().includes(q) ||
        r.original.kelas.toLowerCase().includes(q);
      return matchInd && matchQ;
    });
  }, [records, analysesMap, search, indicatorFilter]);

  if (records.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
        Belum ada data murid untuk dibandingkan.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Legend & Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <span className="font-semibold text-slate-700">Indikator Perubahan:</span>
          <IndicatorLabel indicator="HIJAU" />
          <IndicatorLabel indicator="BIRU" />
          <IndicatorLabel indicator="MERAH" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari murid..."
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['SEMUA', 'HIJAU', 'BIRU', 'MERAH'] as const).map((ind) => (
              <button
                key={ind}
                onClick={() => setIndicatorFilter(ind)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  indicatorFilter === ind
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {ind === 'SEMUA' ? 'Semua' : ind}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Per-student Before vs After cards */}
      <div className="space-y-4">
        {filtered.map((r) => {
          const a = analysesMap[r.id];
          return (
            <div
              key={r.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-slate-50 border-b border-slate-200">
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    {r.original.nama}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      · Kelas {r.original.kelas} · NIS {r.original.nis}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 font-mono tabular-nums mt-0.5">
                    Rapor: <strong>{r.original.nilaiRapor}</strong> · Nilai Akhir Sebelum:{' '}
                    <strong>{a.nilaiAkhirAwal.toFixed(2)}</strong> → Sesudah:{' '}
                    <strong className="text-emerald-700">{a.nilaiAkhirSekarang.toFixed(2)}</strong>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <IndicatorLabel indicator={a.indicator} />
                  {r.hasBeenAdjusted && !r.isApproved && (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => onApproveSingle(r.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Setujui
                      </button>
                      <button
                        onClick={() => onCancelSingle(r.id)}
                        className="px-3 py-1.5 text-xs font-semibold text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50"
                      >
                        Batalkan
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
                  {TP_COMPONENT_KEYS.map((key) => {
                    const orig = r.original[key];
                    const curr = r.adjusted[key];
                    const diff = curr - orig;
                    const borderColor =
                      a.indicator === 'MERAH'
                        ? 'border-red-200 bg-red-50/40'
                        : diff !== 0
                        ? 'border-sky-200 bg-sky-50/50'
                        : 'border-emerald-200 bg-emerald-50/30';

                    return (
                      <div key={key} className={`border rounded-lg p-2.5 ${borderColor}`}>
                        <div className="text-[11px] font-semibold text-slate-600">
                          {TP_COMPONENT_LABELS[key]}
                        </div>
                        <div className="mt-1 flex items-baseline justify-between font-mono tabular-nums">
                          <span className="text-xs text-slate-500">{orig}</span>
                          <span className="text-xs text-slate-400">→</span>
                          <span className="text-sm font-bold text-slate-900">{curr}</span>
                        </div>
                        <div
                          className={`text-[11px] font-mono tabular-nums font-semibold mt-0.5 text-right ${
                            diff > 0
                              ? 'text-sky-700'
                              : diff < 0
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {diff > 0 ? `+${diff}` : diff === 0 ? 'Tetap (0)' : diff}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  <strong>Alasan Penyesuaian:</strong> {a.mathematicalReason}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
