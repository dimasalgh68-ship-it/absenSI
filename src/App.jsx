import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Link, useLocation } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import {
  Camera, Users, ClipboardList, BarChart3, BookOpen,
  GraduationCap, Settings, Tv, LogOut, Loader, Menu, ShieldCheck,
  Download, X, Smartphone, WifiOff, RefreshCw, UploadCloud
} from 'lucide-react';
import { getSettings, checkAuthMe, logoutAdmin, syncPendingAttendance } from './api';
import { getOfflineQueue } from './utils/offlineQueue';
import AbsenPage from './pages/AbsenPage';
import DaftarPage from './pages/DaftarPage';
import RekapPage from './pages/RekapPage';
import DashboardPage from './pages/DashboardPage';
import KelasPage from './pages/KelasPage';
import KelasDetailPage from './pages/KelasDetailPage';
import SettingsPage from './pages/SettingsPage';
import TvKioskPage from './pages/TvKioskPage';
import TvFramePage from './pages/TvFramePage';
import KioskPortalPage from './pages/KioskPortalPage';
import LoginPage from './pages/LoginPage';
import './App.css';

function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState(() => window.__pwaInstallPrompt || null);
  const [isInstalled, setIsInstalled] = useState(() =>
    window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true
  );
  const [isIos] = useState(() => {
    const ua = window.navigator.userAgent.toLowerCase();
    return /iphone|ipad|ipod/.test(ua) && !window.MSStream;
  });

  useEffect(() => {
    const onAvailable = () => setDeferredPrompt(window.__pwaInstallPrompt || null);
    const onInstalled = () => {
      window.__pwaInstallPrompt = null;
      setDeferredPrompt(null);
      setIsInstalled(true);
    };
    window.addEventListener('pwaInstallAvailable', onAvailable);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('pwaInstallAvailable', onAvailable);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function triggerInstall() {
    const promptEvent = deferredPrompt || window.__pwaInstallPrompt;
    if (!promptEvent) return false;
    promptEvent.prompt();
    const choice = await promptEvent.userChoice.catch(() => null);
    if (choice?.outcome === 'accepted') {
      window.__pwaInstallPrompt = null;
      setDeferredPrompt(null);
    }
    return choice?.outcome === 'accepted';
  }

  return { canInstall: !!deferredPrompt && !isInstalled, isInstalled, isIos, triggerInstall };
}

function PwaInstallBanner() {
  const location = useLocation();
  const { canInstall, isInstalled, isIos, triggerInstall } = usePwaInstall();
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem('pwa_banner_dismissed') === '1';
    } catch {
      return false;
    }
  });

  const hiddenRoute = ['/', '/tv', '/kiosk', '/portal', '/beranda'].includes(location.pathname);
  if (hiddenRoute || isInstalled || dismissed) return null;
  if (!canInstall && !isIos) return null;

  function handleDismiss() {
    setDismissed(true);
    try { sessionStorage.setItem('pwa_banner_dismissed', '1'); } catch {}
  }

  return (
    <div className="pwa-install-banner" role="dialog" aria-label="Pasang Aplikasi Mobile">
      <div className="pwa-install-icon">
        <img src="/pwa-192x192.png" alt="AbsenSI" />
      </div>
      <div className="pwa-install-body">
        <div className="pwa-install-title">Pasang Aplikasi AbsenSI</div>
        <div className="pwa-install-desc">
          {canInstall
            ? 'Buka lebih cepat dari layar utama HP seperti aplikasi native.'
            : 'Di Safari iPhone: ketuk tombol Share lalu pilih "Tambah ke Layar Utama".'}
        </div>
      </div>
      {canInstall && (
        <button type="button" className="pwa-install-btn" onClick={triggerInstall}>
          <Download size={14} /> Pasang
        </button>
      )}
      <button type="button" className="pwa-install-close" onClick={handleDismiss} aria-label="Tutup">
        <X size={16} />
      </button>
    </div>
  );
}

function PwaStatusAndUpdateBar() {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [pendingCount, setPendingCount] = useState(() => getOfflineQueue().length);
  const [syncing, setSyncing] = useState(false);
  const [updateReady, setUpdateReady] = useState(() => Boolean(window.__pwaWaitingWorker));

  async function handleSync(showEmptyToast = false) {
    if (syncing || !navigator.onLine) return;
    const count = getOfflineQueue().length;
    if (count === 0) {
      if (showEmptyToast) toast('Tidak ada antrean absensi offline.');
      return;
    }
    setSyncing(true);
    try {
      const res = await syncPendingAttendance();
      if (res.synced > 0) {
        toast.success(`${res.synced} absensi offline berhasil disinkronkan!`);
      }
      if (res.remaining > 0) {
        toast.error(`${res.remaining} absensi masih menunggu koneksi.`);
      }
    } finally {
      setSyncing(false);
    }
  }

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      if (getOfflineQueue().length > 0) {
        handleSync(false);
      }
    };
    const onOffline = () => setIsOnline(false);
    const onQueue = (e) => setPendingCount(e.detail?.count ?? getOfflineQueue().length);
    const onUpdate = () => setUpdateReady(true);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('offlineQueueUpdated', onQueue);
    window.addEventListener('pwaUpdateAvailable', onUpdate);

    if (navigator.onLine && getOfflineQueue().length > 0) {
      handleSync(false);
    }

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('offlineQueueUpdated', onQueue);
      window.removeEventListener('pwaUpdateAvailable', onUpdate);
    };
  }, []);

  function applyUpdate() {
    const waiting = window.__pwaWaitingWorker;
    if (waiting) {
      waiting.postMessage({ type: 'SKIP_WAITING' });
    } else {
      window.location.reload();
    }
  }

  if (isOnline && pendingCount === 0 && !updateReady) return null;

  return (
    <div className="pwa-status-stack" role="status" aria-live="polite">
      {!isOnline && (
        <div className="pwa-status-pill is-offline">
          <WifiOff size={15} />
          <span>
            Mode Offline{pendingCount > 0 ? ` · ${pendingCount} absensi antre` : ' · Absensi disimpan lokal'}
          </span>
        </div>
      )}

      {isOnline && pendingCount > 0 && (
        <div className="pwa-status-pill is-pending">
          <UploadCloud size={15} />
          <span>{pendingCount} absensi offline siap disinkronkan</span>
          <button
            type="button"
            className="pwa-status-action"
            onClick={() => handleSync(true)}
            disabled={syncing}
          >
            {syncing ? 'Menyinkron...' : 'Sinkronkan'}
          </button>
        </div>
      )}

      {updateReady && (
        <div className="pwa-status-pill is-update">
          <RefreshCw size={15} />
          <span>Versi baru aplikasi tersedia</span>
          <button type="button" className="pwa-status-action" onClick={applyUpdate}>
            Perbarui
          </button>
        </div>
      )}
    </div>
  );
}

function DashboardLayout({ children, onLogout, adminUser }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { canInstall, triggerInstall } = usePwaInstall();
  const [schoolInfo, setSchoolInfo] = useState({
    schoolName: 'SMA Negeri 1 Indonesia',
    academicYear: '2026/2027',
    semester: 'Ganjil',
  });

  useEffect(() => {
    getSettings().then(s => {
      if (s) setSchoolInfo(prev => ({ ...prev, ...s }));
    }).catch(() => {});

    const handleUpdate = (e) => {
      if (e.detail) setSchoolInfo(prev => ({ ...prev, ...e.detail }));
    };
    window.addEventListener('settingsUpdated', handleUpdate);
    let bc = null;
    try {
      bc = new BroadcastChannel('absensi_settings');
      bc.onmessage = (ev) => {
        if (ev.data) setSchoolInfo(prev => ({ ...prev, ...ev.data }));
      };
    } catch {}
    return () => {
      window.removeEventListener('settingsUpdated', handleUpdate);
      if (bc) bc.close();
    };
  }, []);

  // Update browser favicon secara dinamis jika logo sekolah diatur
  useEffect(() => {
    const iconLink = document.querySelector("link[rel='icon']");
    const appleLink = document.querySelector("link[rel='apple-touch-icon']");
    if (schoolInfo.schoolLogo) {
      if (iconLink) iconLink.href = schoolInfo.schoolLogo;
      if (appleLink) appleLink.href = schoolInfo.schoolLogo;
    } else {
      if (iconLink) iconLink.href = '/favicon.svg?v=2';
      if (appleLink) appleLink.href = '/apple-touch-icon.png';
    }
  }, [schoolInfo.schoolLogo]);

  useEffect(() => {
    document.body.classList.toggle('sidebar-collapse', sidebarCollapsed);
    document.body.classList.toggle('sidebar-open', mobileMenuOpen);
    return () => {
      document.body.classList.remove('sidebar-collapse', 'sidebar-open');
    };
  }, [sidebarCollapsed, mobileMenuOpen]);

  function handleToggleSidebar(e) {
    e.preventDefault();
    if (window.innerWidth <= 991) {
      setMobileMenuOpen(v => !v);
    } else {
      setSidebarCollapsed(v => !v);
    }
  }

  return (
    <div className="wrapper">
      {/* AdminLTE Top Navbar */}
      <nav className="main-header navbar navbar-expand navbar-white navbar-light">
        <ul className="navbar-nav">
          <li className="nav-item">
            <a
              className="nav-link"
              href="#toggle"
              role="button"
              onClick={handleToggleSidebar}
              title="Toggle Sidebar"
            >
              <Menu size={18} />
            </a>
          </li>
          <li className="nav-item">
            <Link to="/dashboard" className="nav-link font-weight-bold text-dark mobile-brand-title">
              {schoolInfo.schoolName || 'AbsenSI'}
            </Link>
          </li>
          <li className="nav-item d-none d-md-inline-block">
            <Link to="/tv" className="nav-link text-primary">
              <Tv size={15} style={{ verticalAlign: '-2px', marginRight: 4 }} />
              Mode Layar TV
            </Link>
          </li>
        </ul>

        <ul className="navbar-nav ml-auto align-items-center" style={{ gap: 8 }}>
          {canInstall && (
            <li className="nav-item">
              <button
                type="button"
                onClick={triggerInstall}
                className="btn btn-sm btn-primary d-flex align-items-center"
                style={{ gap: 5, fontWeight: 600 }}
                title="Pasang sebagai aplikasi HP"
              >
                <Smartphone size={14} />
                <span className="d-none d-sm-inline">Pasang App</span>
              </button>
            </li>
          )}
          <li className="nav-item d-none d-sm-inline-block">
            <span className="badge badge-light border px-2 py-1" style={{ fontSize: '0.8rem' }}>
              TA {schoolInfo.academicYear} · Sem. {schoolInfo.semester}
            </span>
          </li>
          <li className="nav-item d-none d-sm-inline-block">
            <span className="badge badge-success px-2 py-1" style={{ fontSize: '0.78rem' }}>
              <ShieldCheck size={12} style={{ verticalAlign: '-1px', marginRight: 4 }} />
              {adminUser?.username || 'admin'}
            </span>
          </li>
          <li className="nav-item">
            <button
              type="button"
              onClick={onLogout}
              className="btn btn-sm btn-outline-danger d-flex align-items-center"
              style={{ gap: 5, fontWeight: 600 }}
              title="Kunci dashboard & keluar"
            >
              <LogOut size={14} />
              <span className="d-none d-sm-inline">Keluar</span>
            </button>
          </li>
        </ul>
      </nav>

      {/* AdminLTE Main Sidebar */}
      <aside className="main-sidebar sidebar-dark-primary elevation-4">
        <Link to="/dashboard" className="brand-link d-flex align-items-center" style={{ gap: 10 }}>
          <span
            className={`brand-image img-circle elevation-2 d-flex align-items-center justify-content-center ${schoolInfo.schoolLogo ? 'bg-white' : 'bg-primary text-white'}`}
            style={{ width: 34, height: 34, marginLeft: 8, overflow: 'hidden' }}
          >
            {schoolInfo.schoolLogo ? (
              <img src={schoolInfo.schoolLogo} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain', padding: 2 }} />
            ) : (
              <BookOpen size={18} />
            )}
          </span>
          <span className="brand-text font-weight-bold" style={{ fontSize: '1.05rem' }}>
            AbsenSI
          </span>
        </Link>

        <div className="sidebar">
          {/* Sidebar User Panel */}
          <div className="user-panel mt-3 pb-3 mb-3 d-flex align-items-center">
            <div className="image">
              <div
                className="img-circle elevation-2 d-flex align-items-center justify-content-center bg-indigo text-white font-weight-bold"
                style={{ width: 34, height: 34, fontSize: '0.9rem' }}
              >
                {(adminUser?.name || 'A')[0].toUpperCase()}
              </div>
            </div>
            <div className="info">
              <span className="d-block text-white" style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                {adminUser?.name || 'Administrator'}
              </span>
              <span className="d-block text-success" style={{ fontSize: '0.72rem' }}>
                ● Online
              </span>
            </div>
          </div>

          {/* Sidebar Navigation Menu */}
          <nav className="mt-2">
            <ul className="nav nav-pills nav-sidebar flex-column" role="menu">
              <li className="nav-header" style={{ fontSize: '0.72rem', letterSpacing: '0.5px' }}>
                MENU UTAMA
              </li>
              <li className="nav-item">
                <NavLink
                  to="/dashboard"
                  end
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) => `nav-link d-flex align-items-center ${isActive ? 'active' : ''}`}
                  style={{ gap: 10 }}
                >
                  <BarChart3 size={18} className="nav-icon" />
                  <p>Dashboard</p>
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink
                  to="/absen"
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) => `nav-link d-flex align-items-center ${isActive ? 'active' : ''}`}
                  style={{ gap: 10 }}
                >
                  <Camera size={18} className="nav-icon" />
                  <p>Absensi Selfie & RFID</p>
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink
                  to="/daftar"
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) => `nav-link d-flex align-items-center ${isActive ? 'active' : ''}`}
                  style={{ gap: 10 }}
                >
                  <Users size={18} className="nav-icon" />
                  <p>Daftar Murid</p>
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink
                  to="/kelas"
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) => `nav-link d-flex align-items-center ${isActive ? 'active' : ''}`}
                  style={{ gap: 10 }}
                >
                  <GraduationCap size={18} className="nav-icon" />
                  <p>Daftar Kelas</p>
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink
                  to="/rekap"
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) => `nav-link d-flex align-items-center ${isActive ? 'active' : ''}`}
                  style={{ gap: 10 }}
                >
                  <ClipboardList size={18} className="nav-icon" />
                  <p>Rekap Kehadiran</p>
                </NavLink>
              </li>

              <li className="nav-header mt-2" style={{ fontSize: '0.72rem', letterSpacing: '0.5px' }}>
                SISTEM & DISPLAY
              </li>
              <li className="nav-item">
                <NavLink
                  to="/pengaturan"
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) => `nav-link d-flex align-items-center ${isActive ? 'active' : ''}`}
                  style={{ gap: 10 }}
                >
                  <Settings size={18} className="nav-icon" />
                  <p>Pengaturan</p>
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink
                  to="/tv"
                  onClick={() => setMobileMenuOpen(false)}
                  className="nav-link d-flex align-items-center bg-gradient-success text-white mt-1"
                  style={{ gap: 10 }}
                  title="Buka Mode Layar TV Kiosk"
                >
                  <Tv size={18} className="nav-icon" />
                  <p>
                    Mode Layar TV
                    <span className="right badge badge-light text-success">Kiosk</span>
                  </p>
                </NavLink>
              </li>
            </ul>
          </nav>
        </div>
      </aside>

      {/* Backdrop overlay on mobile when sidebar is open */}
      {mobileMenuOpen && (
        <div
          id="sidebar-overlay"
          style={{ display: 'block' }}
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* AdminLTE Content Wrapper */}
      <div className="content-wrapper" style={{ minHeight: 'calc(100vh - 114px)' }}>
        <section className="content pt-3 pb-4">
          <div className="container-fluid">{children}</div>
        </section>
      </div>

      {/* AdminLTE Footer */}
      <footer className="main-footer d-flex justify-content-between align-items-center flex-wrap" style={{ fontSize: '0.84rem' }}>
        <div>
          <strong>{schoolInfo.schoolName || 'AbsenSI'}</strong> · Sistem Absensi Pintar (RFID + AI Wajah)
        </div>
        <div className="text-muted">
          Server Aktif
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="mobile-bottom-nav d-md-none" aria-label="Navigasi Mobile">
        <NavLink to="/dashboard" end className={({ isActive }) => `mobile-bottom-item ${isActive ? 'active' : ''}`}>
          <span className="mobile-bottom-icon"><BarChart3 size={18} /></span>
          <span>Beranda</span>
        </NavLink>
        <NavLink to="/absen" className={({ isActive }) => `mobile-bottom-item ${isActive ? 'active' : ''}`}>
          <span className="mobile-bottom-icon"><Camera size={18} /></span>
          <span>Absen</span>
        </NavLink>
        <NavLink to="/daftar" className={({ isActive }) => `mobile-bottom-item ${isActive ? 'active' : ''}`}>
          <span className="mobile-bottom-icon"><Users size={18} /></span>
          <span>Murid</span>
        </NavLink>
        <NavLink to="/rekap" className={({ isActive }) => `mobile-bottom-item ${isActive ? 'active' : ''}`}>
          <span className="mobile-bottom-icon"><ClipboardList size={18} /></span>
          <span>Rekap</span>
        </NavLink>
        <button
          type="button"
          className={`mobile-bottom-item ${mobileMenuOpen ? 'active' : ''}`}
          onClick={() => setMobileMenuOpen(v => !v)}
        >
          <span className="mobile-bottom-icon"><Menu size={18} /></span>
          <span>Menu</span>
        </button>
      </nav>
    </div>
  );
}

function Protected({ authChecking, adminUser, onLoginSuccess, onLogout, children }) {
  if (authChecking) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a', color: '#fff', gap: 10 }}>
        <Loader size={24} className="spin" /> Memeriksa sesi admin...
      </div>
    );
  }
  if (!adminUser) {
    return <LoginPage onLoginSuccess={onLoginSuccess} />;
  }
  return (
    <DashboardLayout onLogout={onLogout} adminUser={adminUser}>
      {children}
    </DashboardLayout>
  );
}

function SplashScreen({ onDone }) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), 1300);
    const doneTimer = setTimeout(() => {
      try { sessionStorage.setItem('absensi_splash_seen', '1'); } catch {}
      onDone();
    }, 1680);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`pwa-splash ${fading ? 'is-fading' : ''}`} aria-hidden="true">
      <div className="pwa-splash-glow" />
      <div className="pwa-splash-card">
        <div className="pwa-splash-logo-wrap">
          <img src="/pwa-192x192.png" alt="AbsenSI" className="pwa-splash-logo" />
        </div>
        <h1 className="pwa-splash-title">AbsenSI</h1>
        <p className="pwa-splash-subtitle">Sistem Absensi Pintar</p>
        <div className="pwa-splash-loader">
          <span className="pwa-splash-loader-bar" />
        </div>
      </div>
      <div className="pwa-splash-footer">RFID &amp; Pengenalan Wajah AI</div>
    </div>
  );
}

// Di layar TV lebar (landscape), /tv ditampilkan dalam bingkai portrait 9:16
// seukuran Vivo Y55s. ?embed=1 dipakai oleh iframe agar tidak membungkus diri sendiri.
function TvRoute() {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const isEmbed = params.get('embed') === '1';
  const forceTv = params.get('tv'); // ?tv=1 paksa mode TV, ?tv=0 matikan
  const [onTv] = useState(() =>
    window.matchMedia?.('(min-width: 1300px) and (orientation: landscape)').matches
  );
  const showFrame = forceTv === '1' || (forceTv !== '0' && onTv);
  return showFrame && !isEmbed ? <TvFramePage /> : <TvKioskPage />;
}

export default function App() {
  const [showSplash, setShowSplash] = useState(() => {
    try {
      return sessionStorage.getItem('absensi_splash_seen') !== '1';
    } catch {
      return true;
    }
  });
  const [authChecking, setAuthChecking] = useState(true);
  const [adminUser, setAdminUser] = useState(null);

  useEffect(() => {
    checkAuthMe()
      .then(res => {
        if (res.authenticated && res.user) setAdminUser(res.user);
      })
      .catch(() => {})
      .finally(() => setAuthChecking(false));
  }, []);

  async function handleLogout() {
    await logoutAdmin();
    setAdminUser(null);
    toast.success('Anda telah keluar. Dashboard terkunci.');
  }

  return (
    <BrowserRouter>
      {showSplash && <SplashScreen onDone={() => setShowSplash(false)} />}
      <Toaster position="top-center" toastOptions={{ duration: 3000 }} />
      <Routes>
        {/* Halaman Beranda Launcher Kiosk 2 Aplikasi (Admin & Absensi) */}
        <Route path="/portal" element={<KioskPortalPage />} />
        <Route path="/beranda" element={<KioskPortalPage />} />

        {/* Halaman Khusus TV Kiosk — TERBUKA UNTUK MURID, TANPA LOGIN & TANPA ADMINLTE */}
        <Route path="/" element={<TvKioskPage />} />
        <Route path="/tv" element={<TvRoute />} />
        <Route path="/kiosk" element={<TvKioskPage />} />

        {/* Halaman Admin dengan Auth & AdminLTE 3 Dashboard */}
        <Route path="/dashboard" element={<Protected authChecking={authChecking} adminUser={adminUser} onLoginSuccess={setAdminUser} onLogout={handleLogout}><DashboardPage /></Protected>} />
        <Route path="/absen" element={<Protected authChecking={authChecking} adminUser={adminUser} onLoginSuccess={setAdminUser} onLogout={handleLogout}><AbsenPage /></Protected>} />
        <Route path="/daftar" element={<Protected authChecking={authChecking} adminUser={adminUser} onLoginSuccess={setAdminUser} onLogout={handleLogout}><DaftarPage /></Protected>} />
        <Route path="/kelas" element={<Protected authChecking={authChecking} adminUser={adminUser} onLoginSuccess={setAdminUser} onLogout={handleLogout}><KelasPage /></Protected>} />
        <Route path="/kelas/:id" element={<Protected authChecking={authChecking} adminUser={adminUser} onLoginSuccess={setAdminUser} onLogout={handleLogout}><KelasDetailPage /></Protected>} />
        <Route path="/rekap" element={<Protected authChecking={authChecking} adminUser={adminUser} onLoginSuccess={setAdminUser} onLogout={handleLogout}><RekapPage /></Protected>} />
        <Route path="/pengaturan" element={<Protected authChecking={authChecking} adminUser={adminUser} onLoginSuccess={setAdminUser} onLogout={handleLogout}><SettingsPage /></Protected>} />
      </Routes>
      <PwaStatusAndUpdateBar />
      <PwaInstallBanner />
    </BrowserRouter>
  );
}
