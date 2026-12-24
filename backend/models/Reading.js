const mongoose = require('mongoose');

const readingSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  readingKwh: {
    type: Number,
    required: true,
    min: 0,
  },
  prevReading: {
    type: Number,
    default: 0,
    min: 0,
  },
  billingDay: {
    type: Number,
    default: 1,
    min: 1,
    max: 31,
  },
  source: {
    type: String,
    enum: ['manual', 'ai-scan', 'bill-scan'],
    default: 'manual',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.models.Reading || mongoose.model('Reading', readingSchema);
