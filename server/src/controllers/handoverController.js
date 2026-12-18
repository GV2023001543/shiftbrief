const { validationResult } = require('express-validator');
const Handover = require('../models/Handover');
const Incident = require('../models/Incident');
const User = require('../models/User');

// GET /api/handovers/preview - Live summary of unresolved incidents
async function getHandoverPreview(req, res, next) {
  try {
    const unresolvedMatch = { status: { $ne: 'Resolved' } };

    const [bySeverity, unresolvedIncidents, pendingHandovers] = await Promise.all([
      Incident.aggregate([
        { $match: unresolvedMatch },
        { $group: { _id: '$severity', count: { $sum: 1 } } },
      ]),
      Incident.find(unresolvedMatch)
        .select('title service severity status nextAction updatedAt')
        .sort({ updatedAt: -1 }),
      Handover.countDocuments({ status: 'Pending' }),
    ]);

    const severityCounts = { Low: 0, Medium: 0, High: 0, Critical: 0 };
    bySeverity.forEach((row) => {
      severityCounts[row._id] = row.count;
    });

    return res.status(200).json({
      success: true,
      data: {
        totalUnresolved: unresolvedIncidents.length,
        severityCounts,
        pendingHandovers,
        unresolvedIncidents,
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/handovers - Handover history
async function getHandovers(req, res, next) {
  try {
    const handovers = await Handover.find()
      .populate('outgoingEngineer', 'name email role')
      .populate('incomingEngineer', 'name email role')
      .populate('incidents', 'title service severity status')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: handovers.length,
      data: handovers,
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/handovers - Create a new shift handover
async function createHandover(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array().map((e) => e.msg).join(', '),
      });
    }

    const { shiftLabel, summary, attemptedFixes, pendingTasks, incidents, incomingEngineer } =
      req.body;

    // Referenced records must actually exist, not just look like ObjectIds.
    const incidentIds = Array.isArray(incidents) ? [...new Set(incidents)] : [];
    if (incidentIds.length > 0) {
      const found = await Incident.countDocuments({ _id: { $in: incidentIds } });
      if (found !== incidentIds.length) {
        return res.status(400).json({
          success: false,
          message: 'One or more attached incidents do not exist.',
        });
      }
    }
    if (incomingEngineer && !(await User.exists({ _id: incomingEngineer }))) {
      return res.status(400).json({
        success: false,
        message: 'incomingEngineer user does not exist.',
      });
    }

    const handover = await Handover.create({
      shiftLabel,
      summary,
      attemptedFixes: attemptedFixes || '',
      pendingTasks: pendingTasks || '',
      incidents: incidentIds,
      outgoingEngineer: req.user._id,
      incomingEngineer: incomingEngineer || null,
    });

    const populated = await Handover.findById(handover._id)
      .populate('outgoingEngineer', 'name email role')
      .populate('incomingEngineer', 'name email role')
      .populate('incidents', 'title service severity status');

    return res.status(201).json({
      success: true,
      data: populated,
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/handovers/:id/acknowledge - Incoming engineer acknowledges handover
async function acknowledgeHandover(req, res, next) {
  try {
    const handover = await Handover.findById(req.params.id);
    if (!handover) {
      return res.status(404).json({
        success: false,
        message: 'Handover report not found.',
      });
    }

    if (handover.outgoingEngineer.toString() === req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You cannot acknowledge your own handover.',
      });
    }

    if (handover.status === 'Acknowledged') {
      return res.status(409).json({
        success: false,
        message: 'This handover has already been acknowledged.',
      });
    }

    handover.status = 'Acknowledged';
    handover.incomingEngineer = req.user._id;
    handover.acknowledgedAt = new Date();
    await handover.save();

    const updated = await Handover.findById(handover._id)
      .populate('outgoingEngineer', 'name email role')
      .populate('incomingEngineer', 'name email role')
      .populate('incidents', 'title service severity status');

    return res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getHandoverPreview,
  getHandovers,
  createHandover,
  acknowledgeHandover,
};