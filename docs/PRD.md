# Product Requirements Document (PRD)
# SekolahQ – Super App Sekolah Indonesia
**Version:** 2.0 (MVP + Architecture Foundation)
**Date:** 21 April 2026
**Product Owner:** David Lumbangaol
**Target:** SD, SMP, SMA (negeri & swasta) di seluruh Indonesia
**Status:** Living Document – akan diperbarui seiring validasi dengan user

---

## 1. Executive Summary

**SekolahQ** adalah **super app sekolah modular berbasis web** (PWA-first) yang dirancang untuk menggantikan puluhan aplikasi terpisah dan grup WhatsApp dengan satu platform yang:

- Memberikan nilai nyata bagi orang tua sebagai *primary decision maker* adopsi
- Memangkas waktu administrasi guru & TU secara dramatis
- Berjalan baik di koneksi 4G lemah, offline-capable untuk fitur kritis
- Bisa diadopsi sekolah 200 siswa maupun 3.000 siswa tanpa perubahan kode

**Pembeda Utama:**

| Pembeda | Keterangan |
|---------|-----------|
| Modular Plugin Architecture | Sekolah aktifkan/nonaktifkan module tanpa deploy ulang, tanpa downtime |
| WhatsApp-native | WA sebagai *delivery channel*, bukan produk inti — fallback otomatis ke push notif |
| AI on-premise-friendly | AI features dirancang dengan privacy-by-design, data siswa tidak keluar ke cloud eksternal tanpa enkripsi/anonymisasi |
| Indonesia-first | Xendit/Midtrans, QRIS, Dapodik export, Kurikulum Merdeka, bahasa Indonesia |

---

## 2. Business Objectives & KPI

| Objective | KPI (MVP, 6 bulan pertama) | Cara Ukur |
|-----------|---------------------------|-----------|
| Parent engagement | ≥ 85% orang tua aktif dalam 30 hari | DAU/MAU ratio di analytics |
| Reduksi beban admin guru | ≥ 70% kurang waktu input absensi & rapor | Survey + time-tracking in-app |
| Kepatuhan pembayaran SPP | ≥ 90% pembayaran via digital | Finance dashboard |
| Dapodik & BOS compliance | 100% data bisa diekspor format resmi | QA export test per versi |
| Skalabilitas cluster | 1–500 sekolah per cluster tanpa degradasi | Load test benchmark |
| Onboarding sekolah baru | Sekolah live < 3 hari setelah sign-up | Funnel onboarding tracking |

---

## 3. Target Users & Personas

### 3.1 Primary Users

| Persona | Peran | Pain Point Utama | Metrik Sukses |
|---------|-------|-----------------|---------------|
| **Orang Tua (Bu Ani, 38th)** | Pengambil keputusan adopsi | "Anak saya terlambat dan saya tidak tahu" / SPP harus antri | Notif real-time, bayar dari HP |
| **Guru Kelas (Pak Budi, 35th)** | Power user harian | Absensi manual 30 menit/hari, WhatsApp orang tua jam 9 malam | Tap absensi < 2 menit, chat terkontrol |
| **TU/Admin (Bu Sari, 45th)** | Operator sistem | Excel SPP berantakan, laporan BOS makan 2 hari | Dashboard otomatis, export 1-klik |
| **Kepala Sekolah (Pak Hendra, 50th)** | Sponsor & approver | "Saya tidak punya visibility apa yang terjadi" | Dashboard ringkasan real-time |
| **Siswa (Dinda, 15th)** | End-user konsumtif | Jadwal berubah mendadak, tidak tahu deadline tugas | Jadwal & notif tugas di genggaman |

### 3.2 Secondary Users

- **IT/Operator Sekolah**: Setup awal, manajemen akun, troubleshoot
- **Super Admin SekolahQ**: Onboarding sekolah, billing, support tier-2
- **Dinas Pendidikan (future)**: Akses read-only dashboard agregat

---

## 4. Modular Architecture – Specification

### 4.1 Prinsip Dasar

SekolahQ mengadopsi arsitektur **Plugin/Module System** dengan kontrak berikut:

```
Setiap Module adalah:
- Unit deployable tersendiri (package NPM dalam monorepo)
- Mendaftarkan dirinya via ModuleRegistry
- Memiliki schema database terisolasi (Prisma schema extension)
- Tidak boleh import langsung dari module lain (hanya via shared kernel)
- Dapat di-enable/disable per sekolah via database flag, tanpa restart server
```

### 4.2 Module Registry Contract

Setiap module wajib mengekspos interface berikut:

```typescript
interface SekolahQModule {
  id: string;                    // e.g., "attendance", "finance"
  version: string;               // semver
  displayName: string;
  icon: string;
  requiredPermissions: Role[];
  dependencies: string[];        // module IDs yang harus aktif
  routes: RouteDefinition[];
  navigationItems: NavItem[];
  prismaModels?: string;         // path ke schema extension
  migrations?: MigrationFn[];
  onEnable?: (schoolId: string) => Promise<void>;
  onDisable?: (schoolId: string) => Promise<void>;
}
```

### 4.3 Module Activation Flow

```
Admin Panel → Toggle Module → API: POST /admin/modules/{moduleId}/toggle
→ Validate dependencies satisfied
→ Run onEnable() / onDisable() hook
→ Update school_module_config table
→ Invalidate module config cache (Redis)
→ Frontend reloads nav & routes from /api/config endpoint
```

**Zero-downtime**: Module config dibaca per-request dari cache Redis. Toggle module = update DB + bust cache. Tidak ada restart server.

### 4.4 Multi-Tenancy Strategy

**Pilihan arsitektur**: Row-Level Security (RLS) dengan `school_id` sebagai tenant key.

**Alasan memilih RLS over schema-per-tenant:**
- MVP: operasional lebih sederhana, satu Prisma schema
- Scale: Dengan Citus/PgBouncer bisa di-shard per sekolah besar jika perlu
- Tradeoff: Semua query **wajib** include `school_id` filter — di-enforce via middleware

```sql
-- Setiap tabel core wajib punya
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
CREATE POLICY school_isolation ON students
  USING (school_id = current_setting('app.current_school_id'));
```

**Data Isolation Rule:** Tidak ada query boleh cross-tenant. Unit test wajib verify ini.

### 4.5 Module Versioning & Upgrade

- Module punya semver. Breaking change = major version bump.
- Sekolah yang disable module tidak kena migration module tersebut.
- Migration module dijalankan saat module di-enable, bukan saat deploy aplikasi.
- Rollback: Module bisa downgrade versi selama backward-compatible migration tersedia.

---

## 5. Feature Specification per Module

### Module 0: Kernel (Always Active)

Bukan module yang bisa di-disable. Berisi:

| Fitur | Deskripsi |
|-------|-----------|
| Auth & Session | JWT + refresh token, session per device |
| Role & Permission | RBAC multi-level (lihat Section 6) |
| School Profile | Data sekolah, logo, NPSN, tahun ajaran |
| User Management | CRUD guru, siswa, orang tua, TU |
| Notification Engine | Dispatcher: push PWA → WA (fallback, bukan utama) |
| Audit Log | Setiap aksi kritis dicatat (siapa, apa, kapan) |
| Module Manager UI | Toggle module, lihat status, dependency check |

### Module 1: Attendance (P0)

| Fitur | Deskripsi | Offline-capable |
|-------|-----------|-----------------|
| Quick Attendance | Guru tap hadir/izin/sakit/alpa per siswa | ✅ (sync saat online) |
| QR Check-in | Siswa scan QR di gerbang | ❌ (butuh server) |
| Parent Notification | Push notif + WA: "Dinda belum absen jam 07:30" | ❌ |
| Attendance Report | Rekap per siswa, per kelas, per bulan | ❌ |
| Bulk Input | Import absensi dari Excel (untuk sekolah transisi) | ❌ |

**Offline Conflict Resolution:**
- Strategi: **Last-write-wins dengan timestamp server** untuk attendance normal
- Jika guru offline input attendance lalu online, data dikirim dengan `recorded_at` (waktu input guru) dan `synced_at` (waktu sync)
- Konflik: jika ada 2 record untuk siswa-tanggal yang sama, ambil yang `recorded_at` lebih awal (entry pertama lebih dipercaya)
- Semua konflik dicatat di `sync_conflicts` table untuk audit

### Module 2: Finance (P0)

| Fitur | Deskripsi |
|-------|-----------|
| SPP Setup | Admin buat tagihan rutin per kelas/jenjang |
| Virtual Account | Generate VA BCA/Mandiri/BNI via Xendit/Midtrans |
| E-Wallet | GoPay, OVO, DANA, QRIS |
| Payment Reconciliation | Auto-match payment callback ke tagihan siswa |
| Overdue Reminder | WA reminder H-3, H-0, H+3 otomatis |
| Finance Dashboard | Summary: terkumpul, outstanding, per kelas |
| Receipt Generator | PDF kwitansi digital |
| Partial Payment | Cicilan SPP (opsional per sekolah) |
| Refund Workflow | Request refund → approval → reverse via payment gateway |
| BOS Export | Export pengeluaran sesuai format laporan BOS |

**Catatan Risiko Payment:**
- Webhook payment gateway bisa duplikat → idempotency key wajib diimplementasi
- Rekonsiliasi harian otomatis: bandingkan record DB vs settlement report gateway
- Jangan simpan data kartu/nomor rekening — delegate sepenuhnya ke gateway

### Module 3: Communication (P1)

| Fitur | Deskripsi |
|-------|-----------|
| School Wall | Pengumuman sekolah dengan read receipt |
| Parent-Teacher Chat | Chat 1-on-1, tidak pakai nomor HP pribadi |
| Class Broadcast | Pesan ke seluruh orang tua satu kelas |
| WA Blast | Template message via WA Gateway (Fonnte/WoWA) |
| Push Notification | PWA push notif (primary channel) |
| Read Receipt | Orang tua yang belum baca ditrack |

**Notification Priority Stack:**
```
1. In-app notification (always)
2. Push notification via PWA Service Worker
3. WhatsApp (fallback jika user tidak aktif > N jam atau user opt-in WA-first)
```
WA Gateway adalah *amplifier*, bukan *dependency*. Jika WA gateway down, push notif masih jalan.

### Module 4: Education (P1)

| Fitur | Deskripsi |
|-------|-----------|
| Grade Input | Nilai harian + UTS + UAS + bobot otomatis |
| Digital Rapor | Rapor Kurikulum Merdeka (P5, profil pelajar Pancasila) |
| Assignment | Buat tugas, deadline, upload submission |
| LMS Lite | Upload Modul Ajar, materi PDF/video YouTube embed |
| Schedule Manager | Jadwal pelajaran + update real-time ke siswa |
| Digital Library | Link ke BSE (Buku Sekolah Elektronik Kemendikbud) |

### Module 5: AI Features (P1 – Differentiator)

**⚠️ Privacy Constraint (UU PDP No. 27/2022):**
Data siswa (nama, nilai, absensi) termasuk data pribadi. Sebelum dikirim ke API eksternal (OpenAI/Grok):
- **Anonymisasi wajib**: ganti nama → ID acak, nama sekolah → kode sekolah
- **Atau gunakan model lokal**: Ollama + Mistral/LLaMA untuk rapor comment (direkomendasikan untuk MVP)
- Sekolah harus sign DPA (Data Processing Agreement) saat aktifkan module AI

| Fitur | Implementasi | Privacy Approach |
|-------|-------------|-----------------|
| AI Rapor Writer | Analisis nilai & absensi → generate komentar kualitatif | Anonymized before LLM call |
| CS Bot for Parents | RAG dari handbook sekolah → FAQ chatbot | Data sekolah saja, no student PII |
| BOS & Tax Agent | Kategorisasi otomatis pengeluaran | Finance data, no student PII |
| Smart Reminder | Prediksi siswa berisiko absen/nilai turun | On-premise only |

### Module 6: Admin & Compliance (P1)

| Fitur | Deskripsi |
|-------|-----------|
| Student CRUD | Database lengkap + import Excel |
| Teacher CRUD | Data guru + mata pelajaran + kelas |
| Class Management | Pembagian kelas, wali kelas |
| Academic Year | Manajemen tahun ajaran, semester |
| Dapodik Export | Excel/CSV sesuai format Kemendikdasmen terbaru |
| Module Manager | Enable/disable module dengan dependency check |
| Audit Trail | Log semua aksi admin (immutable) |

---

## 6. Role & Permission System

### 6.1 Role Hierarchy

```
Super Admin (SekolahQ)
└── School Owner / Kepala Sekolah
    ├── School Admin / Tata Usaha
    │   └── Finance Staff
    ├── Teacher / Guru
    │   ├── Homeroom Teacher / Wali Kelas
    │   └── Subject Teacher / Guru Mapel
    ├── Counselor / Guru BK
    └── Student
        └── Parent / Orang Tua (linked to student)
```

### 6.2 Permission Matrix (Core Actions)

| Action | Super Admin | Kepala Sek | TU/Admin | Guru | Orang Tua | Siswa |
|--------|:-----------:|:----------:|:--------:|:----:|:---------:|:-----:|
| Manage modules | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| View all students | ✅ | ✅ | ✅ | Own class | Own child | Self |
| Input attendance | ✅ | ✅ | ✅ | Own class | ❌ | ❌ |
| View attendance | ✅ | ✅ | ✅ | Own class | Own child | Self |
| Input grades | ✅ | ✅ | ❌ | Own subject | ❌ | ❌ |
| View grades | ✅ | ✅ | ❌ | Own subject | Own child | Self |
| Finance dashboard | ✅ | ✅ | ✅ | ❌ | Own child | ❌ |
| Post announcement | ✅ | ✅ | ✅ | Own class | ❌ | ❌ |
| Export Dapodik | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |

---

## 7. Technical Architecture

### 7.1 Platform Strategy

**Web-first, Mobile-ready.** MVP dibangun sebagai web app responsive (PWA). Mobile app native (Expo) akan menyusul di Phase 2 dengan shared business logic — bukan rewrite dari nol.

| Phase | Platform | Strategi |
|-------|---------|---------|
| MVP (sekarang) | Web responsive + PWA installable | Next.js 15, mobile-friendly layout, installable di Android/iOS via browser |
| Phase 2 | iOS + Android native | Expo + React Native, share API client & logic dari monorepo |

### 7.2 Technology Stack

| Layer | MVP | Scale / Phase 2 |
|-------|-----|----------------|
| **Web App** | Next.js 15 (App Router) + Tailwind CSS | — |
| **API** | Next.js Route Handlers + tRPC (co-located di web) | Extract ke NestJS standalone service |
| **Monorepo** | Turborepo + pnpm workspaces | — |
| **Mobile** | Expo 52 (scaffold only, build di Phase 2) | Expo + NativeWind |
| **Shared Logic** | `@sekolahq/types`, `validators`, `api-client`, `utils` packages | — |
| **Database** | PostgreSQL 16 + Prisma ORM (RLS) | Citus/PgBouncer untuk sharding |
| **Cache** | Upstash Redis | Self-hosted Redis cluster |
| **Auth** | Auth.js v5 (next-auth) | — |
| **PWA / Offline** | Workbox + IndexedDB | — |
| **File Storage** | Cloudflare R2 (MVP) | AWS S3 Jakarta |
| **Payment** | Xendit primary + Midtrans fallback | — |
| **WA Gateway** | Fonnte primary | Provider abstraction layer |
| **AI** | Ollama + Mistral on-premise (MVP) | OpenAI opt-in dengan anonymisasi |
| **Infra** | Railway (MVP) | AWS Jakarta ap-southeast-3 |
| **Monitoring** | Sentry + Posthog | — |

### 7.3 Monorepo Structure (Turborepo + pnpm)

```
sekolahq/                          ← Turborepo root
├── apps/
│   ├── web/                       ← Next.js 15 (primary, build sekarang)
│   └── mobile/                    ← Expo 52 (scaffold, build Phase 2)
│
└── packages/
    ├── types/       @sekolahq/types        ← TS interfaces (User, School, dll)
    ├── validators/  @sekolahq/validators   ← Zod schemas
    ├── api-client/  @sekolahq/api-client   ← tRPC client + React Query hooks
    ├── utils/       @sekolahq/utils        ← formatIDR, formatTanggal, roleChecks
    ├── constants/   @sekolahq/constants    ← MODULE_IDS, ROLES, ERROR_CODES
    ├── ui-web/      @sekolahq/ui-web       ← shadcn/Radix components (web only)
    ├── ui-mobile/   @sekolahq/ui-mobile    ← NativeWind components (Phase 2)
    └── config/      @sekolahq/config       ← ESLint, TS, Tailwind shared configs
```

**Prinsip shared code:** Business logic, validation, types, dan API hooks ada di `packages/`. UI ada di app masing-masing. Saat mobile dibangun, hanya perlu buat komponen UI baru — zero rework pada API, validasi, dan tipe.

### 7.4 High-Level Architecture (MVP)

```
┌──────────────────────────────────────────────────────────┐
│                   apps/web (Next.js 15)                   │
│                                                          │
│  Client (React 19)              Server (Route Handlers)  │
│  ┌─────────────────────┐        ┌─────────────────────┐  │
│  │ /app/(portal)/      │        │ /app/api/trpc/       │  │
│  │  parent/            │◄──────►│  [trpc]/route.ts     │  │
│  │  teacher/           │  tRPC  │                     │  │
│  │  student/           │        │ /src/server/         │  │
│  │  admin/             │        │  modules/            │  │
│  └─────────────────────┘        │   attendance/        │  │
│                                 │   finance/           │  │
│  Module Registry                │   kernel/            │  │
│  (loads active modules          └──────────┬──────────┘  │
│   per school from Redis)                   │             │
└────────────────────────────────────────────┼─────────────┘
                                             │
          ┌──────────────────────────────────┼────────────┐
          │           INFRASTRUCTURE         │            │
          │  PostgreSQL (RLS) │ Redis │ R2   │  BullMQ    │
          └──────────────────────────────────┼────────────┘
                                             │
          ┌──────────────────────────────────┼────────────┐
          │           EXTERNAL SERVICES      │            │
          │  Xendit/Midtrans │ Fonnte WA │ Ollama/OpenAI  │
          └──────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────┐
│          apps/mobile (Expo – Phase 2)                    │
│  Menggunakan @sekolahq/api-client yang sama              │
│  → Zero rework pada API layer                            │
└──────────────────────────────────────────────────────────┘
```

### 7.5 Offline-First Strategy

| Fitur | Offline Support | Sync Strategy |
|-------|-----------------|---------------|
| Attendance input | ✅ IndexedDB queue | Last-write-wins, timestamp-based conflict |
| Jadwal pelajaran | ✅ Service Worker cache | Cache-first, background refresh |
| School Wall / berita | ✅ Stale-while-revalidate | Show cached, refresh when online |
| Bayar SPP | ❌ | Butuh payment gateway — require online |
| Input nilai | ✅ Draft mode | Save to IndexedDB, submit saat online |

**Sync Conflict Policy:**
- Attendance: server `recorded_at` < client `recorded_at` → server wins (safety: tidak boleh backdating dari client)
- Draft nilai: merge strategy — field-level last-write-wins
- Semua konflik dicatat di `sync_audit_log` untuk review manual

---

## 8. Onboarding & Data Migration

*Gap yang sering diabaikan di edu-tech — sekolah datang dari Excel/WA chaos.*

### 8.1 Onboarding Flow (< 3 hari target)

```
Day 1: Setup
  → Kepala Sekolah daftar (email + NPSN verifikasi)
  → Upload logo, isi profil sekolah
  → Pilih module yang mau diaktifkan (wizard)
  → Invite Admin/TU via email atau link

Day 2: Data Import
  → Upload template Excel siswa (template disediakan)
  → Upload template Excel guru
  → Assign wali kelas
  → Setup tahun ajaran & kelas

Day 3: Go Live
  → Generate link/QR undangan untuk orang tua
  → Test notifikasi WA & push
  → Onboarding call dengan CS SekolahQ (30 menit)
```

### 8.2 Import Templates

- Template Excel siswa (nama, NIS, NISN, kelas, nama ortu, nomor WA ortu)
- Template Excel guru (nama, NIP, mata pelajaran, kelas mengajar)
- Template Excel SPP historis (untuk kontinuitas data keuangan)
- Validasi import: preview sebelum commit, error report per baris

---

## 9. Pricing Model

*Harus ada sejak MVP untuk validasi willingness-to-pay.*

### 9.1 Model: Per-Sekolah SaaS (Bukan Per-User)

Sekolah Indonesia sensitif pada per-user pricing yang tidak terduga.

| Tier | Harga/Bulan | Siswa Max | Module | Support |
|------|------------|-----------|--------|---------|
| **Starter** | Gratis | 150 siswa | Attendance + Wall | Community |
| **Reguler** | Rp 499.000 | 500 siswa | Semua core module | Email |
| **Pro** | Rp 999.000 | 2.000 siswa | Semua + AI module | Priority + WA CS |
| **Enterprise** | Custom | Unlimited | Custom module + SLA | Dedicated AM |

**Revenue dari payment**: 0.5% fee atas transaksi SPP yang diproses melalui SekolahQ (di atas biaya gateway).

---

## 10. MVP Scope – Prioritized

### P0 (Must Have – Week 1-8)

- [ ] Auth & user management (Kernel)
- [ ] Attendance module (offline-capable)
- [ ] Finance module: SPP VA + QRIS + dashboard
- [ ] School Wall / Announcement
- [ ] Parent notification (push + WA)
- [ ] Module Manager (enable/disable)
- [ ] Onboarding wizard + Excel import

### P1 (Should Have – Week 9-16)

- [ ] Education: Grade input + Digital Rapor
- [ ] Education: Assignment & LMS Lite
- [ ] Communication: Parent-Teacher chat
- [ ] Admin: Dapodik export
- [ ] AI: Rapor comment generator (Ollama on-premise)
- [ ] Finance: BOS export + partial payment

### P2 (Phase 2 – Post-MVP)

- RFID hardware integration
- Full e-learning video (YT embed + upload)
- AI CS Bot (RAG dari handbook sekolah)
- Parent-teacher conference booking
- Multi-branch school (yayasan dengan banyak sekolah)
- Analytics dashboard untuk Dinas Pendidikan
- Bahasa daerah (Jawa, Sunda, Batak)

---

## 11. Non-Functional Requirements

| NFR | Target | Cara Measure |
|-----|--------|-------------|
| Performance | LCP < 2.5 detik di 4G | Lighthouse CI, real device test |
| Offline | Attendance & jadwal bisa diakses 100% offline | Playwright offline test |
| Security | OWASP Top 10 mitigated, RLS enforced | SAST + manual audit |
| Data Privacy | UU PDP compliant, student PII tidak keluar tanpa anonymisasi | DPA audit |
| Scalability | 10.000 concurrent users per cluster | k6 load test |
| Uptime | 99.5% SLA (di luar maintenance window) | Uptime monitoring |
| Accessibility | WCAG 2.1 AA untuk portal guru & admin | axe-core CI check |
| Multi-device | Berjalan di Chrome Android 8+, Safari iOS 14+ | BrowserStack matrix |

---

## 12. Security Considerations

- **Authentication**: JWT short-lived (15 menit) + refresh token rotation
- **Authorization**: RBAC enforced di middleware backend — tidak ada trust dari frontend
- **Multi-tenancy**: RLS di PostgreSQL + `school_id` wajib di semua query
- **Payment**: PCI-DSS scope minimal — tidak menyimpan data kartu, delegate ke gateway
- **File Upload**: Virus scan (ClamAV) + file type validation + size limit
- **WA Gateway**: API key per sekolah, rate limiting, tidak expose ke frontend
- **AI**: Anonymisasi sebelum kirim ke LLM eksternal, log semua prompt (hashed) untuk audit
- **Audit Log**: Immutable log setiap aksi data sensitif (nilai, keuangan, akun user)

---

## 13. Risks & Mitigations

| Risiko | Dampak | Probabilitas | Mitigasi |
|--------|--------|-------------|----------|
| WA Gateway rate limit / banned | Tinggi | Sedang | Push notif sebagai primary, WA sebagai fallback. Multi-provider ready (Fonnte → WoWA). |
| Resistensi guru (pakai Excel) | Sedang | Tinggi | Template import Excel + UI tap-absensi yang lebih mudah dari Excel |
| Data breach siswa | Sangat Tinggi | Rendah | RLS + enkripsi at-rest + audit log + DPIA (Data Protection Impact Assessment) |
| Payment gateway downtime | Tinggi | Rendah | Dual gateway (Xendit + Midtrans), queue retry, manual override |
| Dapodik format change | Sedang | Sedang | Abstract export layer, config-driven field mapping bukan hardcode |
| Kompetisi Rumah Pendidikan (Kemdikbud) | Tinggi | Tinggi | Fokus sekolah swasta, AI features, modularitas, support responsif |
| Over-engineering module system | Sedang | Sedang | Build 3 module dulu, baru formalize pattern. Jangan over-abstract dari awal. |

---

## 14. Open Questions (Perlu Keputusan Sebelum Dev)

1. **Database per-sekolah besar vs RLS shared**: Apakah sekolah > 5.000 siswa akan butuh isolated database? Kapan threshold-nya?
2. **WA Gateway vendor lock-in**: Apakah abstraksi `NotificationProvider` interface perlu dibuat dari MVP atau bisa ditambah nanti?
3. **Offline sync di multi-device**: Jika guru input attendance di HP dan laptop bersamaan (beda kelas), apakah perlu lock?
4. **AI model choice**: Ollama on-premise lebih aman tapi butuh server sendiri. Untuk MVP Railway, apakah pakai OpenAI dengan anonymisasi sudah cukup?
5. **QRIS vs Virtual Account**: Apakah sekolah kecil lebih prefer QRIS (tanpa fee tetap per VA)?
6. **Harga Starter**: Apakah free tier perlu, atau justru menghambat monetisasi?

---

## 15. Next Steps

1. ✅ **PRD & User Flow** — Selesai (v2.0)
2. ✅ **Architecture Decision** — Web-first + Turborepo monorepo, mobile Phase 2
3. ✅ **Monorepo Scaffold** — Turborepo + Next.js 15 + Prisma + tRPC + semua packages
4. **Validasi PRD** dengan 3–5 calon user (kepala sekolah + TU + orang tua) — fokus pada pain point & willingness-to-pay
5. **Spike Module System**: Build modul Attendance + Finance end-to-end sebelum formalize pattern ke modul ke-3
6. **Setup infra MVP**: Railway untuk PostgreSQL + Redis + web app deploy
7. **Legal**: Draft DPA template + Terms of Service + Privacy Policy sebelum onboard sekolah pertama

---

*SekolahQ bukan sekadar aplikasi sekolah — ini adalah **sistem operasi sekolah Indonesia** yang modular, privat, dan siap scale.*

*PRD ini adalah living document. Setiap asumsi di atas wajib divalidasi dengan user nyata sebelum dikode.*
