import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Link } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import {
  Camera, Users, ClipboardList, BarChart3, BookOpen,
  GraduationCap, Settings, Tv, LogOut, Loader, Menu, ShieldCheck
} from 'lucide-react';
import { getSettings, checkAuthMe, logoutAdmin } from './api';
import AbsenPage from './pages/AbsenPage';
import DaftarPage from './pages/DaftarPage';
import RekapPage from './pages/RekapPage';
import DashboardPage from './pages/DashboardPage';
import KelasPage from './pages/KelasPage';
import SettingsPage from './pages/SettingsPage';
import TvKioskPage from './pages/TvKioskPage';
import KioskPortalPage from './pages/KioskPortalPage';
import LoginPage from './pages/LoginPage';
import './App.css';

function DashboardLayout({ children, onLogout, adminUser }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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
    return () => window.removeEventListener('settingsUpdated', handleUpdate);
  }, []);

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
          <li className="nav-item d-none d-sm-inline-block">
            <Link to="/" className="nav-link font-weight-bold text-dark">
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
        <Link to="/" className="brand-link d-flex align-items-center" style={{ gap: 10 }}>
          <span
            className="brand-image img-circle elevation-2 d-flex align-items-center justify-content-center bg-primary text-white"
            style={{ width: 34, height: 34, marginLeft: 8 }}
          >
            <BookOpen size={18} />
          </span>
          <span className="brand-text font-weight-bold" style={{ fontSize: '1.05rem' }}>
            AbsenSI <small style={{ fontSize: '0.7rem', opacity: 0.7 }}>LTE</small>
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
                  to="/"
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
          <b>AdminLTE</b> 3.2 · Server Aktif
        </div>
      </footer>
    </div>
  );
}

export default function App() {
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

  function Protected({ children }) {
    if (authChecking) {
      return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a', color: '#fff', gap: 10 }}>
          <Loader size={24} className="spin" /> Memeriksa sesi admin...
        </div>
      );
    }
    if (!adminUser) {
      return <LoginPage onLoginSuccess={(u) => setAdminUser(u)} />;
    }
    return (
      <DashboardLayout onLogout={handleLogout} adminUser={adminUser}>
        {children}
      </DashboardLayout>
    );
  }

  return (
    <BrowserRouter>
      <Toaster position="top-center" toastOptions={{ duration: 3000 }} />
      <Routes>
        {/* Halaman Beranda Launcher Kiosk 2 Aplikasi (Admin & Absensi) */}
        <Route path="/portal" element={<KioskPortalPage />} />
        <Route path="/beranda" element={<KioskPortalPage />} />

        {/* Halaman Khusus TV Kiosk — TERBUKA UNTUK MURID, TANPA LOGIN & TANPA ADMINLTE */}
        <Route path="/tv" element={<TvKioskPage />} />
        <Route path="/kiosk" element={<TvKioskPage />} />

        {/* Halaman Admin dengan Auth & AdminLTE 3 Dashboard */}
        <Route path="/" element={<Protected><DashboardPage /></Protected>} />
        <Route path="/absen" element={<Protected><AbsenPage /></Protected>} />
        <Route path="/daftar" element={<Protected><DaftarPage /></Protected>} />
        <Route path="/kelas" element={<Protected><KelasPage /></Protected>} />
        <Route path="/rekap" element={<Protected><RekapPage /></Protected>} />
        <Route path="/pengaturan" element={<Protected><SettingsPage /></Protected>} />
      </Routes>
    </BrowserRouter>
  );
}
