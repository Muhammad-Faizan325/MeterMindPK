const mongoose = require('mongoose');

const solarLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  systemKw: {
    type: Number,
    required: true,
    min: 0.1,
  },
  generatedToday: {
    type: Number,
    required: true,
    min: 0,
  },
  usedToday: {
    type: Number,
    default: 0,
    min: 0,
  },
  date: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.models.SolarLog || mongoose.model('SolarLog', solarLogSchema);
