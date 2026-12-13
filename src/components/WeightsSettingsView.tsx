import { useState, useEffect } from 'react';
import Swal from 'sweetalert2';
import { AlertTriangle, CheckCircle2, RotateCcw, Save } from 'lucide-react';
import { WeightConfig } from '../types/grade';
import { DEFAULT_WEIGHTS, validateWeights } from '../utils/calculations';

interface WeightsSettingsViewProps {
  weights: WeightConfig;
  onSaveWeights: (next: WeightConfig) => void;
}

export function WeightsSettingsView({
  weights,
  onSaveWeights,
}: WeightsSettingsViewProps) {
  const [draft, setDraft] = useState<WeightConfig>(weights);

  useEffect(() => {
    setDraft(weights);
  }, [weights]);

  const validation = validateWeights(draft);

  const handleNumber = (key: keyof WeightConfig, val: string) => {
    const n = Number(val);
    setDraft((prev) => ({
      ...prev,
      [key]: Number.isNaN(n) ? 0 : Math.max(0, Math.min(100, n)),
    }));
  };

  const handleSave = () => {
    if (!validation.valid) {
      Swal.fire({
        icon: 'error',
        title: 'Total Bobot Belum 100%',
        html: validation.errors.join('<br/>'),
        confirmButtonColor: '#0F2342',
      });
      return;
    }
    if (!draft.formulaConfirmed) {
      Swal.fire({
        icon: 'warning',
        title: 'Konfirmasi Rumus Diperlukan',
        text: 'Silakan centang persetujuan rumus sebelum menyimpan pengaturan bobot.',
        confirmButtonColor: '#0F2342',
      });
      return;
    }
    onSaveWeights(draft);
  };

  const handleResetDefault = () => {
    setDraft({ ...DEFAULT_WEIGHTS, formulaConfirmed: true });
    onSaveWeights({ ...DEFAULT_WEIGHTS, formulaConfirmed: true });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Formula Transparan */}
      <div className="bg-[#0F2342] text-white rounded-xl p-5 space-y-2.5">
        <div className="text-xs font-semibold text-emerald-300">
          Rumus Transparan SIMAPE PJOK (Aktif Saat Ini)
        </div>
        <div className="font-mono text-xs sm:text-sm leading-relaxed space-y-1">
          <div>
            1. Nilai Kehadiran = [(H×1,00) + (S×0,90) + (I×0,80) + (A×0,00)] / Total Pertemuan × 100
          </div>
          <div>
            2. TPk = (TPk Praktik × {draft.praktikWeight}%) + (TPk Formatif × {draft.formatifWeight}%)
          </div>
          <div>
            3. Rata-rata TP = (TP1×{draft.tp1Weight}%) + (TP2×{draft.tp2Weight}%) + (TP3×{draft.tp3Weight}%) + (TP4×{draft.tp4Weight}%)
          </div>
          <div>
            4. Nilai Akhir = (Rata TP × {draft.tpWeight}%) + (SAS × {draft.sasWeight}%) + (Kehadiran × {draft.kehadiranWeight}%)
          </div>
          <div className="text-sky-200">
            5. TP Target = [Nilai Rapor − (SAS×{(draft.sasWeight / 100).toFixed(2)}) − (Kehadiran×{(draft.kehadiranWeight / 100).toFixed(2)})] / {(draft.tpWeight / 100).toFixed(2)}
          </div>
        </div>
      </div>

      {/* Group 1: Bobot Nilai Akhir */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              A. Bobot Komponen Nilai Akhir (Default: 70% / 20% / 10%)
            </h3>
            <p className="text-xs text-slate-500">Total harus berjumlah tepat 100%</p>
          </div>
          <span
            className={`font-mono text-xs font-bold ${
              Math.abs(validation.mainSum - 100) < 0.01 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            Total: {validation.mainSum}%
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Bobot Nilai TP1–TP4 (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={draft.tpWeight}
              onChange={(e) => handleNumber('tpWeight', e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Bobot Nilai SAS (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={draft.sasWeight}
              onChange={(e) => handleNumber('sasWeight', e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Bobot Kehadiran (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={draft.kehadiranWeight}
              onChange={(e) => handleNumber('kehadiranWeight', e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
            />
          </label>
        </div>
      </div>

      {/* Group 2: Bobot TP1 - TP4 */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              B. Bobot Masing-Masing Tujuan Pembelajaran (Default: 25% × 4)
            </h3>
            <p className="text-xs text-slate-500">Total TP1 + TP2 + TP3 + TP4 harus 100%</p>
          </div>
          <span
            className={`font-mono text-xs font-bold ${
              Math.abs(validation.tpSum - 100) < 0.01 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            Total: {validation.tpSum}%
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {(['tp1Weight', 'tp2Weight', 'tp3Weight', 'tp4Weight'] as const).map((key, idx) => (
            <label key={key} className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Bobot TP{idx + 1} (%)</span>
              <input
                type="number"
                min={0}
                max={100}
                value={draft[key]}
                onChange={(e) => handleNumber(key, e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
              />
            </label>
          ))}
        </div>
      </div>

      {/* Group 3: Bobot Praktik vs Formatif + Ambang Dashboard */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              C. Bobot Praktik & Formatif per TP (Default: 50% / 50%)
            </h3>
            <p className="text-xs text-slate-500">Total Praktik + Formatif harus 100%</p>
          </div>
          <span
            className={`font-mono text-xs font-bold ${
              Math.abs(validation.pfSum - 100) < 0.01 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            Total: {validation.pfSum}%
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Bobot Praktik (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={draft.praktikWeight}
              onChange={(e) => handleNumber('praktikWeight', e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Bobot Formatif (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={draft.formatifWeight}
              onChange={(e) => handleNumber('formatifWeight', e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Batas Kehadiran Rendah (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={draft.batasKehadiranRendah}
              onChange={(e) => handleNumber('batasKehadiranRendah', e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Target TP Minimal (KKTP)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={draft.targetTPMinimal}
              onChange={(e) => handleNumber('targetTPMinimal', e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
            />
          </label>
        </div>
      </div>

      {/* Error Summary & Confirmation */}
      {!validation.valid && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-xs text-red-700 space-y-1">
          <div className="font-bold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" />
            Validasi Bobot Gagal
          </div>
          {validation.errors.map((err, i) => (
            <div key={i}>• {err}</div>
          ))}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={draft.formulaConfirmed}
            onChange={(e) => setDraft((prev) => ({ ...prev, formulaConfirmed: e.target.checked }))}
            className="mt-0.5 rounded border-slate-300 text-[#0F2342] focus:ring-[#0F2342]"
          />
          <span className="text-xs text-slate-700 leading-relaxed">
            Saya sebagai guru PJOK telah membaca dan mengonfirmasi rumus perhitungan bobot nilai serta kehadiran di atas sebelum menjalankan penyesuaian.
          </span>
        </label>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={handleResetDefault}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Default (70/20/10)
          </button>
          <button
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 whitespace-nowrap"
          >
            {validation.valid && draft.formulaConfirmed ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            Simpan & Terapkan Bobot
          </button>
        </div>
      </div>
    </div>
  );
}
