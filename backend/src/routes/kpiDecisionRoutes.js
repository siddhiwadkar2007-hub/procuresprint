const express = require('express');
const router = express.Router();
const kpiDecisionController = require('../controllers/kpiDecisionController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

router.use(authenticate);

router.post('/pilot/:pilotId/kpis', authorizeRoles('government'), kpiDecisionController.addPilotKpi);
router.patch('/kpis/:kpiId/submit', authorizeRoles('startup'), kpiDecisionController.submitKpiResult);
router.patch('/kpis/:kpiId/validate', authorizeRoles('expert', 'government', 'admin'), kpiDecisionController.validateKpiResult);
router.post('/pilot/:pilotId/decision', authorizeRoles('government'), kpiDecisionController.recordScaleUpDecision);

module.exports = router;
