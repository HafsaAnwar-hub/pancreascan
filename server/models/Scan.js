const mongoose = require('mongoose');

const scanSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  fileName: { type: String, required: true },
  status: { type: String, enum: ['completed', 'failed'], default: 'completed' },
  result: { type: String, required: true },
  confidence: { type: Number, required: true },
  analysisTime: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Scan', scanSchema);
