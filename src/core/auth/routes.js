'use strict';

const router = require('express').Router();
const controller = require('./controller');
const { authLimiter } = require('../../middleware/rateLimit');

router.post('/register', authLimiter, controller.register);
router.post('/login', authLimiter, controller.login);
router.get('/verify-email', controller.verifyEmail);
router.post('/forgot-password', authLimiter, controller.forgotPassword);
router.post('/reset-password', authLimiter, controller.resetPassword);
router.post('/logout', controller.logout);
router.get('/me', controller.me);

module.exports = router;
