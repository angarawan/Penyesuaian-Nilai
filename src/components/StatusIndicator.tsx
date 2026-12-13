import { AlertTriangle, CheckCircle2, SlidersHorizontal } from 'lucide-react';
import { AnalysisStatus, VisualIndicator } from '../types/grade';

export function AnalysisStatusBadge({ status }: { status: AnalysisStatus }) {
  if (status === 'SESUAI') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>SESUAI</span>
      </span>
    );
  }
  if (status === 'PERLU PENYESUAIAN') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 whitespace-nowrap">
        <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
        <span>PERLU PENYESUAIAN</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 whitespace-nowrap">
      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
      <span>TIDAK DAPAT DISESUAIKAN</span>
    </span>
  );
}

export function IndicatorLabel({ indicator }: { indicator: VisualIndicator }) {
  if (indicator === 'HIJAU') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>Hijau · Tetap</span>
      </span>
    );
  }
  if (indicator === 'BIRU') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 whitespace-nowrap">
        <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
        <span>Biru · Disesuaikan</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 whitespace-nowrap">
      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
      <span>Merah · Periksa Guru</span>
    </span>
  );
}
