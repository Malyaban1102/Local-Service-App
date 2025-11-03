const express = require('express');
const AdminController = require('../controllers/adminController');
const { authenticate, authorize } = require('../middlewares/auth');
const { USER_ROLES } = require('../config/constants');

const router = express.Router();

router.use(authenticate);
router.use(authorize(USER_ROLES.ADMIN));

router.get('/dashboard/stats', AdminController.getDashboardStats);
router.get('/users', AdminController.getAllUsers);

router.get('/providers/pending', AdminController.getPendingProviders);
router.patch('/providers/:id/approve', AdminController.approveProvider);
router.patch('/providers/:id/reject', AdminController.rejectProvider);
router.patch('/providers/:id/suspend', AdminController.suspendProvider);

module.exports = router;