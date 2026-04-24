# SekolahQ

Super apps untuk sekolah Indonesia — SD, SMP, SMA. Platform modular berbasis web (mobile-friendly PWA) dengan roadmap aplikasi native di Phase 2.

## Fitur Utama

| Modul | Deskripsi | Status |
|-------|-----------|--------|
| **Kernel** | Auth, notifikasi, manajemen modul | MVP |
| **Presensi Digital** | Absensi siswa + notifikasi real-time orang tua, offline-first | MVP |
| **Pembayaran SPP** | VA, QRIS, e-wallet (Xendit/Midtrans), dashboard keuangan | MVP |
| **Komunikasi** | Pengumuman, chat guru-ortu | Roadmap |
| **Akademik** | Nilai, rapor digital | Roadmap |
| **AI Sekolah** | Analitik on-premise (Ollama, UU PDP compliant) | Roadmap |

## Tech Stack

| Layer | Teknologi |
|-------|-----------|
| Monorepo | Turborepo + pnpm workspaces |
| Web app | Next.js 15 (App Router), React 19 |
| Mobile (Phase 2) | Expo 52 (React Native) |
| API | tRPC v11 + React Query v5 |
| Auth | Auth.js v5 — OTP via WhatsApp (Fonnte) |
| Database | PostgreSQL 16 + Prisma v5 (Row-Level Security) |
| Styling | Tailwind CSS v3 + CVA |
| Payment | Xendit (primary), Midtrans (fallback) |
| AI | Ollama on-premise (PDP compliant) |

## Struktur Monorepo

```
SekolahQ/
├── apps/
│   ├── web/          # Next.js 15 — web + PWA (primary)
│   └── mobile/       # Expo 52 — native iOS/Android (Phase 2)
│
└── packages/
    ├── constants/    # ROLES, MODULE_IDS, ERROR_CODES
    ├── types/        # Shared TypeScript interfaces
    ├── validators/   # Zod schemas (attendance, finance, user)
    ├── utils/        # formatIDR, formatTanggal, role helpers
    ├── api-client/   # tRPC client factory + getBaseUrl
    ├── ui-web/       # Button, Badge, Card, cn()
    ├── ui-mobile/    # Phase 2 stub
    └── config/       # TypeScript, ESLint, Tailwind base configs
```

## Prasyarat

- Node.js >= 20
- pnpm >= 9
- PostgreSQL 16
- (Opsional) Redis — Upstash untuk cache modul

## Mulai Cepat

**1. Clone dan install**

```bash
git clone https://github.com/your-org/sekolahq.git
cd sekolahq
pnpm install
```

**2. Konfigurasi environment**

```bash
cp .env.example apps/web/.env
# Edit apps/web/.env dengan kredensial lokal Anda
```

Minimal yang dibutuhkan untuk development:

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/sekolahq"
AUTH_SECRET="hasil-dari-openssl-rand-base64-32"
AUTH_URL="http://localhost:3000"
```

**3. Setup database**

```bash
pnpm db:generate   # Generate Prisma client
pnpm db:push       # Push schema ke database (development)
pnpm db:seed       # Isi data awal (sekolah demo + akun test)
```

**4. Jalankan development server**

```bash
pnpm dev           # Semua apps sekaligus
pnpm dev:web       # Hanya web app
```

Buka [http://localhost:3000](http://localhost:3000).

## Akun Test (Development)

Setelah `pnpm db:seed`, akun-akun berikut tersedia. OTP selalu `123456` dan berlaku 24 jam.

| Role | Nomor HP |
|------|----------|
| Kepala Sekolah | `8100000001` |
| Wali Kelas 7A | `8100000002` |
| Wali Kelas 7B | `8100000003` |
| Tata Usaha | `8100000004` |
| Orang Tua (7A) | `8200000001` |

### OTP kadaluarsa / tidak bisa login

Jika muncul error "OTP tidak valid" atau "OTP kadaluarsa", jalankan perintah ini untuk memperbarui semua OTP sekaligus:

```bash
for phone in 8100000001 8100000002 8100000003 8100000004 8200000001; do
  curl -s -X POST http://localhost:3000/api/auth/request-otp \
    -H "Content-Type: application/json" \
    -d "{\"phone\":\"$phone\"}"
done
```

Kemudian login dengan OTP `123456`. Di lingkungan development, OTP selalu di-set ke `123456` dengan masa berlaku 24 jam.

> Jika port bukan 3000, sesuaikan URL (cek output `pnpm dev:web`).

## Commands

```bash
pnpm dev           # Development server (semua apps)
pnpm dev:web       # Development server (web saja)
pnpm build         # Production build
pnpm typecheck     # TypeScript check seluruh monorepo
pnpm lint          # ESLint seluruh monorepo
pnpm format        # Prettier format

pnpm db:generate   # Generate Prisma client dari schema
pnpm db:push       # Sinkronisasi schema ke database
pnpm db:studio     # Buka Prisma Studio (GUI database)
```

## Arsitektur Modul

Setiap modul adalah manifest object yang mengimplementasikan interface `SekolahQModule`:

```typescript
interface SekolahQModule {
  id: ModuleId
  displayName: string
  dependencies: ModuleId[]
  alwaysActive: boolean         // true = tidak bisa dinonaktifkan (Kernel, Admin)
  navItems: NavItem[]           // filter per role di runtime
  routes: RouteDefinition[]
  onEnable?(schoolId: string): Promise<void>
  onDisable?(schoolId: string): Promise<void>
}
```

Modul diaktifkan/nonaktifkan per-sekolah melalui tabel `SchoolModuleConfig`. Perubahan langsung berlaku tanpa restart — tidak ada cache yang perlu di-flush.

Untuk menambah modul baru:

1. Buat folder `apps/web/src/modules/<nama-modul>/`
2. Buat `index.ts` (manifest) dan `router.ts` (tRPC procedures)
3. Daftarkan di `apps/web/src/modules/_registry/index.ts`
4. Tambahkan ke `apps/web/src/server/root-router.ts`

## Multi-Tenancy

Setiap sekolah adalah tenant tersendiri. Isolasi data dijamin melalui:

- Kolom `schoolId` di semua tabel utama
- PostgreSQL `set_config('app.current_school_id', ...)` di setiap request
- `schoolProcedure` di tRPC memastikan tidak ada request tanpa konteks sekolah

## Roles

| Role | Deskripsi |
|------|-----------|
| `SUPER_ADMIN` | Admin platform SekolahQ |
| `KEPALA_SEKOLAH` | Kepala sekolah |
| `TATA_USAHA` | Staff tata usaha |
| `FINANCE_STAFF` | Staff keuangan |
| `GURU` | Guru |
| `WALI_KELAS` | Wali kelas |
| `GURU_BK` | Guru bimbingan konseling |
| `SISWA` | Siswa |
| `ORANG_TUA` | Orang tua / wali murid |

## Offline Support (Presensi)

Absensi mendukung input offline menggunakan IndexedDB queue. Saat koneksi kembali, data disinkronkan dengan strategi last-write-wins berdasarkan `recordedAt` (waktu input guru) — bukan `syncedAt` (waktu sync ke server).

## Privasi & Kepatuhan

- Data siswa dianonim sebelum dikirim ke LLM eksternal
- Ollama on-premise direkomendasikan untuk fitur AI
- Dirancang mengikuti UU PDP No. 27/2022

## Dokumentasi

- [PRD.md](docs/PRD.md) — Product Requirements Document
- [user-flow.md](docs/user-flow.md) — User flow semua role

## Kontribusi

1. Buat branch dari `main`: `git checkout -b feat/nama-fitur`
2. Commit dengan [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `refactor:`
3. Pastikan `pnpm typecheck` dan `pnpm lint` lulus sebelum PR
4. PR ke `main` membutuhkan review
