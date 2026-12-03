import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GraduationCap, Plus, Pencil, Trash2, Check, X, Search, Users, Eye
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getClasses, createClass, updateClass, deleteClass, getStudents
} from '../api';

const TINGKAT = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];

export default function KelasPage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editId, setEditId] = useState(null);
  const [editVal, setEditVal] = useState({});
  const [showAdd, setShowAdd] = useState(false);
  const [newKelas, setNewKelas] = useState({ name: '', tingkat: '', waliKelas: '' });
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    try {
      const [cls, stu] = await Promise.all([getClasses(), getStudents()]);
      setClasses(Array.isArray(cls) ? cls : []);
      setStudents(Array.isArray(stu) ? stu : []);
    } catch {
      toast.error('Gagal memuat data kelas');
    }
    setLoading(false);
  }

  function getStudentCount(kelasName) {
    if (!kelasName) return 0;
    return students.filter(s => (s.kelas || '').toLowerCase() === kelasName.toLowerCase()).length;
  }

  async function handleAdd(e) {
    e.preventDefault();
    if (!newKelas.name.trim()) return toast.error('Nama kelas wajib diisi');
    const res = await createClass(newKelas);
    if (res.error) return toast.error(res.error);
    toast.success(`Kelas ${res.kelas.name} berhasil ditambahkan!`);
    setNewKelas({ name: '', tingkat: '', waliKelas: '' });
    setShowAdd(false);
    load();
  }

  function startEdit(k) {
    setEditId(k.id);
    setEditVal({ name: k.name, tingkat: k.tingkat || '', waliKelas: k.waliKelas || '' });
  }

  async function saveEdit() {
    if (!editVal.name.trim()) return toast.error('Nama kelas tidak boleh kosong');
    const res = await updateClass(editId, editVal);
    if (res.error) return toast.error(res.error);
    toast.success('Data kelas diperbarui');
    setEditId(null);
    load();
  }

  async function handleDelete(k) {
    const count = getStudentCount(k.name);
    if (count > 0) {
      return toast.error(`Tidak dapat menghapus: Masih ada ${count} murid di kelas ${k.name}`);
    }
    if (!confirm(`Hapus kelas ${k.name}?`)) return;
    try {
      await deleteClass(k.id);
      toast.success(`Kelas ${k.name} dihapus`);
      load();
    } catch (e) {
      toast.error(e.message);
    }
  }

  const filteredClasses = classes.filter(k => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      k.name.toLowerCase().includes(q) ||
      (k.tingkat && k.tingkat.toLowerCase().includes(q)) ||
      (k.waliKelas && k.waliKelas.toLowerCase().includes(q))
    );
  });

  return (
    <div className="page">
      <div className="page-header d-flex align-items-start justify-content-between flex-wrap" style={{ gap: 12 }}>
        <div>
          <h1><GraduationCap size={26} /> Daftar Kelas</h1>
          <p className="page-desc">Kelola daftar kelas yang tersedia di sekolah.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(v => !v)}>
          <Plus size={16} className="mr-1" /> Tambah Kelas
        </button>
      </div>

      {/* Form Tambah Kelas */}
      {showAdd && (
        <div className="card card-primary card-outline mb-4">
          <div className="card-header">
            <h3 className="card-title font-weight-bold">Tambah Kelas Baru</h3>
          </div>
          <div className="card-body">
            <form onSubmit={handleAdd} className="add-class-form">
              <div className="form-group">
                <label>Nama Kelas *</label>
                <input
                  className="form-input"
                  placeholder="Contoh: 3b, 7A, 10-IPA-1"
                  value={newKelas.name}
                  onChange={e => setNewKelas(v => ({ ...v, name: e.target.value }))}
                  autoFocus
                />
              </div>
              <div className="form-group">
                <label>Tingkat / Grade</label>
                <select
                  className="form-input"
                  value={newKelas.tingkat}
                  onChange={e => setNewKelas(v => ({ ...v, tingkat: e.target.value }))}
                >
                  <option value="">— Pilih tingkat —</option>
                  {TINGKAT.map(t => <option key={t} value={t}>Tingkat {t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Wali Kelas</label>
                <input
                  className="form-input"
                  placeholder="Nama guru / wali kelas"
                  value={newKelas.waliKelas}
                  onChange={e => setNewKelas(v => ({ ...v, waliKelas: e.target.value }))}
                />
              </div>
              <div className="add-class-actions">
                <button type="submit" className="btn btn-primary">
                  <Plus size={16} className="mr-1" /> Simpan Kelas
                </button>
                <button type="button" className="btn btn-outline-secondary" onClick={() => setShowAdd(false)}>
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Card Daftar Kelas (Hanya List Kelas) */}
      <div className="card card-primary card-outline">
        <div className="card-header d-flex align-items-center justify-content-between flex-wrap" style={{ gap: 12 }}>
          <h3 className="card-title font-weight-bold mb-0">
            List Kelas ({filteredClasses.length})
          </h3>
          <div className="search-wrap" style={{ maxWidth: 280, flex: 1 }}>
            <Search size={15} className="search-icon" />
            <input
              type="text"
              className="form-input"
              placeholder="Cari nama kelas atau wali kelas..."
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
                  <th>Nama Kelas</th>
                  <th>Tingkat</th>
                  <th>Wali Kelas</th>
                  <th className="text-center">Jumlah Murid</th>
                  <th className="text-center" style={{ width: 140 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="text-center py-4 text-muted">
                      Memuat daftar kelas...
                    </td>
                  </tr>
                ) : filteredClasses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-5 text-muted">
                      {classes.length === 0
                        ? 'Belum ada kelas terdaftar. Klik "Tambah Kelas" untuk membuat kelas baru.'
                        : `Tidak ada kelas yang cocok dengan "${searchQuery}".`}
                    </td>
                  </tr>
                ) : (
                  filteredClasses.map((k, idx) => {
                    const count = getStudentCount(k.name);
                    const isEditing = editId === k.id;
                    return (
                      <tr
                        key={k.id}
                        onClick={() => !isEditing && navigate(`/kelas/${k.id}`)}
                        style={{ cursor: isEditing ? 'default' : 'pointer' }}
                      >
                        <td className="text-center align-middle">{idx + 1}</td>
                        <td className="align-middle">
                          {isEditing ? (
                            <input
                              className="form-input inline-input"
                              value={editVal.name}
                              onClick={e => e.stopPropagation()}
                              onChange={e => setEditVal(v => ({ ...v, name: e.target.value }))}
                            />
                          ) : (
                            <span className="kelas-name-badge">{k.name}</span>
                          )}
                        </td>
                        <td className="align-middle">
                          {isEditing ? (
                            <select
                              className="form-input inline-input"
                              value={editVal.tingkat}
                              onClick={e => e.stopPropagation()}
                              onChange={e => setEditVal(v => ({ ...v, tingkat: e.target.value }))}
                            >
                              <option value="">—</option>
                              {TINGKAT.map(t => <option key={t} value={t}>Tingkat {t}</option>)}
                            </select>
                          ) : k.tingkat ? (
                            <span className="badge badge-info px-2 py-1">Tingkat {k.tingkat}</span>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                        <td className="align-middle">
                          {isEditing ? (
                            <input
                              className="form-input inline-input"
                              placeholder="Nama wali kelas"
                              value={editVal.waliKelas}
                              onClick={e => e.stopPropagation()}
                              onChange={e => setEditVal(v => ({ ...v, waliKelas: e.target.value }))}
                            />
                          ) : (
                            k.waliKelas || <span className="text-muted">—</span>
                          )}
                        </td>
                        <td className="text-center align-middle">
                          <span className={`badge ${count > 0 ? 'badge-success' : 'badge-secondary'} px-2 py-1`}>
                            <Users size={12} className="mr-1" /> {count} murid
                          </span>
                        </td>
                        <td className="text-center align-middle" onClick={e => e.stopPropagation()}>
                          {isEditing ? (
                            <div className="d-flex justify-content-center" style={{ gap: 6 }}>
                              <button className="btn btn-sm btn-success" onClick={saveEdit} title="Simpan">
                                <Check size={14} />
                              </button>
                              <button className="btn btn-sm btn-secondary" onClick={() => setEditId(null)} title="Batal">
                                <X size={14} />
                              </button>
                            </div>
                          ) : (
                            <div className="d-flex justify-content-center" style={{ gap: 6 }}>
                              <button
                                className="btn btn-sm btn-outline-info"
                                onClick={() => navigate(`/kelas/${k.id}`)}
                                title="Lihat Detail Kelas"
                              >
                                <Eye size={14} />
                              </button>
                              <button className="btn btn-sm btn-outline-primary" onClick={() => startEdit(k)} title="Edit">
                                <Pencil size={14} />
                              </button>
                              <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(k)} title="Hapus">
                                <Trash2 size={14} />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
