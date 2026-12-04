const express = require('express');
const router = express.Router();
const publicController = require('../controllers/publicController');

router.get('/stats', publicController.getStats);
router.get('/challenges', publicController.getPublishedChallenges);
router.get('/challenges/:id', publicController.getPublicChallengeById);
router.post('/contact', publicController.submitContactInquiry);

module.exports = router;
