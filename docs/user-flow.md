# SekolahQ – Wireframe & User Flow
**Version:** 2.0 MVP
**Fokus:** Mobile-first (PWA) + Web Dashboard (Admin/Guru)
**Format:** Mermaid Flows + Text Wireframes + Error States + Offline Behavior
**Status:** Living Document

---

## 0. Prinsip Desain

| Prinsip | Implementasi |
|---------|-------------|
| Responsive-first | Web app satu codebase, layout adaptif: bottom nav di ≤768px, sidebar di ≥1024px |
| Mobile-friendly | 80%+ user akses via HP Android, semua layout 375px baseline, touch targets ≥44px |
| PWA installable | Bisa di-install via browser (Add to Home Screen) tanpa App Store untuk sekarang |
| Mobile native (Phase 2) | Expo app akan pakai logic yang sama (shared `@sekolahq/api-client` package) |
| Tap-first | Aksi kritis max 3 tap dari home |
| Offline-aware | UI harus tunjukkan status online/offline, queue indicator |
| Notification-layered | In-app → Push PWA → WA (fallback saja, bukan primary) |
| Role-aware navigation | Tiap role lihat nav yang berbeda, tidak ada menu "abu-abu/disable" |
| Error-first design | Setiap flow punya happy path + error path yang jelas |

---

## 1. App Navigation Architecture

```
SekolahQ App
├── Auth Layer (Unauthenticated)
│   ├── Splash / Landing
│   ├── Login (HP + OTP)
│   ├── Onboarding Wizard (Kepala Sekolah – first time)
│   └── Invite Accept (Guru / TU / Orang Tua via link)
│
├── Parent Portal (Bottom Nav)
│   ├── Home (Dashboard)
│   ├── Attendance (Absensi anak)
│   ├── Finance (SPP + Riwayat)
│   ├── Reports (Rapor + Nilai)
│   └── More (Chat Guru, School Wall, Profil)
│
├── Teacher Portal (Bottom Nav)
│   ├── Home (Kelas hari ini)
│   ├── Attendance (Quick absensi)
│   ├── Grades (Input nilai)
│   ├── Assignments (Tugas)
│   └── More (Chat, Rapor, Jadwal)
│
├── Student Portal (Bottom Nav)
│   ├── Home (Jadwal + tugas hari ini)
│   ├── Assignments (Submit tugas)
│   ├── Grades (Nilai)
│   ├── Schedule (Jadwal lengkap)
│   └── More (Library, Profil)
│
└── Admin Panel (Web – Sidebar Nav)
    ├── Dashboard (Overview)
    ├── Students (CRUD)
    ├── Teachers (CRUD)
    ├── Finance (SPP dashboard)
    ├── Modules (Manager)
    ├── Reports (Dapodik, BOS)
    └── Settings (Profil sekolah)
```

---

## 2. Auth & Onboarding Flows

### 2.1 Login Flow (Semua Role)

```mermaid
flowchart TD
    A([App Launch]) --> B{First Launch?}
    B -->|Ya| C[Splash: SekolahQ Logo\n+ Tagline 2 detik]
    B -->|Tidak| D{Punya Token Valid?}
    C --> E[Login Screen]
    D -->|Ya| F[Auto-login → Redirect ke portal role]
    D -->|Tidak| E

    E --> G[Input nomor HP\n+62 format]
    G --> H[Tap 'Kirim OTP']
    H --> I{Nomor terdaftar?}
    I -->|Tidak| J[Error: Nomor tidak ditemukan\nSaran: Hubungi sekolah Anda]
    I -->|Ya| K[OTP dikirim via SMS/WA]
    K --> L[Input 6-digit OTP\nCountdown 120 detik]
    L --> M{OTP Valid?}
    M -->|Tidak / Expired| N[Error: OTP salah\nMaks 3x → Locked 5 menit]
    M -->|Ya| O{First Login?}
    O -->|Ya| P[Setup PIN 6 digit\n+ Nama lengkap konfirmasi]
    O -->|Tidak| Q{User role?}
    P --> Q
    Q -->|Orang Tua| R[Parent Portal]
    Q -->|Guru| S[Teacher Portal]
    Q -->|Siswa| T[Student Portal]
    Q -->|Admin/TU| U[Admin Panel]
    Q -->|Kepala Sekolah| V{First time school setup?}
    V -->|Ya| W[Onboarding Wizard → Section 2.2]
    V -->|Tidak| U
```

**Wireframe – Login Screen:**
```
[Status Bar]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
         [Logo SekolahQ]

      Masuk ke Akun Anda

  Nomor HP
  ┌─────────────────────────────┐
  │ +62 │ 812-XXXX-XXXX        │
  └─────────────────────────────┘

  ┌─────────────────────────────┐
  │         Kirim OTP           │  ← Biru #1A73E8
  └─────────────────────────────┘

  ─────────── atau ───────────

  ┌─────────────────────────────┐
  │    Scan QR dari Sekolah     │  ← Secondary
  └─────────────────────────────┘

  Belum punya akun?
  Hubungi admin sekolah Anda

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

**Wireframe – OTP Screen:**
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  [← Kembali]

  Verifikasi Nomor HP

  Kode dikirim ke +62 812-XXXX-XXXX

  ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐
  │ _ │ │ _ │ │ _ │ │ _ │ │ _ │ │ _ │
  └───┘ └───┘ └───┘ └───┘ └───┘ └───┘

  Kirim ulang dalam 01:45

  [Keyboard numpad auto-muncul]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

### 2.2 School Onboarding Wizard (Kepala Sekolah – First Time)

*Target: sekolah bisa live < 3 hari. Wizard ini di web (desktop recommended).*

```mermaid
flowchart TD
    A([Kepala Sekolah verified]) --> B[Wizard Step 1/5:\nProfil Sekolah]
    B --> C{NPSN Valid?}
    C -->|Tidak| D[Error: NPSN tidak ditemukan\ndi database Kemendikbud\nTetap bisa lanjut dengan flag manual]
    C -->|Ya| E[Auto-fill nama sekolah\nfrom Dapodik API]
    D --> F[Input manual: nama, alamat,\njenjang, logo, akreditasi]
    E --> F
    F --> G[Wizard Step 2/5:\nPilih Module]
    
    G --> H[Checklist module:\n✅ Attendance\n✅ Finance\n✅ Communication\n☐ Education\n☐ AI Features]
    H --> I{Ada dependency?\ne.g. AI butuh Education}
    I -->|Ya| J[Warning: 'AI Features butuh\nEducation diaktifkan lebih dulu']
    I -->|Tidak| K[Wizard Step 3/5:\nSetup Tahun Ajaran & Kelas]
    J --> K
    
    K --> L[Input: tahun ajaran\nsemester aktif\ndaftar kelas e.g. 7A, 7B, 8A]
    L --> M[Wizard Step 4/5:\nImport Data]
    
    M --> N{Metode import?}
    N -->|Upload Excel| O[Download template → isi → upload]
    N -->|Input Manual| P[Form add siswa satu-satu]
    N -->|Skip dulu| Q[Lanjut, tambah nanti]
    
    O --> R[Validasi baris per baris\nPreview tabel sebelum commit]
    R --> S{Ada error?}
    S -->|Ya| T[Highlight baris error\nDownload error report\nFix & re-upload]
    S -->|Tidak| U[Commit import]
    P --> U
    Q --> U
    T --> R
    
    U --> V[Wizard Step 5/5:\nUndang Tim & Orang Tua]
    V --> W[Generate link undangan guru/TU\nGenerate QR undangan orang tua\nCopy blast WA template]
    W --> X[Dashboard konfirmasi:\nX siswa • Y guru • Z module aktif]
    X --> Y([Admin Panel – Ready])
```

**Wireframe – Step 2: Pilih Module:**
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Setup SekolahQ  ● ● ○ ○ ○  Step 2/5

  Pilih Fitur untuk Sekolah Anda

  ┌──────────────────────────────────┐
  │ ✅ Presensi Digital         Wajib│
  │    Absensi + notif orang tua     │
  └──────────────────────────────────┘
  ┌──────────────────────────────────┐
  │ ✅ Pembayaran SPP           Wajib│
  │    VA + QRIS + reminder WA       │
  └──────────────────────────────────┘
  ┌──────────────────────────────────┐
  │ ☐  Rapor & Nilai                │
  │    Input nilai + rapor Merdeka   │  ← Toggle
  └──────────────────────────────────┘
  ┌──────────────────────────────────┐
  │ ☐  Fitur AI                     │
  │    Komentar rapor otomatis       │
  │    ⚠️ Butuh Rapor & Nilai aktif  │  ← Warning
  └──────────────────────────────────┘

  Bisa ditambah/dikurangi kapan saja

  [Kembali]              [Lanjutkan →]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

### 2.3 Invite Acceptance Flow (Guru / TU / Orang Tua)

```mermaid
flowchart TD
    A([User klik link undangan / scan QR]) --> B[Landing: Undangan dari SMA Nusantara]
    B --> C{Sudah punya akun?}
    C -->|Tidak| D[Input nama lengkap + nomor HP]
    C -->|Ya| E[Login dengan HP + OTP]
    D --> F[OTP Verification]
    E --> F
    F --> G{Role undangan?}
    G -->|Guru| H[Konfirmasi: mata pelajaran,\nkelas yang diajar]
    G -->|Orang Tua| I[Konfirmasi: nama anak,\nkelas anak]
    G -->|TU| J[Selesai langsung]
    H --> K[Portal sesuai role]
    I --> K
    J --> K
```

---

## 3. Parent Flows

### 3.1 Parent Home Dashboard

**Wireframe:**
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Halo, Bu Sinta 👋        [🔔 3]
  SMA Nusantara

  ┌──────────────────────────────┐
  │  Adi Pratama · Kelas 10A     │  ← Pill selector (multi-anak)
  │  ▼ Ganti anak                │
  └──────────────────────────────┘

  ┌─────────────┐  ┌─────────────┐
  │ Absensi     │  │ SPP April   │
  │ ✅ Hadir    │  │ Rp 750.000  │
  │ 07:12 WIB   │  │ ⚠️ Belum    │
  │             │  │   Bayar     │
  └─────────────┘  └─────────────┘

  Pengumuman Terbaru
  ┌──────────────────────────────┐
  │ 📌 Libur Idul Adha 5-7 Juni  │
  │    2 jam lalu · Belum dibaca │
  └──────────────────────────────┘
  ┌──────────────────────────────┐
  │ 📚 Pengumpulan tugas B.Indo  │
  │    deadline besok 23:59      │
  └──────────────────────────────┘

  Aksi Cepat
  ┌───────┐ ┌───────┐ ┌───────┐ ┌───────┐
  │Absensi│ │Bayar  │ │Rapor  │ │Chat   │
  │  📋   │ │  💳   │ │  📊   │ │  💬   │
  └───────┘ └───────┘ └───────┘ └───────┘

  ─── Home ─── Absensi ─── SPP ─── Rapor ─── ···
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

**Catatan multi-anak:** Jika orang tua punya > 1 anak, ada pill selector di bawah greeting. Notif badge di bell menampilkan total semua anak.

---

### 3.2 Attendance View Flow (Parent)

```mermaid
flowchart TD
    A([Parent tap Absensi]) --> B[Attendance Screen\nKalender mini + status hari ini]
    B --> C{Status hari ini?}
    C -->|Hadir| D[Tampil hijau: waktu check-in]
    C -->|Alpha| E[Tampil merah + CTA:\nLaporkan keterangan]
    C -->|Belum tercatat| F[Tampil abu: belum ada data\nNotif akan masuk setelah guru input]
    
    E --> G[Modal: Kirim keterangan\nSakit / Izin + keterangan teks]
    G --> H[Pesan terkirim ke guru wali kelas]
    
    B --> I[Scroll ke bawah: Riwayat bulan ini]
    I --> J[Filter: bulan, status]
    J --> K[Export PDF rekap absensi\nuntuk keperluan admin sekolah lain]
```

**Wireframe – Attendance Screen:**
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  [← Kembali]  Kehadiran Adi

  April 2026
  ┌──────────────────────────────┐
  │ M  S  S  R  K  J  S         │
  │          1  2  3  4  5       │
  │  7  8  9 10 11 12 13         │
  │ 14 15 16 17 18 19 20         │
  │[21]22 23 24 25 26 27         │  ← hari ini
  └──────────────────────────────┘
    🟢 Hadir  🔴 Alpha  ⚪ Libur

  Hari ini, Senin 21 April
  ┌──────────────────────────────┐
  │ ✅ HADIR                     │
  │    Check-in: 07:12 WIB       │
  │    Dicatat oleh: Pak Budi    │
  └──────────────────────────────┘

  Riwayat Bulan Ini
  21 Apr ✅ Hadir 07:12
  20 Apr ✅ Hadir 07:08
  19 Apr ✅ Hadir 07:21
  18 Apr 🔴 Alpha   [Sudah lapor →]
  17 Apr ✅ Hadir 07:05

  [Lihat semua]        [Export PDF]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

### 3.3 SPP Payment Flow (Parent)

```mermaid
flowchart TD
    A([Parent tap Bayar SPP]) --> B[Daftar tagihan aktif]
    B --> C{Ada tagihan?}
    C -->|Tidak| D[Layar: Semua tagihan lunas 🎉]
    C -->|Ya| E[Pilih tagihan: SPP April + nominal]
    
    E --> F{Cicilan diaktifkan\nsekolah?}
    F -->|Ya| G[Pilih: Bayar penuh / Cicil\nInput nominal cicilan]
    F -->|Tidak| H[Nominal fixed]
    G --> I[Pilih metode bayar]
    H --> I
    
    I --> J{Metode?}
    J -->|VA BCA| K[Generate / tampilkan\nnomor VA + instruksi]
    J -->|VA Mandiri| K
    J -->|QRIS| L[Generate QR code\nCountdown 15 menit]
    J -->|GoPay| M[Deep-link ke GoPay app]
    J -->|OVO| M
    
    K --> N[Polling status 30 detik]
    L --> N
    M --> N
    
    N --> O{Payment confirmed\nvia webhook?}
    O -->|Ya| P[Layar sukses:\nKwitansi PDF + push notif]
    O -->|Timeout 30 menit| Q[Tagihan masih terbuka\nUser bisa coba lagi]
    O -->|Gagal / Error| R[Error screen:\nCoba metode lain\nHubungi admin jika berlanjut]
    
    P --> S[Update saldo dashboard]
```

**Wireframe – Pilih Metode Bayar:**
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  [← Kembali]  Bayar SPP

  SPP April 2026 – Adi Pratama
  Kelas 10A · SMA Nusantara

  ┌──────────────────────────────┐
  │ Total: Rp 750.000            │
  └──────────────────────────────┘

  Pilih Cara Bayar:

  ┌──────────────────────────────┐
  │ 🏦 Transfer Bank (VA)        │  ← Expand
  │    BCA · Mandiri · BNI · BRI │
  └──────────────────────────────┘
  ┌──────────────────────────────┐
  │ 📷 QRIS                      │  ← Recommended
  │    Scan dari app manapun     │
  └──────────────────────────────┘
  ┌──────────────────────────────┐
  │ 📱 E-Wallet                  │  ← Expand
  │    GoPay · OVO · DANA · ShopeePay│
  └──────────────────────────────┘

  ┌──────────────────────────────┐
  │       Lanjutkan Bayar        │  ← Biru
  └──────────────────────────────┘
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

**Wireframe – QRIS Screen:**
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  [← Kembali]  QRIS

  Scan dengan aplikasi m-banking
  atau e-wallet apapun

  ┌──────────────────────────────┐
  │                              │
  │     ████████████████         │
  │     ██  ██  ██  ██           │
  │     ████████████████         │  ← QR Code
  │                              │
  └──────────────────────────────┘

  SPP April · Rp 750.000
  Berlaku: 14:32 (13 menit lagi)

  [Simpan QR]    [Bagikan]

  Menunggu konfirmasi pembayaran...
  ⟳ [spinner]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

### 3.4 Digital Rapor Flow (Parent)

```mermaid
flowchart TD
    A([Parent tap Rapor]) --> B[Pilih semester:\nSemester 1 / Semester 2]
    B --> C[Rapor overview: nilai rata-rata\nrangking kelas jika diaktifkan]
    C --> D[Scroll: nilai per mapel\n+ deskripsi AI]
    D --> E{AI comment di-generate?}
    E -->|Ya| F[Tampil komentar kualitatif\nper mapel + komentar wali kelas]
    E -->|Belum| G[Placeholder: Guru belum\nfinalisasi rapor]
    F --> H[Profil Pelajar Pancasila\n6 dimensi + deskripsi]
    H --> I[Absensi rekap semester]
    I --> J[Button: Download PDF]
    J --> K[Generate PDF dengan\nkop sekolah, TTD, stempel]
```

---

### 3.5 Parent-Teacher Chat Flow

```mermaid
flowchart TD
    A([Parent tap Chat Guru]) --> B[Daftar guru anak:\nGuru Mapel + Wali Kelas]
    B --> C[Pilih guru]
    C --> D[Chat 1-on-1]
    D --> E{Guru online?}
    E -->|Ya| F[Chat real-time]
    E -->|Tidak| G[Chat async,\nguru notif saat buka app]
    F --> H{Pesan berhasil kirim?}
    G --> H
    H -->|Ya| I[Centang 1 terkirim\nCentang 2 dibaca]
    H -->|Gagal offline| J[Pesan di-queue,\nbadge 'Menunggu terkirim']
    
    D --> K[Upload foto\ne.g. foto tugas, surat dokter]
    K --> L[Preview foto → Kirim]
```

**Wireframe – Chat Screen:**
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  [←]  Pak Budi (Wali Kelas 10A)
       Terakhir aktif 10 menit lalu

  ─────────── Hari Ini ───────────

                     Pak Budi, 07:35
              "Adi terlambat hari ini ✓✓"

  Terima kasih Pak, ada keperluan     14:02
  keluarga pagi tadi.

                         [Kirim ✓✓]

  ─────────────────────────────────

  ┌──────────────────────────┬───┐
  │ Tulis pesan...           │ 📎│  ← attach
  └──────────────────────────┴───┘
  [😊]                         [➤]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

## 4. Teacher Flows

### 4.1 Teacher Home Dashboard

**Wireframe:**
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Selamat Pagi, Pak Budi 👋  [🔔]
  Senin, 21 April 2026

  Agenda Hari Ini
  ┌──────────────────────────────┐
  │ 07:00  Absensi 10A    ⏰ NOW │  ← CTA merah
  │ 09:00  Mat · 10B             │
  │ 11:00  Mat · 10A             │
  │ 13:00  Piket                 │
  └──────────────────────────────┘

  Tugas Menunggu Review: 12 🔴
  Komentar Rapor: 8 belum selesai

  ┌───────┐ ┌───────┐ ┌───────┐
  │Absensi│ │ Nilai │ │ Tugas │
  │  📋   │ │  📊   │ │  📝   │
  └───────┘ └───────┘ └───────┘

  ─── Home ─── Absensi ─── Nilai ─── Tugas ─── ···
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

### 4.2 Quick Attendance Flow (Teacher) — Critical Path

```mermaid
flowchart TD
    A([Guru tap Absensi]) --> B{Koneksi internet?}
    B -->|Online| C[Ambil daftar siswa dari server]
    B -->|Offline| D[Ambil daftar siswa dari cache lokal\nBadge: Mode Offline]
    C --> E[Pilih kelas jika multi-kelas]
    D --> E
    E --> F[Daftar siswa dengan foto kecil]
    
    F --> G[Default: semua Hadir ✅]
    G --> H[Guru ubah yang tidak hadir:\nTap nama → pilih Sakit/Izin/Alpha]
    H --> I[Guru tap 'Simpan Absensi']
    
    I --> J{Online saat submit?}
    J -->|Ya| K[POST ke server\nTimestamp recorded_at = sekarang]
    J -->|Tidak| L[Simpan ke IndexedDB queue\nTampil badge: '1 absensi menunggu sync']
    
    K --> M{Server response?}
    M -->|200 OK| N[Konfirmasi ✅\nNotif WA ke orang tua terkirim\nvia background job]
    M -->|Conflict: sudah ada data| O[Alert: Absensi kelas ini\nsudah diisi oleh guru lain\nTampilkan data existing]
    M -->|Error server| P[Fallback ke offline queue]
    
    L --> Q[Ketika online kembali:\nauto-sync background]
    Q --> R{Conflict saat sync?}
    R -->|Tidak| N
    R -->|Ya| S[Tampil notif: 'Ada konflik absensi\nHarap review']
    
    N --> T[Parent notification sent:\nPush PWA terlebih dulu\nWA jika parent belum buka app > 10 menit]
```

**Wireframe – Quick Attendance:**
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  [←]  Absensi Senin, 21 Apr
       Kelas 10A · Matematika

  [🔴 OFFLINE MODE]  ← banner jika offline
  Data lokal tersimpan, akan sync otomatis

  🔍 Cari siswa...

  ┌──────────────────────────────┐
  │ [foto] Adi Pratama      [✅] │  ← tap → menu
  │ [foto] Budi Santoso     [✅] │
  │ [foto] Citra Dewi       [✅] │
  │ [foto] Dina Rahayu      [✅] │
  │ [foto] Edo Kurniawan    [🤒] │  ← Sakit, warna kuning
  └──────────────────────────────┘

  Tap status untuk ubah:
  [✅ Hadir] [🤒 Sakit] [📝 Izin] [❌ Alpha]

  Summary: 29 Hadir · 1 Sakit · 0 Izin · 0 Alpha

  ┌──────────────────────────────┐
  │    Simpan Absensi (30/30)    │  ← Hijau
  └──────────────────────────────┘
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

### 4.3 Grade Input Flow (Teacher)

```mermaid
flowchart TD
    A([Guru tap Nilai]) --> B[Pilih kelas → mapel]
    B --> C[Pilih jenis penilaian:\nHarian / UTS / UAS / Proyek]
    C --> D[Input nama assessment\ne.g. 'Ulangan Bab 3 - Persamaan Linear']
    D --> E[Set bobot penilaian\ne.g. Harian 30%, UTS 35%, UAS 35%]
    E --> F[Input nilai per siswa\nGrid: nama siswa + input angka]
    
    F --> G{Nilai di luar range?}
    G -->|< 0 atau > 100| H[Inline warning: nilai tidak valid]
    G -->|Valid| I[Preview: nilai rata-rata kelas\nautomatis dihitung]
    
    I --> J[Simpan draft / Publish]
    J --> K{Publish?}
    K -->|Draft| L[Nilai hanya terlihat guru\nbisa diedit kapan saja]
    K -->|Publish| M[Nilai terlihat orang tua & siswa\nNotif dikirim]
    
    M --> N[Nilai masuk ke kalkulasi\nbobot rapor otomatis]
```

**Wireframe – Grade Input Grid:**
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  [←]  Input Nilai – Kelas 10A
       Matematika · Ulangan Bab 3

  Bobot: Harian (30%)

  Siswa                  Nilai
  ─────────────────────────────
  Adi Pratama            [92]
  Budi Santoso           [78]
  Citra Dewi             [88]
  Dina Rahayu            [ _]  ← sedang diisi
  Edo Kurniawan          [85]
  ...

  Rata-rata kelas: 85.7
  Tertinggi: 95 · Terendah: 62

  [Simpan Draft]    [Publish Nilai]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

### 4.4 AI Rapor Comment Flow (Teacher)

```mermaid
flowchart TD
    A([Guru tap Rapor → Buat Komentar]) --> B[Pilih siswa]
    B --> C[Tampil ringkasan:\nnilai per mapel + tren + absensi]
    C --> D[Tap 'Generate AI Comment']
    
    D --> E{AI Module aktif?}
    E -->|Tidak| F[Tampil form input manual\ntanpa AI]
    E -->|Ya| G[Data dianonymisasi:\nnama → ID acak]
    G --> H[Kirim ke LLM:\nOllama on-premise atau OpenAI]
    H --> I{LLM response?}
    I -->|Sukses| J[Tampil komentar generated\nEditable text area]
    I -->|Timeout / Error| K[Tampil form manual\nError message: AI tidak tersedia]
    
    J --> L[Guru review & edit]
    L --> M{Puas?}
    M -->|Tidak| N[Tap 'Generate ulang'\nOpsional: tambah konteks manual]
    M -->|Ya| O[Simpan komentar]
    N --> H
    O --> P[Komentar tersimpan ke rapor siswa]
    P --> Q{Semua siswa sudah\ndapat komentar?}
    Q -->|Tidak| R[Lanjut ke siswa berikutnya]
    Q -->|Ya| S[Finalisasi rapor kelas\nTandatangani digital]
```

---

### 4.5 Broadcast to Parents Flow (Teacher)

```mermaid
flowchart TD
    A([Guru tap Broadcast]) --> B[Buat pesan:\nTitle + konten rich text]
    B --> C[Pilih penerima:\nKelas 10A / Semua kelas saya / Siswa tertentu]
    C --> D[Preview pesan]
    D --> E[Pilih channel:\n☑ School Wall\n☑ Push Notification\n☐ WhatsApp juga]
    E --> F{WA dipilih?}
    F -->|Ya| G[Warning: WA blast pakai\nkredit gateway sekolah\nEstimasi: X kredit untuk Y penerima]
    F -->|Tidak| H[Kirim]
    G --> I{Konfirmasi?}
    I -->|Ya| H
    I -->|Tidak| J[Kirim push + wall saja]
    H --> K[Background job: kirim push notif\nBatch WA jika dipilih]
    K --> L[Dashboard: X terkirim\nY dibaca / Z belum]
```

---

## 5. Student Flows

### 5.1 Student Home Dashboard

**Wireframe:**
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Hai, Adi 👋              [🔔 2]
  Senin, 21 April 2026

  Jadwal Hari Ini
  ┌──────────────────────────────┐
  │ 07:00  Upacara               │  ← abu-abu, selesai
  │ 08:30  Matematika · R.10A    │  ← hijau, sekarang
  │ 10:15  Bahasa Indonesia      │
  │ 12:00  ISHOMA                │
  │ 13:00  Fisika · R.10B        │
  └──────────────────────────────┘

  Tugas Mendekati Deadline
  ┌──────────────────────────────┐
  │ 🔴 B.Indonesia Essay  BESOK  │
  │ 🟡 Fisika Laporan    3 hari  │
  └──────────────────────────────┘

  ─── Home ─── Tugas ─── Nilai ─── Jadwal ─── ···
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

### 5.2 Assignment Submission Flow (Student)

```mermaid
flowchart TD
    A([Siswa tap Tugas]) --> B[Daftar tugas:\nBelum dikumpul / Sudah / Terlambat]
    B --> C[Pilih tugas]
    C --> D[Detail tugas:\ndeskripsi + deadline + attachment guru]
    D --> E[Tap 'Kumpulkan Tugas']
    E --> F{Jenis submission?}
    F -->|Upload file| G[Pilih file PDF/Word/gambar\nMaks 10MB]
    F -->|Upload foto| H[Kamera atau galeri\nMulti-foto support]
    F -->|Link| I[Paste URL Google Drive/Slides]
    F -->|Teks| J[Input teks langsung]
    
    G --> K[Preview]
    H --> K
    I --> K
    J --> K
    
    K --> L{Koneksi online?}
    L -->|Ya| M[Upload + Submit]
    L -->|Tidak| N[Simpan draft offline\nAuto-submit saat online]
    
    M --> O{Sebelum deadline?}
    O -->|Ya| P[Konfirmasi: Tugas terkumpul ✅\nTimestamp tersimpan]
    O -->|Tidak| Q[Warning: Pengumpulan terlambat\nGuru akan melihat status Terlambat]
    Q --> P
    N --> R[Badge: Tugas menunggu submit\nauto-kirim saat online]
```

---

## 6. Admin / TU Flows

### 6.1 Admin Dashboard (Web)

**Wireframe – Desktop:**
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
│ SekolahQ          SMA Nusantara       Pak Hendra  [⚙️][🔔] │
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
│  📊 Dashboard   │  KPI Hari Ini – Senin 21 April          │
│  👥 Siswa        │  ┌──────────┐ ┌──────────┐ ┌──────────┐ │
│  👨‍🏫 Guru         │  │ Kehadiran│ │   SPP    │ │  Tugas   │ │
│  💰 Keuangan     │  │  94.2%   │ │ 68% lunas│ │ 142 baru │ │
│  📦 Module       │  └──────────┘ └──────────┘ └──────────┘ │
│  📤 Laporan      │                                         │
│  ⚙️  Pengaturan  │  SPP Outstanding               [Detail] │
│                 │  ┌──────────────────────────────────────┐ │
│                 │  │ Kelas 10A  Rp 3.750.000 (5 siswa)    │ │
│                 │  │ Kelas 10B  Rp 1.500.000 (2 siswa)    │ │
│                 │  └──────────────────────────────────────┘ │
│                 │                                         │
│                 │  [Kirim Reminder WA]  [Export Excel]    │
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

### 6.2 Finance Dashboard & Overdue Reminder Flow

```mermaid
flowchart TD
    A([Admin buka Finance]) --> B[Dashboard: total tagihan\nvs terkumpul vs outstanding]
    B --> C[Filter: bulan, kelas, status]
    C --> D[Tabel: nama siswa, nominal, status, jatuh tempo]
    
    D --> E{Aksi?}
    E -->|Kirim reminder manual| F[Pilih siswa belum bayar\nPreview pesan WA template]
    E -->|Lihat riwayat| G[Riwayat pembayaran + kwitansi]
    E -->|Export| H[Export Excel/PDF per kelas]
    E -->|Setup auto-reminder| I[Konfigurasi:\nH-3, H-0, H+3 kirim WA otomatis]
    
    F --> J{Konfirmasi blast?}
    J -->|Ya| K[Background job: kirim WA ke\norang tua yang belum bayar]
    K --> L[Log: berapa pesan terkirim/gagal]
    
    I --> M[Save ke school config\nCron job jalan setiap hari 08:00]
```

---

### 6.3 Module Manager Flow

```mermaid
flowchart TD
    A([Admin buka Module Manager]) --> B[Daftar semua module:\nstatus aktif/nonaktif + versi]
    
    B --> C{Aksi?}
    C -->|Enable module| D{Ada dependency\nyang belum aktif?}
    D -->|Ya| E[Warning: 'Module AI membutuhkan\nEducation aktif lebih dulu'\nLink: aktifkan Education dulu]
    D -->|Tidak| F[Konfirmasi enable]
    F --> G[Run onEnable hook:\nprovision database tables\nSetup default config]
    G --> H[Module aktif\nNav & routes di-reload]
    
    C -->|Disable module| I{Ada data di module ini?}
    I -->|Ya| J[Warning kuat:\n'Menonaktifkan Finance akan\nsembunyikan data SPP.\nData tidak dihapus.'\nKetik KONFIRMASI untuk lanjut]
    I -->|Tidak| K[Konfirmasi biasa]
    J --> L{Ketik konfirmasi?}
    L -->|Ya| M[Run onDisable hook:\nsembunyikan nav\npreserve data di DB]
    L -->|Tidak| N[Batalkan]
    K --> M
    
    C -->|Upgrade modul| O[Tampil changelog\nperubahan versi]
    O --> P[Run migration\nTest rollback available?]
    P --> Q{Migration sukses?}
    Q -->|Ya| R[Module diupgrade]
    Q -->|Tidak| S[Auto-rollback\nAlert admin]
```

**Wireframe – Module Manager:**
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Pengelola Module SekolahQ
  Aktifkan atau nonaktifkan fitur sekolah Anda

  Module Inti (tidak bisa dinonaktifkan)
  ──────────────────────────────────────────
  🔒 Sistem Dasar             v2.1.0  [Aktif]
  🔒 Manajemen Pengguna       v2.1.0  [Aktif]

  Module Fitur
  ──────────────────────────────────────────
  ✅ Presensi Digital         v1.3.0  [ON ●]
     30 hari data tersimpan

  ✅ Pembayaran SPP            v1.2.1  [ON ●]
     Rp 24.750.000 diproses bulan ini

  ✅ Papan Pengumuman          v1.0.5  [ON ●]

  ☐  Rapor & Penilaian        v1.1.0  [OFF ○]  [Aktifkan]

  ☐  Fitur AI                 v1.0.0  [OFF ○]  [Aktifkan]
     ⚠️ Butuh Rapor & Penilaian aktif

  ☐  Integrasi RFID           v0.9.0  [OFF ○]  [Aktifkan]
     Butuh hardware RFID terpasang
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

### 6.4 Dapodik Export Flow

```mermaid
flowchart TD
    A([Admin buka Laporan → Dapodik]) --> B[Pilih jenis export:\nData Siswa / Data Guru / Nilai / Kehadiran]
    B --> C[Pilih periode: semester / tahun ajaran]
    C --> D[Preview: jumlah record\nyang akan diekspor]
    D --> E{Validasi data lengkap?}
    E -->|Ada field kosong| F[Warning list:\n'12 siswa tidak punya NISN\n5 guru tidak punya NIP'\nBisa lanjut dengan catatan]
    E -->|Lengkap| G[Generate Excel]
    F --> H{Tetap export?}
    H -->|Ya| G
    H -->|Tidak| I[Kembali lengkapi data]
    G --> J[Preview file Excel\nsesuai template Kemendikbud terbaru]
    J --> K[Download file]
    K --> L[Log: tanggal export,\nuser yang export, checksum file]
```

---

## 7. Notification Flow (Cross-Cutting)

### 7.1 Notification Priority Stack

```mermaid
flowchart TD
    A([Event terjadi:\ne.g. siswa alpha]) --> B[Notification Engine]
    
    B --> C[Selalu: In-app notification\ndisimpan ke DB, muncul di bell icon]
    
    C --> D{User punya PWA\nterinstall & permission granted?}
    D -->|Ya| E[Kirim Push Notification\nvia Web Push API]
    D -->|Tidak| F[Skip push]
    
    E --> G{User buka notif\ndalam 10 menit?}
    F --> G
    G -->|Ya| H[Selesai, tidak perlu WA]
    G -->|Tidak / Push gagal| I{WA Gateway aktif\ndan user opt-in WA?}
    I -->|Ya| J[Kirim WA via Fonnte\ngunakan template approved]
    I -->|Tidak| K[Cukup in-app saja]
    J --> L{WA terkirim?}
    L -->|Ya| M[Log: delivered via WA]
    L -->|Gagal rate-limit| N[Queue retry 5 menit]
    L -->|Gagal permanen| O[Log failure,\nalert admin jika volume tinggi]
```

### 7.2 Notification Templates

| Event | Push Title | WA Template |
|-------|-----------|-------------|
| Siswa alpha | "⚠️ Adi belum hadir hari ini" | "Yth. Bu Sinta, Adi Pratama (10A) belum tercatat hadir per 07:30 WIB. Konfirmasi: [link]" |
| SPP jatuh tempo H-3 | "Pengingat SPP April" | "Tagihan SPP April Rp 750.000 jatuh tempo 3 hari lagi. Bayar: [link]" |
| SPP lunas | "SPP terkonfirmasi ✅" | "Pembayaran SPP April Rp 750.000 atas nama Adi diterima. Kwitansi: [link]" |
| Rapor tersedia | "Rapor semester tersedia" | "Rapor Semester 2 Adi sudah dapat dilihat. Buka: [link]" |
| Pengumuman baru | "[nama sekolah]: [judul]" | Tidak otomatis, hanya jika guru pilih WA blast |
| Tugas deadline besok | "Tugas [mapel] due besok" | Tidak dikirim via WA |

---

## 8. Offline & Sync Flows

### 8.1 Offline State Indicator

```mermaid
flowchart TD
    A([App dibuka]) --> B{Koneksi internet?}
    B -->|Online| C[Normal mode\nTidak ada banner]
    B -->|Offline| D[Banner kuning:\n'Mode Offline – Data lokal'\nFitur terbatas tersedia]
    
    D --> E{Fitur yang diakses?}
    E -->|Attendance input| F[✅ Tersedia offline\nData masuk queue]
    E -->|Jadwal pelajaran| G[✅ Tersedia offline\nData dari cache]
    E -->|School Wall| H[✅ Tampil data cached\nRefresh saat online]
    E -->|Bayar SPP| I[❌ Tidak tersedia\nTampil pesan: butuh koneksi]
    E -->|Submit nilai| J[✅ Draft mode\nAuto-submit saat online]
    
    C --> K{Kembali online\nsetelah offline?}
    K -->|Ya| L[Auto-sync background\nQueue items → server]
    L --> M{Conflict?}
    M -->|Tidak| N[Silent sync complete]
    M -->|Ya| O[Notif: ada konflik\nperlu review manual]
```

### 8.2 Sync Queue UI

**Wireframe – Sync Queue Badge:**
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  [🟡 OFFLINE]  2 item menunggu sync

  Menunggu kirim:
  • Absensi 10A – Senin 21 Apr
  • Draft nilai Ulangan Bab 3

  [Sync Sekarang]  ← muncul saat online
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

## 9. Error States & Edge Cases

### 9.1 Error Message Standards

| Situasi | Pesan ke User | Aksi Tersedia |
|---------|--------------|---------------|
| Koneksi terputus | "Tidak ada koneksi internet. Beberapa fitur masih bisa digunakan." | – |
| OTP expired | "Kode OTP sudah kadaluarsa. Kirim ulang?" | [Kirim Ulang] |
| OTP salah 3x | "Terlalu banyak percobaan. Coba lagi dalam 5 menit." | – |
| Upload file terlalu besar | "File terlalu besar (maks 10MB). Kompres file Anda." | [Pilih file lain] |
| Payment timeout | "Pembayaran belum terkonfirmasi. Cek status di riwayat." | [Lihat Riwayat] |
| Payment gagal | "Pembayaran gagal. Coba metode lain atau hubungi admin." | [Coba Lagi] [Hubungi Admin] |
| Session expired | "Sesi habis. Silakan login ulang." | [Login] |
| Module dependency | "Aktifkan [X] terlebih dahulu sebelum mengaktifkan [Y]." | [Aktifkan X] |
| Data import error | "X baris gagal diimport. Unduh laporan error untuk detail." | [Unduh Laporan] |
| Sync conflict | "Ada konflik data. Tinjau dan pilih versi yang benar." | [Tinjau Konflik] |

### 9.2 Empty States

| Layar | Empty State Text | Aksi |
|-------|-----------------|------|
| School Wall kosong | "Belum ada pengumuman" | – (untuk ortu); [Buat Pengumuman] (untuk guru/admin) |
| Tugas kosong | "Tidak ada tugas aktif" | – |
| Nilai belum ada | "Guru belum input nilai" | – |
| Absensi belum dicatat | "Absensi belum dicatat hari ini" | Reminder otomatis ke guru jam 08:00 |
| Riwayat bayar kosong | "Belum ada riwayat pembayaran" | [Bayar Sekarang] |

---

## 10. Critical Paths Summary

### 10.1 Daily Critical Path – Tiap Persona

| Persona | Alur Harian | Target Waktu |
|---------|------------|-------------|
| **Guru** | Buka app → Tap Absensi → Pilih kelas → Simpan | < 2 menit |
| **Orang Tua** | Terima notif → Tap → Lihat status anak | < 30 detik |
| **Orang Tua** | Buka app → Tap Bayar SPP → Pilih QRIS → Scan → Selesai | < 3 menit |
| **TU** | Buka Finance Dashboard → Lihat outstanding → Kirim reminder | < 5 menit |
| **Siswa** | Buka app → Lihat jadwal hari ini → Lihat tugas mendekati deadline | < 1 menit |

### 10.2 Tap Count Audit (Target: Max 3 Tap dari Home)

| Aksi | Jumlah Tap | Status |
|------|-----------|--------|
| Lihat status absensi anak hari ini | 2 | ✅ |
| Bayar SPP via QRIS | 4 | ⚠️ Acceptable |
| Input absensi kelas | 3 | ✅ |
| Lihat nilai terakhir (siswa) | 2 | ✅ |
| Aktifkan module baru (admin) | 5 | ✅ Admin task |
| Generate komentar rapor AI | 3 | ✅ |
| Export Dapodik | 4 | ✅ Jarang dilakukan |

---

## 11. Screen Inventory (MVP)

| # | Screen | Role | Priority |
|---|--------|------|----------|
| 1 | Login / OTP | Semua | P0 |
| 2 | Onboarding Wizard (5 step) | Kepala Sekolah | P0 |
| 3 | Invite Accept | Guru/TU/Ortu | P0 |
| 4 | Parent: Home Dashboard | Orang Tua | P0 |
| 5 | Parent: Attendance View | Orang Tua | P0 |
| 6 | Parent: SPP Payment | Orang Tua | P0 |
| 7 | Parent: QRIS Screen | Orang Tua | P0 |
| 8 | Parent: Rapor View | Orang Tua | P1 |
| 9 | Parent: Chat Guru | Orang Tua | P1 |
| 10 | Teacher: Home Dashboard | Guru | P0 |
| 11 | Teacher: Quick Attendance | Guru | P0 |
| 12 | Teacher: Grade Input Grid | Guru | P1 |
| 13 | Teacher: AI Rapor Comment | Guru | P1 |
| 14 | Teacher: Broadcast | Guru | P1 |
| 15 | Student: Home Dashboard | Siswa | P1 |
| 16 | Student: Assignment Submit | Siswa | P1 |
| 17 | Admin: Overview Dashboard | Admin/TU | P0 |
| 18 | Admin: Finance Dashboard | Admin/TU | P0 |
| 19 | Admin: Module Manager | Admin | P0 |
| 20 | Admin: Student CRUD | Admin/TU | P0 |
| 21 | Admin: Import Excel | Admin/TU | P0 |
| 22 | Admin: Dapodik Export | Admin/TU | P1 |
| 23 | Admin: WA Reminder Blast | Admin/TU | P1 |
| 24 | Sync Conflict Review | Guru/Admin | P0 |
| 25 | Notification Center | Semua | P0 |

---

*Document ini adalah living specification. Setiap wireframe harus divalidasi dengan user nyata sebelum dikerjakan developer. Miro/Figma link: [TBD]*
