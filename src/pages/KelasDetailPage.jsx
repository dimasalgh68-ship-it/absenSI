import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, GraduationCap, Users, UserPlus, Trash2, Search, CreditCard, Eye, Pencil
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getClasses, getStudents, deleteStudent } from '../api';
import StudentModal from '../components/StudentModal';

export default function KelasDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [kelas, setKelas] = useState(null);
  const [allClasses, setAllClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [modalStudent, setModalStudent] = useState(null);
  const [modalMode, setModalMode] = useState('view');

  useEffect(() => {
    loadData();
  }, [id]);

  async function loadData() {
    setLoading(true);
    try {
      const [clsList, stuList] = await Promise.all([getClasses(), getStudents()]);
      const clsArr = Array.isArray(clsList) ? clsList : [];
      setAllClasses(clsArr);
      const found = clsArr.find(c => String(c.id) === String(id)) ||
        clsArr.find(c => (c.name || '').toLowerCase() === decodeURIComponent(id || '').toLowerCase());
      setKelas(found || null);

      const allStu = Array.isArray(stuList) ? stuList : [];
      if (found) {
        setStudents(allStu.filter(s => (s.kelas || '').toLowerCase() === (found.name || '').toLowerCase()));
      } else {
        setStudents([]);
      }
    } catch {
      toast.error('Gagal memuat detail kelas');
    }
    setLoading(false);
  }

  async function handleDeleteStudent(s) {
    if (!confirm(`Hapus murid "${s.name}" (NIS: ${s.studentId})?`)) return;
    try {
      await deleteStudent(s.id);
      toast.success(`Murid ${s.name} berhasil dihapus`);
      loadData();
    } catch {
      toast.error('Gagal menghapus murid');
    }
  }

  const filteredStudents = students.filter(s => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      (s.name || '').toLowerCase().includes(q) ||
      (s.studentId || '').toLowerCase().includes(q) ||
      (s.rfid || '').toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div className="page">
        <div className="card">
          <div className="card-body text-center py-5 text-muted">
            Memuat data kelas...
          </div>
        </div>
      </div>
    );
  }

  if (!kelas) {
    return (
      <div className="page">
        <div className="card">
          <div className="card-body text-center py-5">
            <h4>Kelas tidak ditemukan</h4>
            <button className="btn btn-primary mt-3" onClick={() => navigate('/kelas')}>
              <ArrowLeft size={16} className="mr-1" /> Kembali ke Daftar Kelas
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header d-flex align-items-start justify-content-between flex-wrap" style={{ gap: 12 }}>
        <div>
          <button
            className="btn btn-sm btn-outline-secondary mb-2"
            onClick={() => navigate('/kelas')}
          >
            <ArrowLeft size={15} className="mr-1" /> Kembali ke Daftar Kelas
          </button>
          <h1><GraduationCap size={26} /> Kelas {kelas.name}</h1>
          <p className="page-desc">
            {kelas.tingkat ? `Tingkat ${kelas.tingkat}` : 'Semua Tingkat'}
            {' · '}
            Wali Kelas: <strong>{kelas.waliKelas || '—'}</strong>
            {' · '}
            Total: <strong>{students.length} Murid</strong>
          </p>
        </div>

        <button className="btn btn-primary" onClick={() => navigate('/daftar')}>
          <UserPlus size={16} className="mr-1" /> Tambah Murid
        </button>
      </div>

      <div className="card card-primary card-outline">
        <div className="card-header d-flex align-items-center justify-content-between flex-wrap" style={{ gap: 12 }}>
          <h3 className="card-title font-weight-bold mb-0">
            <Users size={16} className="mr-1" /> Daftar Murid Kelas {kelas.name} ({filteredStudents.length})
          </h3>
          <div className="search-wrap" style={{ maxWidth: 280, flex: 1 }}>
            <Search size={15} className="search-icon" />
            <input
              type="text"
              className="form-input"
              placeholder="Cari nama, NIS, atau RFID..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ paddingLeft: 32 }}
            />
          </div>
        </div>

        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover table-striped mb-0">
              <thead>
                <tr>
                  <th style={{ width: 60 }} className="text-center">No</th>
                  <th>Foto</th>
                  <th>Nama Murid</th>
                  <th>NIS</th>
                  <th>Kartu RFID</th>
                  <th>Terdaftar</th>
                  <th className="text-center" style={{ width: 140 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-5 text-muted">
                      {students.length === 0
                        ? `Belum ada murid yang terdaftar di kelas ${kelas.name}.`
                        : `Tidak ada murid yang cocok dengan "${searchQuery}".`}
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((s, idx) => (
                    <tr key={s.id}>
                      <td className="text-center align-middle">{idx + 1}</td>
                      <td className="align-middle">
                        {s.photo ? (
                          <img
                            src={s.photo}
                            alt={s.name}
                            className="img-circle elevation-1"
                            style={{ width: 38, height: 38, objectFit: 'cover' }}
                          />
                        ) : (
                          <div
                            className="img-circle bg-primary text-white d-flex align-items-center justify-content-center font-weight-bold"
                            style={{ width: 38, height: 38 }}
                          >
                            {s.name ? s.name[0].toUpperCase() : '?'}
                          </div>
                        )}
                      </td>
                      <td className="align-middle font-weight-bold">{s.name}</td>
                      <td className="align-middle">{s.studentId}</td>
                      <td className="align-middle">
                        {s.rfid ? (
                          <span className="badge badge-light border px-2 py-1" style={{ fontFamily: 'monospace' }}>
                            <CreditCard size={12} className="mr-1" /> {s.rfid}
                          </span>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td className="align-middle text-muted" style={{ fontSize: '0.85rem' }}>
                        {s.registeredAt
                          ? new Date(s.registeredAt).toLocaleDateString('id-ID', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })
                          : '—'}
                      </td>
                      <td className="text-center align-middle">
                        <div className="d-flex justify-content-center" style={{ gap: 6 }}>
                          <button
                            className="btn btn-sm btn-outline-info"
                            onClick={() => { setModalStudent(s); setModalMode('view'); }}
                            title="Detail Murid"
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => { setModalStudent(s); setModalMode('edit'); }}
                            title="Edit Murid"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDeleteStudent(s)}
                            title={`Hapus murid ${s.name}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <StudentModal
        student={modalStudent}
        classes={allClasses}
        initialMode={modalMode}
        onClose={() => setModalStudent(null)}
        onSaved={loadData}
      />
    </div>
  );
}
