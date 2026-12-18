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
    body('steps').isArray({ min: 1 }).withMessage('Steps must be a non-empty array'),
  ],
  createRunbook
);

router.patch('/:id', updateRunbook);
router.delete('/:id', deleteRunbook);

module.exports = router;