const express = require('express');
const router = express.Router();
const proposalController = require('../controllers/proposalController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

router.use(authenticate);

router.post('/', authorizeRoles('startup'), proposalController.submitProposal);
router.get('/my', authorizeRoles('startup'), proposalController.listMyProposals);
router.get('/experts', authorizeRoles('government', 'admin'), proposalController.listActiveExperts);
router.get(
  '/challenge/:challengeId',
  authorizeRoles('government', 'expert', 'admin'),
  proposalController.listProposalsForChallenge
);
router.patch('/:id/assign-expert', authorizeRoles('government', 'admin'), proposalController.assignExpert);
router.patch('/:id/selection', authorizeRoles('government', 'admin'), proposalController.decideSelection);

module.exports = router;
