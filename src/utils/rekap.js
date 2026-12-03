// Logika kategori & tampilan status rekap kehadiran.
// Status yang tersimpan (hasil scan/manual) adalah sumber kebenaran;
// jam hanya dipakai sebagai fallback untuk record lama tanpa status.

export function getCategory(r) {
  const s = (r.status || '').toLowerCase();
  if (s === 'sakit') return 'sakit';
  if (s === 'izin') return 'izin';
  if (s === 'alpa' || s === 'alpha') return 'alpha';
  return 'hadir';
}

export function getDisplayStatus(r, jamTerlambat = '07:30') {
  const s = (r.status || '').toLowerCase();
  if (s === 'sakit') return 'Sakit';
  if (s === 'izin') return 'Izin';
  if (s === 'alpa' || s === 'alpha') return 'Alpha';
  if (s === 'terlambat') return 'Terlambat';
  if (s === 'tepat waktu') return 'Tepat Waktu';

  const t = (r.time || '').replace('.', ':');
  return t && t > jamTerlambat ? 'Terlambat' : 'Tepat Waktu';
}

// Gabungkan catatan absensi dengan seluruh murid pada tanggal/kelas terpilih.
// Murid yang belum punya catatan tetap tampil sebagai Alpha.
export function mergeRecapRows(records, students, { date, kelas } = {}) {
  const seen = new Set(records.map(r => String(r.studentId)));
  const absent = (students || [])
    .filter(s => !kelas || String(s.kelas || '').toLowerCase() === kelas.toLowerCase())
    .filter(s => !seen.has(String(s.id)))
    .map(s => ({
      id: `absent-${s.id}`,
      studentId: s.id,
      studentName: s.name,
      kelas: s.kelas,
      status: 'Alpha',
      time: '',
      method: 'auto_alpha',
      confidence: null,
      photo: null,
      date,
      synthetic: true,
    }));
  return [...records, ...absent];
}
