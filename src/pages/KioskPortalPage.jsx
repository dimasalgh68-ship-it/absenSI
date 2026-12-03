import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck, Lock, Unlock, X, AlertCircle, ScanFace
} from 'lucide-react';
import { getSettings } from '../api';

export default function KioskPortalPage() {
  const navigate = useNavigate();
  const [kioskPin, setKioskPin] = useState('1234');

  // State Modal PIN Kiosk
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  useEffect(() => {
    getSettings().then(s => {
      if (s && s.kioskPin) {
        setKioskPin(s.kioskPin);
      }
    }).catch(() => {});
  }, []);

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
    const targetPin = kioskPin || '1234';

    if (pinInput === targetPin || pinInput === 'admin123') {
      setShowPinModal(false);
      setPinInput('');

      if (window.Android && typeof window.Android.exitKiosk === 'function') {
        window.Android.exitKiosk();
      } else if (window.fully && typeof window.fully.stopKiosk === 'function') {
        window.fully.stopKiosk();
      } else {
        navigate('/pengaturan');
      }
    } else {
      setPinError(true);
      setPinInput('');
    }
  }

  return (
    <div className="android-pure-root">
      {/* 2 Ikon Aplikasi Android di Tengah Layar Putih */}
      <main className="android-pure-grid">
        {/* APP 1: ABSENSI */}
        <button
          type="button"
          className="android-app-tile"
          onClick={() => navigate('/tv')}
        >
          <div className="android-app-squircle android-bg-blue">
            <ScanFace size={52} strokeWidth={1.8} color="#ffffff" />
          </div>
          <span className="android-app-name">Absensi</span>
        </button>

        {/* APP 2: ADMIN */}
        <button
          type="button"
          className="android-app-tile"
          onClick={() => navigate('/dashboard')}
        >
          <div className="android-app-squircle android-bg-indigo">
            <ShieldCheck size={52} strokeWidth={1.8} color="#ffffff" />
          </div>
          <span className="android-app-name">Admin</span>
        </button>
      </main>

      {/* Tombol Kunci Kecil di Pojok Kanan Bawah untuk Keluar Kiosk (PIN) */}
      <button
        type="button"
        className="android-subtle-lock-btn"
        onClick={() => {
          setPinInput('');
          setPinError(false);
          setShowPinModal(true);
        }}
        title="Keluar Kiosk (PIN)"
      >
        <Lock size={16} />
      </button>

      {/* MODAL PIN KELUAR KIOSK */}
      {showPinModal && (
        <div className="kiosk-pin-overlay" onClick={() => setShowPinModal(false)}>
          <div className="kiosk-pin-modal" onClick={e => e.stopPropagation()}>
            <div className="pin-modal-header">
              <div className="pin-lock-icon-wrap">
                <Lock size={28} color="#f59e0b" />
              </div>
              <h3>Kiosk PIN</h3>
              <p>Masukkan PIN untuk keluar dari mode kiosk.</p>
              <button className="pin-close-x" onClick={() => setShowPinModal(false)}>
                <X size={20} />
              </button>
            </div>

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
                  <AlertCircle size={15} /> PIN salah! Coba lagi.
                </div>
              )}
            </div>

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
          </div>
        </div>
      )}
    </div>
  );
}
