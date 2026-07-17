(async function () {
  const token = localStorage.getItem('ps_token');
  const userRaw = localStorage.getItem('ps_user');
  
  if (!token || !userRaw) {
    window.location.href = 'login.html';
    return;
  }

  let user = JSON.parse(userRaw);

  // 1. RENDER PATIENT PROFILE METADATA
  const welcomeEl = document.getElementById('patient-welcome');
  const metaEl = document.getElementById('patient-meta');
  
  if (welcomeEl) welcomeEl.textContent = `Hi, ${user.name}`;
  if (metaEl) {
    const joinDate = user.createdAt ? new Date(user.createdAt).toLocaleDateString() : new Date().toLocaleDateString();
    metaEl.textContent = `Email: ${user.email}  |  Account Type: Patient  |  Registered: ${joinDate}`;
  }

  // 2. LOAD PATIENT SCAN HISTORY
  loadScanHistory();

  async function loadScanHistory() {
    const listEl = document.getElementById('scan-history-list');
    const countEl = document.getElementById('history-count');
    if (!listEl) return;

    try {
      const res = await fetch('/api/scans/history', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      
      if (!res.ok) {
        listEl.innerHTML = `<tr><td colspan="4" style="text-align: center; color: #d64545;">${data.message || 'Failed to load history.'}</td></tr>`;
        return;
      }

      if (countEl) countEl.textContent = `${data.scans.length} Scan${data.scans.length === 1 ? '' : 's'}`;

      if (data.scans.length === 0) {
        listEl.innerHTML = `<tr><td colspan="4" style="text-align: center; color: var(--gray-500); padding: 32px 0;">No scans uploaded yet.</td></tr>`;
        return;
      }

      listEl.innerHTML = data.scans.map(scan => {
        const date = new Date(scan.createdAt).toLocaleString(undefined, {
          dateStyle: 'medium', timeStyle: 'short'
        });
        const isFlagged = scan.result.toLowerCase().includes('flagged') || scan.result.toLowerCase().includes('lesion');
        const badgeClass = isFlagged ? 'flagged' : 'clean';
        const badgeText = isFlagged ? 'Lesion Flagged' : 'No findings';
        
        return `
          <tr>
            <td style="font-weight: 500; color: var(--navy-text);">${date}</td>
            <td style="font-family: monospace; font-size: 13px;">${escapeHtml(scan.fileName)}</td>
            <td>
              <span class="status-badge ${badgeClass}">${badgeText}</span>
              <span style="font-size: 12px; color: var(--gray-500); display: block; margin-top: 4px;">${escapeHtml(scan.result)}</span>
            </td>
            <td style="font-weight: 600; color: var(--navy-text);">${scan.confidence}% <span style="font-size: 11px; color: var(--gray-500); font-weight: normal; display: block;">in ${scan.analysisTime}s</span></td>
          </tr>
        `;
      }).join('');

    } catch (err) {
      listEl.innerHTML = `<tr><td colspan="4" style="text-align: center; color: #d64545;">Could not reach server.</td></tr>`;
    }
  }

  // 3. FILE UPLOAD & INTERACTIVE SCANNING MOCK AI
  const uploadZone = document.getElementById('upload-zone');
  const fileInput = document.getElementById('file-input');
  const progressOverlay = document.getElementById('scan-progress-overlay');
  const progressFill = document.getElementById('scan-progress-fill');
  const scanLogs = document.getElementById('scan-logs');

  if (uploadZone && fileInput) {
    // Trigger input on zone click
    uploadZone.addEventListener('click', () => {
      fileInput.click();
    });

    // Drag-over styling
    uploadZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      uploadZone.classList.add('dragover');
    });

    uploadZone.addEventListener('dragleave', () => {
      uploadZone.classList.remove('dragover');
    });

    uploadZone.addEventListener('drop', (e) => {
      e.preventDefault();
      uploadZone.classList.remove('dragover');
      if (e.dataTransfer.files.length > 0) {
        handleScanFile(e.dataTransfer.files[0]);
      }
    });

    fileInput.addEventListener('change', () => {
      if (fileInput.files.length > 0) {
        handleScanFile(fileInput.files[0]);
      }
    });
  }

  function handleScanFile(file) {
    if (progressOverlay) progressOverlay.style.display = 'flex';
    
    let progress = 0;
    const steps = [
      { p: 15, log: 'Loading DICOM imaging slice pixels...' },
      { p: 40, log: 'Normalizing Hounsfield Units (-30 to 100 HU)...' },
      { p: 65, log: 'Reconstructing axial matrices & coordinates...' },
      { p: 85, log: 'Running PancreasNet v4.2 neural classifier...' },
      { p: 100, log: 'Finalizing diagnosis report...' }
    ];

    let stepIdx = 0;

    const interval = setInterval(async () => {
      progress += 2;
      if (progressFill) progressFill.style.width = `${progress}%`;

      if (stepIdx < steps.length && progress >= steps[stepIdx].p) {
        if (scanLogs) scanLogs.textContent = steps[stepIdx].log;
        stepIdx++;
      }

      if (progress >= 100) {
        clearInterval(interval);
        
        // Mock AI Diagnosis Outcome
        const isFlagged = Math.random() < 0.35; // 35% probability of finding a lesion
        const result = isFlagged 
          ? 'Potential pancreatic lesion flagged (Segment 3, body of pancreas)' 
          : 'No malignant pancreatic findings detected';
        const confidence = (92.5 + Math.random() * 6.5).toFixed(1);
        const analysisTime = (80 + Math.random() * 10).toFixed(0);

        try {
          const res = await fetch('/api/scans/upload', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              fileName: file.name,
              result,
              confidence: parseFloat(confidence),
              analysisTime: parseInt(analysisTime)
            })
          });

          if (!res.ok) {
            alert('Server failed to record scan data.');
          }
        } catch (err) {
          console.error(err);
        }

        // Clean up overlay and reload
        setTimeout(() => {
          if (progressOverlay) progressOverlay.style.display = 'none';
          if (progressFill) progressFill.style.width = '0%';
          if (scanLogs) scanLogs.textContent = '';
          if (fileInput) fileInput.value = '';
          loadScanHistory();
        }, 600);
      }
    }, 60); // Total analysis time ~3 seconds (50 ticks * 60ms)
  }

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
