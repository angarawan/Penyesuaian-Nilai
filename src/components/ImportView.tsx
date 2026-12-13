import { useState, useRef } from 'react';
import Swal from 'sweetalert2';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  PlayCircle,
  Upload,
} from 'lucide-react';
import { ColumnMapping, StudentRecord } from '../types/grade';
import {
  autoDetectColumnMapping,
  buildRecordsFromMappedRows,
  downloadTemplateExcel,
  FIELD_DEFINITIONS,
  ParsedSheetData,
  parseSpreadsheetFile,
} from '../utils/importExport';

interface ImportViewProps {
  onImportSuccess: (records: StudentRecord[], fileName: string, warnings: string[]) => void;
  onLoadSimulation: () => void;
}

export function ImportView({ onImportSuccess, onLoadSimulation }: ImportViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [parsed, setParsed] = useState<ParsedSheetData | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [mapping, setMapping] = useState<ColumnMapping | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = async (file: File) => {
    try {
      const result = await parseSpreadsheetFile(file);
      if (result.headers.length === 0 || result.rows.length === 0) {
        Swal.fire({
          icon: 'error',
          title: 'File Kosong atau Tidak Terbaca',
          text: 'Pastikan file Excel (.xlsx) atau CSV memiliki baris header dan data murid.',
          confirmButtonColor: '#0F2342',
        });
        return;
      }
      setParsed(result);
      setFileName(file.name);
      setMapping(autoDetectColumnMapping(result.headers));
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal Membaca File',
        text: err instanceof Error ? err.message : 'Format file tidak didukung.',
        confirmButtonColor: '#0F2342',
      });
    }
  };

  const handleSheetChange = (sheetName: string) => {
    if (!parsed) return;
    const sheetData = parsed.allSheets[sheetName];
    if (!sheetData) return;
    setParsed({
      ...parsed,
      activeSheet: sheetName,
      headers: sheetData.headers,
      rows: sheetData.rows,
    });
    setMapping(autoDetectColumnMapping(sheetData.headers));
  };

  const handleConfirmImport = () => {
    if (!parsed || !mapping) return;
    const missingRequired = FIELD_DEFINITIONS.filter((f) => f.required && !mapping[f.key]);
    if (missingRequired.length > 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Pemetaan Kolom Belum Lengkap',
        text: `Kolom wajib berikut belum dipetakan: ${missingRequired
          .map((f) => f.label)
          .join(', ')}.`,
        confirmButtonColor: '#0F2342',
      });
      return;
    }

    const { records, warnings } = buildRecordsFromMappedRows(parsed.rows, mapping);
    if (records.length === 0) {
      Swal.fire({
        icon: 'error',
        title: 'Tidak Ada Baris Valid',
        text: 'Periksa kembali pemetaan kolom Nama Murid dan isi tabel Excel Anda.',
        confirmButtonColor: '#0F2342',
      });
      return;
    }

    onImportSuccess(records, `${fileName} (${parsed.activeSheet})`, warnings);
  };

  const mappedCount = mapping
    ? FIELD_DEFINITIONS.filter((f) => Boolean(mapping[f.key])).length
    : 0;

  return (
    <div className="space-y-6">
      {/* Top Toolbar Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Impor Data Nilai Murid (.xlsx / .csv)
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            File sumber tidak pernah ditimpa. Sistem akan menyimpan salinan data asli secara terkunci (Read-Only).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={downloadTemplateExcel}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Unduh Template Excel
          </button>
          <button
            onClick={onLoadSimulation}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors whitespace-nowrap"
          >
            <PlayCircle className="w-4 h-4" />
            Muat Data Simulasi (12 Murid)
          </button>
        </div>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) handleFile(f);
        }}
        className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
          isDragging
            ? 'border-[#0F2342] bg-blue-50/50'
            : 'border-slate-300 bg-white hover:border-slate-400'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
            e.target.value = '';
          }}
        />
        <div className="w-12 h-12 rounded-xl bg-[#0F2342]/10 text-[#0F2342] flex items-center justify-center mx-auto mb-3">
          <Upload className="w-6 h-6" />
        </div>
        <div className="text-sm font-semibold text-slate-900">
          Seret file Excel (.xlsx) atau CSV ke sini, atau pilih file dari perangkat
        </div>
        <p className="text-xs text-slate-500 mt-1">
          Mendukung file ekspor ulang dari SIMAPE PJOK maupun format tabel nilai sekolah yang beragam
        </p>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#0F2342] rounded-lg hover:bg-[#193663] transition-colors whitespace-nowrap"
        >
          <FileSpreadsheet className="w-4 h-4" />
          Pilih File Excel / CSV
        </button>
      </div>

      {/* Flexible Column Mapping & Preview */}
      {parsed && mapping && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Pemetaan Kolom Fleksibel — {fileName}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                {parsed.rows.length} baris terdeteksi · {mappedCount} dari {FIELD_DEFINITIONS.length} kolom terpetakan otomatis. Mendukung format 2 kolom (R, T) maupun matriks 4 kolom (TP 1–TP 4 berisi huruf R dan T).
              </p>
            </div>
            {parsed.sheetNames.length > 1 && (
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-slate-700" htmlFor="sheet-select">
                  Pilih Sheet:
                </label>
                <select
                  id="sheet-select"
                  value={parsed.activeSheet}
                  onChange={(e) => handleSheetChange(e.target.value)}
                  className="text-xs border border-slate-300 rounded-lg px-3 py-1.5 bg-white text-slate-900"
                >
                  {parsed.sheetNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {FIELD_DEFINITIONS.map((field) => (
              <div
                key={field.key}
                className="flex flex-col gap-1 p-3 bg-slate-50 border border-slate-200 rounded-lg"
              >
                <label className="text-xs font-semibold text-slate-800 flex items-center justify-between">
                  <span>
                    {field.label}
                    {field.required && <span className="text-red-600 ml-1">*</span>}
                  </span>
                  {mapping[field.key] && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  )}
                </label>
                <select
                  value={mapping[field.key]}
                  onChange={(e) =>
                    setMapping({ ...mapping, [field.key]: e.target.value })
                  }
                  className="text-xs border border-slate-300 rounded-md px-2.5 py-1.5 bg-white text-slate-900"
                >
                  <option value="">-- Tidak Dipetakan --</option>
                  {parsed.headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          {/* Preview 5 baris pertama */}
          <div>
            <h4 className="text-xs font-bold text-slate-700 mb-2">
              Pratinjau 5 Baris Pertama Data Terpetakan
            </h4>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2 px-3 text-left">NIS</th>
                    <th className="py-2 px-3 text-left">NISN</th>
                    <th className="py-2 px-3 text-left">Nama Murid</th>
                    <th className="py-2 px-3 text-left">Kelas</th>
                    <th className="py-2 px-3 text-right">Rapor</th>
                    <th className="py-2 px-3 text-right">SAS</th>
                    <th className="py-2 px-3 text-right">H/S/I/A</th>
                    <th className="py-2 px-3 text-right">TP1-P / F</th>
                    <th className="py-2 px-3 text-left">Ketercapaian R / T</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {parsed.rows.slice(0, 5).map((row, idx) => {
                    let previewR = mapping.ketercapaianR
                      ? String(row[mapping.ketercapaianR] ?? '-')
                      : '-';
                    let previewT = mapping.ketercapaianT
                      ? String(row[mapping.ketercapaianT] ?? '-')
                      : '-';
                    (
                      [
                        ['tpRT1', 'TP1'],
                        ['tpRT2', 'TP2'],
                        ['tpRT3', 'TP3'],
                        ['tpRT4', 'TP4'],
                      ] as const
                    ).forEach(([k, lbl]) => {
                      const col = mapping[k];
                      if (!col) return;
                      const val = String(row[col] ?? '').trim().toUpperCase();
                      if (val === 'R') previewR = lbl;
                      if (val === 'T') previewT = lbl;
                    });
                    return (
                      <tr key={idx}>
                        <td className="py-2 px-3">{String(row[mapping.nis] ?? '-')}</td>
                        <td className="py-2 px-3">{mapping.nisn ? String(row[mapping.nisn] ?? '-') : '-'}</td>
                        <td className="py-2 px-3 font-sans font-medium text-slate-800">
                          {String(row[mapping.nama] ?? '-')}
                        </td>
                        <td className="py-2 px-3 font-sans">{String(row[mapping.kelas] ?? '-')}</td>
                        <td className="py-2 px-3 text-right">{String(row[mapping.nilaiRapor] ?? '-')}</td>
                        <td className="py-2 px-3 text-right">{String(row[mapping.nilaiSAS] ?? '-')}</td>
                        <td className="py-2 px-3 text-right">
                          {`${row[mapping.hadir] ?? 0}/${row[mapping.sakit] ?? 0}/${row[mapping.izin] ?? 0}/${row[mapping.alpa] ?? 0}`}
                        </td>
                        <td className="py-2 px-3 text-right">
                          {`${row[mapping.tp1P] ?? '-'} / ${row[mapping.tp1F] ?? '-'}`}
                        </td>
                        <td className="py-2 px-3 text-left text-slate-700">
                          {`R:${previewR || '-'} · T:${previewT || '-'}`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              onClick={() => {
                setParsed(null);
                setMapping(null);
              }}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Batal
            </button>
            <button
              onClick={handleConfirmImport}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors whitespace-nowrap"
            >
              <CheckCircle2 className="w-4 h-4" />
              Verifikasi & Impor {parsed.rows.length} Data Murid
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
