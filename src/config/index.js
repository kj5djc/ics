'use strict';

module.exports = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  logLevel: process.env.LOG_LEVEL || 'info',
  databaseUrl: process.env.DATABASE_URL,

  sessionSecret: process.env.SESSION_SECRET || 'change-this-in-production',
  sessionMaxAge: 7 * 24 * 60 * 60 * 1000,

  bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || '10', 10),

  webauthn: {
    rpName: process.env.WEBAUTHN_RP_NAME || 'ICS Forms',
    rpId: process.env.WEBAUTHN_RP_ID || 'localhost',
    origin: process.env.WEBAUTHN_ORIGIN || process.env.APP_BASE_URL || 'http://localhost:3000',
  },

  smtp: {
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.SMTP_FROM || 'noreply@ics-forms.local',
  },

  appBaseUrl: process.env.APP_BASE_URL || '',

  authRateLimit: {
    windowMs: 15 * 60 * 1000,
    max: 20,
  },

  emailVerificationExpiryMs: 24 * 60 * 60 * 1000,
  passwordResetExpiryMs: 60 * 60 * 1000,

  softDeletePurgeInterval: '1 hour',
  pageSize: 10,
};
