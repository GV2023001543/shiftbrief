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
  ],
  createIncident
);

router.patch('/:id', updateIncident);

router.post(
  '/:id/troubleshooting',
  [body('note').trim().notEmpty().withMessage('Troubleshooting note is required')],
  addTroubleshootingEntry
);

router.delete('/:id', deleteIncident);

module.exports = router;