const mongoose = require('mongoose');

const troubleshootingEntrySchema = new mongoose.Schema(
  {
    note: {
      type: String,
      required: [true, 'Troubleshooting note is required'],
      trim: true,
    },
    actionTaken: {
      type: String,
      trim: true,
      default: '',
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      minlength: [4, 'Title must be at least 4 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    service: {
      type: String,
      required: [true, 'Affected service is required'],
      trim: true,
    },
    severity: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
    },
    status: {
      type: String,
      enum: ['Open', 'Investigating', 'Monitoring', 'Resolved'],
      default: 'Open',
    },
    nextAction: {
      type: String,
      trim: true,
      default: '',
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    troubleshootingLog: {
      type: [troubleshootingEntrySchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Incident', incidentSchema);