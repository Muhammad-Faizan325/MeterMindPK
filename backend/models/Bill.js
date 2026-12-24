const mongoose = require('mongoose');

const billSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  locationName: {
    type: String,
    required: true,
    trim: true,
  },
  locationType: {
    type: String,
    enum: ['Campus', 'Home', 'Hospital'],
    default: 'Home',
  },
  billingMonth: {
    type: String,
    required: true,
    trim: true,
  },
  units: {
    type: Number,
    required: true,
    min: 0,
  },
  costPKR: {
    type: Number,
    required: true,
    min: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.models.Bill || mongoose.model('Bill', billSchema);
