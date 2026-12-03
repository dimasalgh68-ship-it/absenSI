import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, CheckCircle, Calendar, TrendingUp, Clock, School, ArrowRight } from 'lucide-react';
import { getStudents, getAttendance, getSummary, getSettings } from '../api';

function today() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
}

export default function DashboardPage() {
  const [stats, setStats] = useState({ students: 0, hadirHariIni: 0, totalHadir: 0, terlambat: 0 });
  const [recentAbsen, setRecentAbsen] = useState([]);
  const [summary, setSummary] = useState([]);
  const [settings, setSettings] = useState({
    schoolName: 'SMA Negeri 1 Indonesia',
    academicYear: '2026/2027',
    semester: 'Ganjil',
    jamMasuk: '07:00',
    jamTerlambat: '07:30',
    jamPulang: '14:00',
  });

  useEffect(() => {
    async function load() {
      try {
        const [students, attendance, allAttendance, sum, sett] = await Promise.all([
          getStudents(), getAttendance(today()), getAttendance(), getSummary(), getSettings().catch(() => null)
        ]);
        const activeSett = sett || settings;
        if (sett) setSettings(prev => ({ ...prev, ...sett }));
        const jamTerlambat = activeSett.jamTerlambat || '07:30';
        const jamPulang = activeSett.jamPulang || '14:00';

        const isRecordHadir = (a) => {
          const st = (a.status || '').toLowerCase();
          if (st === 'sakit' || st === 'izin' || st === 'alpa' || st === 'alpha') return false;
          const t = (a.time || '').replace('.', ':');
          if (jamPulang && t > jamPulang && st !== 'tepat waktu' && st !== 'terlambat') return false;
          return true;
        };

        const hadirTodayList = attendance.filter(isRecordHadir);
        const terlambatCount = hadirTodayList.filter(
          a => a.status === 'Terlambat' || ((a.time || '').replace('.', ':') > jamTerlambat)
        ).length;

        setStats({
          students: students.length,
          hadirHariIni: hadirTodayList.length,
          totalHadir: allAttendance.length,
          terlambat: terlambatCount,
        });
        setRecentAbsen(attendance.slice(0, 5));
        setSummary(sum.slice(0, 8));
      } catch {}
    }
    load();
  }, []);

  const pct = stats.students > 0
    ? Math.round((stats.hadirHariIni / stats.students) * 100)
    : 0;

  return (
    <div className="adminlte-dashboard">
      {/* Content Header (AdminLTE) */}
      <div className="content-header px-0 pt-0">
        <div className="d-flex justify-content-between align-items-center flex-wrap" style={{ gap: 12 }}>
          <div>
            <h1 className="m-0 font-weight-bold" style={{ fontSize: '1.6rem' }}>Dashboard</h1>
            <p className="text-muted mb-0" style={{ fontSize: '0.88rem' }}>
              <School size={14} style={{ verticalAlign: '-2px', marginRight: 5 }} />
              <strong>{settings.schoolName}</strong> · TA {settings.academicYear} ({settings.semester}) — {new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>
          <div className="callout callout-info mb-0 py-2 px-3" style={{ fontSize: '0.82rem' }}>
            <Clock size={14} className="mr-1 text-info" style={{ verticalAlign: '-2px' }} />
            Masuk: <strong>{settings.jamMasuk}</strong> · Batas Terlambat: <strong>{settings.jamTerlambat}</strong> · Pulang: <strong>{settings.jamPulang}</strong>
          </div>
        </div>
      </div>

      {/* AdminLTE Small Boxes (Stat Cards) */}
      <div className="row">
        <div className="col-lg-3 col-6">
          <div className="small-box bg-info">
            <div className="inner">
              <h3>{stats.students}</h3>
              <p>Total Murid</p>
            </div>
            <div className="icon">
              <Users size={54} style={{ opacity: 0.25 }} />
            </div>
            <Link to="/daftar" className="small-box-footer">
              Lihat Daftar Murid <ArrowRight size={13} />
            </Link>
          </div>
        </div>

        <div className="col-lg-3 col-6">
          <div className="small-box bg-success">
            <div className="inner">
              <h3>{stats.hadirHariIni}</h3>
              <p>Hadir Hari Ini</p>
            </div>
            <div className="icon">
              <CheckCircle size={54} style={{ opacity: 0.25 }} />
            </div>
            <Link to="/rekap" className="small-box-footer">
              Lihat Rekap Harian <ArrowRight size={13} />
            </Link>
          </div>
        </div>

        <div className="col-lg-3 col-6">
          <div className="small-box bg-warning">
            <div className="inner">
              <h3>{pct}<sup style={{ fontSize: '20px' }}>%</sup></h3>
              <p>Persentase Kehadiran</p>
            </div>
            <div className="icon">
              <TrendingUp size={54} style={{ opacity: 0.25 }} />
            </div>
            <Link to="/absen" className="small-box-footer">
              Buka Absensi <ArrowRight size={13} />
            </Link>
          </div>
        </div>

        <div className="col-lg-3 col-6">
          <div className="small-box bg-primary">
            <div className="inner">
              <h3>{stats.totalHadir}</h3>
              <p>Total Record Kehadiran</p>
            </div>
            <div className="icon">
              <Calendar size={54} style={{ opacity: 0.25 }} />
            </div>
            <Link to="/rekap" className="small-box-footer">
              Lihat Rekap Kehadiran <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </div>

      {/* AdminLTE Main Row Cards */}
      <div className="row">
        <div className="col-lg-7">
          <div className="card card-primary card-outline">
            <div className="card-header">
              <h3 className="card-title font-weight-bold">Kehadiran Hari Ini & Absen Terbaru</h3>
            </div>
            <div className="card-body">
              <div className="d-flex justify-content-between mb-1" style={{ fontSize: '0.88rem' }}>
                <span>Progress Kehadiran</span>
                <strong>{stats.hadirHariIni} / {stats.students} murid ({pct}%)</strong>
              </div>
              <div className="progress progress-sm mb-4">
                <div
                  className="progress-bar bg-success"
                  role="progressbar"
                  style={{ width: `${pct}%` }}
                />
              </div>

              {recentAbsen.length === 0 ? (
                <div className="text-center text-muted py-4">
                  Belum ada absensi hari ini
                </div>
              ) : (
                <ul className="products-list product-list-in-card pl-2 pr-2">
                  {recentAbsen.map(r => {
                    const st = (r.status || '').toLowerCase();
                    const t = (r.time || '').replace('.', ':');
                    const isSakit = st === 'sakit';
                    const isIzin = st === 'izin';
                    const isAlpa = !isSakit && !isIzin && (st === 'alpa' || st === 'alpha' || (settings.jamPulang && t > settings.jamPulang));
                    const isLate = !isSakit && !isIzin && !isAlpa && (r.status === 'Terlambat' || (t > settings.jamTerlambat));
                    const badgeClass = isSakit ? 'badge-info' : isIzin ? 'badge-secondary' : isAlpa ? 'badge-danger' : isLate ? 'badge-warning' : 'badge-success';
                    const badgeText = isSakit ? 'Sakit' : isIzin ? 'Izin' : isAlpa ? 'Alpha' : isLate ? 'Terlambat' : 'Tepat Waktu';
                    return (
                      <li key={r.id} className="item d-flex align-items-center justify-content-between py-2">
                        <div className="d-flex align-items-center" style={{ gap: 12 }}>
                          {r.photo ? (
                            <img src={r.photo} alt="" className="img-circle elevation-1" style={{ width: 42, height: 42, objectFit: 'cover' }} />
                          ) : (
                            <div className="img-circle bg-primary text-white d-flex align-items-center justify-content-center font-weight-bold" style={{ width: 42, height: 42 }}>
                              {r.studentName?.[0]}
                            </div>
                          )}
                          <div>
                            <div className="font-weight-bold">{r.studentName}</div>
                            <div className="text-muted" style={{ fontSize: '0.82rem' }}>
                              Kelas {r.kelas} · {r.time} WIB
                            </div>
                          </div>
                        </div>
                        <span className={`badge ${badgeClass} px-2 py-1`}>
                          {badgeText}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card card-success card-outline">
            <div className="card-header">
              <h3 className="card-title font-weight-bold">Rekap Per Murid</h3>
            </div>
            <div className="card-body p-0">
              {summary.length === 0 ? (
                <div className="text-center text-muted py-4">Belum ada data murid</div>
              ) : (
                <table className="table table-striped table-valign-middle mb-0">
                  <thead>
                    <tr>
                      <th>Nama Murid</th>
                      <th>Kelas</th>
                      <th className="text-right">Total Hadir</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.map(s => (
                      <tr key={s.studentId}>
                        <td className="font-weight-bold">{s.name}</td>
                        <td><span className="badge badge-light border">{s.kelas}</span></td>
                        <td className="text-right">
                          <span className="badge badge-info">{s.totalHadir}x</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
