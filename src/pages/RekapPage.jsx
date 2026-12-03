import { useEffect, useState } from 'react';
import { ClipboardList, Filter, FileSpreadsheet, Loader, Plus, X } from 'lucide-react';
import {
  getAttendance, getStudents, getSummary, getSettings,
  recordAttendance, updateAttendanceStatus
} from '../api';
import { exportExcel } from '../utils/exportExcel';
import { getCategory, getDisplayStatus, mergeRecapRows } from '../utils/rekap';
import toast from 'react-hot-toast';

function today() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
}

export default function RekapPage() {
  const [date, setDate]                 = useState(today());
  const [kelas, setKelas]               = useState('');
  const [statusFilter, setStatusFilter] = useState(''); // '' | 'hadir' | 'sakit' | 'izin' | 'alpha'
  const [records, setRecords]           = useState([]);
  const [students, setStudents]         = useState([]);
  const [kelasList, setKelasList]       = useState([]);
  const [exporting, setExporting]       = useState(false);
  const [settings, setSettings]         = useState({ jamTerlambat: '07:30', jamPulang: '14:00', schoolName: 'AbsenSI' });

  // Form Input Manual Sakit / Izin / Alpha
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualStudentId, setManualStudentId] = useState('');
  const [manualStatus, setManualStatus] = useState('Sakit');
  const [savingManual, setSavingManual] = useState(false);

  useEffect(() => {
    getStudents().then(s => {
      const list = Array.isArray(s) ? s : [];
      setStudents(list);
      setKelasList([...new Set(list.map(x => x.kelas).filter(Boolean))]);
    });
    getSettings().then(s => {
      if (s) setSettings(prev => ({ ...prev, ...s }));
    }).catch(() => {});
  }, []);

  useEffect(() => { fetchData(); }, [date, kelas]);

  async function fetchData() {
    try { setRecords(await getAttendance(date, kelas)); } catch {}
  }

  const allRows = mergeRecapRows(records, students, { date, kelas });

  const filteredRecords = allRows.filter(r => {
    if (!statusFilter) return true;
    return getCategory(r) === statusFilter;
  });

  const countHadir = allRows.filter(r => getCategory(r) === 'hadir').length;
  const countSakit = allRows.filter(r => getCategory(r) === 'sakit').length;
  const countIzin  = allRows.filter(r => getCategory(r) === 'izin').length;
  const countAlpha = allRows.filter(r => getCategory(r) === 'alpha').length;

  async function handleSaveManual(e) {
    e.preventDefault();
    if (!manualStudentId) return toast.error('Pilih murid terlebih dahulu');
    const targetStu = students.find(s => String(s.id) === String(manualStudentId));
    if (!targetStu) return toast.error('Data murid tidak ditemukan');

    setSavingManual(true);
    try {
      await recordAttendance({
        studentId: targetStu.id,
        studentName: targetStu.name,
        kelas: targetStu.kelas,
        method: 'manual',
        status: manualStatus,
        date,
      });
      toast.success(`Status ${targetStu.name} dicatat sebagai ${manualStatus}`);
      setManualStudentId('');
      setShowManualForm(false);
      fetchData();
    } catch (err) {
      if (err.code === 'ALREADY' && err.record?.id) {
        try {
          await updateAttendanceStatus(err.record.id, manualStatus);
          toast.success(`Status ${targetStu.name} diperbarui menjadi ${manualStatus}`);
          setManualStudentId('');
          setShowManualForm(false);
          fetchData();
        } catch {
          toast.error('Gagal memperbarui status');
        }
      } else {
        toast.error(err.message || 'Gagal mencatat status');
      }
    }
    setSavingManual(false);
  }

  async function handleInlineStatusChange(row, newStatus) {
    try {
      if (row.synthetic) {
        // Murid tanpa catatan absensi: buat catatan baru, bukan update id rekap.
        await recordAttendance({
          studentId: row.studentId,
          studentName: row.studentName,
          kelas: row.kelas,
          method: 'manual',
          status: newStatus,
          date,
        });
      } else {
        await updateAttendanceStatus(row.id, newStatus);
      }
      toast.success(`Status diperbarui menjadi ${newStatus}`);
      fetchData();
    } catch {
      toast.error('Gagal memperbarui status');
    }
  }

  async function handleExportExcel() {
    if (filteredRecords.length === 0) return toast.error('Tidak ada data untuk diekspor');
    setExporting(true);
    const tid = toast.loading('Menyiapkan file Excel...');
    try {
      const [summary, allRecords, sett] = await Promise.all([
        getSummary(),
        getAttendance(),
        getSettings().catch(() => null),
      ]);
      await exportExcel({ records: filteredRecords, summary, allRecords, date, kelas, settings: sett });
      toast.success('✅ File Excel berhasil diunduh!', { id: tid });
    } catch (e) {
      console.error(e);
      toast.error('Gagal mengekspor: ' + e.message, { id: tid });
    }
    setExporting(false);
  }

  const availableStudents = students.filter(s => !kelas || (s.kelas || '').toLowerCase() === kelas.toLowerCase());

  return (
    <div className="page">
      <div className="page-header d-flex align-items-start justify-content-between flex-wrap" style={{ gap: 12 }}>
        <div>
          <h1><ClipboardList size={28} /> Rekap Kehadiran</h1>
          <p className="page-desc">Filter status kehadiran (Hadir, Sakit, Izin, Alpha), kelola keterangan, dan ekspor ke Excel.</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setShowManualForm(v => !v)}
        >
          {showManualForm ? <><X size={16} className="mr-1" /> Tutup</> : <><Plus size={16} className="mr-1" /> Input Sakit / Izin / Alpha</>}
        </button>
      </div>

      {/* Form Input Manual Sakit / Izin / Alpha */}
      {showManualForm && (
        <div className="card card-primary card-outline mb-4">
          <div className="card-header">
            <h3 className="card-title font-weight-bold">Catat Keterangan Kehadiran ({date})</h3>
          </div>
          <div className="card-body">
            <form onSubmit={handleSaveManual} className="d-flex flex-wrap align-items-end" style={{ gap: 12 }}>
              <div className="form-group mb-0" style={{ flex: 2, minWidth: 220 }}>
                <label>Pilih Murid *</label>
                <select
                  className="form-input"
                  value={manualStudentId}
                  onChange={e => setManualStudentId(e.target.value)}
                  required
                >
                  <option value="">— Pilih Murid —</option>
                  {availableStudents.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.kelas || '-'} · NIS {s.studentId})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group mb-0" style={{ flex: 1, minWidth: 160 }}>
                <label>Status Kehadiran *</label>
                <select
                  className="form-input"
                  value={manualStatus}
                  onChange={e => setManualStatus(e.target.value)}
                >
                  <option value="Tepat Waktu">Hadir (Tepat Waktu)</option>
                  <option value="Sakit">Sakit</option>
                  <option value="Izin">Izin</option>
                  <option value="Alpha">Alpha</option>
                </select>
              </div>
              <button type="submit" className="btn btn-primary" disabled={savingManual}>
                {savingManual ? 'Menyimpan...' : 'Simpan Status'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="filter-bar">
        <Filter size={18} className="filter-icon" />
        <input
          type="date"
          className="form-input filter-date"
          value={date}
          onChange={e => setDate(e.target.value)}
        />
        <select
          className="form-input filter-select"
          value={kelas}
          onChange={e => setKelas(e.target.value)}
        >
          <option value="">Semua Kelas</option>
          {kelasList.map(k => <option key={k} value={k}>{k}</option>)}
        </select>
        <select
          className="form-input filter-select"
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
        >
          <option value="">Semua Status</option>
          <option value="hadir">Hadir ({countHadir})</option>
          <option value="sakit">Sakit ({countSakit})</option>
          <option value="izin">Izin ({countIzin})</option>
          <option value="alpha">Alpha ({countAlpha})</option>
        </select>
        <div className="export-group">
          <button
            className="btn btn-excel"
            onClick={handleExportExcel}
            disabled={filteredRecords.length === 0 || exporting}
          >
            {exporting
              ? <><Loader size={16} className="spin" /> Mengekspor...</>
              : <><FileSpreadsheet size={16} /> Export Excel</>}
          </button>
        </div>
      </div>

      {/* Stat cards filter cepat */}
      <div className="rekap-stats">
        <div
          className="rekap-stat-card"
          onClick={() => setStatusFilter(statusFilter === 'hadir' ? '' : 'hadir')}
          style={{ cursor: 'pointer', border: statusFilter === 'hadir' ? '2px solid #16a34a' : undefined }}
        >
          <div className="rekap-stat-val" style={{ color: '#16a34a' }}>{countHadir}</div>
          <div className="rekap-stat-label">Hadir</div>
        </div>
        <div
          className="rekap-stat-card"
          onClick={() => setStatusFilter(statusFilter === 'sakit' ? '' : 'sakit')}
          style={{ cursor: 'pointer', border: statusFilter === 'sakit' ? '2px solid #0284c7' : undefined }}
        >
          <div className="rekap-stat-val" style={{ color: '#0284c7' }}>{countSakit}</div>
          <div className="rekap-stat-label">Sakit</div>
        </div>
        <div
          className="rekap-stat-card"
          onClick={() => setStatusFilter(statusFilter === 'izin' ? '' : 'izin')}
          style={{ cursor: 'pointer', border: statusFilter === 'izin' ? '2px solid #7c3aed' : undefined }}
        >
          <div className="rekap-stat-val" style={{ color: '#7c3aed' }}>{countIzin}</div>
          <div className="rekap-stat-label">Izin</div>
        </div>
        <div
          className="rekap-stat-card"
          onClick={() => setStatusFilter(statusFilter === 'alpha' ? '' : 'alpha')}
          style={{ cursor: 'pointer', border: statusFilter === 'alpha' ? '2px solid #dc2626' : undefined }}
        >
          <div className="rekap-stat-val" style={{ color: '#dc2626' }}>{countAlpha}</div>
          <div className="rekap-stat-label">Alpha</div>
        </div>
      </div>

      {/* Tabel */}
      <div className="table-wrap">
        {filteredRecords.length === 0 ? (
          <div className="empty-state">
            <FileSpreadsheet size={40} style={{ opacity: 0.3, marginBottom: 12 }} />
            <div>Tidak ada data kehadiran untuk filter ini</div>
          </div>
        ) : (
          <>
            <div className="table-info">
              <span>Menampilkan {filteredRecords.length} data</span>
              <span className="tinfo-sep">·</span>
              <span>{new Date(date).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
              {kelas && <><span className="tinfo-sep">·</span><span>Kelas {kelas}</span></>}
              {statusFilter && <><span className="tinfo-sep">·</span><span>Status: <strong style={{ textTransform: 'capitalize' }}>{statusFilter}</strong></span></>}
            </div>
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Foto</th>
                  <th>Nama Murid</th>
                  <th>NIS</th>
                  <th>Kelas</th>
                  <th>Metode</th>
                  <th>Waktu</th>
                  <th>Confidence</th>
                  <th className="text-center">Status Kehadiran</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((r, i) => {
                  const displayStatus = getDisplayStatus(r, settings.jamTerlambat);
                  const cat = getCategory(r);
                  return (
                    <tr key={r.id}>
                      <td className="text-center text-sm text-muted">{i + 1}</td>
                      <td>
                        {r.photo
                          ? <img src={r.photo} alt="" className="thumb" />
                          : <div className="thumb-placeholder">{r.studentName?.[0]}</div>}
                      </td>
                      <td className="fw">{r.studentName}</td>
                      <td className="text-muted">{r.studentId}</td>
                      <td><span className="chip">{r.kelas || '—'}</span></td>
                      <td>
                        {r.synthetic ? (
                          <span className="badge badge-light border px-2 py-1">— Tidak Absen</span>
                        ) : r.method === 'manual' ? (
                          <span className="badge badge-light border px-2 py-1">✍️ Manual Admin</span>
                        ) : r.method === 'rfid_face' || r.rfid ? (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: '#ede9fe', color: 'var(--primary)', padding: '3px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600 }}>
                            <span>💳 RFID + Wajah</span>
                          </div>
                        ) : (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: '#f1f5f9', color: 'var(--text2)', padding: '3px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600 }}>
                            <span>📸 Hanya Wajah</span>
                          </div>
                        )}
                      </td>
                      <td className="text-center">{r.time || '—'}</td>
                      <td className="text-center">
                        {r.confidence
                          ? <span className={`confidence ${r.confidence >= 80 ? 'high' : r.confidence >= 60 ? 'mid' : 'low'}`}>
                              {r.confidence}%
                            </span>
                          : <span className="text-muted">—</span>}
                      </td>
                      <td className="text-center">
                        <select
                          className="form-control form-control-sm d-inline-block"
                          style={{
                            width: 'auto',
                            fontWeight: 700,
                            fontSize: '0.78rem',
                            borderRadius: 12,
                            color:
                              cat === 'alpha' ? '#dc2626' :
                              cat === 'sakit' ? '#0284c7' :
                              cat === 'izin' ? '#7c3aed' :
                              displayStatus === 'Terlambat' ? '#d97706' : '#16a34a',
                            background:
                              cat === 'alpha' ? 'rgba(239, 68, 68, 0.12)' :
                              cat === 'sakit' ? 'rgba(2, 132, 199, 0.12)' :
                              cat === 'izin' ? 'rgba(124, 58, 237, 0.12)' :
                              displayStatus === 'Terlambat' ? 'rgba(245, 158, 11, 0.14)' : 'rgba(22, 163, 74, 0.12)',
                            border: 'none',
                          }}
                          value={displayStatus}
                          onChange={e => handleInlineStatusChange(r, e.target.value)}
                        >
                          <option value="Tepat Waktu">✅ Tepat Waktu</option>
                          <option value="Terlambat">⚠️ Terlambat</option>
                          <option value="Sakit">🩺 Sakit</option>
                          <option value="Izin">📝 Izin</option>
                          <option value="Alpha">❌ Alpha</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </>
        )}
      </div>
    </div>
  );
}
