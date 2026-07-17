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
      
      console.log('Login successful:', data.user);
      console.log('User role:', data.user.role);
      
      // Redirect based on user role
      if (data.user.role === 'doctor') {
        console.log('Redirecting to doctor dashboard');
        window.location.href = 'doctor-dashboard.html';
      } else if (data.user.role === 'admin') {
        console.log('Redirecting to admin dashboard');
        window.location.href = 'admin-dashboard.html';
      } else {
        console.log('Redirecting to patient dashboard');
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

const requestCodeForm = document.getElementById('request-code-form');
if (requestCodeForm) {
  requestCodeForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    try {
      const res = await fetch(`${API_BASE}/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (!res.ok) return showMessage(data.message || 'Could not request reset code');

      showMessage(data.message, false);

      const resetForm = document.getElementById('reset-password-form');
      const resetEmail = document.getElementById('reset-email');
      const resetCode = document.getElementById('reset-code');
      const codeBanner = document.getElementById('reset-code-banner');
      const codeValue = document.getElementById('reset-code-value');

      if (resetForm && resetEmail) {
        resetEmail.value = email;
        resetForm.hidden = false;
      }

      if (data.resetCode && codeBanner && codeValue) {
        codeValue.textContent = data.resetCode;
        codeBanner.hidden = false;
        if (resetCode) {
          resetCode.value = data.resetCode;
        }
      }
    } catch (err) {
      showMessage('Could not reach the server. Try again shortly.');
    }
  });
}

const resetPasswordForm = document.getElementById('reset-password-form');
if (resetPasswordForm) {
  resetPasswordForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('reset-email').value.trim();
    const code = document.getElementById('reset-code').value.trim();
    const password = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;

    if (password !== confirmPassword) {
      return showMessage('Passwords do not match.');
    }

    try {
      const res = await fetch(`${API_BASE}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code, password })
      });
      const data = await res.json();
      if (!res.ok) return showMessage(data.message || 'Could not reset password');

      showMessage(data.message, false);
      setTimeout(() => {
        window.location.href = 'login.html';
      }, 1500);
    } catch (err) {
      showMessage('Could not reach the server. Try again shortly.');
    }
  });
}