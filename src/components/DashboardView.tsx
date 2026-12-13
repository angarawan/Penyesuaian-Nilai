import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { FileSpreadsheet, PlayCircle, ArrowRight } from 'lucide-react';
import {
  MenuKey,
  StudentAnalysisResult,
  StudentRecord,
  WeightConfig,
} from '../types/grade';
import { round2 } from '../utils/calculations';

interface DashboardViewProps {
  records: StudentRecord[];
  analysesMap: Record<string, StudentAnalysisResult>;
  weights: WeightConfig;
  onNavigate: (menu: MenuKey) => void;
  onLoadSimulation: () => void;
}

export function DashboardView({
  records,
  analysesMap,
  weights,
  onNavigate,
  onLoadSimulation,
}: DashboardViewProps) {
  if (records.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-2xl mx-auto mt-6">
        <div className="w-12 h-12 rounded-xl bg-[#0F2342]/10 text-[#0F2342] flex items-center justify-center mx-auto mb-4">
          <FileSpreadsheet className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">
          Belum Ada Data Nilai Murid yang Dimuat
        </h2>
        <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto leading-relaxed">
          Impor file Excel (.xlsx) atau CSV nilai PJOK Anda, atau muat 12 data murid simulasi untuk menguji perhitungan bobot kehadiran dan optimasi nilai TP.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
          <button
            onClick={() => onNavigate('impor')}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F2342] rounded-lg hover:bg-[#193663] transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Impor Excel / CSV
          </button>
          <button
            onClick={onLoadSimulation}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors whitespace-nowrap"
          >
            <PlayCircle className="w-4 h-4" />
            Muat Simulasi 12 Murid
          </button>
        </div>
      </div>
    );
  }

  const analyses = records.map((r) => analysesMap[r.id]);
  const totalMurid = records.length;
  const sesuaiCount = analyses.filter((a) => a.status === 'SESUAI').length;
  const perluPenyesuaianCount = analyses.filter((a) => a.status === 'PERLU PENYESUAIAN').length;
  const tidakLayakCount = analyses.filter((a) => a.status === 'TIDAK DAPAT DISESUAIKAN').length;
  const kehadiranRendahCount = analyses.filter((a) => a.isLowAttendance).length;
  const tpDibawahTargetCount = analyses.filter((a) => a.isBelowTPTarget).length;

  const avgRapor = round2(records.reduce((s, r) => s + r.original.nilaiRapor, 0) / totalMurid);
  const avgSebelum = round2(analyses.reduce((s, a) => s + a.nilaiAkhirAwal, 0) / totalMurid);
  const avgSetelah = round2(analyses.reduce((s, a) => s + a.nilaiAkhirSekarang, 0) / totalMurid);

  // Data per kelas untuk grafik batang
  const classes = Array.from(new Set(records.map((r) => r.original.kelas)));
  const classChartData = classes.map((kelas) => {
    const group = records.filter((r) => r.original.kelas === kelas);
    const groupA = group.map((r) => analysesMap[r.id]);
    return {
      kelas,
      Rapor: round2(group.reduce((s, r) => s + r.original.nilaiRapor, 0) / group.length),
      Sebelum: round2(groupA.reduce((s, a) => s + a.nilaiAkhirAwal, 0) / group.length),
      Setelah: round2(groupA.reduce((s, a) => s + a.nilaiAkhirSekarang, 0) / group.length),
    };
  });

  const statusChartData = [
    { name: 'Sesuai Rapor', value: sesuaiCount, color: '#15803D' },
    { name: 'Perlu Penyesuaian', value: perluPenyesuaianCount, color: '#0284C7' },
    { name: 'Tidak Dapat Disesuaikan', value: tidakLayakCount, color: '#DC2626' },
  ].filter((d) => d.value > 0);

  const pendingApprovalCount = records.filter((r) => r.hasBeenAdjusted && !r.isApproved).length;

  return (
    <div className="space-y-6">
      {/* Banner ringkasan rumus & status persetujuan */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl px-5 py-4">
        <div className="space-y-0.5">
          <div className="text-xs font-semibold text-slate-500">
            Formula Aktif · TP {weights.tpWeight}% / SAS {weights.sasWeight}% / Kehadiran {weights.kehadiranWeight}%
          </div>
          <div className="text-sm font-semibold text-slate-900">
            {pendingApprovalCount > 0
              ? `${pendingApprovalCount} penyesuaian nilai murid menunggu persetujuan guru sebelum ekspor.`
              : perluPenyesuaianCount > 0
              ? `${perluPenyesuaianCount} murid memerlukan penyesuaian TP1–TP4 agar selaras dengan Nilai Rapor.`
              : 'Seluruh data layak telah selaras dengan Nilai Rapor.'}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => onNavigate('penyesuaian')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0F2342] rounded-lg hover:bg-[#193663] transition-colors whitespace-nowrap"
          >
            Buka Penyesuaian TP
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 8 KPI Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Jumlah Seluruh Murid</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {totalMurid}
          </div>
          <div className="text-xs text-slate-500 mt-1">{classes.length} rombongan belajar</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Sudah Sesuai Nilai Rapor</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
            {sesuaiCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {round2((sesuaiCount / totalMurid) * 100)}% dari total murid
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Perlu Penyesuaian</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-sky-700 mt-1">
            {perluPenyesuaianCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {tidakLayakCount} tidak dapat disesuaikan
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Kehadiran Rendah (&lt;{weights.batasKehadiranRendah}%)</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1">
            {kehadiranRendahCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            TP &lt;{weights.targetTPMinimal}: {tpDibawahTargetCount} murid
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">TP di Bawah Target (&lt;{weights.targetTPMinimal})</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-red-700 mt-1">
            {tpDibawahTargetCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">Berdasarkan rata-rata TP saat ini</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Rata-rata Nilai Rapor</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#0F2342] mt-1">
            {avgRapor.toFixed(2)}
          </div>
          <div className="text-xs text-slate-500 mt-1">Target tetap (Read-Only)</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Rata-rata Sebelum Penyesuaian</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-700 mt-1">
            {avgSebelum.toFixed(2)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Selisih awal: {round2(avgSebelum - avgRapor).toFixed(2)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Rata-rata Setelah Penyesuaian</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
            {avgSetelah.toFixed(2)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Selisih akhir: {round2(avgSetelah - avgRapor).toFixed(2)}
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">
              Perbandingan Rata-rata Nilai per Kelas
            </h3>
            <p className="text-xs text-slate-500">
              Nilai Rapor Asli dibandingkan Nilai Akhir Sebelum dan Setelah Penyesuaian
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={classChartData} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="kelas" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis domain={[60, 100]} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Rapor" name="Nilai Rapor" fill="#0F2342" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Sebelum" name="Sebelum Penyesuaian" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Setelah" name="Setelah Penyesuaian" fill="#15803D" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">
              Distribusi Status Kesesuaian
            </h3>
            <p className="text-xs text-slate-500">
              Proporsi murid sesuai, perlu penyesuaian, dan batas terlampaui
            </p>
          </div>
          <div className="h-56 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusChartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={80}
                  paddingAngle={2}
                >
                  {statusChartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2 mt-2 border-t border-slate-100 pt-3">
            {statusChartData.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-700 font-medium">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.name}
                </span>
                <span className="font-mono tabular-nums font-bold text-slate-900">
                  {item.value} murid
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
