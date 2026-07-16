(function () {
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

  // 1. PAGE ROUTING ACCESS CONTROL (SECURITY REDIRECTS)
  const path = window.location.pathname.toLowerCase();
  
  if (path.includes('dashboard.html')) {
    if (!user || user.role !== 'patient') {
      window.location.href = 'login.html';
      return;
    }
  } else if (path.includes('doctor-dashboard.html')) {
    if (!user || user.role !== 'doctor') {
      window.location.href = 'login.html';
      return;
    }
  } else if (path.includes('admin-dashboard.html')) {
    if (!user || user.role !== 'admin') {
      window.location.href = 'login.html';
      return;
    }
  }

  // 2. DYNAMIC NAVBAR NAVIGATION LINKS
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
      // Avoid duplicate link injection if script runs twice
      const existingDashLink = navLinks.querySelector('.dash-injected-link');
      if (!existingDashLink) {
        const li = document.createElement('li');
        li.className = 'dash-injected-link';
        li.innerHTML = `<a href="${dashboardLink}" style="color: var(--teal-dark); font-weight: 700;">Dashboard</a>`;
        navLinks.appendChild(li);
      }
    }
  }

  // 3. LOG OUT AND NAVBAR STATE
  if (user && actions) {
    actions.innerHTML = `
      <span class="link-btn" style="font-weight: 600;">Hi, ${user.name.split(' ')[0]}</span>
      <a href="#" class="btn btn-primary" id="logout-btn">Log out</a>
    `;
    
    document.getElementById('logout-btn').addEventListener('click', (e) => {
      e.preventDefault();
      localStorage.removeItem('ps_token');
      localStorage.removeItem('ps_user');
      window.location.href = 'index.html';
    });
  }
})();