'use strict';

require('dotenv').config();

const express = require('express');
const path = require('path');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const pinoHttp = require('pino-http');
const pgSession = require('connect-pg-simple')(session);

const logger = require('./logger');
const config = require('./config');
const { pool } = require('./db');
const { helmetMiddleware, compression } = require('./middleware/security');
const { doubleCsrfProtection, csrfToken } = require('./middleware/csrf');
const { globalLimiter } = require('./middleware/rateLimit');
const { attachUser } = require('./middleware/auth');
const errorHandler = require('./middleware/errorHandler');
const { mountForms } = require('./forms/registry');
const { requireAuth } = require('./middleware/auth');

function buildApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(helmetMiddleware);
  app.use(compression);
  app.use(globalLimiter);
  app.use(cookieParser());
  app.use(express.json());
  app.use(express.urlencoded({ extended: false }));

  app.use((req, res, next) => {
    if (req.body && typeof req.body === 'object') {
      for (const key of Object.keys(req.body)) {
        if (typeof req.body[key] === 'string') req.body[key] = req.body[key].trim();
      }
    }
    next();
  });

  app.use(session({
    store: new pgSession({ pool, createTableIfMissing: true }),
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: config.nodeEnv === 'production',
      httpOnly: true,
      sameSite: 'strict',
      maxAge: config.sessionMaxAge,
    },
  }));

  app.use(attachUser);

  // Ensure the CSRF cookie is set on safe requests so the SPA can read it
  // before making any state-mutating calls.
  app.use((req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD') csrfToken(req, res);
    next();
  });

  app.use(doubleCsrfProtection);

  app.use(pinoHttp({ logger }));

  // Static assets (built Preact SPA)
  app.use(express.static(path.join(__dirname, '..', 'public'), {
    setHeaders(res, filePath) {
      if (/\.[a-f0-9]{8}\.(js|css)$/.test(filePath)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    },
  }));

  // API routes
  app.use('/api/auth', require('./core/auth/routes'));
  app.use('/api/passkeys', require('./core/passkeys/routes'));

  // Form modules
  mountForms(app, { requireAuth });

  // Account route (passkeys management)
  app.get('/api/account', requireAuth, async (req, res, next) => {
    try {
      const passkeyModel = require('./core/passkeys/model');
      const passkeys = await passkeyModel.findByUserId(req.session.userId);
      res.json({ data: { user: req.session.user, passkeys } });
    } catch (err) { next(err); }
  });

  // SPA fallback — serve index.html for all non-API routes
  app.get(/^(?!\/api)/, (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
  });

  app.use(errorHandler);

  return app;
}

module.exports = buildApp;
