const express = require('express');
const router = express.Router();
const evaluationController = require('../controllers/evaluationController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

router.use(authenticate);

router.get('/assigned', authorizeRoles('expert'), evaluationController.listAssignedProposals);
router.post('/:proposalId', authorizeRoles('expert'), evaluationController.submitEvaluation);

module.exports = router;
