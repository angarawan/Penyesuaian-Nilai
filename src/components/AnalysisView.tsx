import { useMemo, useState } from 'react';
import { Eye, Search } from 'lucide-react';
import { StudentAnalysisResult, StudentRecord, WeightConfig } from '../types/grade';
import { AnalysisStatusBadge } from './StatusIndicator';

interface AnalysisViewProps {
  records: StudentRecord[];
  analysesMap: Record<string, StudentAnalysisResult>;
  weights: WeightConfig;
  onSelectStudent: (id: string) => void;
}

export function AnalysisView({
  records,
  analysesMap,
  weights,
  onSelectStudent,
}: AnalysisViewProps) {
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('SEMUA');
  const [tab, setTab] = useState<'ringkasan' | 'kehadiran'>('ringkasan');

  const classes = useMemo(
    () => Array.from(new Set(records.map((r) => r.original.kelas))).sort(),
    [records]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      const matchClass = classFilter === 'SEMUA' || r.original.kelas === classFilter;
      const matchQ =
        !q ||
        r.original.nama.toLowerCase().includes(q) ||
        r.original.nis.toLowerCase().includes(q);
      return matchClass && matchQ;
    });
  }, [records, search, classFilter]);

  if (records.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
        Belum ada data murid untuk dianalisis.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Formula Header & View Mode Tabs */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold text-[#0F2342]">
            Rumus Perhitungan Transparan
          </div>
          <div className="text-xs text-slate-600 font-mono tabular-nums">
            Nilai Akhir = (Rata TP × {weights.tpWeight}%) + (SAS × {weights.sasWeight}%) + (Kehadiran × {weights.kehadiranWeight}%)
            {' · '}
            TP Target = [Rapor − (SAS×{(weights.sasWeight / 100).toFixed(2)}) − (Hadir×{(weights.kehadiranWeight / 100).toFixed(2)})] / {(weights.tpWeight / 100).toFixed(2)}
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start lg:self-auto shrink-0">
          <button
            onClick={() => setTab('ringkasan')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              tab === 'ringkasan'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Analisis Target & Nilai Akhir
          </button>
          <button
            onClick={() => setTab('kehadiran')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              tab === 'kehadiran'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tahap 2: Pengaruh Kehadiran pada TP
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari murid..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2342]"
          />
        </div>
        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-800 font-medium"
        >
          <option value="SEMUA">Semua Kelas</option>
          {classes.map((c) => (
            <option key={c} value={c}>
              Kelas {c}
            </option>
          ))}
        </select>
      </div>

      {/* Tabel Analisis */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          {tab === 'ringkasan' ? (
            <table className="w-full text-xs">
              <thead className="bg-[#0F2342] text-white">
                <tr>
                  <th className="py-3 px-3 text-left font-semibold whitespace-nowrap">Nama Murid</th>
                  <th className="py-3 px-2.5 text-left font-semibold whitespace-nowrap">Kelas</th>
                  <th className="py-3 px-2.5 text-right font-semibold whitespace-nowrap">Rapor</th>
                  <th className="py-3 px-2.5 text-right font-semibold whitespace-nowrap">SAS</th>
                  <th className="py-3 px-2.5 text-right font-semibold whitespace-nowrap">Kehadiran</th>
                  <th className="py-3 px-2.5 text-right font-semibold whitespace-nowrap">TP Target</th>
                  <th className="py-3 px-2.5 text-right font-semibold whitespace-nowrap">Rata TP Awal</th>
                  <th className="py-3 px-2.5 text-right font-semibold whitespace-nowrap">Rata TP Akhir</th>
                  <th className="py-3 px-2.5 text-right font-semibold whitespace-nowrap">Akhir Sebelum</th>
                  <th className="py-3 px-2.5 text-right font-semibold whitespace-nowrap">Akhir Setelah</th>
                  <th className="py-3 px-2.5 text-right font-semibold whitespace-nowrap">Selisih</th>
                  <th className="py-3 px-3 text-left font-semibold whitespace-nowrap">Status</th>
                  <th className="py-3 px-3 text-center font-semibold whitespace-nowrap">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {filtered.map((r) => {
                  const a = analysesMap[r.id];
                  return (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-sans font-semibold text-slate-900 whitespace-nowrap">
                        {r.original.nama}
                      </td>
                      <td className="py-2.5 px-2.5 font-sans text-slate-700 whitespace-nowrap">
                        {r.original.kelas}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-bold text-[#0F2342]">
                        {r.original.nilaiRapor}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-slate-700">
                        {r.original.nilaiSAS}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-slate-700">
                        {a.attendance.persentaseKehadiran.toFixed(2)}%
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-semibold text-sky-700">
                        {a.tpTarget !== null ? a.tpTarget.toFixed(2) : '-'}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-slate-600">
                        {a.tpAwal.rataRataTP.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-semibold text-slate-900">
                        {a.tpSekarang.rataRataTP.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-slate-600">
                        {a.nilaiAkhirAwal.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-bold text-emerald-700">
                        {a.nilaiAkhirSekarang.toFixed(2)}
                      </td>
                      <td
                        className={`py-2.5 px-2.5 text-right font-semibold ${
                          Math.abs(a.selisihSekarangTerhadapRapor) <= 0.5
                            ? 'text-emerald-700'
                            : 'text-red-700'
                        }`}
                      >
                        {a.selisihSekarangTerhadapRapor > 0
                          ? `+${a.selisihSekarangTerhadapRapor.toFixed(2)}`
                          : a.selisihSekarangTerhadapRapor.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 font-sans">
                        <AnalysisStatusBadge status={a.status} />
                      </td>
                      <td className="py-2.5 px-3 text-center font-sans">
                        <button
                          onClick={() => onSelectStudent(r.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#0F2342] bg-slate-100 hover:bg-slate-200 rounded-md"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Detail
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-xs">
              <thead className="bg-[#0F2342] text-white">
                <tr>
                  <th className="py-3 px-3 text-left font-semibold">Nama Murid</th>
                  <th className="py-3 px-2.5 text-right font-semibold">H / S / I / A</th>
                  <th className="py-3 px-2.5 text-right font-semibold">Bobot / Pertemuan</th>
                  <th className="py-3 px-2.5 text-right font-semibold">Kehadiran (%)</th>
                  <th className="py-3 px-2.5 text-right font-semibold">TP1 (Murni → Hadir)</th>
                  <th className="py-3 px-2.5 text-right font-semibold">TP2 (Murni → Hadir)</th>
                  <th className="py-3 px-2.5 text-right font-semibold">TP3 (Murni → Hadir)</th>
                  <th className="py-3 px-2.5 text-right font-semibold">TP4 (Murni → Hadir)</th>
                  <th className="py-3 px-3 text-right font-semibold">Rata TP (Murni → Hadir)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {filtered.map((r) => {
                  const a = analysesMap[r.id];
                  return (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-sans font-semibold text-slate-900 whitespace-nowrap">
                        {r.original.nama} · <span className="text-slate-500 font-normal">{r.original.kelas}</span>
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-slate-600">
                        {r.original.hadir}/{r.original.sakit}/{r.original.izin}/{r.original.alpa}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-slate-700">
                        {a.attendance.bobotKehadiran} / {a.attendance.totalPertemuan}
                      </td>
                      <td
                        className={`py-2.5 px-2.5 text-right font-bold ${
                          a.isLowAttendance ? 'text-amber-700' : 'text-emerald-700'
                        }`}
                      >
                        {a.attendance.persentaseKehadiran.toFixed(2)}%
                      </td>
                      <td className="py-2.5 px-2.5 text-right">
                        {a.tpSekarang.tp1.toFixed(1)} → <span className="text-slate-600">{a.tpSekarang.tp1DenganKehadiran.toFixed(1)}</span>
                      </td>
                      <td className="py-2.5 px-2.5 text-right">
                        {a.tpSekarang.tp2.toFixed(1)} → <span className="text-slate-600">{a.tpSekarang.tp2DenganKehadiran.toFixed(1)}</span>
                      </td>
                      <td className="py-2.5 px-2.5 text-right">
                        {a.tpSekarang.tp3.toFixed(1)} → <span className="text-slate-600">{a.tpSekarang.tp3DenganKehadiran.toFixed(1)}</span>
                      </td>
                      <td className="py-2.5 px-2.5 text-right">
                        {a.tpSekarang.tp4.toFixed(1)} → <span className="text-slate-600">{a.tpSekarang.tp4DenganKehadiran.toFixed(1)}</span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#0F2342]">
                        {a.tpSekarang.rataRataTP.toFixed(2)} → {a.tpSekarang.rataRataTPDenganKehadiran.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
