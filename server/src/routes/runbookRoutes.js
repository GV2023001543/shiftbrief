const express = require('express');
const { body } = require('express-validator');
const {
  getRunbooks,
  createRunbook,
  updateRunbook,
  deleteRunbook,
} = require('../controllers/runbookController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', getRunbooks);

router.post(
  '/',
  [
    body('title').trim().isLength({ min: 3 }).withMessage('Title must be at least 3 characters'),
    body('summary').trim().notEmpty().withMessage('Summary is required'),
    body('category')
      .optional()
      .isIn(['Database', 'API', 'Infrastructure', 'Security', 'Deployment', 'General'])
      .withMessage('Invalid category'),
    body('service').optional().isString().withMessage('service must be text'),
    body('steps').isArray({ min: 1 }).withMessage('Steps must be a non-empty array'),
    body('steps.*').isString().withMessage('Each step must be text'),
  ],
  createRunbook
);

router.patch(
  '/:id',
  [
    body('title').optional().trim().isLength({ min: 3 }).withMessage('Title must be at least 3 characters'),
    body('category')
      .optional()
      .isIn(['Database', 'API', 'Infrastructure', 'Security', 'Deployment', 'General'])
      .withMessage('Invalid category'),
    body('service').optional().isString().withMessage('service must be text'),
    body('summary').optional().trim().notEmpty().withMessage('Summary cannot be empty'),
    body('steps').optional().isArray({ min: 1 }).withMessage('Steps must be a non-empty array'),
    body('steps.*').optional().isString().withMessage('Each step must be text'),
  ],
  updateRunbook
);
router.delete('/:id', deleteRunbook);

module.exports = router;