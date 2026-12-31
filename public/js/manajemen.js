function toggleAccountSemester() {
  const role = document.getElementById('a-role').value;
  document.getElementById('a-semester').classList.toggle('hidden', role !== 'mahasiswa');
}

async function loadAccountsPanel() {
  const role = document.getElementById('filter-acc-role').value;
  const el = document.getElementById('account-list');
  el.textContent = 'Memuat daftar akun...';
  try {
    const q = role ? `?role=${encodeURIComponent(role)}` : '';
    const res = await API.get(`/api/accounts${q}`);
    if (!res.data.length) {
      el.innerHTML = '<div class="py-3 text-slate-500">Belum ada akun dosen/mahasiswa.</div>';
      return;
    }
    el.innerHTML = res.data.map(a => `
      <div class="py-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="font-bold">${a.name} <span class="text-xs px-2 py-0.5 rounded-full ${a.role === 'dosen' ? 'bg-indigo-50 text-indigo-700' : 'bg-emerald-50 text-emerald-700'} uppercase">${a.role}</span></div>
          <div class="text-xs text-slate-500 font-mono">ID Login: ${a.id} • Status: <strong class="${a.active ? 'text-emerald-600' : 'text-rose-600'}">${a.active ? 'AKTIF' : 'NONAKTIF'}</strong></div>
        </div>
        <div class="flex gap-2">
          <button onclick="resetAccountPassword('${a.id}')" class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">Reset Password</button>
          <button onclick="toggleAccount('${a.id}')" class="px-2.5 py-1 rounded-lg ${a.active ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'} text-xs font-semibold">${a.active ? 'Nonaktifkan' : 'Aktifkan'}</button>
        </div>
      </div>
    `).join('');
  } catch (err) { el.textContent = err.message; }
}

document.getElementById('account-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await API.post('/api/accounts', {
      role: document.getElementById('a-role').value,
      id: document.getElementById('a-id').value.trim(),
      name: document.getElementById('a-name').value.trim(),
      semester: Number(document.getElementById('a-semester').value || 5),
      password: document.getElementById('a-password').value.trim()
    });
    e.target.reset();
    toggleAccountSemester();
    showToast('Akun berhasil dibuat.');
    await Promise.all([loadAccountsPanel(), loadLecturersDropdown(), loadLecturersAdmin(), loadStudents()]);
  } catch (err) { showToast(err.message, 'error'); }
});

async function resetAccountPassword(id) {
  const pw = prompt(`Masukkan kata sandi baru untuk akun ${id} (min 4 karakter):`);
  if (!pw) return;
  try {
    await API.patch(`/api/accounts/${id}/password`, { password: pw });
    showToast('Kata sandi diperbarui.');
  } catch (err) { showToast(err.message, 'error'); }
}

async function toggleAccount(id) {
  try {
    const res = await API.patch(`/api/accounts/${id}/toggle`, {});
    showToast(res.message, 'info');
    await Promise.all([loadAccountsPanel(), loadLecturersAdmin(), loadStudents()]);
  } catch (err) { showToast(err.message, 'error'); }
}

async function loadLecturersDropdown() {
  const sel = document.getElementById('c-lecturer');
  const res = await API.get('/api/lecturers');
  sel.innerHTML = res.data.map(l => `<option value="${l.nip}">${l.name} (${l.nip})</option>`).join('');
}

async function loadLecturersAdmin() {
  const showAll = document.getElementById('toggle-deleted-dosen').checked;
  const el = document.getElementById('lecturer-list');
  el.textContent = 'Memuat data dosen...';
  try {
    const res = await API.get(`/api/lecturers?includeDeleted=${showAll}`);
    el.innerHTML = res.data.map(l => `
      <div class="py-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="font-bold ${l.deleted_at ? 'line-through text-slate-400' : ''}">${l.name}</div>
          <div class="text-xs text-slate-500 font-mono">${l.nip} • ${l.prodi || 'Teknik Informatika'} ${l.deleted_at ? `• Arsip: ${l.deleted_at}` : ''}</div>
        </div>
        <div class="flex gap-2">
          ${l.deleted_at
            ? `<button onclick="restoreLecturer('${l.nip}')" class="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold">Pulihkan</button>`
            : `<button onclick="editLecturer('${l.nip}','${l.name.replace(/'/g, "\\'")}')" class="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold">Edit</button>
               <button onclick="deleteLecturer('${l.nip}')" class="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold">Soft Delete</button>`}
        </div>
      </div>
    `).join('');
  } catch (err) { el.textContent = err.message; }
}

async function loadStudents() {
  const showAll = document.getElementById('toggle-deleted-mhs').checked;
  const el = document.getElementById('student-list');
  el.textContent = 'Memuat data mahasiswa...';
  try {
    const res = await API.get(`/api/students?includeDeleted=${showAll}`);
    el.innerHTML = res.data.map(s => `
      <div class="py-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="font-bold ${s.deleted_at ? 'line-through text-slate-400' : ''}">${s.name}</div>
          <div class="text-xs text-slate-500 font-mono">${s.nim} • Semester ${s.semester} ${s.deleted_at ? `• Arsip: ${s.deleted_at}` : ''}</div>
        </div>
        <div class="flex gap-2">
          ${s.deleted_at
            ? `<button onclick="restoreStudent('${s.nim}')" class="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold">Pulihkan</button>`
            : `<button onclick="editStudent('${s.nim}','${s.name.replace(/'/g, "\\'")}',${s.semester})" class="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold">Edit</button>
               <button onclick="deleteStudent('${s.nim}')" class="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold">Soft Delete</button>`}
        </div>
      </div>
    `).join('');
  } catch (err) { el.textContent = err.message; }
}

async function loadCoursesAdmin() {
  const showAll = document.getElementById('toggle-deleted-course').checked;
  const el = document.getElementById('course-list');
  el.textContent = 'Memuat mata kuliah...';
  try {
    const res = await API.get(`/api/courses?includeDeleted=${showAll}`);
    el.innerHTML = res.data.map(c => `
      <div class="py-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="font-bold ${c.deleted_at ? 'line-through text-slate-400' : ''}">${c.code} — ${c.name}</div>
          <div class="text-xs text-slate-500">Dosen: <strong>${c.lecturerName}</strong> (${c.lecturerId}) • ${c.room} ${c.deleted_at ? `• Arsip: ${c.deleted_at}` : ''}</div>
        </div>
        <div class="flex gap-2">
          ${c.deleted_at
            ? `<button onclick="restoreCourse('${c.code}')" class="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold">Pulihkan</button>`
            : `<button onclick="deleteCourse('${c.code}')" class="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold">Soft Delete</button>`}
        </div>
      </div>
    `).join('');
  } catch (err) { el.textContent = err.message; }
}

document.getElementById('course-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await API.post('/api/courses', {
      code: document.getElementById('c-code').value.trim().toUpperCase(),
      name: document.getElementById('c-name').value.trim(),
      room: document.getElementById('c-room').value.trim(),
      meeting: document.getElementById('c-meeting').value.trim() || 'Pertemuan 1',
      lecturerId: document.getElementById('c-lecturer').value
    });
    e.target.reset();
    showToast('Mata kuliah ditetapkan ke dosen.');
    loadCoursesAdmin();
  } catch (err) { showToast(err.message, 'error'); }
});

async function editLecturer(nip, oldName) {
  const name = prompt('Ubah Nama Dosen:', oldName);
  if (!name) return;
  try {
    await API.put(`/api/lecturers/${nip}`, { name });
    showToast('Data dosen diperbarui.');
    await Promise.all([loadLecturersDropdown(), loadLecturersAdmin(), loadCoursesAdmin(), loadAccountsPanel()]);
  } catch (err) { showToast(err.message, 'error'); }
}

async function deleteLecturer(nip) {
  try { await API.delete(`/api/lecturers/${nip}`); showToast('Dosen diarsipkan.', 'info'); await Promise.all([loadLecturersDropdown(), loadLecturersAdmin(), loadAccountsPanel()]); }
  catch (err) { showToast(err.message, 'error'); }
}

async function restoreLecturer(nip) {
  try { await API.patch(`/api/lecturers/${nip}/restore`, {}); showToast('Dosen dipulihkan.'); await Promise.all([loadLecturersDropdown(), loadLecturersAdmin(), loadAccountsPanel()]); }
  catch (err) { showToast(err.message, 'error'); }
}

async function editStudent(nim, oldName, oldSem) {
  const name = prompt('Ubah Nama:', oldName);
  if (!name) return;
  try {
    await API.put(`/api/students/${nim}`, { name, semester: oldSem });
    showToast('Data diperbarui.');
    await Promise.all([loadStudents(), loadAccountsPanel()]);
  } catch (err) { showToast(err.message, 'error'); }
}

async function deleteStudent(nim) {
  try { await API.delete(`/api/students/${nim}`); showToast('Mahasiswa diarsipkan.', 'info'); await Promise.all([loadStudents(), loadAccountsPanel()]); }
  catch (err) { showToast(err.message, 'error'); }
}

async function restoreStudent(nim) {
  try { await API.patch(`/api/students/${nim}/restore`, {}); showToast('Mahasiswa dipulihkan.'); await Promise.all([loadStudents(), loadAccountsPanel()]); }
  catch (err) { showToast(err.message, 'error'); }
}

async function deleteCourse(code) {
  try { await API.delete(`/api/courses/${code}`); showToast('Mata kuliah diarsipkan.', 'info'); loadCoursesAdmin(); }
  catch (err) { showToast(err.message, 'error'); }
}

async function restoreCourse(code) {
  try { await API.patch(`/api/courses/${code}/restore`, {}); showToast('Mata kuliah dipulihkan.'); loadCoursesAdmin(); }
  catch (err) { showToast(err.message, 'error'); }
}

(async () => {
  if (await requireAuth(['admin'])) {
    toggleAccountSemester();
    await Promise.all([loadAccountsPanel(), loadLecturersDropdown(), loadLecturersAdmin(), loadStudents(), loadCoursesAdmin()]);
  }
})();
