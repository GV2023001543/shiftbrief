const express = require('express');
const { body } = require('express-validator');
const {
  getIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  addTroubleshootingEntry,
  deleteIncident,
} = require('../controllers/incidentController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Every incident route requires a valid JWT token
router.use(protect);

router.get('/', getIncidents);
router.get('/:id', getIncidentById);

router.post(
  '/',
  [
    body('title').trim().isLength({ min: 4 }).withMessage('Title must be at least 4 characters'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('service').trim().notEmpty().withMessage('Affected service is required'),
    body('severity')
      .optional()
      .isIn(['Low', 'Medium', 'High', 'Critical'])
      .withMessage('Invalid severity level'),
    body('nextAction').optional().isString().withMessage('nextAction must be text'),
    body('assignedTo')
      .optional({ values: 'null' })
      .isMongoId()
      .withMessage('assignedTo must be a valid user id'),
  ],
  createIncident
);

router.patch(
  '/:id',
  [
    body('title').optional().trim().isLength({ min: 4 }).withMessage('Title must be at least 4 characters'),
    body('description').optional().trim().notEmpty().withMessage('Description cannot be empty'),
    body('service').optional().trim().notEmpty().withMessage('Affected service cannot be empty'),
    body('severity')
      .optional()
      .isIn(['Low', 'Medium', 'High', 'Critical'])
      .withMessage('Invalid severity level'),
    body('status')
      .optional()
      .isIn(['Open', 'Investigating', 'Monitoring', 'Resolved'])
      .withMessage('Invalid status'),
    body('nextAction').optional().isString().withMessage('nextAction must be text'),
    body('assignedTo')
      .optional({ values: 'null' })
      .isMongoId()
      .withMessage('assignedTo must be a valid user id'),
  ],
  updateIncident
);

router.post(
  '/:id/troubleshooting',
  [
    body('note').trim().notEmpty().withMessage('Troubleshooting note is required'),
    body('actionTaken').optional().isString().withMessage('actionTaken must be text'),
  ],
  addTroubleshootingEntry
);

router.delete('/:id', deleteIncident);

module.exports = router;