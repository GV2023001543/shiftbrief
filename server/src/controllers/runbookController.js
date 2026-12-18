const { validationResult } = require('express-validator');
const Runbook = require('../models/Runbook');

// GET /api/runbooks?category=Database&search=redis
async function getRunbooks(req, res, next) {
  try {
    const { category, search } = req.query;
    const filter = {};

    if (category) filter.category = category;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { summary: { $regex: search, $options: 'i' } },
        { service: { $regex: search, $options: 'i' } },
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

    const cleanSteps = Array.isArray(steps)
      ? steps.map((s) => String(s).trim()).filter(Boolean)
      : [];

    if (cleanSteps.length === 0) {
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
      steps: cleanSteps,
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
    const runbook = await Runbook.findById(req.params.id);
    if (!runbook) {
      return res.status(404).json({
        success: false,
        message: 'Runbook not found.',
      });
    }

    const allowedFields = ['title', 'category', 'service', 'summary', 'steps'];
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        if (field === 'steps' && Array.isArray(req.body.steps)) {
          runbook.steps = req.body.steps.map((s) => String(s).trim()).filter(Boolean);
        } else {
          runbook[field] = req.body[field];
        }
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
