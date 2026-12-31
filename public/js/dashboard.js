(async () => {
  const user = await requireAuth();
  if (!user) return;

  const statCard = document.getElementById('stat-students-card');
  const lecturersCard = document.getElementById('stat-lecturers-card');
  const coursesCard = document.getElementById('stat-courses-card');

  if (user.role === 'admin') {
    try {
      const [sRes, lRes, cRes] = await Promise.all([API.get('/api/students'), API.get('/api/lecturers'), API.get('/api/courses')]);
      document.getElementById('stat-students').textContent = sRes.data.length;
      document.getElementById('stat-lecturers').textContent = lRes.data.length;
      document.getElementById('stat-courses').textContent = cRes.data.length;
    } catch (err) { showToast(err.message, 'error'); }
  } else {
    if (statCard) statCard.classList.add('hidden');
    if (lecturersCard) lecturersCard.classList.add('hidden');
    try {
      const cRes = await API.get('/api/courses');
      document.getElementById('stat-courses').textContent = cRes.data.length;
      if (coursesCard) coursesCard.querySelector('.text-xs').textContent =
        user.role === 'dosen' ? 'Mata Kuliah Diampu' : 'Mata Kuliah Tersedia';
    } catch (err) { showToast(err.message, 'error'); }
  }

  const box = document.getElementById('holidays-box');
  try {
    const h = await API.get('/api/holidays');
    box.classList.remove('animate-pulse');
    box.innerHTML = `<ul class="space-y-1">${h.data.map(i => `<li class="flex justify-between"><span>${i.localName}</span><span class="font-mono text-xs text-slate-400">${i.date}</span></li>`).join('')}</ul>`;
  } catch (err) {
    box.classList.remove('animate-pulse');
    box.textContent = err.message;
  }
})();
