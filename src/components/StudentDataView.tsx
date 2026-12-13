import { useMemo, useState } from 'react';
import { ArrowUpDown, Eye, Lock, Search } from 'lucide-react';
import { StudentAnalysisResult, StudentRecord } from '../types/grade';
import { AnalysisStatusBadge } from './StatusIndicator';

interface StudentDataViewProps {
  records: StudentRecord[];
  analysesMap: Record<string, StudentAnalysisResult>;
  onSelectStudent: (id: string) => void;
}

type SortField = 'nama' | 'kelas' | 'rapor' | 'sas' | 'kehadiran' | 'akhir';

export function StudentDataView({
  records,
  analysesMap,
  onSelectStudent,
}: StudentDataViewProps) {
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('SEMUA');
  const [sortField, setSortField] = useState<SortField>('nama');
  const [sortAsc, setSortAsc] = useState(true);

  const classes = useMemo(
    () => Array.from(new Set(records.map((r) => r.original.kelas))).sort(),
    [records]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = records.filter((r) => {
      const matchClass = classFilter === 'SEMUA' || r.original.kelas === classFilter;
      const matchQuery =
        !q ||
        r.original.nama.toLowerCase().includes(q) ||
        r.original.nis.toLowerCase().includes(q) ||
        (r.original.nisn && r.original.nisn.toLowerCase().includes(q)) ||
        r.original.kelas.toLowerCase().includes(q);
      return matchClass && matchQuery;
    });

    list.sort((a, b) => {
      const aa = analysesMap[a.id];
      const bb = analysesMap[b.id];
      let cmp = 0;
      if (sortField === 'nama') cmp = a.original.nama.localeCompare(b.original.nama);
      else if (sortField === 'kelas') cmp = a.original.kelas.localeCompare(b.original.kelas);
      else if (sortField === 'rapor') cmp = a.original.nilaiRapor - b.original.nilaiRapor;
      else if (sortField === 'sas') cmp = a.original.nilaiSAS - b.original.nilaiSAS;
      else if (sortField === 'kehadiran')
        cmp = aa.attendance.persentaseKehadiran - bb.attendance.persentaseKehadiran;
      else if (sortField === 'akhir') cmp = aa.nilaiAkhirSekarang - bb.nilaiAkhirSekarang;
      return sortAsc ? cmp : -cmp;
    });

    return list;
  }, [records, analysesMap, search, classFilter, sortField, sortAsc]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) setSortAsc(!sortAsc);
    else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  if (records.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
        Belum ada data murid. Silakan impor file Excel/CSV atau muat data simulasi terlebih dahulu.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama murid, NIS/NISN, atau kelas..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2342]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            aria-label="Filter Kelas"
            className="text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-800 font-medium"
          >
            <option value="SEMUA">Semua Kelas ({records.length})</option>
            {classes.map((c) => (
              <option key={c} value={c}>
                Kelas {c}
              </option>
            ))}
          </select>
          <span className="text-xs text-slate-500 flex items-center gap-1 whitespace-nowrap">
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            Rapor, SAS & Kehadiran dikunci
          </span>
        </div>
      </div>

      {/* Tabel Rekap Nilai */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#0F2342] text-white">
              <tr>
                <th className="py-3 px-3 text-left font-semibold whitespace-nowrap">No</th>
                <th className="py-3 px-3 text-left font-semibold whitespace-nowrap">
                  <button
                    onClick={() => toggleSort('nama')}
                    className="inline-flex items-center gap-1 hover:text-slate-200"
                  >
                    Nama Murid
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3 text-left font-semibold whitespace-nowrap">
                  <button
                    onClick={() => toggleSort('kelas')}
                    className="inline-flex items-center gap-1 hover:text-slate-200"
                  >
                    Kelas
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-2.5 text-right font-semibold whitespace-nowrap">
                  <button
                    onClick={() => toggleSort('rapor')}
                    className="inline-flex items-center gap-1 hover:text-slate-200"
                  >
                    Rapor
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-2.5 text-right font-semibold whitespace-nowrap">
                  <button
                    onClick={() => toggleSort('sas')}
                    className="inline-flex items-center gap-1 hover:text-slate-200"
                  >
                    SAS
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-2.5 text-right font-semibold whitespace-nowrap">
                  <button
                    onClick={() => toggleSort('kehadiran')}
                    className="inline-flex items-center gap-1 hover:text-slate-200"
                  >
                    Kehadiran Berbobot
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-2 text-right font-semibold whitespace-nowrap">TP1-P</th>
                <th className="py-3 px-2 text-right font-semibold whitespace-nowrap">TP1-F</th>
                <th className="py-3 px-2 text-right font-semibold whitespace-nowrap">TP2-P</th>
                <th className="py-3 px-2 text-right font-semibold whitespace-nowrap">TP2-F</th>
                <th className="py-3 px-2 text-right font-semibold whitespace-nowrap">TP3-P</th>
                <th className="py-3 px-2 text-right font-semibold whitespace-nowrap">TP3-F</th>
                <th className="py-3 px-2 text-right font-semibold whitespace-nowrap">TP4-P</th>
                <th className="py-3 px-2 text-right font-semibold whitespace-nowrap">TP4-F</th>
                <th className="py-3 px-2.5 text-right font-semibold whitespace-nowrap">
                  <button
                    onClick={() => toggleSort('akhir')}
                    className="inline-flex items-center gap-1 hover:text-slate-200"
                  >
                    Nilai Akhir Analisis
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3 text-left font-semibold whitespace-nowrap">Status</th>
                <th className="py-3 px-3 text-center font-semibold whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
              {filtered.map((r, idx) => {
                const a = analysesMap[r.id];
                const cellClass = (key: keyof typeof r.adjusted) =>
                  r.adjusted[key] !== r.original[key]
                    ? 'text-sky-700 font-bold bg-sky-50/50'
                    : 'text-slate-700';

                return (
                  <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                    <td className="py-2.5 px-3 font-sans">
                      <div className="font-semibold text-slate-900 whitespace-nowrap">
                        {r.original.nama}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        NIS:{r.original.nis} · NISN:{r.original.nisn || '-'} · R:{r.original.ketercapaianR} · T:{r.original.ketercapaianT}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-sans font-medium text-slate-700 whitespace-nowrap">
                      {r.original.kelas}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-bold text-[#0F2342] bg-slate-50/60">
                      {r.original.nilaiRapor}
                    </td>
                    <td className="py-2.5 px-2.5 text-right text-slate-700 bg-slate-50/60">
                      {r.original.nilaiSAS}
                    </td>
                    <td className="py-2.5 px-2.5 text-right text-slate-700 bg-slate-50/60">
                      {a.attendance.persentaseKehadiran.toFixed(1)}%
                    </td>
                    <td className={`py-2.5 px-2 text-right ${cellClass('tp1P')}`}>{r.adjusted.tp1P}</td>
                    <td className={`py-2.5 px-2 text-right ${cellClass('tp1F')}`}>{r.adjusted.tp1F}</td>
                    <td className={`py-2.5 px-2 text-right ${cellClass('tp2P')}`}>{r.adjusted.tp2P}</td>
                    <td className={`py-2.5 px-2 text-right ${cellClass('tp2F')}`}>{r.adjusted.tp2F}</td>
                    <td className={`py-2.5 px-2 text-right ${cellClass('tp3P')}`}>{r.adjusted.tp3P}</td>
                    <td className={`py-2.5 px-2 text-right ${cellClass('tp3F')}`}>{r.adjusted.tp3F}</td>
                    <td className={`py-2.5 px-2 text-right ${cellClass('tp4P')}`}>{r.adjusted.tp4P}</td>
                    <td className={`py-2.5 px-2 text-right ${cellClass('tp4F')}`}>{r.adjusted.tp4F}</td>
                    <td className="py-2.5 px-2.5 text-right font-bold text-slate-900">
                      {a.nilaiAkhirSekarang.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 font-sans">
                      <AnalysisStatusBadge status={a.status} />
                    </td>
                    <td className="py-2.5 px-3 text-center font-sans">
                      <button
                        onClick={() => onSelectStudent(r.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#0F2342] bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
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
        </div>
      </div>
    </div>
  );
}
