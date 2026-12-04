const express = require('express');
const router = express.Router();
const challengeController = require('../controllers/challengeController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

router.use(authenticate);

router.get('/my', authorizeRoles('government'), challengeController.listMyChallenges);
router.get('/', authorizeRoles('government', 'startup', 'expert', 'admin'), challengeController.listChallenges);
router.get('/:id', authorizeRoles('government', 'startup', 'expert', 'admin'), challengeController.getChallengeById);
router.post('/', authorizeRoles('government'), challengeController.createChallenge);
router.put('/:id', authorizeRoles('government', 'admin'), challengeController.updateChallenge);
router.patch('/:id/status', authorizeRoles('government', 'admin'), challengeController.updateChallengeStatus);
router.patch('/:id/admin-decision', authorizeRoles('admin'), challengeController.adminDecisionChallenge);
router.patch('/:id/assign-expert', authorizeRoles('admin'), challengeController.assignExpertToChallenge);
router.delete('/:id', authorizeRoles('government', 'admin'), challengeController.deleteChallenge);

module.exports = router;
