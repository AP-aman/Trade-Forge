const express = require('express');
const adminController = require('../controllers/admin.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/rbac.middleware');
const { validate } = require('../middlewares/validate.middleware');
const {
  listUsersQuerySchema,
  userIdParamSchema,
} = require('../validations/admin.validation');

const router = express.Router();

// Every admin route enforces Authentication (401) followed by live RBAC Authorization (403)
router.use(requireAuth, requireRole('admin'));

router.get(
  '/users',
  validate(listUsersQuerySchema, 'query'),
  adminController.getUsers
);

router.get('/stats', adminController.getStats);

router.post(
  '/users/:id/reset-wallet',
  validate(userIdParamSchema, 'params'),
  adminController.resetWallet
);

module.exports = router;
