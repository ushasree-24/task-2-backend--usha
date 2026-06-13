const express = require('express');
const authController = require('../controllers/auth.controller');
const { validateBody } = require('../middleware/validation.middleware');

const router = express.Router();

// Register new Tenant & Tenant Admin
router.post(
  '/register',
  validateBody([
    'companyName',
    'companyAddress',
    'companyPhone',
    'userName',
    'email',
    'password',
  ]),
  authController.registerTenant
);

// Login User
router.post(
  '/login',
  validateBody(['email', 'password']),
  authController.login
);

module.exports = router;
