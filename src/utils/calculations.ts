import {
  AdjustableTPValues,
  AnalysisStatus,
  AttendanceSummary,
  ComponentDiff,
  OriginalStudentData,
  StudentAnalysisResult,
  StudentRecord,
  TPBreakdown,
  TPComponentKey,
  TP_COMPONENT_KEYS,
  TP_COMPONENT_LABELS,
  VisualIndicator,
  WeightConfig,
} from '../types/grade';

export const DEFAULT_WEIGHTS: WeightConfig = {
  tpWeight: 70,
  sasWeight: 20,
  kehadiranWeight: 10,
  tp1Weight: 25,
  tp2Weight: 25,
  tp3Weight: 25,
  tp4Weight: 25,
  praktikWeight: 50,
  formatifWeight: 50,
  batasKehadiranRendah: 85,
  targetTPMinimal: 75,
  formulaConfirmed: true,
};

export const ATTENDANCE_WEIGHTS = {
  H: 1.0,
  S: 0.9,
  I: 0.8,
  A: 0.0,
} as const;

export function round2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function clampScore(val: number): number {
  return Math.max(0, Math.min(100, Math.round(val)));
}

export function validateWeights(w: WeightConfig): {
  valid: boolean;
  errors: string[];
  mainSum: number;
  tpSum: number;
  pfSum: number;
} {
  const mainSum = round2(w.tpWeight + w.sasWeight + w.kehadiranWeight);
  const tpSum = round2(w.tp1Weight + w.tp2Weight + w.tp3Weight + w.tp4Weight);
  const pfSum = round2(w.praktikWeight + w.formatifWeight);
  const errors: string[] = [];

  if (Math.abs(mainSum - 100) > 0.01) {
    errors.push(`Total bobot Komponen Akhir (TP + SAS + Kehadiran) harus 100% (saat ini ${mainSum}%).`);
  }
  if (Math.abs(tpSum - 100) > 0.01) {
    errors.push(`Total bobot TP1 + TP2 + TP3 + TP4 harus 100% (saat ini ${tpSum}%).`);
  }
  if (Math.abs(pfSum - 100) > 0.01) {
    errors.push(`Total bobot Praktik + Formatif harus 100% (saat ini ${pfSum}%).`);
  }
  if (w.tpWeight <= 0) {
    errors.push('Bobot Nilai TP1–TP4 harus lebih besar dari 0% agar penyesuaian balik dapat dihitung.');
  }

  return {
    valid: errors.length === 0,
    errors,
    mainSum,
    tpSum,
    pfSum,
  };
}

/**
 * Rumus Bobot Kehadiran:
 * Bobot Kehadiran = (H × 1,00) + (S × 0,90) + (I × 0,80) + (A × 0,00)
 * Persentase Kehadiran Berbobot = (Total Bobot Kehadiran / Total Pertemuan) × 100
 */
export function calculateAttendance(
  hadir: number,
  sakit: number,
  izin: number,
  alpa: number
): AttendanceSummary {
  const h = Math.max(0, Number(hadir) || 0);
  const s = Math.max(0, Number(sakit) || 0);
  const i = Math.max(0, Number(izin) || 0);
  const a = Math.max(0, Number(alpa) || 0);
  const totalPertemuan = h + s + i + a;
  const bobotKehadiran =
    h * ATTENDANCE_WEIGHTS.H +
    s * ATTENDANCE_WEIGHTS.S +
    i * ATTENDANCE_WEIGHTS.I +
    a * ATTENDANCE_WEIGHTS.A;
  const persentaseKehadiran =
    totalPertemuan > 0 ? (bobotKehadiran / totalPertemuan) * 100 : 0;

  return {
    totalPertemuan,
    bobotKehadiran: round2(bobotKehadiran),
    persentaseKehadiran: round2(persentaseKehadiran),
  };
}

export function extractTPValues(
  data: Pick<
    OriginalStudentData,
    'tp1P' | 'tp1F' | 'tp2P' | 'tp2F' | 'tp3P' | 'tp3F' | 'tp4P' | 'tp4F'
  >
): AdjustableTPValues {
  return {
    tp1P: data.tp1P,
    tp1F: data.tp1F,
    tp2P: data.tp2P,
    tp2F: data.tp2F,
    tp3P: data.tp3P,
    tp3F: data.tp3F,
    tp4P: data.tp4P,
    tp4F: data.tp4F,
  };
}

export function calculateTPBreakdown(
  vals: AdjustableTPValues,
  weights: WeightConfig,
  attendancePct: number
): TPBreakdown {
  const wP = weights.praktikWeight / 100;
  const wF = weights.formatifWeight / 100;
  const w1 = weights.tp1Weight / 100;
  const w2 = weights.tp2Weight / 100;
  const w3 = weights.tp3Weight / 100;
  const w4 = weights.tp4Weight / 100;

  const tp1 = vals.tp1P * wP + vals.tp1F * wF;
  const tp2 = vals.tp2P * wP + vals.tp2F * wF;
  const tp3 = vals.tp3P * wP + vals.tp3F * wF;
  const tp4 = vals.tp4P * wP + vals.tp4F * wF;

  const rataRataTP = tp1 * w1 + tp2 * w2 + tp3 * w3 + tp4 * w4;
  const factor = attendancePct / 100;

  return {
    tp1: round2(tp1),
    tp2: round2(tp2),
    tp3: round2(tp3),
    tp4: round2(tp4),
    rataRataTP: round2(rataRataTP),
    tp1DenganKehadiran: round2(tp1 * factor),
    tp2DenganKehadiran: round2(tp2 * factor),
    tp3DenganKehadiran: round2(tp3 * factor),
    tp4DenganKehadiran: round2(tp4 * factor),
    rataRataTPDenganKehadiran: round2(rataRataTP * factor),
  };
}

export function calculateFinalScore(
  rataRataTP: number,
  nilaiSAS: number,
  attendancePct: number,
  weights: WeightConfig
): number {
  const score =
    rataRataTP * (weights.tpWeight / 100) +
    nilaiSAS * (weights.sasWeight / 100) +
    attendancePct * (weights.kehadiranWeight / 100);
  return round2(score);
}

/**
 * Reverse Calculation:
 * TP Target = [Nilai Rapor - (SAS × wSAS) - (Kehadiran × wKehadiran)] / wTP
 */
export function calculateTPTarget(
  nilaiRapor: number,
  nilaiSAS: number,
  attendancePct: number,
  weights: WeightConfig
): { tpTarget: number | null; isFeasibleInRange: boolean; reason: string } {
  const wTP = weights.tpWeight / 100;
  const wSAS = weights.sasWeight / 100;
  const wKeh = weights.kehadiranWeight / 100;

  if (wTP <= 0) {
    return {
      tpTarget: null,
      isFeasibleInRange: false,
      reason: 'Bobot Nilai TP adalah 0%, sehingga rata-rata TP tidak dapat memengaruhi Nilai Akhir.',
    };
  }

  const rawTarget = (nilaiRapor - nilaiSAS * wSAS - attendancePct * wKeh) / wTP;
  const tpTarget = round2(rawTarget);

  if (rawTarget < -0.001) {
    return {
      tpTarget,
      isFeasibleInRange: false,
      reason: `TP Target (${tpTarget.toFixed(2)}) berada di bawah batas minimum 0 karena kontribusi SAS (${nilaiSAS}) dan Kehadiran (${attendancePct.toFixed(2)}%) sudah melampaui Nilai Rapor (${nilaiRapor}).`,
    };
  }

  if (rawTarget > 100.001) {
    return {
      tpTarget,
      isFeasibleInRange: false,
      reason: `TP Target (${tpTarget.toFixed(2)}) melebihi batas maksimum 100 karena Nilai SAS (${nilaiSAS}) dan Kehadiran (${attendancePct.toFixed(2)}%) terlalu rendah untuk mencapai Nilai Rapor (${nilaiRapor}).`,
    };
  }

  return {
    tpTarget: Math.max(0, Math.min(100, tpTarget)),
    isFeasibleInRange: true,
    reason: `TP Target sebesar ${Math.max(0, Math.min(100, tpTarget)).toFixed(2)} berada dalam rentang valid 0–100.`,
  };
}

function getComponentWeightsVector(weights: WeightConfig): number[] {
  const wP = weights.praktikWeight / 100;
  const wF = weights.formatifWeight / 100;
  const wTPs = [
    weights.tp1Weight / 100,
    weights.tp2Weight / 100,
    weights.tp3Weight / 100,
    weights.tp4Weight / 100,
  ];
  return [
    wTPs[0] * wP,
    wTPs[0] * wF,
    wTPs[1] * wP,
    wTPs[1] * wF,
    wTPs[2] * wP,
    wTPs[2] * wF,
    wTPs[3] * wP,
    wTPs[3] * wF,
  ];
}

export function parseTPIndex(label: string | undefined): 0 | 1 | 2 | 3 | null {
  if (!label) return null;
  const norm = label.toUpperCase().replace(/\s+/g, '');
  if (norm === 'TP1' || norm === '1') return 0;
  if (norm === 'TP2' || norm === '2') return 1;
  if (norm === 'TP3' || norm === '3') return 2;
  if (norm === 'TP4' || norm === '4') return 3;
  return null;
}

/**
 * Optimasi Kuadrat Terkecil Terbatas (Constrained Least Squares + Integer Refinement)
 * Tujuan: Meminimalkan sum((x_i - x0_i)^2) dengan kendala:
 *   1. x_i bilangan bulat dalam [0, 100]
 *   2. Rata-rata TP(x) mendekati TP Target sehingga Nilai Akhir == Nilai Rapor (selisih <= 0.50, idealnya <= 0.05)
 *   3. Urutan Ketercapaian TP: R tetap menjadi TP terendah dan T tetap menjadi TP tertinggi
 */
export function optimizeTPComponents(
  original: AdjustableTPValues,
  nilaiRapor: number,
  nilaiSAS: number,
  attendancePct: number,
  weights: WeightConfig,
  lockedR?: string,
  lockedT?: string
): {
  proposed: AdjustableTPValues;
  tpTarget: number | null;
  isFeasible: boolean;
  reason: string;
  projectedFinal: number;
} {
  const targetInfo = calculateTPTarget(nilaiRapor, nilaiSAS, attendancePct, weights);
  const origVec = TP_COMPONENT_KEYS.map((k) => clampScore(original[k]));
  const c = getComponentWeightsVector(weights);
  const wP = weights.praktikWeight / 100;
  const wF = weights.formatifWeight / 100;

  const rIdx = parseTPIndex(lockedR);
  const tIdx = parseTPIndex(lockedT);

  const evalAvgTP = (vec: number[]) => vec.reduce((acc, v, idx) => acc + v * c[idx], 0);
  const evalTP4 = (vec: number[]): [number, number, number, number] => [
    vec[0] * wP + vec[1] * wF,
    vec[2] * wP + vec[3] * wF,
    vec[4] * wP + vec[5] * wF,
    vec[6] * wP + vec[7] * wF,
  ];
  const origAvgTP = evalAvgTP(origVec);
  const origFinal = calculateFinalScore(origAvgTP, nilaiSAS, attendancePct, weights);

  // Jika sudah sangat cocok dengan nilai rapor (selisih <= 0.05), pertahankan nilai asli
  if (Math.abs(origFinal - nilaiRapor) <= 0.05) {
    return {
      proposed: { ...original },
      tpTarget: targetInfo.tpTarget,
      isFeasible: true,
      reason: 'Nilai Akhir awal sudah sesuai dengan Nilai Rapor (selisih ≤ 0,05). Tidak ada komponen yang diubah.',
      projectedFinal: origFinal,
    };
  }

  if (!targetInfo.isFeasibleInRange || targetInfo.tpTarget === null) {
    return {
      proposed: { ...original },
      tpTarget: targetInfo.tpTarget,
      isFeasible: false,
      reason: targetInfo.reason,
      projectedFinal: origFinal,
    };
  }

  const tpTarget = targetInfo.tpTarget;

  // Langkah 1: Pencarian biner nilai pengali Lagrange (lambda) untuk solusi kontinu optimal:
  // x_i*(lambda) = clamp(x0_i + lambda * c_i, 0, 100)
  let low = -5000;
  let high = 5000;
  for (let iter = 0; iter < 70; iter++) {
    const mid = (low + high) / 2;
    const sum = origVec.reduce((acc, x0, i) => {
      const xi = Math.max(0, Math.min(100, x0 + mid * c[i]));
      return acc + c[i] * xi;
    }, 0);
    if (sum < tpTarget) {
      low = mid;
    } else {
      high = mid;
    }
  }
  const lambda = (low + high) / 2;
  const continuous = origVec.map((x0, i) => Math.max(0, Math.min(100, x0 + lambda * c[i])));

  // Langkah 2: Pembulatan awal ke bilangan bulat dalam [0, 100]
  const intVec = continuous.map((v) => clampScore(v));

  const getFinalFromVec = (vec: number[]) => {
    const avgTP = evalAvgTP(vec);
    return (
      avgTP * (weights.tpWeight / 100) +
      nilaiSAS * (weights.sasWeight / 100) +
      attendancePct * (weights.kehadiranWeight / 100)
    );
  };

  const getSquaredError = (vec: number[]) =>
    vec.reduce((acc, v, i) => acc + (v - origVec[i]) * (v - origVec[i]), 0);

  // Penalti pelanggaran urutan R (terendah) & T (tertinggi)
  const getRTPenalty = (vec: number[]) => {
    if (rIdx === null && tIdx === null) return 0;
    const tps = evalTP4(vec);
    let penalty = 0;
    for (let j = 0; j < 4; j++) {
      if (rIdx !== null && j !== rIdx && tps[rIdx] > tps[j]) {
        penalty += tps[rIdx] - tps[j];
      }
      if (tIdx !== null && j !== tIdx && tps[tIdx] < tps[j]) {
        penalty += tps[j] - tps[tIdx];
      }
    }
    return penalty;
  };

  // Langkah 3: Penyempurnaan koordinat bilangan bulat (Integer Coordinate Descent)
  // Prioritas 1: Mempertahankan urutan R (terendah) & T (tertinggi)
  // Prioritas 2: Meminimalkan selisih terhadap Nilai Rapor
  // Prioritas 3: Meminimalkan jumlah kuadrat selisih dari nilai asli
  for (let step = 0; step < 48; step++) {
    const currentPenalty = getRTPenalty(intVec);
    const currentFinal = getFinalFromVec(intVec);
    const currentGap = Math.abs(currentFinal - nilaiRapor);
    const currentSqErr = getSquaredError(intVec);

    if (currentPenalty <= 1e-6 && currentGap <= 0.001) break;

    let bestIdx = -1;
    let bestDir = 0;
    let bestPenalty = currentPenalty;
    let bestGap = currentGap;
    let bestSqErr = currentSqErr;

    for (let i = 0; i < 8; i++) {
      if (c[i] <= 0) continue;
      for (const dir of [-1, 1]) {
        const nextVal = intVec[i] + dir;
        if (nextVal < 0 || nextVal > 100) continue;
        intVec[i] = nextVal;
        const candPenalty = getRTPenalty(intVec);
        const candGap = Math.abs(getFinalFromVec(intVec) - nilaiRapor);
        const candSqErr = getSquaredError(intVec);
        intVec[i] = nextVal - dir;

        const betterPenalty = candPenalty < bestPenalty - 1e-6;
        const samePenalty = Math.abs(candPenalty - bestPenalty) <= 1e-6;
        const improvesGap = samePenalty && candGap < bestGap - 1e-6;
        const equalGapBetterL2 =
          samePenalty && Math.abs(candGap - bestGap) <= 1e-6 && candSqErr < bestSqErr;

        if (betterPenalty || improvesGap || equalGapBetterL2) {
          bestIdx = i;
          bestDir = dir;
          bestPenalty = candPenalty;
          bestGap = candGap;
          bestSqErr = candSqErr;
        }
      }
    }

    if (bestIdx === -1) break;
    intVec[bestIdx] += bestDir;
  }

  const proposed: AdjustableTPValues = {
    tp1P: intVec[0],
    tp1F: intVec[1],
    tp2P: intVec[2],
    tp2F: intVec[3],
    tp3P: intVec[4],
    tp3F: intVec[5],
    tp4P: intVec[6],
    tp4F: intVec[7],
  };

  const projectedFinal = round2(getFinalFromVec(intVec));
  const finalGap = Math.abs(projectedFinal - nilaiRapor);
  const finalRTPenalty = getRTPenalty(intVec);

  // Periksa apakah target atau urutan R/T gagal dicapai secara wajar
  if (finalGap > 0.51 || finalRTPenalty > 1e-6) {
    return {
      proposed: { ...original },
      tpTarget,
      isFeasible: false,
      reason:
        finalRTPenalty > 1e-6
          ? `Target Nilai Rapor (${nilaiRapor}) tidak dapat dicapai dalam batas 0–100 tanpa membalikkan urutan ketercapaian TP Terendah (R: ${lockedR}) dan Tertinggi (T: ${lockedT}).`
          : `Target Nilai Rapor (${nilaiRapor}) tidak dapat dicapai secara wajar dalam rentang bulat 0–100 (selisih terbaik masih ${finalGap.toFixed(2)}).`,
      projectedFinal: origFinal,
    };
  }

  const deltas = intVec.map((v, i) => v - origVec[i]);
  const changedCount = deltas.filter((d) => d !== 0).length;
  const directionText =
    projectedFinal > origFinal
      ? 'dinaikkan secara proporsional'
      : 'diturunkan secara proporsional';

  const rtNote =
    rIdx !== null || tIdx !== null
      ? ` Posisi TP terendah (R: ${lockedR || '-'}) dan tertinggi (T: ${lockedT || '-'}) tetap dipertahankan.`
      : '';

  const reason =
    changedCount === 0
      ? 'Nilai Akhir awal sudah berada pada jarak terdekat yang memungkinkan terhadap Nilai Rapor.'
      : `Untuk mencapai TP Target ${tpTarget.toFixed(2)} (Rapor ${nilaiRapor}), ${changedCount} komponen TP ${directionText} menggunakan optimasi kuadrat terkecil sehingga total kuadrat selisih minimal dan karakter kemampuan antar-TP tetap terjaga.${rtNote}`;

  return {
    proposed,
    tpTarget,
    isFeasible: true,
    reason,
    projectedFinal,
  };
}

export function analyzeStudent(
  record: StudentRecord,
  weights: WeightConfig
): StudentAnalysisResult {
  const { original, adjusted } = record;
  const attendance = calculateAttendance(
    original.hadir,
    original.sakit,
    original.izin,
    original.alpa
  );

  const origTPVals = extractTPValues(original);
  const tpAwal = calculateTPBreakdown(origTPVals, weights, attendance.persentaseKehadiran);
  const tpSekarang = calculateTPBreakdown(adjusted, weights, attendance.persentaseKehadiran);

  const nilaiAkhirAwal = calculateFinalScore(
    tpAwal.rataRataTP,
    original.nilaiSAS,
    attendance.persentaseKehadiran,
    weights
  );
  const nilaiAkhirSekarang = calculateFinalScore(
    tpSekarang.rataRataTP,
    original.nilaiSAS,
    attendance.persentaseKehadiran,
    weights
  );

  const opt = optimizeTPComponents(
    origTPVals,
    original.nilaiRapor,
    original.nilaiSAS,
    attendance.persentaseKehadiran,
    weights,
    original.ketercapaianR,
    original.ketercapaianT
  );

  const selisihAwalTerhadapRapor = round2(nilaiAkhirAwal - original.nilaiRapor);
  const selisihSekarangTerhadapRapor = round2(nilaiAkhirSekarang - original.nilaiRapor);
  const selisihProyeksiTerhadapRapor = round2(opt.projectedFinal - original.nilaiRapor);

  // Tentukan status berdasarkan kondisi sekarang vs nilai rapor
  let status: AnalysisStatus;
  let indicator: VisualIndicator;

  if (!opt.isFeasible) {
    status = 'TIDAK DAPAT DISESUAIKAN';
    indicator = 'MERAH';
  } else if (Math.abs(selisihSekarangTerhadapRapor) <= 0.5 && hasAnyComponentChanged(origTPVals, adjusted)) {
    // Sudah disesuaikan dan sesuai rapor
    status = 'SESUAI';
    indicator = 'BIRU';
  } else if (Math.abs(selisihSekarangTerhadapRapor) <= 0.05) {
    status = 'SESUAI';
    indicator = 'HIJAU';
  } else if (Math.abs(selisihSekarangTerhadapRapor) <= 0.5 && Math.abs(selisihProyeksiTerhadapRapor) >= Math.abs(selisihSekarangTerhadapRapor)) {
    status = 'SESUAI';
    indicator = hasAnyComponentChanged(origTPVals, adjusted) ? 'BIRU' : 'HIJAU';
  } else {
    status = 'PERLU PENYESUAIAN';
    indicator = hasAnyComponentChanged(origTPVals, adjusted) ? 'BIRU' : 'BIRU';
  }

  let totalSquaredDelta = 0;
  let totalAbsoluteDelta = 0;

  const componentDiffs: ComponentDiff[] = TP_COMPONENT_KEYS.map((key) => {
    const origVal = origTPVals[key];
    const currVal = adjusted[key];
    const propVal = opt.proposed[key];
    const delta = currVal - origVal;
    totalSquaredDelta += (propVal - origVal) * (propVal - origVal);
    totalAbsoluteDelta += Math.abs(propVal - origVal);

    let compIndicator: VisualIndicator = 'HIJAU';
    if (!opt.isFeasible) {
      compIndicator = 'MERAH';
    } else if (delta !== 0 || propVal !== origVal) {
      compIndicator = 'BIRU';
    }

    return {
      key,
      label: TP_COMPONENT_LABELS[key],
      original: origVal,
      current: currVal,
      proposed: propVal,
      deltaFromOriginal: delta,
      indicator: compIndicator,
    };
  });

  const isBelowTPTarget = tpSekarang.rataRataTP < weights.targetTPMinimal;
  const isLowAttendance = attendance.persentaseKehadiran < weights.batasKehadiranRendah;

  return {
    studentId: record.id,
    attendance,
    tpAwal,
    tpSekarang,
    tpTarget: opt.tpTarget,
    isTargetFeasible: opt.isFeasible,
    nilaiAkhirAwal,
    nilaiAkhirSekarang,
    nilaiAkhirProyeksi: opt.projectedFinal,
    selisihAwalTerhadapRapor,
    selisihSekarangTerhadapRapor,
    selisihProyeksiTerhadapRapor,
    status,
    indicator,
    proposedValues: opt.proposed,
    totalSquaredDelta,
    totalAbsoluteDelta,
    mathematicalReason: record.adjustmentNote || opt.reason,
    isBelowTPTarget,
    isLowAttendance,
    componentDiffs,
  };
}

export function hasAnyComponentChanged(a: AdjustableTPValues, b: AdjustableTPValues): boolean {
  return TP_COMPONENT_KEYS.some((k) => a[k] !== b[k]);
}
