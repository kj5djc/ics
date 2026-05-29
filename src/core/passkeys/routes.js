'use strict';

const router = require('express').Router();
const controller = require('./controller');
const { requireAuth } = require('../../middleware/auth');

router.post('/register/options', requireAuth, controller.registerOptions);
router.post('/register/verify', requireAuth, controller.registerVerify);
router.post('/login/options', controller.loginOptions);
router.post('/login/verify', controller.loginVerify);
router.get('/', requireAuth, controller.list);
router.delete('/:id', requireAuth, controller.remove);

module.exports = router;
