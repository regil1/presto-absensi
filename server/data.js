const lecturers = [
  { nip: '198204152008012004', name: 'Dr. Ratna Wulandari, M.Kom.', prodi: 'Teknik Informatika', deleted_at: null },
  { nip: '198809122014031002', name: 'Budi Santoso, M.T.', prodi: 'Teknik Informatika', deleted_at: null }
];

const students = [
  { nim: '462025611079', name: 'Reza Gildhan Islami', prodi: 'Teknik Informatika', semester: 5, deleted_at: null },
  { nim: '462025611077', name: 'Restu Apri Djati', prodi: 'Teknik Informatika', semester: 5, deleted_at: null },
  { nim: '462025611001', name: 'Aditya Pratama', prodi: 'Teknik Informatika', semester: 5, deleted_at: null }
];

// Akun login terpisah (diisi saat startup dari .env & bisa ditambah/diubah oleh Admin)
const accounts = [];

const courses = [
  {
    code: 'IF301',
    name: 'Pemrograman Web',
    meeting: 'Pertemuan 5',
    room: 'Ruang B-204',
    lecturerId: '198204152008012004',
    lecturerName: 'Dr. Ratna Wulandari, M.Kom.',
    active: true,
    codeQr: 'X7K-29P',
    durationMinutes: 15,
    deleted_at: null
  },
  {
    code: 'IF302',
    name: 'Basis Data Lanjut',
    meeting: 'Pertemuan 4',
    room: 'Lab Komputer 2',
    lecturerId: '198809122014031002',
    lecturerName: 'Budi Santoso, M.T.',
    active: true,
    codeQr: 'B4M-81Q',
    durationMinutes: 15,
    deleted_at: null
  }
];

const attendance = [
  { courseCode: 'IF301', id: '462025611001', name: 'Aditya Pratama', status: 'hadir', time: '07.58', method: 'QR Code', deleted_at: null },
  { courseCode: 'IF301', id: '462025611004', name: 'Dimas Anggara', status: 'izin', time: '-', method: 'Pengajuan', deleted_at: null },
  { courseCode: 'IF301', id: '462025611079', name: 'Reza Gildhan Islami', status: 'alpa', time: '-', method: '-', deleted_at: null },
  { courseCode: 'IF302', id: '462025611001', name: 'Aditya Pratama', status: 'hadir', time: '10.02', method: 'QR Code', deleted_at: null },
  { courseCode: 'IF302', id: '462025611079', name: 'Reza Gildhan Islami', status: 'hadir', time: '10.05', method: 'QR Code', deleted_at: null }
];

module.exports = { lecturers, students, accounts, courses, attendance };
