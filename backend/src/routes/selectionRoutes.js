const express = require('express');
const router = express.Router();
const selectionController = require('../controllers/selectionController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

router.use(authenticate);

// Transferred from Admin to Expert
router.post('/approve', authorizeRoles('expert'), selectionController.approveStartupForChallenge);
router.get('/expert', authorizeRoles('expert', 'admin'), selectionController.listAdminSelections);
router.get('/admin', authorizeRoles('expert', 'admin'), selectionController.listAdminSelections);
router.get('/government', authorizeRoles('government'), selectionController.listGovernmentSelections);
router.get('/startup', authorizeRoles('startup'), selectionController.listStartupInvitations);
router.patch('/:id/respond', authorizeRoles('startup'), selectionController.respondToInvitation);

module.exports = router;
