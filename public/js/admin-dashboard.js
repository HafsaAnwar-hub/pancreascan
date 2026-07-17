// Global reference for admin tab swapping
window.switchAdminTab = function (tabId) {
  const tabs = document.querySelectorAll('.tab-btn');
  const views = document.querySelectorAll('.tab-view');
  
  tabs.forEach(t => t.classList.remove('active'));
  views.forEach(v => v.style.display = 'none');

  if (tabId === 'users') {
    document.getElementById('tab-users-btn').classList.add('active');
    document.getElementById('view-users').style.display = 'block';
  } else if (tabId === 'callbacks') {
    document.getElementById('tab-callbacks-btn').classList.add('active');
    document.getElementById('view-callbacks').style.display = 'block';
  }
};

(async function () {
  const token = localStorage.getItem('ps_token');
  const userRaw = localStorage.getItem('ps_user');
  
  if (!token || !userRaw) {
    window.location.href = 'login.html';
    return;
  }

  // 1. INITIALIZE DATA LOAD
  loadStats();
  loadUsers();
  loadCallbacksLog();

  // 2. FETCH SYSTEM STATISTICS
  async function loadStats() {
    try {
      const res = await fetch('/api/admin/stats', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) return;

      const s = data.stats;
      document.getElementById('stat-total-users').textContent = s.totalUsers;
      document.getElementById('stat-patients').textContent = s.totalPatients;
      document.getElementById('stat-doctors').textContent = s.totalDoctors;
      document.getElementById('stat-scans').textContent = s.totalScans;
      document.getElementById('stat-pending-callbacks').textContent = s.pendingCallbacks;
    } catch (e) {
      console.error('Failed to load admin stats', e);
    }
  }

  // 3. LOAD AND MANAGE USERS TABLE
  async function loadUsers() {
    const listEl = document.getElementById('admin-users-list');
    if (!listEl) return;

    try {
      const res = await fetch('/api/admin/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      
      if (!res.ok) {
        listEl.innerHTML = `<tr><td colspan="6" style="text-align: center; color: #d64545;">${data.message || 'Failed to load users.'}</td></tr>`;
        return;
      }

      if (data.users.length === 0) {
        listEl.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--gray-500); padding: 24px 0;">No registered users found.</td></tr>`;
        return;
      }

      listEl.innerHTML = data.users.map(u => {
        const joinDate = new Date(u.createdAt).toLocaleDateString();
        
        let approvalHtml = '<span style="color: var(--gray-400);">-</span>';
        if (u.role === 'doctor') {
          if (u.isApproved) {
            approvalHtml = `
              <div style="display: flex; align-items: center; gap: 8px;">
                <span style="display:inline-block; padding:4px 8px; border-radius:99px; background:#e6f6f2; color:#0f766e; font-size:12px; font-weight:700;">Approved</span>
                <button style="background:none; border:none; color:#dc2626; font-size:12px; font-weight:600; cursor:pointer; text-decoration:underline; padding: 0;" onclick="toggleDoctorApproval('${u._id}', false)">Revoke</button>
              </div>
            `;
          } else {
            approvalHtml = `
              <div style="display: flex; align-items: center; gap: 8px;">
                <span style="display:inline-block; padding:4px 8px; border-radius:99px; background:#fff8eb; color:#d97706; font-size:12px; font-weight:700;">Pending</span>
                <button style="background:#e6f6f2; border:1px solid #2dd4bf; color:#0f766e; padding:4px 8px; border-radius:4px; font-size:12px; font-weight:700; cursor:pointer;" onclick="toggleDoctorApproval('${u._id}', true)">Approve</button>
              </div>
            `;
          }
        }
        
        return `
          <tr>
            <td style="font-weight: 600; color: var(--navy-text);">${escapeHtml(u.name)}</td>
            <td>${escapeHtml(u.email)}</td>
            <td>${joinDate}</td>
            <td>
              <select class="role-select" onchange="updateUserRole('${u._id}', this.value)">
                <option value="patient" ${u.role === 'patient' ? 'selected' : ''}>Patient</option>
                <option value="doctor" ${u.role === 'doctor' ? 'selected' : ''}>Doctor</option>
                <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option>
              </select>
            </td>
            <td>${approvalHtml}</td>
            <td style="text-align: right;">
              <button class="delete-btn" onclick="deleteUserAccount('${u._id}', '${escapeHtml(u.name)}')">Delete Account</button>
            </td>
          </tr>
        `;
      }).join('');

    } catch (err) {
      listEl.innerHTML = `<tr><td colspan="6" style="text-align: center; color: #d64545;">Server request failed.</td></tr>`;
    }
  }

  window.toggleDoctorApproval = async function (userId, isApproved) {
    try {
      const res = await fetch(`/api/admin/users/${userId}/approve`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ isApproved })
      });
      
      if (res.ok) {
        loadStats();
        loadUsers();
      } else {
        const err = await res.json();
        alert(`Failed to update approval status: ${err.message}`);
      }
    } catch (e) {
      alert('Error updating approval status.');
    }
  };

  window.updateUserRole = async function (userId, newRole) {
    try {
      const res = await fetch(`/api/admin/users/${userId}/role`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ role: newRole })
      });
      
      if (res.ok) {
        loadStats();
        loadUsers();
      } else {
        const err = await res.json();
        alert(`Failed to update role: ${err.message}`);
        loadUsers(); // reset UI
      }
    } catch (e) {
      alert('Error updating user role.');
      loadUsers();
    }
  };

  window.deleteUserAccount = async function (userId, name) {
    if (!confirm(`Are you absolutely sure you want to delete the user account for "${name}"?\nThis will also delete all of their scan diagnostics history. This action is permanent.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        loadStats();
        loadUsers();
      } else {
        const err = await res.json();
        alert(`Deletion failed: ${err.message}`);
      }
    } catch (e) {
      alert('Error deleting user account.');
    }
  };

  // 4. CALLBACK INQUIRIES SYSTEM LOG
  async function loadCallbacksLog() {
    const listEl = document.getElementById('admin-callbacks-list');
    if (!listEl) return;

    try {
      const res = await fetch('/api/doctors/callbacks', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      
      if (!res.ok) {
        listEl.innerHTML = `<tr><td colspan="5" style="text-align: center; color: #d64545;">${data.message || 'Failed to load inquiries.'}</td></tr>`;
        return;
      }

      if (data.requests.length === 0) {
        listEl.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--gray-500); padding: 24px 0;">No callback inquiries found.</td></tr>`;
        return;
      }

      listEl.innerHTML = data.requests.map(req => {
        const date = new Date(req.createdAt).toLocaleString();
        const isPending = req.status === 'pending';
        const badgeClass = isPending ? 'analyzing' : 'clean';
        const badgeText = isPending ? 'Pending' : 'Resolved';

        return `
          <tr>
            <td style="font-size: 13px; color: var(--gray-700);">${date}</td>
            <td>
              <strong style="color: var(--navy);">${escapeHtml(req.name)}</strong>
              <div style="font-size: 12px; color: var(--gray-500); margin-top: 4px;">
                Email: ${escapeHtml(req.email)} <br>
                ${req.phone ? `Phone: ${escapeHtml(req.phone)}` : ''}
              </div>
            </td>
            <td style="max-width: 320px; font-size: 13px; color: var(--gray-700);">${req.message ? escapeHtml(req.message) : '<span style="color:var(--gray-500); font-style:italic;">No details provided</span>'}</td>
            <td>
              <span class="status-badge ${badgeClass}">${badgeText}</span>
            </td>
            <td style="text-align: right;">
              <button class="delete-btn" style="background:#fdf0f0; color:#d64545;" onclick="deleteCallbackInquiry('${req._id}')">Remove Log</button>
            </td>
          </tr>
        `;
      }).join('');

    } catch (err) {
      listEl.innerHTML = `<tr><td colspan="5" style="text-align: center; color: #d64545;">Server request failed.</td></tr>`;
    }
  }

  window.deleteCallbackInquiry = async function (id) {
    if (!confirm('Are you sure you want to permanently delete this callback inquiry log?')) {
      return;
    }
    
    try {
      const res = await fetch(`/api/admin/callbacks/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        loadStats();
        loadCallbacksLog();
      } else {
        alert('Failed to delete inquiry log.');
      }
    } catch (e) {
      alert('Error communicating with server.');
    }
  };

  // HTML Escaper
  function escapeHtml(text) {
    if (!text) return '';
    return text
      .toString()
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

})();
