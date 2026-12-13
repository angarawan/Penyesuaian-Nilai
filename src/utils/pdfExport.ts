import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  StudentAnalysisResult,
  StudentRecord,
  TP_COMPONENT_KEYS,
  TP_COMPONENT_LABELS,
  WeightConfig,
} from '../types/grade';

export function exportPDFRekap(
  records: StudentRecord[],
  analysesMap: Record<string, StudentAnalysisResult>,
  weights: WeightConfig,
  classFilter?: string
): void {
  const filtered =
    classFilter && classFilter !== 'SEMUA'
      ? records.filter((r) => r.original.kelas === classFilter)
      : records;

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  doc.setFillColor(15, 35, 66);
  doc.rect(0, 0, 297, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text('SIMAPE PJOK – LAPORAN REKAP & PENYESUAIAN NILAI RAPOR', 14, 11);
  doc.setFontSize(9);
  doc.text(
    `Cakupan: ${classFilter && classFilter !== 'SEMUA' ? `Kelas ${classFilter}` : 'Semua Kelas'} | Jumlah Murid: ${filtered.length} | Bobot: TP ${weights.tpWeight}%, SAS ${weights.sasWeight}%, Kehadiran ${weights.kehadiranWeight}%`,
    14,
    18
  );

  const body = filtered.map((r, i) => {
    const a = analysesMap[r.id];
    return [
      i + 1,
      r.original.nama,
      r.original.kelas,
      r.original.nilaiRapor,
      r.original.nilaiSAS,
      `${a.attendance.persentaseKehadiran.toFixed(1)}%`,
      r.adjusted.tp1P,
      r.adjusted.tp1F,
      r.adjusted.tp2P,
      r.adjusted.tp2F,
      r.adjusted.tp3P,
      r.adjusted.tp3F,
      r.adjusted.tp4P,
      r.adjusted.tp4F,
      a.nilaiAkhirAwal.toFixed(2),
      a.nilaiAkhirSekarang.toFixed(2),
      a.status,
    ];
  });

  autoTable(doc, {
    startY: 29,
    head: [
      [
        'No',
        'Nama Murid',
        'Kls',
        'Rapor',
        'SAS',
        'Hadir',
        'TP1-P',
        'TP1-F',
        'TP2-P',
        'TP2-F',
        'TP3-P',
        'TP3-F',
        'TP4-P',
        'TP4-F',
        'Awal',
        'Akhir',
        'Status',
      ],
    ],
    body,
    styles: { fontSize: 7.5, cellPadding: 2 },
    headStyles: { fillColor: [15, 35, 66], textColor: 255 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 10, right: 10 },
  });

  const suffix = classFilter && classFilter !== 'SEMUA' ? `_Kelas_${classFilter}` : '_Semua_Kelas';
  doc.save(`Laporan_SIMAPE_PJOK${suffix}.pdf`);
}

export function exportPDFPerMurid(
  record: StudentRecord,
  analysis: StudentAnalysisResult,
  weights: WeightConfig
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFillColor(15, 35, 66);
  doc.rect(0, 0, 210, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.text('SIMAPE PJOK – LAPORAN ANALISIS INDIVIDU MURID', 14, 11);
  doc.setFontSize(9);
  doc.text(
    `Dicetak: ${new Date().toLocaleString('id-ID')} | Rumus: TP ${weights.tpWeight}% + SAS ${weights.sasWeight}% + Kehadiran ${weights.kehadiranWeight}%`,
    14,
    19
  );

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);
  doc.text(`Nama Murid : ${record.original.nama}`, 14, 36);
  doc.text(`NIS / NISN : ${record.original.nis} / ${record.original.nisn || '-'}`, 14, 42);
  doc.text(`Kelas      : ${record.original.kelas}`, 14, 48);

  doc.text(`Nilai Rapor (Terkunci) : ${record.original.nilaiRapor}`, 115, 36);
  doc.text(`Nilai SAS (Terkunci)   : ${record.original.nilaiSAS}`, 115, 42);
  doc.text(
    `Kehadiran Berbobot     : ${analysis.attendance.persentaseKehadiran.toFixed(2)}% (H:${record.original.hadir} S:${record.original.sakit} I:${record.original.izin} A:${record.original.alpa})`,
    115,
    48
  );

  autoTable(doc, {
    startY: 56,
    head: [['Ringkasan Perhitungan', 'Nilai']],
    body: [
      ['Rata-rata TP Awal', analysis.tpAwal.rataRataTP.toFixed(2)],
      ['Rata-rata TP Setelah Penyesuaian', analysis.tpSekarang.rataRataTP.toFixed(2)],
      ['TP Target Dibutuhkan', analysis.tpTarget !== null ? analysis.tpTarget.toFixed(2) : '-'],
      ['Nilai Akhir Sebelum Penyesuaian', analysis.nilaiAkhirAwal.toFixed(2)],
      ['Nilai Akhir Setelah Penyesuaian', analysis.nilaiAkhirSekarang.toFixed(2)],
      ['Selisih Terhadap Nilai Rapor', analysis.selisihSekarangTerhadapRapor.toFixed(2)],
      ['Status Analisis', analysis.status],
      ['Status Persetujuan Guru', record.isApproved ? 'Disetujui' : 'Menunggu Persetujuan'],
    ],
    styles: { fontSize: 9 },
    headStyles: { fillColor: [21, 128, 61], textColor: 255 },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 130;

  autoTable(doc, {
    startY: finalY + 8,
    head: [['Komponen TP', 'Nilai Asli', 'Setelah Penyesuaian', 'Selisih', 'Keterangan']],
    body: TP_COMPONENT_KEYS.map((k) => {
      const orig = record.original[k];
      const curr = record.adjusted[k];
      const diff = curr - orig;
      return [
        TP_COMPONENT_LABELS[k],
        orig,
        curr,
        diff > 0 ? `+${diff}` : String(diff),
        diff === 0 ? 'Tetap (Hijau)' : 'Disesuaikan (Biru)',
      ];
    }),
    styles: { fontSize: 9 },
    headStyles: { fillColor: [15, 35, 66], textColor: 255 },
  });

  const table2End =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 210;
  doc.setFontSize(8.5);
  const splitReason = doc.splitTextToSize(`Alasan Matematis: ${analysis.mathematicalReason}`, 182);
  doc.text(splitReason, 14, table2End + 10);

  doc.save(`Laporan_Murid_${record.original.nama.replace(/\s+/g, '_')}.pdf`);
}
