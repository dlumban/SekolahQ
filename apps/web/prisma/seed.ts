import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // ── School ────────────────────────────────────────────────────
  const school = await db.school.upsert({
    where: { npsn: '20100001' },
    update: {},
    create: {
      npsn: '20100001',
      name: 'SMP Negeri 1 Contoh',
      address: 'Jl. Pendidikan No. 1, Jakarta Selatan',
      level: 'SMP',
      subscriptionTier: 'REGULER',
      isActive: true,
    },
  })
  console.log(`School: ${school.name} (${school.id})`)

  // ── Active Modules ────────────────────────────────────────────
  const moduleIds = ['KERNEL', 'ATTENDANCE', 'FINANCE', 'ADMIN']
  for (const moduleId of moduleIds) {
    await db.schoolModuleConfig.upsert({
      where: { schoolId_moduleId: { schoolId: school.id, moduleId } },
      update: { isActive: true },
      create: { schoolId: school.id, moduleId, isActive: true, enabledAt: new Date() },
    })
  }
  console.log(`Activated modules: ${moduleIds.join(', ')}`)

  // ── Academic Year ─────────────────────────────────────────────
  const academicYear = await db.academicYear.upsert({
    where: { schoolId_year_semester: { schoolId: school.id, year: '2024/2025', semester: 2 } },
    update: { isActive: true },
    create: {
      schoolId: school.id,
      year: '2024/2025',
      semester: 2,
      isActive: true,
      startDate: new Date('2025-01-06'),
      endDate: new Date('2025-06-20'),
    },
  })
  console.log(`Academic year: ${academicYear.year} semester ${academicYear.semester}`)

  // ── Users ─────────────────────────────────────────────────────
  // Kepala Sekolah
  const kepalaSekolah = await db.user.upsert({
    where: { schoolId_phone: { schoolId: school.id, phone: '+628100000001' } },
    update: {},
    create: {
      schoolId: school.id,
      phone: '+628100000001',
      name: 'Drs. Budi Santoso, M.Pd.',
      role: 'KEPALA_SEKOLAH',
    },
  })

  // Wali Kelas 7A
  const waliKelas7A = await db.user.upsert({
    where: { schoolId_phone: { schoolId: school.id, phone: '+628100000002' } },
    update: {},
    create: {
      schoolId: school.id,
      phone: '+628100000002',
      name: 'Ibu Siti Rahma, S.Pd.',
      role: 'WALI_KELAS',
    },
  })

  // Wali Kelas 7B
  const waliKelas7B = await db.user.upsert({
    where: { schoolId_phone: { schoolId: school.id, phone: '+628100000003' } },
    update: {},
    create: {
      schoolId: school.id,
      phone: '+628100000003',
      name: 'Bapak Ahmad Fauzi, S.Pd.',
      role: 'WALI_KELAS',
    },
  })

  // Tata Usaha
  const tataUsaha = await db.user.upsert({
    where: { schoolId_phone: { schoolId: school.id, phone: '+628100000004' } },
    update: {},
    create: {
      schoolId: school.id,
      phone: '+628100000004',
      name: 'Ibu Dewi Lestari',
      role: 'TATA_USAHA',
    },
  })

  console.log(`Staff users created: ${[kepalaSekolah, waliKelas7A, waliKelas7B, tataUsaha].map((u) => u.name).join(', ')}`)

  // ── Teacher Records ───────────────────────────────────────────
  await db.teacher.upsert({
    where: { userId: kepalaSekolah.id },
    update: {},
    create: { schoolId: school.id, userId: kepalaSekolah.id, nip: '198001012005011001' },
  })
  await db.teacher.upsert({
    where: { userId: waliKelas7A.id },
    update: {},
    create: { schoolId: school.id, userId: waliKelas7A.id, nip: '199203012015042001' },
  })
  await db.teacher.upsert({
    where: { userId: waliKelas7B.id },
    update: {},
    create: { schoolId: school.id, userId: waliKelas7B.id, nip: '198806152014031002' },
  })
  await db.teacher.upsert({
    where: { userId: tataUsaha.id },
    update: {},
    create: { schoolId: school.id, userId: tataUsaha.id },
  })

  // ── Classes ───────────────────────────────────────────────────
  const class7A = await db.schoolClass.upsert({
    where: { schoolId_academicYearId_name: { schoolId: school.id, academicYearId: academicYear.id, name: '7A' } },
    update: {},
    create: {
      schoolId: school.id,
      academicYearId: academicYear.id,
      name: '7A',
      grade: 7,
      homeroomTeacherId: waliKelas7A.id,
    },
  })

  const class7B = await db.schoolClass.upsert({
    where: { schoolId_academicYearId_name: { schoolId: school.id, academicYearId: academicYear.id, name: '7B' } },
    update: {},
    create: {
      schoolId: school.id,
      academicYearId: academicYear.id,
      name: '7B',
      grade: 7,
      homeroomTeacherId: waliKelas7B.id,
    },
  })
  console.log(`Classes: ${class7A.name}, ${class7B.name}`)

  // ── Students + Parent Users (7A) ──────────────────────────────
  const students7A = [
    { nis: '2425001', name: 'Andi Pratama', parentName: 'Bapak Rudi Pratama', parentPhone: '+628200000001' },
    { nis: '2425002', name: 'Budi Setiawan', parentName: 'Ibu Sri Setiawan', parentPhone: '+628200000002' },
    { nis: '2425003', name: 'Citra Dewi', parentName: 'Bapak Hendra Dewi', parentPhone: '+628200000003' },
    { nis: '2425004', name: 'Dian Kusuma', parentName: 'Ibu Yanti Kusuma', parentPhone: '+628200000004' },
    { nis: '2425005', name: 'Eko Saputra', parentName: 'Bapak Agus Saputra', parentPhone: '+628200000005' },
    { nis: '2425006', name: 'Fajar Nugroho', parentName: 'Ibu Rina Nugroho', parentPhone: '+628200000006' },
    { nis: '2425007', name: 'Gita Permata', parentName: 'Bapak Wawan Permata', parentPhone: '+628200000007' },
    { nis: '2425008', name: 'Hendra Wijaya', parentName: 'Ibu Leni Wijaya', parentPhone: '+628200000008' },
  ]

  for (const s of students7A) {
    const parentUser = await db.user.upsert({
      where: { schoolId_phone: { schoolId: school.id, phone: s.parentPhone } },
      update: {},
      create: { schoolId: school.id, phone: s.parentPhone, name: s.parentName, role: 'ORANG_TUA' },
    })

    await db.student.upsert({
      where: { schoolId_nis: { schoolId: school.id, nis: s.nis } },
      update: {},
      create: {
        schoolId: school.id,
        nis: s.nis,
        name: s.name,
        classId: class7A.id,
        parentUserId: parentUser.id,
      },
    })
  }
  console.log(`Class 7A: ${students7A.length} students seeded`)

  // ── Students + Parent Users (7B) ──────────────────────────────
  const students7B = [
    { nis: '2425009', name: 'Indah Rahayu', parentName: 'Bapak Slamet Rahayu', parentPhone: '+628200000009' },
    { nis: '2425010', name: 'Joko Purnomo', parentName: 'Ibu Tini Purnomo', parentPhone: '+628200000010' },
    { nis: '2425011', name: 'Kartika Sari', parentName: 'Bapak Bambang Sari', parentPhone: '+628200000011' },
    { nis: '2425012', name: 'Lukman Hakim', parentName: 'Ibu Fatimah Hakim', parentPhone: '+628200000012' },
    { nis: '2425013', name: 'Melati Putri', parentName: 'Bapak Dodi Putri', parentPhone: '+628200000013' },
    { nis: '2425014', name: 'Nando Prasetyo', parentName: 'Ibu Wulan Prasetyo', parentPhone: '+628200000014' },
  ]

  for (const s of students7B) {
    const parentUser = await db.user.upsert({
      where: { schoolId_phone: { schoolId: school.id, phone: s.parentPhone } },
      update: {},
      create: { schoolId: school.id, phone: s.parentPhone, name: s.parentName, role: 'ORANG_TUA' },
    })

    await db.student.upsert({
      where: { schoolId_nis: { schoolId: school.id, nis: s.nis } },
      update: {},
      create: {
        schoolId: school.id,
        nis: s.nis,
        name: s.name,
        classId: class7B.id,
        parentUserId: parentUser.id,
      },
    })
  }
  console.log(`Class 7B: ${students7B.length} students seeded`)

  // ── Dev OTP codes (fixed code for easy login) ─────────────────
  // Each staff user gets a fixed OTP "123456" valid for 24h
  const devUsers = [kepalaSekolah, waliKelas7A, waliKelas7B, tataUsaha]
  for (const user of devUsers) {
    await db.otpCode.create({
      data: {
        userId: user.id,
        phone: user.phone,
        code: '123456',
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    })
  }

  // Dev OTP for one parent (first parent of 7A)
  const firstParent = await db.user.findUnique({
    where: { schoolId_phone: { schoolId: school.id, phone: '+628200000001' } },
  })
  if (firstParent) {
    await db.otpCode.create({
      data: {
        userId: firstParent.id,
        phone: firstParent.phone,
        code: '123456',
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    })
  }

  console.log('\nDev login credentials (OTP: 123456):')
  console.log('  Kepala Sekolah  → +628100000001')
  console.log('  Wali Kelas 7A   → +628100000002')
  console.log('  Wali Kelas 7B   → +628100000003')
  console.log('  Tata Usaha      → +628100000004')
  console.log('  Orang Tua (7A)  → +628200000001')
  console.log('\nDone.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
