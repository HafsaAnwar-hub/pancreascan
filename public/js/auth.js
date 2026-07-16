const API_BASE = '/api/auth';

function showMessage(msg, isError = true) {
  const el = document.getElementById('form-message');
  if (!el) return;
  el.textContent = msg;
  el.style.color = isError ? '#d64545' : '#0fa688';
}

const loginForm = document.getElementById('login-form');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    try {
      const res = await fetch(`${API_BASE}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) return showMessage(data.message || 'Login failed');
      localStorage.setItem('ps_token', data.token);
      localStorage.setItem('ps_user', JSON.stringify(data.user));
      
      // Redirect based on user role
      if (data.user.role === 'doctor') {
        window.location.href = 'doctor-dashboard.html';
      } else if (data.user.role === 'admin') {
        window.location.href = 'admin-dashboard.html';
      } else {
        window.location.href = 'dashboard.html';
      }
    } catch (err) {
      showMessage('Could not reach the server. Try again shortly.');
    }
  });
}

const signupForm = document.getElementById('signup-form');
if (signupForm) {
  signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const dobField = document.getElementById('dob');
    const dob = dobField ? dobField.value : '';
    const roleField = document.getElementById('role');
    const role = roleField ? roleField.value : 'patient';
    try {
      const res = await fetch(`${API_BASE}/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, dob, role })
      });
      const data = await res.json();
      if (!res.ok) return showMessage(data.message || 'Sign up failed');
      localStorage.setItem('ps_token', data.token);
      localStorage.setItem('ps_user', JSON.stringify(data.user));
      
      // Redirect based on user role
      if (data.user.role === 'doctor') {
        window.location.href = 'doctor-dashboard.html';
      } else if (data.user.role === 'admin') {
        window.location.href = 'admin-dashboard.html';
      } else {
        window.location.href = 'dashboard.html';
      }
    } catch (err) {
      showMessage('Could not reach the server. Try again shortly.');
    }
  });
}