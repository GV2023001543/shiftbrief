const Incident = require('../models/Incident');
const Handover = require('../models/Handover');
const Runbook = require('../models/Runbook');

// GET /api/dashboard - Aggregated metrics for the dashboard
async function getDashboardStats(req, res, next) {
  try {
    const [
      statusAgg,
      severityAgg,
      pendingHandovers,
      totalRunbooks,
      recentIncidents,
    ] = await Promise.all([
      Incident.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Incident.aggregate([
        { $group: { _id: '$severity', count: { $sum: 1 } } },
      ]),
      Handover.countDocuments({ status: 'Pending' }),
      Runbook.countDocuments(),
      Incident.find()
        .select('title service severity status updatedAt')
        .sort({ updatedAt: -1 })
        .limit(5),
    ]);

    const byStatus = { Open: 0, Investigating: 0, Monitoring: 0, Resolved: 0 };
    let totalIncidents = 0;
    statusAgg.forEach((row) => {
      byStatus[row._id] = row.count;
      totalIncidents += row.count;
    });

    const bySeverity = { Low: 0, Medium: 0, High: 0, Critical: 0 };
    severityAgg.forEach((row) => {
      bySeverity[row._id] = row.count;
    });

    return res.status(200).json({
      success: true,
      data: {
        totalIncidents,
        openIncidents: byStatus.Open,
        criticalIncidents: bySeverity.Critical,
        resolvedIncidents: byStatus.Resolved,
        pendingHandovers,
        totalRunbooks,
        byStatus,
        bySeverity,
        recentIncidents,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getDashboardStats };