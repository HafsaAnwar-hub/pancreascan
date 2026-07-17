(function () {
  const THEME_KEY = 'ps_theme';

  function getTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function syncToggleButtons(theme) {
    document.querySelectorAll('.theme-toggle').forEach(function (btn) {
      btn.textContent = theme === 'dark' ? '☀️' : '🌙';
      btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
      btn.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
    });
  }

  function applyTheme(theme) {
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    localStorage.setItem(THEME_KEY, theme);
    syncToggleButtons(theme);
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') {
      applyTheme(saved);
      return;
    }
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      applyTheme('dark');
      return;
    }
    syncToggleButtons('light');
  }

  initTheme();

  document.addEventListener('click', function (e) {
    const btn = e.target.closest('.theme-toggle');
    if (!btn) return;
    applyTheme(getTheme() === 'dark' ? 'light' : 'dark');
  });

  const token = localStorage.getItem('ps_token');
  const userRaw = localStorage.getItem('ps_user');
  const navLinks = document.querySelector('.nav-links');
  const actions = document.querySelector('.nav-actions');

  let user = null;
  if (userRaw && token) {
    try {
      user = JSON.parse(userRaw);
    } catch (e) {
      localStorage.removeItem('ps_token');
      localStorage.removeItem('ps_user');
    }
  }

  const path = window.location.pathname.toLowerCase();
  const filename = path.split('/').pop() || path;

  if (filename.includes('dashboard') && !filename.includes('doctor') && !filename.includes('admin')) {
    if (!user || user.role !== 'patient') {
      window.location.href = 'login.html';
      return;
    }
  } else if (filename.includes('doctor-dashboard')) {
    if (!user || user.role !== 'doctor') {
      window.location.href = 'login.html';
      return;
    }
  } else if (filename.includes('admin-dashboard')) {
    if (!user || user.role !== 'admin') {
      window.location.href = 'login.html';
      return;
    }
  }

  if (user && navLinks) {
    let dashboardLink = '';
    if (user.role === 'patient') {
      dashboardLink = 'dashboard.html';
    } else if (user.role === 'doctor') {
      dashboardLink = 'doctor-dashboard.html';
    } else if (user.role === 'admin') {
      dashboardLink = 'admin-dashboard.html';
    }

    if (dashboardLink) {
      const existingDashLink = navLinks.querySelector('.dash-injected-link');
      if (!existingDashLink) {
        const li = document.createElement('li');
        li.className = 'dash-injected-link';
        li.innerHTML = `<a href="${dashboardLink}" style="color: var(--teal-dark); font-weight: 700;">Dashboard</a>`;
        navLinks.appendChild(li);
      }
    }
  }

  if (user && actions) {
    const themeIcon = getTheme() === 'dark' ? '☀️' : '🌙';
    actions.innerHTML = `
      <button class="theme-toggle" type="button" aria-label="Toggle dark mode">${themeIcon}</button>
      <span class="link-btn" style="font-weight: 600;">Hi, ${user.name.split(' ')[0]}</span>
      <a href="#" class="btn btn-primary" id="logout-btn">Log out</a>
    `;
    syncToggleButtons(getTheme());

    document.getElementById('logout-btn').addEventListener('click', (e) => {
      e.preventDefault();
      localStorage.removeItem('ps_token');
      localStorage.removeItem('ps_user');
      window.location.href = 'index.html';
    });
  }
})();
