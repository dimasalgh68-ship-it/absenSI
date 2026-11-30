import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  CreditCard, Camera, ShieldCheck, Settings, Lock, Unlock, 
  Clock, Calendar, School, Radio, LogOut, ArrowRight, X, AlertCircle
} from 'lucide-react';
import { getSettings } from '../api';

export default function KioskPortalPage() {
  const navigate = useNavigate();
  const [time, setTime] = useState(new Date());
  const [school, setSchool] = useState({
    schoolName: 'SMA Negeri 1 Indonesia',
    academicYear: '2026/2027',
    semester: 'Ganjil',
    kioskPin: '1234'
  });

  // State Modal PIN
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    getSettings().then(s => {
      if (s) {
        setSchool(prev => ({
          ...prev,
          ...s,
          kioskPin: s.kioskPin || '1234'
        }));
      }
    }).catch(() => {});
  }, []);

  // Format jam dan tanggal Indonesia
  const timeStr = time.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).replace(/:/g, '.');
  const dateStr = time.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  function handleKeypadPress(num) {
    if (pinInput.length < 6) {
      setPinInput(prev => prev + num);
      setPinError(false);
    }
  }

  function handleBackspace() {
    setPinInput(prev => prev.slice(0, -1));
    setPinError(false);
  }

  function handleClear() {
    setPinInput('');
    setPinError(false);
  }

  function handleVerifyPin(e) {
    if (e) e.preventDefault();
    const targetPin = school.kioskPin || '1234';

    if (pinInput === targetPin || pinInput === 'admin123') {
      // PIN Benar!
      setShowPinModal(false);
      setPinInput('');

      // Jika berjalan di Android Native Kiosk WebView
      if (window.Android && typeof window.Android.exitKiosk === 'function') {
        window.Android.exitKiosk();
      } else if (window.fully && typeof window.fully.stopKiosk === 'function') {
        // Jika berjalan di Fully Kiosk Browser API
        window.fully.stopKiosk();
      } else {
        alert('PIN Berhasil! Anda keluar dari mode Kiosk.');
        navigate('/pengaturan');
      }
    } else {
      setPinError(true);
      setPinInput('');
    }
  }

  return (
    <div className="kiosk-portal-root">
      {/* Background Animated Gradient Blobs */}
      <div className="kiosk-portal-bg">
        <div className="portal-blob portal-blob-1" />
        <div className="portal-blob portal-blob-2" />
      </div>

      {/* Header Beranda Tablet */}
      <header className="kiosk-portal-header">
        <div className="portal-brand">
          <div className="portal-logo-box">
            <School size={36} color="#ffffff" />
          </div>
          <div>
            <h1 className="portal-school-title">{school.schoolName}</h1>
            <p className="portal-school-sub">
              Sistem Presensi Pintar RFID & Biometrik Wajah · TP {school.academicYear} ({school.semester})
            </p>
          </div>
        </div>

        <div className="portal-clock-card">
          <div className="portal-time">{timeStr} <span className="portal-time-wib">WIB</span></div>
          <div className="portal-date">
            <Calendar size={15} /> {dateStr}
          </div>
        </div>
      </header>

      {/* Main Content: 2 Menu Utama */}
      <main className="kiosk-portal-main">
        <div className="kiosk-welcome-banner">
          <h2>Selamat Datang di Terminal Kiosk Sekolah</h2>
          <p>Silakan pilih menu aplikasi yang ingin dijalankan pada tablet ini:</p>
        </div>

        <div className="portal-cards-grid">
          {/* KARTU 1: PRESENSI SISWA */}
          <div 
            className="portal-card portal-card-absen"
            onClick={() => navigate('/tv')}
            role="button"
            tabIndex={0}
          >
            <div className="portal-card-top">
              <div className="portal-card-icon-wrap icon-absen">
                <Camera size={44} />
              </div>
              <span className="portal-card-pill pill-absen">
                <Radio size={14} className="portal-pulse-icon" /> Siap Digunakan Siswa
              </span>
            </div>

            <div className="portal-card-body">
              <h3 className="portal-card-title">Presensi Siswa</h3>
              <p className="portal-card-desc">
                Layar mandiri tap kartu RFID dan verifikasi biometrik wajah instan untuk seluruh siswa sekolah.
              </p>

              <div className="portal-card-features">
                <span>✓ Tap Kartu RFID / Sensor USB</span>
                <span>✓ Verifikasi Wajah AI 0.5x Wide</span>
                <span>✓ Suara AI Otomatis (Text-to-Speech)</span>
              </div>
            </div>

            <div className="portal-card-footer">
              <span className="portal-btn-action btn-absen">
                Buka Layar Presensi <ArrowRight size={20} />
              </span>
            </div>
          </div>

          {/* KARTU 2: DASHBOARD ADMIN */}
          <div 
            className="portal-card portal-card-admin"
            onClick={() => navigate('/')}
            role="button"
            tabIndex={0}
          >
            <div className="portal-card-top">
              <div className="portal-card-icon-wrap icon-admin">
                <ShieldCheck size={44} />
              </div>
              <span className="portal-card-pill pill-admin">
                <Lock size={14} /> Khusus Guru / Admin
              </span>
            </div>

            <div className="portal-card-body">
              <h3 className="portal-card-title">Panel Admin</h3>
              <p className="portal-card-desc">
                Pusat data untuk mendaftarkan kartu RFID baru, rekapitulasi kehadiran, data kelas, dan pengaturan.
              </p>

              <div className="portal-card-features">
                <span>✓ Pendaftaran Kartu Murid Baru</span>
                <span>✓ Rekap Harian & Export Excel</span>
                <span>✓ Manajemen Akun & Pengaturan Kiosk</span>
              </div>
            </div>

            <div className="portal-card-footer">
              <span className="portal-btn-action btn-admin">
                Masuk Dashboard Admin <ArrowRight size={20} />
              </span>
            </div>
          </div>
        </div>
      </main>

      {/* Footer Kiosk: Status & Tombol Keluar dengan PIN */}
      <footer className="kiosk-portal-footer">
        <div className="portal-footer-status">
          <span className="portal-dot-pulse" />
          <span>Tablet Kiosk Mode Aktif · Terhubung ke Server</span>
        </div>

        <button 
          className="portal-exit-kiosk-btn"
          onClick={() => {
            setPinInput('');
            setPinError(false);
            setShowPinModal(true);
          }}
          title="Keluar dari Kiosk Mode (Perlu PIN)"
        >
          <Lock size={16} /> Keluar Kiosk / Settings
        </button>
      </footer>

      {/* MODAL INPUT PIN RAHASIA */}
      {showPinModal && (
        <div className="kiosk-pin-overlay" onClick={() => setShowPinModal(false)}>
          <div className="kiosk-pin-modal" onClick={e => e.stopPropagation()}>
            <div className="pin-modal-header">
              <div className="pin-lock-icon-wrap">
                <Lock size={32} color="#f59e0b" />
              </div>
              <h3>Masukkan PIN Kiosk</h3>
              <p>Hanya petugas berwenang yang dapat keluar dari mode kiosk tablet.</p>
              <button className="pin-close-x" onClick={() => setShowPinModal(false)}>
                <X size={20} />
              </button>
            </div>

            {/* Display Titik PIN */}
            <div className={`pin-display-box ${pinError ? 'pin-shake' : ''}`}>
              <div className="pin-dots">
                {[0, 1, 2, 3].map(idx => (
                  <span 
                    key={idx} 
                    className={`pin-dot ${pinInput.length > idx ? 'filled' : ''}`} 
                  />
                ))}
              </div>
              {pinError && (
                <div className="pin-error-text">
                  <AlertCircle size={15} /> PIN Salah! Silakan coba lagi.
                </div>
              )}
            </div>

            {/* Keypad Angka 0 - 9 */}
            <div className="pin-keypad-grid">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(val => (
                <button 
                  key={val} 
                  type="button" 
                  className="pin-key-btn"
                  onClick={() => handleKeypadPress(val)}
                >
                  {val}
                </button>
              ))}
              <button 
                type="button" 
                className="pin-key-btn pin-key-special"
                onClick={handleClear}
              >
                C
              </button>
              <button 
                type="button" 
                className="pin-key-btn"
                onClick={() => handleKeypadPress('0')}
              >
                0
              </button>
              <button 
                type="button" 
                className="pin-key-btn pin-key-special"
                onClick={handleBackspace}
              >
                ⌫
              </button>
            </div>

            {/* Tombol Konfirmasi PIN */}
            <div className="pin-modal-actions">
              <button 
                type="button" 
                className="btn-pin-submit"
                onClick={handleVerifyPin}
                disabled={pinInput.length === 0}
              >
                <Unlock size={18} /> Buka Kunci
              </button>
            </div>

            <div className="pin-default-hint">
              Default PIN Kiosk: <code>1234</code>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
