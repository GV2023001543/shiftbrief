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
  ],
  createHandover
);

router.patch('/:id/acknowledge', acknowledgeHandover);

module.exports = router;