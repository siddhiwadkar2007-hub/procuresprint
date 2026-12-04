const express = require('express');
const router = express.Router();
const pilotController = require('../controllers/pilotController');
const upload = require('../middleware/upload');
const { authenticate, authorizeRoles } = require('../middleware/auth');

router.use(authenticate);

router.post('/', authorizeRoles('government'), pilotController.createPilot);
router.put('/:id', authorizeRoles('government'), pilotController.updatePilotPlan);
router.get('/', authorizeRoles('government', 'startup', 'expert', 'admin'), pilotController.listPilots);

// Expert milestone planning (within Government duration, milestone count, and budget limits)
router.post('/:id/milestone-plan', authorizeRoles('expert'), pilotController.saveMilestonePlan);
// Government review & approval / revision request of Expert's milestone plan
router.patch('/:id/milestone-plan/review', authorizeRoles('government'), pilotController.reviewMilestonePlan);

// Transferred from Admin to Expert: milestone review queue & approval/rejection
router.get('/expert/milestones', authorizeRoles('expert', 'admin'), pilotController.listAdminMilestoneSubmissions);
router.get('/admin/milestones', authorizeRoles('expert', 'admin'), pilotController.listAdminMilestoneSubmissions);
router.patch('/milestones/:milestoneId/expert-review', authorizeRoles('expert'), pilotController.adminReviewMilestone);
router.patch('/milestones/:milestoneId/admin-review', authorizeRoles('expert'), pilotController.adminReviewMilestone);

// Government payment authorization & status update
router.post('/milestones/:milestoneId/payment', authorizeRoles('government'), pilotController.authorizeMilestonePayment);
router.patch('/payments/:paymentId/status', authorizeRoles('government', 'admin'), pilotController.updatePaymentStatus);

// Startup milestone start, progress & evidence submission
router.patch('/milestones/:milestoneId/start', authorizeRoles('startup'), pilotController.startMilestone);
router.patch('/milestones/:milestoneId/progress', authorizeRoles('startup'), pilotController.updateMilestoneProgress);
router.post(
  '/milestones/:milestoneId/evidence',
  authorizeRoles('startup'),
  upload.single('attachment'),
  pilotController.submitEvidence
);

router.get('/:id', authorizeRoles('government', 'startup', 'expert', 'admin'), pilotController.getPilotById);

module.exports = router;
