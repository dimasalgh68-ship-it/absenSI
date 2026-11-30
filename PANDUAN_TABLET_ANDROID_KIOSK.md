# 📱 PANDUAN LENGKAP TABLET ANDROID FULLY KIOSK

Panduan ini mengatur tablet Android sekolah agar berfungsi sebagai **Kiosk Mandiri**:
1. Saat tablet dinyalakan, otomatis langsung membuka **Halaman Beranda Kiosk**.
2. Beranda menampilkan **2 Pilihan Aplikasi**:
   - 📸 **Presensi Siswa** (`/tv` - Scan RFID & Biometrik Wajah 0.5x Wide)
   - 🔐 **Panel Admin** (`/` - Login Guru / Operator, Rekap, Data Murid & Pengaturan)
3. Tombol Home, Back, dan Status Bar dikunci (*Lockdown*).
4. Untuk keluar dari aplikasi atau masuk ke pengaturan Android, **wajib memasukkan PIN Rahasia** (Default: `1234`).

---

## 🌟 OPSI 1: Menggunakan Aplikasi "Fully Kiosk Browser" (Paling Mudah & Standar Industri)

Aplikasi **Fully Kiosk Browser & Launcher** adalah aplikasi resmi Android yang dirancang khusus untuk keperluan ini tanpa perlu kompilasi APK rumit.

### Langkah Instalasi di Tablet:
1. Hubungkan tablet ke Wi-Fi yang sama dengan server (misal Wi-Fi: `abun`).
2. Download & Install **Fully Kiosk Browser** dari Google Play Store (atau via browser di [fully-kiosk.com](https://www.fully-kiosk.com)).
3. Buka aplikasi Fully Kiosk di tablet, izinkan semua permission (*Camera*, *Overlay*, dll).

### Langkah Konfigurasi:
Geser jari dari sisi kiri layar ke kanan untuk membuka menu pengaturan (**Settings**):

1. **Atur Start URL (Halaman Beranda 2 Menu):**
   - Buka: `Web Navigation` ➔ `Start URL`
   - Masukkan:
     ```text
     http://10.70.121.148:5173/portal
     ```
     *(Ganti `10.70.121.148` dengan IP komputer server Anda jika berubah)*

2. **Otomatis Nyala saat Tablet Dinyalakan (Start on Boot):**
   - Buka: `Device Management` ➔ Aktifkan **`Launch on Boot`** (ON).

3. **Kunci Kiosk & Wajibkan PIN untuk Keluar:**
   - Buka: `Kiosk Mode (Lock Task)` ➔ Aktifkan **`Enable Kiosk Mode`** (ON).
   - Buka: `Kiosk Mode` ➔ **`Kiosk PIN`** ➔ Masukkan PIN rahasia (contoh: `1234`).
   - Aktifkan **`Lock Safe Mode`** dan **`Disable Status Bar`** agar siswa tidak bisa menggeser notifikasi ke bawah.
   - Jadikan Fully Kiosk sebagai **Default Home App** saat diminta Android.

4. **Izin Kamera Otomatis (Tanpa Popup):**
   - Buka: `Web Content Settings` ➔ Aktifkan **`Autoplay Video`** dan **`Grant Camera Permission`** (Allow).

Selesai! Sekarang saat tablet dihidupkan, tablet langsung masuk ke halaman beranda 2 aplikasi. Jika ada yang ingin keluar atau membuka settings tablet, harus mengetik PIN.

---

## 🛠️ OPSI 2: Menggunakan Source Code Aplikasi Sendiri (Android Studio APK)

Jika Anda ingin membuat aplikasi APK tersendiri (*custom branding*), source code project Android Studio lengkap telah dibuatkan di folder:
📂 `d:\hack\android\`

### Komponen Penting:
1. **`MainActivity.kt`**:
   - Immersive Sticky Mode (Sembunyikan status bar dan bar navigasi bawah).
   - Layar tetap menyala (*FLAG_KEEP_SCREEN_ON*).
   - WebChromeClient otomatis menyetujui izin kamera WebRTC.
   - Dialog PIN native jika tombol *Back* ditekan.
   - Default PIN: `1234` atau `8888`.
2. **`BootReceiver.kt`**:
   - Menangkap sinyal `BOOT_COMPLETED` dari sistem Android dan langsung membuka aplikasi saat tablet dinyalakan.
3. **`AndroidManifest.xml`**:
   - Memiliki kategori `CATEGORY_HOME` sehingga bisa dijadikan sebagai *Launcher* utama tablet.

### Cara Build APK di Laptop:
1. Buka aplikasi **Android Studio**.
2. Pilih **Open Project** ➔ Buka folder `d:\hack\android`.
3. Tunggu Gradle Sync selesai.
4. Klik menu **Build** ➔ **Build Bundle(s) / APK(s)** ➔ **Build APK(s)**.
5. Kirim file `.apk` yang dihasilkan ke tablet Anda via kabel USB atau WhatsApp Web, lalu Install.
6. Saat pertama kali menekan tombol Home di tablet, pilih **AbsenSI Kiosk** lalu pilih **Always (Selalu)**.

---

## 🌐 Halaman Beranda Kiosk yang Tersedia

Anda juga bisa langsung menguji halaman beranda Kiosk 2 aplikasi melalui browser:
👉 **URL:** `http://localhost:5173/portal` (atau `http://10.70.121.148:5173/portal`)

### Fitur Halaman Beranda (`/portal`):
* 🕒 Jam Digital & Kalender Indonesia Real-Time.
* 📸 **Kartu 1 (Presensi Siswa):** Membuka `/tv` dengan sensor RFID & Kamera Wajah 0.5x Wide.
* 🔐 **Kartu 2 (Panel Admin):** Membuka `/login` untuk pengelolaan data murid dan rekap.
* 🔒 **Tombol Keluar Kiosk:** Membuka keypad PIN interaktif (Default PIN: `1234`).
