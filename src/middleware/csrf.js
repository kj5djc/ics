'use strict';

const { doubleCsrf } = require('csrf-csrf');
const config = require('../config');

const { generateToken, doubleCsrfProtection } = doubleCsrf({
  getSecret: () => config.sessionSecret,
  cookieName: 'x-csrf-token',
  getTokenFromRequest: req => req.headers['x-csrf-token'],
  cookieOptions: {
    httpOnly: false,
    sameSite: 'strict',
    path: '/',
    secure: config.nodeEnv === 'production',
  },
});

function csrfToken(req, res) {
  return generateToken(req, res, false, false);
}

module.exports = { doubleCsrfProtection, csrfToken };
