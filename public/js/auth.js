let currentUser = null;

function applyRoleNav(user) {
  const navManajemen = document.querySelector('a[href="/manajemen.html"]');
  const navKelas = document.querySelector('a[href="/kelas.html"]');
  if (navManajemen && user.role !== 'admin') navManajemen.classList.add('hidden');
  if (navKelas && user.role === 'admin') navKelas.classList.add('hidden');
}

async function requireAuth(allowedRoles = []) {
  const token = API.getToken();
  if (!token) {
    window.location.href = '/index.html';
    return null;
  }
  try {
    const res = await API.get('/api/auth/me');
    currentUser = res.user;
    const nameEl = document.getElementById('nav-user-name');
    if (nameEl) nameEl.textContent = `${currentUser.name} (${currentUser.role})`;
    applyRoleNav(currentUser);

    if (allowedRoles.length && !allowedRoles.includes(currentUser.role)) {
      window.location.href = currentUser.role === 'admin' ? '/manajemen.html' : '/dashboard.html';
      return null;
    }
    return currentUser;
  } catch {
    localStorage.removeItem('presto_token');
    window.location.href = '/index.html';
    return null;
  }
}

async function doLogout() {
  try { await API.post('/api/auth/logout', {}); } catch {}
  localStorage.removeItem('presto_token');
  window.location.href = '/index.html';
}
