require('dotenv').config();
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const db = require('./data');
const {
  validateLogin,
  validateStudent,
  validateLecturer,
  validateCourse,
  validateAttendanceStatus
} = require('./validators');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

const tokens = new Map();

function makeInitials(name) {
  return String(name || 'US')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(p => p[0]?.toUpperCase() || '')
    .join('') || 'US';
}

function seedAccountsFromEnv() {
  const seeds = [
    { id: process.env.ADMIN_ID, password: process.env.ADMIN_PASS, role: 'admin', name: 'Admin SIAKAD' },
    { id: process.env.DOSEN_ID, password: process.env.DOSEN_PASS, role: 'dosen', name: findLecturerName(process.env.DOSEN_ID) || 'Dr. Ratna Wulandari, M.Kom.' },
    { id: process.env.DOSEN2_ID, password: process.env.DOSEN2_PASS, role: 'dosen', name: findLecturerName(process.env.DOSEN2_ID) || 'Budi Santoso, M.T.' },
    { id: process.env.MHS_ID, password: process.env.MHS_PASS, role: 'mahasiswa', name: 'Reza Gildhan Islami' }
  ];

  for (const s of seeds) {
    if (!s.id || !s.password) continue;
    if (!db.accounts.some(a => a.id === s.id)) {
      db.accounts.push({
        id: String(s.id).trim(),
        password: String(s.password).trim(),
        role: s.role,
        name: s.name,
        initials: makeInitials(s.name),
        active: true,
        created_at: new Date().toISOString().slice(0, 10)
      });
    }
  }
}

function findLecturerName(nip) {
  if (!nip) return '';
  const found = db.lecturers.find(l => l.nip === nip && !l.deleted_at);
  if (found) return found.name;
  const anyFound = db.lecturers.find(l => l.nip === nip);
  if (anyFound) return anyFound.name;
  if (nip === process.env.DOSEN_ID) return 'Dr. Ratna Wulandari, M.Kom.';
  if (nip === process.env.DOSEN2_ID) return 'Budi Santoso, M.T.';
  return `Dosen (${nip})`;
}

seedAccountsFromEnv();

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token || !tokens.has(token)) {
    return res.status(401).json({ message: 'Silakan login terlebih dahulu.' });
  }
  req.user = tokens.get(token);
  req.token = token;
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Akses ditolak untuk peran ini.' });
    }
    next();
  };
}

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const part = () => Array.from({ length: 3 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `${part()}-${part()}`;
}

// --- AUTH ---
app.post('/api/auth/login', (req, res) => {
  const errors = validateLogin(req.body);
  if (errors.length) return res.status(400).json({ message: errors.join(' ') });

  const id = String(req.body.id).trim();
  const password = String(req.body.password).trim();
  const acc = db.accounts.find(a => a.id === id && a.active);
  if (!acc || acc.password !== password) {
    return res.status(401).json({ message: 'NIM/NIP atau kata sandi salah, atau akun nonaktif.' });
  }

  const token = crypto.randomBytes(24).toString('hex');
  const safeUser = { id: acc.id, role: acc.role, name: acc.name, initials: acc.initials };
  tokens.set(token, safeUser);
  res.json({ token, user: safeUser });
});

app.post('/api/auth/logout', authMiddleware, (req, res) => {
  tokens.delete(req.token);
  res.json({ message: 'Logout berhasil.' });
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

// --- PANEL AKUN DOSEN & MAHASISWA (ADMIN) ---
app.get('/api/accounts', authMiddleware, requireRole('admin'), (req, res) => {
  const roleFilter = req.query.role;
  let rows = db.accounts.filter(a => a.role !== 'admin');
  if (roleFilter === 'dosen' || roleFilter === 'mahasiswa') {
    rows = rows.filter(a => a.role === roleFilter);
  }
  const safe = rows.map(({ password, ...rest }) => rest);
  res.json({ data: safe });
});

app.post('/api/accounts', authMiddleware, requireRole('admin'), (req, res) => {
  const role = String(req.body.role || '').trim();
  const id = String(req.body.id || '').trim();
  const name = String(req.body.name || '').trim();
  const password = String(req.body.password || '').trim();
  const prodi = String(req.body.prodi || 'Teknik Informatika').trim();
  const semester = Number(req.body.semester || 5);

  if (!['dosen', 'mahasiswa'].includes(role)) {
    return res.status(400).json({ message: 'Peran akun harus dosen atau mahasiswa.' });
  }
  if (!/^[0-9]{6,20}$/.test(id)) {
    return res.status(400).json({ message: 'NIM/NIP wajib 6-20 digit angka.' });
  }
  if (name.length < 2) {
    return res.status(400).json({ message: 'Nama wajib minimal 2 karakter.' });
  }
  if (password.length < 4) {
    return res.status(400).json({ message: 'Kata sandi minimal 4 karakter.' });
  }
  if (db.accounts.some(a => a.id === id)) {
    return res.status(409).json({ message: 'Akun dengan NIM/NIP tersebut sudah ada.' });
  }

  const acc = {
    id,
    password,
    role,
    name,
    initials: makeInitials(name),
    active: true,
    created_at: new Date().toISOString().slice(0, 10)
  };
  db.accounts.unshift(acc);

  if (role === 'dosen') {
    const existingLec = db.lecturers.find(l => l.nip === id);
    if (!existingLec) {
      db.lecturers.unshift({ nip: id, name, prodi, deleted_at: null });
    } else {
      existingLec.name = name;
      existingLec.prodi = prodi;
      existingLec.deleted_at = null;
    }
  } else {
    const existingMhs = db.students.find(s => s.nim === id);
    if (!existingMhs) {
      db.students.unshift({ nim: id, name, prodi, semester: Math.min(Math.max(semester, 1), 14), deleted_at: null });
    } else {
      existingMhs.name = name;
      existingMhs.prodi = prodi;
      existingMhs.semester = Math.min(Math.max(semester, 1), 14);
      existingMhs.deleted_at = null;
    }
    // Tambahkan baris absensi awal di matkul aktif jika belum ada
    db.courses.filter(c => !c.deleted_at).forEach(c => {
      if (!db.attendance.some(a => a.courseCode === c.code && a.id === id && !a.deleted_at)) {
        db.attendance.push({
          courseCode: c.code,
          id,
          name,
          status: 'alpa',
          time: '-',
          method: '-',
          deleted_at: null
        });
      }
    });
  }

  const { password: _, ...safe } = acc;
  res.status(201).json({ data: safe, message: `Akun ${role} berhasil dibuat.` });
});

app.patch('/api/accounts/:id/password', authMiddleware, requireRole('admin'), (req, res) => {
  const password = String(req.body.password || '').trim();
  if (password.length < 4) return res.status(400).json({ message: 'Kata sandi minimal 4 karakter.' });
  const acc = db.accounts.find(a => a.id === req.params.id && a.role !== 'admin');
  if (!acc) return res.status(404).json({ message: 'Akun tidak ditemukan.' });
  acc.password = password;
  res.json({ message: 'Kata sandi akun berhasil diperbarui.' });
});

app.patch('/api/accounts/:id/toggle', authMiddleware, requireRole('admin'), (req, res) => {
  const acc = db.accounts.find(a => a.id === req.params.id && a.role !== 'admin');
  if (!acc) return res.status(404).json({ message: 'Akun tidak ditemukan.' });
  acc.active = !acc.active;
  res.json({ data: { id: acc.id, active: acc.active }, message: acc.active ? 'Akun diaktifkan.' : 'Akun dinonaktifkan.' });
});

// --- LECTURERS CRUD + SOFT DELETE (ADMIN) ---
app.get('/api/lecturers', authMiddleware, requireRole('admin'), (req, res) => {
  const includeDeleted = req.query.includeDeleted === 'true';
  const rows = includeDeleted ? db.lecturers : db.lecturers.filter(l => !l.deleted_at);
  res.json({ data: rows });
});

app.post('/api/lecturers', authMiddleware, requireRole('admin'), (req, res) => {
  const errors = validateLecturer(req.body, false);
  if (errors.length) return res.status(400).json({ message: errors.join(' ') });

  const nip = String(req.body.nip).trim();
  if (db.lecturers.some(l => l.nip === nip)) {
    return res.status(409).json({ message: 'NIP dosen sudah terdaftar.' });
  }

  const name = String(req.body.name).trim();
  const created = { nip, name, prodi: String(req.body.prodi || 'Teknik Informatika').trim(), deleted_at: null };
  db.lecturers.unshift(created);

  if (!db.accounts.some(a => a.id === nip)) {
    db.accounts.unshift({
      id: nip,
      password: String(req.body.password).trim(),
      role: 'dosen',
      name,
      initials: makeInitials(name),
      active: true,
      created_at: new Date().toISOString().slice(0, 10)
    });
  }

  res.status(201).json({ data: created, message: 'Dosen & akun login berhasil ditambahkan.' });
});

app.put('/api/lecturers/:nip', authMiddleware, requireRole('admin'), (req, res) => {
  const errors = validateLecturer(req.body, true);
  if (errors.length) return res.status(400).json({ message: errors.join(' ') });

  const target = db.lecturers.find(l => l.nip === req.params.nip && !l.deleted_at);
  if (!target) return res.status(404).json({ message: 'Dosen tidak ditemukan.' });

  target.name = String(req.body.name).trim();
  target.prodi = String(req.body.prodi || target.prodi).trim();

  db.courses.forEach(c => {
    if (c.lecturerId === target.nip) c.lecturerName = target.name;
  });
  const acc = db.accounts.find(a => a.id === target.nip);
  if (acc) {
    acc.name = target.name;
    acc.initials = makeInitials(target.name);
    if (req.body.password && String(req.body.password).trim().length >= 4) {
      acc.password = String(req.body.password).trim();
    }
  }

  res.json({ data: target, message: 'Data dosen diperbarui.' });
});

app.delete('/api/lecturers/:nip', authMiddleware, requireRole('admin'), (req, res) => {
  const target = db.lecturers.find(l => l.nip === req.params.nip && !l.deleted_at);
  if (!target) return res.status(404).json({ message: 'Dosen tidak ditemukan atau sudah diarsipkan.' });

  target.deleted_at = new Date().toISOString().slice(0, 10);
  const acc = db.accounts.find(a => a.id === target.nip);
  if (acc) acc.active = false;
  res.json({ data: target, message: 'Dosen diarsipkan & akun dinonaktifkan.' });
});

app.patch('/api/lecturers/:nip/restore', authMiddleware, requireRole('admin'), (req, res) => {
  const target = db.lecturers.find(l => l.nip === req.params.nip && l.deleted_at);
  if (!target) return res.status(404).json({ message: 'Arsip dosen tidak ditemukan.' });

  target.deleted_at = null;
  const acc = db.accounts.find(a => a.id === target.nip);
  if (acc) acc.active = true;
  res.json({ data: target, message: 'Data dosen & akun dipulihkan.' });
});

// --- STUDENTS CRUD + SOFT DELETE (ADMIN) ---
app.get('/api/students', authMiddleware, requireRole('admin'), (req, res) => {
  const includeDeleted = req.query.includeDeleted === 'true';
  const rows = includeDeleted ? db.students : db.students.filter(s => !s.deleted_at);
  res.json({ data: rows });
});

app.post('/api/students', authMiddleware, requireRole('admin'), (req, res) => {
  const errors = validateStudent(req.body, false);
  if (errors.length) return res.status(400).json({ message: errors.join(' ') });

  const nim = String(req.body.nim).trim();
  if (db.students.some(s => s.nim === nim)) {
    return res.status(409).json({ message: 'NIM sudah terdaftar.' });
  }

  const name = String(req.body.name).trim();
  const created = {
    nim,
    name,
    prodi: String(req.body.prodi || 'Teknik Informatika').trim(),
    semester: Number(req.body.semester),
    deleted_at: null
  };
  db.students.unshift(created);

  if (!db.accounts.some(a => a.id === nim)) {
    db.accounts.unshift({
      id: nim,
      password: String(req.body.password).trim(),
      role: 'mahasiswa',
      name,
      initials: makeInitials(name),
      active: true,
      created_at: new Date().toISOString().slice(0, 10)
    });
  }

  db.courses.filter(c => !c.deleted_at).forEach(c => {
    db.attendance.push({ courseCode: c.code, id: nim, name, status: 'alpa', time: '-', method: '-', deleted_at: null });
  });

  res.status(201).json({ data: created, message: 'Mahasiswa & akun login berhasil ditambahkan.' });
});

app.put('/api/students/:nim', authMiddleware, requireRole('admin'), (req, res) => {
  const errors = validateStudent(req.body, true);
  if (errors.length) return res.status(400).json({ message: errors.join(' ') });

  const target = db.students.find(s => s.nim === req.params.nim && !s.deleted_at);
  if (!target) return res.status(404).json({ message: 'Mahasiswa tidak ditemukan.' });

  target.name = String(req.body.name).trim();
  target.prodi = String(req.body.prodi || target.prodi).trim();
  target.semester = Number(req.body.semester);

  const acc = db.accounts.find(a => a.id === target.nim);
  if (acc) {
    acc.name = target.name;
    acc.initials = makeInitials(target.name);
    if (req.body.password && String(req.body.password).trim().length >= 4) {
      acc.password = String(req.body.password).trim();
    }
  }

  res.json({ data: target, message: 'Data mahasiswa diperbarui.' });
});

app.delete('/api/students/:nim', authMiddleware, requireRole('admin'), (req, res) => {
  const target = db.students.find(s => s.nim === req.params.nim && !s.deleted_at);
  if (!target) return res.status(404).json({ message: 'Mahasiswa tidak ditemukan atau sudah diarsipkan.' });

  target.deleted_at = new Date().toISOString().slice(0, 10);
  const acc = db.accounts.find(a => a.id === target.nim);
  if (acc) acc.active = false;
  res.json({ data: target, message: 'Mahasiswa diarsipkan & akun dinonaktifkan.' });
});

app.patch('/api/students/:nim/restore', authMiddleware, requireRole('admin'), (req, res) => {
  const target = db.students.find(s => s.nim === req.params.nim && s.deleted_at);
  if (!target) return res.status(404).json({ message: 'Data arsip tidak ditemukan.' });

  target.deleted_at = null;
  const acc = db.accounts.find(a => a.id === target.nim);
  if (acc) acc.active = true;
  res.json({ data: target, message: 'Data mahasiswa & akun dipulihkan.' });
});

// --- COURSES ---
app.get('/api/courses', authMiddleware, (req, res) => {
  const includeDeleted = req.query.includeDeleted === 'true' && req.user.role === 'admin';
  let rows = includeDeleted ? db.courses : db.courses.filter(c => !c.deleted_at);

  if (req.user.role === 'dosen') {
    rows = rows.filter(c => c.lecturerId === req.user.id);
  }

  const sanitized = rows.map(c => {
    if (req.user.role === 'mahasiswa') {
      const { codeQr, ...rest } = c;
      return rest;
    }
    return c;
  });
  res.json({ data: sanitized });
});

app.post('/api/courses', authMiddleware, requireRole('admin'), (req, res) => {
  const errors = validateCourse(req.body, false);
  if (errors.length) return res.status(400).json({ message: errors.join(' ') });

  const code = String(req.body.code).trim().toUpperCase();
  if (db.courses.some(c => c.code === code)) {
    return res.status(409).json({ message: 'Kode mata kuliah sudah ada.' });
  }

  const lecturerId = String(req.body.lecturerId).trim();
  const created = {
    code,
    name: String(req.body.name).trim(),
    meeting: String(req.body.meeting || 'Pertemuan 1').trim(),
    room: String(req.body.room).trim(),
    lecturerId,
    lecturerName: findLecturerName(lecturerId),
    active: true,
    codeQr: generateCode(),
    durationMinutes: 15,
    deleted_at: null
  };
  db.courses.unshift(created);

  db.students.filter(s => !s.deleted_at).forEach(s => {
    db.attendance.push({ courseCode: created.code, id: s.nim, name: s.name, status: 'alpa', time: '-', method: '-', deleted_at: null });
  });

  res.status(201).json({ data: created, message: 'Mata kuliah berhasil ditetapkan ke dosen.' });
});

app.delete('/api/courses/:code', authMiddleware, requireRole('admin'), (req, res) => {
  const target = db.courses.find(c => c.code === req.params.code && !c.deleted_at);
  if (!target) return res.status(404).json({ message: 'Mata kuliah tidak ditemukan.' });
  target.deleted_at = new Date().toISOString().slice(0, 10);
  res.json({ data: target, message: 'Mata kuliah diarsipkan.' });
});

app.patch('/api/courses/:code/restore', authMiddleware, requireRole('admin'), (req, res) => {
  const target = db.courses.find(c => c.code === req.params.code && c.deleted_at);
  if (!target) return res.status(404).json({ message: 'Arsip mata kuliah tidak ditemukan.' });
  target.deleted_at = null;
  res.json({ data: target, message: 'Mata kuliah dipulihkan.' });
});

// --- SESSION QR (DOSEN OWN COURSE ONLY) ---
function getAuthorizedCourse(req, code) {
  const course = db.courses.find(c => c.code === code && !c.deleted_at);
  if (!course) return { error: [404, 'Mata kuliah tidak ditemukan.'] };
  if (req.user.role === 'dosen' && course.lecturerId !== req.user.id) {
    return { error: [403, 'Anda bukan dosen pengampu mata kuliah ini.'] };
  }
  return { course };
}

app.post('/api/courses/:code/rotate', authMiddleware, requireRole('dosen'), (req, res) => {
  const { course, error } = getAuthorizedCourse(req, req.params.code);
  if (error) return res.status(error[0]).json({ message: error[1] });
  course.codeQr = generateCode();
  res.json({ data: course, message: `Kode QR baru: ${course.codeQr}` });
});

app.patch('/api/courses/:code/session', authMiddleware, requireRole('dosen'), (req, res) => {
  const { course, error } = getAuthorizedCourse(req, req.params.code);
  if (error) return res.status(error[0]).json({ message: error[1] });
  if (typeof req.body.active === 'boolean') course.active = req.body.active;
  res.json({ data: course, message: course.active ? 'Sesi dibuka.' : 'Sesi ditutup.' });
});

// --- ATTENDANCE ---
app.get('/api/attendance', authMiddleware, (req, res) => {
  const courseCode = String(req.query.courseCode || '').trim().toUpperCase();
  if (!courseCode) return res.status(400).json({ message: 'courseCode wajib diisi.' });

  const course = db.courses.find(c => c.code === courseCode && !c.deleted_at);
  if (!course) return res.status(404).json({ message: 'Mata kuliah tidak ditemukan.' });
  if (req.user.role === 'admin') return res.status(403).json({ message: 'Admin tidak mengelola kehadiran harian kelas.' });
  if (req.user.role === 'dosen' && course.lecturerId !== req.user.id) {
    return res.status(403).json({ message: 'Anda bukan dosen pengampu mata kuliah ini.' });
  }

  let rows = db.attendance.filter(a => a.courseCode === courseCode && !a.deleted_at);
  if (req.user.role === 'mahasiswa') rows = rows.filter(a => a.id === req.user.id);
  res.json({ data: rows });
});

app.patch('/api/attendance/:courseCode/:id', authMiddleware, requireRole('dosen'), (req, res) => {
  const { error } = getAuthorizedCourse(req, req.params.courseCode);
  if (error) return res.status(error[0]).json({ message: error[1] });
  const { status } = req.body;
  if (!validateAttendanceStatus(status)) return res.status(400).json({ message: 'Status absensi tidak valid.' });
  const target = db.attendance.find(a => a.courseCode === req.params.courseCode && a.id === req.params.id && !a.deleted_at);
  if (!target) return res.status(404).json({ message: 'Data absensi tidak ditemukan.' });
  const now = new Date();
  target.status = status;
  target.time = status === 'hadir' ? `${String(now.getHours()).padStart(2, '0')}.${String(now.getMinutes()).padStart(2, '0')}` : '-';
  res.json({ data: target, message: 'Status kehadiran diperbarui.' });
});

app.delete('/api/attendance/:courseCode/:id', authMiddleware, requireRole('dosen'), (req, res) => {
  const { error } = getAuthorizedCourse(req, req.params.courseCode);
  if (error) return res.status(error[0]).json({ message: error[1] });
  const target = db.attendance.find(a => a.courseCode === req.params.courseCode && a.id === req.params.id && !a.deleted_at);
  if (!target) return res.status(404).json({ message: 'Data absensi tidak ditemukan.' });
  target.deleted_at = new Date().toISOString().slice(0, 10);
  res.json({ data: target, message: 'Absensi diarsipkan.' });
});

app.post('/api/attendance/:courseCode/checkin', authMiddleware, requireRole('mahasiswa'), (req, res) => {
  const course = db.courses.find(c => c.code === req.params.courseCode && !c.deleted_at);
  if (!course) return res.status(404).json({ message: 'Mata kuliah tidak ditemukan.' });
  const { code, inCampusRadius } = req.body;
  if (!course.active) return res.status(400).json({ message: 'Sesi absensi sedang ditutup.' });
  if (!inCampusRadius) return res.status(400).json({ message: 'Lokasi di luar radius kampus.' });
  if (String(code || '').trim().toUpperCase() !== course.codeQr) return res.status(400).json({ message: 'Kode QR sesi tidak valid.' });

  let target = db.attendance.find(a => a.courseCode === course.code && a.id === req.user.id && !a.deleted_at);
  if (!target) {
    target = { courseCode: course.code, id: req.user.id, name: req.user.name, status: 'alpa', time: '-', method: '-', deleted_at: null };
    db.attendance.push(target);
  }
  const now = new Date();
  target.status = 'hadir';
  target.time = `${String(now.getHours()).padStart(2, '0')}.${String(now.getMinutes()).padStart(2, '0')}`;
  target.method = 'QR Code';
  res.json({ data: target, message: 'Absen berhasil dicatat!' });
});

app.post('/api/attendance/:courseCode/permission', authMiddleware, requireRole('mahasiswa'), (req, res) => {
  const course = db.courses.find(c => c.code === req.params.courseCode && !c.deleted_at);
  if (!course) return res.status(404).json({ message: 'Mata kuliah tidak ditemukan.' });
  const { permType, reason, fileName } = req.body;
  if (!['izin', 'sakit'].includes(permType)) return res.status(400).json({ message: 'Jenis pengajuan tidak valid.' });
  if (!reason || String(reason).trim().length < 5) return res.status(400).json({ message: 'Alasan minimal 5 karakter.' });

  let target = db.attendance.find(a => a.courseCode === course.code && a.id === req.user.id && !a.deleted_at);
  if (!target) {
    target = { courseCode: course.code, id: req.user.id, name: req.user.name, status: 'alpa', time: '-', method: '-', deleted_at: null };
    db.attendance.push(target);
  }
  Object.assign(target, {
    status: permType,
    time: '-',
    method: 'Pengajuan',
    note: permType === 'izin' ? 'Surat izin' : 'Surat dokter',
    fileName: String(fileName || 'lampiran.pdf'),
    reason: String(reason).trim(),
    verified: false
  });
  res.json({ data: target, message: 'Pengajuan izin/sakit terkirim.' });
});

// --- EXTERNAL API PROXY ---
app.get('/api/holidays', authMiddleware, async (req, res) => {
  try {
    const r = await fetch('https://date.nager.at/api/v3/PublicHolidays/2026/ID');
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const data = await r.json();
    res.json({ data: Array.isArray(data) ? data.slice(0, 5) : [] });
  } catch (err) {
    res.status(502).json({ message: 'Gagal memuat hari libur dari API publik.' });
  }
});


// --- HEALTHCHECK (RENDER) ---
app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'presto-absensi', uptime: process.uptime() });
});

app.listen(PORT, () => {
  console.log(`Presto v5 berjalan di http://localhost:${PORT}`);
});
