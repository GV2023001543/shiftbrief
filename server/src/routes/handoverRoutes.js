const express = require('express');
const { body } = require('express-validator');
const {
  getHandoverPreview,
  getHandovers,
  createHandover,
  acknowledgeHandover,
} = require('../controllers/handoverController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

// Keep /preview above any /:id route
router.get('/preview', getHandoverPreview);
router.get('/', getHandovers);

router.post(
  '/',
  [
    body('shiftLabel')
      .isIn(['Morning', 'Evening', 'Night'])
      .withMessage('shiftLabel must be Morning, Evening, or Night'),
    body('summary').trim().notEmpty().withMessage('Handover summary is required'),
    body('attemptedFixes').optional().isString().withMessage('attemptedFixes must be text'),
    body('pendingTasks').optional().isString().withMessage('pendingTasks must be text'),
    body('incidents').optional().isArray().withMessage('incidents must be an array of ids'),
    body('incidents.*').isMongoId().withMessage('Each incident id must be valid'),
    body('incomingEngineer')
      .optional({ values: 'null' })
      .isMongoId()
      .withMessage('incomingEngineer must be a valid user id'),
  ],
  createHandover
);

router.patch('/:id/acknowledge', acknowledgeHandover);

module.exports = router;