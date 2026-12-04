const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

router.use(authenticate);

// User Management
router.get('/overview', authorizeRoles('admin'), adminController.getAdminOverview);
router.get('/users', authorizeRoles('admin'), adminController.listUsers);
router.get('/users/:id', authorizeRoles('admin'), adminController.getUserProfileById);
router.patch('/users/:id/status', authorizeRoles('admin'), adminController.updateUserStatus);
router.patch('/users/:id/role', authorizeRoles('admin'), adminController.updateUserRole);
router.post('/experts', authorizeRoles('admin'), adminController.createExpertAccount);

// Platform & Pilot Monitoring
router.get('/monitoring', authorizeRoles('admin'), adminController.getMonitoringOverview);
router.get('/proposals', authorizeRoles('admin'), adminController.listAllProposalsAdmin);
router.get('/inquiries', authorizeRoles('admin'), adminController.listContactInquiries);

// System Management
router.get('/categories', authorizeRoles('admin', 'government', 'startup', 'expert'), adminController.listCategories);
router.post('/categories', authorizeRoles('admin'), adminController.createCategory);
router.put('/categories/:id', authorizeRoles('admin'), adminController.updateCategory);
router.get('/system-notifications', authorizeRoles('admin'), adminController.listSystemNotifications);
router.get('/audit-logs', authorizeRoles('admin', 'government', 'expert'), adminController.listAuditLogs);

module.exports = router;
