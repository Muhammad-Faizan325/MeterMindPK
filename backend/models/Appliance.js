const mongoose = require('mongoose');

const applianceSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  watts: {
    type: Number,
    required: true,
    min: 1,
  },
  hoursPerDay: {
    type: Number,
    required: true,
    min: 0,
    max: 24,
  },
  quantity: {
    type: Number,
    default: 1,
    min: 1,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.models.Appliance || mongoose.model('Appliance', applianceSchema);
