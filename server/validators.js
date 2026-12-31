function validateLogin(body) {
  const errors = [];
  if (!body.id || !/^[0-9]{6,20}$/.test(String(body.id).trim())) {
    errors.push('NIM/NIP wajib berupa 6-20 digit angka.');
  }
  if (!body.password || String(body.password).trim().length < 4) {
    errors.push('Kata sandi minimal 4 karakter.');
  }
  return errors;
}

function validateStudent(body, isUpdate = false) {
  const errors = [];
  if (!isUpdate) {
    if (!body.nim || !/^[0-9]{6,20}$/.test(String(body.nim).trim())) {
      errors.push('NIM harus berupa 6-20 digit angka.');
    }
    if (!body.password || String(body.password).trim().length < 4) {
      errors.push('Kata sandi akun mahasiswa minimal 4 karakter.');
    }
  } else if (body.password !== undefined && String(body.password).trim() !== '' && String(body.password).trim().length < 4) {
    errors.push('Kata sandi baru minimal 4 karakter.');
  }
  if (!body.name || String(body.name).trim().length < 2 || String(body.name).trim().length > 80) {
    errors.push('Nama wajib 2-80 karakter.');
  }
  const sem = Number(body.semester);
  if (!Number.isInteger(sem) || sem < 1 || sem > 14) {
    errors.push('Semester harus angka 1-14.');
  }
  return errors;
}

function validateLecturer(body, isUpdate = false) {
  const errors = [];
  if (!isUpdate) {
    if (!body.nip || !/^[0-9]{6,20}$/.test(String(body.nip).trim())) {
      errors.push('NIP harus berupa 6-20 digit angka.');
    }
    if (!body.password || String(body.password).trim().length < 4) {
      errors.push('Kata sandi akun dosen minimal 4 karakter.');
    }
  } else if (body.password !== undefined && String(body.password).trim() !== '' && String(body.password).trim().length < 4) {
    errors.push('Kata sandi baru minimal 4 karakter.');
  }
  if (!body.name || String(body.name).trim().length < 2 || String(body.name).trim().length > 80) {
    errors.push('Nama dosen wajib 2-80 karakter.');
  }
  return errors;
}

function validateCourse(body, isUpdate = false) {
  const errors = [];
  if (!isUpdate) {
    if (!body.code || !/^[A-Za-z0-9_-]{2,15}$/.test(String(body.code).trim())) {
      errors.push('Kode matkul harus 2-15 karakter alfanumerik.');
    }
  }
  if (!body.name || String(body.name).trim().length < 2 || String(body.name).trim().length > 100) {
    errors.push('Nama matkul wajib 2-100 karakter.');
  }
  if (!body.lecturerId || !/^[0-9]{6,20}$/.test(String(body.lecturerId).trim())) {
    errors.push('NIP dosen pengampu wajib 6-20 digit angka.');
  }
  if (!body.room || String(body.room).trim().length < 2) {
    errors.push('Ruangan wajib diisi.');
  }
  return errors;
}

function validateAttendanceStatus(status) {
  return ['hadir', 'izin', 'sakit', 'alpa'].includes(status);
}

module.exports = {
  validateLogin,
  validateStudent,
  validateLecturer,
  validateCourse,
  validateAttendanceStatus
};
