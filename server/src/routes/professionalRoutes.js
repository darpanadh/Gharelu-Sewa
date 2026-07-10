const express = require('express');
const router = express.Router();
const professionalController = require('../controllers/professionalController');
const authenticateToken = require('../middlewares/auth');
const roleGuard = require('../middlewares/roleGuard');
const upload = require('../config/multer');

// Public search/browse
router.get('/', professionalController.getProfessionals);
router.get('/:id', professionalController.getProfessionalById);

// Onboarding: accepts array of files in field 'documents'
router.post(
  '/onboard',
  authenticateToken,
  roleGuard(['PROFESSIONAL']),
  upload.array('documents', 5),
  professionalController.onboard
);

module.exports = router;
