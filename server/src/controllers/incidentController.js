const { validationResult } = require('express-validator');
const Incident = require('../models/Incident');
const User = require('../models/User');

// Escape user input before using it in a $regex, so a search like "["
// cannot crash the query and ".*" cannot match everything.
function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const STATUSES = ['Open', 'Investigating', 'Monitoring', 'Resolved'];
const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];

// GET /api/incidents?status=Open&severity=Critical&search=db
async function getIncidents(req, res, next) {
  try {
    const { status, severity, search } = req.query;
    const filter = {};

    // Only accept known enum values as filters; ignore anything else.
    if (STATUSES.includes(status)) filter.status = status;
    if (SEVERITIES.includes(severity)) filter.severity = severity;
    if (search) {
      const safeSearch = escapeRegExp(String(search));
      filter.$or = [
        { title: { $regex: safeSearch, $options: 'i' } },
        { service: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    const incidents = await Incident.find(filter)
      .populate('reportedBy', 'name email role')
      .populate('assignedTo', 'name email role')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: incidents.length,
      data: incidents,
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/incidents/:id
async function getIncidentById(req, res, next) {
  try {
    const incident = await Incident.findById(req.params.id)
      .populate('reportedBy', 'name email role')
      .populate('assignedTo', 'name email role')
      .populate('troubleshootingLog.addedBy', 'name email role');

    if (!incident) {
      return res.status(404).json({
        success: false,
        message: 'Incident not found.',
      });
    }

    return res.status(200).json({
      success: true,
      data: incident,
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/incidents
async function createIncident(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array().map((e) => e.msg).join(', '),
      });
    }

    const { title, description, service, severity, nextAction, assignedTo } = req.body;

    if (assignedTo && !(await User.exists({ _id: assignedTo }))) {
      return res.status(400).json({
        success: false,
        message: 'assignedTo user does not exist.',
      });
    }

    const incident = await Incident.create({
      title,
      description,
      service,
      severity: severity || 'Medium',
      nextAction: nextAction || '',
      reportedBy: req.user._id,
      assignedTo: assignedTo || null,
    });

    const populated = await Incident.findById(incident._id)
      .populate('reportedBy', 'name email role')
      .populate('assignedTo', 'name email role');

    return res.status(201).json({
      success: true,
      data: populated,
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/incidents/:id
async function updateIncident(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array().map((e) => e.msg).join(', '),
      });
    }

    if (req.body.assignedTo && !(await User.exists({ _id: req.body.assignedTo }))) {
      return res.status(400).json({
        success: false,
        message: 'assignedTo user does not exist.',
      });
    }

    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      return res.status(404).json({
        success: false,
        message: 'Incident not found.',
      });
    }

    const allowedFields = [
      'title',
      'description',
      'service',
      'severity',
      'status',
      'nextAction',
      'assignedTo',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        incident[field] = req.body[field];
      }
    });

    await incident.save();

    const updated = await Incident.findById(incident._id)
      .populate('reportedBy', 'name email role')
      .populate('assignedTo', 'name email role');

    return res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/incidents/:id/troubleshooting
async function addTroubleshootingEntry(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array().map((e) => e.msg).join(', '),
      });
    }

    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      return res.status(404).json({
        success: false,
        message: 'Incident not found.',
      });
    }

    incident.troubleshootingLog.push({
      note: req.body.note,
      actionTaken: req.body.actionTaken || '',
      addedBy: req.user._id,
    });

    await incident.save();

    const updated = await Incident.findById(incident._id)
      .populate('troubleshootingLog.addedBy', 'name email role');

    return res.status(201).json({
      success: true,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/incidents/:id
async function deleteIncident(req, res, next) {
  try {
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      return res.status(404).json({
        success: false,
        message: 'Incident not found.',
      });
    }

    // Only reporter or admin can delete
    if (
      incident.reportedBy.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({
        success: false,
        message: 'Only the reporter or an admin can delete this incident.',
      });
    }

    await incident.deleteOne();
    return res.status(200).json({
      success: true,
      message: 'Incident deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  addTroubleshootingEntry,
  deleteIncident,
};