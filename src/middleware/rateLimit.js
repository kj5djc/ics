'use strict';

const rateLimit = require('express-rate-limit');
const config = require('../config');
const logger = require('../logger');

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: config.authRateLimit.windowMs,
  max: config.authRateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next, options) => {
    logger.warn({ ip: req.ip, url: req.url }, 'Rate limit exceeded');
    res.status(429).json({ error: { message: 'Too many requests. Please try again later.' } });
  },
});

module.exports = { globalLimiter, authLimiter };
