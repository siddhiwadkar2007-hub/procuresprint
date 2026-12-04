const express = require('express');
const router = express.Router();
const startupController = require('../controllers/startupController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

router.use(authenticate);

router.get('/me', authorizeRoles('startup'), startupController.getMyProfile);
router.put('/me', authorizeRoles('startup'), startupController.updateMyProfile);
router.get('/', authorizeRoles('government', 'expert', 'admin'), startupController.listStartups);

module.exports = router;
