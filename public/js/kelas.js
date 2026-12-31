let courses = [];
let selectedCourseCode = '';
let inCampusRadius = true;
let qrInterval = null;
let countdown = 30;

function openModal(id) {
  const el = document.getElementById(id);
  el.classList.remove('hidden');
  el.classList.add('flex');
}

function closeModal(id) {
  const el = document.getElementById(id);
  el.classList.add('hidden');
  el.classList.remove('flex');
  if (id === 'modal-qr-session' && qrInterval) clearInterval(qrInterval);
}

function renderQR(elId, text, size = 160) {
  const el = document.getElementById(elId);
  if (!el) return;
  el.innerHTML = '';
  if (typeof QRCode !== 'undefined') new QRCode(el, { text: `PRESTO:${text}`, width: size, height: size });
}

function getSelectedCourse() {
  return courses.find(c => c.code === selectedCourseCode) || null;
}

function applyRoleButtons() {
  const role = currentUser?.role;
  const btnQR = document.querySelector('button[onclick="openQRSessionModal()"]');
  const btnMhs = document.querySelector('button[onclick="openStudentAbsenModal()"]');
  if (btnQR) btnQR.classList.toggle('hidden', role !== 'dosen');
  if (btnMhs) btnMhs.classList.toggle('hidden', role !== 'mahasiswa');
}

async function loadCourses() {
  const select = document.getElementById('course-select');
  const res = await API.get('/api/courses');
  courses = res.data;

  if (!courses.length) {
    select.innerHTML = '<option value="">Belum ada mata kuliah</option>';
    document.getElementById('session-meta').textContent = 'Hubungi admin untuk menetapkan mata kuliah.';
    document.getElementById('att-list').innerHTML = '<div class="py-4 text-slate-500">Tidak ada data.</div>';
    return;
  }

  if (!selectedCourseCode || !courses.some(c => c.code === selectedCourseCode)) selectedCourseCode = courses[0].code;
  select.innerHTML = courses.map(c =>
    `<option value="${c.code}" ${c.code === selectedCourseCode ? 'selected' : ''}>${c.code} — ${c.name} (${c.lecturerName})</option>`
  ).join('');

  updateCourseHeader();
  await loadAttendance();
}

function onCourseChange(code) {
  selectedCourseCode = code;
  updateCourseHeader();
  loadAttendance();
}

function updateCourseHeader() {
  const c = getSelectedCourse();
  if (!c) return;
  const qrInfo = currentUser?.role === 'dosen' && c.codeQr ? ` • Kode QR: ${c.codeQr}` : '';
  document.getElementById('session-meta').textContent =
    `${c.meeting} • ${c.active ? 'Sesi Aktif' : 'Sesi Ditutup'} • ${c.room} • Dosen: ${c.lecturerName}${qrInfo}`;
  if (currentUser?.role === 'dosen') updateQRUI();
}

function updateQRUI() {
  const c = getSelectedCourse();
  if (!c) return;
  document.getElementById('active-session-code').textContent = c.codeQr || '---';
  document.getElementById('qr-status-text').textContent = c.active ? 'Sesi Sedang Aktif' : 'Sesi Ditutup';
  const btn = document.getElementById('toggle-session-btn');
  btn.textContent = c.active ? 'Tutup Sesi' : 'Buka Sesi';
  btn.className = `text-xs font-semibold px-3 py-1.5 rounded-lg text-white ${c.active ? 'bg-rose-600' : 'bg-emerald-600'}`;
  if (c.codeQr) renderQR('qrcode-container', c.codeQr, 160);
}

function openQRSessionModal() {
  if (currentUser?.role !== 'dosen') return showToast('Hanya dosen pengampu yang dapat membuka QR sesi.', 'error');
  openModal('modal-qr-session');
  countdown = 30;
  updateQRUI();
  if (qrInterval) clearInterval(qrInterval);
  qrInterval = setInterval(() => {
    const c = getSelectedCourse();
    if (!c || !c.active) return;
    countdown--;
    if (countdown <= 0) rotateQRCode(false);
    else document.getElementById('qr-countdown').textContent = countdown;
  }, 1000);
}

async function rotateQRCode(manual = false) {
  const c = getSelectedCourse();
  if (!c) return;
  try {
    const res = await API.post(`/api/courses/${c.code}/rotate`, {});
    countdown = 30;
    document.getElementById('qr-countdown').textContent = countdown;
    await loadCourses();
    openQRSessionModal();
    if (manual) showToast(res.message, 'info');
  } catch (err) { showToast(err.message, 'error'); }
}

async function toggleSessionActive() {
  const c = getSelectedCourse();
  if (!c) return;
  try {
    const res = await API.patch(`/api/courses/${c.code}/session`, { active: !c.active });
    await loadCourses();
    updateQRUI();
    showToast(res.message, 'info');
  } catch (err) { showToast(err.message, 'error'); }
}

function openStudentAbsenModal() {
  if (currentUser?.role !== 'mahasiswa') return showToast('Fitur ini khusus mahasiswa.', 'error');
  openModal('modal-student-absen');
  updateLocationUI();
}

function simulateQRScan() { showToast('Masukkan kode QR yang ditampilkan dosen di kelas.', 'info'); }
function toggleLocationSimulation() { inCampusRadius = !inCampusRadius; updateLocationUI(); }
function updateLocationUI() {
  const el = document.getElementById('location-status-text');
  el.className = inCampusRadius ? 'font-medium text-emerald-600' : 'font-medium text-rose-600';
  el.textContent = inCampusRadius ? 'Validasi GPS: dalam radius kampus' : 'Validasi GPS: DI LUAR radius kampus';
}

async function submitStudentAttendance() {
  const c = getSelectedCourse();
  if (!c) return;
  const code = document.getElementById('student-code-input').value.trim().toUpperCase();
  try {
    const res = await API.post(`/api/attendance/${c.code}/checkin`, { code, inCampusRadius });
    showToast(res.message, 'success');
    closeModal('modal-student-absen');
    loadAttendance();
  } catch (err) { showToast(err.message, 'error'); }
}

function openPermissionModal() {
  document.getElementById('perm-file-error').classList.add('hidden');
  document.getElementById('permission-form').reset();
  openModal('modal-permission');
}

document.getElementById('permission-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const c = getSelectedCourse();
  if (!c) return;
  const file = document.getElementById('perm-file').files[0];
  const errEl = document.getElementById('perm-file-error');
  const ext = file ? file.name.split('.').pop().toLowerCase() : '';
  if (!file || !['pdf', 'jpg', 'jpeg', 'png'].includes(ext) || file.size > 5 * 1024 * 1024) {
    errEl.textContent = 'Berkas harus PDF/JPG/PNG dan maksimal 5 MB.';
    errEl.classList.remove('hidden');
    return;
  }
  const permType = document.querySelector('input[name="permType"]:checked').value;
  const reason = document.getElementById('perm-reason').value.trim();
  try {
    const res = await API.post(`/api/attendance/${c.code}/permission`, { permType, reason, fileName: file.name });
    showToast(res.message, 'success');
    closeModal('modal-permission');
    closeModal('modal-student-absen');
    loadAttendance();
  } catch (err) { showToast(err.message, 'error'); }
});

async function loadAttendance() {
  const el = document.getElementById('att-list');
  if (!selectedCourseCode) return;
  el.textContent = 'Memuat data absensi...';
  const isDosen = currentUser?.role === 'dosen';
  try {
    const res = await API.get(`/api/attendance?courseCode=${encodeURIComponent(selectedCourseCode)}`);
    if (!res.data.length) {
      el.innerHTML = '<div class="py-4 text-slate-500">Belum ada data kehadiran.</div>';
      return;
    }
    el.innerHTML = res.data.map(a => `
      <div class="py-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="font-bold">${a.name}</div>
          <div class="text-xs text-slate-500 font-mono">${a.id} • Status: <strong class="uppercase">${a.status}</strong> (${a.time})</div>
        </div>
        ${isDosen ? `
          <div class="flex gap-2">
            <button onclick="setStatus('${a.id}','hadir')" class="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold">Hadir</button>
            <button onclick="archiveAtt('${a.id}')" class="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold">Soft Delete</button>
          </div>
        ` : `
          <button onclick="openStudentAbsenModal()" class="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold">Isi Kehadiran / Izin</button>
        `}
      </div>
    `).join('');
  } catch (err) { el.textContent = err.message; }
}

async function setStatus(id, status) {
  try { await API.patch(`/api/attendance/${selectedCourseCode}/${id}`, { status }); showToast('Status diperbarui.'); loadAttendance(); }
  catch (err) { showToast(err.message, 'error'); }
}

async function archiveAtt(id) {
  try { await API.delete(`/api/attendance/${selectedCourseCode}/${id}`); showToast('Data absensi diarsipkan.', 'info'); loadAttendance(); }
  catch (err) { showToast(err.message, 'error'); }
}

(async () => {
  if (await requireAuth(['dosen', 'mahasiswa'])) {
    applyRoleButtons();
    await loadCourses();
  }
})();
