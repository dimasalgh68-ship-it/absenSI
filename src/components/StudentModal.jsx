import { useState, useEffect } from 'react';
import * as faceapi from 'face-api.js';
import { X, Pencil, Save, User, CreditCard, Phone, GraduationCap, Calendar, Upload, Loader } from 'lucide-react';
import toast from 'react-hot-toast';
import { updateStudent } from '../api';

const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model';

export default function StudentModal({ student, classes = [], initialMode = 'view', onClose, onSaved }) {
  const [mode, setMode] = useState(initialMode); // 'view' | 'edit'
  const [saving, setSaving] = useState(false);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [form, setForm] = useState({
    name: '',
    studentId: '',
    kelas: '',
    rfid: '',
    parentWa: '',
    photo: '',
    descriptor: null,
  });

  useEffect(() => {
    if (student) {
      setForm({
        name: student.name || '',
        studentId: student.studentId || '',
        kelas: student.kelas || '',
        rfid: student.rfid || '',
        parentWa: student.parentWa || '',
        photo: student.photo || '',
        descriptor: null,
      });
      setMode(initialMode);
    }
  }, [student, initialMode]);

  if (!student) return null;

  async function handlePhotoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      return toast.error('File harus berupa gambar (JPG, PNG, WEBP)');
    }
    setProcessingPhoto(true);
    try {
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68TinyNet.loadFromUri(MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
      ]);

      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const img = new Image();
      img.src = dataUrl;
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });

      const maxDim = 480;
      let w = img.width;
      let h = img.height;
      if (w > maxDim || h > maxDim) {
        if (w > h) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      const compressedUrl = canvas.toDataURL('image/jpeg', 0.85);

      const resizedImg = new Image();
      resizedImg.src = compressedUrl;
      await new Promise(resolve => { resizedImg.onload = resolve; });

      const detection = await faceapi
        .detectSingleFace(resizedImg, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks(true)
        .withFaceDescriptor();

      if (!detection) {
        toast.error('Wajah tidak terdeteksi di foto baru. Gunakan foto wajah yang jelas.');
        setProcessingPhoto(false);
        return;
      }

      setForm(f => ({
        ...f,
        photo: compressedUrl,
        descriptor: Array.from(detection.descriptor),
      }));
      toast.success('Foto & biometrik wajah baru siap disimpan!');
    } catch {
      toast.error('Gagal memproses foto wajah');
    }
    setProcessingPhoto(false);
    e.target.value = '';
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.studentId.trim()) {
      return toast.error('Nama dan NIS wajib diisi');
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        studentId: form.studentId.trim(),
        kelas: form.kelas || '-',
        rfid: form.rfid.trim(),
        parentWa: form.parentWa.trim(),
        photo: form.photo || null,
      };
      if (form.descriptor) {
        payload.descriptor = form.descriptor;
      }
      await updateStudent(student.id, payload);
      toast.success(`Data ${form.name.trim()} berhasil diperbarui!`);
      if (onSaved) onSaved();
      onClose();
    } catch (err) {
      toast.error(err.message || 'Gagal memperbarui data murid');
    }
    setSaving(false);
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.6)',
        backdropFilter: 'blur(4px)',
        zIndex: 1050,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        className="card mb-0"
        style={{ width: '100%', maxWidth: 520, maxHeight: '90vh', overflowY: 'auto', borderRadius: 14 }}
        onClick={e => e.stopPropagation()}
      >
        <div className="card-header d-flex align-items-center justify-content-between">
          <h3 className="card-title font-weight-bold mb-0">
            {mode === 'view' ? 'Detail Murid' : 'Edit Data Murid'}
          </h3>
          <button type="button" className="btn btn-sm btn-light" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="card-body">
          {mode === 'view' ? (
            <div>
              <div className="text-center mb-4">
                {student.photo ? (
                  <img
                    src={student.photo}
                    alt={student.name}
                    className="img-circle elevation-2"
                    style={{ width: 110, height: 110, objectFit: 'cover' }}
                  />
                ) : (
                  <div
                    className="img-circle bg-primary text-white d-inline-flex align-items-center justify-content-center font-weight-bold elevation-2"
                    style={{ width: 110, height: 110, fontSize: '2.4rem' }}
                  >
                    {(student.name || '?')[0].toUpperCase()}
                  </div>
                )}
                <h4 className="font-weight-bold mt-3 mb-1">{student.name}</h4>
                <span className="badge badge-primary px-3 py-1">NIS: {student.studentId}</span>
              </div>

              <table className="table table-sm table-borderless">
                <tbody>
                  <tr>
                    <td className="text-muted" style={{ width: 170 }}><GraduationCap size={15} className="mr-2" />Kelas</td>
                    <td className="font-weight-bold">{student.kelas || '—'}</td>
                  </tr>
                  <tr>
                    <td className="text-muted"><CreditCard size={15} className="mr-2" />Kartu RFID</td>
                    <td className="font-weight-bold" style={{ fontFamily: 'monospace' }}>{student.rfid || 'Belum terdaftar'}</td>
                  </tr>
                  <tr>
                    <td className="text-muted"><Phone size={15} className="mr-2" />WA Orang Tua</td>
                    <td className="font-weight-bold">{student.parentWa || 'Belum diisi'}</td>
                  </tr>
                  <tr>
                    <td className="text-muted"><Calendar size={15} className="mr-2" />Terdaftar</td>
                    <td>
                      {student.registeredAt
                        ? new Date(student.registeredAt).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })
                        : '—'}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="d-flex justify-content-end mt-3" style={{ gap: 8 }}>
                <button type="button" className="btn btn-secondary" onClick={onClose}>
                  Tutup
                </button>
                <button type="button" className="btn btn-primary" onClick={() => setMode('edit')}>
                  <Pencil size={15} className="mr-1" /> Edit Data Murid
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave}>
              <div className="text-center mb-3">
                {form.photo ? (
                  <img
                    src={form.photo}
                    alt={form.name}
                    className="img-circle elevation-1"
                    style={{ width: 88, height: 88, objectFit: 'cover' }}
                  />
                ) : (
                  <div
                    className="img-circle bg-secondary text-white d-inline-flex align-items-center justify-content-center"
                    style={{ width: 88, height: 88 }}
                  >
                    <User size={36} />
                  </div>
                )}
                <div className="mt-2">
                  <label className="btn btn-sm btn-outline-primary mb-0" style={{ cursor: 'pointer' }}>
                    {processingPhoto ? <><Loader size={14} className="spin mr-1" /> Memproses Wajah...</> : <><Upload size={14} className="mr-1" /> Ganti Foto Wajah</>}
                    <input type="file" accept="image/*" onChange={handlePhotoChange} disabled={processingPhoto} style={{ display: 'none' }} />
                  </label>
                </div>
              </div>

              <div className="form-group">
                <label>Nama Lengkap *</label>
                <input
                  className="form-input"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label>NIS / ID Murid *</label>
                <input
                  className="form-input"
                  value={form.studentId}
                  onChange={e => setForm(f => ({ ...f, studentId: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label>Kelas</label>
                {classes.length > 0 ? (
                  <select
                    className="form-input"
                    value={form.kelas}
                    onChange={e => setForm(f => ({ ...f, kelas: e.target.value }))}
                  >
                    <option value="">— Pilih Kelas —</option>
                    {classes.map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    className="form-input"
                    value={form.kelas}
                    onChange={e => setForm(f => ({ ...f, kelas: e.target.value }))}
                  />
                )}
              </div>

              <div className="form-group">
                <label>Nomor / UID Kartu RFID</label>
                <input
                  className="form-input"
                  value={form.rfid}
                  onChange={e => setForm(f => ({ ...f, rfid: e.target.value.toUpperCase() }))}
                  placeholder="Contoh: 3BB198DB"
                />
              </div>

              <div className="form-group">
                <label>No. WhatsApp Orang Tua</label>
                <input
                  type="tel"
                  className="form-input"
                  value={form.parentWa}
                  onChange={e => setForm(f => ({ ...f, parentWa: e.target.value }))}
                  placeholder="Contoh: 081234567890"
                />
              </div>

              <div className="d-flex justify-content-end mt-3" style={{ gap: 8 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setMode('view')}>
                  Batal
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving || processingPhoto}>
                  <Save size={15} className="mr-1" /> {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
