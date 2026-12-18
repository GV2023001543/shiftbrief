const mongoose = require('mongoose');

const handoverSchema = new mongoose.Schema(
  {
    shiftLabel: {
      type: String,
      enum: ['Morning', 'Evening', 'Night'],
      required: [true, 'Shift label is required'],
    },
    summary: {
      type: String,
      required: [true, 'Handover summary is required'],
      trim: true,
    },
    attemptedFixes: {
      type: String,
      trim: true,
      default: '',
    },
    pendingTasks: {
      type: String,
      trim: true,
      default: '',
    },
    incidents: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Incident',
      },
    ],
    outgoingEngineer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    incomingEngineer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    status: {
      type: String,
      enum: ['Pending', 'Acknowledged'],
      default: 'Pending',
    },
    acknowledgedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Handover', handoverSchema);