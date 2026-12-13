import { History, Trash2 } from 'lucide-react';
import { ChangeHistoryEntry } from '../types/grade';

interface HistoryViewProps {
  history: ChangeHistoryEntry[];
  onClearHistory: () => void;
}

export function HistoryView({ history, onClearHistory }: HistoryViewProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-[#0F2342]" />
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Riwayat Perubahan Nilai & Aktivitas Sistem
            </h2>
            <p className="text-xs text-slate-500">
              Mencatat waktu, jenis perubahan, murid terdampak, dan persetujuan guru
            </p>
          </div>
        </div>
        {history.length > 0 && (
          <button
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Bersihkan Log
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          Belum ada catatan perubahan. Semua aktivitas impor, penyesuaian, persetujuan, reset, dan ekspor akan tercatat di sini.
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#0F2342] text-white">
                <tr>
                  <th className="py-3 px-4 text-left font-semibold whitespace-nowrap">Waktu</th>
                  <th className="py-3 px-4 text-left font-semibold whitespace-nowrap">Jenis Perubahan</th>
                  <th className="py-3 px-4 text-left font-semibold whitespace-nowrap">Murid / Cakupan</th>
                  <th className="py-3 px-4 text-left font-semibold whitespace-nowrap">Kelas</th>
                  <th className="py-3 px-4 text-left font-semibold">Ringkasan & Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((h) => (
                  <tr key={h.id} className="hover:bg-slate-50 align-top">
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {new Date(h.timestamp).toLocaleString('id-ID')}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#0F2342] whitespace-nowrap">
                      {h.actionType.replace(/_/g, ' ')}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                      {h.studentName}
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{h.kelas}</td>
                    <td className="py-3 px-4 text-slate-700">
                      <div className="font-semibold text-slate-900">{h.summary}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{h.details}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
