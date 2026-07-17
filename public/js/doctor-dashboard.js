// Global references for tab swapping
window.switchTab = function (tabId) {
  const tabs = document.querySelectorAll('.tab-btn');
  const views = document.querySelectorAll('.tab-view');
  
  tabs.forEach(t => t.classList.remove('active'));
  views.forEach(v => v.style.display = 'none');

  if (tabId === 'callbacks') {
    document.getElementById('tab-callbacks-btn').classList.add('active');
    document.getElementById('view-callbacks').style.display = 'block';
  } else if (tabId === 'patients') {
    document.getElementById('tab-patients-btn').classList.add('active');
    document.getElementById('view-patients').style.display = 'block';
  }
};

(async function () {
  const token = localStorage.getItem('ps_token');
  const userRaw = localStorage.getItem('ps_user');
  
  if (!token || !userRaw) {
    window.location.href = 'login.html';
    return;
  }

  let doctor = JSON.parse(userRaw);
  const welcomeEl = document.getElementById('doctor-welcome');
  if (welcomeEl) welcomeEl.textContent = `Welcome, ${doctor.name}`;

  // 1. INITIALIZE DATA LOAD
  loadCallbacks();
  loadPatientsDirectory();

  // 2. CALLBACKS MANAGEMENT
  async function loadCallbacks() {
    const listEl = document.getElementById('callbacks-list-container');
    if (!listEl) return;

    try {
      const res = await fetch('/api/doctors/callbacks', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      
      if (!res.ok) {
        listEl.innerHTML = `<p style="color: #d64545;">${data.message || 'Failed to load inquiries.'}</p>`;
        return;
      }

      if (data.requests.length === 0) {
        listEl.innerHTML = '<p style="color: var(--gray-500); font-size: 14.5px; padding: 24px 0;">No callback requests found in database.</p>';
        return;
      }

      listEl.innerHTML = data.requests.map(req => {
        const date = new Date(req.createdAt).toLocaleString(undefined, {
          dateStyle: 'medium', timeStyle: 'short'
        });
        const isPending = req.status === 'pending';
        const pillClass = isPending ? 'pending' : 'resolved';
        const pillText = isPending ? 'Pending Review' : 'Resolved';
        
        return `
          <div class="inquiry-card">
            <div class="inquiry-header">
              <div>
                <h4 style="margin: 0 0 4px; font-size: 17px; color: var(--navy-text);">${escapeHtml(req.name)}</h4>
                <span style="font-size: 12.5px; color: var(--gray-500);">${date}</span>
              </div>
              <span class="status-pill ${pillClass}">${pillText}</span>
            </div>
            
            <div class="inquiry-body">
              <strong>Email:</strong> <a href="mailto:${escapeHtml(req.email)}" style="color: var(--teal-dark);">${escapeHtml(req.email)}</a>
              ${req.phone ? ` | <strong>Phone:</strong> <a href="tel:${escapeHtml(req.phone.replace(/[^+\d]/g, ''))}" style="color: var(--teal-dark);">${escapeHtml(req.phone)}</a>` : ''}
              ${req.message ? `<p style="margin-top: 10px; padding: 12px; background: var(--surface-light); border-radius: var(--radius-sm); border-left: 4px solid var(--teal); font-size: 13.5px;">${escapeHtml(req.message)}</p>` : ''}
            </div>
            
            <div class="inquiry-actions">
              <button class="btn btn-dark" style="font-size: 12.5px; padding: 8px 14px;" onclick="toggleCallbackStatus('${req._id}', '${req.status}')">
                Mark as ${isPending ? 'Resolved' : 'Pending'}
              </button>
            </div>
          </div>
        `;
      }).join('');

    } catch (err) {
      listEl.innerHTML = '<p style="color: #d64545;">Could not reach the server.</p>';
    }
  }

  // Exposed callback status toggle
  window.toggleCallbackStatus = async function (id, currentStatus) {
    const nextStatus = currentStatus === 'pending' ? 'resolved' : 'pending';
    try {
      const res = await fetch(`/api/doctors/callbacks/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.ok) {
        loadCallbacks();
      } else {
        alert('Failed to update callback status.');
      }
    } catch (err) {
      alert('Error updating status.');
    }
  };

  // 3. PATIENTS EXPLORER & HISTORY REVIEW
  async function loadPatientsDirectory() {
    const sidebarEl = document.getElementById('patients-list-sidebar-container');
    if (!sidebarEl) return;

    try {
      const res = await fetch('/api/doctors/patients', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      
      if (!res.ok) {
        sidebarEl.innerHTML = `<p style="color: #d64545; font-size: 14px;">${data.message || 'Error loading directory.'}</p>`;
        return;
      }

      if (data.patients.length === 0) {
        sidebarEl.innerHTML = '<p style="color: var(--gray-500); font-size: 14px;">No patients registered yet.</p>';
        return;
      }

      sidebarEl.innerHTML = data.patients.map(p => {
        return `
          <button class="patient-item-btn" data-patient-id="${p._id}" onclick="viewPatientDetail('${p._id}', '${escapeHtml(p.name)}', '${escapeHtml(p.email)}', '${escapeHtml(p.dob || 'Not provided')}')">
            <h4>${escapeHtml(p.name)}</h4>
            <p>${escapeHtml(p.email)}</p>
          </button>
        `;
      }).join('');

    } catch (err) {
      sidebarEl.innerHTML = '<p style="color: #d64545; font-size: 14px;">Server error.</p>';
    }
  }

  window.viewPatientDetail = async function (id, name, email, dob) {
    // Style active item in sidebar
    const btns = document.querySelectorAll('.patient-item-btn');
    btns.forEach(btn => {
      if (btn.getAttribute('data-patient-id') === id) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    const panelEl = document.getElementById('patient-detail-panel');
    if (!panelEl) return;

    panelEl.innerHTML = `<p style="color: var(--gray-500);">Loading scan records for ${name}...</p>`;

    try {
      const res = await fetch(`/api/scans/patient/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();

      if (!res.ok) {
        panelEl.innerHTML = `<p style="color: #d64545;">Error loading files: ${data.message}</p>`;
        return;
      }

      const scanListHtml = data.scans.length === 0
        ? '<p style="color: var(--gray-500); font-size: 14.5px;">No scans uploaded by this patient yet.</p>'
        : `
          <table class="scan-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>File Name</th>
                <th>Diagnostic Result</th>
                <th>Confidence</th>
              </tr>
            </thead>
            <tbody>
              ${data.scans.map(scan => {
                const date = new Date(scan.createdAt).toLocaleString(undefined, {
                  dateStyle: 'medium', timeStyle: 'short'
                });
                const isFlagged = scan.result.toLowerCase().includes('flagged') || scan.result.toLowerCase().includes('lesion');
                const badgeClass = isFlagged ? 'flagged' : 'clean';
                const badgeText = isFlagged ? 'Lesion Flagged' : 'No findings';
                return `
                  <tr>
                    <td style="font-weight: 500;">${date}</td>
                    <td style="font-family: monospace; font-size: 12.5px;">${escapeHtml(scan.fileName)}</td>
                    <td>
                      <span class="status-badge ${badgeClass}">${badgeText}</span>
                      <span style="font-size: 12px; color: var(--gray-500); display: block; margin-top: 4px;">${escapeHtml(scan.result)}</span>
                    </td>
                    <td style="font-weight: 700; color: var(--navy-text);">${scan.confidence}% <span style="font-size: 11px; color: var(--gray-500); font-weight: normal; display: block;">in ${scan.analysisTime}s</span></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        `;

      panelEl.innerHTML = `
        <h3 style="font-size: 22px; color: var(--navy-text); margin-bottom: 6px;">Patient File: ${name}</h3>
        <p style="color: var(--gray-500); font-size: 14px; margin-bottom: 24px;">Demographics and imaging database records.</p>
        
        <div class="patient-meta-grid">
          <div>
            <strong style="display: block; font-size: 12px; text-transform: uppercase; color: var(--gray-500);">Full Name</strong>
            <span style="font-size: 15px; font-weight: 600; color: var(--navy-text);">${name}</span>
          </div>
          <div>
            <strong style="display: block; font-size: 12px; text-transform: uppercase; color: var(--gray-500);">Email Address</strong>
            <span style="font-size: 15px; font-weight: 600; color: var(--navy-text);">${email}</span>
          </div>
          <div>
            <strong style="display: block; font-size: 12px; text-transform: uppercase; color: var(--gray-500);">Date of Birth</strong>
            <span style="font-size: 15px; font-weight: 600; color: var(--navy-text);">${dob}</span>
          </div>
        </div>

        <h4 style="font-size: 16px; font-weight: 700; color: var(--navy-text); border-bottom: 1.5px solid var(--border); padding-bottom: 8px; margin-bottom: 16px;">CT Diagnostics Scan History</h4>
        <div style="overflow-x: auto;">
          ${scanListHtml}
        </div>
      `;

    } catch (err) {
      panelEl.innerHTML = '<p style="color: #d64545;">Server request failed.</p>';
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
