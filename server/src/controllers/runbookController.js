const { validationResult } = require('express-validator');
const Runbook = require('../models/Runbook');

// Escape user input before using it in a $regex, so a search like "["
// cannot crash the query and ".*" cannot match everything.
function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const CATEGORIES = ['Database', 'API', 'Infrastructure', 'Security', 'Deployment', 'General'];

// Keep only real, non-empty text steps (drops nulls, numbers, blanks).
function cleanSteps(steps) {
  if (!Array.isArray(steps)) return [];
  return steps
    .filter((s) => typeof s === 'string')
    .map((s) => s.trim())
    .filter(Boolean);
}

// Only the creator or an admin may change a runbook (same rule as incident delete).
function canModify(runbook, user) {
  return runbook.createdBy.toString() === user._id.toString() || user.role === 'admin';
}

// GET /api/runbooks?category=Database&search=redis
async function getRunbooks(req, res, next) {
  try {
    const { category, search } = req.query;
    const filter = {};

    if (CATEGORIES.includes(category)) filter.category = category;
    if (search) {
      const safeSearch = escapeRegExp(String(search));
      filter.$or = [
        { title: { $regex: safeSearch, $options: 'i' } },
        { summary: { $regex: safeSearch, $options: 'i' } },
        { service: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    const runbooks = await Runbook.find(filter)
      .populate('createdBy', 'name email role')
      .sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      count: runbooks.length,
      data: runbooks,
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/runbooks
async function createRunbook(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array().map((e) => e.msg).join(', '),
      });
    }

    const { title, category, service, summary, steps } = req.body;

    const cleanedSteps = cleanSteps(steps);

    if (cleanedSteps.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one non-empty troubleshooting step is required.',
      });
    }

    const runbook = await Runbook.create({
      title,
      category: category || 'General',
      service: service || 'All Services',
      summary,
      steps: cleanedSteps,
      createdBy: req.user._id,
    });

    const populated = await Runbook.findById(runbook._id).populate(
      'createdBy',
      'name email role'
    );

    return res.status(201).json({
      success: true,
      data: populated,
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/runbooks/:id
async function updateRunbook(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array().map((e) => e.msg).join(', '),
      });
    }

    const runbook = await Runbook.findById(req.params.id);
    if (!runbook) {
      return res.status(404).json({
        success: false,
        message: 'Runbook not found.',
      });
    }

    if (!canModify(runbook, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Only the creator or an admin can edit this runbook.',
      });
    }

    if (req.body.steps !== undefined && cleanSteps(req.body.steps).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one non-empty troubleshooting step is required.',
      });
    }

    const allowedFields = ['title', 'category', 'service', 'summary', 'steps'];
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        runbook[field] = field === 'steps' ? cleanSteps(req.body.steps) : req.body[field];
      }
    });

    await runbook.save();

    const updated = await Runbook.findById(runbook._id).populate(
      'createdBy',
      'name email role'
    );

    return res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/runbooks/:id
async function deleteRunbook(req, res, next) {
  try {
    const runbook = await Runbook.findById(req.params.id);
    if (!runbook) {
      return res.status(404).json({
        success: false,
        message: 'Runbook not found.',
      });
    }

    if (!canModify(runbook, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Only the creator or an admin can delete this runbook.',
      });
    }

    await runbook.deleteOne();
    return res.status(200).json({
      success: true,
      message: 'Runbook deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getRunbooks,
  createRunbook,
  updateRunbook,
  deleteRunbook,
};
