const mongoose = require('mongoose');

const runbookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Runbook title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    category: {
      type: String,
      enum: ['Database', 'API', 'Infrastructure', 'Security', 'Deployment', 'General'],
      default: 'General',
    },
    service: {
      type: String,
      trim: true,
      default: 'All Services',
    },
    summary: {
      type: String,
      required: [true, 'Summary is required'],
      trim: true,
    },
    steps: {
      type: [String],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one troubleshooting step is required',
      },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Runbook', runbookSchema);