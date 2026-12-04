const express = require('express');
const router = express.Router();
const matchingController = require('../controllers/matchingController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

router.use(authenticate);

router.get(
  '/challenge/:challengeId',
  authorizeRoles('government', 'expert', 'admin'),
  matchingController.getMatchedStartupsForChallenge
);
router.get(
  '/startup/recommended',
  authorizeRoles('startup'),
  matchingController.getRecommendedChallengesForStartup
);

module.exports = router;
