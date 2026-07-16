const express = require('express');
const Scan = require('../models/Scan');
const User = require('../models/User');
const requireAuth = require('../middleware/auth');

const router = express.Router();

// Upload scan result (for patients)
router.post('/upload', requireAuth, async (req, res) => {
  try {
    const { fileName, result, confidence, analysisTime } = req.body;
    if (!fileName || !result) {
      return res.status(400).json({ message: 'fileName and result are required' });
    }
    const scan = await Scan.create({
      userId: req.userId,
      fileName,
      result,
      confidence: confidence || 95,
      analysisTime: analysisTime || 85,
      status: 'completed'
    });
    res.status(201).json({ message: 'Scan uploaded and analyzed successfully', scan });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get self scan history (for patients)
router.get('/history', requireAuth, async (req, res) => {
  try {
    const scans = await Scan.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json({ scans });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get scan history of a specific patient (for doctors/admins)
router.get('/patient/:patientId', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user || (user.role !== 'doctor' && user.role !== 'admin')) {
      return res.status(403).json({ message: 'Access denied.' });
    }
    const scans = await Scan.find({ userId: req.params.patientId }).sort({ createdAt: -1 });
    res.json({ scans });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
